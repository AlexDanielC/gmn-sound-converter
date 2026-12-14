// Procesul principal Electron: fereastra, setările, motorul și legătura cu interfața.
'use strict';

const { app, BrowserWindow, ipcMain, shell, clipboard } = require('electron');
const fs = require('fs');
const path = require('path');
const { Engine, isYouTubeUrl } = require('./engine');

const CAPTURE_DIR = process.env.GMN_CAPTURE || '';
const DAY = 24 * 60 * 60 * 1000;

if (!app.requestSingleInstanceLock()) app.quit();

// ---------- Setări (ținute minte între porniri) ----------
const settingsFile = () => path.join(app.getPath('userData'), 'setari.json');
function defaultSettings() {
  const root = path.join(app.getPath('desktop'), 'GMNSound YT Converter');
  return { audioDir: path.join(root, 'Audio'), videoDir: path.join(root, 'Video'), lastUpdateCheck: 0 };
}
let settings;
function loadSettings() {
  try {
    settings = { ...defaultSettings(), ...JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) };
  } catch {
    settings = defaultSettings();
  }
}
function saveSettings() {
  fs.mkdirSync(path.dirname(settingsFile()), { recursive: true });
  fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2));
}

// ---------- Motorul ----------
function ffmpegPath() {
  // În aplicația instalată, ffmpeg.exe stă în app.asar.unpacked (nu poate rula din arhivă).
  return require('ffmpeg-static').replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep);
}

let engine;
let engineStatus = { state: 'checking' };
let engineReady;
let win;

function setEngine(status) {
  engineStatus = status;
  if (win && !win.isDestroyed()) win.webContents.send('engine', status);
}

function startEngine() {
  engine = new Engine({
    binDir: path.join(app.getPath('userData'), 'bin'),
    ffmpegPath: ffmpegPath(),
    // Electron însuși, pornit în mod Node, rezolvă provocările JavaScript ale YouTube.
    jsRuntime: process.execPath,
    jsRuntimeEnv: { ELECTRON_RUN_AS_NODE: '1' },
  });
  engineReady = (async () => {
    const fresh = !fs.existsSync(engine.ytdlp);
    if (fresh) setEngine({ state: 'installing', progress: 0 });
    let lastPct = -1;
    const version = await engine.ensure((p) => {
      const pct = Math.round(p * 100);
      if (pct !== lastPct) setEngine({ state: 'installing', progress: (lastPct = pct) / 100 });
    });
    if (fresh) {
      settings.lastUpdateCheck = Date.now();
      saveSettings();
      return setEngine({ state: 'ready', version, updated: false });
    }
    if (Date.now() - settings.lastUpdateCheck > DAY) {
      setEngine({ state: 'updating', version });
      const r = await engine.update();
      settings.lastUpdateCheck = Date.now();
      saveSettings();
      return setEngine({ state: 'ready', version: r.version, updated: r.updated });
    }
    setEngine({ state: 'ready', version });
  })().catch((e) => {
    setEngine({ state: 'error', message: 'Motorul nu a putut fi pregătit. Verifică conexiunea la internet.' });
    throw e;
  });
  engineReady.catch(() => {}); // eroarea e deja afișată în pagină
}

// ---------- Descărcarea ----------
let busy = false;
async function downloadMp3(url, send) {
  if (!isYouTubeUrl(url)) throw new Error('Linkul nu pare să fie un clip YouTube.');
  if (busy) throw new Error('O descărcare este deja în curs. Așteaptă să se termine.');
  busy = true;
  try {
    send({ stage: 'info' });
    if (engineStatus.state !== 'ready') {
      try {
        await engineReady;
      } catch {
        startEngine(); // încă o încercare (ex. internetul a revenit)
        await engineReady;
      }
    }
    const meta = await engine.info(url);
    send({ stage: 'meta', meta });
    const res = await engine.downloadMp3(meta, settings.audioDir, (p) => send({ stage: p.phase, ...p }));
    send({ stage: 'done', ...res });
    return res;
  } finally {
    busy = false;
  }
}

// ---------- Fereastra ----------
function createWindow() {
  win = new BrowserWindow({
    width: 920,
    height: 640,
    minWidth: 720,
    minHeight: 560,
    show: false,
    backgroundColor: '#0B0B0D',
    title: 'GMNSound YT Converter',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0B0B0D', symbolColor: '#A1A1A6', height: 44 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      backgroundThrottling: !CAPTURE_DIR,
      nodeIntegration: false,
      additionalArguments: CAPTURE_DIR ? ['--gmn-capture'] : [],
    },
  });
  win.removeMenu();
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => {
    if (!CAPTURE_DIR) win.show();
  });
  // Linkurile externe se deschid în browser, nu în aplicație.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  if (CAPTURE_DIR) win.webContents.once('did-finish-load', () => runCaptures().catch((e) => {
    console.error(e);
    app.exit(1);
  }));
}

// Modul de capturi (scripts/capturi.js): fereastra ascunsă, stări demonstrative, PNG-uri.
async function runCaptures() {
  const states = (process.env.GMN_CAPTURE_STATES || 'gol').split(',');
  fs.mkdirSync(CAPTURE_DIR, { recursive: true });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await win.webContents.executeJavaScript('document.fonts.ready.then(() => true)');
  for (const s of states) {
    await win.webContents.executeJavaScript(`window.gmnDemo(${JSON.stringify(s)})`);
    // așteaptă imaginile (coperta vine de pe internet), cel mult 6 s
    for (let i = 0; i < 30; i++) {
      const done = await win.webContents.executeJavaScript('[...document.images].every((i) => !i.getAttribute("src") || i.complete)');
      if (done) break;
      await wait(200);
    }
    await wait(500);
    const img = await win.webContents.capturePage();
    const file = path.join(CAPTURE_DIR, `${s}.png`);
    fs.writeFileSync(file, img.toPNG());
    console.log('captură:', file);
  }
  app.exit(0);
}

// ---------- Legătura cu interfața ----------
ipcMain.handle('state', () => ({
  appVersion: app.getVersion(),
  settings: { audioDir: settings.audioDir, videoDir: settings.videoDir },
  engine: engineStatus,
}));
ipcMain.handle('download-mp3', async (e, url) => {
  const send = (msg) => !e.sender.isDestroyed() && e.sender.send('job', msg);
  try {
    return { ok: true, ...(await downloadMp3(String(url || '').trim(), send)) };
  } catch (err) {
    const message = err.message || 'A apărut o eroare.';
    send({ stage: 'error', message });
    return { ok: false, message };
  }
});
ipcMain.handle('open-folder', (e, which) => {
  const dir = which === 'video' ? settings.videoDir : settings.audioDir;
  fs.mkdirSync(dir, { recursive: true });
  return shell.openPath(dir);
});
ipcMain.handle('show-file', (e, file) => {
  // Doar fișiere din folderele aplicației.
  const f = path.resolve(String(file));
  if ([settings.audioDir, settings.videoDir].some((d) => f.startsWith(path.resolve(d) + path.sep))) {
    shell.showItemInFolder(f);
  }
});
ipcMain.handle('read-clipboard', () => clipboard.readText());

// Autotest (GMN_SELFTEST=<link> GMN_SELFTEST_DIR=<folder>): pornește motorul, descarcă un MP3, iese.
async function selfTest() {
  settings.audioDir = process.env.GMN_SELFTEST_DIR || settings.audioDir;
  startEngine();
  const res = await downloadMp3(process.env.GMN_SELFTEST, (m) => {
    if (m.stage !== 'download') console.log('job:', JSON.stringify(m));
  });
  console.log('motor:', JSON.stringify(engineStatus));
  console.log('REZULTAT:', res.file);
}

app.whenReady().then(() => {
  loadSettings();
  if (process.env.GMN_SELFTEST) {
    return selfTest().then(() => app.exit(0), (e) => {
      console.error('EROARE:', e.message);
      app.exit(1);
    });
  }
  createWindow();
  if (!CAPTURE_DIR) startEngine();
});
app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => engine && engine.cancel());
