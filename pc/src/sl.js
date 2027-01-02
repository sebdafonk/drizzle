/* ---- Novation SL MK3 (PC program only): the 16 pads of Drizzle, the tape tracks above them, engines and effects on the 16 buttons, the four
   dials on the first four knobs, the volume of the tape tracks on the faders, and five screens that say what does what.
   InControl port only, channel 16; numbers read from two public drivers (github.com/WidnerM/GP-SL-MK3 and the SL MkIII script of Ableton Live).
   Added at the end of app.js by tools/prepare.js, after fire.js (whose colours and actions it shares) and before midi.js. ---- */
let slOn = false; try { slOn = localStorage.getItem('slmk3') === '1'; } catch (e) {}
const SLM = { in: null, out: null, state: 'off', leds: {}, cc: {}, screens: null, tick: 0, resend: 0, busy: false, shift: false, alt: false, heard: false, line: 0, mode: 0, pads: new Map(),
  at: [], set: [], caught: [], moved: -1, movedFor: 0, said: '' };
const SLB = { knob: 21, fader: 41, select: 51, soft: 59, displayUp: 81, displayDown: 82, alt: 83, keys: 84, padsUp: 85, padsDown: 86, viewUp: 87, viewDown: 88, grid: 89, options: 90, shift: 91,
  duplicate: 92, clear: 93, trackLeft: 102, trackRight: 103, rewind: 112, forward: 113, stop: 114, play: 115, loop: 116, rec: 117 };
const slName = (n) => String(n || '').toLowerCase();
const isSlControl = (n) => { const s = slName(n); return (s.includes('sl mkiii') || s.includes('sl mk3')) && (s.includes('incontrol') || s.includes('midiin2') || s.includes('midiout2') || s.endsWith('midi 2')); };
const slOwns = (name) => slOn && isSlControl(name); // its controls are not notes

/* ---- colours: LEDs in RGB by their number, a few buttons by the colour palette of the SL ---- */
const SL_RGB = [0, 1, 2, 3, ...Array.from({ length: 18 }, (_, i) => 12 + i), 32, 33, 34, 35, ...Array.from({ length: 26 }, (_, i) => 38 + i)]; // 36 and 37 (PLAY, LOOP) stay on the palette
const SL_PAL = [['#FF0000', 5, 7], ['#FF7F00', 9, 11], ['#FFDC00', 97, 125], ['#00FF00', 21, 27], ['#00FFAA', 29, 31], ['#00BEFF', 37, 39], ['#0050FF', 41, 43], ['#8750FF', 49, 51], ['#FF00FF', 53, 55], ['#FF50A0', 57, 59], ['#FFFFFF', 3, 1]];
const slRgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function slPalette(hex, faint) {
  const full = (c) => { const top = Math.max(...c), low = Math.min(...c); return top === low ? [255, 255, 255] : c.map((x) => (x - low) * 255 / (top - low)); };
  const c = full(slRgbOf(hex)); let best = null, near = Infinity;
  for (const e of SL_PAL) { const p = full(slRgbOf(e[0])), d = p.reduce((s, x, i) => s + (x - c[i]) ** 2, 0); if (d < near) { near = d; best = e; } }
  return faint ? best[2] : best[1];
}
const slTrackHex = (t) => S.trk[t].solo ? AMBER : S.trk[t].mute ? RED : TRKC[t];

/* ---- what it shows ---- */
const slGridLine = () => Math.max(0, Math.min(7, SLM.line)); // in Grid, the 16 pads are one of the eight lines
function slPadColour(i) {
  if (!node) return [0, 0, 0];
  if (fireGrid()) {
    const [ac, hot] = Scenes.pal(S.eng, -1), on = bits()[slGridLine()] >> i & 1, now = live() && sqi === i, out = i >= S.sq.len;
    return on ? fireLed(now ? hot : ac, out ? .3 : 1) : now ? fireLed('#4A4380') : i % 4 || out ? [0, 0, 0] : fireLed(IVORY, .2);
  }
  return firePads() === 'steps' ? fireStepColour(i) : fireKeyColour(i);
}
function slFrame() {
  const led = {}, cc = {}, set = (n, hex, level = 1) => { led[n] = fireLed(hex, level); };
  for (const n of SL_RGB) led[n] = [0, 0, 0];
  for (let i = 0; i < 16; i++) led[38 + i] = slPadColour(i);
  for (let i = 0; i < 8; i++) { const e = FENG[i]; set(12 + i, VIOLET, S.eng === e ? 1 : .2); }
  for (let i = 0; i < 8; i++) if (i < FX.length) set(20 + i, AMBER, S.fxon[i] ? 1 : .2); else set(20 + i, IVORY, .3);
  for (let t = 0; t < 8; t++) {
    const k = S.trk[t], apart = SLM.at[t] != null && (!SLM.caught[t] || Math.abs(k.g - SLM.set[t]) > .01);
    if (apart) set(54 + t, IVORY, .35); else set(54 + t, slTrackHex(t), .25 + .75 * Math.min(1, k.g));
    cc[SLB.select + t] = k.solo ? (S.arm === t ? 9 : 11) : k.mute ? (S.arm === t ? 5 : 7) : slPalette(TRKC[t], S.arm !== t);
  }
  const shown = document.body.dataset.view;
  set(0, IVORY, fireGrid() && SLM.line > 0 ? 1 : .2); set(1, IVORY, fireGrid() && SLM.line < 7 ? 1 : .2);
  set(2, AMBER, SLM.alt ? 1 : .3); set(3, SEQ, FI.keys ? 1 : .3); set(28, IVORY, shown === 'play' ? 1 : .2); set(29, IVORY, shown === 'tape' ? 1 : .2);
  set(62, IVORY, .3); set(63, IVORY, .3); set(32, RED, recording ? 1 : .25); set(33, IVORY, .3); set(34, IVORY, .3); set(35, IVORY, playing || aon ? .3 : .8);
  cc[SLB.grid] = sq.on ? 21 : 1; cc[SLB.options] = S.scale.t > 0 ? 3 : 1; cc[SLB.shift] = SLM.shift ? 3 : 1; cc[SLB.duplicate] = S.sq.hold ? 21 : 1; cc[SLB.clear] = 1;
  cc[SLB.trackLeft] = 1; cc[SLB.trackRight] = 1; cc[SLB.play] = playing || aon ? 21 : 27; cc[SLB.loop] = S.loop.on ? 49 : 1;
  return { led, cc };
}
function slScreens() {
  const col = () => ({ text: ['', '', '', ''], colour: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], knob: 0, lit: false }), s = Array.from({ length: 9 }, col);
  const put = (i, name, value, at, hex) => { s[i].text[0] = name; s[i].text[1] = value; s[i].knob = Math.round(Math.max(0, Math.min(1, at)) * 127); s[i].colour[0] = s[i].colour[1] = fireLed(hex); };
  fireDials().forEach((d, i) => { const name = d.getAttribute('aria-label') || '', v = +d.getAttribute('aria-valuenow') || 0; put(i, name, d.querySelector('b').textContent || String(v), v / 100, VIOLET); });
  const armed = S.trk[S.arm];
  put(4, 'Tempo', S.bpm + ' bpm', (S.bpm - 40) / 180, AMBER);
  put(5, 'Volume ' + (S.arm + 1), Math.round(armed.g * 100) + ' %', armed.g / 1.25, TRKC[S.arm]);
  put(6, 'Tape', fmt(pos), S.loop.on ? 1 : 0, IVORY);
  put(7, 'Sequencer', MODES[S.sq.m], ORDER.indexOf(S.sq.m) / 5, SEQ);
  for (let t = 0; t < 8; t++) { s[t].text[3] = 'Track ' + (t + 1); s[t].colour[2] = fireLed(slTrackHex(t)); s[t].lit = S.arm === t; }
  const view = document.body.dataset.view, mid = s[8];
  mid.colour[0] = mid.colour[2] = fireLed(VIOLET);
  mid.text[0] = ENG[S.eng].n; mid.text[1] = 'Track ' + (S.arm + 1);
  mid.text[2] = view !== 'play' ? view.toUpperCase() : sq.on ? 'SEQ ' + MODES[S.sq.m].toUpperCase() : fxed >= 0 ? 'FX ' + FX[fxed].n : page === 'sound' ? 'PLAY' : page.toUpperCase();
  mid.text[3] = fireGrid() ? 'LINE ' + (slGridLine() + 1) : recording ? 'REC' : playing ? 'PLAY' : 'STOP';
  if (SLM.movedFor > 0 && SLM.moved >= 0) { mid.text[2] = 'Volume ' + (SLM.moved + 1); mid.text[3] = Math.round(S.trk[SLM.moved].g * 100) + ' %'; }
  return s;
}

/* ---- the bytes ---- */
const slAscii = (t, most) => [...String(t).replace(/\u2212/g, '-').replace(/\u266f/g, '#').replace(/[\u00b7\u2026]/g, '.').replace(/[\u2018\u2019]/g, "'")].slice(0, most).map((c) => { const n = c.charCodeAt(0); return n >= 32 && n < 127 ? n : 63; }).concat(0);
const slSysex = (command, data) => SLM.out.send([0xF0, 0x00, 0x20, 0x29, 0x02, 0x0A, 0x01, command, ...data, 0xF7]);
function slSendLeds(f, all) {
  for (const n of SL_RGB) { const c = f.led[n], key = c.join(); if (all || SLM.leds[n] !== key) { slSysex(0x03, [n, 1, ...c]); SLM.leds[n] = key; } }
  for (const [n, v] of Object.entries(f.cc)) if (all || SLM.cc[n] !== v) { SLM.out.send([0xBF, +n, v]); SLM.cc[n] = v; }
}
function slSendScreens(s) {
  const all = !SLM.screens, changes = [];
  s.forEach((c, x) => {
    const was = SLM.screens?.[x];
    c.text.forEach((t, i) => { if (all || t !== was.text[i]) changes.push([x, 1, i, ...slAscii(t, 9)]); });
    c.colour.forEach((v, i) => { if (all || v.join() !== was.colour[i].join()) changes.push([x, 4, i, ...v]); });
    if (x < 8) { if (all || c.knob !== was.knob) changes.push([x, 3, 0, c.knob]); if (all || c.lit !== was.lit) changes.push([x, 3, 1, c.lit ? 1 : 0]); }
  });
  if (all) slSysex(0x01, [1]); // the layout with knobs
  let pack = [];
  for (const c of changes) { if (pack.length + c.length > 232) { slSysex(0x02, pack); pack = []; } pack.push(...c); }
  if (pack.length) slSysex(0x02, pack);
  SLM.screens = s;
}
function slNotice(text) { // two lines of 18, cut between words
  let a = String(text), b = '';
  if (a.length > 18) { let cut = a.lastIndexOf(' ', 18); if (cut <= 0) cut = 18; b = a.slice(cut).trim(); a = a.slice(0, cut); }
  slSysex(0x04, [...slAscii(a, 18), ...slAscii(b, 18)]);
}

/* ---- what the SL sends ---- */
function slVolume(t, g) { const k = S.trk[t]; k.g = Math.max(0, Math.min(1.25, g)); send({ k: 'trk', t, v: { ...k } }); ui(); }
function slFader(t, value) { // the faders have no motor: one acts once it has reached the volume shown
  const k = S.trk[t], v = value / 127 * 1.25, last = SLM.at[t]; SLM.at[t] = v;
  if (SLM.caught[t] && Math.abs(k.g - SLM.set[t]) > .01) SLM.caught[t] = false; // changed elsewhere
  if (!SLM.caught[t]) SLM.caught[t] = Math.abs(v - k.g) <= .04 || (last != null && (last - k.g) * (v - k.g) <= 0);
  SLM.moved = t; SLM.movedFor = 40;
  if (SLM.caught[t]) { slVolume(t, v); SLM.set[t] = S.trk[t].g; }
}
function slKnob(i, delta) {
  if (i < 4) fireKnob(i, delta);
  else if (i === 4) bpm(delta);
  else if (i === 5) { slVolume(S.arm, S.trk[S.arm].g + delta * .01); SLM.moved = S.arm; SLM.movedFor = 40; }
  else if (i === 6) { view.free = false; send({ k: 'seek', p: Math.max(0, pos + delta * SR / 10) }); }
  else { SLM.mode += delta; if (Math.abs(SLM.mode) >= 8) { const at = ORDER.indexOf(S.sq.m) + Math.sign(SLM.mode); SLM.mode = 0; if (at >= 0 && at < ORDER.length) fireMode(ORDER[at]); } } // one mode for a good turn
}
function slPad(i, v) {
  const id = 'mslpad:' + i;
  if (!v) { if (SLM.pads.delete(i) && held.has(id)) release(id); return; }
  if (fireGrid()) { bits()[slGridLine()] ^= 1 << i; seqSend(); ui(); return; }
  if (firePads() === 'steps') { fireStep(i, SLM.alt, SLM.shift); return; }
  SLM.pads.set(i, true); if (held.has(id)) release(id); press(id, i, Math.max(.03, v / 127)); const h = held.get(id); if (h?.ns) FI.last = [...h.ns];
}
function slControl(n, value) {
  if (n >= SLB.knob && n < SLB.knob + 8) { const delta = value < 64 ? value : value - 128; if (delta) slKnob(n - SLB.knob, delta); return; }
  if (n >= SLB.fader && n < SLB.fader + 8) { slFader(n - SLB.fader, value); return; }
  if (n === SLB.shift) { SLM.shift = value > 0; return; }
  if (n === SLB.alt) { SLM.alt = value > 0; return; }
  if (!value) return;
  if (n >= SLB.select && n < SLB.select + 8) click('.hd button.' + (SLM.alt ? 'm' : SLM.shift ? 's' : 'n'), n - SLB.select);
  else if (n >= SLB.soft && n < SLB.soft + 8) click('#engines button', FENG[n - SLB.soft]);
  else if (n >= SLB.soft + 8 && n < SLB.soft + 16) { const i = n - SLB.soft - 8; if (i < FX.length) click('#fx > button', i); else fireNextPage(); }
  else if (n === SLB.grid) { if (SLM.shift) { if (!sq.on) fireMode(0); sq.write = !sq.write; if (sq.write) [...held.keys()].forEach(release); ui(); } else click('#seq'); }
  else if (n === SLB.options) { if (SLM.shift) cycle(S, 'chord', CHORDS, 'Chords'); else cycle(S.scale, 't', SCALES, 'Scale'); }
  else if (n === SLB.duplicate) { S.sq.hold = !S.sq.hold; if (!S.sq.hold) { sq.keep = []; if (sq.duo.length) { sq.duo = []; duoSend(false); } feed(); } ui(); }
  else if (n === SLB.clear) click('#undo');
  else if (n === SLB.keys) { FI.keys = !FI.keys; toast(FI.keys ? 'Pads: keys' : 'Pads: sequencer'); }
  else if (n === SLB.padsUp) SLM.line = Math.max(0, SLM.line - 1);
  else if (n === SLB.padsDown) SLM.line = Math.min(7, SLM.line + 1);
  else if (n === SLB.displayUp) oct(1);
  else if (n === SLB.displayDown) oct(-1);
  else if (n === SLB.viewUp) go('play');
  else if (n === SLB.viewDown) { if (!SLM.shift) go('tape'); else if (!$('#atab').hidden) go('album'); else toast('No album yet'); }
  else if (n === SLB.trackLeft) click('.hd button.n', Math.max(0, S.arm - 1));
  else if (n === SLB.trackRight) click('.hd button.n', Math.min(7, S.arm + 1));
  else if (n === SLB.rewind) click('#home');
  else if (n === SLB.forward) { view.free = false; send({ k: 'seek', p: pos + SR }); }
  else if (n === SLB.play) click('#play');
  else if (n === SLB.stop) { if (playing || aon) click('#play'); }
  else if (n === SLB.loop) click(SLM.shift ? '#click' : '#loop');
  else if (n === SLB.rec) click('#rec');
}
const slIn = (e) => {
  const d = e.data, c = d[0] & 0xF0; if (c !== 0x90 && c !== 0x80 && c !== 0xB0) return;
  if (!SLM.heard) { SLM.heard = true; SLM.leds = {}; SLM.cc = {}; SLM.screens = null; } // the first message: InControl is on
  if (!node || $('#dlg').open) { if (c !== 0xB0 && !(c === 0x90 && d[2])) slPad(d[1] >= 112 ? d[1] - 104 : d[1] - 96, 0); return; }
  wake();
  if (c === 0xB0) { slControl(d[1], d[2]); return; }
  const i = d[1] >= 96 && d[1] < 104 ? d[1] - 96 : d[1] >= 112 && d[1] < 120 ? d[1] - 104 : -1;
  if (i >= 0) slPad(i, c === 0x90 ? d[2] : 0);
};

/* ---- the port ---- */
function slRelease() { for (const i of SLM.pads.keys()) if (held.has('mslpad:' + i)) release('mslpad:' + i); SLM.pads.clear(); SLM.shift = SLM.alt = SLM.heard = false; SLM.at = []; SLM.caught = []; }
function slClose(state) {
  if (SLM.out) try { slSendLeds({ led: Object.fromEntries(SL_RGB.map((n) => [n, [0, 0, 0]])), cc: Object.fromEntries(Object.keys(SLM.cc).map((n) => [n, 0])) }, true); slSysex(0x01, [0]); } catch (e) {}
  if (SLM.in) { SLM.in.onmidimessage = null; SLM.in.close?.(); } SLM.out?.close?.();
  SLM.in = SLM.out = SLM.screens = null; SLM.leds = {}; SLM.cc = {}; slRelease(); SLM.state = state;
}
const SL_SAYS = { off: '', notfound: 'SL MK3 not found: plug it in, it connects by itself', busy: 'SL MK3 is used by another program: close it', connected: 'SL MK3 ready: press InControl' };
function slState(s) { if (SLM.state === s) return; SLM.state = s; if (SL_SAYS[s]) toast(SL_SAYS[s]); if ($('#dlg').open && $('#slstate')) $('#slstate').textContent = SL_SAYS[s]; }
async function slPoll() {
  if (SLM.busy || !MI.access) return;
  const find = (m) => [...m.values()].find((p) => p.state === 'connected' && isSlControl(p.name)), i = find(MI.access.inputs), o = find(MI.access.outputs);
  if (!i || !o) { if (SLM.in) slClose(SLM.state); slState('notfound'); return; }
  if (SLM.in === i && SLM.out === o) return;
  SLM.busy = true;
  try { await i.open(); await o.open(); if (!slOn) return; SLM.in = i; SLM.out = o; SLM.leds = {}; SLM.cc = {}; SLM.screens = null; i.onmidimessage = slIn; midiPorts(); slState('connected'); }
  catch (e) { slState('busy'); }
  finally { SLM.busy = false; }
}
function slSet(on) {
  slOn = on; try { localStorage.setItem('slmk3', on ? '1' : '0'); } catch (e) {}
  if (!on) slClose('off'); SLM.tick = 0; midiPorts();
}
setInterval(() => {
  if (SLM.movedFor > 0) SLM.movedFor--;
  if (!slOn) return;
  if (SLM.tick-- <= 0) { SLM.tick = 45; slPoll(); } // every 1.5 s
  if (!SLM.out) return;
  try {
    const all = ++SLM.resend >= 150; if (all) SLM.resend = 0; // LEDs: everything again every 5 s
    slSendLeds(slFrame(), all);
    const said = $('#toast').classList.contains('on') ? $('#toast').textContent : '';
    if (said !== SLM.said) { SLM.said = said; if (said && SLM.movedFor <= 0) slNotice(said); }
    if (SLM.tick % 3 === 0) slSendScreens(slScreens());
  } catch (e) { slClose('notfound'); }
}, 33);
addEventListener('pagehide', () => { if (SLM.out) slClose('off'); });

/* what each pad is now: for the drawing of the help */
const slPadName = (i) => fireGrid() ? String(i + 1) : firePads() === 'steps' ? String(i + 1) : drums() ? 'drum ' + (i + 1) : ROOTS[(base() + i) % 12];

/* ---- SL MK3 HELP: a drawing of the SL with what every control does, with the colours and names of the moment ---- */
function slHelp() {
  const f = slFrame(), s = slScreens(), lift = (x) => Math.round(255 * Math.pow(x / 127, 1 / 2.2));
  const paint = (c) => { const dark = !(c[0] || c[1] || c[2]); const light = !dark && lift(c[0]) * .3 + lift(c[1]) * .59 + lift(c[2]) * .11 > 150; return `background:${dark ? '#17181B' : `rgb(${c.map(lift).join()})`};color:${light ? '#000' : dark ? '#999' : '#fff'}`; };
  const key = (name, does, style) => el('div', { className: 'sk' }, el('b', { textContent: name, style: style || '' }), el('span', { textContent: does || '' }));
  const knobs = s.slice(0, 8).map((c) => el('div', { className: 'sscr', style: `border-top-color:rgb(${c.colour[0].map(lift).join()});border-bottom-color:rgb(${c.colour[2].map(lift).join()})` },
    el('i', {}), el('b', { textContent: c.text[0] }), el('span', { textContent: c.text[1] }), el('small', { textContent: c.text[3] })));
  const mid = el('div', { className: 'sscr mid' }, ...s[8].text.map((t) => el('span', { textContent: t })));
  const soft = Array.from({ length: 16 }, (_, i) => key(i < 8 ? ENG[FENG[i]].n : i - 8 < FX.length ? FX[i - 8].n : 'Page', '', paint(f.led[12 + i])));
  const faders = S.trk.map((k, t) => el('div', { className: 'sfd' }, el('u', { style: paint(f.led[54 + t]) }), el('i', {}, el('em', { style: `bottom:${Math.min(1, k.g / 1.25) * 100}%` })), el('span', { textContent: 'Track ' + (t + 1) })));
  const tracks = S.trk.map((k, t) => key('Track ' + (t + 1), '', `background:${slTrackHex(t)};color:#000;opacity:${S.arm === t ? 1 : .55}`));
  const pads = Array.from({ length: 16 }, (_, i) => el('i', { textContent: slPadName(i), style: paint(f.led[38 + i]) }));
  const bottom = [['DUPLICATE', 'Hold'], ['CLEAR', 'Undo'], ['TRACK \u25C0', 'previous track'], ['TRACK \u25B6', 'next track'], ['\u23EA', 'back to start'], ['\u23E9', '1 s further'], ['STOP', 'stop'], ['PLAY', 'play / stop'], ['LOOP', 'loop. SHIFT: Click'], ['REC', 'record']];
  const d = $('#dlg');
  sheet('NOVATION SL MK3: how Drizzle uses it',
    el('div', { className: 'shrow' }, key('SHIFT', 'solo; tie on a step'), key('\u25B2\u25BC (screens)', 'octave'), el('div', { className: 'sknobs' }, ...knobs), mid),
    el('div', { className: 'shrow' }, el('div', { className: 'ssoft' }, el('small', { textContent: '16 BUTTONS: engines and effects' }), ...soft), key('\u25B2\u25BC', 'Play view / Tape view'),
      el('div', { className: 'sfaders' }, ...faders)),
    el('div', { className: 'shrow' }, key('GRID', 'Seq. SHIFT: Write'), el('div', { className: 'stracks' }, ...tracks), key('OPTIONS', 'Scale. SHIFT: Chords')),
    el('div', { className: 'shrow' }, key('\u25B2\u25BC (pads)', 'lines of the Grid'), el('div', { className: 'spads' }, ...pads), key('ALT', 'hold: mute; write from a step', paint(f.led[2])), key('KEYS', 'pads: keys or sequencer', paint(f.led[3]))),
    el('div', { className: 'shrow' }, ...bottom.map(([a, b]) => key(a, b))),
    el('p', { textContent: 'Knobs: 1 to 4 the dials of the window (Tape page: the master section), 5 tempo, 6 volume of the armed track, 7 along the tape, 8 sequencer mode. Buttons above the pads: arm a track; SHIFT: solo, ALT: mute.' }),
    el('p', { textContent: 'A fader acts once it has reached the volume shown. The keyboard plays Drizzle as any MIDI keyboard. Turn it on with a right-click > MAPPING > SL MK3, then press InControl on the SL. Not yet tried on a real SL MK3.' }),
    el('div', { className: 'act' }, el('button', { className: 'go', textContent: 'Close', onclick: () => d.close() })));
  d.classList.add('slhelp'); d.addEventListener('close', () => d.classList.remove('slhelp'), { once: true });
}
document.head.append(el('style', { textContent: `
dialog.slhelp{width:min(1180px,96vw);max-height:96vh}
.shrow{display:flex;gap:6px;margin:6px 0;align-items:stretch}.shrow>.sk{flex:1;max-width:120px}
.sk{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center;color:var(--ink);min-width:0}.sk b{display:flex;align-items:center;justify-content:center;width:100%;min-height:30px;font-size:10.5px;background:#0F1013;border:1px solid #FFAB4599;border-radius:6px;color:#E9E6DE}.sk span{font-size:10px;line-height:1.15;opacity:.7}
.sknobs{flex:8;display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.sscr{display:flex;flex-direction:column;align-items:center;gap:1px;background:#000;color:#E9E6DE;border-top:4px solid;border-bottom:4px solid;padding:3px 1px;font-size:10px;text-align:center;overflow:hidden}.sscr i{width:22px;height:22px;border-radius:50%;border:1.5px solid #FFAB45}.sscr span{opacity:.75}.sscr small{font-size:9.5px;font-weight:700}.sscr.mid{flex:1;border-top-color:#A98BFF;border-bottom-color:#A98BFF;justify-content:center}
.ssoft{flex:8;display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.ssoft small{grid-column:1/-1;font-size:10px;font-weight:700}.sfaders{flex:6;display:grid;grid-template-columns:repeat(8,1fr);gap:4px}
.sfd{display:flex;flex-direction:column;align-items:center;gap:3px}.sfd u{width:22px;height:5px;border-radius:3px}.sfd i{position:relative;width:5px;height:56px;background:#0F1013;border-radius:3px}.sfd em{position:absolute;left:-9px;width:23px;height:9px;border-radius:3px;background:#54565D}.sfd span{font-size:9.5px;font-weight:700}
.stracks,.spads{flex:8;display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.spads i{font-style:normal;font-size:10px;font-weight:700;min-height:38px;border-radius:5px;display:flex;align-items:center;justify-content:center}
` }));
