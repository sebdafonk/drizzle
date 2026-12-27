// Drizzle's audio engine on an ASIO driver. The browser inside the program cannot reach ASIO, so the same audio thread
// (worklet.js) runs here, in a process of its own, and the driver itself asks for each block. GPL-3.0-only.
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const APP = path.join(__dirname, '..', 'app'), SR = 44100, ASIO = 6, FLOAT32 = 0x10;
try { os.setPriority(os.constants.priority.PRIORITY_HIGH); } catch (e) {}
let rt = null, seen = null, drops = 0, Maker = null, here = null; // here: the port the audio thread being made talks through
const RtAudio = () => require(path.join(__dirname, '..', 'native', 'audify.node')).RtAudio;
globalThis.AudioWorkletProcessor = class { constructor() { this.port = here; } };
globalThis.registerProcessor = (name, c) => { Maker = c; };
function list() { // looking at a driver loads it, so the list is kept while one is playing
  return rt && seen || look(new (RtAudio())(ASIO)).list;
}
function look(r) {
  const all = r.getDevices(); seen = all.filter((d) => d.outputChannels > 0).map((d) => ({ name: d.name, outs: d.outputChannels, ok: d.sampleRates.includes(SR) })); return { all, list: seen };
}
function close() { if (!rt) return; const r = rt; rt = null; try { if (r.isStreamRunning()) r.stop(); } catch (e) {} try { r.closeStream(); } catch (e) {} }
function open({ device, frames, first, wasm }, port) {
  close(); const r = new (RtAudio())(ASIO), d = look(r).all.find((x) => x.name === device && x.outputChannels > 0); if (!d) throw Error(`${device} was not found. Is it plugged in?`);
  if (!d.sampleRates.includes(SR)) throw Error(`${device} cannot run at 44.1 kHz`); if (d.outputChannels < 2) throw Error(`${device} has no stereo output`);
  if (!Maker) for (const f of ['lfo.js', 'master.js', 'worklet.js']) vm.runInThisContext(fs.readFileSync(path.join(APP, f), 'utf8'), { filename: f });
  let ear = null; here = { postMessage: (m) => port.postMessage(m), set onmessage(f) { ear = f; } };
  const au = new Maker({ processorOptions: { wasm } }), L = new Float32Array(128), R = new Float32Array(128), outs = [[L, R]]; let at = 128, broken = false, last = 0, spare = 1e9; drops = 0;
  port.on('message', (e) => ear(e)); port.start();
  const n = r.openStream({ deviceId: d.id, nChannels: 2, firstChannel: first + 2 <= d.outputChannels ? first : 0 }, null, FLOAT32, SR, frames, 'Drizzle', null, () => { if (rt !== r) return; const t = performance.now(); if (last && t - last > spare) drops++; last = t; r.write(block()); }, 0, null);
  const mix = new Float32Array(n * 2), bytes = Buffer.from(mix.buffer);
  function block() { // the driver picks its own block size, the engine always works by 128
    for (let i = 0; i < n; i++) { if (at === 128) { at = 0; L.fill(0); R.fill(0); if (!broken) try { au.process([], outs); } catch (e) { broken = true; L.fill(0); R.fill(0); console.error(e); } } mix[i * 2] = L[at]; mix[i * 2 + 1] = R[at++]; }
    return bytes;
  }
  rt = r; const ahead = n <= 128 ? 3 : 2; spare = (ahead + .5) * n / SR * 1000; // longer than this between two blocks: the driver ran dry
  for (let i = 0; i < ahead; i++) r.write(block()); r.start(); // a few blocks in hand: one comes back for each one played
  return { frames: n, late: (ahead * n + Math.max(0, r.getStreamLatency())) / SR };
}
process.parentPort.on('message', (e) => {
  const m = e.data; let a = {};
  try { if (m.k === 'list') a.list = list(); else if (m.k === 'stat') a.drops = drops; else if (m.k === 'open') a = open(m, e.ports[0]); else if (m.k === 'bye') { close(); process.exit(0); } } catch (x) { a = { error: x.message }; close(); }
  process.parentPort.postMessage({ id: m.id, ...a });
});
