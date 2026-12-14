// Construiește installerul versiunii curente, îl instalează peste versiunea veche și pornește aplicația.
// Rulare: npm run instaleaza   (după fiecare modificare a aplicației)
'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const { version, build } = require('../package.json');
const installer = path.join(root, 'dist', build.nsis.artifactName.replace('${version}', version).replace('${ext}', 'exe'));

console.log(`1/2 Se construiește installerul v${version}…`);
const b = spawnSync('npm', ['run', 'dist'], { cwd: root, stdio: 'inherit', shell: true });
if (b.status !== 0 || !fs.existsSync(installer)) {
  console.error('Installerul nu a putut fi construit.');
  process.exit(1);
}

// /S = fără întrebări (închide aplicația dacă e deschisă și înlocuiește versiunea veche);
// --force-run = pornește aplicația la final.
console.log(`2/2 Se instalează ${path.basename(installer)} și se pornește aplicația…`);
const i = spawnSync(installer, ['/S', '--force-run'], { stdio: 'inherit' });
if (i.status !== 0) {
  console.error(`Instalarea a eșuat (cod ${i.status}).`);
  process.exit(1);
}
console.log(`Gata: GMN Sound Converter v${version} e instalat și pornit.`);
