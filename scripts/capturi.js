// Reface capturile interfeței: node scripts/capturi.js [folder-extra ...]
// Le salvează în docs/capturi/ (pentru ghid) și, opțional, în alte foldere (ex. capturile pentru clip).
'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const electron = require('electron');

const root = path.join(__dirname, '..');
const out = path.join(root, 'docs', 'capturi');
const states = ['gol', 'link', 'descarcare', 'coada', 'gata', 'video', 'playlist-link', 'playlist', 'playlist-coada', 'canal', 'instagram', 'previzualizare', 'profil', 'tiktok', 'ghid', 'gol@dark', 'gata@dark', 'profil@dark', 'canal@dark'];
const fileOf = (s) => (s.includes('@') ? s.replace('@', '-') : s) + '.png';

const r = spawnSync(electron, [root], {
  stdio: 'inherit',
  env: { ...process.env, GMN_CAPTURE: out, GMN_CAPTURE_STATES: states.join(',') },
});
if (r.status !== 0) process.exit(r.status || 1);

for (const extra of process.argv.slice(2)) {
  fs.mkdirSync(extra, { recursive: true });
  for (const s of states) fs.copyFileSync(path.join(out, fileOf(s)), path.join(extra, fileOf(s)));
  console.log('copiate în', extra);
}
