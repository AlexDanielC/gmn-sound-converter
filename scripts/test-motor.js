// Testează motorul fără interfață: node scripts/test-motor.js [link] [folder-iesire]
// yt-dlp se descarcă în ./bin (ignorat de git).
'use strict';

const path = require('path');
const os = require('os');
const { Engine, describe } = require('../src/engine');

// 1. Numele fișierelor
const cases = [
  [{ title: 'Smiley - Vorbe (Official Video)', channel: 'Smiley' }, 'Smiley - Vorbe'],
  [{ title: 'Inna - Up [Official Music Video]', channel: 'INNA' }, 'Inna - Up'],
  [{ title: 'Hello', channel: 'AdeleVEVO' }, 'Adele - Hello'],
  [{ title: 'Calm Down', artist: 'Rema, Selena Gomez', track: 'Calm Down' }, 'Rema, Selena Gomez - Calm Down'],
  [{ title: 'Song (feat. X) | Album 2024', channel: 'Band - Topic' }, 'Band - Song (feat. X)'],
  [{ title: 'AC/DC - Back In Black (Official 4K Video)', channel: 'AC/DC' }, 'AC-DC - Back In Black'],
];
let ok = true;
for (const [info, expected] of cases) {
  const got = describe(info).fileBase;
  const pass = got === expected;
  ok = ok && pass;
  console.log(`${pass ? '✓' : '✗'} ${info.title}  →  ${got}${pass ? '' : `   (așteptat: ${expected})`}`);
}

// 2. O descărcare reală
(async () => {
  const url = process.argv[2] || 'https://www.youtube.com/watch?v=jNQXAC9IVRw';
  const outDir = process.argv[3] || path.join(os.tmpdir(), 'gmn-test-motor');
  const engine = new Engine({
    binDir: path.join(__dirname, '..', 'bin'),
    ffmpegPath: require('ffmpeg-static'),
    jsRuntime: process.execPath,
  });
  console.log('\nyt-dlp', await engine.ensure());
  const meta = await engine.info(url);
  console.log('Info:', meta.fileBase, '|', meta.channel, '|', meta.duration + 's');
  let last = -1;
  const res = await engine.downloadMp3(meta, outDir, (p) => {
    const pct = Math.round(p.percent * 100);
    if (p.phase === 'convert') console.log('… conversie MP3');
    else if (pct >= last + 25) { last = pct; console.log(`… ${pct}%`); }
  });
  console.log(res.existed ? 'Există deja:' : 'Gata:', res.file);
  process.exit(ok ? 0 : 1);
})().catch((e) => {
  console.error('EROARE:', e.message);
  process.exit(1);
});
