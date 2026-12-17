// Motorul pentru Instagram.
// gallery-dl citește postarea (ce elemente are, contul, descrierea, data); pozele și clipurile se descarcă
// direct (sunt deja JPG, respectiv MP4 H.264 + AAC), iar la reels yt-dlp ia varianta 1080p și o convertește
// în H.264 (compatibil peste tot), cu varianta directă (720p) drept rezervă. Totul cu sesiunea contului conectat.
// Nu depinde de Electron, ca să poată fi testat și din Node simplu.
'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');
const { spawn, spawnSync } = require('child_process');
const { IS_WIN, EXE, cleanTitle, safeFileName, downloadFile, track, rmQuiet } = require('./engine');

// varianta potrivită sistemului: Windows sau Mac
const GDL_URL = `https://github.com/gdl-org/builds/releases/latest/download/${{ win32: 'gallery-dl_windows.exe', darwin: 'gallery-dl_macos' }[process.platform] || 'gallery-dl_linux'}`;
const GDL_API = 'https://api.github.com/repos/gdl-org/builds/releases/latest';
// Pe Mac, gallery-dl există doar ca fișier „împachetat”: se despachetează la fiecare pornire, iar macOS verifică
// de fiecare dată ce s-a despachetat (~20 s la fiecare citire). Așa că pe Mac instalăm o singură dată un Python mic
// și independent (python-build-standalone, ~22 MB), cu gallery-dl în el: macOS îl verifică o singură dată.
// Python rămâne la versiunea fixată mai jos; gallery-dl vine din aceeași sursă ca pe Windows (codul la zi, cu reparațiile
// pentru Instagram) și se actualizează la fel: când apare o versiune nouă (verificat săptămânal).
const IN_PYTHON = process.platform === 'darwin';
const PY_TAG = '20261215';
const PY_VER = '3.12.16';
const PY_URL = () => `https://github.com/astral-sh/python-build-standalone/releases/download/${PY_TAG}/cpython-${PY_VER}%2B${PY_TAG}-${process.arch === 'arm64' ? 'aarch64' : 'x86_64'}-apple-darwin-install_only_stripped.tar.gz`;
const GDL_SRC = 'https://github.com/mikf/gallery-dl/archive/refs/heads/master.zip';
// gallery-dl are versiuni noi aproape zilnic (≈ 23 MB): verificăm cel mult o dată pe săptămână,
// plus imediat după o eroare (Instagram își schimbă des site-ul).
const UPDATE_EVERY = 7 * 24 * 3600 * 1000;

// Linkuri acceptate: postări, reels, clipuri vechi (tv) și story-uri (inclusiv momentele evidențiate).
const IG_RE = /^(https?:\/\/)?(www\.)?(instagram\.com|instagr\.am)\/(([\w.]+\/)?(p|reels?|tv)\/[\w-]+|stories\/[\w.]+)/i;
const isInstagramUrl = (text) => IG_RE.test(String(text || '').trim());

// ---------- Numele fișierelor ----------
const fmtDate = (s) => {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
};

/** Primele cuvinte din descriere (fără emoji, hashtag-uri și mențiuni), cel mult ~60 de caractere. */
function shortText(desc, max = 60) {
  const line = String(desc || '').split(/\r?\n/).map((l) => l.trim()).find((l) => cleanTitle(l.replace(/(^|\s)@[\w.]+/g, ''))) || '';
  let t = cleanTitle(line.replace(/(^|\s)@[\w.]+/g, ' '));
  if (t.length > max) t = t.slice(0, max).replace(/\s+\S*$/, '');
  return t.replace(/[\s,.;:!?…-]+$/, '').trim();
}

/** „cont - descriere”, „cont - story 14.12.2026” sau „cont - 14.12.2026” (postări fără text). */
function baseName(item) {
  const user = item.username || 'instagram';
  let text;
  if (item.sub === 'avatar') text = 'poza de profil';
  else if (item.sub === 'stories') text = `story ${fmtDate(item.date)}`;
  else if (item.sub === 'highlights') text = `${shortText(item.highlight, 40) || 'story'} ${fmtDate(item.date)}`;
  else text = shortText(item.description) || fmtDate(item.date);
  return safeFileName(`${user} - ${text}`.trim());
}

/**
 * Numele finale (fără extensie): elementele cu același nume (carusele, story-uri din aceeași zi) se numerotează.
 * Melodia unei postări cu poze (TikTok, kind „audio”) nu intră în numerotare.
 */
function fileNames(items) {
  const bases = items.map(baseName);
  const total = {};
  bases.forEach((b, i) => items[i].kind !== 'audio' && (total[b] = (total[b] || 0) + 1));
  const seen = {};
  return bases.map((b, i) => (items[i].kind !== 'audio' && total[b] > 1 ? `${b} (${(seen[b] = (seen[b] || 0) + 1)})` : b));
}

/** Numele pentru „Doar sunetul”: „Artist - Piesă” dacă reel-ul are o melodie cunoscută, altfel ca mai sus. */
function audioName(item, fallback) {
  const artist = cleanTitle(item.audioArtist);
  const title = cleanTitle(item.audioTitle);
  if (artist && title && !/original (audio|sound)|(audio|sonido|sunet|son|suono|som) original/i.test(title)) {
    return { fileBase: safeFileName(`${artist} - ${title}`), artist, title };
  }
  return { fileBase: fallback, artist: item.username, title: fallback.replace(/^.*? - /, '') };
}

// ---------- Erorile, pe înțelesul tuturor ----------
function translate(type, message) {
  const t = `${type} ${message}`;
  if (/429|rate.?limit|too many/i.test(t)) return 'Instagram limitează temporar descărcările. Încearcă din nou peste câteva minute.';
  if (/401|login|auth|checkpoint|challenge/i.test(t)) return 'Instagram a cerut din nou conectarea: apasă „Deconectează”, apoi „Conectează-te”.';
  if (/NotFound|404|not found|could not be found/i.test(t)) return 'Postarea nu există, a fost ștearsă sau contul este privat.';
  if (/getaddrinfo|ENOTFOUND|ECONN|timed? ?out|network|connection/i.test(t)) return 'Nu există conexiune la internet sau Instagram nu răspunde.';
  return message || 'Instagram nu a răspuns cum trebuie. Încearcă din nou.';
}

// ---------- Mici ajutoare de rețea ----------
function getJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'GMN-Sound-Converter', Accept: 'application/json' } }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (d) => (body += d));
      res.on('end', () => {
        try {
          if (res.statusCode !== 200) throw new Error(`cod ${res.statusCode}`);
          resolve(JSON.parse(body));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function getBuffer(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`cod ${res.statusCode}`));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    }).on('error', reject);
  });
}

function runProcess(exe, args, env) {
  return new Promise((resolve, reject) => {
    const child = track(spawn(exe, args, { env, windowsHide: true }));
    let out = '';
    let err = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(out) : reject(Object.assign(new Error(err.trim().split(/\r?\n/).pop() || `cod ${code}`), { code }))));
  });
}

// ---------- Motorul ----------
class Instagram {
  /**
   * @param {object} o
   * @param {string} o.binDir     folderul cu programele descărcate (ex. userData/bin)
   * @param {string} o.ffmpegPath calea către ffmpeg.exe
   * @param {object} o.engine     motorul yt-dlp (Engine), pentru reels la 1080p
   */
  constructor({ binDir, ffmpegPath, engine }) {
    this.binDir = binDir;
    if (IN_PYTHON) {
      this.pyDir = path.join(binDir, 'python');
      this.exe = path.join(this.pyDir, 'bin', 'python3');
      this.pre = ['-s', '-X', 'utf8', '-m', 'gallery_dl']; // fără pachetele utilizatorului, cu text UTF-8
      this.stampFile = path.join(binDir, 'gallery-dl-mac.json'); // { tag, checked }
    } else {
      this.exe = path.join(binDir, 'gallery-dl' + EXE);
      this.pre = [];
      this.stampFile = path.join(binDir, 'gallery-dl.json'); // { tag, checked }
    }
    this.ffmpegPath = ffmpegPath;
    this.engine = engine;
    this.env = { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' };
  }

  stamp() {
    try {
      return JSON.parse(fs.readFileSync(this.stampFile, 'utf8'));
    } catch {
      return {};
    }
  }

  /** Instalează gallery-dl dacă lipsește și îl actualizează (cel mult o dată pe săptămână, sau force). */
  async ensure({ force = false, onProgress } = {}) {
    fs.mkdirSync(this.binDir, { recursive: true });
    if (IN_PYTHON) return this.ensurePython({ force, onProgress });
    const st = this.stamp();
    const missing = !fs.existsSync(this.exe);
    if (!missing && !force && Date.now() - (st.checked || 0) < UPDATE_EVERY) return;
    let tag = null;
    try {
      tag = (await getJson(GDL_API)).tag_name;
    } catch {
      if (!missing) return; // fără internet: rămâne versiunea de acum
    }
    if (missing || (tag && tag !== st.tag)) {
      const tmp = this.exe + '.nou';
      await downloadFile(GDL_URL, tmp, onProgress);
      if (!IS_WIN) fs.chmodSync(tmp, 0o755); // pe Mac, programul trebuie marcat ca executabil
      fs.renameSync(tmp, this.exe);
    }
    fs.writeFileSync(this.stampFile, JSON.stringify({ tag: tag || st.tag || null, checked: Date.now() }));
  }

  /** Mac: Python-ul propriu (o singură dată) + gallery-dl în el (instalat sau actualizat când apare o versiune nouă). */
  async ensurePython({ force, onProgress }) {
    const marker = path.join(this.pyDir, 'gallery-dl.ok');
    const st = this.stamp();
    const missing = !fs.existsSync(this.exe) || !fs.existsSync(marker);
    if (!missing && !force && Date.now() - (st.checked || 0) < UPDATE_EVERY) return;
    if (!fs.existsSync(this.exe)) {
      const tgz = path.join(this.binDir, 'python.tar.gz');
      const tmp = this.pyDir + '.nou';
      rmQuiet(tmp);
      await downloadFile(PY_URL(), tgz, onProgress);
      try {
        fs.mkdirSync(tmp, { recursive: true });
        const r = spawnSync('/usr/bin/tar', ['-xzf', tgz, '-C', tmp]);
        if (r.status !== 0) throw new Error('Componenta pentru Instagram și TikTok nu s-a putut despacheta.');
        rmQuiet(this.pyDir);
        fs.renameSync(path.join(tmp, 'python'), this.pyDir);
      } finally {
        fs.rmSync(tgz, { force: true });
        rmQuiet(tmp);
      }
    }
    let ver = null;
    try {
      ver = (await getJson(GDL_API)).tag_name;
    } catch {
      if (!missing) return; // fără internet: rămâne versiunea de acum
    }
    if (missing || (ver && ver !== st.tag)) {
      // prima dată: cu tot ce îi trebuie; la actualizări: doar gallery-dl, din nou
      const again = fs.existsSync(marker) ? ['--force-reinstall', '--no-deps'] : [];
      await runProcess(this.exe, ['-s', '-m', 'pip', 'install', '--disable-pip-version-check', '--no-input', '--no-warn-script-location',
        ...again, GDL_SRC], this.env).catch((e) => {
        throw new Error(`Componenta pentru Instagram și TikTok nu s-a putut instala (${e.message}).`);
      });
      fs.writeFileSync(marker, ver || '');
    }
    fs.writeFileSync(this.stampFile, JSON.stringify({ tag: ver || st.tag || null, checked: Date.now() }));
    fs.rmSync(path.join(this.binDir, 'gallery-dl'), { force: true }); // varianta veche, dintr-un singur fișier (v1.0.0)
  }

  /**
   * Ce conține linkul: lista elementelor (poze și clipuri), în ordinea din postare.
   * @returns {Promise<object[]>} { kind: 'photo'|'video', url, videoUrl, ytdl, ext, num, count, username, ... }
   */
  async list(url, cookies, { extra = [], allowEmpty = false } = {}) {
    const out = await runProcess(this.exe, [...this.pre, '--config-ignore', '--cookies', cookies, '--simulate', '-j', ...extra, url], this.env)
      .catch((e) => {
        throw new Error(translate('', e.message));
      });
    let msgs;
    try {
      msgs = JSON.parse(out);
    } catch {
      throw new Error('Instagram nu a răspuns cum trebuie. Încearcă din nou.');
    }
    const items = [];
    for (const m of msgs) {
      if (m[0] === -1) throw new Error(translate(m[1]?.error, m[1]?.message));
      if (m[0] !== 3) continue;
      const [, link, o] = m;
      const video = o.extension === 'mp4' || !!o.video_url;
      items.push({
        kind: video ? 'video' : 'photo',
        url: video ? o.video_url || '' : link,
        ytdl: String(link).startsWith('ytdl:') ? String(link).slice(5) : '',
        ext: video ? 'mp4' : (o.extension || 'jpg'),
        num: o.num || 1,
        count: o.count || 1,
        username: o.username || o.owner || '',
        fullname: o.fullname || '',
        description: o.description || '',
        date: o.post_date || o.date || '',
        sub: o.subcategory || '',
        highlight: o.highlight_title || '',
        postUrl: o.post_url || '',
        postId: String(o.post_id || o.post_shortcode || ''),
        mediaId: String(o.media_id || o.shortcode || ''),
        thumb: o.display_url || '',
        width: o.width || 0,
        height: o.height || 0,
        audioArtist: o.audio_artist || '',
        audioTitle: o.audio_title || '',
      });
    }
    if (!items.length && !allowEmpty) {
      throw new Error(/\/stories\//i.test(url)
        ? 'Contul nu are story-uri active acum (story-urile dispar după 24 de ore).'
        : 'Nu am găsit nimic de descărcat în acest link.');
    }
    return items;
  }

  /**
   * Profilul unui cont: { username, fullName, pic, isPrivate, posts, hasStories }.
   * Dă eroare dacă contul nu există.
   */
  async profile(username, cookies) {
    const out = await runProcess(this.exe, [...this.pre, '--config-ignore', '--cookies', cookies, '--simulate', '-j',
      `https://www.instagram.com/${username}/info/`], this.env).catch((e) => {
      throw new Error(translate('', e.message));
    });
    let msgs;
    try {
      msgs = JSON.parse(out);
    } catch {
      throw new Error('Instagram nu a răspuns cum trebuie. Încearcă din nou.');
    }
    let o = null;
    for (const m of msgs) {
      if (m[0] === -1) {
        if (/NotFound/i.test(m[1]?.error)) throw new Error(`Contul @${username} nu există.`);
        throw new Error(translate(m[1]?.error, m[1]?.message));
      }
      const last = m[m.length - 1];
      if (last && typeof last === 'object' && last.username) o = last;
    }
    if (!o) throw new Error(`Contul @${username} nu există.`);
    return {
      username: o.username,
      fullName: o.full_name || '',
      pic: (o.hd_profile_pic_url_info && o.hd_profile_pic_url_info.url) || o.profile_pic_url || '',
      isPrivate: !!o.is_private,
      posts: o.media_count || 0,
      hasStories: !!o.latest_reel_media,
    };
  }

  /**
   * O secțiune a profilului, pe pagini: story-urile active (toate odată), momentele evidențiate
   * sau postările (câte `per` pe pagină). Rezultat: lista elementelor (ca la list()).
   */
  section(username, which, page, cookies, per = 12) {
    const range = ['--post-range', `${page * per + 1}-${(page + 1) * per}`];
    if (which === 'stories') return this.list(`https://www.instagram.com/stories/${username}/`, cookies, { allowEmpty: true });
    if (which === 'highlights') return this.list(`https://www.instagram.com/${username}/highlights/`, cookies, { extra: range, allowEmpty: true });
    return this.list(`https://www.instagram.com/${username}/posts/`, cookies, { extra: range, allowEmpty: true });
  }

  /** Prima imagine a postării, ca „data:” (pentru cardul din aplicație). */
  async thumbnail(items) {
    const url = items.find((i) => i.thumb)?.thumb;
    if (!url) return '';
    try {
      return 'data:image/jpeg;base64,' + (await getBuffer(url)).toString('base64');
    } catch {
      return '';
    }
  }

  /** Rezumatul pentru card: „3 poze · 1 clip”. */
  static summary(items) {
    const p = items.filter((i) => i.kind === 'photo').length;
    const v = items.length - p;
    const parts = [];
    if (p) parts.push(p === 1 ? '1 poză' : `${p} poze`);
    if (v) parts.push(v === 1 ? '1 clip' : `${v} clipuri`);
    return parts.join(' · ');
  }

  /**
   * Descarcă elementele.
   * @param {object[]} items   rezultatul lui list()
   * @param {'post'|'audio'} mode  postarea întreagă sau doar sunetul (MP3 320)
   * @param {{photo, video, audio}} dirs  folderele de salvare
   * @param {object} o  { cookies, onProgress({ phase, part, percent, index, total }) }
   * @returns {Promise<{ files: {file, kind, existed}[] }>}
   */
  async download(items, mode, dirs, { cookies, onProgress = () => {} } = {}) {
    // numele stabilite dinainte (saveName) rămân: un element dintr-un carusel își păstrează numărul
    const computed = fileNames(items);
    const names = items.map((it, i) => it.saveName || computed[i]);
    let work = items.map((it, i) => ({ it, name: names[i] }));
    if (mode === 'audio') {
      // sunetul vine din clipuri sau din melodia unei postări cu poze (TikTok)
      work = work.filter((w) => w.it.kind === 'video' || w.it.kind === 'audio');
      if (!work.length) throw new Error('Postarea are doar poze, deci nu are sunet de descărcat.');
    } else {
      work = work.filter((w) => w.it.kind !== 'audio');
    }
    const files = [];
    const total = work.length;
    // câte elemente are fiecare postare (câmpul „count” de la Instagram nu e mereu exact)
    const perPost = {};
    items.forEach((it) => (perPost[it.postUrl] = (perPost[it.postUrl] || 0) + 1));
    for (let i = 0; i < total; i++) {
      const { it, name } = work[i];
      const step = (phase, percent, extra = {}) =>
        onProgress({ phase, part: mode === 'audio' ? 'audio' : it.kind, percent: (i + (percent || 0)) / total, index: i + 1, total, ...extra });
      step('download', 0);
      if (mode === 'audio') files.push(await this.saveAudio(it, name, dirs.audio, step));
      else if (it.kind === 'photo') files.push(await this.saveDirect(it.url, path.join(dirs.photo, `${name}.${it.ext}`), 'photo', step));
      else files.push(await this.saveVideo(it, name, dirs.video, cookies, step, perPost[it.postUrl] === 1));
    }
    return { files };
  }

  async saveDirect(url, file, kind, step) {
    if (fs.existsSync(file)) return { file, kind, existed: true };
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await downloadFile(url, file, (p) => step('download', p));
    return { file, kind, existed: false };
  }

  // Reels și clipurile simple: 1080p prin yt-dlp (convertit în H.264); altfel, sau dacă nu merge, fișierul direct.
  async saveVideo(it, name, dir, cookies, step, alone) {
    const file = path.join(dir, `${name}.mp4`);
    if (fs.existsSync(file)) return { file, kind: 'video', existed: true };
    const single = alone && it.ytdl && /^(post|posts|reels?|tagged|saved)$/.test(it.sub);
    if (single && this.engine && it.postUrl) {
      try {
        const meta = await this.engine.info(it.postUrl, { cookies });
        Object.assign(meta, { fileBase: name, title: name.replace(/^.*? - /, ''), artist: it.username, channel: it.username });
        const r = await this.engine.download(meta, 'mp4', dir, { cookies }, (p) =>
          step(p.phase, p.phase === 'download' ? p.percent : 1));
        return { file: r.file, kind: 'video', existed: false };
      } catch {
        // rămâne varianta directă
      }
    }
    if (!it.url) throw new Error('Clipul nu a putut fi descărcat.');
    return this.saveDirect(it.url, file, 'video', step);
  }

  // Doar sunetul: clipul direct → MP3 320 kbps, cu titlu, artist și copertă pătrată.
  async saveAudio(it, name, dir, step) {
    const n = audioName(it, name);
    const file = path.join(dir, `${n.fileBase}.mp3`);
    if (fs.existsSync(file)) return { file, kind: 'audio', existed: true };
    const tmp = path.join(dir, '.gmn-temp');
    fs.mkdirSync(tmp, { recursive: true });
    try {
      const video = path.join(tmp, `ig-${Date.now()}.mp4`);
      await downloadFile(it.url, video, (p) => step('download', p * 0.95));
      let cover = '';
      if (it.thumb) {
        cover = path.join(tmp, `ig-${Date.now()}.jpg`);
        await downloadFile(it.thumb, cover).catch(() => (cover = ''));
      }
      step('convert', 1);
      const args = ['-hide_banner', '-loglevel', 'error', '-y', '-i', video];
      if (cover) args.push('-i', cover, '-map', '0:a', '-map', '1:v', '-c:v', 'mjpeg', '-vf', 'crop=min(iw\\,ih):min(iw\\,ih)',
        '-disposition:v', 'attached_pic', '-metadata:s:v', 'title=Album cover', '-metadata:s:v', 'comment=Cover (front)');
      else args.push('-map', '0:a');
      args.push('-c:a', 'libmp3lame', '-b:a', '320k', '-id3v2_version', '3',
        '-metadata', `title=${n.title}`, '-metadata', `artist=${n.artist}`, path.join(tmp, 'out.mp3'));
      await runProcess(this.ffmpegPath, args, process.env).catch(() => {
        throw new Error('Clipul nu are sunet sau sunetul nu a putut fi convertit.');
      });
      fs.mkdirSync(dir, { recursive: true });
      fs.renameSync(path.join(tmp, 'out.mp3'), file);
      return { file, kind: 'audio', existed: false };
    } finally {
      rmQuiet(tmp);
    }
  }
}

module.exports = { Instagram, isInstagramUrl, baseName, fileNames, shortText, audioName, runProcess, translate, getBuffer };
