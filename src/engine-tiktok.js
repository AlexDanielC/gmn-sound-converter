// Motorul pentru TikTok – fără cont (conținutul public se vede liber).
// gallery-dl citește postarea sau profilul (clipuri, poze, melodia postărilor cu poze);
// clipurile se descarcă prin yt-dlp, fără watermark, la cea mai mare rezoluție, apoi se convertesc
// în H.264 dacă vin în H.265 (care nu merge peste tot). Pozele și melodia se descarcă direct.
// Partea comună (descărcarea directă, MP3-ul, numele fișierelor) vine din motorul Instagram.
'use strict';

const fs = require('fs');
const path = require('path');
const { Instagram, runProcess, translate } = require('./engine-instagram');
const { rmQuiet } = require('./engine');

// Linkuri acceptate: clipuri și postări cu poze (cu sau fără @cont), linkuri scurte vm./vt./t/.
const TT_RE = /^(https?:\/\/)?((www|m)\.)?tiktok\.com\/(@[\w.-]+\/(video|photo)\/\d+|t\/\w+)|^(https?:\/\/)?(vm|vt)\.tiktok\.com\/\w+/i;
const isTikTokUrl = (text) => TT_RE.test(String(text || '').trim());
const isAvc = (f) => /^(avc|h264)/i.test(f.vcodec || '');

class TikTok extends Instagram {
  async gdl(url, extra = []) {
    const out = await runProcess(this.exe, [...this.pre, '--config-ignore', '--simulate', '-j', ...extra, url], this.env).catch((e) => {
      throw new Error(translateTT('', e.message));
    });
    try {
      return JSON.parse(out);
    } catch {
      throw new Error('TikTok nu a răspuns cum trebuie. Încearcă din nou.');
    }
  }

  /** Elementele unei postări sau ale unei pagini de profil (ca la Instagram). */
  async list(url, cookies, { extra = [], allowEmpty = false } = {}) {
    const msgs = await this.gdl(url, extra);
    const items = [];
    const seen = new Set();
    for (const m of msgs) {
      if (m[0] === -1) throw new Error(translateTT(m[1]?.error, m[1]?.message));
      if (m[0] !== 3) continue;
      const [, link, o] = m;
      if (seen.has(link)) continue;
      seen.add(link);
      const ext = String(o.extension || '').toLowerCase();
      const kind = ext === 'mp4' ? 'video' : ext === 'mp3' ? 'audio' : 'photo';
      const user = (o.author && o.author.uniqueId) || o.user || '';
      const photoPost = o.post_type === 'image' || !!o.imagePost;
      const music = o.music || {};
      items.push({
        platform: 'tiktok',
        kind,
        url: kind === 'video' ? '' : String(link), // clipurile au nevoie de yt-dlp (adresa directă cere bilet)
        ext: kind === 'photo' ? (ext === 'jpeg' ? 'jpg' : ext || 'jpg') : ext,
        num: o.num || 1,
        username: user,
        fullname: (o.author && o.author.nickname) || '',
        description: o.desc || '',
        date: o.date || '',
        sub: 'post',
        postId: String(o.id || ''),
        mediaId: `${o.id}:${o.num || 0}`,
        postUrl: `https://www.tiktok.com/@${user}/${photoPost ? 'photo' : 'video'}/${o.id}`,
        thumb: kind === 'video'
          ? (o.video && (o.video.cover || o.video.originCover)) || ''
          : kind === 'audio' ? music.coverLarge || '' : String(link),
        duration: (o.video && o.video.duration) || 0,
        audioArtist: music.authorName || '',
        audioTitle: music.title || '',
      });
    }
    if (!items.length && !allowEmpty) throw new Error('Nu am găsit nimic de descărcat în acest link.');
    // miniatura postărilor cu poze = prima poză; a melodiei = coperta ei sau prima poză
    const firstPhoto = {};
    for (const it of items) if (it.kind === 'photo' && !firstPhoto[it.postId]) firstPhoto[it.postId] = it.url;
    for (const it of items) if (it.kind === 'audio' && !it.thumb) it.thumb = firstPhoto[it.postId] || '';
    return items;
  }

  /** Profilul: { username, fullName, pic, isPrivate, posts (necunoscut la TikTok), hasStories }. */
  async profile(username) {
    const msgs = await this.gdl(`https://www.tiktok.com/@${username}/avatar`);
    let o = null;
    let file = ''; // fișierul pozei de profil, la mărimea originală
    for (const m of msgs) {
      if (m[0] === 3 && !file) file = String(m[1]);
      if (m[0] === -1) {
        if (/NotFound/i.test(m[1]?.error)) throw new Error(`Contul @${username} nu există pe TikTok.`);
        throw new Error(translateTT(m[1]?.error, m[1]?.message));
      }
      const last = m[m.length - 1];
      if (last && typeof last === 'object' && (last.uniqueId || last.nickname)) o = last;
    }
    if (!o) throw new Error(`Contul @${username} nu există pe TikTok.`);
    return {
      username: o.uniqueId || username,
      fullName: o.nickname || '',
      pic: file || o.avatarLarger || o.avatarMedium || '',
      isPrivate: !!o.privateAccount,
      posts: 0,
      hasStories: false,
    };
  }

  /** Postările profilului, câte `per` pe pagină. */
  section(username, which, page, cookies, per = 12) {
    return this.list(`https://www.tiktok.com/@${username}/posts`, null, {
      extra: ['--post-range', `${page * per + 1}-${(page + 1) * per}`],
      allowEmpty: true,
    });
  }

  /**
   * Adresa unui clip pentru previzualizare (H.264, merge direct în aplicație) + ce trebuie trimis odată cu ea.
   * @returns {{ url, headers: { 'User-Agent', Referer, Cookie } }}
   */
  async playable(it) {
    const tmp = path.join(this.binDir, `tt-play-${Date.now()}.txt`);
    try {
      const out = await this.engine.run([...this.engine.baseArgs(), '--cookies', tmp, '-J', it.postUrl]);
      const j = JSON.parse(out);
      const fmts = (j.formats || []).filter((f) => f.url && f.vcodec && f.vcodec !== 'none' && f.acodec && f.acodec !== 'none');
      const best = fmts.filter(isAvc).sort((a, b) => (b.height || 0) - (a.height || 0) || (b.tbr || 0) - (a.tbr || 0))[0] ||
        fmts.sort((a, b) => (b.height || 0) - (a.height || 0))[0];
      if (!best) throw new Error('Clipul nu poate fi redat.');
      const cookie = fs.existsSync(tmp)
        ? fs.readFileSync(tmp, 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t'))
          .filter((c) => c.length >= 7 && /tiktok\.com$/.test(c[0])).map((c) => `${c[5]}=${c[6]}`).join('; ')
        : '';
      const h = { ...(j.http_headers || {}), ...(best.http_headers || {}) };
      return { url: best.url, headers: { 'User-Agent': h['User-Agent'] || '', Referer: 'https://www.tiktok.com/', Cookie: cookie } };
    } finally {
      fs.rmSync(tmp, { force: true });
    }
  }

  // Clipul: cel mai mare format; H.265 → H.264 (compatibil peste tot), sunetul rămâne neatins.
  async saveVideo(it, name, dir, cookies, step) {
    const file = path.join(dir, `${name}.mp4`);
    if (fs.existsSync(file)) return { file, kind: 'video', existed: true };
    const meta = await this.engine.info(it.postUrl);
    const full = meta.formats.filter((f) => f.vcodec !== 'none' && f.acodec !== 'none' && f.height > 0);
    const best = full.sort((a, b) => (b.height - a.height) || (isAvc(b) - isAvc(a)) || (b.tbr - a.tbr))[0];
    if (!best) throw new Error('Clipul nu a putut fi descărcat.');
    const tmp = path.join(dir, '.gmn-temp');
    fs.mkdirSync(tmp, { recursive: true });
    try {
      const src = path.join(tmp, `tt-${Date.now()}.mp4`);
      await this.engine.run([
        ...this.engine.baseArgs(),
        '--newline', '--progress', '--quiet',
        '--progress-template', 'download:GMNP|%(progress.downloaded_bytes)s|%(progress.total_bytes)s|%(progress.total_bytes_estimate)s',
        '-f', best.id, '-o', src, it.postUrl,
      ], {
        onLine: (line) => {
          if (!line.startsWith('GMNP|')) return;
          const [, d, t, est] = line.split('|');
          const total = Number(t) || Number(est) || 0;
          if (total) step('download', Math.min(1, (Number(d) || 0) / total));
        },
      });
      if (isAvc(best)) {
        fs.renameSync(src, file);
      } else {
        step('recode', 1);
        const out = path.join(tmp, 'out.mp4');
        await runProcess(this.ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-i', src,
          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', out], process.env)
          .catch(() => {
            throw new Error('Clipul nu a putut fi convertit într-un format compatibil.');
          });
        fs.renameSync(out, file);
      }
      return { file, kind: 'video', existed: false };
    } finally {
      rmQuiet(tmp);
    }
  }

  // Sunetul: melodia postărilor cu poze vine direct; la clipuri, yt-dlp → MP3 320 cu copertă.
  async saveAudio(it, name, dir, step) {
    if (it.kind === 'audio') return super.saveAudio(it, name, dir, step);
    const { audioName } = require('./engine-instagram');
    const n = audioName(it, name);
    const file = path.join(dir, `${n.fileBase}.mp3`);
    if (fs.existsSync(file)) return { file, kind: 'audio', existed: true };
    const meta = await this.engine.info(it.postUrl);
    Object.assign(meta, { fileBase: n.fileBase, title: n.title, artist: n.artist, channel: it.username });
    const r = await this.engine.download(meta, 'mp3', dir, {}, (p) => step(p.phase, p.phase === 'download' ? p.percent : 1));
    return { file: r.file, kind: 'audio', existed: false };
  }
}

function translateTT(type, message) {
  const t = `${type} ${message}`;
  if (/NotFound|404|not found|could not be found|unavailable/i.test(t)) return 'Postarea nu există, a fost ștearsă sau contul este privat.';
  if (/private/i.test(t)) return 'Contul este privat.';
  return translate(type, message).replace(/Instagram/g, 'TikTok');
}

module.exports = { TikTok, isTikTokUrl };
