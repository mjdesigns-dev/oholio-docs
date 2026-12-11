'use strict';
/* Oholio Docs desktop app.
   Loads the word processor from inside the program (app://oholio). Documents are Word files (.docx) wherever
   you save them: double-clicking one opens it here, and Word can open the same file. Also: spelling
   suggestions on right-click, quick printing and PDFs through a small hidden window, and updates from the
   GitHub releases page. */
const { app, BrowserWindow, protocol, net, session, shell, Menu, dialog, ipcMain, nativeTheme, systemPreferences } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const crypto = require('crypto');
const { execFile, spawn } = require('child_process');
const { pathToFileURL } = require('url');

const OWNER = 'mjdesigns-dev';
const REPO = 'oholio-docs';
const DOWNLOAD_PAGE = `https://${OWNER}.github.io/${REPO}/`;
const isMac = process.platform === 'darwin';
const APP_DIR = path.join(__dirname, 'app');
const ICON = path.join(__dirname, 'build', 'icon.png');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true, codeCache: true } }]);
app.setAppUserModelId('com.mjdesigns.oholiodocs');

let mainWin = null;

/* Word files opened from Finder or File Explorer (double-click, Open With, or dropped on the app icon) */
const pendingOpen = [];
let rendererReady = false;
function queueOpen(paths) {
  const list = (paths || []).filter(p => typeof p === 'string' && /\.docx$/i.test(p) && fs.existsSync(p));
  if (!list.length) return;
  if (rendererReady && mainWin && !mainWin.isDestroyed()) {
    mainWin.webContents.send('open-paths', list);
    if (mainWin.isMinimized()) mainWin.restore();
    mainWin.focus();
  } else pendingOpen.push(...list);
}
app.on('open-file', (e, p) => { e.preventDefault(); queueOpen([p]); });
queueOpen(process.argv.slice(1));

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (e, argv) => {
    if (mainWin) { if (mainWin.isMinimized()) mainWin.restore(); mainWin.focus(); }
    queueOpen(argv.slice(1));
  });
  app.whenReady().then(start);
}

function start() {
  protocol.handle('app', req => {
    let p = decodeURIComponent(new URL(req.url).pathname);
    if (!p || p === '/') p = '/index.html';
    const file = path.normalize(path.join(APP_DIR, p));
    if (!file.startsWith(APP_DIR + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  setupSession(session.defaultSession);
  buildMenu();
  createMainWindow();
  app.on('activate', () => { if (!mainWin) createMainWindow(); });
}
app.on('window-all-closed', () => app.quit());

/* ---------- permissions, spelling, exports ---------- */
const ALLOWED = new Set(['clipboard-read', 'clipboard-sanitized-write', 'fullscreen', 'local-fonts', 'notifications']);
function setupSession(ses) {
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(ALLOWED.has(perm)));
  ses.setPermissionCheckHandler((wc, perm) => ALLOWED.has(perm));
  if (!isMac) { try { ses.setSpellCheckerLanguages(['en-US']); } catch (e) { /* the Mac uses its own spelling */ } }
  // Exports (Word, web page, text) ask where to save, starting in Documents.
  ses.on('will-download', (e, item) => {
    item.setSaveDialogOptions({ title: 'Save', defaultPath: path.join(app.getPath('documents'), item.getFilename() || 'Document') });
  });
}

/* ---------- the document library ----------
   Each document is its own file in the library folder (Application Support on a Mac, AppData on Windows),
   so documents can be as big as they need to be. The list of documents is library/ohdocs_index.json and
   the copy before the last save is kept beside it. */
const LIB = () => path.join(app.getPath('userData'), 'library');
function keyFile(k) {
  k = String(k);
  const m = /^ohdocs:doc:([a-z0-9]{4,40})$/i.exec(k);
  if (m) return path.join(LIB(), 'documents', m[1] + '.json');
  return path.join(LIB(), k.replace(/[^a-z0-9_-]+/gi, '_').slice(0, 80) + '.json');
}
function writeAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.saving-${process.pid}`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}
function storeSet(k, v) {
  const file = keyFile(k);
  if (k === 'ohdocs:index' && fs.existsSync(file)) { try { fs.copyFileSync(file, file.replace(/\.json$/, '.previous.json')); } catch (e) { /* keep going */ } }
  writeAtomic(file, String(v));
}
ipcMain.on('store-get', (e, k) => { try { e.returnValue = fs.readFileSync(keyFile(k), 'utf8'); } catch (err) { e.returnValue = null; } });
ipcMain.on('store-set', (e, k, v) => { try { storeSet(k, v); } catch (err) { e.sender.send('store-error', String(err && err.message || err)); } });
ipcMain.on('store-set-sync', (e, k, v) => { try { storeSet(k, v); e.returnValue = true; } catch (err) { e.returnValue = false; } });
ipcMain.on('store-del', (e, k) => { try { fs.unlinkSync(keyFile(k)); } catch (err) { /* already gone */ } });
ipcMain.on('show-library', () => { const d = LIB(); fs.mkdirSync(d, { recursive: true }); shell.openPath(d); });

/* ---------- documents on disk ---------- */
function friendlyErr(err) {
  const c = err && err.code;
  if (c === 'EBUSY' || c === 'EPERM' || c === 'EACCES') return 'The file is open in another app (like Word), or this folder can’t be changed. Close it there and try again.';
  if (c === 'ENOENT') return 'That folder isn’t there anymore.';
  if (c === 'ENOSPC') return 'The disk is full.';
  return String(err && err.message || err);
}
async function writeFileAtomic(file, data) {
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.saving-${process.pid}`);
  await fsp.writeFile(tmp, data);
  try { await fsp.rename(tmp, file); } catch (err) { await fsp.rm(tmp, { force: true }).catch(() => {}); throw err; }
}
function safePath(name) { try { return app.getPath(name); } catch (e) { return app.getPath('home'); } }
/* On a Mac, the save window opens full size (the whole Finder view with the sidebar and folders),
   not the small version. macOS remembers that choice per app, so it is set before every save. */
function expandSavePanel() {
  if (!isMac) return;
  try {
    systemPreferences.setUserDefault('NSNavPanelExpandedStateForSaveMode', 'boolean', true);
    systemPreferences.setUserDefault('NSNavPanelExpandedStateForSaveMode2', 'boolean', true);
  } catch (e) { /* the small version still works */ }
}
ipcMain.handle('save-dialog', async (e, o = {}) => {
  expandSavePanel();
  const r = await dialog.showSaveDialog(mainWin, { title: o.title || 'Save', defaultPath: o.defaultPath || undefined, filters: o.filters || undefined, buttonLabel: o.buttonLabel || 'Save', properties: ['createDirectory', 'showOverwriteConfirmation'] });
  return r.canceled || !r.filePath ? null : r.filePath;
});
ipcMain.handle('open-dialog', async (e, o = {}) => {
  const r = await dialog.showOpenDialog(mainWin, { title: 'Open', defaultPath: o.defaultPath || undefined, properties: ['openFile', 'multiSelections'], filters: [{ name: 'Documents', extensions: ['docx', 'txt', 'md', 'html', 'htm', 'ohdoc'] }, { name: 'Word Documents', extensions: ['docx'] }] });
  return r.canceled ? [] : r.filePaths;
});
ipcMain.handle('file-read', async (e, p) => {
  try { const data = await fsp.readFile(p); return { ok: true, data }; }
  catch (err) { return { ok: false, error: err && err.code === 'ENOENT' ? 'missing' : friendlyErr(err) }; }
});
ipcMain.handle('file-write', async (e, p, data) => {
  try { await writeFileAtomic(String(p), Buffer.from(data)); return { ok: true }; }
  catch (err) { return { ok: false, error: friendlyErr(err) }; }
});
ipcMain.handle('file-exists', async (e, p) => { try { return fs.statSync(String(p)).isFile(); } catch (err) { return false; } });
ipcMain.handle('file-rename', async (e, from, newName) => {
  try {
    const name = String(newName).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!name || name === '.docx') return { ok: false, error: 'empty' };
    const to = path.join(path.dirname(from), name);
    if (to === from) return { ok: true, path: to };
    if (fs.existsSync(to) && to.toLowerCase() !== String(from).toLowerCase()) return { ok: false, error: 'exists' };
    await fsp.rename(from, to);
    return { ok: true, path: to };
  } catch (err) { return { ok: false, error: friendlyErr(err) }; }
});
ipcMain.on('reveal', (e, p) => { try { shell.showItemInFolder(String(p)); } catch (err) { /* nothing to show */ } });
ipcMain.on('renderer-ready', () => {
  rendererReady = true;
  if (pendingOpen.length && mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('open-paths', pendingOpen.splice(0));
});

/* ---------- printing and PDFs ----------
   Printing happens in a hidden window that is made once, a few seconds after the app opens, and then
   kept. While you type, the open document is quietly laid out in it, so when you press Print it is
   already there and the print dialog opens right away. The printers are looked up ahead of time too,
   since asking the Mac or Windows for printers is the slow part the first time. */
let printWin = null, printLoaded = null, printChain = Promise.resolve(), printerName = '';
const PRINT_FILE = () => path.join(os.tmpdir(), `oholio-docs-print-${process.pid}.html`);
function getPrintWin() {
  if (printWin && !printWin.isDestroyed()) return printWin;
  printWin = new BrowserWindow({ show: false, width: 1000, height: 1300, skipTaskbar: true, webPreferences: { sandbox: true, contextIsolation: true, javascript: false, spellcheck: false, backgroundThrottling: false } });
  printWin.on('closed', () => { printWin = null; printLoaded = null; });
  printLoaded = null;
  return printWin;
}
function loadForPrint(html) {
  const job = printChain.then(async () => {
    const w = getPrintWin();
    if (printLoaded === html) return w;
    await fsp.writeFile(PRINT_FILE(), html, 'utf8');
    await w.loadFile(PRINT_FILE());
    printLoaded = html;
    return w;
  });
  printChain = job.catch(() => {});
  return job;
}
function warmPrinting() {
  loadForPrint('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>')
    .then(w => w.webContents.getPrintersAsync())
    .then(list => {
      // Use the computer's default printer by name so printing doesn't have to look it up again.
      const names = new Set((list || []).map(p => p && p.name).filter(Boolean));
      if (!isMac || !names.size) return;
      require('child_process').execFile('/usr/bin/lpstat', ['-d'], { timeout: 5000 }, (err, out) => {
        const m = !err && /:\s*(\S+)\s*$/.exec(String(out || '').trim());
        if (m && names.has(m[1])) printerName = m[1];
      });
    })
    .catch(() => {});
}
function closePrintWin() { if (printWin && !printWin.isDestroyed()) printWin.destroy(); printWin = null; printLoaded = null; fs.rm(PRINT_FILE(), { force: true }, () => {}); }
app.on('before-quit', closePrintWin);
ipcMain.on('print-prepare', (e, html) => { loadForPrint(String(html)).catch(() => {}); });
ipcMain.handle('print-html', async (e, html) => {
  let w;
  try { w = await loadForPrint(String(html)); } catch (err) { return { ok: false, error: friendlyErr(err) }; }
  const go = opts => new Promise(res => w.webContents.print(opts, (ok, reason) => res({ ok, reason: reason || '' })));
  let r = await go(printerName ? { printBackground: true, deviceName: printerName } : { printBackground: true });
  if (!r.ok && printerName && /device|printer/i.test(r.reason)) { printerName = ''; r = await go({ printBackground: true }); }
  return r;
});
ipcMain.handle('pdf-html', async (e, html, file, margins) => {
  try {
    const w = await loadForPrint(String(html));
    const m = margins || {};
    const data = await w.webContents.printToPDF({ preferCSSPageSize: true, printBackground: true, margins: { top: +m.top || 0, bottom: +m.bottom || 0, left: +m.left || 0, right: +m.right || 0 } });
    await writeFileAtomic(String(file), data);
    return { ok: true };
  } catch (err) { return { ok: false, error: friendlyErr(err) }; }
});

/* ---------- the window ---------- */
function createMainWindow() {
  mainWin = new BrowserWindow({
    width: 1440, height: 920, minWidth: 900, minHeight: 600, show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0d0e12' : '#f4f5f8', title: 'Oholio Docs', icon: ICON, autoHideMenuBar: !isMac,
    // Mac: no separate title bar; the close, minimize and zoom buttons sit at the top of the app's own menu
    ...(isMac ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 14, y: 18 } } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true }
  });
  mainWin.once('ready-to-show', () => { mainWin.maximize(); mainWin.show(); });
  mainWin.loadURL('app://oholio/index.html');

  const wc = mainWin.webContents;
  mainWin.on('enter-full-screen', () => wc.send('fullscreen', true));
  mainWin.on('leave-full-screen', () => wc.send('fullscreen', false));
  wc.setWindowOpenHandler(({ url }) => { openExternal(url); return { action: 'deny' }; });
  // Never navigate away from the app (for example when a file is dropped outside the page).
  wc.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); openExternal(url); } });
  wc.on('context-menu', (e, params) => {
    const items = [];
    if (params.misspelledWord) {
      for (const s of (params.dictionarySuggestions || []).slice(0, 6)) items.push({ label: s, click: () => wc.replaceMisspelling(s) });
      if (!items.length) items.push({ label: 'No spelling suggestions', enabled: false });
      items.push({ label: 'Add to Dictionary', click: () => wc.session.addWordToSpellCheckerDictionary(params.misspelledWord) }, { type: 'separator' });
    }
    if (params.isEditable) items.push({ role: 'cut', enabled: params.editFlags.canCut }, { role: 'copy', enabled: params.editFlags.canCopy }, { role: 'paste', enabled: params.editFlags.canPaste }, { type: 'separator' }, { role: 'selectAll' });
    else if (params.selectionText) items.push({ role: 'copy' });
    if (items.length) Menu.buildFromTemplate(items).popup({ window: mainWin });
  });
  mainWin.on('close', e => {
    if (allowClose) return;
    e.preventDefault();
    flushRenderer().then(() => { allowClose = true; if (mainWin && !mainWin.isDestroyed()) mainWin.close(); });
  });
  mainWin.on('closed', () => { mainWin = null; rendererReady = false; allowClose = false; closePrintWin(); });
  wc.once('did-finish-load', () => { setTimeout(warmPrinting, 2500); setTimeout(() => checkForUpdates(false), 6000); setInterval(() => checkForUpdates(false), 60 * 60 * 1000); });
}
/* Before the window closes (or the app quits to update), the page writes any unsaved changes to the file. */
let allowClose = false;
const flushWaiters = [];
function flushRenderer(timeout = 10000) {
  return new Promise(res => {
    if (!mainWin || mainWin.isDestroyed()) return res();
    flushWaiters.push(res);
    mainWin.webContents.send('app-closing');
    setTimeout(res, timeout);
  });
}
ipcMain.on('close-ok', () => { flushWaiters.splice(0).forEach(f => f()); });
function openExternal(url) { if (/^(https?|mailto):/i.test(String(url || ''))) shell.openExternal(url).catch(() => {}); }
const toPage = cmd => { if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('menu', cmd); };

function buildMenu() {
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [
      { label: 'New Document…', accelerator: 'CmdOrCtrl+N', click: () => toPage('new') },
      { label: 'Open…', accelerator: 'CmdOrCtrl+O', click: () => toPage('open') },
      { label: 'Home', accelerator: 'CmdOrCtrl+Shift+H', click: () => toPage('home') },
      { type: 'separator' },
      { label: 'Save', accelerator: 'CmdOrCtrl+S', registerAccelerator: false, click: () => toPage('save') },
      { label: 'Save As…', accelerator: 'CmdOrCtrl+Shift+S', registerAccelerator: false, click: () => toPage('save-as') },
      { label: 'Print…', accelerator: 'CmdOrCtrl+P', registerAccelerator: false, click: () => toPage('print') },
      { type: 'separator' },
      { label: isMac ? 'Show in Finder' : 'Show in File Explorer', click: () => toPage('reveal') },
      { type: 'separator' },
      isMac ? { role: 'close' } : { role: 'quit', label: 'Exit' }] },
    { label: 'Edit', submenu: [
      { role: 'undo', registerAccelerator: false }, { role: 'redo', registerAccelerator: false }, { type: 'separator' },
      { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }, { type: 'separator' },
      { label: 'Find…', accelerator: 'CmdOrCtrl+F', registerAccelerator: false, click: () => toPage('find') }] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' },
    { role: 'help', submenu: [
      { label: 'Check for Updates…', click: () => checkForUpdates(true) },
      { label: 'Oholio Docs download page', click: () => shell.openExternal(DOWNLOAD_PAGE) }] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
ipcMain.on('desk-info', e => { e.returnValue = { version: app.getVersion(), platform: process.platform, downloadPage: DOWNLOAD_PAGE, home: app.getPath('home'), documents: app.getPath('documents'), downloads: safePath('downloads') }; });
ipcMain.on('open-external', (e, url) => openExternal(url));

/* ---------- updates ----------
   New versions are published on GitHub (mjdesigns-dev/oholio-docs › Releases). The app asks GitHub for the
   newest release when it opens and every hour. When there is one, a notice appears at the bottom right.
   Clicking Update downloads it with a progress bar and installs it in place, then Oholio Docs reopens on the
   new version. Documents stay where they are.
   Mac: the app isn't signed by Apple, so it can't use the usual macOS updater. It downloads the Mac zip, checks
   it byte for byte against the release's checksum, unpacks it, and swaps it in for this copy once the app has
   quit. A copy downloaded by the app itself isn't quarantined, so macOS opens it without asking again.
   Windows: electron-updater downloads the new installer (checked against latest.yml) and runs it quietly.
   (Same approach as Oholio Present and Oholio Design.) */
const UPDATE_API = process.env.OHOLIO_DOCS_UPDATE_API || `https://api.github.com/repos/${OWNER}/${REPO}/releases/latest`;
const UA = { 'User-Agent': 'Oholio-Docs' };
let updateFound = null, updateBusy = false, lastErr = 0;
function sendUpdate(u) { if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('update', u); }
function newer(a, b) {
  const x = String(a).split(/[.-]/).map(n => parseInt(n, 10) || 0), y = String(b).split(/[.-]/).map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
  return false;
}
const appVersion = () => process.env.OHOLIO_DOCS_TEST_VERSION || app.getVersion();
function bundlePath() {
  if (process.env.OHOLIO_DOCS_TEST_BUNDLE) return process.env.OHOLIO_DOCS_TEST_BUNDLE;
  const m = app.getPath('exe').match(/^(.*?\.app)\/Contents\/MacOS\//);
  return m ? m[1] : null;
}
function selfUpdate() {
  if (process.platform === 'win32') return app.isPackaged ? { ok: true, win: true } : { ok: false, why: 'dev' };
  if (!process.env.OHOLIO_DOCS_TEST_BUNDLE && (!isMac || !app.isPackaged)) return { ok: false, why: 'dev' };
  const b = bundlePath();
  if (!b) return { ok: false, why: 'dev' };
  if (/\/AppTranslocation\//.test(b) || b.startsWith('/Volumes/')) return { ok: false, why: 'not-installed' };
  try { fs.accessSync(path.dirname(b), fs.constants.W_OK); fs.accessSync(b, fs.constants.W_OK); } catch (e) { return { ok: false, why: 'permission' }; }
  return { ok: true, bundle: b };
}
const runTool = (cmd, args) => new Promise((res, rej) => execFile(cmd, args, { timeout: 300000, maxBuffer: 1 << 20 }, (err, out) => (err ? rej(err) : res(String(out)))));
const CONN_ERR = /ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|ERR_NETWORK|ERR_CONNECTION|fetch failed|network/i;
async function checkForUpdates(manual) {
  manual = !!manual;
  if (updateBusy) return;
  if (!app.isPackaged && !process.env.OHOLIO_DOCS_UPDATE_API) { if (manual) sendUpdate({ state: 'none', manual }); return; }
  try {
    const r = await net.fetch(UPDATE_API, { headers: { ...UA, Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(20000) });
    if (r.status === 404) return sendUpdate({ state: 'none', manual });
    if (!r.ok) throw new Error('GitHub answered ' + r.status);
    const j = await r.json();
    const v = String(j.tag_name || '').replace(/^v/i, '');
    if (!v || !newer(v, appVersion())) return sendUpdate({ state: 'none', manual });
    const assets = Array.isArray(j.assets) ? j.assets : [];
    const win = process.platform === 'win32';
    const pkg = win ? assets.find(a => /\.exe$/i.test(a.name)) : assets.find(a => /\.zip$/i.test(a.name) && /mac/i.test(a.name)) || assets.find(a => /\.zip$/i.test(a.name));
    const yml = assets.find(a => (win ? /^latest\.yml$/i : /^latest-mac\.yml$/i).test(a.name));
    updateFound = { version: v, pkg: pkg ? pkg.browser_download_url : null, size: pkg ? pkg.size : 0, pkgName: pkg ? pkg.name : '', yml: yml ? yml.browser_download_url : null };
    const can = selfUpdate(), has = !!updateFound.pkg && !!updateFound.yml;
    sendUpdate({ state: 'available', version: v, size: updateFound.size, canInstall: can.ok && has, why: can.ok ? (has ? null : 'no-package') : can.why, url: DOWNLOAD_PAGE, manual });
  } catch (e) {
    if (!manual && Date.now() - lastErr < 3000) return;
    lastErr = Date.now();
    const m = String(e && e.message || e);
    sendUpdate({ state: 'error', manual, error: CONN_ERR.test(m) || /Timeout|abort/i.test(m) ? 'Couldn’t reach GitHub to check for updates. Check that this computer is online.' : 'Couldn’t check for updates: ' + m });
  }
}
// The release's own checksum for the download (electron-builder writes it into latest-mac.yml).
async function expectedSha512(name) {
  const r = await net.fetch(updateFound.yml, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('The update’s checksum didn’t download (GitHub answered ' + r.status + ').');
  const text = await r.text(), lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*-?\s*url:\s*(.+?)\s*$/);
    if (m && m[1].replace(/^['"]|['"]$/g, '') === name) {
      for (let k = i + 1; k < Math.min(lines.length, i + 4); k++) { const sm = lines[k].match(/^\s*sha512:\s*(\S+)/); if (sm) return sm[1]; }
    }
  }
  const top = text.match(/^path:\s*(.+)$/m), sum = text.match(/^sha512:\s*(\S+)/m);
  if (top && sum && top[1].trim() === name) return sum[1];
  throw new Error('The update’s checksum is missing, so it wasn’t installed.');
}
const SWAP_SCRIPT = `#!/bin/bash
# Oholio Docs update: waits for the app to quit, swaps in the new version, opens it.
PID="$1"; OLD="$2"; NEW="$3"; TMP="$4"
for i in $(seq 1 300); do kill -0 "$PID" 2>/dev/null || break; sleep 0.2; done
kill -0 "$PID" 2>/dev/null && kill "$PID" 2>/dev/null && sleep 1
BAK="$OLD.previous-version"
rm -rf "$BAK"
if mv "$OLD" "$BAK"; then
  if mv "$NEW" "$OLD" 2>/dev/null || ditto "$NEW" "$OLD"; then
    rm -rf "$BAK"
  else
    rm -rf "$OLD"; mv "$BAK" "$OLD"
  fi
fi
xattr -dr com.apple.quarantine "$OLD" 2>/dev/null
[ -n "$OHOLIO_DOCS_UPDATE_NO_OPEN" ] || open "$OLD"
rm -rf "$TMP"
`;
function progress(m) { sendUpdate({ state: 'progress', version: updateFound && updateFound.version, ...m }); }
function quitForUpdate(fn) { flushRenderer().then(() => { allowClose = true; setTimeout(fn, 200); }); }
async function installUpdate() {
  if (updateBusy) return;
  if (!updateFound || !updateFound.pkg) { sendUpdate({ state: 'error', manual: true, error: 'There’s no update to install. Check for updates first.' }); return; }
  const can = selfUpdate();
  if (!can.ok) { sendUpdate({ state: 'available', version: updateFound.version, canInstall: false, why: can.why, url: DOWNLOAD_PAGE, manual: true }); return; }
  updateBusy = true;
  if (can.win) return installUpdateWindows();
  const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'oholio-docs-update-'));
  try {
    const want = await expectedSha512(updateFound.pkgName);
    const r = await net.fetch(updateFound.pkg, { headers: { ...UA, Accept: 'application/octet-stream' } });
    if (!r.ok || !r.body) throw new Error('The download didn’t start (GitHub answered ' + r.status + ').');
    const total = +r.headers.get('content-length') || updateFound.size || 0;
    const zipPath = path.join(tmp, 'update.zip');
    const fh = await fsp.open(zipPath, 'w');
    const hash = crypto.createHash('sha512');
    let got = 0, last = 0;
    progress({ phase: 'download', got, total });
    try {
      const reader = r.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        hash.update(value); await fh.write(value); got += value.length;
        if (Date.now() - last > 150) { last = Date.now(); progress({ phase: 'download', got, total }); }
      }
    } finally { await fh.close(); }
    progress({ phase: 'download', got, total: total || got });
    if (hash.digest('base64') !== want) throw new Error('The download didn’t match the release exactly, so it wasn’t installed. Try again.');
    progress({ phase: 'install' });
    const out = path.join(tmp, 'unpacked');
    await fsp.mkdir(out);
    if (process.env.OHOLIO_DOCS_UPDATE_UNZIP) await runTool(process.env.OHOLIO_DOCS_UPDATE_UNZIP, ['-q', zipPath, '-d', out]);
    else await runTool('/usr/bin/ditto', ['-x', '-k', zipPath, out]);
    const name = (await fsp.readdir(out)).find(n => n.endsWith('.app'));
    if (!name) throw new Error('The download didn’t contain the app.');
    const fresh = path.join(out, name);
    if (isMac) {
      const v = (await runTool('/usr/bin/plutil', ['-extract', 'CFBundleShortVersionString', 'raw', '-o', '-', path.join(fresh, 'Contents', 'Info.plist')])).trim();
      if (v !== updateFound.version) throw new Error(`The download is version ${v}, not ${updateFound.version}.`);
      await runTool('/usr/bin/xattr', ['-dr', 'com.apple.quarantine', fresh]).catch(() => {});
    }
    const script = path.join(tmp, 'swap.sh');
    await fsp.writeFile(script, SWAP_SCRIPT, { mode: 0o755 });
    spawn('/bin/bash', [script, String(process.pid), can.bundle, fresh, tmp], { detached: true, stdio: 'ignore' }).unref();
    progress({ phase: 'restart' });
    quitForUpdate(() => app.quit());
  } catch (err) {
    updateBusy = false;
    fsp.rm(tmp, { recursive: true, force: true }).catch(() => {});
    const m = String(err && err.message || err);
    sendUpdate({ state: 'error', manual: true, failed: true, version: updateFound.version, error: CONN_ERR.test(m) ? 'Couldn’t reach GitHub to download the update. Check that this computer is online.' : m });
  }
}
async function installUpdateWindows() {
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.removeAllListeners('download-progress');
    autoUpdater.on('download-progress', p => progress({ phase: 'download', got: p.transferred || 0, total: p.total || 0 }));
    const r = await autoUpdater.checkForUpdates();
    if (!r || !r.updateInfo || !newer(r.updateInfo.version, appVersion())) throw new Error('There’s no newer version to install.');
    progress({ phase: 'download', got: 0, total: updateFound.size || 0 });
    await autoUpdater.downloadUpdate();
    progress({ phase: 'restart' });
    quitForUpdate(() => autoUpdater.quitAndInstall(true, true));
  } catch (err) {
    updateBusy = false;
    const m = String(err && err.message || err);
    sendUpdate({ state: 'error', manual: true, failed: true, version: updateFound && updateFound.version, error: CONN_ERR.test(m) ? 'Couldn’t reach GitHub to download the update. Check that this computer is online.' : m });
  }
}
ipcMain.on('check-updates', (e, manual) => checkForUpdates(manual));
ipcMain.on('install-update', () => installUpdate());
