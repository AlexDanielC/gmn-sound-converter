// Testează motorul fără interfață: node scripts/test-motor.js [link] [folder-iesire]
// yt-dlp se descarcă în ./bin (ignorat de git).
'use strict';

const path = require('path');
const os = require('os');
const fs = require('fs');
const assert = require('assert');
const { spawnSync } = require('child_process');
const { Engine, describe, planDownload, playlistId, isPlaylistOnly, isYouTubeUrl, channelUrl } = require('../src/engine');

// 1. Numele fișierelor
const cases = [
  [{ title: 'Smiley - Vorbe (Official Video)', channel: 'Smiley' }, 'Smiley - Vorbe'],
  [{ title: 'Inna - Up [Official Music Video]', channel: 'INNA' }, 'Inna - Up'],
  [{ title: 'Hello', channel: 'AdeleVEVO' }, 'Adele - Hello'],
  [{ title: 'Calm Down', artist: 'Rema, Selena Gomez', track: 'Calm Down' }, 'Rema, Selena Gomez - Calm Down'],
  [{ title: 'Song (feat. X) | Album 2024', channel: 'Band - Topic' }, 'Band - Song (feat. X)'],
  [{ title: 'AC/DC - Back In Black (Official 4K Video)', channel: 'AC/DC' }, 'AC-DC - Back In Black'],
  [{ title: 'Big Buck Bunny 60fps 4K - Official Blender Foundation Short Film', channel: 'Blender', categories: ['Film & Animation'] },
    'Big Buck Bunny - Official Blender Foundation Short Film'],
  [{ title: 'Cum faci cozonac pufos 🍞 #reteta #shorts', channel: 'Bucătăria Mea', categories: ['Howto & Style'] }, 'Cum faci cozonac pufos'],
  [{ title: 'Carmen de la Sălciua-Program de Bihor-Nuntă 2026 🤠🎻🎺💃💖🌺', channel: 'Kreative Empire', categories: ['Music'] },
    'Kreative Empire - Carmen de la Sălciua-Program de Bihor-Nuntă 2026'],
  [{ title: 'Inna - Flashbacks (Official Video) | 4K', channel: 'INNA', categories: ['Music'] }, 'Inna - Flashbacks'],
];
for (const [info, expected] of cases) assert.strictEqual(describe(info).fileBase, expected, info.title);
console.log('✓ numele fișierelor');

// 1b. Numele fișierelor de pe Instagram (date inventate)
const { fileNames, audioName, isInstagramUrl } = require('../src/engine-instagram');
const ig = (o) => ({ username: 'contul.demo', sub: 'post', date: '2026-12-14 18:17:09', description: '', ...o });
assert.deepStrictEqual(fileNames([ig({ description: 'Repetiții pentru concertul de vineri 🎻🎺 #live @prieten' })]),
  ['contul.demo - Repetiții pentru concertul de vineri']);
assert.deepStrictEqual(fileNames([ig({ description: '🔥🔥' })]), ['contul.demo - 14.12.2026']);
assert.deepStrictEqual(fileNames([ig({ description: 'Seara' }), ig({ description: 'Seara' })]),
  ['contul.demo - Seara (1)', 'contul.demo - Seara (2)']);
assert.deepStrictEqual(fileNames([ig({ sub: 'stories' })]), ['contul.demo - story 14.12.2026']);
assert.deepStrictEqual(fileNames([ig({ sub: 'highlights', highlight: 'Turneu ✈️' })]), ['contul.demo - Turneu 14.12.2026']);
assert.strictEqual(fileNames([ig({ description: 'un text foarte lung care continuă mult peste limita de șaizeci de caractere a numelui' })])[0],
  'contul.demo - un text foarte lung care continuă mult peste limita de');
assert.strictEqual(audioName(ig({ audioArtist: 'Inna', audioTitle: 'Up' }), 'x').fileBase, 'Inna - Up');
assert.strictEqual(audioName(ig({ audioArtist: 'contul.demo', audioTitle: 'Original audio' }), 'contul.demo - Seara').fileBase, 'contul.demo - Seara');
for (const u of ['https://www.instagram.com/p/AbC_1-x/', 'instagram.com/reel/AbC123/', 'https://www.instagram.com/contul.demo/reel/AbC/',
  'https://www.instagram.com/stories/contul.demo/123/', 'https://www.instagram.com/stories/highlights/123/']) assert.ok(isInstagramUrl(u), u);
assert.ok(!isInstagramUrl('https://www.instagram.com/contul.demo/'));
console.log('✓ numele fișierelor de pe Instagram');

// 1c. TikTok: linkuri, melodia postărilor cu poze în afara numerotării, „sunet original”
const { isTikTokUrl } = require('../src/engine-tiktok');
for (const u of ['https://www.tiktok.com/@contul.demo/video/7659741738269117698', 'tiktok.com/@contul_demo_/photo/7240568259186019630',
  'https://vm.tiktok.com/ZMabc123/', 'https://www.tiktok.com/t/ZTabc123/']) assert.ok(isTikTokUrl(u), u);
assert.ok(!isTikTokUrl('https://www.tiktok.com/@contul.demo'));
assert.deepStrictEqual(fileNames([ig({ description: 'Vara' }), ig({ description: 'Vara' }), ig({ description: 'Vara', kind: 'audio' })]),
  ['contul.demo - Vara (1)', 'contul.demo - Vara (2)', 'contul.demo - Vara']);
assert.strictEqual(audioName(ig({ audioArtist: 'Cineva', audioTitle: 'sonido original' }), 'contul.demo - Vara').fileBase, 'contul.demo - Vara');
console.log('✓ TikTok: linkuri și nume');

// 2. Alegerea formatelor (lista reală, prescurtată, de la „Big Buck Bunny 4K”)
const F = (id, vcodec, acodec, height, fps, size, extra = {}) =>
  ({ id, vcodec, acodec, height, fps, tbr: size / 10, abr: extra.abr || 0, size, lang: -1, hls: !!extra.hls, channels: extra.ch || 2 });
const bbb = [
  F('139', 'none', 'mp4a.40.5', 0, 0, 4e6, { abr: 48 }),
  F('140-drc', 'none', 'mp4a.40.2', 0, 0, 10e6, { abr: 129 }),
  F('140', 'none', 'mp4a.40.2', 0, 0, 10e6, { abr: 129 }),
  F('251', 'none', 'opus', 0, 0, 10e6, { abr: 128 }),
  F('258', 'none', 'mp4a.40.2', 0, 0, 30e6, { abr: 384, ch: 6 }),
  F('134', 'avc1.4D401E', 'none', 360, 30, 20e6),
  F('135', 'avc1.4D401F', 'none', 480, 30, 32e6),
  F('311', 'avc1.4D4020', 'none', 720, 60, 0, { hls: true }),
  F('298', 'avc1.4D4020', 'none', 720, 60, 160e6),
  F('299', 'avc1.64002A', 'none', 1080, 60, 282e6),
  F('303', 'vp9', 'none', 1080, 60, 261e6),
  F('400', 'av01.0.12M.08', 'none', 1440, 60, 326e6),
  F('315', 'vp9', 'none', 2160, 60, 1469e6),
];
let p = planDownload(bbb, 'mp4', { maxHeight: 0 });
assert.deepStrictEqual([p.selector, p.height, p.convert], ['299+140', 1080, false], 'maxim = 1080p H.264, nu 4K VP9');
assert.strictEqual(planDownload(bbb, 'mp4', { maxHeight: 720 }).selector, '298+140', '720p: fluxul https, nu HLS');
assert.strictEqual(planDownload(bbb, 'mp4', { maxHeight: 480 }).selector, '135+140');
assert.strictEqual(planDownload(bbb, 'mp4', { maxHeight: 240 }).selector, '134+140', 'sub minim → cel mai mic disponibil');
assert.strictEqual(planDownload(bbb, 'm4a').selector, '140', 'M4A: AAC stereo, fără „drc” și fără 5.1');
const noAvc = bbb.filter((f) => !f.vcodec.startsWith('avc1'));
p = planDownload(noAvc, 'mp4', { maxHeight: 1080 });
assert.deepStrictEqual([p.selector, p.recodeVideo, p.recodeAudio], ['303+140', true, false], 'fără H.264 → conversie');
console.log('✓ alegerea formatelor (maxim, rezoluții, M4A, conversia când lipsește H.264)');

// 1d. Playlisturi: ce linkuri se pot citi
{
  const PL = 'PLav47HAVZMjkgw-ueySUvvq1aynJ4s7ry';
  assert.strictEqual(playlistId(`https://www.youtube.com/playlist?list=${PL}`), PL);
  assert.strictEqual(playlistId(`https://www.youtube.com/watch?v=p6ESaby2KDA&list=${PL}&index=1`), PL);
  assert.strictEqual(playlistId(`https://music.youtube.com/watch?v=p6ESaby2KDA&list=${PL}`), PL);
  assert.strictEqual(playlistId('https://www.youtube.com/watch?v=aqz-KE-bpKQ&list=RDaqz-KE-bpKQ'), '', 'Mix-urile nu se pot citi');
  assert.strictEqual(playlistId('https://www.youtube.com/playlist?list=WL'), '');
  assert.strictEqual(playlistId('https://www.youtube.com/watch?v=jNQXAC9IVRw'), '');
  assert.ok(isPlaylistOnly(`https://www.youtube.com/playlist?list=${PL}`));
  assert.ok(!isPlaylistOnly(`https://www.youtube.com/watch?v=p6ESaby2KDA&list=${PL}`));
  assert.ok(isYouTubeUrl(`https://www.youtube.com/playlist?list=${PL}`));
  console.log('✓ linkurile de playlist (inclusiv Mix-urile, care nu se pot citi)');
  assert.strictEqual(channelUrl('youtube.com/@BlenderStudio'), 'https://www.youtube.com/@BlenderStudio');
  assert.strictEqual(channelUrl('https://www.youtube.com/@BlenderStudio/shorts?si=x'), 'https://www.youtube.com/@BlenderStudio');
  assert.strictEqual(channelUrl('https://m.youtube.com/channel/UCz75RVbH8q2jdBJ4SnwuZZQ/videos'), 'https://www.youtube.com/channel/UCz75RVbH8q2jdBJ4SnwuZZQ');
  assert.strictEqual(channelUrl('https://www.youtube.com/watch?v=jNQXAC9IVRw'), '');
  assert.strictEqual(channelUrl(`https://www.youtube.com/playlist?list=${PL}`), '');
  console.log('✓ linkurile de canal');
}

// 3. Descărcări reale
const ffmpeg = require('ffmpeg-static');
function probe(file) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8' });
  const s = r.stderr;
  return {
    video: (s.match(/Video: (\w+)[^\n]*?(\d{3,4})x(\d{3,4})/) || []).slice(1).join(' '),
    audio: (s.match(/Audio: (\w+)[^\n]*?(\d+) kb\/s/) || []).slice(1).join(' '),
    cover: /attached pic/.test(s),
    title: (s.match(/^\s+title\s+: (.+)$/m) || [])[1],
    album: (s.match(/^\s+album\s+: (.+)$/m) || [])[1],
    track: (s.match(/^\s+track\s+: (.+)$/m) || [])[1],
  };
}

(async () => {
  const url = process.argv[2] || 'https://www.youtube.com/watch?v=jNQXAC9IVRw';
  const outDir = process.argv[3] || fs.mkdtempSync(path.join(os.tmpdir(), 'gmn-test-motor-'));
  const engine = new Engine({
    binDir: path.join(__dirname, '..', 'bin'),
    ffmpegPath: ffmpeg,
    jsRuntime: process.execPath,
  });
  console.log('yt-dlp', await engine.ensure());
  const pl = await engine.playlist('PLav47HAVZMjkgw-ueySUvvq1aynJ4s7ry');
  assert.ok(pl.title && pl.entries.length >= 5 && pl.entries[0].id && pl.entries[0].index === 1, 'lista playlistului');
  console.log(`✓ playlist: „${pl.title}” · ${pl.entries.length} clipuri · ${pl.channel}`);
  // canalul: filele Clipuri (pe pagini), Shorts, Playlisturi; o filă care lipsește = listă goală
  const base = 'https://www.youtube.com/@BlenderStudio';
  const v0 = await engine.channel(base, 'videos', 0, 5);
  const v1 = await engine.channel(base, 'videos', 1, 5);
  assert.ok(v0.channel.name && v0.channel.avatar && v0.entries.length === 5 && v0.more, 'fila Clipuri a canalului');
  assert.ok(v1.entries[0].index === 6 && v1.entries[0].id !== v0.entries[0].id, 'a doua pagină a canalului');
  const sh = await engine.channel(base, 'shorts', 0, 3);
  assert.ok(sh.entries.length && sh.entries[0].thumb, 'fila Shorts');
  const pls = await engine.channel(base, 'playlists', 0, 3);
  assert.ok(pls.entries.length && /playlist\?list=/.test(pls.entries[0].url), 'fila Playlisturi');
  const none = await engine.channel('https://www.youtube.com/@Blender', 'shorts', 0, 3);
  assert.ok(!none.entries.length && !none.more, 'canal fără Shorts');
  console.log(`✓ canal: „${v0.channel.name}” ${v0.channel.handle} · clipuri, pagina 2, shorts, ${pls.entries.length} playlisturi, filă lipsă`);
  const meta = await engine.info(url);
  console.log('clip:', meta.fileBase, '|', meta.duration + 's');

  const runs = [
    ['mp3', { album: 'Playlist de test', track: 3 }, meta],
    ['m4a', {}, meta],
    ['mp4', { maxHeight: 0 }, meta],
    // conversia: ascundem fluxurile H.264, ca la clipurile care nu le au
    ['mp4', { maxHeight: 0 }, { ...meta, fileBase: meta.fileBase + ' (conversie)', formats: meta.formats.filter((f) => !/^avc1/.test(f.vcodec)) }],
  ];
  for (const [kind, opts, m] of runs) {
    const phases = new Set();
    const res = await engine.download(m, kind, outDir, opts, (e) => phases.add(e.phase === 'download' ? `download:${e.part}` : e.phase));
    const info = probe(res.file);
    console.log(`✓ ${kind}${m !== meta ? ' (conversie)' : ''}: ${path.basename(res.file)} | video ${info.video || '-'} | audio ${info.audio} | copertă ${info.cover} | titlu „${info.title}” | etape ${[...phases].join(', ')}`);
    assert.ok(fs.existsSync(res.file));
    assert.ok(info.cover, 'coperta lipsește');
    assert.ok(phases.has(kind === 'mp3' ? 'convert' : kind === 'm4a' ? 'finish' : m !== meta ? 'recode' : 'merge'), 'etapa de după descărcare lipsește');
    if (kind === 'mp3') {
      assert.match(info.audio, /^mp3 320/);
      assert.strictEqual(info.album, 'Playlist de test', 'albumul (numele playlistului)');
      assert.strictEqual(info.track, '3', 'numărul piesei din playlist');
    }
    if (kind === 'm4a') assert.match(info.audio, /^aac/);
    if (kind === 'mp4') {
      assert.match(info.video, /^h264/);
      assert.match(info.audio, /^aac/);
    }
  }
  console.log('Fișierele de test:', outDir);
})().catch((e) => {
  console.error('EROARE:', e.message);
  process.exit(1);
});
