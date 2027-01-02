// Copies the web app into app/ and adapts it for the desktop. The web app itself is never changed.
const fs = require('fs'), path = require('path'), src = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), out = path.join(__dirname, '..', 'app'), own = path.join(__dirname, '..', 'src');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);
for (const d of ['skin', 'manual']) fs.cpSync(path.join(src, d), path.join(out, d), { recursive: true, filter: (f) => !/\.(py|json|md)$|__pycache__/.test(f) });
for (const f of ['app.css', 'skin.css', 'skin.js', 'help.js', 'app.js', 'scenes.js', 'lfo.js', 'master.js', 'pack.js', 'backup.js', 'worklet.js', 'dsp.js', 'index.html', 'icon.png', 'dafonk.svg', 'donate.svg', 'source.txt', 'LICENSE.txt']) fs.copyFileSync(path.join(src, f), path.join(out, f));
for (const f of fs.readdirSync(own).filter((f) => f.endsWith('.woff2') || f === 'font-license.txt')) fs.copyFileSync(path.join(own, f), path.join(out, f));
const edit = (f, L) => { const p = path.join(out, f); let s = fs.readFileSync(p, 'utf8'); for (const [a, b] of L) { if (s.split(a).length !== 2) throw Error(`${f}: expected exactly one "${a.slice(0, 60)}"`); s = s.replace(a, () => b); } fs.writeFileSync(p, s); };
const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8'), ver = fs.readFileSync(path.join(out, 'app.js'), 'utf8').match(/`Version ([\d-]+ \w+)/)[1]; // the one of Drizzle check, written under the name
edit('index.html', [
  [html.match(/<link rel="stylesheet" href="https:\/\/fonts[^>]+>\n/)[0], ''], ['<link rel="manifest" href="manifest.webmanifest">\n', ''],
  [html.match(/<script>if \('serviceWorker'.+<\/script>\n/)[0], ''],
  ['<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="default-src 'self' blob: data:; script-src 'self' blob: 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'">`],
  ['alt="DAFONK">Drizzle<svg', `alt="DAFONK"><span class="nm">Drizzle<small>${ver}</small></span><svg`],
  ['<button id="undo"', '<button id="midi" class="pill" aria-pressed="false">MIDI</button>\n  <button id="undo"'],
  ['Nothing leaves your iPad.', 'Nothing leaves your computer.'], ['Files are made on your iPad. Save them to Files, or send them to your computer with AirDrop or Mail.', 'Files are made on your computer. Choose where to save each one.']]);
const js = fs.readFileSync(path.join(out, 'app.js'), 'utf8'), end = js.lastIndexOf('}');
fs.writeFileSync(path.join(out, 'app.js'), js.slice(0, end) + ['fire.js', 'sl.js', 'midi.js'].map((f) => fs.readFileSync(path.join(own, f), 'utf8')).join('') + js.slice(end));
edit('app.js', [['Ready. Tap Save, then choose Save to Files.', 'Ready. Click Save and choose a folder.'], ['if (touch && navigator.canShare', 'if (false && navigator.canShare'],
  ["addEventListener('blur', () => { [...held.keys()].forEach(release); if (!sq.on) send({ k: 'panic' }); });", "addEventListener('blur', () => { [...held.keys()].filter((i) => String(i)[0] !== 'm').forEach(release); if (!sq.on && !midiIds().length) send({ k: 'panic' }); }); // MIDI keeps playing when another window is in front"]]);
fs.appendFileSync(path.join(out, 'app.css'), '\n' + [400, 500, 600, 700].map((w) => `@font-face{font-family:'Familjen Grotesk';font-weight:${w};src:url(familjen-grotesk-latin-${w}-normal.woff2)}`).join('') + '\n.nm{position:relative;top:-6px}.nm small{position:absolute;left:1px;top:calc(100% - 4px);font-size:12px;line-height:1;font-weight:500;opacity:.7}@media(max-width:900px){.nm small{display:none}}#midi.hit{background:var(--saf);color:var(--on)}.midi{display:flex;flex-direction:column;gap:8px;min-width:420px}.midi button{background:var(--hi);text-align:left;padding:0 16px}.midi [aria-pressed=true]{background:var(--lil);color:var(--lid)}dialog h3{font-size:17px;margin:4px 0 8px}#audio{margin-bottom:14px}#audio~.midi{min-width:0}dialog:has(#audio){overflow-x:hidden}#audio label{margin:9px 0}dialog select{flex:1;min-width:0;height:44px;padding:0 12px;font:inherit;font-weight:600;color:#E9E6DE;background:#0B0C0E;border:1px solid var(--edge);border-radius:8px}\n');
// the ASIO engine: only the compiled files of audify, with their licenses
const lib = path.join(__dirname, '..', 'node_modules', 'audify'), nat = path.join(__dirname, '..', 'native'); fs.rmSync(nat, { recursive: true, force: true }); fs.mkdirSync(nat);
for (const f of ['audify.node', 'rtaudio.dll', 'opus.dll']) fs.copyFileSync(path.join(lib, 'build', 'Release', f), path.join(nat, f));
for (const [f, to] of [['LICENSE', 'LICENSE-audify.txt'], ['vendor/rtaudio/LICENSE', 'LICENSE-rtaudio.txt'], ['vendor/opus/COPYING', 'LICENSE-opus.txt']]) fs.copyFileSync(path.join(lib, f), path.join(nat, to));
console.log('app/ is ready');
