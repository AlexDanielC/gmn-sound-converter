// Componenta pentru Instagram și TikTok (gallery-dl): se instalează, cât durează pornirea ei,
// și o citire reală de pe TikTok (contul public oficial). Pe Mac rulează prin Python-ul propriu al aplicației.
// node scripts/test-galerie.js
'use strict';

const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { Engine } = require('../src/engine');
const { TikTok } = require('../src/engine-tiktok');

(async () => {
  const binDir = path.join(__dirname, '..', 'bin');
  const ffmpegPath = require('ffmpeg-static');
  const engine = new Engine({ binDir, ffmpegPath, jsRuntime: process.execPath });
  const tt = new TikTok({ binDir, ffmpegPath, engine });
  let t = Date.now();
  await tt.ensure({ force: true });
  console.log(`✓ componenta e instalată (${((Date.now() - t) / 1000).toFixed(1)} s) · ${tt.exe}`);
  for (let i = 1; i <= 3; i++) {
    t = Date.now();
    const r = spawnSync(tt.exe, [...tt.pre, '--version'], { env: tt.env, encoding: 'utf8' });
    assert.strictEqual(r.status, 0, r.stderr);
    console.log(`✓ pornirea ${i}: ${((Date.now() - t) / 1000).toFixed(2)} s · gallery-dl ${r.stdout.trim()}`);
  }
  t = Date.now();
  const p = await tt.profile('tiktok');
  assert.ok(p.username, 'profilul');
  console.log(`✓ TikTok: @${p.username} citit în ${((Date.now() - t) / 1000).toFixed(1)} s`);
})().catch((e) => {
  console.error('EROARE:', e.message);
  process.exit(1);
});
