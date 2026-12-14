// Mutarea de la vechiul nume („GMNSound YT Converter”, v0.1–v0.2) la „GMN Sound Converter”.
// Funcții pure (primesc căile), ca să poată fi testate fără Electron: scripts/test-migrare.js.
'use strict';

const fs = require('fs');
const path = require('path');

const OLD_NAME = 'GMNSound YT Converter';
const NEW_NAME = 'GMN Sound Converter';

/** Copiază setările și yt-dlp din profilul vechi în cel nou, dacă cel nou e încă gol. */
function migrateProfile(oldDir, newDir) {
  if (path.resolve(oldDir) === path.resolve(newDir) || !fs.existsSync(oldDir)) return false;
  if (fs.existsSync(path.join(newDir, 'setari.json'))) return false;
  fs.mkdirSync(path.join(newDir, 'bin'), { recursive: true });
  for (const f of ['setari.json', path.join('bin', 'yt-dlp.exe'), path.join('bin', 'yt-dlp')]) {
    const src = path.join(oldDir, f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(newDir, f));
  }
  return true;
}

/**
 * Folderul de pe Desktop: „GMNSound YT Converter” → „GMN Sound Converter”.
 * Întâi se încearcă redenumirea întregului folder. Dacă Windows nu o permite (ex. folderul e deschis în Explorer),
 * fișierele se mută unul câte unul. Dacă rămâne ceva nemutat (ex. un fișier cu același nume există deja),
 * setările rămân pe folderul vechi, ca nimic să nu se piardă; se reîncearcă la următoarea pornire.
 */
function migrateFolders(folders, desktop) {
  const oldRoot = path.join(desktop, OLD_NAME);
  const newRoot = path.join(desktop, NEW_NAME);
  const usesOld = Object.values(folders).some((d) => isInside(d, oldRoot));
  if (!usesOld) return folders;
  if (fs.existsSync(oldRoot)) {
    if (!fs.existsSync(newRoot)) {
      try {
        fs.renameSync(oldRoot, newRoot);
      } catch {}
    }
    if (fs.existsSync(oldRoot)) {
      const allMoved = moveTree(oldRoot, newRoot);
      try {
        fs.rmdirSync(oldRoot); // doar dacă a rămas gol
      } catch {}
      if (!allMoved) return folders;
    }
  }
  return Object.fromEntries(Object.entries(folders).map(([k, d]) =>
    [k, isInside(d, oldRoot) ? path.join(newRoot, path.relative(oldRoot, d)) : d]));
}

/** Mută conținutul lui src în dst, fișier cu fișier. Întoarce true dacă s-a mutat tot. */
function moveTree(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  let ok = true;
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const a = path.join(src, e.name);
    const b = path.join(dst, e.name);
    try {
      if (e.isDirectory()) {
        if (moveTree(a, b)) {
          try {
            fs.rmdirSync(a); // un folder gol care nu poate fi șters (ex. deschis) nu contează
          } catch {}
        } else ok = false;
      } else if (fs.existsSync(b)) {
        ok = false; // nu suprascriem nimic
      } else {
        fs.renameSync(a, b);
      }
    } catch {
      ok = false;
    }
  }
  return ok;
}

function isInside(p, root) {
  const r = path.relative(path.resolve(root), path.resolve(p));
  return r === '' || (!r.startsWith('..') && !path.isAbsolute(r));
}

module.exports = { migrateProfile, migrateFolders, OLD_NAME, NEW_NAME };
