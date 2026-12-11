// Prizm desktop - main process.
// Serves the built website from disk at prizm://app, forwards /api/* to prizmstudios.app, and owns
// windows, menus, dialogs and project files. The page gets only the narrow API in preload.cjs.
import { app, BrowserWindow, Menu, dialog, ipcMain, protocol, safeStorage, screen, session, shell } from 'electron';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { existsSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RENDERER_DIR = path.join(HERE, 'renderer');
const APP_ORIGIN = 'prizm://app';
const UPSTREAM = 'https://prizmstudios.app';
const MAX_PROJECT_BYTES = 50 * 1024 * 1024;
const SMOKE_OUT = process.env.PRIZM_SMOKE_OUT || '';

protocol.registerSchemesAsPrivileged([
  { scheme: 'prizm', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

let win = null;
let currentProjectPath = null;
let pendingProjectPath = findProjectArg(process.argv);
let sessionToken = null;

if (!app.requestSingleInstanceLock()) app.quit();

// --- Sign-in token: the Worker's prizm_session cookie, kept encrypted by the OS (DPAPI on Windows) ---

const tokenFile = () => path.join(app.getPath('userData'), 'session.bin');

async function loadToken() {
  try {
    if (safeStorage.isEncryptionAvailable()) sessionToken = safeStorage.decryptString(await readFile(tokenFile()));
  } catch {
    sessionToken = null;
  }
}

async function storeToken(value) {
  sessionToken = value || null;
  if (!sessionToken) return rm(tokenFile(), { force: true });
  // Without OS encryption the token stays in memory only, so the user signs in again next launch.
  if (safeStorage.isEncryptionAvailable()) await writeFile(tokenFile(), safeStorage.encryptString(sessionToken));
}

// --- prizm://app: local files, plus /api/* forwarded to the live Worker ---

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml',
  '.wasm': 'application/wasm',
};
const DROP_REQUEST = new Set(['host', 'origin', 'referer', 'cookie', 'connection', 'content-length']);
const DROP_RESPONSE = new Set(['set-cookie', 'content-encoding', 'content-length', 'transfer-encoding', 'connection']);
let csp = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; connect-src 'self'; object-src 'none'; base-uri 'self'";

async function loadCsp() {
  // Same policy as the website: public/_headers is copied into the build.
  try {
    const m = /^\s*Content-Security-Policy:\s*(.+)$/m.exec(await readFile(path.join(RENDERER_DIR, '_headers'), 'utf8'));
    if (m) csp = m[1].trim();
  } catch {}
}

async function serveFile(url) {
  let rel;
  try {
    rel = decodeURIComponent(url.pathname);
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  let file = path.normalize(path.join(RENDERER_DIR, rel));
  if (!file.startsWith(RENDERER_DIR + path.sep)) return new Response('Not found', { status: 404 });
  let ext = path.extname(file).toLowerCase();
  const isFile = existsSync(file) && statSync(file).isFile();
  if (!isFile) {
    if (ext && ext !== '.html') return new Response('Not found', { status: 404 });
    file = path.join(RENDERER_DIR, 'index.html'); // app routes like /explorer
    ext = '.html';
  }
  const headers = { 'content-type': MIME[ext] || 'application/octet-stream' };
  if (ext === '.html') headers['content-security-policy'] = csp;
  return new Response(await readFile(file), { headers });
}

async function proxyApi(request, url) {
  const headers = new Headers();
  for (const [key, value] of request.headers) if (!DROP_REQUEST.has(key.toLowerCase())) headers.set(key, value);
  if (sessionToken) headers.set('cookie', `prizm_session=${sessionToken}`);
  const init = { method: request.method, headers, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD') init.body = Buffer.from(await request.arrayBuffer());
  let res;
  try {
    res = await fetch(UPSTREAM + url.pathname + url.search, init); // Node's fetch, not the page's
  } catch {
    return Response.json({ ok: false, error: 'Prizm is offline or unreachable. Local tools still work.', code: 'OFFLINE' }, { status: 503 });
  }
  for (const cookie of res.headers.getSetCookie()) {
    const m = /^prizm_session=([^;]*)/.exec(cookie);
    if (m) await storeToken(/max-age=0/i.test(cookie) ? null : m[1]);
  }
  const out = new Headers();
  for (const [key, value] of res.headers) if (!DROP_RESPONSE.has(key.toLowerCase())) out.set(key, value);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
}

function handleRequest(request) {
  const url = new URL(request.url);
  if (url.host !== 'app') return new Response('Not found', { status: 404 });
  return url.pathname.startsWith('/api/') ? proxyApi(request, url) : serveFile(url);
}

// --- Navigation and permissions: the window only ever shows prizm://app ---

function openExternal(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol === 'https:' || u.protocol === 'mailto:') void shell.openExternal(u.toString());
  } catch {}
}

app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });
  contents.on('will-navigate', (event, url) => {
    if (!url.startsWith(APP_ORIGIN + '/')) {
      event.preventDefault();
      openExternal(url); // Stripe Checkout and outside links open in the browser
    }
  });
  contents.on('will-attach-webview', (event) => event.preventDefault());
});

const ALLOWED_PERMISSIONS = new Set(['clipboard-sanitized-write', 'fullscreen']);

// --- Window state ---

const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');

async function loadWindowState() {
  try {
    const s = JSON.parse(await readFile(stateFile(), 'utf8'));
    const area = screen.getDisplayMatching(s).workArea;
    const overlaps = s.x < area.x + area.width && s.x + s.width > area.x && s.y < area.y + area.height && s.y + s.height > area.y;
    if (overlaps && s.width >= 960 && s.height >= 640) return s;
  } catch {}
  return { width: 1360, height: 860 };
}

function saveWindowState() {
  if (!win) return;
  try {
    writeFileSync(stateFile(), JSON.stringify({ ...win.getNormalBounds(), maximized: win.isMaximized() }));
  } catch {}
}

// --- Projects: the page builds and reads .prizm bytes; main only does dialogs and disk ---

function findProjectArg(argv) {
  return argv.slice(1).find((a) => a.toLowerCase().endsWith('.prizm') && existsSync(a)) || null;
}

async function readProject(file) {
  try {
    const st = statSync(file);
    if (!st.isFile() || st.size > MAX_PROJECT_BYTES) return { ok: false, error: 'This file is too large to be a Prizm project.' };
    const bytes = new Uint8Array(await readFile(file));
    currentProjectPath = file;
    app.addRecentDocument(file);
    return { ok: true, name: path.basename(file), bytes };
  } catch {
    return { ok: false, error: 'Could not read that file.' };
  }
}

async function openProjectDialog() {
  if (!win) return;
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Open project',
    filters: [{ name: 'Prizm project', extensions: ['prizm'] }],
    properties: ['openFile'],
  });
  if (!canceled && filePaths[0]) win.webContents.send('project:opened', await readProject(filePaths[0]));
}

function trusted(event) {
  return Boolean(win && event.sender === win.webContents && event.senderFrame === win.webContents.mainFrame && event.senderFrame.url.startsWith(APP_ORIGIN + '/'));
}

ipcMain.handle('project:save', async (event, bytes, options) => {
  if (!trusted(event)) return { ok: false, error: 'Not allowed.' };
  if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > MAX_PROJECT_BYTES) return { ok: false, error: 'Project data was not valid.' };
  let target = options?.saveAs === true ? null : currentProjectPath;
  if (!target) {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Save project',
      defaultPath: currentProjectPath || path.join(app.getPath('documents'), 'Untitled.prizm'),
      filters: [{ name: 'Prizm project', extensions: ['prizm'] }],
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    target = filePath.toLowerCase().endsWith('.prizm') ? filePath : filePath + '.prizm';
  }
  try {
    // Write beside the file, then swap, so a failed save never leaves a half-written project.
    await writeFile(target + '.tmp', bytes);
    await rename(target + '.tmp', target);
  } catch {
    await rm(target + '.tmp', { force: true });
    return { ok: false, error: 'Could not save there. Check the folder and try again.' };
  }
  currentProjectPath = target;
  app.addRecentDocument(target);
  return { ok: true, name: path.basename(target) };
});

ipcMain.handle('project:pending', async (event) => {
  if (!trusted(event) || !pendingProjectPath) return null;
  const file = pendingProjectPath;
  pendingProjectPath = null;
  return readProject(file);
});

// --- Menu ---

function sendCommand(command) {
  win?.webContents.send('menu:command', command);
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  return Menu.buildFromTemplate([
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'Open Project…', accelerator: 'CmdOrCtrl+O', click: () => void openProjectDialog() },
        { label: 'Save Project', accelerator: 'CmdOrCtrl+S', click: () => sendCommand('save-project') },
        { label: 'Save Project As…', accelerator: 'CmdOrCtrl+Shift+S', click: () => sendCommand('save-project-as') },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        ...(app.isPackaged ? [] : [{ role: 'toggleDevTools' }]),
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
    {
      role: 'help',
      submenu: [
        { label: 'Prizm website', click: () => openExternal(UPSTREAM) },
        { label: 'Help and FAQ', click: () => openExternal(UPSTREAM + '/faq') },
      ],
    },
  ]);
}

// --- Startup ---

async function createWindow() {
  const state = await loadWindowState();
  win = new BrowserWindow({
    ...state,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: 'Prizm',
    backgroundColor: '#15171c',
    webPreferences: {
      preload: path.join(HERE, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });
  if (state.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', saveWindowState);
  win.on('closed', () => (win = null));
  if (SMOKE_OUT) win.webContents.once('did-finish-load', () => void runSmoke());
  await win.loadURL(APP_ORIGIN + '/');
}

app.on('second-instance', async (_event, argv) => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
  const file = findProjectArg(argv);
  if (file) win.webContents.send('project:opened', await readProject(file));
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.whenReady().then(async () => {
  await Promise.all([loadToken(), loadCsp()]);
  protocol.handle('prizm', handleRequest);
  session.defaultSession.setPermissionRequestHandler((_wc, permission, done) => done(ALLOWED_PERMISSIONS.has(permission)));
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => ALLOWED_PERMISSIONS.has(permission));
  Menu.setApplicationMenu(buildMenu());
  await createWindow();
  app.on('activate', () => {
    if (!win) void createWindow();
  });
});

// --- CI launch check (PRIZM_SMOKE_OUT=<file>): the packaged app must render from disk and reach the API ---

async function runSmoke() {
  const js = (code) => win.webContents.executeJavaScript(code);
  const result = {};
  try {
    const deadline = Date.now() + 20000;
    let children = 0;
    while (!children && Date.now() < deadline) {
      children = await js('document.getElementById("root")?.childElementCount || 0');
      if (!children) await new Promise((r) => setTimeout(r, 250));
    }
    result.rendered = children > 0;
    result.url = win.webContents.getURL();
    result.bridge = await js('typeof window.prizmDesktop?.saveProject === "function"');
    result.nodeHidden = await js('typeof require === "undefined" && typeof process === "undefined"');
    result.apiStatus = await js('fetch("/api/health").then((r) => r.status).catch(() => 0)');
    result.routeStatus = await js('fetch("/explorer").then((r) => r.status).catch(() => 0)');
    result.escapeStatus = await js('fetch("/..%2f..%2fmain.mjs").then((r) => r.status).catch(() => 0)');
  } catch (err) {
    result.error = String(err);
  }
  result.ok = Boolean(result.rendered && result.bridge && result.nodeHidden && result.apiStatus === 200 && result.routeStatus === 200 && result.escapeStatus === 404);
  writeFileSync(SMOKE_OUT, JSON.stringify(result, null, 2));
  app.exit(result.ok ? 0 : 1);
}
