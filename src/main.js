// Procesul principal Electron: fereastra, setările, motorul și legătura cu interfața.
'use strict';

const { app, BrowserWindow, ipcMain, shell, clipboard, dialog, Menu } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Engine, isYouTubeUrl, planDownload } = require('./engine');
const { migrateProfile, migrateFolders, OLD_NAME, NEW_NAME } = require('./migrare');
const { Instagram } = require('./instagram');
const { Instagram: InstagramEngine, isInstagramUrl, baseName, fileNames } = require('./engine-instagram');
const { TikTok, isTikTokUrl } = require('./engine-tiktok');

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

// ---------- Descărcarea ----------
let busy = false;
async function downloadItem(url, format, send) {
  if (busy) throw new Error('O descărcare este deja în curs. Așteaptă să se termine.');
  busy = true;
  try {
    if (isInstagramUrl(url)) return await downloadInstagram(url, format, send);
    return await downloadYouTube(url, format, send);
  } finally {
    busy = false;
  }
}

async function downloadYouTube(url, format, send) {
  const fmt = FORMATS[format];
  if (!fmt) throw new Error('Formatul ales nu este disponibil încă.');
  if (!isYouTubeUrl(url)) throw new Error('Linkul nu pare să fie un clip YouTube.');
  {
    send({ stage: 'info' });
    await waitEngine();
    const meta = await engine.info(url);
    const opts = { maxHeight: QUALITIES[settings.quality] || 0 };
    const plan = planDownload(meta.formats, fmt.kind, opts);
    const { formats, ...shown } = meta; // lista formatelor rămâne aici
    send({ stage: 'meta', meta: shown, format, choice: { height: plan.height, fps: plan.fps, size: plan.size, abr: plan.abr, convert: !!plan.convert } });
    const res = await engine.download(meta, fmt.kind, settings.folders[fmt.folder], opts, (p) => send({ stage: p.phase, ...p }));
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

async function downloadInstagram(url, format, send) {
  if (!['post', 'audio'].includes(format)) throw new Error('Formatul ales nu este disponibil pentru Instagram.');
  const cookies = await igPrepare();
  send({ stage: 'info' });
  await waitEngine();
  const items = await igRetry(() => igEngine.list(url, cookies));
  return saveInstagram(items, format, cookies, send);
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
  send({ stage: 'done', folder: f0.kind, file: f0.file, existed: res.files.every((f) => f.existed), count: res.files.length });
  return { file: f0.file };
}

// ---------- Fereastra ----------
function applyTheme() {
  const t = THEMES[settings.theme] || THEMES.dark;
  if (!win || win.isDestroyed()) return;
  win.setBackgroundColor(t.bg);
  if (process.platform !== 'darwin') win.setTitleBarOverlay({ color: t.bg, symbolColor: t.symbols, height: 44 });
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
    titleBarOverlay: { color: t.bg, symbolColor: t.symbols, height: 44 },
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
});

ipcMain.handle('state', () => ({
  appVersion: app.getVersion(),
  settings: publicSettings(),
  engine: engineStatus,
}));
ipcMain.handle('download', async (e, url, format) => {
  const send = (msg) => !e.sender.isDestroyed() && e.sender.send('job', msg);
  try {
    return { ok: true, ...(await downloadItem(String(url || '').trim(), String(format), send)) };
  } catch (err) {
    const message = err.message || 'A apărut o eroare.';
    send({ stage: 'error', message });
    return { ok: false, message };
  }
});
// Preferințe mici, ținute minte: tema, platforma și formatul alese.
ipcMain.handle('set-pref', (e, key, value) => {
  if (key === 'theme' && THEMES[value]) {
    settings.theme = value;
    applyTheme();
  } else if (key === 'platform' && ['youtube', 'tiktok', 'instagram'].includes(value)) {
    settings.platform = value;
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
  if (f) shell.showItemInFolder(f);
});
ipcMain.handle('play-file', (e, file) => {
  const f = ownFile(file);
  return f ? shell.openPath(f) : 'Fișierul nu mai există.';
});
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
    g.ids.push(id); // toate id-urile, inclusiv melodia (pentru „Doar sunetul”)
    if (it.kind === 'audio') return; // melodia postărilor cu poze nu se arată, se descarcă doar ca „Doar sunetul”
    g.items.push({ id, kind: it.kind, src: it.url, poster: it.thumb, platform: it.platform || 'instagram' });
    if (it.kind === 'video') g.video = true;
  });
  return [...groups.values()];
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
  return { post: { ...tiles[0], ids, items: all, summary: InstagramEngine.summary(items.filter((i) => i.kind !== 'audio')) } };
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
ipcMain.handle('ig-download', async (e, ids, format) => {
  const send = (msg) => !e.sender.isDestroyed() && e.sender.send('job', msg);
  try {
    const items = (Array.isArray(ids) ? ids : []).map((id) => profileItems.get(String(id))).filter(Boolean);
    if (!items.length) throw new Error('Elementele nu mai sunt disponibile. Deschide din nou profilul.');
    if (!['post', 'audio'].includes(format)) throw new Error('Formatul ales nu este disponibil.');
    if (busy) throw new Error('O descărcare este deja în curs. Așteaptă să se termine.');
    busy = true;
    try {
      const cookies = await prepare(items[0].platform);
      send({ stage: 'info' });
      await waitEngine();
      return { ok: true, ...(await saveInstagram(items, format, cookies, send)) };
    } finally {
      busy = false;
    }
  } catch (err) {
    const message = err.message || 'A apărut o eroare.';
    send({ stage: 'error', message });
    return { ok: false, message };
  }
});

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
  const res = await downloadItem(SELFTEST, process.env.GMN_SELFTEST_FORMAT || 'mp3', (m) => {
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
  if (SELFTEST) {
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
