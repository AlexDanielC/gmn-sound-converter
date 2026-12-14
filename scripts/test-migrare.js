// Testează mutarea de la vechiul nume, în foldere temporare: node scripts/test-migrare.js
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { migrateProfile, migrateFolders, OLD_NAME, NEW_NAME } = require('../src/migrare');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gmn-migrare-'));
const appData = path.join(tmp, 'AppData');
const desktop = path.join(tmp, 'Desktop');

// Profilul vechi: setări + yt-dlp
const oldDir = path.join(appData, OLD_NAME);
const newDir = path.join(appData, NEW_NAME);
fs.mkdirSync(path.join(oldDir, 'bin'), { recursive: true });
fs.writeFileSync(path.join(oldDir, 'setari.json'), '{"theme":"light"}');
fs.writeFileSync(path.join(oldDir, 'bin', 'yt-dlp.exe'), 'exe');
assert.strictEqual(migrateProfile(oldDir, newDir), true);
assert.strictEqual(fs.readFileSync(path.join(newDir, 'setari.json'), 'utf8'), '{"theme":"light"}');
assert.ok(fs.existsSync(path.join(newDir, 'bin', 'yt-dlp.exe')));
assert.strictEqual(migrateProfile(oldDir, newDir), false, 'a doua oară nu mai copiază');
console.log('✓ setările și yt-dlp sunt copiate o singură dată');

// Folderul de pe Desktop, cu o piesă în el
const oldAudio = path.join(desktop, OLD_NAME, 'Audio');
fs.mkdirSync(oldAudio, { recursive: true });
fs.writeFileSync(path.join(oldAudio, 'piesa.mp3'), 'mp3');
const custom = path.join(tmp, 'Muzica mea');
const res = migrateFolders({ audio: oldAudio, video: path.join(desktop, OLD_NAME, 'Video'), photo: custom }, desktop);
assert.strictEqual(res.audio, path.join(desktop, NEW_NAME, 'Audio'));
assert.strictEqual(res.video, path.join(desktop, NEW_NAME, 'Video'));
assert.strictEqual(res.photo, custom, 'un folder ales de utilizator rămâne neatins');
assert.ok(fs.existsSync(path.join(desktop, NEW_NAME, 'Audio', 'piesa.mp3')), 'piesa e mutată odată cu folderul');
assert.ok(!fs.existsSync(path.join(desktop, OLD_NAME)));
console.log('✓ folderul de pe Desktop e redenumit, cu tot cu fișiere; folderele alese de utilizator rămân');

// Ambele foldere există (ca atunci când redenumirea e blocată): fișierele se mută unul câte unul
fs.mkdirSync(path.join(desktop, OLD_NAME, 'Audio'), { recursive: true });
fs.writeFileSync(path.join(desktop, OLD_NAME, 'Audio', 'alta.mp3'), 'mp3');
const both = { audio: path.join(desktop, OLD_NAME, 'Audio') };
assert.strictEqual(migrateFolders(both, desktop).audio, path.join(desktop, NEW_NAME, 'Audio'));
assert.ok(fs.existsSync(path.join(desktop, NEW_NAME, 'Audio', 'alta.mp3')));
assert.ok(!fs.existsSync(path.join(desktop, OLD_NAME)), 'folderul vechi, rămas gol, e șters');
console.log('✓ când folderul nou există deja, fișierele se mută unul câte unul');

// Un fișier cu același nume în ambele: nu se suprascrie nimic, setările rămân pe folderul vechi
fs.mkdirSync(path.join(desktop, OLD_NAME, 'Audio'), { recursive: true });
fs.writeFileSync(path.join(desktop, OLD_NAME, 'Audio', 'piesa.mp3'), 'alta versiune');
assert.deepStrictEqual(migrateFolders(both, desktop), both);
assert.strictEqual(fs.readFileSync(path.join(desktop, NEW_NAME, 'Audio', 'piesa.mp3'), 'utf8'), 'mp3');
console.log('✓ un fișier cu același nume nu e suprascris; setările rămân pe folderul vechi');

fs.rmSync(tmp, { recursive: true, force: true });
