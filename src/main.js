// Procesul principal Electron: fereastra, setările, motorul și legătura cu interfața.
'use strict';

const IS_MAC = process.platform === 'darwin';
const { app, BrowserWindow, ipcMain, shell, clipboard, dialog, Menu, nativeImage, net } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Engine, isYouTubeUrl, planDownload, playlistId, isPlaylistOnly, channelUrl, safeFileName } = require('./engine');
const { migrateProfile, migrateFolders, OLD_NAME, NEW_NAME } = require('./migrare');
const { Instagram } = require('./instagram');
const { Instagram: InstagramEngine, isInstagramUrl, baseName, fileNames } = require('./engine-instagram');
const { TikTok, isTikTokUrl } = require('./engine-tiktok');
const { Queue, youtubeKey } = require('./coada');
const { cancelAll } = require('./engine');

const CAPTURE_DIR = process.env.GMN_CAPTURE || '';
const SELFTEST = process.env.GMN_SELFTEST || '';

// Testele și capturile folosesc un profil separat: nu ating niciodată setările reale ale utilizatorului.
if (CAPTURE_DIR || SELFTEST) {
  app.setPath('userData', path.join(os.tmpdir(), CAPTURE_DIR ? 'gmn-converter-capturi' : 'gmn-converter-test'));
} else if (!app.requestSingleInstanceLock()) {
  app.quit(); // o singură fereastră deschisă
}

// ---------- Culorile ferestrei pe teme ----------
const THEMES = {
  dark: { bg: '#0B0B0D', symbols: '#A1A1A6' },
  light: { bg: '#F2F2F3', symbols: '#3A3A3F' },
};

// ---------- Setări (ținute minte între porniri) ----------
// Tipurile de fișiere și folderele lor implicite.
const KINDS = { audio: 'Audio', video: 'Video', photo: 'Poze' };
// Formatele YouTube: ce produce motorul și în ce folder ajunge.
const FORMATS = {
  mp3: { kind: 'mp3', folder: 'audio' },
  original: { kind: 'm4a', folder: 'audio' },
  mp4: { kind: 'mp4', folder: 'video' },
};
// Calitatea video (înălțimea maximă); „max” = cea mai bună calitate compatibilă.
const QUALITIES = { max: 0, 1080: 1080, 720: 720, 480: 480, 360: 360 };

const settingsFile = () => path.join(app.getPath('userData'), 'setari.json');
function defaultSettings(name = NEW_NAME) {
  const root = path.join(app.getPath('desktop'), name);
  return {
    folders: Object.fromEntries(Object.entries(KINDS).map(([k, name]) => [k, path.join(root, name)])),
    folderChosen: false, // a ales utilizatorul măcar o dată folderul? (altfel îi arătăm indicația)
    theme: 'light', // tema deschisă e implicită (decizia lui Alex)
    platform: 'youtube',
    formats: { youtube: 'mp3', tiktok: 'post', instagram: 'post' },
    quality: 'max',
    playlistMode: 'clip', // link de clip dintr-un playlist: „Doar clipul” sau „Tot playlistul” (ținut minte)
  };
}
let settings;
function loadSettings() {
  const d = defaultSettings();
  let s = {};
  try {
    s = JSON.parse(fs.readFileSync(settingsFile(), 'utf8'));
  } catch {}
  // v0.1.x păstra doar audioDir/videoDir
  if (s.audioDir || s.videoDir) {
    s.folders = { ...d.folders, audio: s.audioDir || d.folders.audio, video: s.videoDir || d.folders.video };
    delete s.audioDir;
    delete s.videoDir;
    delete s.lastUpdateCheck;
  }
  // Până la v0.2.0 aplicația se numea „GMNSound YT Converter”: folderele nesalvate în setări erau cele implicite
  // de atunci, iar migrateFolders le mută (cu tot cu fișiere) la numele nou. Pentru un utilizator nou nu mută nimic.
  const migrate = !CAPTURE_DIR && !SELFTEST;
  const base = migrate ? defaultSettings(OLD_NAME).folders : d.folders;
  settings = { ...d, ...s, folders: { ...base, ...s.folders }, formats: { ...d.formats, ...s.formats } };
  if (migrate) {
    const before = JSON.stringify(settings.folders);
    settings.folders = migrateFolders(settings.folders, app.getPath('desktop'));
    if (JSON.stringify(settings.folders) !== before) saveSettings();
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
    // Abia descărcat = deja ultima versiune; altfel se caută o actualizare la fiecare pornire.
    if (fresh) return setEngine({ state: 'ready', version, updated: false });
    setEngine({ state: 'updating', version });
    const r = await engine.update();
    setEngine({ state: 'ready', version: r.version, updated: r.updated });
  })().catch((e) => {
    setEngine({ state: 'error' });
    throw e;
  });
  engineReady.catch(() => {}); // eroarea e deja afișată în pagină
  startInstagramEngine();
}

// gallery-dl (Instagram și TikTok): se pregătește în fundal, fără mesaje; descărcările de acolo îl așteaptă.
let igEngine;
let ttEngine;
let igReady;
function startInstagramEngine(force = false) {
  const o = { binDir: path.join(app.getPath('userData'), 'bin'), ffmpegPath: ffmpegPath(), engine };
  if (!igEngine) igEngine = new InstagramEngine(o);
  if (!ttEngine) ttEngine = new TikTok(o);
  igEngine.engine = ttEngine.engine = engine;
  igReady = igEngine.ensure({ force });
  igReady.catch(() => {});
}
const engineFor = (platform) => (platform === 'tiktok' ? ttEngine : igEngine);

async function waitEngine() {
  if (engineStatus.state === 'ready') return;
  try {
    await engineReady;
  } catch {
    startEngine(); // încă o încercare (ex. internetul a revenit)
    await engineReady;
  }
}

// ---------- Descărcarea (rulată de coadă, una câte una) ----------
// extra: { outDir, album, track } pentru piesele dintr-un playlist (subfolderul playlistului, albumul, numărul piesei)
async function downloadYouTube(url, format, send, extra = {}) {
  const fmt = FORMATS[format];
  if (!fmt) throw new Error('Formatul ales nu este disponibil încă.');
  if (!isYouTubeUrl(url)) throw new Error('Linkul nu pare să fie un clip YouTube.');
  {
    send({ stage: 'info' });
    await waitEngine();
    const meta = await engine.info(url);
    const opts = { maxHeight: QUALITIES[settings.quality] || 0, album: extra.album, track: extra.track };
    const plan = planDownload(meta.formats, fmt.kind, opts);
    const { formats, ...shown } = meta; // lista formatelor rămâne aici
    send({ stage: 'meta', meta: shown, format, choice: { height: plan.height, fps: plan.fps, size: plan.size, abr: plan.abr, convert: !!plan.convert } });
    const res = await engine.download(meta, fmt.kind, extra.outDir || settings.folders[fmt.folder], opts, (p) => send({ stage: p.phase, ...p }));
    if (!settings.folderChosen) {
      settings.folderChosen = true; // a văzut unde ajung fișierele; indicația nu mai e necesară
      saveSettings();
    }
    send({ stage: 'done', folder: fmt.folder, ...res });
    return res;
  }
}

// Instagram: postarea întreagă (poze → Poze, clipuri → Video) sau doar sunetul (MP3 → Audio).
// Sesiunea contului + componenta gallery-dl pregătită. Rezultat: fișierul cookies.txt.
async function igPrepare() {
  const cookies = await ig().exportCookies();
  if (!cookies) throw new Error('Conectează-te mai întâi la Instagram, cu butonul „Conectează-te” de mai sus.');
  try {
    await igReady;
  } catch {
    startInstagramEngine();
    await igReady.catch(() => {
      throw new Error('Componenta pentru Instagram nu s-a putut instala. Verifică internetul și încearcă din nou.');
    });
  }
  return cookies;
}

// TikTok nu cere cont: doar componenta gallery-dl trebuie să fie gata. Instagram: și sesiunea contului.
async function prepare(platform) {
  if (platform !== 'tiktok') return igPrepare();
  try {
    await igReady;
  } catch {
    startInstagramEngine();
    await igReady.catch(() => {
      throw new Error('Componenta pentru TikTok nu s-a putut instala. Verifică internetul și încearcă din nou.');
    });
  }
  return null;
}

// Erorile cunoscute (cont, limită, postare ștearsă, internet) se spun direct; altfel probabil Instagram
// și-a schimbat site-ul: componenta se actualizează și se mai încearcă o dată.
async function igRetry(fn) {
  try {
    return await fn();
  } catch (e) {
    if (/conectarea|limitează|nu există|internet|story-uri|nimic de|privat/.test(e.message)) throw e;
    startInstagramEngine(true);
    await igReady.catch(() => {});
    return fn();
  }
}

async function saveInstagram(items, format, cookies, send) {
  const first = items[0];
  const eng = engineFor(first.platform);
  send({
    stage: 'meta',
    format,
    meta: {
      fileBase: baseName(first),
      channel: '@' + first.username,
      thumbnail: await eng.thumbnail(items),
      summary: InstagramEngine.summary(items),
    },
  });
  const res = await eng.download(items, format, settings.folders, { cookies, onProgress: (p) => send({ stage: p.phase, ...p }) });
  if (!settings.folderChosen) {
    settings.folderChosen = true;
    saveSettings();
  }
  const f0 = res.files[0];
  const out = { folder: f0.kind, file: f0.file, existed: res.files.every((f) => f.existed), count: res.files.length };
  send({ stage: 'done', ...out });
  return out;
}

// ---------- Fereastra ----------
function applyTheme() {
  const t = THEMES[settings.theme] || THEMES.dark;
  if (!win || win.isDestroyed()) return;
  win.setBackgroundColor(t.bg);
  if (!IS_MAC) win.setTitleBarOverlay({ color: t.bg, symbolColor: t.symbols, height: 44 });
}

function createWindow() {
  const t = THEMES[settings.theme] || THEMES.dark;
  win = new BrowserWindow({
    width: 980,
    height: 820,
    minWidth: 780,
    minHeight: 620,
    show: false,
    backgroundColor: t.bg,
    title: NEW_NAME,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    titleBarStyle: 'hidden',
    // Mac: butoanele ferestrei (cele trei buline) rămân în stânga sus, aliniate cu bara aplicației
    ...(IS_MAC ? { trafficLightPosition: { x: 18, y: 15 } } : { titleBarOverlay: { color: t.bg, symbolColor: t.symbols, height: 44 } }),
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
  // Clic dreapta pe o poză sau un clip (previzualizarea Instagram): „Salvează ca…”, „Copiază poza”.
  win.webContents.on('context-menu', (e, p) => {
    if (!/^https:/.test(p.srcURL || '') || !['image', 'video'].includes(p.mediaType)) return;
    const photo = p.mediaType === 'image';
    Menu.buildFromTemplate([
      { label: photo ? 'Salvează poza ca…' : 'Salvează clipul ca…', click: () => win.webContents.downloadURL(p.srcURL) },
      ...(photo ? [{ label: 'Copiază poza', click: () => win.webContents.copyImageAt(p.x, p.y) }] : []),
    ]).popup({ window: win });
  });
  setupTikTokHeaders(win.webContents.session);
  win.webContents.session.on('will-download', (e, item) => {
    const known = mediaNames.get(item.getURL());
    const kind = known ? known.kind : 'photo';
    try {
      fs.mkdirSync(settings.folders[kind], { recursive: true });
    } catch {}
    item.setSaveDialogOptions({
      title: kind === 'photo' ? 'Salvează poza' : 'Salvează clipul',
      defaultPath: path.join(settings.folders[kind] || app.getPath('downloads'), known ? known.name : item.getFilename()),
      buttonLabel: 'Salvează',
    });
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => {
    if (!CAPTURE_DIR) win.show();
  });
  // Linkurile externe se deschid în browser, nu în aplicație.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  // Un link tras în fereastră nu deschide pagina în aplicație (îl preia câmpul de link).
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  // Iconița din taskbar nu mai clipește când revii în aplicație.
  win.on('focus', () => win.flashFrame(false));
  if (CAPTURE_DIR) win.webContents.once('did-finish-load', () => runCaptures().catch((e) => {
    console.error(e);
    app.exit(1);
  }));
}

// Modul de capturi (scripts/capturi.js): fereastra ascunsă, stări demonstrative, PNG-uri.
// Fiecare stare are forma „nume” sau „nume@tema” (ex. gol@light).
async function runCaptures() {
  const states = (process.env.GMN_CAPTURE_STATES || 'gol').split(',');
  fs.mkdirSync(CAPTURE_DIR, { recursive: true });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await win.webContents.executeJavaScript('document.fonts.ready.then(() => true)');
  for (const s of states) {
    const [name, theme = 'light'] = s.split('@');
    settings.theme = theme;
    applyTheme();
    await win.webContents.executeJavaScript(`window.gmnDemo(${JSON.stringify(name)}, ${JSON.stringify(theme)})`);
    // așteaptă imaginile (coperta vine de pe internet), cel mult 6 s
    for (let i = 0; i < 30; i++) {
      const done = await win.webContents.executeJavaScript('[...document.images].every((i) => !i.getAttribute("src") || i.complete)');
      if (done) break;
      await wait(200);
    }
    await wait(500);
    const img = await win.webContents.capturePage();
    const file = path.join(CAPTURE_DIR, `${name}${theme === 'light' ? '' : '-' + theme}.png`);
    fs.writeFileSync(file, img.toPNG());
    console.log('captură:', file);
  }
  app.exit(0);
}

// ---------- Legătura cu interfața ----------
const publicSettings = () => ({
  folders: settings.folders,
  folderChosen: settings.folderChosen,
  theme: settings.theme,
  platform: settings.platform,
  formats: settings.formats,
  quality: settings.quality,
  playlistMode: settings.playlistMode,
});

// ---------- Versiune nouă pe GitHub? Un mesaj discret în subsol (fără pop-up), doar în aplicația instalată ----------
const RELEASES = 'https://github.com/AlexDanielC/gmn-sound-converter/releases/latest';
const RELEASES_API = 'https://api.github.com/repos/AlexDanielC/gmn-sound-converter/releases/latest';
let newVersion = null; // { version, url }
async function checkNewVersion() {
  if (!app.isPackaged || CAPTURE_DIR || newVersion) return;
  try {
    // ultima versiune publicată (fără cele de test): { tag_name: 'v1.0.1', html_url }
    const r = await net.fetch(RELEASES_API, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'GMN-Sound-Converter' } });
    if (!r.ok) return;
    const j = await r.json();
    const m = String(j.tag_name || '').match(/^v?(\d+)\.(\d+)\.(\d+)$/);
    if (!m) return;
    const next = m.slice(1).map(Number);
    const cur = app.getVersion().split('.').map(Number);
    if ((next[0] - cur[0] || next[1] - cur[1] || next[2] - cur[2]) > 0) {
      newVersion = { version: next.join('.'), url: j.html_url || RELEASES };
      if (win && !win.isDestroyed()) win.webContents.send('new-version', newVersion);
    }
  } catch {} // fără internet: încercăm la următoarea verificare
}
ipcMain.handle('open-release', () => shell.openExternal(newVersion ? newVersion.url : RELEASES));

ipcMain.handle('state', () => ({
  newVersion,
  appVersion: app.getVersion(),
  settings: publicSettings(),
  engine: engineStatus,
}));
// ---------- Coada de descărcări ----------
// O descărcare YouTube (link) sau elemente Instagram/TikTok deja citite (ids). Rulează pe rând.
let queue;
function setupQueue() {
  queue = new Queue({
    historyFile: path.join(app.getPath('userData'), 'istoric.json'),
    cancel: cancelAll,
    run: runJob,
  });
  queue.on('update', (j) => {
    if (win && !win.isDestroyed()) win.webContents.send('queue', j);
    taskbar();
  });
  queue.on('idle', () => {
    taskbar();
    // toate gata, iar fereastra nu e în față: iconița de pe taskbar clipește scurt
    if (win && !win.isDestroyed() && !win.isFocused() && queue.jobs.some((j) => j.state === 'done')) win.flashFrame(true);
  });
}

// Progresul descărcării în curs, pe iconița din taskbar.
function taskbar() {
  if (!win || win.isDestroyed()) return;
  const r = queue.running;
  if (!r) return win.setProgressBar(-1);
  const p = r.progress || {};
  if (r.type === 'playlist') {
    // tot playlistul: piesele gata + cât din piesa curentă
    const n = r.entries.length;
    return win.setProgressBar(Math.min(1, ((r.current || 0) + (p.stage === 'download' ? p.percent || 0 : 0)) / n) || 2);
  }
  if (p.stage === 'download' && p.percent > 0) win.setProgressBar(Math.min(1, p.percent));
  else win.setProgressBar(2); // fără procent (citire, conversie): bara „în lucru”
}

async function runJob(job, update) {
  if (job.type === 'playlist') return runPlaylist(job, update);
  // mesajele motoarelor → cardul din listă
  const send = (m) => {
    if (m.stage === 'meta') {
      update({
        title: m.meta.fileBase, channel: m.meta.channel, duration: m.meta.duration, summary: m.meta.summary,
        thumb: m.meta.thumbnail || job.thumb, choice: m.choice, progress: { stage: 'meta' },
      });
    } else if (m.stage !== 'done') update({ progress: m });
  };
  let res;
  if (job.platform === 'youtube') {
    const fmt = FORMATS[job.format];
    res = await downloadYouTube(job.url, job.format, send);
    res = { ...res, folder: fmt.folder };
  } else {
    const items = (job.ids || []).map((id) => profileItems.get(String(id))).filter(Boolean);
    if (!items.length) throw new Error('Elementele nu mai sunt disponibile. Deschide din nou postarea.');
    const cookies = await prepare(job.platform);
    await waitEngine();
    res = await saveInstagram(items, job.format, cookies, send);
  }
  shrinkThumb(job); // miniatura mică pentru istoric, în fundal
  return res;
}

// Un playlist (sau clipurile alese dintr-un canal) = un singur card în listă; piesele se descarcă pe rând în subfolderul lui
// și fiecare ajunge separat în istoric (cu „Ai mai descărcat asta…” ca la orice clip).
async function runPlaylist(job, update) {
  const fmt = FORMATS[job.format];
  const dir = path.join(settings.folders[fmt.folder], safeFileName(job.title));
  let done = 0;
  let existed = 0;
  let firstError = '';
  for (const [i, e] of job.entries.entries()) {
    if (job.canceling) throw new Error('Anulat');
    e.state = 'running';
    update({ current: i, progress: { stage: 'info' } });
    const send = (m) => {
      if (m.stage === 'meta') {
        e.title = m.meta.fileBase;
        update({ current: i, progress: { stage: 'meta' } });
      } else if (m.stage !== 'done') update({ current: i, progress: m });
    };
    try {
      // albumul și numărul piesei au sens doar la playlist, nu și la clipurile alese dintr-un canal
      const tags = job.kind === 'channel' ? {} : { album: job.title, track: e.index };
      const res = await downloadYouTube(e.url, job.format, send, { outDir: dir, ...tags });
      e.state = 'done';
      e.file = res.file;
      done++;
      if (res.existed) existed++;
      queue.remember({
        id: `${job.id}-${e.index}`, group: job.id, state: 'done', keys: [youtubeKey(e.url)], platform: 'youtube', format: job.format,
        url: e.url, title: e.title, channel: e.channel, duration: e.duration, thumb: e.thumb, file: res.file, folder: fmt.folder,
        count: 1, existed: res.existed, doneAt: Date.now(),
      });
    } catch (err) {
      if (job.canceling) throw err;
      e.state = 'error';
      e.error = err.message;
      firstError ||= err.message;
    }
    update({ current: i + 1, progress: { stage: 'info' } });
  }
  if (!done) throw new Error(firstError || 'Nicio piesă nu s-a putut descărca.');
  return { file: dir, folder: fmt.folder, count: done, existed: existed === done, failed: job.entries.length - done };
}

// Miniatura din istoric: 160 px, păstrată în istoric ca imagine mică (adresele Instagram/TikTok expiră).
async function shrinkThumb(job) {
  const src = job.thumb;
  if (!src || /^data:image\/jpeg;base64,.{0,20000}$/.test(src)) return;
  try {
    let img;
    if (src.startsWith('data:')) img = nativeImage.createFromDataURL(src);
    else {
      const r = await net.fetch(src);
      img = nativeImage.createFromBuffer(Buffer.from(await r.arrayBuffer()));
    }
    if (img.isEmpty()) return;
    const small = 'data:image/jpeg;base64,' + img.resize({ width: 160 }).toJPEG(75).toString('base64');
    queue.patchHistory(job.id, { thumb: small });
  } catch {}
}

ipcMain.handle('queue-state', () => queue.snapshot());
// YouTube: un link (sau mai multe, lipite deodată) intră în coadă
ipcMain.handle('queue-add', (e, url, format) => result(async () => {
  const link = String(url || '').trim();
  if (!isYouTubeUrl(link)) throw new Error('Linkul nu pare să fie un clip YouTube.');
  if (isPlaylistOnly(link)) throw new Error('Linkul e un playlist: deschide-l singur în câmp ca să alegi clipurile.');
  if (!FORMATS[format]) throw new Error('Formatul ales nu este disponibil.');
  return { job: queue.add({ platform: 'youtube', format, url: link, title: link, keys: [youtubeKey(link)] }) };
}));
// Instagram / TikTok: elementele alese din previzualizare sau din profil
ipcMain.handle('queue-items', (e, ids, format) => result(async () => {
  const list = (Array.isArray(ids) ? ids : []).map(String);
  const items = list.map((id) => profileItems.get(id)).filter(Boolean);
  if (!items.length) throw new Error('Elementele nu mai sunt disponibile. Deschide din nou postarea.');
  if (!['post', 'audio'].includes(format)) throw new Error('Formatul ales nu este disponibil.');
  const first = items[0];
  return {
    job: queue.add({
      platform: first.platform || 'instagram', format, ids: list, keys: itemKeys(items),
      title: first.saveName || baseName(first), channel: '@' + first.username, thumb: first.thumb,
      summary: InstagramEngine.summary(items.filter((i) => i.kind !== 'audio')),
    }),
  };
}));
// Playlist YouTube: lista clipurilor (citită o dată, ținută minte 10 minute)
const playlists = new Map(); // id → { at, pl }
async function readPlaylist(listId) {
  const c = playlists.get(listId);
  if (c && Date.now() - c.at < 10 * 60 * 1000) return c.pl;
  await waitEngine();
  let pl;
  try {
    pl = await engine.playlist(listId);
  } catch (e) {
    throw new Error(/does not exist|unviewable|not exist/i.test(e.message) ? 'Playlistul nu există, e privat sau nu poate fi citit.' : e.message);
  }
  if (!pl.entries.length) throw new Error('Playlistul e gol.');
  playlists.set(listId, { at: Date.now(), pl });
  return pl;
}
ipcMain.handle('yt-playlist', (e, url) => result(async () => {
  const id = playlistId(url);
  if (!id) throw new Error('Linkul nu conține un playlist care se poate citi.');
  const pl = await readPlaylist(id);
  // descărcate deja? → bifa ✓ și clipul rămâne nebifat (decizia lui Alex)
  return { playlist: { ...pl, entries: pl.entries.map((x) => ({ ...x, prev: queue.findPrevious([youtubeKey(x.url)], null) })) } };
}));
ipcMain.handle('queue-playlist', (e, listId, ids, format) => result(async () => {
  const pl = await readPlaylist(String(listId));
  if (!FORMATS[format]) throw new Error('Formatul ales nu este disponibil.');
  const want = new Set((Array.isArray(ids) ? ids : []).map(String));
  const entries = pl.entries.filter((x) => x.available && want.has(x.id)).map((x) => ({ ...x, state: 'waiting' }));
  if (!entries.length) throw new Error('Alege cel puțin un clip.');
  return {
    job: queue.add({
      type: 'playlist', platform: 'youtube', format, title: pl.title, channel: pl.channel, thumb: entries[0].thumb,
      url: `https://www.youtube.com/playlist?list=${pl.id}`, entries, current: 0, noHistory: true,
      keys: entries.map((x) => youtubeKey(x.url)),
    }),
  };
}));
// Canal YouTube: filele Clipuri / Shorts / Playlisturi, câte 30 pe pagină (fiecare pagină ținută minte 10 minute)
const CHANNEL_TABS = ['videos', 'shorts', 'playlists'];
const channelPages = new Map(); // adresa|fila|pagina → { at, r }
const channelInfo = new Map(); // adresa canalului → { name, handle, avatar, url }
const channelEntries = new Map(); // id clip → clipul, ca să poată intra în coadă
async function readChannel(base, tab, page) {
  const key = `${base}|${tab}|${page}`;
  const c = channelPages.get(key);
  if (c && Date.now() - c.at < 10 * 60 * 1000) return c.r;
  await waitEngine();
  let r;
  try {
    r = await engine.channel(base, tab, page);
    // canal fără fila asta: numele și poza le luăm din altă filă
    for (const other of CHANNEL_TABS) {
      if (r.channel || channelInfo.has(base)) break;
      if (other !== tab) r.channel = (await engine.channel(base, other, 0, 1)).channel;
    }
  } catch (e) {
    throw new Error(/Nu există pe YouTube/.test(e.message) ? 'Canalul nu există pe YouTube (numele e greșit sau canalul a fost șters).' : e.message);
  }
  if (r.channel) channelInfo.set(base, r.channel);
  if (!channelInfo.has(base)) throw new Error('Canalul nu are nimic public de descărcat.');
  if (tab !== 'playlists') for (const x of r.entries) channelEntries.set(x.id, x);
  channelPages.set(key, { at: Date.now(), r });
  return r;
}
// text: linkul canalului sau „@nume” (pe fila YouTube)
const channelBase = (text) => {
  const t = String(text || '').trim();
  if (/^@[\w.\-]{3,30}$/.test(t)) return `https://www.youtube.com/${t}`;
  return channelUrl(t);
};
ipcMain.handle('yt-channel', (e, text, tab, page) => result(async () => {
  const base = channelBase(text);
  if (!base) throw new Error('Linkul nu pare să fie un canal YouTube.');
  if (!CHANNEL_TABS.includes(tab)) throw new Error('Fila nu există.');
  const r = await readChannel(base, tab, Math.max(0, Number(page) || 0));
  const entries = tab === 'playlists' ? r.entries : r.entries.map((x) => ({ ...x, prev: queue.findPrevious([youtubeKey(x.url)], null) }));
  return { channel: channelInfo.get(base), entries, more: r.more };
}));
ipcMain.handle('queue-channel', (e, text, ids, format) => result(async () => {
  const ch = channelInfo.get(channelBase(text));
  if (!ch) throw new Error('Deschide din nou canalul.');
  if (!FORMATS[format]) throw new Error('Formatul ales nu este disponibil.');
  const entries = (Array.isArray(ids) ? ids : []).map((id) => channelEntries.get(String(id)))
    .filter((x) => x && x.available).map((x, i) => ({ ...x, index: i + 1, state: 'waiting' }));
  if (!entries.length) throw new Error('Alege cel puțin un clip.');
  return {
    job: queue.add({
      type: 'playlist', kind: 'channel', platform: 'youtube', format, title: ch.name, channel: ch.handle, thumb: entries[0].thumb,
      url: ch.url, entries, current: 0, noHistory: true, keys: entries.map((x) => youtubeKey(x.url)),
    }),
  };
}));
ipcMain.handle('queue-cancel', (e, id) => queue.cancel(String(id)));
ipcMain.handle('queue-cancel-all', () => queue.cancelAll());
ipcMain.handle('history-clear', () => {
  queue.clearHistory();
  return queue.snapshot();
});
// Preferințe mici, ținute minte: tema, platforma și formatul alese.
ipcMain.handle('set-pref', (e, key, value) => {
  if (key === 'theme' && THEMES[value]) {
    settings.theme = value;
    applyTheme();
  } else if (key === 'platform' && ['youtube', 'tiktok', 'instagram'].includes(value)) {
    settings.platform = value;
  } else if (key === 'playlistMode' && ['clip', 'all'].includes(value)) {
    settings.playlistMode = value;
  } else if (key === 'quality' && QUALITIES[value] !== undefined) {
    settings.quality = String(value);
  } else if (key === 'format' && value && settings.formats[value.platform] !== undefined) {
    settings.formats[value.platform] = String(value.format);
  } else return publicSettings();
  if (!CAPTURE_DIR) saveSettings();
  return publicSettings();
});
ipcMain.handle('choose-folder', async (e, kind) => {
  if (!KINDS[kind]) return publicSettings();
  const r = await dialog.showOpenDialog(win, {
    title: `Alege folderul pentru ${KINDS[kind].toLowerCase()}`,
    defaultPath: settings.folders[kind],
    buttonLabel: 'Salvează aici',
    properties: ['openDirectory', 'createDirectory'],
  });
  if (!r.canceled && r.filePaths[0]) {
    settings.folders[kind] = r.filePaths[0];
    settings.folderChosen = true;
    saveSettings();
  }
  return publicSettings();
});
ipcMain.handle('open-folder', (e, kind) => {
  const dir = settings.folders[kind] || settings.folders.audio;
  fs.mkdirSync(dir, { recursive: true });
  return shell.openPath(dir);
});
// Doar fișiere din folderele aplicației.
const ownFile = (file) => {
  const f = path.resolve(String(file));
  return Object.values(settings.folders).some((d) => f.startsWith(path.resolve(d) + path.sep)) && fs.existsSync(f) ? f : null;
};
ipcMain.handle('show-file', (e, file) => {
  const f = ownFile(file);
  if (f && fs.statSync(f).isDirectory()) shell.openPath(f); // playlist: se deschide subfolderul lui
  else if (f) shell.showItemInFolder(f);
});
ipcMain.handle('play-file', (e, file) => {
  const f = ownFile(file);
  return f ? shell.openPath(f) : 'Fișierul nu mai există.';
});
// Istoricul: care fișiere mai există (pentru „Fișierul nu mai există”).
ipcMain.handle('files-exist', (e, files) => (Array.isArray(files) ? files.slice(0, 300).map((x) => !!x && fs.existsSync(String(x))) : []));
ipcMain.handle('read-clipboard', () => clipboard.readText());

// ---------- Contul de Instagram ----------
let instagram;
const ig = () => (instagram ||= new Instagram({ dataDir: app.getPath('userData') }));
ipcMain.handle('ig-status', () => (CAPTURE_DIR ? { connected: false } : ig().status()));
ipcMain.handle('ig-login', () => ig().login(win));
ipcMain.handle('ig-logout', () => ig().logout());

// ---------- Profilul de Instagram: story-uri active, momente evidențiate, postări ----------
// Elementele găsite rămân aici (cu adresele lor); interfața primește doar miniaturile și id-urile.
const profileItems = new Map();
let nextItemId = 1;
const result = async (fn) => {
  try {
    return { ok: true, ...(await fn()) };
  } catch (e) {
    return { ok: false, message: e.message || 'A apărut o eroare.' };
  }
};
const cleanUser = (u) => String(u || '').trim().replace(/^@/, '').toLowerCase();
const platformOf = (p) => (p === 'tiktok' ? 'tiktok' : 'instagram');
ipcMain.handle('ig-profile', (e, username, platform) => result(async () => {
  const user = cleanUser(username);
  if (!/^[a-z0-9._]{1,30}$/.test(user)) throw new Error('Numele contului nu pare corect.');
  const p = platformOf(platform);
  const cookies = await prepare(p);
  const profile = await igRetry(() => engineFor(p).profile(user, cookies));
  // Poza de profil (Instagram 1080×1080, TikTok la mărimea originală): clic pe ea în aplicație → previzualizare
  if (profile.pic) {
    const id = String(nextItemId++);
    const it = { platform: p, kind: 'photo', url: profile.pic, ext: 'jpg', username: profile.username, sub: 'avatar', postId: `avatar-${user}`, postUrl: '', thumb: profile.pic, date: '' };
    it.saveName = baseName(it);
    profileItems.set(id, it);
    mediaNames.set(profile.pic, { name: `${it.saveName}.jpg`, kind: 'photo' });
    profile.picId = id;
  }
  return { profile };
}));
// Elementele găsite primesc un id, numele final și sunt grupate pentru interfață:
// story-uri câte unul, postări și momente evidențiate câte un grup (carusel, moment).
// Fiecare grup duce și adresele pentru previzualizare (poza mare, clipul).
const mediaNames = new Map(); // adresa pozei/clipului → numele propus la „Salvează ca…”
// Cheile pentru „Ai mai descărcat…”: postarea întreagă; story-urile și momentele, fiecare element separat.
function itemKeys(items) {
  const keys = items.map((it) => {
    const p = it.platform || 'instagram';
    if (it.sub === 'stories' || it.sub === 'highlights') return `${p}:m${it.mediaId}`;
    return `${p}:p${it.postId}`;
  });
  return [...new Set(keys)];
}
function pack(items, which) {
  const names = fileNames(items);
  const groups = new Map();
  items.forEach((it, i) => {
    const id = String(nextItemId++);
    it.saveName = names[i];
    profileItems.set(id, it);
    if (it.url) mediaNames.set(it.url, { name: `${names[i]}.${it.ext}`, kind: it.kind });
    const key = which === 'stories' ? id : it.postId || id;
    if (!groups.has(key)) {
      groups.set(key, { ids: [], items: [], thumb: it.thumb, video: false, user: it.username, name: baseName(it),
        title: which === 'highlights' ? it.highlight : '', date: it.date });
    }
    const g = groups.get(key);
    (g.raw ||= []).push(it);
    g.ids.push(id); // toate id-urile, inclusiv melodia (pentru „Doar sunetul”)
    if (it.kind === 'audio') return; // melodia postărilor cu poze nu se arată, se descarcă doar ca „Doar sunetul”
    g.items.push({ id, kind: it.kind, src: it.url, poster: it.thumb, platform: it.platform || 'instagram' });
    if (it.kind === 'video') g.video = true;
  });
  // descărcate deja (istoric sau coadă)? → bifa pe miniatură și informarea din previzualizare
  return [...groups.values()].map(({ raw, ...g }) => ({ ...g, prev: queue ? queue.findPrevious(itemKeys(raw), null) : null }));
}
ipcMain.handle('ig-section', (e, username, which, page, platform) => result(async () => {
  const user = cleanUser(username);
  const p = platformOf(platform);
  if (!['stories', 'highlights', 'posts'].includes(which) || (p === 'tiktok' && which !== 'posts')) throw new Error('Secțiune necunoscută.');
  const per = which === 'highlights' ? 6 : 12; // momentele evidențiate se încarcă mai greu
  const cookies = await prepare(p);
  const items = await igRetry(() => engineFor(p).section(user, which, Number(page) || 0, cookies, per));
  const tiles = pack(items, which);
  return { tiles, more: which !== 'stories' && tiles.length >= per };
}));
// Un link (postare, reel, story): doar se citește, pentru previzualizare – nu se descarcă nimic.
ipcMain.handle('ig-read', (e, url) => result(async () => {
  const link = String(url || '').trim();
  const p = isTikTokUrl(link) ? 'tiktok' : isInstagramUrl(link) ? 'instagram' : null;
  if (!p) throw new Error('Linkul nu pare să fie o postare de pe Instagram sau TikTok.');
  const cookies = await prepare(p);
  const items = await igRetry(() => engineFor(p).list(link, cookies));
  const tiles = pack(items, 'link');
  // un link = o singură postare (sau toate story-urile din el)
  const all = tiles.flatMap((t) => t.items);
  const ids = tiles.flatMap((t) => t.ids); // include și melodia (pentru „Doar sunetul”)
  return { post: { ...tiles[0], ids, items: all, prev: tiles.map((t) => t.prev).find(Boolean) || null, summary: InstagramEngine.summary(items.filter((i) => i.kind !== 'audio')) } };
}));

// TikTok: adresa unui clip pentru previzualizare. Serverele TikTok cer biletul primit la citire, identificarea
// browserului și pagina de proveniență – le adăugăm automat la cererile către TikTok (vezi tiktokHeaders).
let tiktokHeaders = null;
ipcMain.handle('tt-play', (e, id) => result(async () => {
  const it = profileItems.get(String(id));
  if (!it || it.platform !== 'tiktok') throw new Error('Clipul nu mai este disponibil.');
  await prepare('tiktok');
  await waitEngine();
  const p = await ttEngine.playable(it);
  tiktokHeaders = p.headers;
  mediaNames.set(p.url, { name: `${it.saveName}.mp4`, kind: 'video' });
  return { url: p.url };
}));
function setupTikTokHeaders(ses) {
  const urls = ['*://*.tiktok.com/*', '*://*.tiktokcdn.com/*', '*://*.tiktokcdn-eu.com/*', '*://*.tiktokcdn-us.com/*', '*://*.tiktokv.com/*', '*://*.byteoversea.com/*'];
  ses.webRequest.onBeforeSendHeaders({ urls }, (d, cb) => {
    const h = d.requestHeaders;
    if (tiktokHeaders && /video|mime_type=video|\.mp4/i.test(d.url)) {
      h.Referer = tiktokHeaders.Referer;
      if (tiktokHeaders['User-Agent']) h['User-Agent'] = tiktokHeaders['User-Agent'];
      if (tiktokHeaders.Cookie && /\.tiktok\.com$/.test(new URL(d.url).hostname)) h.Cookie = tiktokHeaders.Cookie;
    }
    cb({ requestHeaders: h });
  });
}
// ---------- Ghidul în aplicație ----------
// GHID_UTILIZARE.md, transformat o singură dată în HTML: fără internet, capturile incluse în pagină,
// titlurile au ancore (pentru cuprins), iar legăturile externe devin text simplu (aplicația nu deschide linkuri din ghid).
let guideHtml = null;
function renderGuide() {
  const { Marked } = require('marked');
  const root = path.join(__dirname, '..');
  const slug = (t) => t.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s/g, '-');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const md = new Marked({
    renderer: {
      heading({ tokens, depth, text }) {
        return `<h${depth} id="g-${slug(text)}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      link({ href, tokens }) {
        const t = this.parser.parseInline(tokens);
        return href.startsWith('#') ? `<a href="#g-${href.slice(1)}">${t}</a>` : `<span class="g-link">${t}</span>`;
      },
      image({ href, text }) {
        const f = path.join(root, href);
        if (!fs.existsSync(f)) return `<p><i>[captura „${esc(text)}” lipsește]</i></p>`;
        return `<img alt="${esc(text)}" src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">`;
      },
      html() {
        return ''; // ghidul nu conține HTML propriu
      },
    },
  });
  return md.parse(fs.readFileSync(path.join(root, 'GHID_UTILIZARE.md'), 'utf8'));
}
ipcMain.handle('guide', () => {
  if (guideHtml === null) {
    try {
      guideHtml = renderGuide();
    } catch (e) {
      guideHtml = '<p>Ghidul nu a putut fi deschis.</p>';
    }
  }
  return guideHtml;
});

// Autotest (GMN_SELFTEST=<link> GMN_SELFTEST_DIR=<folder> [GMN_SELFTEST_FORMAT=mp3|original|mp4]
// [GMN_SELFTEST_QUALITY=max|1080|720|480|360]): pornește motorul, descarcă, iese.
async function selfTest() {
  const dir = process.env.GMN_SELFTEST_DIR;
  if (dir) settings.folders = { audio: dir, video: dir, photo: dir };
  if (process.env.GMN_SELFTEST_QUALITY) settings.quality = process.env.GMN_SELFTEST_QUALITY;
  startEngine();
  const res = await downloadYouTube(SELFTEST, process.env.GMN_SELFTEST_FORMAT || 'mp3', (m) => {
    if (m.stage !== 'download') console.log('job:', JSON.stringify(m));
  });
  console.log('motor:', JSON.stringify(engineStatus));
  console.log('REZULTAT:', res.file);
}

app.whenReady().then(() => {
  if (!CAPTURE_DIR && !SELFTEST) {
    try {
      migrateProfile(path.join(app.getPath('appData'), OLD_NAME), app.getPath('userData'));
    } catch (e) {
      console.error('Mutarea setărilor vechi nu a reușit:', e.message);
    }
  }
  loadSettings();
  setupQueue();
  if (SELFTEST) {
    return selfTest().then(() => app.exit(0), (e) => {
      console.error('EROARE:', e.message);
      app.exit(1);
    });
  }
  if (IS_MAC) setMacMenu();
  createWindow();
  if (!CAPTURE_DIR) startEngine();
  checkNewVersion();
  setInterval(checkNewVersion, 6 * 3600 * 1000).unref(); // și dacă aplicația rămâne deschisă zile întregi
});

// Mac: meniul de sus, în română. Fără „Editare”, Cmd+C / Cmd+V nu ar merge în câmpul de link.
function setMacMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: NEW_NAME, submenu: [
      { role: 'about', label: `Despre ${NEW_NAME}` }, { type: 'separator' },
      { role: 'hide', label: `Ascunde ${NEW_NAME}` }, { role: 'hideOthers', label: 'Ascunde celelalte' }, { role: 'unhide', label: 'Arată tot' },
      { type: 'separator' }, { role: 'quit', label: `Închide ${NEW_NAME}` },
    ] },
    { label: 'Editare', submenu: [
      { role: 'undo', label: 'Anulează' }, { role: 'redo', label: 'Refă' }, { type: 'separator' },
      { role: 'cut', label: 'Decupează' }, { role: 'copy', label: 'Copiază' }, { role: 'paste', label: 'Lipește' }, { role: 'selectAll', label: 'Selectează tot' },
    ] },
    { label: 'Fereastră', submenu: [{ role: 'minimize', label: 'Minimizează' }, { role: 'zoom', label: 'Mărește' }, { role: 'close', label: 'Închide fereastra' }] },
  ]));
}
app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => cancelAll());
