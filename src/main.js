/*
 * App de ordenador de Blibak (Windows, Mac y Linux).
 *
 * Es la web del sitio en una ventana propia, con lo que tiene una app de ordenador:
 * icono junto al reloj (al cerrar la ventana sigue abierta y recibe avisos y llamadas),
 * avisos del ordenador, número de no leídos en el icono, abrir al iniciar el ordenador,
 * una sola ventana aunque se abra dos veces, aviso sin conexión y actualizaciones solas.
 * Todo lo demás (módulos, menú, ajustes…) viene del sitio: no hace falta otra versión
 * cuando el admin cambia algo.
 */
'use strict';
const { app, BrowserWindow, Tray, Menu, shell, nativeImage, session, ipcMain, Notification, dialog, nativeTheme, screen, powerMonitor, net } = require('electron');
const path = require('path');
const fs = require('fs');
const cfg = require('../blibak.json');
const i18n = require('./i18n');

const ORIGIN = new URL(cfg.siteUrl).origin;
const START = ORIGIN + (String(cfg.startPath || '/').startsWith('/') ? cfg.startPath : '/');
const ICON = path.join(__dirname, 'assets', 'icon.png');
const IS_MAC = process.platform === 'darwin';
let lang = 'en', t = (k) => k;
let win = null, tray = null, quitting = false, lastUrl = START;

/* ── Una sola app abierta: si se abre otra vez, se enseña la que ya está ── */
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }
app.on('second-instance', () => showWindow());
if (process.platform === 'win32') app.setAppUserModelId(cfg.appId);   // avisos de Windows con el nombre de la app

/* ── Navegador «normal» para el sitio (Google y otros no dejan entrar desde navegadores raros) ── */
function userAgent() {
  const os = process.platform === 'win32' ? 'Windows NT 10.0; Win64; x64' : IS_MAC ? 'Macintosh; Intel Mac OS X 10_15_7' : 'X11; Linux x86_64';
  return `Mozilla/5.0 (${os}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36 BlibakDesktop/${app.getVersion()}`;
}

/* ── Preferencias pequeñas de la app (tamaño de la ventana, abrir al iniciar…) ── */
const PREFS = path.join(app.getPath('userData'), 'blibak-prefs.json');
function prefs() { try { return JSON.parse(fs.readFileSync(PREFS, 'utf8')) || {}; } catch (e) { return {}; } }
function savePrefs(p) { try { fs.writeFileSync(PREFS, JSON.stringify(Object.assign(prefs(), p))); } catch (e) {} }

function sameOrigin(u) { try { return new URL(u).origin === ORIGIN; } catch (e) { return false; } }
function openOutside(u) {
  try { const p = new URL(u).protocol; if (['https:', 'http:', 'mailto:', 'tel:'].includes(p)) shell.openExternal(u); } catch (e) {}
}

function showWindow() {
  if (!win) return createWindow();
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
}

/* ── La ventana ── */
function bounds() {
  const b = prefs().bounds || {};
  const w = Math.max(380, Math.min(b.width || 1200, 3000)), h = Math.max(520, Math.min(b.height || 820, 2000));
  // Solo se recupera la posición si sigue dentro de una pantalla (por si se quitó un monitor)
  if (Number.isFinite(b.x) && Number.isFinite(b.y)) {
    const inside = screen.getAllDisplays().some((d) => b.x >= d.workArea.x - 50 && b.y >= d.workArea.y - 50 && b.x < d.workArea.x + d.workArea.width - 100 && b.y < d.workArea.y + d.workArea.height - 100);
    if (inside) return { width: w, height: h, x: b.x, y: b.y };
  }
  return { width: w, height: h };
}

function createWindow() {
  const startHidden = process.argv.includes('--hidden') || (IS_MAC && app.getLoginItemSettings().wasOpenedAsHidden);
  win = new BrowserWindow(Object.assign(bounds(), {
    minWidth: 380, minHeight: 520, show: false, title: cfg.appName, icon: ICON, autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? (cfg.pageColorDark || '#171717') : (cfg.pageColor || '#F1F5F9'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true,
      backgroundThrottling: false   // con la ventana escondida siguen llegando mensajes y llamadas
    }
  }));
  if (prefs().maximized) win.maximize();
  win.once('ready-to-show', () => { if (!startHidden) win.show(); });

  const remember = () => { if (!win.isMaximized() && !win.isMinimized() && !win.isFullScreen()) savePrefs({ bounds: win.getBounds() }); };
  win.on('resize', remember); win.on('move', remember);
  win.on('maximize', () => savePrefs({ maximized: true })); win.on('unmaximize', () => savePrefs({ maximized: false }));

  // Cerrar la ventana no cierra la app: se queda junto al reloj (como las apps de mensajes)
  win.on('close', (e) => {
    if (quitting) return;
    e.preventDefault(); win.hide();
    if (!IS_MAC && !prefs().toldTray) {
      savePrefs({ toldTray: true });
      if (Notification.isSupported()) new Notification({ title: t('running'), body: t('runningText'), icon: ICON, silent: true }).show();
    }
  });
  win.on('focus', () => win.flashFrame(false));

  const wc = win.webContents;
  wc.setUserAgent(userAgent());
  // Enlaces que abren otra ventana: los del sitio, en esta; los de otras webs, en el navegador
  wc.setWindowOpenHandler(({ url }) => { if (sameOrigin(url)) wc.loadURL(url); else openOutside(url); return { action: 'deny' }; });
  // Ir a otra web con un enlace: al navegador. Si ya se está fuera (entrar con Google, pagar…), se deja seguir.
  wc.on('will-navigate', (e, url) => {
    const cur = wc.getURL();
    if (sameOrigin(url)) return;                                      // el sitio (también desde la pantalla sin conexión)
    if (cur && !sameOrigin(cur) && !cur.startsWith('file:')) return;  // ya fuera: entrar con Google, pagar…
    e.preventDefault(); openOutside(url);
  });
  wc.on('did-navigate', (e, url) => { if (sameOrigin(url)) lastUrl = url; });
  wc.on('did-navigate-in-page', (e, url) => { if (sameOrigin(url)) lastUrl = url; });
  // Sin internet: la pantalla de la app con «Reintentar» (no el error del navegador)
  wc.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (!isMain || code === -3) return;   // -3: cancelada (no es un error)
    const q = new URLSearchParams({ to: sameOrigin(url) ? url : lastUrl, title: t('offline'), text: t('offlineText'), retry: t('retry'), name: cfg.appName, color: cfg.brandColor || '#2563EB', dir: i18n.rtl(lang) ? 'rtl' : 'ltr' });
    wc.loadFile(path.join(__dirname, 'offline.html'), { search: q.toString() });
  });
  wc.on('render-process-gone', () => { try { wc.loadURL(lastUrl); } catch (e) {} });
  // Atajos de teclado (en Windows y Linux no hay barra de menú)
  wc.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    const mod = IS_MAC ? i.meta : i.control;
    const k = String(i.key || '').toLowerCase();
    if (k === 'f5' || (mod && k === 'r')) { wc.reload(); e.preventDefault(); }
    else if (mod && (k === '+' || k === '=')) { wc.setZoomLevel(Math.min(wc.getZoomLevel() + 0.5, 4)); e.preventDefault(); }
    else if (mod && k === '-') { wc.setZoomLevel(Math.max(wc.getZoomLevel() - 0.5, -3)); e.preventDefault(); }
    else if (mod && k === '0') { wc.setZoomLevel(0); e.preventDefault(); }
    else if (i.alt && k === 'arrowleft' && wc.navigationHistory.canGoBack()) { wc.navigationHistory.goBack(); e.preventDefault(); }
    else if (i.alt && k === 'arrowright' && wc.navigationHistory.canGoForward()) { wc.navigationHistory.goForward(); e.preventDefault(); }
    else if (k === 'f11' && !IS_MAC) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  win.loadURL(START);
}

/* ── Permisos: cámara, micrófono, avisos y ubicación, solo para el propio sitio ── */
function permissions() {
  const ok = new Set(['media', 'notifications', 'geolocation', 'fullscreen', 'clipboard-sanitized-write', 'clipboard-read', 'pointerLock', 'speaker-selection']);
  const s = session.defaultSession;
  s.setPermissionRequestHandler((wc, perm, cb, d) => cb(ok.has(perm) && sameOrigin(d.requestingUrl || wc.getURL())));
  s.setPermissionCheckHandler((wc, perm, origin) => ok.has(perm) && sameOrigin(origin || (wc ? wc.getURL() : '')));
  // Corrector ortográfico en el idioma de la app (en Mac lo pone el propio sistema)
  if (!IS_MAC) {
    const sp = s.availableSpellCheckerLanguages.filter((l) => l.toLowerCase().startsWith(lang));
    if (sp.length) s.setSpellCheckerLanguages([sp[0]]);
  }
}

/* ── Icono junto al reloj ── */
function trayMenu() {
  return Menu.buildFromTemplate([
    { label: t('open'), click: showWindow },
    { type: 'separator' },
    { label: t('autostart'), type: 'checkbox', checked: autostartOn(), click: (m) => { setAutostart(m.checked); } },
    { type: 'separator' },
    { label: t('quit'), click: () => { quitting = true; app.quit(); } }
  ]);
}
function createTray() {
  let img = nativeImage.createFromPath(path.join(__dirname, 'assets', IS_MAC ? 'trayTemplate.png' : 'tray.png'));
  if (IS_MAC) img.setTemplateImage(true);
  tray = new Tray(img);
  tray.setToolTip(cfg.appName);
  tray.setContextMenu(trayMenu());
  if (!IS_MAC) tray.on('click', showWindow);
}

/* Abrir al iniciar el ordenador: Windows y Mac con lo del sistema; Linux con ~/.config/autostart */
const LINUX_AUTOSTART = path.join(app.getPath('home'), '.config', 'autostart', String(cfg.appId).replace(/[^\w.-]/g, '') + '.desktop');
function autostartOn() {
  if (process.platform === 'linux') return fs.existsSync(LINUX_AUTOSTART);
  return app.getLoginItemSettings({ args: ['--hidden'] }).openAtLogin;
}
function setAutostart(on) {
  if (process.platform === 'linux') {
    try {
      if (on) {
        const exe = process.env.APPIMAGE || process.execPath;   // AppImage: su archivo; .deb: el programa instalado
        fs.mkdirSync(path.dirname(LINUX_AUTOSTART), { recursive: true });
        fs.writeFileSync(LINUX_AUTOSTART, `[Desktop Entry]\nType=Application\nName=${cfg.appName}\nExec="${exe}" --hidden\nX-GNOME-Autostart-enabled=true\n`);
      } else if (fs.existsSync(LINUX_AUTOSTART)) fs.unlinkSync(LINUX_AUTOSTART);
    } catch (e) {}
  } else {
    app.setLoginItemSettings({ openAtLogin: !!on, openAsHidden: true, args: ['--hidden'] });
  }
  savePrefs({ autostart: !!on });
  if (tray) tray.setContextMenu(trayMenu());
}

/* ── Menú de Mac (en Windows y Linux no hay barra de menú) ── */
function macMenu() {
  if (!IS_MAC) { Menu.setApplicationMenu(null); return; }
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' }, { role: 'editMenu' },
    { label: cfg.appName, submenu: [
      { label: t('reload'), accelerator: 'CmdOrCtrl+R', click: () => win && win.webContents.reload() },
      { label: t('back'), accelerator: 'Cmd+[', click: () => win && win.webContents.navigationHistory.canGoBack() && win.webContents.navigationHistory.goBack() },
      { label: t('forward'), accelerator: 'Cmd+]', click: () => win && win.webContents.navigationHistory.canGoForward() && win.webContents.navigationHistory.goForward() },
      { type: 'separator' }, { role: 'resetZoom', label: t('zoomReset') }, { role: 'zoomIn', label: t('zoomIn') }, { role: 'zoomOut', label: t('zoomOut') },
      { type: 'separator' }, { role: 'togglefullscreen', label: t('fullscreen') }
    ] },
    { role: 'windowMenu' }
  ]));
}

/* ── Lo que manda la página (preload.js): número de no leídos y avisos nuevos ── */
function fromSite(e) { try { return sameOrigin(e.senderFrame.url); } catch (x) { return false; } }

ipcMain.on('bk:badge', (e, n, png) => {
  if (!fromSite(e)) return;
  n = Math.max(0, Math.min(parseInt(n, 10) || 0, 9999));
  if (IS_MAC || process.platform === 'linux') app.setBadgeCount(n);
  if (process.platform === 'win32' && win) {
    let img = null;
    if (n > 0 && typeof png === 'string' && png.startsWith('data:image/png;base64,')) img = nativeImage.createFromDataURL(png);
    win.setOverlayIcon(img, n > 0 ? String(n) : '');
  }
  if (tray) tray.setToolTip(n > 0 ? `${cfg.appName} (${n})` : cfg.appName);
});

ipcMain.on('bk:ring', (e) => {
  if (!fromSite(e) || !win) return;
  showWindow(); win.flashFrame(true);
});

async function avatar(url) {
  if (typeof url !== 'string' || !/^https?:\/\//.test(url)) return null;
  try {
    const r = await net.fetch(url, { session: session.defaultSession });
    if (!r.ok) return null;
    const img = nativeImage.createFromBuffer(Buffer.from(await r.arrayBuffer()));
    return img.isEmpty() ? null : img.resize({ width: 96, height: 96 });
  } catch (e) { return null; }
}

ipcMain.on('bk:notify', async (e, n) => {
  if (!fromSite(e) || !n || typeof n !== 'object' || !win) return;
  const isCall = n.type === 'call';
  // Llamada: la ventana sale delante para contestar (la propia página enseña la llamada y suena)
  if (isCall) { showWindow(); win.flashFrame(true); }
  if (win.isFocused() && win.isVisible() && !isCall) return;   // con la ventana delante, el aviso ya sale en la página
  if (!win.isFocused()) win.flashFrame(true);
  if (!Notification.isSupported()) return;
  const link = typeof n.link === 'string' && n.link.startsWith('/') && !n.link.startsWith('//') ? n.link : '';
  const note = new Notification({
    title: String(n.title || cfg.appName).slice(0, 120), body: String(n.body || '').slice(0, 200),
    icon: (await avatar(n.avatar)) || ICON, silent: isCall, urgency: isCall ? 'critical' : 'normal'
  });
  note.on('click', () => { showWindow(); if (link) win.webContents.loadURL(ORIGIN + link); });
  note.show();
});

/* ── Actualizaciones solas (si el proyecto tiene repositorio de GitHub) ── */
function updates() {
  if (!app.isPackaged || !cfg.updateRepo) return;
  let autoUpdater;
  try { ({ autoUpdater } = require('electron-updater')); } catch (e) { return; }
  autoUpdater.autoDownload = true;
  autoUpdater.on('error', () => {});
  autoUpdater.on('update-downloaded', async () => {
    const r = await dialog.showMessageBox(win && win.isVisible() ? win : undefined, {
      type: 'info', title: cfg.appName, message: t('updTitle'), detail: t('updText'), buttons: [t('updNow'), t('updLater')], defaultId: 0, cancelId: 1, icon: ICON
    });
    if (r.response === 0) { quitting = true; autoUpdater.quitAndInstall(); }
  });
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  check(); setInterval(check, 6 * 3600 * 1000);
}

app.whenReady().then(() => {
  lang = i18n.pick(app.getLocale(), cfg.lang);
  t = i18n.make(lang, cfg.appName);
  app.userAgentFallback = userAgent();
  // La primera vez: abrir al iniciar el ordenador (escondida junto al reloj). Se quita en el menú del icono.
  if (prefs().autostart === undefined && app.isPackaged) setAutostart(true);
  permissions();
  macMenu();
  createWindow();
  createTray();
  updates();
  // Al despertar el ordenador, si estaba la pantalla de sin conexión, se vuelve a intentar
  powerMonitor.on('resume', () => { if (win && win.webContents.getURL().startsWith('file:')) win.webContents.loadURL(lastUrl); });
});

app.on('activate', showWindow);                  // Mac: clic en el icono del Dock
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => {});            // nunca se cierra sola: sigue junto al reloj
