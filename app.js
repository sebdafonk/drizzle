// Drizzle interface. The sound runs in worklet.js; this file draws, saves and sends messages.
{
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], SR = 44100, NT = 8, SECS = 360, BINS = 50;
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const LFO = DrizzleLFO, MST = DrizzleMaster;
const ENG = [
  { n: 'String', d: ['Tension', 'Brightness', 'Breath', 'Decay'], v: [.15, .55, 0, .62] },
  { n: 'Cluster', d: ['Spread', 'Voices', 'Filter', 'Motion'], v: [.45, .7, .6, .25] },
  { n: 'FM', d: ['Ratio', 'Depth', 'Feedback', 'Bite'], v: [.27, .45, .15, .55] },
  { n: 'Waves', d: ['Shape', 'Width', 'Filter', 'Drift'], v: [.6, .35, .7, .3] },
  { n: 'Digital', d: ['Sync', 'Ring', 'Crush', 'Detune'], v: [.3, .1, .2, .2] },
  { n: 'Drums', d: ['Pitch', 'Length', 'Tone', 'Drive'], v: [.5, 1, 1, .1] },
  { n: 'Sampler', d: ['Pitch', 'Start', 'Length', 'Tone'], v: [.5, 0, 1, 1] },
  { n: 'Vapor', d: ['Cutoff', 'Resonance', 'Filter envelope', 'Chorus', 'Saw to pulse', 'Pulse width', 'Sub', 'Noise'], v: [.5, .25, .5, .6, .35, .5, .4, 0] }];
const FX = [
  { n: 'Echo', d: ['Time', 'Speed', 'Feedback', 'Send'], v: [.6, .3, .4, .4] },
  { n: 'Spring', d: ['Tone', 'Turns', 'Damp', 'Level'], v: [.35, .46, .2, .55] },
  { n: 'Grid', d: ['Width', 'Height', 'Feedback', 'Mix'], v: [.49, .49, .55, .55] },
  { n: 'Drive', d: ['Cutoff', 'Resonance', 'Shape', 'Drive'], v: [.55, .15, .47, .49] },
  { n: 'Phone', d: ['Tone', 'Cycles', 'Repeats', 'Mix'], v: [.24, .2, .47, .49] },
  { n: 'Impact', d: ['Focus', 'Punch', 'Rounds', 'Power'], v: [.18, .46, .5, .7] },
  { n: 'Tilt', d: ['Shift', 'Delay', 'Feedback', 'Side'], v: [.15, .25, .5, 1] }];
const EN = ['Attack', 'Decay', 'Sustain', 'Release'];
const FACT = [
  ['Nylon rain', 0, [.05, .4, 0, .6], [0, .6, .8, .5]], ['Wire', 0, [.8, .9, 0, .8], [0, .7, .9, .6]], ['Bowed glass', 0, [.3, .5, .7, .9], [.45, .6, .9, .7]],
  ['Warm fog', 7, [.42, .2, .42, .7, .3, .6, .35, .02], [.62, .7, .85, .72]], ['Harbour brass', 7, [.36, .15, .68, .45, .1, .3, .3, 0], [.3, .55, .65, .45]], ['Rubber bass', 7, [.24, .45, .72, .1, .4, .2, .8, 0], [0, .5, .15, .25]],
  ['Glass strings', 7, [.66, .1, .3, 1, .15, .4, 0, .03], [.55, .7, .9, .68]], ['Soft organ', 7, [.55, .05, .25, .8, 1, .1, .7, 0], [.08, .5, 1, .3]], ['Night sweep', 7, [.25, .75, .85, .8, .6, .8, .5, .1], [.8, .8, .4, .8]],
  ['Slow swarm', 1, [.5, 1, .45, .5], [.6, .7, .8, .75]], ['Fat bass', 1, [.25, .4, .3, 0], [.05, .5, .6, .3]], ['Brass-ish', 1, [.3, .6, .65, .1], [.3, .5, .8, .35]],
  ['Electric keys', 2, [.09, .35, .05, .6], [.02, .75, .2, .45]], ['Small bell', 2, [.45, .5, 0, .8], [0, .8, 0, .75]], ['Growl', 2, [.02, .7, .7, .5], [.05, .6, .7, .3]],
  ['Soft lead', 3, [.35, .3, .6, .4], [.15, .5, .8, .4]], ['Hollow', 3, [1, .1, .5, .3], [.1, .6, .6, .5]], ['Pulse pad', 3, [.9, .8, .4, .8], [.65, .7, .8, .8]],
  ['Broken modem', 4, [.7, .5, .7, .6], [0, .5, .4, .3]], ['Chip lead', 4, [.2, 0, .5, 0], [.02, .5, .7, .2]], ['Metal drops', 4, [.4, .8, .1, .9], [0, .6, 0, .6]]
].map(([name, eng, p, env]) => ({ name, eng, p, env }));
// how each synth shares its voices. m: 0 poly, 1 mono, 2 legato, 3 unison
const VOICES = ['Poly', 'Mono', 'Legato', 'Unison'], VFRESH = () => ({ m: 0, port: 0, det: .3, n: 4 });
const S = { eng: 0, voice: ENG.map(VFRESH), lfo: ENG.map(LFO.fresh), P: ENG.map((e) => [...e.v]), env: [.02, .6, .7, .4], fxon: FX.map(() => false), FX: FX.map((e) => [...e.v]), mon: FX.map(() => false), mfx: FX.map((e) => [...e.v]), meq: { on: false, v: [...MST.EQ.v] }, mout: { on: false, v: [...MST.OUT.v] }, oct: 0, scale: { r: 0, t: 0 }, chord: 0,
  sq: { m: 0, rate: 3, swing: 0, gate: 1, len: 16, steps: [[48], [], [55], [], [60], [], [55], [58], [48], [], [55], [], [63], [], [60], []], drum: [0x1111, 0, 0x1010, 0, 0x5555, 0x4000, 0, 0], tune: [1, 0, 0x40, 0x400, 8, 0x1000, 0, 0x100], hold: false, dir: 0, oct: 0, fall: 0, chance: 0, bounce: 1, trig: 0, add: 0, mode: 0, pts: 0,
    line: Array.from({ length: 32 }, (_, i) => Math.round(7 + 5 * Math.sin(i / 32 * 6.283) + 2 * Math.sin(i / 32 * 18.85))),
    duo: Array.from({ length: 14 }, (_, k) => Array.from({ length: 16 }, (_, i) => [0x1111, 0x4949, 0x5555, 0x1121, 0x9292, 0x0505, 0x2525][k % 7] >> i & 1 ? (i % 8 === 6 ? 2 : i === 11 ? 3 : 1) : 0)) }, arm: 0, bpm: 92, click: false, loop: { on: false, a: 0, b: SR * 8 }, speed: 1,
  trk: Array.from({ length: NT }, () => ({ g: .8, pan: 0, mute: false, solo: false })) };
const FRESH = JSON.stringify(S), PC_ = {}; // PC_: what the PC program adds, recent projects and audio drivers
let page = 'sound', fxed = -1, node = null, ctx = null, pos = 0, playing = false, recording = false, recFrom = 0, rev = false, clipN = 0, lib = [], db = null, wv = new Float32Array(128), view = { a: 0, n: SR * 30, free: false }, undoN = 0;
const peaks = Array.from({ length: NT }, () => new Array(SECS)), store = Array.from({ length: NT }, () => new Array(SECS));
const send = (m, tr) => node && node.port.postMessage(m, tr || []);
const fmt = (p) => { const s = p / SR; return Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0'); };
let tt; const toast = (s) => { $('#toast').textContent = s; $('#toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('#toast').classList.remove('on'), 2600); };

/* ---- saving on this device ---- */
const open = () => new Promise((ok) => { try { const r = indexedDB.open('drizzle', 1); r.onupgradeneeded = () => { r.result.createObjectStore('chunks'); r.result.createObjectStore('kv'); }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch (e) { ok(null); } });
const put = (s, k, v) => { if (!db) return; try { const t = db.transaction(s, 'readwrite'), o = t.objectStore(s); v == null ? o.delete(k) : o.put(v, k); t.onabort = () => toast('This device is out of space: the last change is not saved'); } catch (e) { db = null; } };
const all = (s) => new Promise((ok) => { if (!db) return ok([]); try { const out = [], r = db.transaction(s).objectStore(s).openCursor(); r.onsuccess = () => { const c = r.result; if (c) { out.push([c.key, c.value]); c.continue(); } else ok(out); }; r.onerror = () => ok(out); } catch (e) { ok([]); } });
const shelf = new Promise((ok) => { try { const r = indexedDB.open('drizzle-sounds', 1); r.onupgradeneeded = () => r.result.createObjectStore('audio'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch (e) { ok(null); } });
const loose = new Map(); // used only when the browser refuses to store
const putSound = (id, f) => { const d = new Int16Array(f.length); for (let i = 0; i < d.length; i++) d[i] = Math.max(-1, Math.min(1, f[i])) * 32767; return putRaw(id, d); };
async function putRaw(id, d) { const b = await shelf; if (!b) { loose.set(id, d); return; }
  await new Promise((ok, no) => { const t = b.transaction('audio', 'readwrite'); t.objectStore('audio').put(d, id); t.oncomplete = ok; t.onabort = t.onerror = () => no(Error('this device is out of space')); }); }
async function getRaw(id) { let d = loose.get(id); const b = await shelf; if (!d && b) d = await new Promise((ok) => { const q = b.transaction('audio').objectStore('audio').get(id); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); return d || null; }
const getSound = async (id) => { const d = await getRaw(id); return d ? Float32Array.from(d, (v) => v / 32768) : null; };
async function dropSounds(ids) { ids.forEach((i) => loose.delete(i)); const b = await shelf; if (b) { const o = b.transaction('audio', 'readwrite').objectStore('audio'); ids.forEach((i) => o.delete(i)); } }
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
let st; const keep = () => put('kv', 'state', JSON.parse(JSON.stringify(S))), save = () => { stale(); clearTimeout(st); st = setTimeout(keep, 250); }; addEventListener('pagehide', () => node && keep());

/* ---- audio ---- */
function defaultKit() {
  const n = Math.floor(SR * .45), d = new Float32Array(n * 24), slots = [];
  const mk = (i, f) => { for (let k = 0; k < n; k++) d[i * n + k] = f(k / SR) * Math.min(1, (n - k) / 400); slots.push([i * n, (i + 1) * n, 0, 1]); };
  const N = () => Math.random() * 2 - 1, E = (t, k) => Math.exp(-t * k), tone = (t, a, b, k) => Math.sin(6.2832 * (b * t + (a - b) * (1 - E(t, k)) / k));
  let h = 0; const hp = () => { const x = N(), y = x - h; h = x; return y * .6; };
  const met = (t) => [2.1, 3.17, 4.33, 5.41, 6.79].reduce((s, r) => s + Math.sign(Math.sin(6.2832 * 910 * r * t)), 0) / 5;
  const kit = [
    (t) => tone(t, 180, 48, 28) * E(t, 7), (t) => tone(t, 320, 55, 45) * E(t, 11) + N() * E(t, 300) * .4,
    (t) => tone(t, 260, 185, 30) * E(t, 18) * .6 + hp() * E(t, 14) * .8, (t) => hp() * E(t, 22) + tone(t, 420, 220, 50) * E(t, 30) * .5,
    (t) => N() * (E(t % .011, 200) * (t < .033 ? 1 : 0) + (t >= .033 ? E(t - .033, 16) : 0)) * .7, (t) => tone(t, 900, 820, 10) * E(t, 60) + N() * E(t, 200) * .3,
    (t) => hp() * E(t, 70), (t) => hp() * E(t, 45) * .9 + met(t) * E(t, 60) * .2, (t) => hp() * E(t, 9) * .8, (t) => met(t) * E(t, 8) * .5 + hp() * E(t, 6) * .4,
    (t) => tone(t, 150, 90, 14) * E(t, 7), (t) => tone(t, 200, 125, 14) * E(t, 8), (t) => tone(t, 270, 170, 14) * E(t, 9), (t) => tone(t, 380, 240, 14) * E(t, 10),
    (t) => (Math.sign(Math.sin(6.2832 * 560 * t)) + Math.sign(Math.sin(6.2832 * 845 * t))) * .3 * E(t, 12), (t) => tone(t, 1800, 1760, 9) * E(t, 25) * .6,
    (t) => hp() * Math.sin(Math.min(1, t * 14) * 3.14) * (t < .1 ? .8 : 0), (t) => tone(t, 1200, 90, 30) * E(t, 9) * .7, (t) => Math.sin(6.2832 * 220 * t + 3 * Math.sin(6.2832 * 311 * t)) * E(t, 10) * .7, (t) => N() * E(t, 120),
    (t) => Math.sin(6.2832 * 2600 * t) * E(t, 14) * .4, (t) => tone(t, 90, 40, 6) * E(t, 5), (t) => tone(t, 60, 900, 6) * E(t, 9) * .5, (t) => met(t * .5) * E(t, 5) * .6];
  kit.forEach((f, i) => mk(i, f)); return { d, slots };
}
function defaultSample() {
  const n = SR * 3, d = new Float32Array(n), H = [1, 2, 3, 4, 5, 6, 8, 10];
  for (let i = 0; i < n; i++) { const t = i / SR; let s = 0; for (const h of H) { const f = 261.6256 * h, g = Math.exp(-(((f - 700) / 500) ** 2)) + .5 * Math.exp(-(((f - 1250) / 400) ** 2)) + .15 / h; s += g * Math.sin(6.2832 * f * t + h * .5 * Math.sin(6.2832 * 4.7 * t) * Math.min(1, t)); } d[i] = s * .35 * Math.min(1, t * 9) * Math.min(1, (n - i) / 12000); }
  return d;
}
let smpPk = [], smpLen = 3;
const loadAudio = (drum, d, slots) => { if (!drum) { const n = 110, w = Math.max(1, Math.floor(d.length / n)); smpLen = d.length / SR; smpPk = Array.from({ length: n }, (_, i) => { let m = 0; for (let j = i * w; j < (i + 1) * w; j += 4) m = Math.max(m, Math.abs(d[j] || 0)); return m; }); const M = Math.max(.01, ...smpPk); smpPk = smpPk.map((x) => x / M); } const c = d.slice(); send({ k: 'smp', drum: drum ? 1 : 0, d: c, slots }, [c.buffer]); };
// Safari only lets sound start from inside a tap, and iPadOS can pause it at any time (call, lock, other app).
// So the context is made directly in the Start tap, and every later tap or key wakes it if it sleeps.
let beat = 0;
function openAudio() {
  if (ctx) { wake(); return; }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  const AC = window.AudioContext || window.webkitAudioContext; try { ctx = new AC({ sampleRate: SR, latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
  ctx.onstatechange = asleep; wake();
  const q = ctx.createBufferSource(); q.buffer = ctx.createBuffer(1, 1, SR); q.connect(ctx.destination); q.start();
}
const wake = () => { if (ctx && ctx.state !== 'running') { const p = ctx.resume(); if (p) p.then(asleep, () => {}); } };
const asleep = () => { $('#wake').hidden = !node || ctx.state === 'running'; };
for (const t of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(t, wake, true);
async function webNode(wasm) {
  for (const f of ['lfo.js', 'master.js', 'worklet.js']) try { await ctx.audioWorklet.addModule(f); } catch (e) {
    const src = await (await fetch(f)).text(); await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); }
  const n = new AudioWorkletNode(ctx, 'drizzle', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { wasm } });
  n.onprocessorerror = () => toast('The sound engine stopped. Reload the page: your tape is saved.'); n.connect(ctx.destination); return n;
}
async function boot() {
  const wasm = Uint8Array.from(atob(self.DRIZZLE_WASM), (c) => c.charCodeAt(0));
  node = await PC_.engine?.(wasm) || await webNode(wasm); node.port.onmessage = (e) => hear(e.data);
  const k = defaultKit(); loadAudio(true, S.kit?.d || k.d, S.kit?.slots || k.slots); loadAudio(false, S.smp?.d || defaultSample());
  sync(); for (let t = 0; t < NT; t++) for (let c = 0; c < SECS; c++) if (store[t][c]) { send({ k: 'load', t, c, d: store[t][c] }); store[t][c] = undefined; }
  const comp = () => send({ k: 'comp', v: Math.max(2, Math.min(8820, Math.round((node.late?.() ?? (ctx.outputLatency || ctx.baseLatency || 0)) * SR))) }); comp(); setInterval(comp, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { wake(); setTimeout(asleep, 500); } }); setTimeout(asleep, 700);
  setInterval(() => { if (ctx.state === 'running' && !document.hidden && performance.now() - beat > 4000) toast('The sound engine is not answering. Reload the page: your tape is saved.'); }, 5000); beat = performance.now();
}
function sync() {
  send({ k: 'eng', e: S.eng }); S.P.forEach((p, e) => p.forEach((v, i) => send({ k: 'par', e, i, v }))); S.env.forEach((v, i) => send({ k: 'env', i, v }));
  S.FX.forEach((v, e) => { send({ k: 'fx', e, v }); send({ k: 'fxon', e, on: S.fxon[e] }); }); S.mfx.forEach((v, e) => { send({ k: 'mfx', e, v }); send({ k: 'mfxon', e, on: S.mon[e] }); }); send({ k: 'meq', ...S.meq }); send({ k: 'mout', ...S.mout }); S.lfo.forEach((v, e) => send({ k: 'lfo', e, v })); S.voice.forEach((v, e) => send({ k: 'voice', e, v })); S.trk.forEach((v, t) => send({ k: 'trk', t, v }));
  send({ k: 'arm', t: S.arm }); send({ k: 'speed', v: S.speed }); send({ k: 'loop', ...S.loop }); send({ k: 'click', on: S.click, bpm: S.bpm }); seqSend();
}
function peak(t, c, d) { if (!d) { peaks[t][c] = undefined; return; } const b = new Uint8Array(BINS), w = SR / BINS; for (let i = 0; i < BINS; i++) { let m = 0; for (let j = i * w; j < (i + 1) * w; j += 3) { const v = Math.abs(d[j]); if (v > m) m = v; } b[i] = Math.min(255, Math.sqrt(m / 32768) * 255); } peaks[t][c] = b; }
function hear(m) {
  if (m.k === 'pos') { beat = performance.now(); lph = m.x; pos = m.p; wv = m.w; if (m.a && aon && m.a[0] === aon.id) aon.p = m.a[1]; dirty = true; }
  else if (m.k === 'albe') { if (aon && m.id === aon.id) astop(true); }
  else if (m.k === 'chunk') { stale(); peak(m.t, m.c, m.d); put('chunks', m.t * 1000 + m.c, m.d); dirty = true; }
  else if (m.k === 'state') { if (m.play && !playing) view.free = false; if (m.rec && !recording) recFrom = pos; playing = m.play; recording = m.rec; transport(); $('#rev').setAttribute('aria-pressed', rev); }
  else if (m.k === 'sq') { if (live()) { sqi = m.i; if (S.sq.m === 3) rip.push({ d: m.i, t: performance.now() }); sqn = m.ns; m.ns.forEach(hit); light(); dirty = true; } }
  else if (m.k === 'got') { const f = asks.get(m.id); asks.delete(m.id); f?.(m.d); }
  else if (m.k === 'undo') { undoN = m.n; transport(); }
  else if (m.k === 'clip') { clipN = m.n; $('#paste').disabled = false; toast('Copied ' + (m.n / SR).toFixed(1) + ' s. Move the tape, then Paste'); }
}

/* ---- play screen ---- */
const cur = () => fxed >= 0 ? { d: FX[fxed].d, v: S.FX[fxed], t: FX[fxed].n } : page === 'env' && fxed < 0 ? { d: EN, v: S.env, t: ENG[S.eng].n, o: 0 } : { d: ENG[S.eng].d, v: S.P[S.eng], t: ENG[S.eng].n, o: page === 'tone' ? 4 : 0 };
const wavy = () => page === 'lfo' && fxed < 0, voicy = () => page === 'voice' && fxed < 0, now = (i) => { if (wavy()) return lget(i); if (voicy()) return vget(i); const c = cur(); return c.v[i + (c.o || 0)]; };
function setVal(i, v) {
  if (wavy()) { lset(i, v); return; } if (voicy()) { vset(i, v); return; }
  const c = cur(), k = i; i += c.o || 0; c.v[i] = Math.max(0, Math.min(1, v));
  if (fxed >= 0) send({ k: 'fx', e: fxed, v: c.v }); else if (page === 'env') send({ k: 'env', i, v: c.v[i] }); else send({ k: 'par', e: S.eng, i, v: c.v[i] });
  paint(k); save();
}
// four knobs of the metal front (skin/knob1-4.png, lt_knob1-4.png on the light front), one colour each: eleven ticks light up to the value, a light grey raindrop on the cap points at it; no number beside it, only words on the LFO and Voice pages
const KNOB = ['#57EFA4', '#CFCBFA', '#FF5266', '#5A84FF'];
const TICKS = Array.from({ length: 11 }, (_, i) => { const a = (135 + 27 * i) * Math.PI / 180, p = (r) => (44 + r * Math.cos(a)).toFixed(2) + ' ' + (44 + r * Math.sin(a)).toFixed(2); return `<path class="tk" d="M${p(35.4)}L${p(42)}"/>`; }).join('');
const KNOBS = KNOB.map((c, i) => `<div class="dial" style="--c:${c}" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100"><svg viewBox="0 0 88 80">${TICKS}<image class="kd" href="skin/knob${i + 1}.png" x="-14" y="-14" width="116" height="116"/><image class="kl" href="skin/lt_knob${i + 1}.png" x="-14" y="-14" width="116" height="116"/><g class="cap"><path d="M44 23C46.6 27.4 48.6 30 48.6 32.6a4.6 4.6 0 0 1-9.2 0C39.4 30 41.4 27.4 44 23Z"/></g></svg><div><b></b><span></span></div></div>`).join(''); $('#dials').innerHTML = KNOBS;
const dials = $$('#dials .dial');
const face = (d, x, name) => { const n = Math.round(x * 100); d.querySelector('b').textContent = ''; d.removeAttribute('aria-valuetext'); d.querySelector('span').textContent = name; d.querySelector('.cap').setAttribute('transform', `translate(0 -4.8) rotate(${-135 + 270 * x} 44 44)`); d.querySelectorAll('.tk').forEach((k, i) => k.classList.toggle('lit', i <= Math.round(x * 10))); d.setAttribute('aria-label', name); d.setAttribute('aria-valuenow', n); };
function paint(i) { if (wavy() || voicy()) return; const c = cur(), d = dials[i]; i += c.o || 0; face(d, c.v[i], c.d[i]); }
const turn = (d, get, set, home) => {
  let y = 0, x = 0, v = 0;
  d.onpointerdown = (e) => { d.setPointerCapture(e.pointerId); y = e.clientY; x = e.clientX; v = get(); };
  d.onpointermove = (e) => { if (d.hasPointerCapture(e.pointerId)) set(v + (y - e.clientY + e.clientX - x) / 220); };
  d.ondblclick = () => set(home());
  d.onkeydown = (e) => { const k = { ArrowUp: .02, ArrowRight: .02, ArrowDown: -.02, ArrowLeft: -.02 }[e.key]; if (k) { e.preventDefault(); set(get() + k); } };
};
dials.forEach((d, i) => turn(d, () => now(i), (v) => setVal(i, v), () => wavy() ? [.45, .5, 0, 0][i] : voicy() ? [0, .3, .5, 0][i] : fxed >= 0 ? FX[fxed].v[i] : page === 'env' ? [.02, .6, .7, .4][i] : ENG[S.eng].v[i + (cur().o || 0)]));
dials.slice(2).forEach((d, j) => { const down = d.onpointerdown, key = d.onkeydown; // on the LFO and Voice pages, the last two move one whole name at a time
  d.onpointerdown = (e) => { if (wavy()) lhold[j] = lmid(j); if (voicy()) vhold[j] = vmid(j); down(e); }; d.onkeydown = (e) => { const s = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (wavy() && s) { e.preventDefault(); lpick(j, lat(j) + s); } else if (voicy() && s) { e.preventDefault(); vpick(j, vat(j) + s); } else key(e); }; });
ENG.forEach((e, i) => $('#engines').append(el('button', { textContent: e.n, style: 'order:' + [1, 2, 3, 4, 6, 7, 8, 5][i], onclick: () => { [...held.keys()].forEach(release); S.eng = i; fxed = -1; send({ k: 'eng', e: i }); seqSend(); ui(); } })));
FX.forEach((f, i) => $('#fx').append(el('button', { textContent: f.n, onclick: () => { if (!S.fxon[i]) { S.fxon[i] = true; fxed = i; } else if (fxed !== i) fxed = i; else { S.fxon[i] = false; fxed = -1; } send({ k: 'fxon', e: i, on: S.fxon[i] }); ui(); } })));
$$('#tabs button').forEach((b) => b.onclick = () => { page = b.dataset.p; fxed = -1; if (page === 'seq' && !sq.on) run(true); ui(); size(); });
function ui() {
  if ((page === 'tone' && S.eng !== 7) || (page === 'voice' && drums())) page = 'sound'; // Vapor alone has a Mix page, and drums always play together
  $$('#engines button').forEach((b, i) => b.setAttribute('aria-pressed', i === S.eng)); $$('#fx > button').forEach((b, i) => { b.setAttribute('aria-pressed', S.fxon[i]); b.classList.toggle('ed', i === fxed); });
  $$('#tabs button').forEach((b) => b.setAttribute('aria-pressed', fxed < 0 && b.dataset.p === page)); $('#tone').hidden = S.eng !== 7; $('#voice').hidden = drums(); $('#sname').textContent = cur().t; { const p = Scenes.pal(S.eng, fxed); $('#screen').style.setProperty('--ac', p[0]); $('#screen').style.setProperty('--hot', p[1]); } [0, 1, 2, 3].forEach(paint);
  $('#ma').textContent = `Track ${S.arm + 1} armed`; $('#bpm').textContent = S.bpm + ' bpm'; $('#click').setAttribute('aria-pressed', S.click); $('#loop').setAttribute('aria-pressed', S.loop.on); keysUi(); sqUi();
  $('#speed').value = S.speed * 100; $('#spv').textContent = '×' + S.speed.toFixed(2).replace(/0$/, ''); zoomUi(); mfxUi();
  $$('.hd').forEach((h, t) => { const k = S.trk[t]; h.children[0].setAttribute('aria-pressed', t === S.arm); h.children[1].setAttribute('aria-pressed', k.mute); h.children[2].setAttribute('aria-pressed', k.solo); h.children[3].style.setProperty('--p', k.g * 100 + '%'); h.children[3].textContent = k.g < .01 ? 'Off' : Math.round(20 * Math.log10(k.g)) + ' dB'; const p = Math.round(k.pan * 100), b = h.children[4]; b.style.setProperty('--x', 50 + p / 2 + '%'); b.textContent = p ? (p < 0 ? 'L' : 'R') + Math.abs(p) : 'C'; b.setAttribute('aria-valuenow', p); }); lfoUi(); voiceUi();
  dirty = true; save();
}
/* presets */
const sheet = (h, ...k) => { const d = $('#dlg'); d.replaceChildren(el('h2', { textContent: h }), ...k); d.showModal(); };
$('#dlg').onclick = (e) => { if (e.target === $('#dlg')) $('#dlg').close(); };
async function usePreset(p) {
  [...held.keys()].forEach(release);
  if (p.sid) { const d = await getSound(p.sid); if (!d) { toast('The sound of this preset is missing. Import it again'); return; } if (p.eng === 5) S.kit = { d, slots: p.slots }; else S.smp = { d }; put('kv', p.eng === 5 ? 'kit' : 'smp', p.eng === 5 ? S.kit : S.smp); loadAudio(p.eng === 5, d, p.slots); }
  S.eng = p.eng; S.lfo[p.eng] = { ...LFO.fresh(), ...p.lfo }; S.voice[p.eng] = { ...VFRESH(), ...p.voice }; S.P[p.eng] = ENG[p.eng].v.map((v, i) => p.p[i] ?? v); if (p.env) S.env = [...p.env]; if (p.fx) { S.fxon = FX.map((_, i) => i === p.fx[0] && p.fx[2]); S.FX[p.fx[0]] = [...p.fx[1]]; }
  fxed = -1; page = 'sound'; sync(); seqSend(); ui(); $('#dlg').close();
}
let shelfTab = 0;
function openPresets() {
  const l = el('div', { className: 'pl' }), find = el('input', { type: 'search', placeholder: 'Search', id: 'pfind', autocomplete: 'off' }), tabs = el('div', { className: 'opt four' }), count = el('p', {});
  const TABS = [['All', () => true], ['Synths', (p) => p.eng !== 5 && p.eng !== 6], ['Drum kits', (p) => p.eng === 5], ['Samples', (p) => p.eng === 6]];
  const draw = () => { const w = find.value.trim().toLowerCase(), a = [...lib, ...FACT].filter((p) => TABS[shelfTab][1](p) && (!w || (p.name + ' ' + (p.dir || '')).toLowerCase().includes(w)));
    [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', i === shelfTab)); count.textContent = a.length ? a.length + (a.length > 300 ? ' sounds, the first 300 are shown: search to narrow down' : a.length > 1 ? ' sounds' : ' sound') : 'Nothing here yet. Import an OP-1 backup to fill it.';
    l.replaceChildren(...a.slice(0, 300).map((p) => el('button', { onclick: () => usePreset(p) }, p.name, el('small', { textContent: ENG[p.eng].n + (p.op1 ? ', OP-1' + (p.dir ? ', ' + p.dir : '') : p.own ? ', yours' : '') })))); };
  TABS.forEach(([n], i) => tabs.append(el('button', { textContent: n, onclick: () => { shelfTab = i; draw(); } }))); find.oninput = draw; draw();
  const saveB = el('button', { className: 'go', textContent: 'Save current sound', onclick: async () => { const n = lib.filter((p) => p.own).length + 1, p = { own: true, name: ENG[S.eng].n + ' ' + n, eng: S.eng, p: [...S.P[S.eng]], env: [...S.env], lfo: { ...S.lfo[S.eng] }, voice: { ...S.voice[S.eng] } }, d = S.eng === 5 ? S.kit?.d : S.eng === 6 ? S.smp?.d : null;
    try { if (d) { p.sid = newId(); await putSound(p.sid, d); if (S.eng === 5) p.slots = S.kit.slots; } lib.unshift(p); put('kv', 'lib', lib); toast('Saved as ' + p.name); } catch (e) { toast('Not saved: ' + e.message); } $('#dlg').close(); } });
  const acts = [saveB]; if (lib.some((p) => p.op1)) { let sure = false; const rm = el('button', { textContent: 'Remove OP-1 sounds', onclick: () => { if (!sure) { sure = true; rm.textContent = 'Tap again to remove'; return; } dropSounds(lib.filter((p) => p.op1 && p.sid).map((p) => p.sid)); lib = lib.filter((p) => !p.op1); put('kv', 'lib', lib); $('#dlg').close(); toast('OP-1 sounds removed'); } }); acts.push(rm); }
  sheet('Presets', tabs, find, count, l, el('div', { className: 'act' }, ...acts, el('button', { textContent: 'Close', onclick: () => $('#dlg').close() })));
}
$('#presets').onclick = openPresets;

/* ---- keyboard ---- */
// 24 keys from F to E: naturals below, sharps on a row of their own above
const WK = [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 23], BK = [[1, 1], [2, 3], [3, 5], [5, 8], [6, 10], [8, 13], [9, 15], [10, 17], [12, 20], [13, 22]];
WK.forEach((n) => { const k = el('div', { className: 'w', textContent: n % 12 === 7 ? 'C' : n % 12 === 0 ? 'F' : '' }); k.dataset.n = n; $('#keys').append(k); });
BK.forEach(([i, n]) => { const k = el('div', { className: 'k' }); k.style.left = i / 14 * 100 + '%'; k.dataset.n = n; $('#keys').append(k); });
const ROOTS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const SCALES = [['Off', null], ['Major', [0, 2, 4, 5, 7, 9, 11]], ['Minor', [0, 2, 3, 5, 7, 8, 10]], ['Harmonic', [0, 2, 3, 5, 7, 8, 11]], ['Dorian', [0, 2, 3, 5, 7, 9, 10]], ['Phrygian', [0, 1, 3, 5, 7, 8, 10]], ['Lydian', [0, 2, 4, 6, 7, 9, 11]], ['Mixolydian', [0, 2, 4, 5, 7, 9, 10]],
  ['Penta maj', [0, 2, 4, 7, 9]], ['Penta min', [0, 3, 5, 7, 10]], ['Blues', [0, 3, 5, 6, 7, 10]], ['Whole tone', [0, 2, 4, 6, 8, 10]]];
// a number is how many notes to stack inside the scale; a list is a fixed shape in semitones
const CHORDS = [['Off', null], ['Triad', 3], ['7th', 4], ['9th', 5], ['Major', [0, 4, 7]], ['Minor', [0, 3, 7]], ['Minor 7', [0, 3, 7, 10]], ['Dom 7', [0, 4, 7, 10]], ['Sus 2', [0, 2, 7]], ['Sus 4', [0, 5, 7]], ['Dim', [0, 3, 6]], ['Power', [0, 7, 12]]];
const drums = () => S.eng === 5, scaleOf = () => drums() ? null : SCALES[S.scale.t][1], inScale = (n) => { const s = scaleOf(); return !s || s.includes((((n - S.scale.r) % 12) + 12) % 12); };
function notes(n) {
  if (drums()) return [48 + n - base()]; // same 24 sounds in every octave
  while (!inScale(n)) n--;
  const c = CHORDS[S.chord][1]; if (!c) return [n];
  if (Array.isArray(c)) return c.map((i) => n + i);
  const s = scaleOf(), M = s || SCALES[1][1], r = s ? S.scale.r : n % 12, rel = n - r, o = Math.floor(rel / 12), d = M.indexOf(rel - o * 12);
  return Array.from({ length: c }, (_, i) => { const q = d + i * 2; return r + 12 * (o + Math.floor(q / M.length)) + M[q % M.length]; });
}
const held = new Map(), cnt = {}, base = () => 53 + S.oct * 12;
function light() { const on = new Set(), b0 = drums() ? 48 : base(), co = new Set(sq.on ? sqn.map((n) => n - b0) : []); for (const h of held.values()) if (h.k != null) { on.add(h.k); h.ns.forEach((n) => co.add(n - b0)); } $$('#keys [data-n]').forEach((k) => { const n = +k.dataset.n; k.classList.toggle('on', on.has(n)); k.classList.toggle('co', !on.has(n) && co.has(n)); }); }
const solo = () => !drums() && S.voice[S.eng].m > 0;
const stop = (h) => { if (!h.mute) h.ns.forEach((n) => { if (--cnt[n] <= 0) { cnt[n] = 0; send({ k: 'off', n }); } }); };
function press(id, k, v) {
  const old = held.get(id); if (old && old.k === k) return;
  if (k == null) { if (old && old.k != null) stop(old); held.set(id, { k: null }); feed(); light(); return; }
  const ns = notes(base() + k); if (old && old.k != null) { if (old.ns.join() === ns.join()) { old.k = k; light(); return; } if (!solo()) stop(old); }
  const fresh = ![...held.values()].some((h) => h.k != null), m = S.sq.m, mute = sq.on && !sq.write;
  held.set(id, { k, ns, mute });
  if (mute) { ns.forEach(hit); if (LIST(m) && !steps0()) toast('This pattern is empty. Fill it, or turn Seq off'); if (LIST(m)) { if (S.sq.hold && fresh && sq.keep.length && sq.last === base() + k) sq.keep = []; else { sq.keep = [...ns]; sq.last = base() + k; tune(base() + k); } feed(); } else if (m === 5) { duoKey(k); } else { if (fresh) sq.keep = []; feed(); } }
  else { for (const n of ns) { cnt[n] = (cnt[n] || 0) + 1; hit(n); send({ k: 'on', n, v: ns.length > 1 ? v * .72 : v }); } if (sq.write && S.sq.m === 0) { S.sq.steps[sq.at] = [...ns]; move(1); } }
  if (solo() && old && old.k != null) stop(old); // one line: a finger sliding to the next key ties the two notes
  light();
}
function release(id) { const h = held.get(id); held.delete(id); if (h && h.k != null) stop(h); if (h?.mute && LIST(S.sq.m) && !S.sq.hold) { const o = [...held.values()].filter((x) => x.k != null && x.mute).pop(); if (o) tune(base() + o.k); } feed(); light(); }
const tune = (n) => { sq.tr = n - 60; seqSend(); }; // C3 plays the pattern as written, any other key moves all of it by the same interval; drums change pitch
/* ---- sequencers: settings live here, timing lives in worklet.js ---- */
const MODES = ['Steps', 'Grid', 'Arp', 'Rain', 'Draw', 'Duo'], ORDER = [0, 1, 4, 5, 2, 3], LIST = (m) => m < 2 || m === 4;
const TRIGS = [['All', []], ['1 of 2', [1, 0]], ['3 of 4', [1, 1, 0, 1]], ['3 in 8', [1, 0, 0, 1, 0, 0, 1, 0]], ['5 in 8', [1, 0, 1, 1, 0, 1, 1, 0]], ['Bursts', [1, 1, 1, 0, 0, 0, 1, 0]]], WAYS = ['Forward', 'Reverse', 'Both', 'Random'], ADDS = [['None', 0], ['Octave', 12], ['Fifth', 7], ['Ninth', 14]];
const RATES = [['1/4', 1], ['1/8', .5], ['1/8 T', 1 / 3], ['1/16', .25], ['1/16 T', 1 / 6], ['1/32', .125]], FALLS = [['Drizzle', [3, 4, 5, 7, 6, 8, 9, 11]], ['Shower', [2, 3, 4, 5, 3, 4, 5, 6]], ['Slow', [8, 11, 13, 16, 9, 12, 14, 15]], ['Even', [4, 8, 4, 8, 4, 8, 4, 8]]];
const DROW = [0, 2, 3, 4, 6, 8, 11, 14], DNAME = ['Kick', 'Snare', 'Rim', 'Clap', 'Hat', 'Open', 'Tom', 'Bell'];
const sq = { on: false, write: false, at: 0, tr: 0, keep: [], duo: [], sel: 0, last: null }; let sqi = -1, sqn = [], rip = [];
const steps0 = () => S.sq.m === 0 ? S.sq.steps.slice(0, S.sq.len).some((x) => x.length) : S.sq.m === 1 ? bits().some(Boolean) : S.sq.line.some((y) => y >= 0);
const snap = (n) => { if (!drums()) while (!inScale(n)) n--; return n; };
const rowNote = (r) => { if (drums()) return base() + DROW[r]; const sc = scaleOf(), M = sc || SCALES[8][1], b = 60 + (sc ? S.scale.r : 0); return b + 12 * Math.floor(r / M.length) + M[r % M.length]; };
const bits = () => drums() ? S.sq.drum : S.sq.tune;
function seqSend() {
  const q = S.sq, m = q.m, steps = m === 0 ? q.steps.map((x) => x.map((n) => n < 0 ? -1 : drums() ? n : snap(n + sq.tr))) : m === 1 ? Array.from({ length: 16 }, (_, i) => bits().flatMap((b, r) => b >> i & 1 ? notes(rowNote(r) + (drums() ? 0 : sq.tr)) : [])) : m === 4 ? q.line.slice(0, q.pts ? 16 : 32).map((y) => y < 0 ? [] : notes(rowNote(drums() ? y % 8 : y) + (drums() ? 0 : sq.tr))) : [];
  send({ k: 'seq', v: { on: sq.on, tune: drums() && LIST(m) ? sq.tr : 0, kind: LIST(m) ? 'list' : m === 2 ? 'arp' : m === 5 ? 'duo' : 'rain', steps, len: m === 4 ? steps.length : q.len, mode: q.mode, trig: m === 0 || m === 2 ? TRIGS[q.trig][1] : [], add: ADDS[q.add][1], rate: SR * 60 / S.bpm * RATES[q.rate][1], swing: [0, .16, .33][q.swing], gate: q.gate === 2 && S.voice[S.eng].m === 2 && !drums() ? 1.05 : [.25, .55, .95][q.gate], dir: q.dir, oct: q.oct + 1, lens: FALLS[q.fall][1], chance: [1, .75, .5][q.chance], bounce: q.bounce } });
  if (m === 5) duoSend(false);
}
// Duo: a level per step. 0 rest, 1 the key itself, 2 an octave up, 3 a fifth up
const duoLane = (w) => ({ id: w, steps: S.sq.duo[w].map((l) => l ? notes(base() + WK[w] + (drums() ? 0 : [0, 0, 12, 7][l])) : []) });
const duoSend = (fresh) => send({ k: 'duo', fresh, lanes: sq.duo.map(duoLane) }), white = (k) => WK.includes(k) ? WK.indexOf(k) : WK.indexOf(k - 1);
function duoKey(k) { const w = white(k); sq.sel = w; if (sq.duo.includes(w)) { if (S.sq.hold) sq.duo = sq.duo.filter((x) => x !== w); } else sq.duo = [...sq.duo, w].slice(-2); duoSend(true); dirty = true; }
function feed() {
  if (!sq.on) return;
  if (LIST(S.sq.m)) { if (!S.sq.hold) sq.keep = [...held.values()].flatMap((h) => h.k != null && h.mute ? h.ns : []); idle(); send({ k: 'held', ns: sq.keep }); return; }
  if (S.sq.m === 5) { if (!S.sq.hold) { const d = [...held.values()].filter((h) => h.k != null && h.mute).map((h) => white(h.k)), n = sq.duo.filter((w) => d.includes(w)); if (n.length !== sq.duo.length) { sq.duo = n; duoSend(false); dirty = true; } } idle(); return; }
  const now = [...new Set([...held.values()].flatMap((h) => h.k != null && h.mute ? h.ns : []))]; if (S.sq.hold) { sq.keep = [...new Set([...sq.keep, ...now])]; } else sq.keep = now; idle(); send({ k: 'held', ns: sq.keep }); dirty = true; }
const live = () => sq.on && (S.sq.m === 5 ? sq.duo : sq.keep).length > 0, idle = () => { if (!live()) { sqi = -1; sqn = []; dirty = true; } };
const move = (d) => { sq.at = (sq.at + d + S.sq.len) % S.sq.len; seqSend(); ui(); };
function run(on) { [...held.keys()].forEach(release); sq.on = on; sq.keep = []; sq.duo = []; sqi = -1; sqn = []; if (on && S.sq.m !== 0) sq.write = false; send({ k: 'held', ns: [] }); send({ k: 'duo', lanes: [] }); seqSend(); light(); ui(); if (on) toast(S.sq.hold ? 'Tap a key to start the sequence' : 'Hold a key to play the sequence'); }
const cyc = (label, names, key, after) => el('button', { onclick: () => { S.sq[key] = (S.sq[key] + 1) % names.length; after?.(); seqSend(); ui(); } }, el('small', { textContent: label }), names[S.sq[key]]);
const act = (t, f, on) => { const b = el('button', { textContent: t, onclick: f }); if (on != null) b.setAttribute('aria-pressed', on); return b; };
$('#seq').onclick = () => run(!sq.on);
function sqUi() {
  const q = S.sq, m = q.m; $('#seq').setAttribute('aria-pressed', sq.on); $('#screen').classList.toggle('sq', page === 'seq' && fxed < 0); if (page !== 'seq') return; if (fxed < 0) $('#sname').textContent = MODES[m];
  $('#sqm').replaceChildren(...ORDER.map((i) => act(MODES[i], () => { q.m = i; sq.write = false; sq.tr = 0; run(true); }, i === m)));
  const len = el('button', { onclick: () => { q.len = q.len >= 16 ? 4 : q.len + 1; sq.at %= q.len; seqSend(); ui(); } }, el('small', { textContent: 'Length' }), String(q.len)), hold = act('Hold', () => { q.hold = !q.hold; if (!q.hold) { sq.keep = []; if (sq.duo.length) { sq.duo = []; duoSend(false); } feed(); } ui(); toast(q.hold ? 'Keeps playing after you let go' : 'Plays only while you hold a key'); }, q.hold);
  const way = () => cyc('Direction', WAYS, 'dir'), trig = () => cyc('Pattern', TRIGS.map((x) => x[0]), 'trig'); if (LIST(m) && q.dir > 3) q.dir = 0;
  const own = m === 0 ? [act('Write', () => { sq.write = !sq.write; if (sq.write) { [...held.keys()].forEach(release); toast('Play keys to fill the steps'); } ui(); }, sq.write), act('Rest', () => { q.steps[sq.at] = []; move(1); }), act('Tie', () => { q.steps[sq.at] = [-1]; move(1); }), act('Back', () => { sq.at = (sq.at - 1 + q.len) % q.len; q.steps[sq.at] = []; move(0); }), act('Clear', () => { q.steps = q.steps.map(() => []); sq.at = 0; sq.tr = 0; seqSend(); ui(); }), len, trig(), way(), hold]
    : m === 1 ? [act('Clear', () => { bits().fill(0); seqSend(); ui(); }), len, way(), hold]
    : m === 4 ? [act('Clear', () => { q.line.fill(-1); seqSend(); ui(); }), cyc('Points', ['32', '16'], 'pts'), way(), hold]
    : m === 5 ? [act('Clear key', () => { q.duo[sq.sel].fill(0); seqSend(); ui(); }), hold, cyc('Two keys', ['Join', 'Replace', 'Fill in'], 'mode')]
    : m === 2 ? [hold, cyc('Order', ['Up', 'Down', 'Bounce', 'Random', 'Played'], 'dir'), cyc('Octaves', ['1', '2', '3'], 'oct'), cyc('Add', ADDS.map((x) => x[0]), 'add'), trig()]
    : [hold, cyc('Rain', FALLS.map((f) => f[0]), 'fall'), cyc('Chance', ['100 %', '75 %', '50 %'], 'chance'), cyc('Bounce', ['None', 'One', 'Two'], 'bounce')];
  $('#sqc').classList.toggle('dense', own.length > 6);
  $('#sqc').replaceChildren(...own, cyc('Rate', RATES.map((x) => x[0]), 'rate'), cyc('Swing', ['None', 'Light', 'Heavy'], 'swing'), cyc('Gate', ['Short', 'Medium', 'Long'], 'gate'));
}
const shown = () => sq.duo.length ? sq.duo : [sq.sel];
{ const c = $('#sq'); let paintOn = null, last = ''; const cell = (e) => { const b = c.getBoundingClientRect(), l = S.sq.m === 1 ? 46 : 0; return [Math.floor((e.clientX - b.left - l) / (b.width - l) * 16), 7 - Math.floor((e.clientY - b.top) / b.height * 8)]; };
  const line = (e) => { const b = c.getBoundingClientRect(), n = S.sq.pts ? 16 : 32, x = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - b.left) / b.width * n))), y = Math.max(-1, Math.min(14, 14 - Math.floor((e.clientY - b.top) / (b.height * .94) * 15))), a = last === '' ? x : last, d = Math.sign(x - a) || 1; for (let i = a; i !== x + d; i += d) S.sq.line[i] = y; last = x; seqSend(); dirty = true; };
  const dab = (e) => { if (S.sq.m === 4) return line(e); const [x, y] = cell(e), g = bits(); if (x < 0 || x > 15 || y < 0 || y > 7 || last === x + ',' + y) return; last = x + ',' + y; if (paintOn == null) paintOn = !(g[y] >> x & 1); g[y] = paintOn ? g[y] | 1 << x : g[y] & ~(1 << x); seqSend(); dirty = true; };
  c.onpointerdown = (e) => { if (S.sq.m === 5) { const b = c.getBoundingClientRect(), x = Math.floor((e.clientX - b.left - 46) / (b.width - 46) * 16), w = shown()[e.clientY - b.top > b.height / 2 ? 1 : 0]; if (w == null) return; sq.sel = w; if (x >= 0 && x < 16) { S.sq.duo[w][x] = (S.sq.duo[w][x] + 1) % (drums() ? 2 : 4); seqSend(); } ui(); } else if (S.sq.m === 1 || S.sq.m === 4) { c.setPointerCapture(e.pointerId); paintOn = null; last = ''; dab(e); } else if (S.sq.m === 0) { const x = cell(e)[0]; if (x >= 0 && x < S.sq.len) { sq.at = x; if (!sq.write) { sq.write = true; toast('Writing from step ' + (x + 1)); } ui(); } } };
  c.onpointermove = (e) => c.hasPointerCapture(e.pointerId) && dab(e); c.onpointerup = () => save(); }
function drawSeq() {
  const [AC, HOT] = Scenes.pal(S.eng, -1);
  const c = $('#sq'), g = c.getContext('2d'), W = c.width, H = c.height, k = Math.min(2, devicePixelRatio || 1), m = S.sq.m, q = S.sq, box = (x, y, w, h, f, r = 6) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r * k); g.fill(); };
  if (!W || !H) return false; g.clearRect(0, 0, W, H); g.font = `600 ${13 * k}px "Familjen Grotesk",sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center';
  if (m === 0) { const w = W / 16, all = q.steps.flat().filter((n) => n >= 0), lo = Math.min(...all, 60) - 1, hi = Math.max(...all, 60) + 1;
    q.steps.forEach((ns, i) => { const on = live() && sqi === i; g.globalAlpha = i < q.len ? 1 : .25; box(i * w + 2 * k, 0, w - 4 * k, H - 22 * k, on ? HOT : i % 4 ? '#1E2123' : '#2C3033'); if (sq.write && sq.at === i) { g.strokeStyle = '#FFFFFF'; g.lineWidth = 3 * k; g.stroke(); }
      if (ns[0] === -1) box(i * w - 2 * k, H / 2 - 13 * k, w - 2 * k, 5 * k, AC, 3); else for (const n of ns) box(i * w + 7 * k, (H - 34 * k) * (1 - (n - lo) / (hi - lo)) , w - 14 * k, 10 * k, on ? '#1B211F' : AC, 5); g.fillStyle = '#FFFFFF'; g.fillText(ns[0] === -1 ? 'tie' : ns.length ? ROOTS[ns[0] % 12] : '·', i * w + w / 2, H - 9 * k); }); g.globalAlpha = 1; return false; }
  if (m === 1) { const l = 46 * k, w = (W - l) / 16, h = H / 8, b = bits();
    for (let r = 0; r < 8; r++) { const y = (7 - r) * h; g.fillStyle = '#FFFFFF'; g.textAlign = 'left'; g.fillText(drums() ? DNAME[r] : ROOTS[rowNote(r) % 12], 0, y + h / 2); for (let i = 0; i < 16; i++) { g.globalAlpha = i < q.len ? 1 : .25; const on = b[r] >> i & 1, now = live() && sqi === i; box(l + i * w + 1.5 * k, y + 1.5 * k, w - 3 * k, h - 3 * k, on ? now ? HOT : AC : now ? '#4A4380' : i % 4 ? '#1E2123' : '#2C3033', 5); } } g.globalAlpha = 1; return false; }
  if (m === 4) { const n = q.pts ? 16 : 32, w = W / n, h = H * .94 / 15; // one line, drawn with a finger, read from left to right
    for (let i = 0; i < n; i++) { if (live() && sqi === i) box(i * w, 0, w, H, '#2C3033', 4); if (i % 4 === 0) { g.fillStyle = '#26292B'; g.fillRect(i * w, 0, 2 * k, H); } }
    g.strokeStyle = AC; g.lineWidth = 1.6 * k; g.lineJoin = g.lineCap = 'round'; g.beginPath(); let up = true; for (let i = 0; i < n; i++) { const y = q.line[i]; if (y < 0) { up = true; continue; } const X = (i + .5) * w, Y = (14 - y + .5) * h; up ? g.moveTo(X, Y) : g.lineTo(X, Y); up = false; } g.stroke();
    for (let i = 0; i < n; i++) if (q.line[i] >= 0) { const now = live() && sqi === i; g.fillStyle = now ? HOT : '#FFFFFF'; g.beginPath(); g.arc((i + .5) * w, (14 - q.line[i] + .5) * h, (now ? 9 : 4) * k, 0, 7); g.fill(); } return false; }
  if (m === 5) { const l = 46 * k, w = (W - l) / 16, L = shown(), h = H / 2; // two ribbons, one per key; taller blocks are higher notes
    for (let r = 0; r < 2; r++) { const id = L[r], y0 = r * h; g.fillStyle = id === sq.sel ? HOT : '#FFFFFF'; g.textAlign = 'left'; g.fillText(id == null ? '' : ROOTS[(base() + WK[id]) % 12] + (id > 6 ? ' +' : ''), 0, y0 + h / 2);
      for (let i = 0; i < 16; i++) { const v = id == null ? 0 : q.duo[id][i], now = live() && sqi === i; g.globalAlpha = id == null ? .35 : 1; box(l + i * w + 2 * k, y0 + 4 * k, w - 4 * k, h - 8 * k, now ? '#4A4380' : i % 4 ? '#1E2123' : '#2C3033', 8); if (v) { const z = (h - 8 * k) * [0, .4, 1, .7][v]; box(l + i * w + 2 * k, y0 + h - 4 * k - z, w - 4 * k, z, now ? HOT : AC, 8); } } } g.globalAlpha = 1; return false; }
  const ns = sq.keep; if (!sq.on || !ns.length) { g.fillStyle = '#FFFFFF'; g.font = `600 ${17 * k}px "Familjen Grotesk",sans-serif`; g.fillText(!sq.on ? 'Seq is off. Turn it on at the top' : q.hold ? 'Tap a few notes' : 'Hold a few notes', W / 2, H / 2); return false; }
  if (m === 2) { const p = q.dir === 4 ? [...ns] : [...ns].sort((a, b) => a - b), a = []; for (let o = 0; o <= q.oct; o++) for (const n of p) { a.push(n + 12 * o); if (q.add) a.push(n + 12 * o + ADDS[q.add][1]); } const lo = Math.min(...a), hi = Math.max(...a, lo + 1), w = Math.min(W / a.length, 90 * k), x0 = (W - w * a.length) / 2;
    a.forEach((n, i) => { const y = H - (n - lo) / (hi - lo) * (H - 50 * k) - 32 * k; box(x0 + i * w + 3 * k, y, w - 6 * k, H - y, i === sqi ? HOT : AC, 10); g.fillStyle = '#1B211F'; g.fillText(ROOTS[n % 12], x0 + i * w + w / 2, y + 16 * k); }); return false; }
  const t = performance.now(), n = Math.min(8, ns.length), w = W / n, G = H - 26 * k; g.strokeStyle = '#FFFFFF'; rip = rip.filter((r) => t - r.t < 900); // rain: a drop per note, and rings where it lands
  g.lineWidth = 1.2 * k; g.beginPath(); g.moveTo(0, G); g.lineTo(W, G); g.stroke();
  for (let d = 0; d < n; d++) { const x = w * (d + .5), l = rip.filter((r) => r.d === d); for (const r of l) { const a = (t - r.t) / 900; g.globalAlpha = 1 - a; g.lineWidth = 1.2 * k; g.beginPath(); g.ellipse(x, G, 8 * k + a * w * .42, 3 * k + a * 13 * k, 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
    const e = l.length ? Math.min(1, (t - l[l.length - 1].t) / 420) : 1, y = 14 * k + (G - 40 * k) * (1 - e) , R = 9 * k; g.fillStyle = e < 1 ? HOT : '#FFFFFF'; g.beginPath(); g.moveTo(x, y - R * 1.6); g.quadraticCurveTo(x + R * 1.3, y + R * .2, x, y + R); g.quadraticCurveTo(x - R * 1.3, y + R * .2, x, y - R * 1.6); g.fill(); g.fillStyle = '#FFFFFF'; g.fillText(ROOTS[ns[d] % 12], x, H - 9 * k); }
  return rip.length > 0;
}
function keysUi() {
  const s = scaleOf(); $$('#keys [data-n]').forEach((k) => { const n = base() + +k.dataset.n; k.classList.toggle('out', !inScale(n)); k.classList.toggle('root', !!s && n % 12 === S.scale.r); });
  const lo = 2 + S.oct; $('#ov').textContent = `F${lo} – E${lo + 2}`; $('#ou').disabled = S.oct >= 3; $('#od').disabled = S.oct <= -2;
  const t = S.scale.t; $('#scale b').textContent = t ? ROOTS[S.scale.r] + ' ' + SCALES[t][0] : 'Off'; $('#chord b').textContent = CHORDS[S.chord][0];
  $('#scale').classList.toggle('set', t > 0 && !drums()); $('#chord').classList.toggle('set', S.chord > 0 && !drums()); $('#scale').disabled = $('#chord').disabled = drums();
}
const choose = (cls, names, get, set) => { const g = el('div', { className: 'opt ' + cls }), mark = () => [...g.children].forEach((b, i) => b.setAttribute('aria-pressed', i === get())); names.forEach((n, i) => g.append(el('button', { textContent: n, onclick: () => { [...held.keys()].forEach(release); set(i); mark(); seqSend(); ui(); } }))); mark(); return g; };
const done = () => el('div', { className: 'act' }, el('button', { className: 'go', textContent: 'Done', onclick: () => $('#dlg').close() }));
$('#scale').onclick = () => sheet('Scale', el('p', { textContent: 'Keys outside the scale turn dark and play the nearest scale note below.' }), choose('r', ROOTS, () => S.scale.r, (i) => { S.scale.r = i; }), choose('', SCALES.map((x) => x[0]), () => S.scale.t, (i) => S.scale.t = i), done());
$('#chord').onclick = () => sheet('Chords', el('p', { textContent: 'One key plays a whole chord. Triad, 7th and 9th follow your scale. The others keep the same shape on every key.' }), choose('', CHORDS.map((x) => x[0]), () => S.chord, (i) => S.chord = i), done());
const touch = 'ontouchstart' in window;
const at = (e) => { const k = document.elementFromPoint(e.clientX, e.clientY)?.closest('#keys [data-n]'); if (!k) return [null, 0]; const r = k.getBoundingClientRect(); return [+k.dataset.n, .5 + .5 * Math.min(1, Math.max(0, (e.clientY - r.top) / r.height * 1.2))]; };
$('#keys').onpointerdown = (e) => { if (touch && e.pointerType === 'touch') return; e.preventDefault(); try { e.target.releasePointerCapture(e.pointerId); } catch (x) {} held.set(e.pointerId, { k: null }); press(e.pointerId, ...at(e)); };
addEventListener('pointermove', (e) => { if (held.has(e.pointerId)) press(e.pointerId, ...at(e)); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => held.has(e.pointerId) && release(e.pointerId));
// fingers are read straight from touch events: Safari can drop pointer events on a surface that blocks scrolling
{ const K = $('#keys'), each = (e, f) => { for (const x of e.changedTouches) f('t' + x.identifier, x); };
  K.addEventListener('touchstart', (e) => { if (ctx?.state === 'running') e.preventDefault(); each(e, (id, x) => press(id, ...at(x))); }, { passive: false });
  K.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); each(e, (id, x) => held.has(id) && press(id, ...at(x))); }, { passive: false });
  for (const t of ['touchend', 'touchcancel']) K.addEventListener(t, (e) => each(e, (id) => held.has(id) && release(id))); } addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('gesturestart', (e) => e.preventDefault());
addEventListener('blur', () => { [...held.keys()].forEach(release); if (!sq.on) send({ k: 'panic' }); });
const PC = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyR: 5, KeyF: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16 };
addEventListener('keydown', (e) => { if (!node || e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('#dlg').open) return; const i = PC[e.code] ?? -1; if (i >= 0) press(e.code, i, .85); else if (e.code === 'KeyZ') oct(-1); else if (e.code === 'KeyX') oct(1); else if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); $('#play').click(); } });
addEventListener('keyup', (e) => held.has(e.code) && release(e.code));
const oct = (d) => { [...held.keys()].forEach(release); S.oct = Math.max(-2, Math.min(3, S.oct + d)); seqSend(); ui(); }; $('#ou').onclick = () => oct(1); $('#od').onclick = () => oct(-1);

/* ---- transport ---- */
$('#play').onclick = () => { if (inAlbum()) aon ? astop() : aplay(); else send({ k: 'play', on: !playing }); }; $('#rec').onclick = () => { if (!recording) { if (rev) { rev = false; send({ k: 'rev', on: false }); } if (S.trk[S.arm].mute) toast(`Track ${S.arm + 1} is muted: you will not hear it back`); } send({ k: 'rec', on: !recording }); };
$('#home').onclick = () => { if (inAlbum()) { aseek(aside, 0); return; } view.free = false; send({ k: 'seek', p: S.loop.on ? S.loop.a : 0 }); }; $('#undo').onclick = () => { send({ k: 'undo' }); toast('Last tape change undone'); };
const bpm = (d) => { S.bpm = Math.max(40, Math.min(220, S.bpm + d)); send({ k: 'click', on: S.click, bpm: S.bpm }); seqSend(); ui(); };
for (const [id, d] of [['#bpmup', 1], ['#bpmdn', -1]]) { let h; const b = $(id), stop = () => clearInterval(h); b.onclick = () => bpm(d); b.onpointerdown = () => { stop(); let w = 0; h = setInterval(() => ++w > 4 && bpm(d), 90); }; b.onpointerup = b.onpointerleave = b.onpointercancel = stop; }
$('#click').onclick = () => { S.click = !S.click; bpm(0); };
$$('[data-go]').forEach((b) => b.onclick = () => go(b.dataset.go)); $('#mini').onclick = () => go('tape');
const go = (v) => { if (v === 'album') { if (playing || recording) send({ k: 'play', on: false }); } else astop(); document.body.dataset.view = v; transport(); size(); dirty = true; if (v === 'export') xrows(); };

/* ---- tape screen ---- */
const TRKC = ['#5A84FF', '#57EFA4', '#FF5266', '#CFCBFA', '#35A592', '#8E85DE', '#9DB4FF', '#FF98A3'];
/* the master section, on everything you hear but the click and the album: EQ, then the effects with their own settings, then Out (levels and drive) */
const mstage = (d, key) => ({ ...d, on: () => S[key].on, val: () => S[key].v, flip: () => { S[key].on = !S[key].on; send({ k: key, ...S[key] }); }, tell: () => send({ k: key, ...S[key] }) });
const MS = [mstage(MST.EQ, 'meq'), ...FX.map((f, e) => ({ ...f, on: () => S.mon[e], val: () => S.mfx[e], flip: () => { S.mon[e] = !S.mon[e]; send({ k: 'mfxon', e, on: S.mon[e] }); }, tell: () => send({ k: 'mfx', e, v: S.mfx[e] }) })), mstage(MST.OUT, 'mout')];
let mfed = 0; $('#tfd').innerHTML = KNOBS; const mdials = $$('#tfd .dial');
const mset = (i, v) => { const m = MS[mfed]; m.val()[i] = Math.max(0, Math.min(1, v)); m.tell(); face(mdials[i], m.val()[i], m.d[i]); save(); };
mdials.forEach((d, i) => turn(d, () => MS[mfed].val()[i], (v) => mset(i, v), () => MS[mfed].v[i]));
MS.forEach((m, i) => $('#tfb').append(el('button', { textContent: m.n, onclick: () => { if (!m.on() || mfed === i) m.flip(); mfed = i; ui(); } })));
$('#mfx').onclick = () => { $('#tfx').hidden = !$('#tfx').hidden; if (!MS[mfed].on()) mfed = Math.max(0, MS.findIndex((m) => m.on())); ui(); };
function mfxUi() { const n = MS.filter((m) => m.on()).length, b = $('#mfx'), now = MS[mfed]; b.textContent = n ? 'Master ' + n : 'Master'; b.setAttribute('aria-pressed', n > 0); b.setAttribute('aria-expanded', !$('#tfx').hidden); [...$('#tfb').children].forEach((x, i) => { x.setAttribute('aria-pressed', MS[i].on()); x.classList.toggle('ed', i === mfed); }); mdials.forEach((d, i) => face(d, now.val()[i], now.d[i])); $('#tfd').classList.toggle('off', !now.on()); }
for (let t = 0; t < NT; t++) {
  const k = () => S.trk[t], upd = () => { send({ k: 'trk', t, v: { ...k() } }); ui(); };
  const setPan = (v) => { v = Math.max(-1, Math.min(1, v)); k().pan = Math.abs(v) < .06 ? 0 : Math.round(v * 100) / 100; upd(); };
  const pan = el('button', { className: 'p', ariaLabel: 'Pan, track ' + (t + 1) + '. Drag left or right, double tap for centre' }); pan.setAttribute('role', 'slider'); pan.setAttribute('aria-valuemin', -100); pan.setAttribute('aria-valuemax', 100);
  { let x = 0, v = 0; pan.onpointerdown = (e) => { pan.setPointerCapture(e.pointerId); x = e.clientX; v = k().pan; }; pan.onpointermove = (e) => { if (pan.hasPointerCapture(e.pointerId) && Math.abs(e.clientX - x) > 2) setPan(v + (e.clientX - x) / 80); };
    pan.ondblclick = () => setPan(0); pan.onkeydown = (e) => { const d = { ArrowRight: .1, ArrowUp: .1, ArrowLeft: -.1, ArrowDown: -.1 }[e.key]; if (d) { e.preventDefault(); setPan(k().pan + d); } }; }
  $('#heads').append(el('div', { className: 'hd', style: '--t:' + TRKC[t] },
    el('button', { className: 'n', textContent: t + 1, ariaLabel: 'Arm track ' + (t + 1), onclick: () => { S.arm = t; send({ k: 'arm', t }); ui(); } }),
    el('button', { className: 'm', textContent: 'Mute', onclick: () => { k().mute = !k().mute; upd(); } }), el('button', { className: 's', textContent: 'Solo', onclick: () => { k().solo = !k().solo; upd(); } }),
    el('button', { className: 'v', ariaLabel: 'Volume and pan, track ' + (t + 1), onclick: () => {
      const r = (n, min, max, v, f) => { const i = el('input', { type: 'range', min, max }); i.value = v; i.oninput = () => { f(+i.value); upd(); }; return el('label', {}, el('span', { textContent: n }), i); };
      sheet('Track ' + (t + 1), r('Volume', 0, 125, k().g * 100, (v) => k().g = v / 100), r('Pan', -100, 100, k().pan * 100, (v) => k().pan = Math.abs(v) < 6 ? 0 : v / 100),
        el('div', { className: 'act' }, el('button', { textContent: 'Erase track', onclick: () => { send({ k: 'clear', t }); $('#dlg').close(); toast(`Track ${t + 1} erased. Undo brings it back`); } }), el('button', { className: 'go', textContent: 'Done', onclick: () => $('#dlg').close() }))); } }), pan));
}
const loopSend = () => { send({ k: 'loop', ...S.loop }); ui(); };
$('#loop').onclick = () => { S.loop.on = !S.loop.on; loopSend(); };
const edit = (k) => () => { send({ k, t: S.arm, a: Math.floor(S.loop.a), b: Math.floor(S.loop.b) }); }; $('#cut').onclick = edit('cut'); $('#lift').onclick = edit('lift');
$('#paste').onclick = () => { send({ k: 'paste', t: S.arm }); toast(`Pasted on track ${S.arm + 1}`); }; $('#rev').onclick = () => { rev = !rev; send({ k: 'rev', on: rev }); $('#rev').setAttribute('aria-pressed', rev); };
$('#speed').oninput = (e) => { let v = +e.target.value; if (Math.abs(v - 100) < 4) v = 100; S.speed = v / 100; send({ k: 'speed', v: S.speed }); ui(); };
const zoomUi = () => { const s = Math.round(view.n / SR); $('#zoom').textContent = s < 60 ? s + ' s' : s % 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s / 60 + ' min'; };
$('#zoom').onclick = () => { view.n = view.n < SR * 30 ? SR * 30 : view.n < SR * 120 ? SR * 120 : view.n < SR * SECS ? SR * SECS : SR * 30; view.a = 0; view.free = false; ui(); };
// bars start at 0:00 and follow the tempo, four beats each, like the click. A position close to a bar line sticks to it
const barLen = () => SR * 240 / S.bpm; let ghost = null; // ghost: where the cursor is being dragged, before it is let go
{ const c = $('#lc'); let x0 = 0, a0 = 0, drag = false, grab = false; const P = (e) => { const r = c.getBoundingClientRect(); return Math.max(0, Math.min(SR * SECS - 1, view.a + (e.clientX - r.left) / r.width * view.n)); };
  const near = (p) => { const b = barLen(), q = Math.round(p / b) * b; return q < SR * SECS && Math.abs(q - p) <= 24 * view.n / c.getBoundingClientRect().width ? q : p; };
  const start = (p) => { const q = near(p); return q === p ? p : q && Math.floor(q) + 1; }; // one sample past the line, so the sequencers and the click see the new bar
  const edge = (p) => { const b = SR * 60 / S.bpm; return S.click ? Math.round(p / b) * b : near(p); };
  // right button: left and right scroll the tape, up and down zoom in and out around the pointer
  let mv = null; const look = (e) => { const r = c.getBoundingClientRect(), dx = e.clientX - mv.x, dy = e.clientY - mv.y; if (!mv.ax) { if (Math.hypot(dx, dy) < 6) return; mv.ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; }
    if (mv.ax === 'x') view.a = mv.a - dx / r.width * view.n; else { view.n = Math.max(SR * 4, Math.min(SR * SECS, mv.n * 2 ** (dy / 80))); view.a = mv.p - (mv.x - r.left) / r.width * view.n; zoomUi(); }
    view.a = Math.max(0, Math.min(SR * SECS - view.n, view.a)); view.free = true; dirty = true; };
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); if (e.button === 2) { mv = { x: e.clientX, y: e.clientY, a: view.a, n: view.n, p: P(e), ax: '' }; return; } mv = null; x0 = e.clientX; a0 = P(e); drag = false; const r = c.getBoundingClientRect();
    grab = !recording && e.clientY - r.top < Math.max(44, r.height / NT) && Math.abs(x0 - r.left - (pos - view.a) / view.n * r.width) < 26; };
  c.onpointermove = (e) => { if (!c.hasPointerCapture(e.pointerId)) return; if (mv) { look(e); return; } if (Math.abs(e.clientX - x0) > 10) drag = true; if (!drag) return; dirty = true;
    if (grab) { ghost = start(P(e)); return; }
    const lo = Math.min(a0, P(e)), hi = Math.max(a0, P(e)); let a = edge(lo), b = edge(hi); if (a === b && !S.click) { a = lo; b = hi; } S.loop.a = Math.floor(a); S.loop.b = Math.floor(Math.max(b, a + 4410)); };
  c.onpointercancel = () => { if (mv) { mv = null; return; } ghost = null; if (drag && !grab) loopSend(); drag = false; dirty = true; };
  c.onpointerup = (e) => { if (mv) { mv = null; return; } if (drag && !grab) loopSend(); else { pos = start(P(e)); ghost = null; dirty = true; send({ k: 'seek', p: pos }); if (drag) return; const r = c.getBoundingClientRect(), t = Math.floor((e.clientY - r.top) / r.height * NT); if (t !== S.arm && t >= 0 && t < NT && !recording) { S.arm = t; send({ k: 'arm', t }); ui(); } } }; }

/* ---- LFO page: speed, amount, shape, destination. Every synth has its own wave ---- */
let lph = 0; const lo = () => S.lfo[S.eng], lhold = [0, 0];
// where the wave can go: the volume, the pitch, every dial of the synth and of the effects that are on
const ldest = () => { const L = [['vol', 'Volume'], ['pitch', 'Pitch'], ...ENG[S.eng].d.map((n, i) => ['p' + i, n])]; FX.forEach((f, e) => { if (S.fxon[e] || lo().dest.startsWith('f' + e)) f.d.forEach((n, i) => L.push([`f${e}.${i}`, f.n + ' ' + n.toLowerCase()])); }); return L; };
const llen = (j) => j ? ldest().length : LFO.SHAPES.length, lat = (j) => j ? Math.max(0, ldest().findIndex((x) => x[0] === lo().dest)) : lo().shape, lmid = (j) => (lat(j) + .5) / llen(j);
const lfoSend = () => { send({ k: 'lfo', e: S.eng, v: { ...lo() } }); ui(); }, lpick = (j, n) => { n = Math.max(0, Math.min(llen(j) - 1, n)); if (j) lo().dest = ldest()[n][0]; else lo().shape = n; lfoSend(); };
const lget = (i) => i < 2 ? lo()[i ? 'amt' : 'rate'] : lhold[i - 2], lset = (i, v) => { v = Math.max(0, Math.min(1, v)); if (i < 2) { lo()[i ? 'amt' : 'rate'] = v; lfoSend(); } else { lhold[i - 2] = v; lpick(i - 2, Math.floor(v * llen(i - 2))); } };
/* ---- Voice page: portamento, detune, voices, mode ---- */
const vo = () => S.voice[S.eng], vhold = [0, 0], vlen = (j) => j ? 4 : 6, vat = (j) => j ? vo().m : vo().n - 2, vmid = (j) => (vat(j) + .5) / vlen(j);
const voiceSend = () => { send({ k: 'voice', e: S.eng, v: { ...vo() } }); ui(); }, vpick = (j, n) => { n = Math.max(0, Math.min(vlen(j) - 1, n)); if (n === vat(j)) return; if (j) { [...held.keys()].forEach(release); vo().m = n; seqSend(); } else vo().n = n + 2; voiceSend(); };
const vget = (i) => i < 2 ? vo()[i ? 'det' : 'port'] : vhold[i - 2], vset = (i, v) => { v = Math.max(0, Math.min(1, v)); if (i < 2) { vo()[i ? 'det' : 'port'] = v; voiceSend(); } else { vhold[i - 2] = v; vpick(i - 2, Math.floor(v * vlen(i - 2))); } };
const vtime = (x) => { const s = .01 * 300 ** x; return x <= 0 ? 'Off' : s < 1 ? Math.round(s * 1000) + ' ms' : s.toFixed(1) + ' s'; };
$('#vbar').append(...VOICES.map((n, i) => el('button', { textContent: n, onclick: () => vpick(1, i) })));
function voiceUi() {
  const o = vo(), on = voicy(); $('#vbar').hidden = !on; $('#tabs [data-p=voice]').classList.toggle('live', o.m > 0 || o.port > 0); dials.forEach((d, i) => d.classList.toggle('idle', on && (i === 1 || i === 2) && o.m !== 3)); if (!on) return;
  $('#dials').classList.add('words'); [...$('#vbar').children].forEach((b, i) => b.setAttribute('aria-pressed', i === o.m));
  const T = [vtime(o.port), '', String(o.n), VOICES[o.m]]; dials.forEach((d, i) => { face(d, i < 2 ? vget(i) : vmid(i - 2), ['Portamento', 'Detune', 'Voices', 'Mode'][i]); if (T[i]) { d.querySelector('b').textContent = T[i]; d.setAttribute('aria-valuetext', T[i]); } });
}
const lspeed = (o) => { if (o.sync) return LFO.rateOf(o)[0]; const h = LFO.hz(o, S.bpm); return h.toFixed(h < 1 ? 2 : 1) + ' Hz'; };
function lfoUi() {
  const o = lo(), on = wavy(); $('#lbar').hidden = !on; $('#dials').classList.toggle('words', on); $('#wave').style.cursor = on ? 'pointer' : ''; $('#tabs [data-p=lfo]').classList.toggle('live', o.on); if (!on) return;
  $('#lon').textContent = o.on ? 'On' : 'Off'; [['#lon', o.on], ['#lsync', o.sync], ['#lkey', o.key]].forEach(([s, v]) => $(s).setAttribute('aria-pressed', v));
  const T = [lspeed(o), '', LFO.SHAPES[o.shape], ldest()[lat(1)][1]]; dials.forEach((d, i) => { face(d, i < 2 ? lget(i) : lmid(i - 2), ['Speed', 'Amount', 'Shape', 'Destination'][i]); if (T[i]) { d.querySelector('b').textContent = T[i]; d.setAttribute('aria-valuetext', T[i]); } });
}
for (const [b, k] of [['#lon', 'on'], ['#lsync', 'sync'], ['#lkey', 'key']]) $(b).onclick = () => { lo()[k] = !lo()[k]; lfoSend(); };
$('#wave').onclick = (e) => { if (!wavy()) return; const r = $('#wave').getBoundingClientRect(), x = (e.clientX - r.left) / r.width, j = x < .76 ? 0 : 1; if (x < .22) $('#lsync').click(); else lpick(j, (lat(j) + 1) % llen(j)); };
function drawLfo(c) {
  const k = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'), o = lo(), fx = o.dest[0] === 'f', dl = fx || (o.dest !== 'pitch' && o.dest[0] === 'p'), i = +o.dest[fx ? 3 : 1]; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, c.width, c.height);
  LFO.draw(g, c.width / k, c.height / k, { o, at: lph + (still.matches ? 0 : Math.min(.1, (performance.now() - beat) / 1000) * LFO.hz(o, S.bpm)), wv, base: dl ? (fx ? S.FX[+o.dest[1]] : S.P[S.eng])[i] : 0, col: dl ? KNOB[i % 4] : '' });
}

/* ---- album: the two finished sides of an OP-1, in stereo, apart from the tape. A side is kept in drizzle-sounds as ten-second pieces, so it is never whole in memory ---- */
const AP = SR * 10, AW = SR / 10, alb = [null, null], apos = [0, 0], akey = (s, id, k) => `album-${'ab'[s]}` + (id ? `-${id}-${k}` : ''); let aside = 0, aon = null, adrag = null, aid = 0;
const dropSide = (s, id, n) => dropSounds(Array.from({ length: n }, (_, k) => akey(s, id, k)));
async function putSide(s, n, read, say) { // the new side is written in full before the old one goes
  if (!(n > 0)) throw Error('side ' + 'AB'[s] + ' is empty'); const id = newId(), N = Math.ceil(n / AP), pk = [0, 1].map(() => new Uint8Array(Math.ceil(n / AW))), old = alb[s];
  try {
    for (let k = 0; k < N; k++) { const d = await read(k * AP, Math.min(AP, n - k * AP)); for (let i = 0, w = k * AP / AW; i < d.length; i += AW * 2, w++) for (const c of [0, 1]) { let m = 0; for (let j = i + c, e = Math.min(d.length, i + AW * 2); j < e; j += 6) m = Math.max(m, Math.abs(d[j])); pk[c][w] = Math.min(255, Math.sqrt(m / 32768) * 255); }
      await putRaw(akey(s, id, k), d); say?.((k + 1) / N); await rest(); }
    await putRaw(akey(s), { id, n, pk });
  } catch (e) { await dropSide(s, id, N); throw e; }
  alb[s] = { id, n, pk }; apos[s] = 0; if (old) await dropSide(s, old.id, Math.ceil(old.n / AP)); albumUi(); stale();
}
async function cutSide(s) { const old = alb[s]; if (!old) return; alb[s] = null; apos[s] = 0; await dropSounds([akey(s)]); await dropSide(s, old.id, Math.ceil(old.n / AP)); albumUi(); stale(); }
function albumUi() { const on = alb.some(Boolean); document.body.classList.toggle('album', on); $('#atab').hidden = !on; if (on && !alb[aside]) aside = alb[0] ? 0 : 1; dirty = true; }
const inAlbum = () => document.body.dataset.view === 'album';
const transport = () => { const a = inAlbum(); $('#play').setAttribute('aria-pressed', a ? !!aon : playing); $('#rec').setAttribute('aria-pressed', recording); $('#rec').disabled = a; $('#undo').disabled = a || !undoN; dirty = true; };
const anow = (s = aside) => aon && aon.s === s ? aon.p : apos[s];
function astop(ended) { const me = aon; if (!me) return; apos[me.s] = ended || me.p >= alb[me.s].n ? 0 : me.p; aon = null; clearInterval(me.h); if (!ended) send({ k: 'albx', id: me.id }); transport(); }
function aplay() { // the audio thread mixes it in at the very end: the album is already finished, so no master section and no tape speed
  astop(); const s = aside, A = alb[s]; if (!A || !node) return; send({ k: 'play', on: false }); wake();
  const from = Math.floor(apos[s]) < A.n ? Math.floor(apos[s]) : 0, me = aon = { id: ++aid, s, p: from, next: from, h: 0, busy: false }; send({ k: 'alb', id: me.id, p: from, n: A.n });
  me.fill = async () => { if (me.busy) return; me.busy = true;
    try { while (me === aon && me.next < A.n && me.next - me.p < AP * 1.5) {
      const k = Math.floor(me.next / AP), d = await getRaw(akey(s, A.id, k)); if (me !== aon) return; if (!d) throw Error('part of it is missing'); const c = d.slice(); send({ k: 'albd', id: me.id, at: k * AP, d: c }, [c.buffer]); me.next = k * AP + d.length / 2; } }
    catch (e) { if (me === aon) { astop(); toast('This side cannot be played: ' + e.message); } } finally { me.busy = false; } };
  me.h = setInterval(me.fill, 400); me.fill(); transport();
}
const aseek = (s, p) => { const on = !!aon; astop(); aside = s; apos[s] = p; if (on) aplay(); dirty = true; };
const ALAB = 48, AX0 = 34, AX1 = 16; // the line with the letter and the time, then the margins of the picture, in screen pixels
{ const c = $('#ac'), P = (e) => { const r = c.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left - AX0) / (r.width - AX0 - AX1))) * (alb[adrag.s].n - 1); };
  c.onpointerdown = (e) => { const r = c.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * 2, s = y < 1 ? 0 : 1; if (e.button || !alb[s]) return; c.setPointerCapture(e.pointerId); adrag = { s, p: null }; if ((y - s) * r.height / 2 > ALAB) adrag.p = P(e); dirty = true; };
  c.onpointermove = (e) => { if (adrag && adrag.p !== null && c.hasPointerCapture(e.pointerId)) { adrag.p = P(e); dirty = true; } };
  c.onpointerup = () => { const a = adrag; adrag = null; if (a && (a.p !== null || a.s !== aside)) aseek(a.s, a.p ?? apos[a.s]); };
  c.onpointercancel = () => { adrag = null; dirty = true; }; }
function drawAlbum(c) {
  const k = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'), W = c.width / k, H = c.height / k, h = (H - 8) / 2, F = '"Familjen Grotesk",sans-serif', w = W - AX0 - AX1; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  for (const s of [0, 1]) { const A = alb[s], y = s * (h + 8), on = s === (adrag ? adrag.s : aside), col = s ? '#5A84FF' : '#57EFA4', p = adrag && adrag.s === s && adrag.p !== null ? adrag.p : anow(s);
    g.globalAlpha = 1; g.fillStyle = on ? '#22272B' : '#121415'; g.beginPath(); g.roundRect(0, y, W, h, 10); g.fill(); g.globalAlpha = !A ? .3 : on ? 1 : .55;
    g.fillStyle = col; g.font = '700 28px ' + F; g.textAlign = 'left'; g.fillText('AB'[s], 14, y + 34); g.font = '600 17px ' + F; g.fillStyle = '#fff'; g.fillText(A ? fmt(p) : 'Empty', 44, y + 32); if (!A) continue;
    g.fillStyle = '#A4A7AD'; g.textAlign = 'right'; g.fillText(fmt(A.n), W - AX1, y + 32); g.textAlign = 'left'; g.font = '600 12px ' + F; const top = y + ALAB, ph = (h - ALAB - 8) / 2;
    for (const j of [0, 1]) { const m = top + ph * (j + .5), B = A.pk[j]; g.fillStyle = '#A4A7AD'; g.fillText('LR'[j], 15, m + 4); g.fillStyle = col;
      for (let x = 0; x < w; x += 3) { let v = 0; for (let q = Math.floor(x / w * B.length), e = Math.max(q + 1, Math.floor((x + 3) / w * B.length)); q < e; q++) v = Math.max(v, B[q] || 0); const z = Math.max(1.5, v / 255 * (ph - 6)); g.fillRect(AX0 + x, m - z / 2, 2, z); } }
    g.fillStyle = '#E9F2EC'; g.fillRect(AX0 + p / A.n * w - 1.5, top - 2, 3, ph * 2 + 4); }
  g.globalAlpha = 1;
}

/* ---- drawing ---- */
let dirty = true;
const fit = (c) => { const r = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } };
const size = () => ['#wave', '#mc', '#lc', '#sq', '#ac'].forEach((s) => $(s).getClientRects().length && fit($(s)));
new ResizeObserver(() => { size(); dirty = true; }).observe($('main'));
function lanes(c, a, n, full) {
  const g = c.getContext('2d'), W = c.width, H = c.height, gap = full ? 4 * Math.min(2, devicePixelRatio || 1) : 2, h = (H - gap * 7) / 8, X = (p) => (p - a) / n * W; g.clearRect(0, 0, W, H);
  const step = full ? 3 : 1;
  for (let t = 0; t < NT; t++) {
    const y = t * (h + gap); g.fillStyle = full ? (t === S.arm ? '#2C3135' : '#17191B') : '#2A2E30'; g.beginPath(); g.roundRect(0, y, W, h, full ? 12 : 2); g.fill();
    g.globalAlpha = S.trk[t].mute ? .35 : 1; g.fillStyle = TRKC[t];
    for (let x = 0; x < W; x += step) { const p = a + x / W * n, p2 = a + (x + step) / W * n; if (p2 >= SR * SECS) break; let m = 0, has = false; const w = SR / BINS;
      for (let q = Math.floor(p / w), e = Math.max(q + 1, Math.min(q + 40, Math.floor(p2 / w))); q < e; q++) { const b = peaks[t][Math.floor(q / BINS)]; if (b) { has = true; if (b[q % BINS] > m) m = b[q % BINS]; } }
      if (has && m > 3) { if (full) { const z = Math.max(2, m / 255 * (h - 6)); g.fillRect(x, y + (h - z) / 2, step - 1, z); } else g.fillRect(x, y, 1, h); } }
    if (recording && t === S.arm && pos > recFrom) { g.globalAlpha = .35; g.fillStyle = '#F0603C'; g.fillRect(X(recFrom), y, X(pos) - X(recFrom), h); } g.globalAlpha = 1;
  }
  if (full) { // a dashed white line at every bar, or every few bars when they would touch
    const k = Math.min(2, devicePixelRatio || 1), b = barLen(); let every = 1; while (b * every / n * W < 14 * k) every *= 2;
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = k; g.setLineDash([5 * k, 5 * k]); g.beginPath();
    for (let i = Math.ceil(a / b / every) * every; i * b <= a + n; i += every) { const x = Math.round(X(i * b)) + (k === 1 ? .5 : 0); g.moveTo(x, 0); g.lineTo(x, H); } g.stroke(); g.setLineDash([]); }
  if (full) { g.strokeStyle = S.loop.on ? '#FFFFFF' : '#6C7478'; g.lineWidth = S.loop.on ? 5 : 3; g.setLineDash([12, 8]); g.beginPath(); g.roundRect(X(S.loop.a), 2, X(S.loop.b) - X(S.loop.a), H - 4, 14); g.stroke(); g.setLineDash([]); }
  g.fillStyle = '#E9F2EC'; const at = X(full && ghost !== null ? ghost : pos); g.fillRect(at - 2, 0, full ? 5 : 4, H);
  if (full) { const k = Math.min(2, devicePixelRatio || 1); g.beginPath(); g.roundRect(at - 9 * k, 0, 18 * k, 14 * k, [0, 0, 9 * k, 9 * k]); g.fill(); } // the grip to drag the cursor
}
const still = matchMedia('(prefers-reduced-motion: reduce)'), hit = (n) => { hits.push({ n, t: performance.now() / 1000 }); dirty = true; }; let hits = [], lvl = 0, lastDraw = 0;
function frame() {
  requestAnimationFrame(frame); if (!dirty) return; dirty = false; const v = document.body.dataset.view;
  if (v === 'play') {
    $('#mt').textContent = fmt(pos); if ($('#mc').width) lanes($('#mc'), 0, SR * SECS, false);
    if ($('#screen').classList.contains('sq')) { size(); if (drawSeq()) dirty = true; return; }
    const c = $('#wave'), k = Math.min(2, devicePixelRatio || 1), now = performance.now(); if (!c.width || !c.height) return;
    if (wavy()) { if (now - lastDraw >= 15) { lastDraw = now; drawLfo(c); } if (!still.matches) dirty = true; return; }
    if (voicy()) { if (now - lastDraw >= 31) { lastDraw = now; Scenes.voice(c.getContext('2d'), c.width / k, c.height / k, k, { t: still.matches ? 1.4 : now / 1000, eng: S.eng, ...vo() }); } if (!still.matches) dirty = true; return; }
    const calm = still.matches && !hits.some((h) => now / 1000 - h.t < 2.5); // with Reduce Motion on, the picture only moves while notes sound
    if (!calm) { dirty = true; if (now - lastDraw < 31) return; } // 30 pictures a second is enough, and kind to older iPads
    lastDraw = now; hits = hits.filter((h) => now / 1000 - h.t < 7).slice(-14); let m = 0; for (const x of wv) m = Math.max(m, Math.abs(x)); lvl += (Math.min(1, m * 1.6) - lvl) * (m * 1.6 > lvl ? .6 : .12);
    Scenes.draw(c.getContext('2d'), c.width / k, c.height / k, k, { t: now / 1000, lv: calm ? 0 : lvl, hits, eng: S.eng, fx: fxed, v: fxed >= 0 ? S.FX[fxed] : S.P[S.eng], pk: smpPk, len: smpLen, rate: (n) => 2 ** ((n - 60) / 12 + (S.P[6][0] - .5) * 2) });
  } else if (v === 'tape' && $('#lc').width) { const out = pos > view.a + view.n || pos < view.a; if (!out) view.free = false; if (out && !view.free && ghost === null && view.n < SR * SECS) view.a = Math.max(0, Math.min(SR * SECS - view.n, Math.floor(pos / view.n) * view.n)); lanes($('#lc'), view.a, view.n, true); }
  else if (v === 'album' && $('#ac').width) { drawAlbum($('#ac')); if (aon) dirty = true; }
}

/* ---- import ---- */
let found = null; const ROWS = [
  { k: 'tape', tape: true, n: 'Tape', s: (f) => f.tape.length + ' tracks, to tracks 1 to 4', e: 'Same audio', on: true }, { k: 'album', tape: true, n: 'Album', s: (f) => f.album.map((a) => 'side ' + 'AB'[a.s]).join(' and ') + ', in stereo, to the Album screen', e: 'Same audio', on: false },
  { k: 'drum', n: 'Drum kits', s: (f) => f.drum.length + ' found, sounds and slice points', e: 'Same audio', on: true }, { k: 'sample', n: 'Samples', s: (f) => f.sample.length + ' found, playable on the keyboard', e: 'Same audio', on: true },
  { k: 'synth', n: 'Synth presets', s: (f) => f.synth.length + ' found, engine, envelope and settings', e: 'Similar sound', on: true }];
const HINT = ['The 4 tape tracks', 'Sides A and B', 'Sounds and slice points', 'Playable on the keyboard', 'Engine, envelope and settings'];
function rows() {
  $('#rows').replaceChildren(...ROWS.map((r, i) => { const has = found && found[r.k].length, text = el('div', {}, el('b', { textContent: r.n }), el('small', { textContent: has ? r.s(found) : found ? 'None in this backup' : HINT[i] })), tag = el('em', { textContent: r.e, className: r.k === 'synth' ? 'ap' : '' });
    if (r.tape) return el('label', { className: 'row' + (has ? '' : ' off') }, el('input', { type: 'checkbox', checked: false, disabled: !has, id: 'r' + r.k, onchange: ready2 }), text, tag);
    return el('div', { className: 'row' + (has ? '' : ' off') }, text, tag, ...(has ? [el('button', { textContent: 'Open', onclick: () => { shelfTab = { synth: 1, drum: 2, sample: 3 }[r.k]; openPresets(); } })] : [])); })); ready2();
}
let proj = null; const ready2 = () => { const [t, a] = ['tape', 'album'].map((k) => !!$('#r' + k)?.checked); $('#doit').textContent = proj ? 'Open project' : t && a ? 'Import both' : a ? 'Import album' : 'Import tape'; $('#doit').disabled = !proj && (!found || !['tape', 'album'].some((k) => $('#r' + k)?.checked)); };
const u15 = (v, d) => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v / 32767)) : d;
async function addSounds(list) {
  const have = new Set(lib.filter((p) => p.op1).map((p) => p.eng + '|' + (p.dir || '') + '|' + p.file)), nw = []; let failed = 0, again = 0;
  for (const [n, p] of list.entries()) {
    const j = p.json, k = j.knobs || [], a = j.adsr || [], e = p.kind === 'drum' ? 5 : p.kind === 'sample' ? 6 : TYPE[j.type] ?? (/dr/.test(j.type) ? 4 : 3), q = { op1: true, file: p.name, name: p.name.replace(/[_-]+/g, ' '), dir: p.dir, eng: e };
    if (have.has(e + '|' + p.dir + '|' + p.name)) { again++; continue; }
    if (n % 5 === 0) { $('#inote').textContent = `Adding sounds, ${n + 1} of ${list.length}…`; await new Promise((r) => setTimeout(r)); }
    try {
      if (p.sound) { const d = await p.sound(); q.sid = newId(); await putSound(q.sid, d); if (e === 5) q.slots = Backup.slots(j, d.length); }
      q.p = e === 5 ? [.5, 1, 1, 0] : e === 6 ? [.5, 0, 1, 1] : [0, 1, 2, 3].map((i) => u15(k[i], .5)); q.env = e === 5 ? null : [u15(a[0], .02), u15(a[1], .6), u15(a[2], .7), u15(a[3], .4)];
      const fx = FT[j.fx_type]; if (fx != null) q.fx = [fx, [0, 1, 2, 3].map((i) => u15(j.fx_params?.[i], .4)), !!j.fx_active]; nw.push(q);
    } catch (x) { failed++; if (/space/.test(x.message)) { $('#inote').textContent = 'This device is out of space.'; break; } }
  }
  if (nw.length) { lib = [...nw, ...lib]; put('kv', 'lib', lib); } return { n: nw.length, failed, again };
}
async function take(files) {
  if (!files.length) return; $('#fname').textContent = 'Reading…'; $('#pick').disabled = true; found = null; rows();
  proj = null;
  if (files.length === 1 && /\.zip$/i.test(files[0].name)) { try { const z = await Backup.unzip(files[0]); if (z.some((x) => x.name === 'project.json')) { try { proj = await readProject(z); proj.file = files[0]; const n = proj.m.tape.filter((x) => x.length).length; $('#fname').textContent = files[0].name; $('#inote').textContent = `Drizzle project saved on ${new Date(proj.m.saved).toLocaleString()}, ${n} recorded track${n === 1 ? '' : 's'}. Opening it replaces your current tape and settings${proj.m.album?.some(Boolean) ? ', and your Album' : ''}: export them first if you want to keep them.`; } catch (e) { $('#fname').textContent = 'Could not open this project: ' + e.message; } $('#pick').disabled = false; rows(); return; } } catch (e) {} }
  try { const r = await Backup.scan([...files], (n, of) => { $('#fname').textContent = `Reading ${n} of ${of} files…`; }), by = (k) => r.presets.filter((p) => p.kind === k); found = { ...r, drum: by('drum'), sample: by('sample'), synth: by('synth') };
    $('#fname').textContent = files.length > 1 ? files.length + ' files' : files[0].name;
    if (!r.tape.length && !r.album.length && !r.presets.length) { $('#inote').textContent = 'No OP-1 sounds or tape in these files. The backup should hold .aif files.'; }
    else { const o = await addSounds(r.presets), bits = [o.n ? o.n + ' sounds added to Presets.' : o.again ? 'These sounds are already in Presets.' : 'No sounds in this backup.']; if (o.n && o.again) bits.push(o.again + ' were already there.'); if (r.dbox) bits.push(r.dbox + ' D-Box kits skipped: Drizzle has no such engine.'); if (r.bad + o.failed) bits.push(r.bad + o.failed + ' files could not be read.');
      if (r.tape.length) bits.push('To bring in the tape too, tick it: it replaces tracks 1 to 4.'); if (r.album.length) bits.push('Tick Album to hear its sides on their own screen: the tape does not change.'); $('#inote').textContent = bits.join(' '); toast(bits[0]); } }
  catch (e) { found = null; $('#fname').textContent = 'Could not read this file: ' + e.message; } $('#pick').disabled = false; rows();
}
$('#pick').onclick = () => $('#file').click(); $('#file').onchange = (e) => take([...e.target.files]).then(() => { $('#file').value = ''; }); addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); if (document.body.dataset.view === 'import') take([...e.dataTransfer.files]); });
async function lay(a, ch, t) {
  const n = Math.min(SECS, Math.ceil(a.frames / a.rate)); send({ k: 'write', t, first: true });
  for (let c = 0; c < n; c++) { const f = Backup.pcm(a, ch, c * SR, SR), d = new Int16Array(SR); let q = false; for (let i = 0; i < f.length; i++) { d[i] = Math.max(-1, Math.min(1, f[i])) * 32767; if (d[i] > 8 || d[i] < -8) q = true; } if (q) send({ k: 'write', t, c, d }, [d.buffer]); if (c % 12 === 0) await new Promise((r) => setTimeout(r)); }
  send({ k: 'write', t, last: true });
}
const TYPE = { string: 0, cluster: 1, fm: 2, pulse: 3, phase: 3, dsynth: 3, voltage: 3, digital: 4, dna: 4 }, FT = { delay: 0, spring: 1, grid: 2, nitro: 3, phone: 4, punch: 5, cwo: 6 };
$('#doit').onclick = async () => {
  if (proj) { const p = proj; proj = null; $('#doit').disabled = true; try { await openProject(p); PC_.opened?.(p.file); } catch (e) { $('#inote').textContent = 'Opening stopped: ' + e.message; } ready2(); return; }
  const b = $('#doit'), want = (k) => $('#r' + k).checked, tape = want('tape'), album = want('album'); b.disabled = true; b.textContent = 'Importing…'; send({ k: 'play', on: false }); let t = -1;
  try {
    if (tape) for (const f of found.tape) { t = f.t; $('#inote').textContent = `Tape, track ${f.t + 1} of 4…`; await lay(Backup.aiff(await f.bytes()), -1, f.t); } t = -1;
    if (album) for (const f of found.album) { const say = (q) => { $('#inote').textContent = `Album, side ${'AB'[f.s]}, ${Math.round(q * 100)} %…`; }; say(0); const a = Backup.aiff(await f.bytes()); await putSide(f.s, Math.floor(a.frames / (a.rate / SR)), (at, n) => { const L = Backup.pcm(a, 0, at, n), R = Backup.pcm(a, 1, at, n), x = new Float32Array(n * 2); for (let i = 0; i < n; i++) { x[i * 2] = L[i]; x[i * 2 + 1] = R[i]; } return i16(x); }, say); }
    $('#inote').textContent = 'Done.' + (tape ? ' The tape is on the Tape screen.' : '') + (album ? ' The Album is on its own screen, next to Tape.' : ''); toast(tape && album ? 'Tape and Album imported' : album ? 'Album imported' : 'Tape imported'); ui();
  } catch (e) { $('#inote').textContent = 'Import stopped: ' + e.message; if (t >= 0) send({ k: 'write', t, last: true }); }
  ready2();
};

/* ---- export ---- */
const asks = new Map(); let askId = 0;
const second = (t, c) => peaks[t][c] ? new Promise((ok) => { const id = ++askId; asks.set(id, ok); send({ k: 'get', t, c, id }); }) : null; // one second of one track, straight from the tape
const rest = () => new Promise((r) => setTimeout(r));
const stamp = () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; };
function tapeEnd() { let e = 0; for (const T of peaks) for (let c = SECS - 1; c >= 0; c--) if (T[c]) { let b = BINS - 1; while (b >= 0 && T[c][b] < 2) b--; if (b >= 0) { e = Math.max(e, c * SR + (b + 1) * SR / BINS); break; } } return e; }
let xLoop = false; const span = () => xLoop ? [Math.floor(S.loop.a), Math.floor(S.loop.b)] : [0, tapeEnd()];
async function halt() { if (playing || recording) { send({ k: 'play', on: false }); await new Promise((r) => setTimeout(r, 400)); } }
function master() { // the master section on its own copy of the audio core, as in the worklet. null when it is all off
  if (!MS.some((m) => m.on())) return null; const ends = MST.make(), wet = S.mon.includes(true); ends.eq(S.meq.on, S.meq.v); ends.out(S.mout.on, S.mout.v); const env = { fmod: (a, b) => a % b, exp2: (a) => 2 ** a }; for (const k of ['sin', 'cos', 'tan', 'tanh', 'exp', 'log', 'pow', 'log2', 'atan', 'log10']) env[k] = Math[k];
  const x = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(self.DRIZZLE_WASM), (c) => c.charCodeAt(0))), { env }).exports; x.init(); S.mfx.forEach((v, e) => { x.set_fx(e, ...v); x.fx_on(e, S.mon[e] ? 1 : 0); });
  const A = new Float32Array(x.memory.buffer, x.out_l(), 128), B = new Float32Array(x.memory.buffer, x.out_r(), 128); for (let i = 0; i < 8; i++) { A.fill(0); B.fill(0); x.fx_run(128); }
  return (L, R, a, b) => { for (let i = a; i < b; i += 128) { const n = Math.min(128, b - i); A.set(L.subarray(i, i + n)); B.set(R.subarray(i, i + n)); ends.pre(A, B, n); if (wet) x.fx_run(n); ends.post(A, B, n); L.set(A.subarray(0, n), i); R.set(B.subarray(0, n), i); } };
}
async function mixdown(say) { // the same sums as the tape screen: volume, pan, mute, solo, effects and the output limiter
  const fx = master(), [a, b0] = span(), tail = S.mon.includes(true) && !xLoop ? SR * 4 : 0, b = b0 + tail, f = Pack.sink(), solo = S.trk.some((k) => k.solo), G = S.trk.map((k) => { const g = !k.mute && (!solo || k.solo) ? k.g : 0, p = (k.pan + 1) * Math.PI / 4; return [g * Math.cos(p) * 1.3 / 32768, g * Math.sin(p) * 1.3 / 32768]; });
  const lim = (x) => { x *= .8; return x > 3 ? 1 : x < -3 ? -1 : x * (27 + x * x) / (27 + 9 * x * x); }; f.add(Pack.wavHead(b - a, 2));
  for (let c = Math.floor(a / SR); c * SR < b; c++) { const i0 = Math.max(0, a - c * SR), i1 = Math.min(SR, b - c * SR), L = new Float32Array(SR), R = new Float32Array(SR);
    for (let t = 0; t < NT; t++) { const [l, r] = G[t]; if (!l && !r) continue; const d = await second(t, c); if (d) for (let i = i0; i < i1; i++) { L[i] += d[i] * l; R[i] += d[i] * r; } }
    if (fx) fx(L, R, i0, i1); if (tail) for (let i = i0; i < i1; i++) { const q = b - c * SR - i; if (q < SR) { L[i] *= q / SR; R[i] *= q / SR; } } // four seconds for the echoes, the last one fades out
    const o = new Int16Array((i1 - i0) * 2); for (let i = i0; i < i1; i++) { o[(i - i0) * 2] = Math.round(lim(L[i]) * 32767); o[(i - i0) * 2 + 1] = Math.round(lim(R[i]) * 32767); } f.add(o); if (c % 5 === 0) { say((c * SR - a) / (b - a)); await rest(); } }
  return new File([f.end().blob], `Drizzle-mix-${stamp()}.wav`, { type: 'audio/wav' });
}
async function stems(say) { // raw tracks, all the same length so they line up in any studio software
  const [a, b] = span(), used = S.trk.map((_, t) => t).filter((t) => peaks[t].some(Boolean)), out = [], none = new Int16Array(SR);
  for (const [n, t] of used.entries()) { const f = Pack.sink(); f.add(Pack.wavHead(b - a, 1)); for (let c = Math.floor(a / SR); c * SR < b; c++) { const d = await second(t, c) || none; f.add(d.slice(Math.max(0, a - c * SR), Math.min(SR, b - c * SR))); if (c % 8 === 0) { say((n + (c * SR - a) / (b - a)) / used.length); await rest(); } } out.push({ name: `track-${t + 1}.wav`, ...f.end() }); }
  return new File([Pack.zip(out)], `Drizzle-tracks-${stamp()}.zip`, { type: 'application/zip' });
}
const i16 = (f) => { const d = new Int16Array(f.length); for (let i = 0; i < d.length; i++) d[i] = Math.max(-1, Math.min(1, f[i])) * 32767; return d; };
async function project(tell) {
  const sides = [0, 1].filter((s) => alb[s]), share = sides.length ? .7 : 1, say = (q) => tell(q * share);
  const files = [], meta = { app: 'drizzle', format: 1, saved: new Date().toISOString(), state: JSON.parse(JSON.stringify(S)), tape: [], album: alb.map((a) => a && { n: a.n }), lib: [], kit: S.kit ? { slots: S.kit.slots } : null, smp: !!S.smp }, one = (name, d) => { const f = Pack.sink(); f.add(d); files.push({ name, ...f.end() }); };
  for (let t = 0; t < NT; t++) { const f = Pack.sink(), at = []; for (let c = 0; c < SECS; c++) if (peaks[t][c]) { const d = await second(t, c); if (d) { at.push(c); f.add(d); } if (c % 8 === 0) { say((t + c / SECS) / NT * .7); await rest(); } } meta.tape.push(at); if (at.length) files.push({ name: `tape/${t + 1}.pcm`, ...f.end() }); }
  if (S.kit) one('kit.pcm', i16(S.kit.d)); if (S.smp) one('sample.pcm', i16(S.smp.d));
  const keepers = lib.filter((p) => xOp1 || !p.op1); for (const [n, p] of keepers.entries()) { if (p.sid) { const d = await getSound(p.sid); if (!d) continue; one(`sounds/${p.sid}.pcm`, i16(d)); } meta.lib.push(p); if (n % 6 === 0) { say(.7 + n / keepers.length * .3); await rest(); } }
  for (const [i, s] of sides.entries()) { const A = alb[s], f = Pack.sink(), N = Math.ceil(A.n / AP); f.add(Pack.wavHead(A.n, 2)); for (let k = 0; k < N; k++) { const d = await getRaw(akey(s, A.id, k)); if (!d) throw Error('part of the Album is missing'); f.add(d); tell(.7 + (i + k / N) / sides.length * .3); await rest(); } files.push({ name: `album/side_${'ab'[s]}.wav`, ...f.end() }); }
  one('project.json', Pack.text(JSON.stringify(meta))); return new File([Pack.zip(files)], `Drizzle-project-${stamp()}.zip`, { type: 'application/zip' });
}
let xOp1 = true, busy = false; const made = {};
const hosted = /claude/.test(location.hostname); // a page inside Claude is not allowed to save files
async function saveFile(f) {
  if (touch && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = el('a', { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const XR = [['mix', 'Stereo mix', 'One WAV file, as you hear it on the Tape screen, at normal speed', mixdown], ['stems', 'Separate tracks', 'One WAV per track, in a .zip, without volume or pan', stems], ['project', 'Project', 'Tape, Album, sounds, presets and settings in one file, to reopen in Drizzle', project]];
function xrows() {
  const [a, b] = span(), n = Math.max(0, b - a), empty = !tapeEnd(); $('#xall').setAttribute('aria-pressed', !xLoop); $('#xloop').setAttribute('aria-pressed', xLoop); $('#xlen').textContent = empty ? 'The tape is empty' : `${fmt(n)} to export. The project always holds everything.`;
  const nOp = lib.filter((p) => p.op1).length;
  $('#xrows').replaceChildren(...XR.map(([k, name, about, make]) => { const f = made[k], tag = el('em', { textContent: f ? (f.size / 1e6).toFixed(1) + ' MB' : k === 'mix' ? 'WAV' : k === 'stems' ? '.zip' : 'Backup' });
    const b = el('button', { textContent: f ? 'Save' : 'Create', disabled: busy || hosted || !node || (k !== 'project' && empty), onclick: async () => {
      if (made[k]) { saveFile(made[k]); return; } busy = true; xrows(); await halt(); const say = (q) => { $('#xnote').textContent = `Making the ${name.toLowerCase()}, ${Math.round(Math.max(0, Math.min(1, q)) * 100)} %`; };
      try { say(0); made[k] = await make(say); $('#xnote').textContent = 'Ready. Tap Save, then choose Save to Files.'; } catch (e) { $('#xnote').textContent = 'Export stopped: ' + e.message; } busy = false; xrows(); } });
    return el('div', { className: 'row' }, el('div', {}, el('b', { textContent: name }), el('small', { textContent: about })), ...(k === 'project' && nOp ? [act(`${nOp} OP-1 sounds: ${xOp1 ? 'in' : 'out'}`, () => { xOp1 = !xOp1; delete made.project; xrows(); }, xOp1)] : []), tag, b); }));
  if (hosted) $('#xnote').textContent = 'Saving files is blocked inside Claude. Open Drizzle on your own site to export.';
}
const stale = () => { for (const k in made) delete made[k]; if (!busy && document.body.dataset.view === 'export') xrows(); };
$('#xall').onclick = () => { xLoop = false; delete made.mix; delete made.stems; xrows(); }; $('#xloop').onclick = () => { xLoop = true; delete made.mix; delete made.stems; xrows(); };
/* opening a project: everything is read and checked first, then it takes the place of the current one */
async function readProject(all) {
  const get = async (n) => { const f = all.find((x) => x.name === n); return f ? new Int16Array(await f.bytes()) : null; }, m = JSON.parse(new TextDecoder().decode(await all.find((x) => x.name === 'project.json').bytes()));
  if (m.app !== 'drizzle' || !Array.isArray(m.tape)) throw Error('not a Drizzle project'); if (m.format > 1) throw Error('made by a newer Drizzle. Update this one first');
  for (const [t, at] of m.tape.entries()) if (at.length && !all.some((x) => x.name === `tape/${t + 1}.pcm`)) throw Error('part of the tape is missing'); for (const s of [0, 1]) if (m.album?.[s] && !all.some((x) => x.name === `album/side_${'ab'[s]}.wav`)) throw Error('part of the Album is missing'); return { m, get };
}
async function openProject({ m, get }) {
  const say = (s) => { $('#inote').textContent = s; }; await halt(); [...held.keys()].forEach(release); run(false);
  if (m.album?.some(Boolean)) for (const s of [0, 1]) { if (!m.album[s]) { await cutSide(s); continue; } say(`Opening the Album, side ${'AB'[s]}…`); const d = await get(`album/side_${'ab'[s]}.wav`), n = (d.length - 22) / 2; if (n !== m.album[s].n) throw Error('part of the Album is missing'); await putSide(s, n, (at, k) => d.slice(22 + at * 2, 22 + (at + k) * 2)); } // a project without an Album leaves yours in place
  for (let t = 0; t < NT; t++) { say(`Opening the tape, track ${t + 1} of ${NT}…`); const at = m.tape[t] || [], d = at.length ? await get(`tape/${t + 1}.pcm`) : null; send({ k: 'write', t, first: true }); for (const [i, c] of at.entries()) { const x = d.slice(i * SR, (i + 1) * SR); if (x.length === SR && c < SECS) send({ k: 'write', t, c, d: x }, [x.buffer]); if (i % 20 === 0) await rest(); } send({ k: 'write', t, last: true }); }
  const have = new Set(lib.map((p) => p.sid || p.name + p.eng)), nw = []; for (const [n, p] of (m.lib || []).entries()) { if (have.has(p.sid || p.name + p.eng)) continue; if (p.sid) { const d = await get(`sounds/${p.sid}.pcm`); if (!d) continue; await putSound(p.sid, Float32Array.from(d, (v) => v / 32768)); } nw.push(p); if (n % 6 === 0) { say(`Opening the sounds, ${n + 1} of ${m.lib.length}…`); await rest(); } }
  lib = [...nw, ...lib]; put('kv', 'lib', lib); const f32 = async (n) => { const d = await get(n); return d && Float32Array.from(d, (v) => v / 32768); };
  for (const k in S) if (k !== 'kit' && k !== 'smp' && m.state[k] !== undefined) S[k] = k === 'sq' ? { ...S.sq, ...m.state.sq } : m.state[k]; if (!m.state.lfo) S.lfo = ENG.map(LFO.fresh); if (!m.state.voice) S.voice = ENG.map(VFRESH); if (!m.state.mon) S.mon = FX.map(() => false); if (!m.state.meq) S.meq = { on: false, v: [...MST.EQ.v] }; if (!m.state.mout) S.mout = { on: false, v: [...MST.OUT.v] }; ENG.forEach((e, i) => { const p = S.P[i] || []; S.P[i] = e.v.map((d, j) => Number.isFinite(p[j]) ? p[j] : d); }); if (!ENG[S.eng]) S.eng = 0;
  const kd = m.kit && await f32('kit.pcm'), sd = m.smp && await f32('sample.pcm'), k0 = defaultKit(); S.kit = kd ? { d: kd, slots: m.kit.slots } : null; S.smp = sd ? { d: sd } : null; put('kv', 'kit', S.kit); put('kv', 'smp', S.smp); loadAudio(true, kd || k0.d, S.kit ? S.kit.slots : k0.slots); loadAudio(false, sd || defaultSample());
  fxed = -1; page = 'sound'; send({ k: 'seek', p: 0 }); sync(); seqSend(); ui(); stale(); say('Project opened.'); toast('Project opened');
}

/* ---- the Drizzle menu: right click or tap on the name ---- */
// a new project: everything that makes the piece goes back to the start. Presets and sounds stay
async function newProject() {
  await halt(); astop(); [...held.keys()].forEach(release); run(false); send({ k: 'wipe' }); await cutSide(0); await cutSide(1);
  Object.assign(S, JSON.parse(FRESH)); S.kit = S.smp = null; put('kv', 'kit', null); put('kv', 'smp', null); const k = defaultKit(); loadAudio(true, k.d, k.slots); loadAudio(false, defaultSample());
  fxed = -1; page = 'sound'; mfed = 0; rev = false; send({ k: 'rev', on: false }); view = { a: 0, n: SR * 30, free: false }; proj = null; sync(); seqSend(); ui(); stale(); rows(); keep(); go('play'); toast('New project');
}
const askNew = () => sheet('New project', el('p', { textContent: 'This empties the tape and the Album, and sets the synths, the sequencers, the tempo and the master section back to the start. It cannot be undone. Your presets and sounds stay.' }),
  el('div', { className: 'act' }, el('button', { textContent: 'Cancel', onclick: () => $('#dlg').close() }), el('button', { textContent: 'Save a copy first', onclick: () => { $('#dlg').close(); go('export'); $('#xnote').textContent = 'Create the Project, then Save it. After that, pick New Project again.'; } }), el('button', { className: 'go', textContent: 'Start new', onclick: () => { $('#dlg').close(); newProject(); } })));
const openFile = () => { go('import'); $('#file').click(); };
const check = () => sheet('Drizzle check', el('p', { style: 'white-space:pre-line;font-size:17px;line-height:1.6', textContent: `Version 2027-01-01 a
Sound: ${PC_.sound ? PC_.sound() : ctx ? ctx.state + ', ' + ctx.sampleRate + ' Hz' : 'not started'}
Engine: ${beat && performance.now() - beat < 1500 ? 'answering' : 'silent'}, level ${lvl.toFixed(2)}
Last note: ${hits.length ? hits[hits.length - 1].n : 'none'}, touch: ${touch ? 'yes' : 'no'}
Seq: ${sq.on ? 'on' : 'off'}, reduce motion: ${still.matches ? 'on' : 'off'}
Saving: ${db ? 'yes' : 'no'}` }), el('div', { className: 'act' }, el('button', { textContent: 'Play a test note', onclick: testNote }), done()));
const testNote = () => { wake(); send({ k: 'eng', e: S.eng }); send({ k: 'on', n: 60, v: .9 }); hit(60); setTimeout(() => send({ k: 'off', n: 60 }), 600); };
const menuOff = () => { const m = $('#menu'); if (m) { m.remove(); $('h1').setAttribute('aria-expanded', 'false'); } };
async function menuOn(focus) {
  if ($('#menu')) { menuOff(); return; } if (!node || $('#dlg').open) return; const recent = PC_.recent ? await PC_.recent() : [];
  const item = (t, key, f) => { const b = el('button', { textContent: t, onclick: () => { menuOff(); f(); } }, ...(key ? [el('kbd', { textContent: key })] : [])); b.setAttribute('role', 'menuitem'); return b; }, line = () => el('hr');
  const m = el('div', { id: 'menu' }, item('New Project…', 'Ctrl+N', askNew), item('Open Project…', 'Ctrl+O', openFile), ...(PC_.recent ? [el('small', { textContent: 'Recent Projects' }), ...(recent.length ? recent.map((r) => { const b = item(r.name, '', () => PC_.open(r)); b.className = 'rc'; b.title = r.path; return b; }) : [el('p', { textContent: 'None yet' })])] : []),
    line(), item('Import', 'Ctrl+I', () => go('import')), item('Export', 'Ctrl+E', () => go('export')), line(), ...(PC_.audio ? [item('Audio/MIDI Settings…', '', PC_.audio)] : []), item('Drizzle check', '', check));
  const r = $('h1').getBoundingClientRect(); m.setAttribute('role', 'menu'); m.style.left = Math.max(8, r.left) + 'px'; m.style.top = r.bottom + 8 + 'px'; document.body.append(m); $('h1').setAttribute('aria-expanded', 'true'); if (focus) m.querySelector('button').focus();
}
$('h1').onclick = () => menuOn(); $('h1').oncontextmenu = (e) => { e.preventDefault(); if (!$('#menu')) menuOn(); };
$('h1').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); menuOn(true); } };
addEventListener('pointerdown', (e) => { if (!e.target.closest('#menu,h1')) menuOff(); }, true); addEventListener('blur', menuOff);
addEventListener('keydown', (e) => { // the menu has the arrows while it is open; the shortcuts work everywhere
  const m = $('#menu'); if (m) { const B = [...m.querySelectorAll('button')], i = B.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1 }[e.key]; if (e.key === 'Escape') { menuOff(); $('h1').focus(); } else if (to !== undefined) { e.preventDefault(); B[(to + B.length) % B.length].focus(); } }
  if (!node || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || $('#dlg').open) return; const f = { n: askNew, o: openFile, i: () => go('import'), e: () => go('export') }[e.key.toLowerCase()]; if (f) { e.preventDefault(); menuOff(); f(); } });

/* ---- start ---- */
const ready = (async () => {
  db = await open(); if (!db) toast('This browser will not save your work between visits'); try { navigator.storage?.persist?.(); } catch (e) {}
  const kv = Object.fromEntries(await all('kv')); if (kv.state) for (const k in S) if (kv.state[k] !== undefined) S[k] = k === 'sq' ? { ...S.sq, ...kv.state.sq } : kv.state[k];
  ENG.forEach((e, i) => { const p = S.P[i] || []; S.P[i] = e.v.map((d, j) => Number.isFinite(p[j]) ? p[j] : d); }); for (const k of S.trk) delete k.lfo; delete S.kit; delete S.smp; Object.defineProperties(S, { kit: { value: kv.kit, writable: true, enumerable: false }, smp: { value: kv.smp, writable: true, enumerable: false } }); lib = kv.lib || [];
  for (const p of lib) if (p.audio) { try { p.sid = newId(); await putSound(p.sid, p.audio); delete p.audio; } catch (e) { delete p.sid; } } if (kv.lib) put('kv', 'lib', lib); // older saves kept the sound inside the list
  for (const [key, d] of await all('chunks')) { const t = Math.floor(key / 1000), c = key % 1000; if (t < NT && c < SECS) { store[t][c] = d; peak(t, c, d); } }
  for (const s of [0, 1]) alb[s] = await getRaw(akey(s)); albumUi();
  rows(); ui(); size(); frame();
})();
$('#go').onclick = async () => { const b = $('#go'); if (window.AudioContext || window.webkitAudioContext) openAudio(); b.disabled = true; b.textContent = 'Loading…'; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { b.textContent = 'No audio here'; return; } try { await boot0(); $('#start').remove(); } catch (e) { b.disabled = false; b.textContent = 'Try again'; $('#start p').textContent = 'The sound engine could not start: ' + e.message; } };
const boot0 = async () => { await ready; await boot(); };
}
