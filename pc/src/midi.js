
/* ---- added at the end of app.js in the PC program: MIDI in, audio drivers, recent projects ---- */
/* ---- MIDI in (desktop version): every note goes through the same path as the on-screen keys, so scales, chords, sequencers and the tape all follow ---- */
const MI = { access: null, err: '', off: new Set(), sus: false, late: new Set(), t: 0, last: '' };
try { MI.off = new Set(JSON.parse(localStorage.getItem('midi-off') || '[]')); } catch (e) {}
const midiKey = (n) => { if (drums()) return ((n - 36) % 24 + 24) % 24; const k = n - base(); return sq.on && !sq.write && S.sq.m === 5 ? (k % 24 + 24) % 24 : k; }; // drums start at MIDI 36; Duo has 24 keys
const midiIds = () => [...held.keys()].filter((i) => String(i)[0] === 'm');
function midiIn(src, d) {
  const c = d[0] & 0xF0, n = d[1], v = d[2] || 0, id = 'm' + src + ':' + (d[0] & 15) + ':' + n; if (d[0] >= 0xF0 || !node) return;
  MI.t = performance.now(); $('#midi').classList.add('hit'); clearTimeout(MI.h); MI.h = setTimeout(() => $('#midi').classList.remove('hit'), 120);
  if (c === 0x90 && v) { wake(); MI.late.delete(id); if (held.has(id)) release(id); press(id, midiKey(n), Math.max(.03, v / 127)); MI.last = 'Last note ' + ROOTS[n % 12] + (Math.floor(n / 12) - 2) + ', velocity ' + v; const s = $('#midilast'); if (s) s.textContent = MI.last; }
  else if (c === 0x80 || c === 0x90) { if (!held.has(id)) return; if (MI.sus) MI.late.add(id); else release(id); }
  else if (c === 0xE0) send({ k: 'bend', v: ((n | v << 7) - 8192) / 8192 * 2 });
  else if (c === 0xB0 && n === 1) send({ k: 'mod', v: v / 127 });
  else if (c === 0xB0 && n === 64) { MI.sus = v >= 64; if (!MI.sus) { for (const i of MI.late) release(i); MI.late.clear(); } }
  else if (c === 0xB0 && (n === 120 || n === 123)) { MI.sus = false; MI.late.clear(); midiIds().forEach(release); if (n === 120) send({ k: 'panic' }); }
}
function midiDrop(src) { for (const i of midiIds()) if (i.startsWith('m' + src + ':')) { MI.late.delete(i); release(i); } }
function midiPorts() {
  const a = MI.access ? [...MI.access.inputs.values()].filter((p) => p.state === 'connected' && !fireOwns(p.name) && !slOwns(p.name)) : []; // the Fire and the InControl port of the SL MK3, when on, are not keyboards
  const seen = new Set(a.map((p) => p.id)); for (const i of midiIds()) { const s = i.slice(1, i.lastIndexOf(':', i.lastIndexOf(':') - 1)); if (!seen.has(s)) midiDrop(s); }
  for (const p of a) { if (MI.off.has(p.name)) { if (p.onmidimessage) { p.onmidimessage = null; midiDrop(p.id); } } else if (!p.onmidimessage) p.onmidimessage = (e) => midiIn(p.id, e.data); }
  $('#midi').setAttribute('aria-pressed', a.some((p) => !MI.off.has(p.name))); return a;
}
/* ---- audio out: the outputs of Windows, played by the browser, or an ASIO driver, played by src/engine.js ---- */
const PCP = window.DrizzlePC, AU = { type: 'windows', sink: '', device: '', first: 0, frames: 256 }; try { Object.assign(AU, JSON.parse(localStorage.getItem('audio') || '{}')); } catch (e) {}
let asio = null, asioErr = '', drivers = null, setup = null; // asio: what is playing now. setup: the choices in the window, before Apply
const auKeep = () => { try { localStorage.setItem('audio', JSON.stringify(AU)); } catch (e) {} };
PC_.engine = async (wasm) => { // null: the browser plays
  if (AU.type !== 'asio') { if (AU.sink) try { await ctx.setSinkId(AU.sink); } catch (e) { toast('The chosen output is not there: playing on the default one'); } return null; }
  try { await ctx.setSinkId({ type: 'none' }); } catch (e) {} // the browser keeps quiet and leaves the device alone
  let got; const door = new Promise((ok) => { got = (e) => { if (e.data === 'drizzle-port' && e.source === window) ok(e.ports[0]); }; addEventListener('message', got); });
  const r = await PCP.engine({ device: AU.device, first: AU.first, frames: AU.frames, wasm }).catch((e) => ({ error: e.message }));
  if (r.error) { removeEventListener('message', got); asioErr = r.error; toast('ASIO: ' + r.error); try { await ctx.setSinkId(''); } catch (e) {} return null; }
  const p = await door; removeEventListener('message', got); asio = { ...r, name: AU.device }; return { late: () => r.late, port: { postMessage: (m) => p.postMessage(m), set onmessage(f) { p.onmessage = f; } } };
};
PCP.gone(() => { if (asio) { asio = null; asioErr = 'the driver stopped'; toast('The ASIO driver stopped. Choose it again in Audio/MIDI Settings: your tape is saved'); } });
PC_.sound = () => asio ? `ASIO, ${asio.name}, ${asio.frames} samples` : ctx ? 'Windows, ' + ctx.state + ', ' + ctx.sampleRate + ' Hz' : 'not started';
async function auApply() { // another driver means another engine: the page starts again by itself, with the tape as it was saved
  const live = !asio && setup.type === 'windows'; Object.assign(AU, setup); asioErr = ''; auKeep();
  if (live) { try { await ctx.setSinkId(AU.sink); toast('Output changed'); } catch (e) { toast('This output cannot be used'); } audioSheet(); return; }
  $('#dlg').close(); toast('Changing the audio driver…'); await halt(); astop(); keep(); await new Promise((r) => setTimeout(r, 600)); try { sessionStorage.setItem('go', '1'); } catch (e) {} location.reload();
}
async function audioSheet() {
  const d = $('#dlg'), drops = asio ? (await PCP.stat().catch(() => ({}))).drops || 0 : 0; setup ||= { ...AU }; const c = setup, again = () => audioSheet(), pick = (label, opts, v, f) => { const s = el('select', { onchange: () => { f(s.value); again(); } }, ...opts.map(([k, t]) => el('option', { value: k, textContent: t }))); s.value = String(v); return el('label', {}, el('span', { textContent: label }), s); };
  const R = [pick('Driver', [['windows', 'Windows Audio'], ['asio', 'ASIO']], c.type, (v) => { c.type = v; })];
  if (c.type === 'windows') { const outs = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter((x) => x.kind === 'audiooutput' && x.deviceId !== 'communications' && x.deviceId !== 'default'); R.push(pick('Output', [['', 'Windows default'], ...outs.map((x) => [x.deviceId, x.label || 'Output'])], outs.some((x) => x.deviceId === c.sink) ? c.sink : '', (v) => { c.sink = v; })); }
  else {
    if (!drivers) { drivers = []; const p = PCP.drivers().catch((e) => ({ error: e.message })); p.then((r) => { drivers = r.list || []; if (r.error) asioErr = r.error; drivers.ready = true; if (d.open && $('#audio')) audioSheet(); }); }
    if (!drivers.ready) R.push(el('p', { textContent: 'Looking for ASIO drivers…' })); else if (!drivers.length) R.push(el('p', { textContent: 'No ASIO driver answers. Plug your audio interface in and install its driver, then open this window again.' }));
    else { const now = drivers.find((x) => x.name === c.device) || drivers.find((x) => x.ok && !/ASIO4ALL|FL Studio/i.test(x.name)) || drivers.find((x) => x.ok) || drivers[0]; c.device = now.name; if (c.first + 2 > now.outs) c.first = 0;
      R.push(pick('Device', drivers.map((x) => [x.name, x.name + (x.ok ? '' : ' (no 44.1 kHz)')]), c.device, (v) => { c.device = v; c.first = 0; }), pick('Outputs', Array.from({ length: Math.floor(now.outs / 2) }, (_, i) => [i * 2, `${i * 2 + 1} and ${i * 2 + 2}`]), c.first, (v) => { c.first = +v; }), pick('Buffer', [64, 128, 256, 512, 1024].map((n) => [n, `${n} samples, ${(n / 44.1).toFixed(1)} ms`]), c.frames, (v) => { c.frames = +v; })); }
  }
  const same = c.type === AU.type && !asioErr && (c.type === 'windows' ? c.sink === AU.sink : asio && ['device', 'first', 'frames'].every((k) => c[k] === AU[k])), can = !same && (c.type === 'windows' || drivers?.ready && drivers.find((x) => x.name === c.device)?.ok);
  const state = asio ? `Playing through ${asio.name} at 44.1 kHz, blocks of ${asio.frames}, about ${Math.round(asio.late * 1000)} ms to the output.${drops ? ` ${drops} dropout${drops > 1 ? 's' : ''} so far: if you hear clicks, pick a bigger buffer.` : ''}` : `Playing through Windows, about ${Math.round((ctx?.outputLatency || ctx?.baseLatency || 0) * 1000)} ms to the output.` + (asioErr ? ' ASIO could not start: ' + asioErr.replace(/[.?!]?$/, (x) => x || '.') : '');
  const a = midiPorts(), M = MI.err ? [el('p', { textContent: 'MIDI could not start: ' + MI.err })] : !a.length ? [el('p', { textContent: 'No MIDI keyboard found. Plug one in: it shows up here by itself. If another program is using it, close that program first.' })]
    : a.map((p) => el('button', { textContent: p.name, ariaPressed: String(!MI.off.has(p.name)), onclick: () => { MI.off.has(p.name) ? MI.off.delete(p.name) : MI.off.add(p.name); try { localStorage.setItem('midi-off', JSON.stringify([...MI.off])); } catch (e) {} audioSheet(); } }));
  d.replaceChildren(el('h2', { textContent: 'Audio/MIDI Settings' }), el('div', { id: 'audio' }, el('h3', { textContent: 'Audio output' }), ...R, el('p', { textContent: state })), el('div', { className: 'midi' }, el('h3', { textContent: 'MIDI in' }), ...M, el('p', { id: 'midilast', textContent: MI.last || 'No note received yet' }), ...fireRow()),
    el('div', { className: 'act' }, el('button', { textContent: 'Test note', onclick: testNote }), el('button', { textContent: 'Apply', disabled: !can, onclick: auApply }), el('button', { className: 'go', textContent: 'Close', onclick: () => d.close() })));
  if (!d.open) d.showModal();
}
$('#dlg').addEventListener('close', () => { setup = null; if (drivers?.ready && !asio) drivers = null; });
PC_.audio = () => audioSheet();
/* ---- recent projects ---- */
PC_.recent = () => PCP.recent().catch(() => []); PC_.opened = (f) => { PCP.opened(f).catch(() => {}); };
PC_.open = async (r) => { go('import'); $('#fname').textContent = 'Reading…'; try { const b = await PCP.read(r.path); await take([new File([b], r.name + '.zip')]); } catch (e) { $('#fname').textContent = 'Could not open ' + r.name + ': the file is gone or cannot be read'; } };
try { if (sessionStorage.getItem('go')) { sessionStorage.removeItem('go'); $('#go').click(); } } catch (e) {}
$('#midi').onclick = () => audioSheet();
(async () => { try { if (!navigator.requestMIDIAccess) throw Error('not available here'); MI.access = await navigator.requestMIDIAccess({ sysex: true }).catch(() => navigator.requestMIDIAccess()); MI.access.onstatechange = () => { midiPorts(); if ($('#dlg').open && $('#midilast')) audioSheet(); }; } catch (e) { MI.err = e.message; } midiPorts(); })();
