// Drizzle for the desktop: a window around the web app, served from the program itself. No network needed. GPL-3.0-only.
const { app, BrowserWindow, Menu, protocol, session, net } = require('electron');
const path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..', 'app'), HOME = 'app://drizzle/index.html';
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win = null;
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    protocol.handle('app', async (r) => {
      const u = new URL(r.url), f = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
      if (u.host !== 'drizzle' || !f.startsWith(ROOT + path.sep)) return new Response('Not found', { status: 404 });
      try { return await net.fetch(pathToFileURL(f).toString()); } catch (e) { return new Response('Not found', { status: 404 }); }
    });
    const ok = new Set(['midi', 'midiSysex', 'persistent-storage', 'fullscreen']), mine = (u) => String(u || '').startsWith('app://drizzle');
    session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(ok.has(p) && mine(w.getURL())));
    session.defaultSession.setPermissionCheckHandler((w, p, origin) => ok.has(p) && mine(origin));
    Menu.setApplicationMenu(null);
    win = new BrowserWindow({ width: 1200, height: 860, useContentSize: true, minWidth: 1060, minHeight: 640, backgroundColor: '#D8DBD8', title: 'Drizzle', show: false, icon: path.join(ROOT, 'icon.png'),
      webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required', spellcheck: false } });
    win.once('ready-to-show', () => win.show()); setTimeout(() => { if (win && !win.isVisible()) win.show(); }, 4000);
    win.webContents.on('will-navigate', (e, u) => { if (u !== HOME) e.preventDefault(); });
    win.webContents.setWindowOpenHandler(({ url }) => mine(url) ? { action: 'allow', overrideBrowserWindowOptions: { width: 900, height: 700, autoHideMenuBar: true } } : { action: 'deny' });
    win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
    win.on('closed', () => { win = null; }); win.loadURL(HOME);
  });
  app.on('window-all-closed', () => app.quit());
}
