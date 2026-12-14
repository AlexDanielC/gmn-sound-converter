// Motorul aplicației: yt-dlp (extragerea fluxurilor) + ffmpeg (conversie, copertă, etichete).
// Nu depinde de Electron, ca să poată fi testat și din Node simplu (scripts/test-motor.js).
'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');
const { spawn } = require('child_process');

const YTDLP_URL = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe';

// Linkuri YouTube acceptate: youtube.com/watch, youtu.be, shorts, music.youtube.com, live, embed.
const YT_RE = /^(https?:\/\/)?((www|m|music)\.)?(youtube\.com\/(watch\?|shorts\/|live\/|embed\/)|youtu\.be\/)\S+/i;
function isYouTubeUrl(text) {
  return YT_RE.test(String(text || '').trim());
}

// ---------- Numele fișierului: „Artist - Titlu” ----------
const NOISE_RE = /\s*[(\[][^)\]]*\b(official|oficial|video|videoclip|audio|lyrics?|versuri|visuali[sz]er|hd|hq|4k|m\/v|mv)\b[^)\]]*[)\]]/gi;

function cleanTitle(s) {
  return String(s || '')
    .replace(NOISE_RE, '')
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

/** Din informațiile yt-dlp scoate { artist, title, fileBase }. */
function describe(info) {
  let artist = info.artist || info.creator || '';
  let title = info.track || '';
  if (artist && title) {
    artist = artist.split(/\s*,\s*/).slice(0, 3).join(', ');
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
    https
      .get(url, { headers: { 'User-Agent': 'GMNSound-YT-Converter' } }, (res) => {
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
        res.on('data', (chunk) => {
          got += chunk.length;
          if (onProgress && total) onProgress(got / total);
        });
        res.pipe(out);
        out.on('finish', () => out.close(() => {
          fs.renameSync(tmp, dest);
          resolve();
        }));
        out.on('error', reject);
        res.on('error', reject);
      })
      .on('error', reject);
  });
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
    this.ytdlp = path.join(binDir, 'yt-dlp.exe');
    this.ffmpegPath = ffmpegPath;
    this.jsRuntime = jsRuntime;
    this.env = { ...process.env, ...jsRuntimeEnv, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' };
    this.version = null;
    this.current = null; // procesul de descărcare în curs
  }

  baseArgs() {
    return [
      '--encoding', 'utf-8',
      '--no-warnings',
      '--no-playlist',
      '--ffmpeg-location', this.ffmpegPath,
      '--js-runtimes', `node:${this.jsRuntime}`,
    ];
  }

  run(args, { onLine } = {}) {
    return new Promise((resolve, reject) => {
      const child = spawn(this.ytdlp, args, { env: this.env, windowsHide: true });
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
      await downloadFile(YTDLP_URL, this.ytdlp, onProgress);
    }
    this.version = (await this.run(['--version'])).trim();
    return this.version;
  }

  /** Actualizează yt-dlp la ultima versiune. Întoarce { updated, version }. */
  async update() {
    const before = this.version;
    await this.run(['-U']).catch(() => null); // fără internet → rămâne versiunea actuală
    this.version = (await this.run(['--version'])).trim();
    return { updated: !!before && before !== this.version, version: this.version };
  }

  /** Informațiile clipului (titlu, canal, durată, copertă). */
  async info(url) {
    const out = await this.run([...this.baseArgs(), '-J', url]);
    const j = JSON.parse(out);
    return {
      id: j.id,
      url: j.webpage_url || url,
      rawTitle: j.title,
      channel: j.channel || j.uploader || '',
      duration: j.duration || 0,
      thumbnail: j.thumbnail || '',
      ...describe(j),
    };
  }

  /**
   * Descarcă audio ca MP3 320 kbps, cu copertă pătrată și etichete Artist/Titlu.
   * @returns {Promise<{file: string, existed: boolean}>}
   */
  async downloadMp3(meta, outDir, onProgress = () => {}) {
    fs.mkdirSync(outDir, { recursive: true });
    const finalFile = path.join(outDir, meta.fileBase + '.mp3');
    if (fs.existsSync(finalFile)) return { file: finalFile, existed: true };

    const esc = (s) => String(s).replace(/%/g, '%%').replace(/:/g, '\\:');
    const args = [
      ...this.baseArgs(),
      '--newline', '--progress', '--quiet',
      '--progress-template',
      'download:GMNP|%(progress.downloaded_bytes)s|%(progress.total_bytes)s|%(progress.total_bytes_estimate)s|%(progress.speed)s|%(progress.eta)s',
      '--print', 'after_move:GMNF|%(filepath)s',
      '-f', 'bestaudio/best',
      '-x', '--audio-format', 'mp3', '--audio-quality', '320K',
      '--embed-metadata',
      // „#” în față: altfel un cuvânt simplu (ex. „jawed”) e citit ca nume de câmp
      '--parse-metadata', `#${esc(meta.title)}:#(?P<meta_title>.+)`,
      '--parse-metadata', `#${esc(meta.artist || meta.channel)}:#(?P<meta_artist>.+)`,
      '--parse-metadata', ':(?P<meta_comment>)',
      '--parse-metadata', ':(?P<meta_description>)',
      '--parse-metadata', ':(?P<meta_synopsis>)',
      '--embed-thumbnail', '--convert-thumbnails', 'jpg',
      // copertă pătrată (decupată din centrul miniaturii 16:9)
      '--ppa', 'ThumbnailsConvertor+ffmpeg_o:-c:v mjpeg -vf "crop=min(iw\\,ih):min(iw\\,ih)"',
      '-P', outDir,
      '-P', 'temp:' + path.join(outDir, '.gmn-temp'),
      '-o', meta.fileBase.replace(/%/g, '%%') + '.%(ext)s',
      meta.url,
    ];

    let file = finalFile;
    let phase = 'download';
    try {
      await this.run(args, {
      onLine: (line) => {
        if (line.startsWith('GMNP|')) {
          const [, got, total, est, speed, eta] = line.split('|').map(Number);
          const t = total || est || 0;
          const pct = t ? Math.min(1, got / t) : 0;
          onProgress({ phase: 'download', percent: pct, speed: speed || 0, eta: eta || 0 });
          if (pct >= 1 && phase === 'download') {
            phase = 'convert';
            onProgress({ phase: 'convert', percent: 1 });
          }
        } else if (line.startsWith('GMNF|')) {
          file = line.slice(5).trim();
        }
      },
      });
    } finally {
      fs.rmSync(path.join(outDir, '.gmn-temp'), { recursive: true, force: true });
    }
    return { file, existed: false };
  }

  cancel() {
    if (this._child && !this._child.killed) this._child.kill();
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
  if (/unable to download|getaddrinfo|network|timed out|connection/i.test(raw)) return 'Nu există conexiune la internet sau YouTube nu răspunde.';
  if (/is not a valid url|unsupported url/i.test(raw)) return 'Linkul nu pare să fie un clip YouTube.';
  return raw;
}

module.exports = { Engine, isYouTubeUrl, describe, cleanTitle, safeFileName };
