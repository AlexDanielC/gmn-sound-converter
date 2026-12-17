// Motorul aplicației: yt-dlp (extragerea fluxurilor) + ffmpeg (conversie, copertă, etichete).
// Nu depinde de Electron, ca să poată fi testat și din Node simplu (scripts/test-motor.js).
'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');
const { spawn, spawnSync } = require('child_process');

const IS_WIN = process.platform === 'win32';
const EXE = IS_WIN ? '.exe' : '';

// ---------- Anularea ----------
// Tot ce rulează acum (procese yt-dlp / gallery-dl / ffmpeg și descărcări directe) e ținut aici,
// ca „Anulează” să poată opri totul deodată.
const active = new Set();
function track(x) {
  active.add(x);
  const off = () => active.delete(x);
  if (x.once) x.once('close', off);
  return x;
}
function cancelAll() {
  for (const x of [...active]) {
    try {
      if (x.pid && process.platform === 'win32') {
        // tot arborele de procese (yt-dlp pornește și ffmpeg), altfel fișierele rămân blocate
        spawnSync('taskkill', ['/pid', String(x.pid), '/T', '/F'], { windowsHide: true });
      } else if (x.pid && x.kill) {
        // Mac: întâi procesele pornite de el (ffmpeg), apoi el
        spawnSync('pkill', ['-KILL', '-P', String(x.pid)]);
        x.kill('SIGKILL');
      } else if (x.kill) x.kill();
      else if (x.destroy) x.destroy(new Error('Anulat'));
    } catch {}
  }
  active.clear();
}
/** Șterge un folder temporar; dacă un proces abia oprit încă ține un fișier, mai încearcă de câteva ori. */
function rmQuiet(dir) {
  for (let i = 0; i < 10; i++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      return;
    } catch {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200);
    }
  }
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
// varianta potrivită sistemului: Windows (.exe) sau Mac (merge și pe Apple Silicon, și pe Intel)
const YTDLP_URL = `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${{ win32: 'yt-dlp.exe', darwin: 'yt-dlp_macos.zip' }[process.platform] || 'yt-dlp_linux'}`;
const YTDLP_API = 'https://api.github.com/repos/yt-dlp/yt-dlp/releases/latest';
// Pe Mac folosim varianta despachetată (un folder): varianta dintr-un singur fișier se despachetează la fiecare pornire,
// iar macOS verifică de fiecare dată tot ce s-a despachetat (~20 s de așteptare la fiecare clip). Varianta despachetată
// se verifică o singură dată. Nu se poate actualiza singură (-U), așa că o actualizăm noi, după versiunea de pe GitHub.
const UNPACKED = process.platform === 'darwin';

/** Cererea unui JSON (API-ul GitHub), fără dependențe. */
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

// Linkuri YouTube acceptate: youtube.com/watch, youtu.be, shorts, music.youtube.com, live, embed, playlist.
const YT_RE = /^(https?:\/\/)?((www|m|music)\.)?(youtube\.com\/(watch\?|shorts\/|live\/|embed\/|playlist\?)|youtu\.be\/)\S+/i;
function isYouTubeUrl(text) {
  return YT_RE.test(String(text || '').trim());
}

/**
 * Id-ul playlistului dintr-un link (`playlist?list=…` sau `watch?v=…&list=…`), sau '' dacă nu e unul care se poate citi.
 * Mix-urile generate de YouTube (RD…), „Îmi place” (LL) și „Vizionează mai târziu” (WL) nu se pot citi.
 */
function playlistId(text) {
  const t = String(text || '').trim();
  if (!/^(https?:\/\/)?((www|m|music)\.)?youtube\.com\//i.test(t)) return '';
  const m = t.match(/[?&]list=([\w-]{10,})/);
  return m && !/^(RD|LL|WL|UL)/.test(m[1]) ? m[1] : '';
}
/** Linkul e doar playlistul (fără un clip anume)? */
const isPlaylistOnly = (text) => /youtube\.com\/playlist\?/i.test(String(text || '')) && !!playlistId(text);

/**
 * Adresa de bază a unui canal YouTube, sau '' dacă textul nu e un canal:
 * youtube.com/@nume (cu sau fără /videos, /shorts, /playlists…), /channel/UC…, /c/nume, /user/nume.
 */
function channelUrl(text) {
  const t = String(text || '').trim();
  const m = t.match(/^(?:https?:\/\/)?(?:(?:www|m|music)\.)?youtube\.com\/(@[\w.\-]{3,30}|channel\/UC[\w-]{20,}|c\/[\w.\-]{1,100}|user\/[\w.\-]{1,100})(?:\/[\w]*)?\/?(?:[?#].*)?$/i);
  return m ? `https://www.youtube.com/${m[1]}` : '';
}

// ---------- Numele fișierului: „Artist - Titlu” ----------
const NOISE_RE = /\s*[(\[][^)\]]*\b(official|oficial|video|videoclip|audio|lyrics?|versuri|visuali[sz]er|hd|hq|4k|m\/v|mv)\b[^)\]]*[)\]]/gi;

// Etichete tehnice care nu țin de nume: 4K, 60fps, HDR, 1080p…
const TECH_RE = /\s*\b(4k|8k|uhd|hdr|hd|full hd|60 ?fps|\d{3,4}p)\b/gi;
// Emoji, simboluri decorative și hashtag-uri
const EMOJI_RE = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}\u{20E3}]/gu;

function cleanTitle(s) {
  return String(s || '')
    .replace(EMOJI_RE, '')
    .replace(/(^|\s)#[\p{L}\p{N}_]+/gu, '')
    .replace(NOISE_RE, '')
    .replace(TECH_RE, '')
    .replace(/\s*[-–—|]\s*$/, '')
    .replace(/\s*\|\s*.*$/, '') // „Titlu | Album 2024” → „Titlu”
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function cleanChannel(s) {
  return String(s || '')
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .replace(/\s*(Official|Oficial)$/i, '')
    .trim();
}

function safeFileName(s) {
  return String(s)
    .replace(/\//g, '-')
    .replace(/[<>:"\\|?*\x00-\x1f]/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s.]+|[\s.]+$/g, '')
    .slice(0, 150) || 'Descarcare';
}

/**
 * Din informațiile yt-dlp scoate { artist, title, fileBase }.
 * Muzică → „Artist - Titlu”. Restul (filme, vloguri, tutoriale…) → doar titlul curățat;
 * canalul rămâne ca „artist” în etichetele fișierului, dar nu intră în nume.
 */
function describe(info) {
  let artist = info.artist || info.creator || '';
  let title = info.track || '';
  const cats = info.categories || [];
  const isMusic = !cats.length || cats.includes('Music') || !!(info.track && artist);
  if (artist && title) {
    artist = artist.split(/\s*,\s*/).slice(0, 3).join(', ');
  } else if (!isMusic) {
    const t = cleanTitle(info.title) || 'Fără titlu';
    return { artist: cleanChannel(info.channel || info.uploader), title: t, fileBase: safeFileName(t) };
  } else {
    const t = cleanTitle(info.title);
    const m = t.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (m) {
      artist = m[1].trim();
      title = m[2].trim();
    } else {
      artist = cleanChannel(info.channel || info.uploader);
      title = t;
    }
  }
  title = cleanTitle(title) || cleanTitle(info.title) || 'Fără titlu';
  const fileBase = safeFileName(artist ? `${artist} - ${title}` : title);
  return { artist, title, fileBase };
}

// ---------- Descărcarea fișierelor de pe internet ----------
function downloadFile(url, dest, onProgress, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 8) return reject(new Error('Prea multe redirecționări'));
    const req = https
      .get(url, { headers: { 'User-Agent': UA } }, (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          const next = new URL(res.headers.location, url).toString();
          return downloadFile(next, dest, onProgress, redirects + 1).then(resolve, reject);
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`Descărcarea a eșuat (cod ${res.statusCode})`));
        }
        const total = Number(res.headers['content-length']) || 0;
        let got = 0;
        const tmp = dest + '.part';
        const out = fs.createWriteStream(tmp);
        const fail = (e) => {
          out.destroy();
          fs.rm(tmp, { force: true }, () => reject(e)); // fără fișiere pe jumătate
        };
        res.on('data', (chunk) => {
          got += chunk.length;
          if (onProgress && total) onProgress(got / total);
        });
        res.pipe(out);
        out.on('finish', () => out.close(() => {
          fs.renameSync(tmp, dest);
          resolve();
        }));
        out.on('error', fail);
        res.on('error', fail);
        res.on('aborted', () => fail(new Error('Anulat')));
      })
      .on('error', reject);
    track(req);
  });
}

// ---------- Alegerea formatelor ----------
// Regula casei: compatibil peste tot. Video = H.264 (avc1) + AAC în MP4; audio original = M4A (AAC).
const isAvc = (f) => /^avc1/.test(f.vcodec);
const isAac = (f) => /^mp4a/.test(f.acodec);
const videoOnly = (f) => f.vcodec !== 'none' && f.acodec === 'none' && f.height > 0;
const audioOnly = (f) => f.vcodec === 'none' && f.acodec !== 'none';
const byBest = (a, b) => (a.hls - b.hls) || (b.height - a.height) || (b.fps - a.fps) || (b.tbr - a.tbr);

/** Cel mai bun sunet: limba originală, stereo (5.1 nu merge peste tot), fără variantele „drc” (volum comprimat). */
function pickAudio(formats, aacOnly) {
  return formats
    .filter((f) => audioOnly(f) && !/drc/i.test(f.id) && (!aacOnly || isAac(f)))
    .sort((a, b) => (a.hls - b.hls) || (b.lang - a.lang) || ((a.channels > 2) - (b.channels > 2)) || ((b.abr || b.tbr) - (a.abr || a.tbr)))[0] || null;
}

/** Cel mai bun video până la maxHeight (0 = oricât); dacă nu există nimic sub limită, cel mai mic disponibil. */
function pickVideo(pool, maxHeight) {
  if (!pool.length) return null;
  const under = maxHeight ? pool.filter((f) => f.height <= maxHeight) : pool;
  const lowest = Math.min(...pool.map((f) => f.height));
  return (under.length ? under : pool.filter((f) => f.height === lowest)).sort(byBest)[0];
}

/**
 * Ce fluxuri se descarcă și ce se întâmplă după.
 * @returns {{selector, parts: {id, role, size}[], convert, recodeVideo, recodeAudio, after, height, fps, size, abr}}
 */
function planDownload(formats, kind, { maxHeight = 0 } = {}) {
  if (kind === 'mp3') {
    const a = pickAudio(formats, false);
    return { selector: a ? a.id : 'bestaudio/best', parts: a ? [{ id: a.id, role: 'audio', size: a.size }] : [], after: 'convert', size: a?.size || 0 };
  }
  if (kind === 'm4a') {
    const a = pickAudio(formats, true);
    if (a) return { selector: a.id, parts: [{ id: a.id, role: 'audio', size: a.size }], convert: false, after: 'finish', size: a.size, abr: Math.round(a.abr) };
    return { selector: 'bestaudio/best', parts: [], convert: true, after: 'convert', size: 0, abr: 256 };
  }
  // mp4
  let v = pickVideo(formats.filter((f) => videoOnly(f) && isAvc(f)), maxHeight);
  const recodeVideo = !v;
  if (!v) v = pickVideo(formats.filter(videoOnly), maxHeight);
  let a = pickAudio(formats, true);
  const recodeAudio = !a;
  if (!a) a = pickAudio(formats, false);
  if (!v) {
    // fără fluxuri separate: cel mai bun fișier complet, convertit
    return { selector: 'best', parts: [], convert: true, recodeVideo: true, recodeAudio: true, after: 'recode', height: 0, fps: 0, size: 0 };
  }
  const parts = [{ id: v.id, role: 'video', size: v.size }];
  if (a) parts.push({ id: a.id, role: 'audio', size: a.size });
  return {
    selector: a ? `${v.id}+${a.id}` : v.id,
    parts,
    convert: recodeVideo || recodeAudio,
    recodeVideo,
    recodeAudio,
    after: recodeVideo ? 'recode' : 'merge',
    height: v.height,
    fps: v.fps,
    size: (v.size || 0) + (a?.size || 0),
  };
}

// ---------- Motorul ----------
class Engine {
  /**
   * @param {object} o
   * @param {string} o.binDir     folderul în care stă yt-dlp.exe (scriibil, ex. userData/bin)
   * @param {string} o.ffmpegPath calea către ffmpeg.exe
   * @param {string} o.jsRuntime  executabil Node pentru provocările JS ale YouTube (Electron în mod Node)
   * @param {object} [o.jsRuntimeEnv] variabile de mediu pentru runtime (ex. ELECTRON_RUN_AS_NODE)
   */
  constructor({ binDir, ffmpegPath, jsRuntime, jsRuntimeEnv = {} }) {
    this.binDir = binDir;
    this.ytdlp = UNPACKED ? path.join(binDir, 'yt-dlp-mac', 'yt-dlp_macos') : path.join(binDir, 'yt-dlp' + EXE);
    this.ffmpegPath = ffmpegPath;
    this.jsRuntime = jsRuntime;
    this.env = { ...process.env, ...jsRuntimeEnv, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' };
    this.version = null;
    this.current = null; // procesul de descărcare în curs
  }

  // cookies: fișierul cookies.txt al unui cont conectat (Instagram); YouTube nu are nevoie.
  baseArgs(cookies) {
    return [
      '--encoding', 'utf-8',
      '--no-warnings',
      '--no-playlist',
      '--ffmpeg-location', this.ffmpegPath,
      '--js-runtimes', `node:${this.jsRuntime}`,
      ...(cookies ? ['--cookies', cookies] : []),
    ];
  }

  run(args, { onLine } = {}) {
    return new Promise((resolve, reject) => {
      const child = track(spawn(this.ytdlp, args, { env: this.env, windowsHide: true }));
      let out = '';
      let err = '';
      let buf = '';
      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      child.stdout.on('data', (d) => {
        out += d;
        if (!onLine) return;
        buf += d;
        const lines = buf.split(/\r?\n/);
        buf = lines.pop();
        lines.forEach(onLine);
      });
      child.stderr.on('data', (d) => { err += d; });
      child.on('error', reject);
      child.on('close', (code) => {
        if (onLine && buf) onLine(buf);
        if (code === 0) resolve(out);
        else {
          const e = new Error(lastError(err) || `yt-dlp a ieșit cu codul ${code}`);
          e.code = code;
          e.killed = child.killed;
          reject(e);
        }
      });
      this._child = child;
    });
  }

  /** Se asigură că yt-dlp există; îl descarcă dacă lipsește. */
  async ensure(onProgress) {
    fs.mkdirSync(this.binDir, { recursive: true });
    if (!fs.existsSync(this.ytdlp)) {
      if (UNPACKED) await this.installUnpacked(onProgress);
      else {
        await downloadFile(YTDLP_URL, this.ytdlp, onProgress);
        if (!IS_WIN) fs.chmodSync(this.ytdlp, 0o755); // programul trebuie marcat ca executabil
      }
    }
    this.version = (await this.run(['--version'])).trim();
    return this.version;
  }

  /** Mac: descarcă arhiva și o despachetează în bin/yt-dlp-mac (înlocuiește varianta veche doar când cea nouă e gata). */
  async installUnpacked(onProgress) {
    const zip = path.join(this.binDir, 'yt-dlp-mac.zip');
    const dir = path.join(this.binDir, 'yt-dlp-mac');
    const tmp = dir + '.nou';
    rmQuiet(tmp);
    await downloadFile(YTDLP_URL, zip, onProgress);
    try {
      // ditto (din macOS) păstrează drepturile de executare și legăturile din arhivă
      const r = spawnSync('/usr/bin/ditto', ['-x', '-k', zip, tmp]);
      if (r.status !== 0) throw new Error('Componenta de descărcare nu s-a putut despacheta.');
      rmQuiet(dir);
      fs.renameSync(tmp, dir);
    } finally {
      fs.rmSync(zip, { force: true });
      rmQuiet(tmp);
    }
    fs.rmSync(path.join(this.binDir, 'yt-dlp'), { force: true }); // varianta veche, dintr-un singur fișier (v1.0.0)
  }

  /** Actualizează yt-dlp la ultima versiune. Întoarce { updated, version }. */
  async update() {
    const before = this.version;
    if (UNPACKED) {
      // versiunea de pe GitHub (ex. „2026.12.12”) e aceeași cu cea afișată de --version
      const tag = await getJson(YTDLP_API).then((j) => j.tag_name, () => null); // fără internet → rămâne versiunea actuală
      if (tag && tag !== before) await this.installUnpacked().catch(() => null);
    } else await this.run(['-U']).catch(() => null); // fără internet → rămâne versiunea actuală
    this.version = (await this.run(['--version'])).trim();
    return { updated: !!before && before !== this.version, version: this.version };
  }

  /** Informațiile clipului (titlu, canal, durată, copertă) și lista formatelor (rămâne în procesul principal). */
  async info(url, { cookies } = {}) {
    const out = await this.run([...this.baseArgs(cookies), '-J', url]);
    const j = JSON.parse(out);
    return {
      id: j.id,
      url: j.webpage_url || url,
      rawTitle: j.title,
      channel: j.channel || j.uploader || '',
      duration: j.duration || 0,
      thumbnail: j.thumbnail || '',
      ...describe(j),
      formats: (j.formats || []).map((f) => ({
        id: String(f.format_id),
        ext: f.ext,
        vcodec: f.vcodec || 'none',
        acodec: f.acodec || 'none',
        height: f.height || 0,
        fps: Math.round(f.fps || 0),
        tbr: f.tbr || 0,
        abr: f.abr || 0,
        channels: f.audio_channels || 2,
        size: f.filesize || f.filesize_approx || 0,
        lang: f.language_preference ?? -1,
        hls: /m3u8/.test(f.protocol || ''),
      })),
    };
  }

  /**
   * O pagină dintr-o filă a canalului: 'videos' (Clipuri), 'shorts' sau 'playlists'.
   * Se cer size + 1 elemente, ca să știm dacă mai urmează („Mai multe”). O filă care lipsește = listă goală.
   * @returns {Promise<{channel: {name, handle, avatar, url}|null, entries: object[], more: boolean}>}
   */
  async channel(base, tab, page = 0, size = 30) {
    const start = page * size + 1;
    let j;
    try {
      j = JSON.parse(await this.run([
        '--encoding', 'utf-8', '--no-warnings', '--js-runtimes', `node:${this.jsRuntime}`,
        '--yes-playlist', '--flat-playlist', '-J', '--playlist-items', `${start}-${start + size}`, `${base}/${tab}`,
      ]));
    } catch (e) {
      if (/does not have an? \w+ tab/i.test(e.message)) return { channel: null, entries: [], more: false };
      throw e;
    }
    if (!j) return { channel: null, entries: [], more: false };
    const thumbs = j.thumbnails || [];
    const avatar = (thumbs.find((x) => x.width && x.width === x.height) || thumbs.find((x) => x.id === 'avatar_uncropped') || {}).url || '';
    const name = j.channel || j.uploader || String(j.title || '').replace(/ - \w+$/, '');
    const raw = (j.entries || []).filter((e) => e && e.id);
    const entries = raw.slice(0, size).map((e, i) => {
      const thumb = ((e.thumbnails || []).slice(-1)[0] || {}).url || '';
      if (tab === 'playlists') {
        return { id: e.id, index: start + i, url: `https://www.youtube.com/playlist?list=${e.id}`, title: e.title || 'Playlist', thumb, available: true };
      }
      return {
        id: e.id,
        index: start + i,
        url: `https://www.youtube.com/watch?v=${e.id}`,
        title: e.title || '',
        channel: name,
        duration: e.duration || 0,
        thumb: tab === 'shorts' ? thumb : `https://i.ytimg.com/vi/${e.id}/mqdefault.jpg`,
        available: !/^\[(private|deleted|unavailable)/i.test(e.title || '') && e.availability !== 'needs_auth' && e.availability !== 'subscriber_only',
        upcoming: e.live_status === 'is_upcoming',
      };
    }).filter((e) => !e.upcoming);
    return {
      channel: { name, handle: j.uploader_id || '', avatar, url: base },
      entries,
      more: raw.length > size,
    };
  }

  /**
   * Lista unui playlist, fără să deschidă fiecare clip (o singură cerere, câteva secunde).
   * Clipurile private sau șterse vin cu available: false.
   */
  async playlist(listId) {
    const out = await this.run([
      '--encoding', 'utf-8', '--no-warnings', '--js-runtimes', `node:${this.jsRuntime}`,
      '--yes-playlist', '--flat-playlist', '-J', `https://www.youtube.com/playlist?list=${listId}`,
    ]);
    const j = JSON.parse(out);
    const entries = (j.entries || []).filter((e) => e && e.id).map((e, i) => {
      const available = !/^\[(private|deleted|unavailable)/i.test(e.title || '') && e.availability !== 'needs_auth' && e.availability !== 'subscriber_only';
      return {
        id: e.id,
        index: i + 1,
        url: `https://www.youtube.com/watch?v=${e.id}`,
        title: e.title || '',
        channel: e.channel || e.uploader || '',
        duration: e.duration || 0,
        thumb: `https://i.ytimg.com/vi/${e.id}/mqdefault.jpg`,
        available,
      };
    });
    return { id: j.id || listId, title: j.title || 'Playlist', channel: j.channel || j.uploader || '', entries };
  }

  /**
   * Descarcă un clip.
   * @param {object} meta     rezultatul lui info()
   * @param {'mp3'|'m4a'|'mp4'} kind
   * @param {string} outDir
   * @param {object} [opts]   { maxHeight } pentru mp4 (0 = cea mai bună), { cookies } pentru conturi conectate,
   *                          { album, track } pentru piesele dintr-un playlist (numele playlistului și poziția)
   * @param {function} [onProgress] ({ phase, part, percent, speed, eta })
   * @returns {Promise<{file: string, existed: boolean}>}
   */
  async download(meta, kind, outDir, opts = {}, onProgress = () => {}) {
    fs.mkdirSync(outDir, { recursive: true });
    const finalFile = path.join(outDir, `${meta.fileBase}.${kind}`);
    if (fs.existsSync(finalFile)) return { file: finalFile, existed: true };

    const plan = planDownload(meta.formats || [], kind, opts);
    const esc = (s) => String(s).replace(/%/g, '%%').replace(/:/g, '\\:');
    const squareCover = ['--ppa', 'ThumbnailsConvertor+ffmpeg_o:-c:v mjpeg -vf "crop=min(iw\\,ih):min(iw\\,ih)"'];
    const args = [
      ...this.baseArgs(opts.cookies),
      '--newline', '--progress', '--quiet',
      '--progress-template',
      'download:GMNP|%(info.format_id)s|%(progress.downloaded_bytes)s|%(progress.total_bytes)s|%(progress.total_bytes_estimate)s|%(progress.speed)s|%(progress.eta)s',
      '--print', 'after_move:GMNF|%(filepath)s',
      '--embed-metadata', '--no-embed-chapters', // fără pistă de capitole: compatibil peste tot
      // „#” în față: altfel un cuvânt simplu (ex. „jawed”) e citit ca nume de câmp
      '--parse-metadata', `#${esc(meta.title)}:#(?P<meta_title>.+)`,
      '--parse-metadata', `#${esc(meta.artist || meta.channel)}:#(?P<meta_artist>.+)`,
      ...(opts.album ? ['--parse-metadata', `#${esc(opts.album)}:#(?P<meta_album>.+)`] : []),
      ...(opts.track ? ['--parse-metadata', `#${opts.track}:#(?P<meta_track>.+)`] : []),
      '--parse-metadata', ':(?P<meta_comment>)',
      '--parse-metadata', ':(?P<meta_description>)',
      '--parse-metadata', ':(?P<meta_synopsis>)',
      '--embed-thumbnail', '--convert-thumbnails', 'jpg',
      '-f', plan.selector,
    ];
    if (kind === 'mp3') {
      args.push('-x', '--audio-format', 'mp3', '--audio-quality', '320K', ...squareCover);
    } else if (kind === 'm4a') {
      if (plan.convert) args.push('-x', '--audio-format', 'm4a', '--audio-quality', '256K');
      args.push(...squareCover);
    } else if (plan.convert) {
      // fără H.264/AAC la sursă: se convertește, ca fișierul să meargă peste tot
      const v = plan.recodeVideo ? 'libx264 -preset veryfast -crf 20 -pix_fmt yuv420p' : 'copy';
      const a = plan.recodeAudio ? 'aac -b:a 192k' : 'copy';
      args.push('--merge-output-format', 'mkv', '--recode-video', 'mp4',
        '--ppa', `VideoConvertor:-c:v ${v} -c:a ${a} -movflags +faststart`);
    } else {
      args.push('--merge-output-format', 'mp4', '--ppa', 'Merger:-movflags +faststart');
    }
    args.push(
      '-P', outDir,
      '-P', 'temp:' + path.join(outDir, '.gmn-temp'),
      '-o', meta.fileBase.replace(/%/g, '%%') + '.%(ext)s',
      meta.url,
    );

    // Progresul total, peste toate fluxurile (la MP4: video, apoi sunetul)
    const expected = Object.fromEntries(plan.parts.map((p) => [p.id, p.size || 0]));
    const got = {};
    let posted = false;
    let file = finalFile;
    try {
      await this.run(args, {
        onLine: (line) => {
          if (line.startsWith('GMNP|')) {
            const [, id, d, t, est, speed, eta] = line.split('|');
            got[id] = Number(d) || 0;
            if (!expected[id]) expected[id] = Number(t) || Number(est) || 0;
            const total = Object.values(expected).reduce((x, y) => x + y, 0);
            const done = Object.values(got).reduce((x, y) => x + y, 0);
            const percent = total ? Math.min(1, done / total) : 0;
            const part = plan.parts.find((p) => p.id === id)?.role || 'audio';
            onProgress({ phase: 'download', part, percent, speed: Number(speed) || 0, eta: Number(eta) || 0 });
            if (!posted && percent >= 0.999) {
              posted = true;
              onProgress({ phase: plan.after, percent: 1 });
            }
          } else if (line.startsWith('GMNF|')) {
            file = line.slice(5).trim();
          }
        },
      });
    } finally {
      rmQuiet(path.join(outDir, '.gmn-temp'));
    }
    return { file, existed: false };
  }

  cancel() {
    cancelAll();
  }
}

// Ultima linie „ERROR: …” din yt-dlp, tradusă unde se poate.
function lastError(stderr) {
  const lines = String(stderr).split(/\r?\n/).filter((l) => /ERROR:/.test(l));
  const raw = (lines.pop() || '').replace(/^.*?ERROR:\s*/, '').replace(/^\[[^\]]+\]\s*\S+:\s*/, '');
  if (!raw) return '';
  if (/private video/i.test(raw)) return 'Clipul este privat.';
  if (/unavailable|not available|does not exist/i.test(raw)) return 'Clipul nu este disponibil.';
  if (/sign in to confirm your age|age-restricted/i.test(raw)) return 'Clipul are restricție de vârstă și nu poate fi descărcat fără cont.';
  if (/sign in to confirm you.?re not a bot/i.test(raw)) return 'YouTube cere confirmarea că nu ești robot. Încearcă din nou peste câteva minute.';
  if (/HTTP Error 404/i.test(raw)) return 'Nu există pe YouTube (linkul e greșit sau a fost șters).';
  if (/unable to download|getaddrinfo|network|timed out|connection/i.test(raw)) return 'Nu există conexiune la internet sau YouTube nu răspunde.';
  if (/is not a valid url|unsupported url/i.test(raw)) return 'Linkul nu pare să fie un clip YouTube.';
  return raw;
}

module.exports = { IS_WIN, EXE, Engine, isYouTubeUrl, playlistId, isPlaylistOnly, channelUrl, describe, cleanTitle, safeFileName, planDownload, downloadFile, track, cancelAll, rmQuiet };
