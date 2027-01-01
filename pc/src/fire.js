/* ---- Akai Fire (PC program only): 16 pads and the tape on the left, the keys of Drizzle on the right, in the colours of the screen ----
   Nothing is changed in the Fire. The protocol is not documented by Akai: pads are notes 54 to 117, their colours go out in one SysEx.
   Added at the end of app.js by tools/prepare.js, before midi.js: it sees the same names as the window. */
let fireOn = false; try { fireOn = localStorage.getItem('fire') === '1'; } catch (e) {}
const FI = { in: null, out: null, state: 'off', shown: null, tick: 0, busy: false, shift: false, alt: false, keys: false, page: 0, pads: new Map(), last: [48], text: '', touch: -1 };
const FB = { selectPress: 25, mode: 26, patternUp: 31, patternDown: 32, gridLeft: 34, gridRight: 35, note: 45, shift: 48, alt: 49, play: 51, stop: 52, rec: 53 };
const isFirePort = (n) => { const s = String(n || '').toLowerCase(); return s.includes('fl studio fire') || s.includes('akai fire') || s.endsWith('fire'); };
const fireOwns = (name) => fireOn && isFirePort(name);

/* ---- colours: screen colour and level to LED values (0..127). The LEDs are linear, the screen is not: without gamma, pale colours turn white ---- */
function fireLed(hex, level = 1) {
  if (!(level > 0)) return [0, 0, 0];
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), top = Math.max(...c), low = Math.min(...c); if (top <= 0) return [0, 0, 0];
  const sat = (top - low) / top, more = Math.min(1, sat * 1.55), v = sat > 0 ? c.map((x) => top - (top - x) * more / sat) : c;
  const out = v.map((x) => Math.round(127 * Math.pow(Math.min(1, x * level), 2.2)));
  return Math.max(...out) < 4 ? v.map((x) => Math.round(4 * x / top)) : out; // a lit pad must not look dark
}
const REST = .45, IVORY = '#E9E6DE', VIOLET = '#A98BFF', AMBER = '#FFAB45', GREEN = '#50EB82', SEQ = '#57EFA4', RED = '#FF3B4E';
const FENG = [0, 1, 2, 3, 7, 4, 5, 6]; // String, Cluster, FM, Waves, Vapor, Digital, Drums, Sampler: as on the screen

/* ---- what the pads are: the keys below take a click, so that the window and the Fire always do the same thing ---- */
const firePads = () => sq.on && !FI.keys && S.sq.m === 0 && !sq.write ? 'steps' : 'keys';
const fireGrid = () => sq.on && !FI.keys && S.sq.m === 1;
const click = (q, i = 0) => $$(q)[i]?.click();
const fireMode = (m) => { S.sq.m = m; sq.write = false; sq.tr = 0; FI.keys = false; go('play'); page = 'seq'; fxed = -1; run(true); size(); };
const cycle = (obj, key, names, what) => { obj[key] = (obj[key] + 1) % names.length; seqSend(); ui(); toast(what + ': ' + names[obj[key]][0]); };
const modeKey = (m) => ({ hex: SEQ, level: S.sq.m !== m ? REST : sq.on ? 1 : .7, press: () => fireMode(m), name: MODES[m] });
const key = (name, hex, on, press) => ({ name, hex, level: on ? 1 : REST, press });
/* the right half, four rows of eight, and the two rows above the 16 pads on the left */
function fireRight(n) {
  const row = n >> 3, col = n % 8;
  if (row === 0) { const e = FENG[col]; return key(ENG[e].n, VIOLET, S.eng === e, () => click('#engines button', e)); }
  if (row === 1) return col < FX.length ? key(FX[col].n, AMBER, S.fxon[col], () => click('#fx > button', col)) : null;
  const view = document.body.dataset.view;
  if (row === 2) return [key('Play', IVORY, view === 'play', () => go('play')), key('Tape', IVORY, view === 'tape', () => go('tape')), key('Album', IVORY, view === 'album', () => { if (!$('#atab').hidden) go('album'); else toast('No album yet'); }),
    key('Seq', GREEN, sq.on, () => click('#seq')), key('Click', AMBER, S.click, () => click('#click')), key('Undo', IVORY, false, () => click('#undo')), key('BPM -', IVORY, false, () => bpm(-1)), key('BPM +', IVORY, false, () => bpm(1))][col];
  return [key('Start', IVORY, false, () => click('#home')), key('Loop', VIOLET, S.loop.on, () => click('#loop')), key('Oct -', IVORY, false, () => oct(-1)), key('Oct +', IVORY, false, () => oct(1)),
    key('Scale', IVORY, S.scale.t > 0, () => cycle(S.scale, 't', SCALES, 'Scale')), key('Chords', VIOLET, S.chord > 0, () => cycle(S, 'chord', CHORDS, 'Chords')), key('Skin', IVORY, false, () => click('#skin')), null][col];
}
function fireTop(row, col) {
  if (row === 0) { // the tracks of the tape: press arms, ALT mutes, SHIFT solos
    const t = S.trk[col], hex = t.solo ? AMBER : t.mute ? RED : TRKC[col];
    return { name: 'Track ' + (col + 1), hex, level: S.arm === col ? 1 : REST, press: () => click('.hd button.' + (FI.alt ? 'm' : FI.shift ? 's' : 'n'), col) };
  }
  if (col < 6) return modeKey(ORDER[col]);
  if (col === 6) return key('Hold', SEQ, S.sq.hold, () => { S.sq.hold = !S.sq.hold; if (!S.sq.hold) { sq.keep = []; if (sq.duo.length) { sq.duo = []; duoSend(false); } feed(); } ui(); });
  return S.sq.m === 0 ? key('Write', SEQ, sq.write, () => { if (!sq.on) fireMode(0); sq.write = !sq.write; if (sq.write) [...held.keys()].forEach(release); ui(); }) : null;
}

/* ---- the 16 pads: the steps of Steps, or 16 keys ---- */
function fireStepColour(i) {
  const [ac, hot] = Scenes.pal(S.eng, -1), st = S.sq.steps[i] || [];
  if (i >= S.sq.len) return [0, 0, 0];
  if (live() && sqi === i) return fireLed(hot);
  if (st.length) return fireLed(ac, st[0] === -1 ? .5 : 1);
  return i % 4 ? [0, 0, 0] : fireLed(IVORY, .2); // the beats, to find one's place
}
function fireStep(i) {
  if (i >= S.sq.len) return;
  if (FI.alt) { sq.at = i; sq.write = true; ui(); toast('Writing from step ' + (i + 1) + ': play the pads'); return; }
  const now = [...held.values()].filter((h) => h.k != null).pop(); if (now) FI.last = [...now.ns];
  S.sq.steps[i] = FI.shift ? [-1] : S.sq.steps[i].length ? [] : [...FI.last]; seqSend(); ui();
}
function fireKeyColour(k) {
  for (const h of held.values()) if (h.k === k) return fireLed(AMBER);
  const b0 = drums() ? 48 : base(), n = b0 + k;
  if ((sq.on && sqn.includes(n)) || [...held.values()].some((h) => h.k != null && h.ns.includes(n))) return fireLed(VIOLET);
  if (drums()) return fireLed('#CFCBFA', REST);
  if (!inScale(n)) return [0, 0, 0];
  const pc = ((n % 12) + 12) % 12;
  if (pc === (scaleOf() ? S.scale.r : 0)) return fireLed(VIOLET, .55); // the key note
  return fireLed(IVORY, [1, 3, 6, 8, 10].includes(pc) ? .22 : .4); // black keys darker
}

/* ---- Grid takes the whole Fire: 16 steps and four of the eight lines ---- */
const fireLine = (row) => FI.page * 4 + 3 - row;
function fireGridColour(row, x) {
  const [ac, hot] = Scenes.pal(S.eng, -1), on = bits()[fireLine(row)] >> x & 1, now = live() && sqi === x, out = x >= S.sq.len;
  if (on) return fireLed(now ? hot : ac, out ? .3 : 1);
  if (now) return fireLed('#4A4380');
  return x % 4 || out ? [0, 0, 0] : fireLed(IVORY, .2);
}

function fireFrame() {
  const f = Array.from({ length: 64 }, () => [0, 0, 0]);
  if (!node) return f; // not started yet
  for (let i = 0; i < 64; i++) {
    const row = i >> 4, x = i % 16;
    if (fireGrid()) { f[i] = fireGridColour(row, x); continue; }
    if (x < 8 && row >= 2) { const p = (row - 2) * 8 + x; f[i] = firePads() === 'steps' ? fireStepColour(p) : fireKeyColour(p); continue; }
    const k = x < 8 ? fireTop(row, x) : fireRight(row * 8 + x - 8); if (k) f[i] = fireLed(k.hex, k.level);
  }
  return f;
}

/* ---- the screen of the Fire, 128 x 64: 7 pixels per byte, in an order worked out by Paul Curtis (SEGGER blog), as in FretChord.
   Font "classic 5x7", (c) 2012 Adafruit Industries, BSD licence: redistribution and use in source and binary forms, with or without modification,
   are permitted provided that this notice is retained. THIS SOFTWARE IS PROVIDED "AS IS", WITHOUT ANY EXPRESS OR IMPLIED WARRANTY OR LIABILITY. ---- */
const FONT = Uint8Array.from(atob('AAAAAAAAAF8AAAAHAAcAFH8UfxQkKn8qEiMTCGRiNklWIFAACAcDAAAcIkEAAEEiHAAqHH8cKggIPggIAABwMAAICAgICAAAYGAAIBAIBAI+UUlFPgBCf0AAcklJSUYhQUlNMxgUEn8QJ0VFRTk8SklJMUEhEQkHNklJSTZGSUkpHgAAFAAAAEA0AAAACBQiQRQUFBQUAEEiFAgCAVkJBj5BXVlOfBIREnx/SUlJNj5BQUEif0FBQT5/SUlJQX8JCQkBPkFBUXN/CAgIfwBBf0EAIEBBPwF/CBQiQX9AQEBAfwIcAn9/BAgQfz5BQUE+fwkJCQY+QVEhXn8JGSlGJklJSTIDAX8BAz9AQEA/HyBAIB8/QDhAP2MUCBRjAwR4BANhWUlNQwB/QUFBAgQIECAAQUFBfwQCAQIEQEBAQEAAAwcIACBUVHhAfyhERDg4REREKDhERCh/OFRUVBgACH4JAhgkJBx4fwgEBHgARH1AACBAQD0AfxAoRAAAQX9AAHwEeAR4fAgEBHg4REREOHwYJCQYGCQkGHx8CAQECEhUVFQkBAQ/RCQ8QEAgfBwgQCAcPEAwQDxEKBAoREwQEBB8RGRUTEQACDZBAAAAdwAAAEE2CAACAQIEAg=='), (c) => c.charCodeAt(0));
const BITS = [[13, 19, 25, 31, 37, 43, 49], [0, 20, 26, 32, 38, 44, 50], [1, 7, 27, 33, 39, 45, 51], [2, 8, 14, 34, 40, 46, 52], [3, 9, 15, 21, 41, 47, 53], [4, 10, 16, 22, 28, 48, 54], [5, 11, 17, 23, 29, 35, 55], [6, 12, 18, 24, 30, 36, 42]];
function fireText(buf, str, x, y, scale = 1) {
  const s = String(str).replace(/\u2212/g, '-').replace(/\u266f/g, '#').replace(/[\u00b7\u2026]/g, '.').replace(/[\u2018\u2019]/g, "'");
  for (const ch of s) {
    let c = ch.charCodeAt(0) - 32; if (c < 0 || c > 94) c = 31; // '?'
    for (let col = 0; col < 5; col++) for (let row = 0; row < 8; row++) if (FONT[c * 5 + col] >> row & 1) for (let i = 0; i < scale; i++) for (let j = 0; j < scale; j++) {
      const px = x + col * scale + i, py = y + row * scale + j; if (px < 0 || px > 127 || py < 0 || py > 63) continue;
      const across = px + 128 * (py >> 3), at = BITS[py % 8][across % 7]; buf[4 + Math.floor(across / 7) * 8 + Math.floor(at / 7)] |= 1 << at % 7;
    }
    x += 6 * scale;
  }
}
/* What it says, top to bottom: the sound and the armed track; where one is, tempo, playing or recording; then what matters here: the four dials
   as the window shows them (or the eight tracks on the Tape page), a message of the window over them; and the 16 steps at the bottom. */
const fireDials = () => document.body.dataset.view === 'tape' && !$('#tfx').hidden ? mdials : dials;
function fireScreen() {
  const buf = new Uint8Array(1175); buf[1] = 7; buf[3] = 127; // all eight bands, all columns
  const rect = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < 128 && j >= 0 && j < 64) { const a = i + 128 * (j >> 3), at = BITS[j % 8][a % 7]; buf[4 + Math.floor(a / 7) * 8 + Math.floor(at / 7)] |= 1 << at % 7; } };
  const text = (t, x, y, k) => fireText(buf, t, x, y, k), right = (t, y, k = 1) => text(t, 129 - 6 * k * String(t).length, y, k);
  const view = document.body.dataset.view, tape = view === 'tape', master = tape && !$('#tfx').hidden;
  text(ENG[S.eng].n, 0, 0, 2); right('T' + (S.arm + 1), 0, 2);
  const where = master ? 'MASTER ' + MS[mfed].n : view !== 'play' ? view.toUpperCase() : sq.on ? 'SEQ ' + MODES[S.sq.m].toUpperCase() : fxed >= 0 ? 'FX ' + FX[fxed].n : page === 'sound' ? 'PLAY' : page.toUpperCase();
  text(where, 0, 17); right(S.bpm + (recording ? ' REC' : playing ? ' PLAY' : ' BPM'), 17);
  const message = $('#toast').classList.contains('on') ? $('#toast').textContent : '';
  if (message) {
    const rows = []; let line = ''; for (const w of message.split(' ')) { if (line && (line + ' ' + w).length > 21) { rows.push(line); line = ''; } line += (line ? ' ' : '') + w; } rows.push(line);
    rows.slice(0, 3).forEach((r, i) => text(r, 0, 28 + 9 * i));
  } else if (tape && !master) { // eight tracks: level, mute (hollow), armed (line under), solo (dot)
    S.trk.forEach((t, i) => { const x = i * 16 + 2, h = Math.round(Math.min(1, t.g) * 22); if (t.mute) { rect(x, 48 - h, 1, h); rect(x + 11, 48 - h, 1, h); rect(x, 48 - h, 12, 1); rect(x, 47, 12, 1); } else rect(x, 48 - h, 12, h); if (t.solo) rect(x + 5, 24, 3, 2); if (S.arm === i) rect(x, 50, 12, 2); });
    text(fmt(pos) + (S.loop.on ? '  LOOP' : ''), 0, 54);
    return buf;
  } else { // the four dials, by name, with their place
    fireDials().forEach((d, i) => {
      const y = 26 + 8 * i, name = d.getAttribute('aria-label') || '', word = d.querySelector('b').textContent, v = +d.getAttribute('aria-valuenow') || 0;
      text((FI.touch === i ? '>' : '') + name.slice(0, FI.touch === i ? 9 : 10), 0, y);
      if (word) text(word.slice(0, 10), 64, y); else { rect(64, y + 5, 64, 1); rect(64, y + 1, Math.round(v * .64), 3); }
    });
  }
  const m = S.sq.m, has = (i) => m === 0 ? S.sq.steps[i]?.length : m === 1 ? bits().some((b) => b >> i & 1) : false;
  if (view === 'play') for (let i = 0; i < Math.min(16, S.sq.len); i++) { rect(i * 8, 63, 6, 1); if (has(i)) rect(i * 8, 60, 6, 3); if (live() && sqi === i) rect(i * 8, 58, 6, 6); }
  return buf;
}

/* ---- the encoders: the four knobs are the four dials of the window (or of the master section on the Tape page), SELECT the tempo ---- */
function fireKnob(i, delta) {
  const d = fireDials()[i], key = delta > 0 ? 'ArrowUp' : 'ArrowDown';
  for (let n = Math.min(8, Math.abs(delta)); n > 0; n--) d.onkeydown?.({ key, preventDefault() {} }); // as the arrow keys do, on every page
}
function fireTurnSelect(delta) {
  if (FI.alt) { const t = S.trk[S.arm]; t.g = Math.max(0, Math.min(1.25, t.g + delta * .02)); send({ k: 'trk', t: S.arm, v: { ...t } }); ui(); toast('Track ' + (S.arm + 1) + ' volume ' + Math.round(t.g * 100) + ' %'); }
  else if (FI.shift) { view.free = false; send({ k: 'seek', p: Math.max(0, pos + delta * SR / 4) }); } // along the tape
  else bpm(delta);
}
function fireNextPage() {
  if (document.body.dataset.view === 'tape') { click('#mfx'); return; }
  const tabs = $$('#tabs button').filter((b) => !b.hidden), now = tabs.findIndex((b) => b.dataset.p === page);
  go('play'); tabs[(now + 1) % tabs.length].click();
}
function fireControl(cc, value) {
  if (!node || $('#dlg').open) return;
  const delta = value < 64 ? value : value - 128; if (!delta) return;
  wake();
  if (cc >= 16 && cc < 20) { FI.touch = cc - 16; fireKnob(cc - 16, delta); }
  else if (cc === 118) fireTurnSelect(delta);
}

const fireShow = (buf, all) => { const key = buf.join(); if (!all && key === FI.text) return; FI.out.send([0xF0, 0x47, 0x7F, 0x43, 0x0E, buf.length >> 7 & 127, buf.length & 127, ...buf, 0xF7]); FI.text = key; };

/* ---- what the Fire sends ---- */
function fireNote(note, v) {
  if (note === FB.shift) { FI.shift = v > 0; return; }
  if (note === FB.alt) { FI.alt = v > 0; return; }
  if (note >= 16 && note < 20) { FI.touch = v ? note - 16 : -1; return; } // a knob touched: the screen points at it
  const pad = note - 54, id = 'mfire:' + pad;
  if (!v) { if (FI.pads.delete(pad) && held.has(id)) release(id); return; }
  if (!node || $('#dlg').open) return;
  wake();
  if (pad < 0 || pad > 63) {
    if (note === FB.play) click('#play');
    else if (note === FB.stop) { if (playing || aon) click('#play'); }
    else if (note === FB.rec) click('#rec');
    else if (note === FB.note) { FI.keys = !FI.keys; toast(FI.keys ? 'Fire pads: keys' : 'Fire pads: sequencer'); }
    else if (note === FB.patternUp) FI.page = 1;
    else if (note === FB.patternDown) FI.page = 0;
    else if (note === FB.mode) fireNextPage();
    else if (note === FB.gridLeft) oct(-1);
    else if (note === FB.gridRight) oct(1);
    else if (note === FB.selectPress) click('#click');
    return;
  }
  const row = pad >> 4, x = pad % 16;
  if (fireGrid()) { bits()[fireLine(row)] ^= 1 << x; seqSend(); ui(); return; }
  if (x < 8 && row >= 2) {
    const p = (row - 2) * 8 + x;
    if (firePads() === 'steps') { fireStep(p); return; }
    FI.pads.set(pad, true); if (held.has(id)) release(id); press(id, p, Math.max(.03, v / 127)); const h = held.get(id); if (h?.ns) FI.last = [...h.ns];
    return;
  }
  (x < 8 ? fireTop(row, x) : fireRight(row * 8 + x - 8))?.press();
}
const fireIn = (e) => { const d = e.data, c = d[0] & 0xF0; if (c === 0x90 || c === 0x80) fireNote(d[1], c === 0x90 ? d[2] : 0); else if (c === 0xB0) fireControl(d[1], d[2]); };

/* what each pad is now: for the pictures of the documentation */
window.drizzleFireNames = () => Array.from({ length: 64 }, (_, i) => {
  const row = i >> 4, x = i % 16;
  if (fireGrid()) return x === 0 ? 'line ' + (fireLine(row) + 1) : String(x + 1);
  if (x < 8 && row >= 2) { const k = (row - 2) * 8 + x; return firePads() === 'steps' ? String(k + 1) : drums() ? 'drum ' + (k + 1) : ROOTS[(base() + k) % 12]; }
  return (x < 8 ? fireTop(row, x) : fireRight(row * 8 + x - 8))?.name || '';
});

/* ---- the port ---- */
function fireSend(frame, all) {
  const cells = []; frame.forEach((c, i) => { if (all || !FI.shown || c.join() !== FI.shown[i].join()) cells.push(i, ...c); });
  if (!cells.length) return;
  FI.out.send([0xF0, 0x47, 0x7F, 0x43, 0x65, cells.length >> 7 & 127, cells.length & 127, ...cells, 0xF7]); FI.shown = frame;
}
function fireRelease() { for (const pad of FI.pads.keys()) if (held.has('mfire:' + pad)) release('mfire:' + pad); FI.pads.clear(); FI.shift = FI.alt = false; }
function fireClose(state) {
  if (FI.out) try { fireSend(Array.from({ length: 64 }, () => [0, 0, 0]), true); fireShow(new Uint8Array([0, 7, 0, 127, ...new Array(1171).fill(0)]), true); } catch (e) {}
  if (FI.in) { FI.in.onmidimessage = null; FI.in.close?.(); } FI.out?.close?.();
  FI.in = FI.out = FI.shown = null; fireRelease(); FI.state = state;
}
const FIRE_SAYS = { off: '', notfound: 'Akai Fire not found: plug it in, it connects by itself', busy: 'Akai Fire is used by another program: close it', connected: 'Akai Fire connected' };
function fireState(s) { if (FI.state === s) return; FI.state = s; if (FIRE_SAYS[s]) toast(FIRE_SAYS[s]); if ($('#dlg').open && $('#firestate')) $('#firestate').textContent = FIRE_SAYS[s]; }
async function firePoll() {
  if (FI.busy || !MI.access) return;
  const find = (m) => [...m.values()].find((p) => p.state === 'connected' && isFirePort(p.name)), i = find(MI.access.inputs), o = find(MI.access.outputs);
  if (!i || !o) { if (FI.in) fireClose(FI.state); fireState('notfound'); return; }
  if (FI.in === i && FI.out === o) return;
  FI.busy = true;
  try { await i.open(); await o.open(); if (!fireOn) return; FI.in = i; FI.out = o; FI.shown = null; FI.text = ''; i.onmidimessage = fireIn; midiPorts(); fireState('connected'); }
  catch (e) { fireState('busy'); }
  finally { FI.busy = false; }
}
function fireSet(on) {
  fireOn = on; try { localStorage.setItem('fire', on ? '1' : '0'); } catch (e) {}
  if (!on) fireClose('off'); FI.tick = 0; midiPorts(); // the Fire leaves, or comes back to, the ordinary MIDI inputs
}
const fireRow = () => [el('h3', { textContent: 'Akai Fire' }), el('button', { textContent: 'Akai Fire: pads, keys and colours', ariaPressed: String(fireOn), onclick: () => { fireSet(!fireOn); audioSheet(); } }), el('p', { id: 'firestate', textContent: fireOn ? FIRE_SAYS[FI.state] : '' })];
setInterval(() => {
  if (!fireOn) return;
  if (FI.tick-- <= 0) { FI.tick = 45; firePoll(); } // every 1.5 s
  if (FI.out) try { fireSend(fireFrame()); if (FI.tick % 3 === 0) fireShow(fireScreen()); } catch (e) { fireClose('notfound'); }
}, 33);
addEventListener('pagehide', () => { if (FI.out) fireClose('off'); });
