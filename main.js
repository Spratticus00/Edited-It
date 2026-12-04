// Edited It — desktop shell. Serves the editor (app/) from a private app:// address in its own window.
const { app, BrowserWindow, Menu, shell, protocol } = require('electron');
const path = require('path');
const fs = require('fs');

const REPO_URL = 'https://github.com/Spratticus00/Edited-It';
const APP_DIR = path.join(__dirname, 'app');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf', '.onnx': 'application/octet-stream', '.txt': 'text/plain' };

// app:// behaves like a secure website, so the on-device speech recognizer can use fast multi-threaded WebAssembly.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } }]);

// AppImages can't use Chromium's setuid sandbox helper, and newer Ubuntu releases block the
// namespace sandbox for unpackaged apps, so the AppImage would refuse to start. The .deb sets
// the helper up properly and keeps the sandbox.
if (process.platform === 'linux' && process.env.APPIMAGE) app.commandLine.appendSwitch('no-sandbox');

// Let clips start playing as soon as the editor asks, like a native app.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// EDITED_SELFTEST=1 (used by the GitHub build): open the app, caption a test video, print the result and quit.
const SELFTEST = process.env.EDITED_SELFTEST === '1';
if (SELFTEST) app.commandLine.appendSwitch('no-sandbox');

function serveApp() {
  protocol.handle('app', async (request) => {
    let rel = decodeURIComponent(new URL(request.url).pathname);
    if (!rel || rel === '/') rel = '/index.html';
    const file = path.normalize(path.join(APP_DIR, rel));
    if (!file.startsWith(APP_DIR)) return new Response('Not found', { status: 404 });
    try {
      const data = await fs.promises.readFile(file);
      return new Response(data, { headers: {
        'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cross-Origin-Resource-Policy': 'same-origin'
      } });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'Edited It',
    backgroundColor: '#121116',
    icon: path.join(__dirname, 'build', 'icon.png'),
    show: false,
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: true }
  });

  win.loadURL('app://edited/index.html?v=' + encodeURIComponent(app.getVersion()));
  win.once('ready-to-show', () => win.show());
  if (SELFTEST) win.webContents.once('did-finish-load', () => runSelfTest(win));

  // Keep the layout fixed: no pinch or Ctrl+scroll page zoom.
  win.webContents.setVisualZoomLevelLimits(1, 1);

  // Open web links in the normal browser, never inside the editor window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app:')) {
      e.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });
  // Exported videos: Electron shows the system "Save As" dialog by default.
}

async function runSelfTest(win) {
  const script = `(async () => {
    const E = window.__edited;
    const info = { protocol: location.protocol, desktopCaptions: E.LOCAL_ASR, isolated: self.crossOriginIsolated };
    const buf = await (await fetch('speech.mp4')).arrayBuffer();
    await E.importFiles([new File([buf], 'speech.mp4', { type: 'video/mp4' })]);
    if (!E.S.clips.length) return { ok: false, why: 'video did not import', ...info };
    E.autoCaption();
    const t0 = Date.now();
    while (Date.now() - t0 < 180000) {
      await new Promise(r => setTimeout(r, 500));
      const caps = E.S.clips.filter(c => c.mediaId === '__cap').map(c => c.text);
      const infoBox = document.querySelector('[data-step="info"].on #infoP');
      if (caps.length) return { ok: /beach/i.test(caps.join(' ')), captions: caps, seconds: (Date.now() - t0) / 1000, ...info };
      if (infoBox && infoBox.textContent) return { ok: false, why: infoBox.textContent, ...info };
    }
    return { ok: false, why: 'timed out', ...info };
  })()`;
  let result;
  try { result = await win.webContents.executeJavaScript(script); }
  catch (e) { result = { ok: false, why: String(e) }; }
  console.log('SELFTEST ' + JSON.stringify(result));
  app.exit(result && result.ok ? 0 : 1);
}

function buildMenu() {
  if (process.platform !== 'darwin') {
    Menu.setApplicationMenu(null); // Windows: the editor has its own menus
    return;
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' },
    { role: 'help', submenu: [{ label: 'Edited It on GitHub', click: () => shell.openExternal(REPO_URL) }] }
  ]));
}

// Story exports arrive as "Name - part 1 of 3.mp4", "Name - part 2 of 3.mp4" ...
// Ask where to save part 1 only, then put the remaining parts next to it.
let partsDir = null, skipBase = null;
function handleDownloads() {
  const { session, dialog } = require('electron');
  session.defaultSession.on('will-download', (_e, item, contents) => {
    const name = item.getFilename();
    const m = / - part (\d+) of (\d+)\.[a-z0-9]+$/i.exec(name);
    if (!m) return; // single files: normal Save dialog
    const part = +m[1], total = +m[2], base = name.slice(0, m.index);
    if (part > 1 && skipBase === base) { item.cancel(); return; }
    if (part === 1) skipBase = null;
    if (part === 1 || !partsDir) {
      const win = BrowserWindow.fromWebContents(contents) || BrowserWindow.getFocusedWindow();
      const ext = path.extname(name).slice(1);
      const chosen = dialog.showSaveDialogSync(win, {
        title: `Save ${total} story parts`,
        buttonLabel: 'Save all parts',
        defaultPath: path.join(partsDir || app.getPath('videos'), name),
        filters: [{ name: 'Video', extensions: [ext] }],
      });
      if (!chosen) { partsDir = null; skipBase = base; item.cancel(); return; }
      partsDir = path.dirname(chosen);
      item.setSavePath(part === 1 ? chosen : path.join(partsDir, name));
      return;
    }
    item.setSavePath(path.join(partsDir, name));
  });
}

app.whenReady().then(() => {
  serveApp();
  handleDownloads();
  buildMenu();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
