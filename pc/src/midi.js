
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
  const a = MI.access ? [...MI.access.inputs.values()].filter((p) => p.state === 'connected') : [];
  const seen = new Set(a.map((p) => p.id)); for (const i of midiIds()) { const s = i.slice(1, i.lastIndexOf(':', i.lastIndexOf(':') - 1)); if (!seen.has(s)) midiDrop(s); }
  for (const p of a) { if (MI.off.has(p.name)) { if (p.onmidimessage) { p.onmidimessage = null; midiDrop(p.id); } } else if (!p.onmidimessage) p.onmidimessage = (e) => midiIn(p.id, e.data); }
  $('#midi').setAttribute('aria-pressed', a.some((p) => !MI.off.has(p.name))); return a;
}
function midiSheet() {
  const l = el('div', { className: 'midi' }), a = midiPorts();
  if (MI.err) l.append(el('p', { textContent: 'MIDI could not start: ' + MI.err })); else if (!a.length) l.append(el('p', { textContent: 'No MIDI keyboard found. Plug one in: it shows up here by itself. If another program is using it, close that program first.' }));
  else l.append(el('p', { textContent: 'Choose which devices play Drizzle.' }), ...a.map((p) => el('button', { textContent: p.name, ariaPressed: String(!MI.off.has(p.name)), onclick: () => { MI.off.has(p.name) ? MI.off.delete(p.name) : MI.off.add(p.name); try { localStorage.setItem('midi-off', JSON.stringify([...MI.off])); } catch (e) {} midiSheet(); } })));
  l.append(el('p', { id: 'midilast', textContent: MI.last || 'No note received yet' })); const d = $('#dlg'), k = [el('h2', { textContent: 'MIDI in' }), l, el('div', { className: 'act' }, el('button', { textContent: 'Close', onclick: () => d.close() }))]; d.replaceChildren(...k); d.dataset.midi = '1'; if (!d.open) d.showModal();
}
$('#midi').onclick = midiSheet;
(async () => { try { if (!navigator.requestMIDIAccess) throw Error('not available here'); MI.access = await navigator.requestMIDIAccess(); MI.access.onstatechange = () => { midiPorts(); if ($('#dlg').open && $('#midilast')) midiSheet(); }; } catch (e) { MI.err = e.message; } midiPorts(); })();
