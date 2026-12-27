// Drizzle for the desktop: a window around the web app, served from the program itself. No network needed. GPL-3.0-only.
const { app, BrowserWindow, Menu, MessageChannelMain, ipcMain, protocol, session, net, shell, utilityProcess } = require('electron');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..', 'app'), HOME = 'app://drizzle/index.html';
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win = null;
  const ours = (e) => String(e.senderFrame?.url || '').startsWith('app://drizzle/'), handle = (k, f) => ipcMain.handle(k, (e, v) => { if (!ours(e)) throw Error('not allowed'); return f(v); });
  // recent projects: the files saved or opened last. The window can only read files that are on this list
  const book = path.join(app.getPath('userData'), 'recent.json'), list = () => { try { return JSON.parse(fs.readFileSync(book, 'utf8')).filter((r) => typeof r.path === 'string' && fs.existsSync(r.path)); } catch (e) { return []; } };
  const add = (f) => { if (!f || !/\.zip$/i.test(f)) return; const L = [{ path: f, name: path.basename(f, path.extname(f)) }, ...list().filter((r) => r.path !== f)].slice(0, 8); try { fs.writeFileSync(book, JSON.stringify(L)); } catch (e) {} };
  handle('recent:list', list); handle('recent:add', add); handle('recent:read', async (f) => { if (!list().some((r) => r.path === f)) throw Error('this file is gone'); const b = await fs.promises.readFile(f); add(f); return b; });
  // the ASIO engine: started when it is needed, and always told to let go of the driver before it ends
  let eng = null, going = null, n = 0; const wait = new Map();
  const start = () => { const p = eng = utilityProcess.fork(path.join(__dirname, 'engine.js'), [], { serviceName: 'Drizzle audio' });
    p.on('message', (m) => { wait.get(m.id)?.(m); wait.delete(m.id); }); p.on('exit', () => { if (eng !== p) return; eng = null; for (const f of wait.values()) f({ error: 'the driver stopped' }); wait.clear(); if (win && !win.isDestroyed()) win.webContents.send('engine-gone'); }); };
  const bye = () => { const p = eng; if (!p) return going || Promise.resolve(); eng = null; for (const f of wait.values()) f({ error: 'closed' }); wait.clear(); return going = new Promise((ok) => { const t = setTimeout(() => p.kill(), 2000); p.once('exit', () => { clearTimeout(t); going = null; ok(); }); p.postMessage({ k: 'bye' }); }); };
  const ask = async (k, v, ports = []) => { await going; if (!eng) start(); const id = ++n; return new Promise((ok) => { const t = setTimeout(() => { if (wait.delete(id)) { ok({ error: 'the driver does not answer' }); bye(); } }, 15000); wait.set(id, (m) => { clearTimeout(t); ok(m); }); eng.postMessage({ id, k, ...v }, ports); }); };
  handle('audio:list', () => ask('list')); handle('audio:stat', () => eng ? ask('stat') : {}); handle('audio:open', async (v) => { const c = new MessageChannelMain(), r = await ask('open', v, [c.port1]); if (r.error) c.port2.close(); else win.webContents.postMessage('engine-port', null, [c.port2]); return r; });
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    protocol.handle('app', async (r) => {
      const u = new URL(r.url), f = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
      if (u.host !== 'drizzle' || !f.startsWith(ROOT + path.sep)) return new Response('Not found', { status: 404 });
      try { return await net.fetch(pathToFileURL(f).toString()); } catch (e) { return new Response('Not found', { status: 404 }); }
    });
    const ok = new Set(['midi', 'midiSysex', 'persistent-storage', 'fullscreen', 'speaker-selection']), mine = (u) => String(u || '').startsWith('app://drizzle');
    session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(ok.has(p) && mine(w.getURL())));
    session.defaultSession.setPermissionCheckHandler((w, p, origin) => (ok.has(p) || p === 'media') && mine(origin)); // media: only to read the names of the outputs, the microphone stays closed
    session.defaultSession.on('will-download', (e, item) => { const project = /^Drizzle-project-/.test(item.getFilename()); item.once('done', (e, state) => { if (project && state === 'completed') add(item.getSavePath()); }); });
    Menu.setApplicationMenu(null);
    win = new BrowserWindow({ width: 1200, height: 860, useContentSize: true, minWidth: 1060, minHeight: 640, backgroundColor: '#1C1C1E', title: 'Drizzle', show: false, icon: path.join(ROOT, 'icon.png'),
      webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required', spellcheck: false } });
    win.once('ready-to-show', () => win.show()); setTimeout(() => { if (win && !win.isVisible()) win.show(); }, 4000);
    win.webContents.on('will-navigate', (e, u) => { if (u !== HOME) e.preventDefault(); });
    // the manual opens in the PDF reader of the computer, from a copy: other programs cannot see inside this one
    const manual = (url) => { const n = path.basename(new URL(url).pathname); if (!/^Drizzle-Manual\.pdf$/.test(n)) return; const f = path.join(app.getPath('temp'), n); try { fs.writeFileSync(f, fs.readFileSync(path.join(ROOT, 'manual', n))); } catch (e) { if (!fs.existsSync(f)) return; } shell.openPath(f); };
    win.webContents.setWindowOpenHandler(({ url }) => url === 'https://ko-fi.com/dafonk' ? (shell.openExternal(url), { action: 'deny' }) : mine(url) && url.endsWith('.pdf') ? (manual(url), { action: 'deny' }) : mine(url) ? { action: 'allow', overrideBrowserWindowOptions: { width: 900, height: 700, autoHideMenuBar: true } } : { action: 'deny' });
    win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
    win.webContents.on('did-start-navigation', (e) => { if (e.isMainFrame && !e.isSameDocument) bye(); }); win.on('close', (e) => { if (eng) { e.preventDefault(); bye().then(() => win?.close()); } });
    win.on('closed', () => { win = null; }); win.loadURL(HOME);
  });
  app.on('window-all-closed', () => app.quit());
}
