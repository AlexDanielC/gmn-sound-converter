// Testează coada de descărcări (fără internet): ordinea, anularea, istoricul, „Ai mai descărcat…”.
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Queue, youtubeKey } = require('../src/coada');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gmn-coada-')), 'istoric.json');

(async () => {
  // o „descărcare” falsă care durează 50 ms și se poate opri
  let stop = null;
  const order = [];
  const make = () => new Queue({
    historyFile: file,
    cancel: () => stop && stop(),
    run: (job, update) => new Promise((resolve, reject) => {
      order.push(job.title);
      update({ progress: { stage: 'download', percent: 0.5 } });
      const t = setTimeout(() => resolve({ file: `C:\\x\\${job.title}.mp3`, folder: 'audio' }), 50);
      stop = () => {
        clearTimeout(t);
        reject(new Error('oprit'));
      };
    }),
  });

  // 1. pe rând, în ordinea adăugării; a doua e anulată din așteptare, a treia în timp ce rulează
  let q = make();
  const a = q.add({ title: 'A', format: 'mp3', keys: [youtubeKey('https://youtu.be/aaaaaaaaaaa')] });
  const b = q.add({ title: 'B', format: 'mp3', keys: ['yt:bbbbbbbbbbb'] });
  const c = q.add({ title: 'C', format: 'mp3', keys: ['yt:ccccccccccc'] });
  assert.strictEqual(a.state, 'running');
  assert.strictEqual(b.state, 'waiting');
  q.cancel(b.id);
  assert.strictEqual(b.state, 'canceled');
  await wait(80); // A gata, C rulează
  assert.strictEqual(a.state, 'done');
  assert.strictEqual(c.state, 'running');
  q.cancel(c.id);
  await wait(20);
  assert.strictEqual(c.state, 'canceled');
  assert.deepStrictEqual(order, ['A', 'C']);
  assert.strictEqual(q.history.length, 1);
  console.log('✓ coada: pe rând, anulare în așteptare și în curs');

  // 2. același clip din alt link → informare (nu blochează); istoricul rămâne după repornire
  q = make();
  assert.strictEqual(q.history[0].title, 'A');
  const again = q.add({ title: 'A din nou', format: 'mp4', keys: [youtubeKey('https://www.youtube.com/watch?v=aaaaaaaaaaa&t=5')] });
  assert.ok(again.dup && again.dup.date && again.dup.format === 'mp3', 'informarea „Ai mai descărcat…”');
  const twice = q.add({ title: 'A a treia oară', format: 'mp3', keys: ['yt:aaaaaaaaaaa'] });
  assert.ok(twice.dup && twice.dup.inQueue, 'e deja în coadă');
  await wait(150);
  assert.strictEqual(again.state, 'done');
  assert.strictEqual(twice.state, 'done');
  q.clearHistory();
  assert.strictEqual(make().history.length, 0);
  console.log('✓ coada: „Ai mai descărcat…”, istoricul ținut minte și golit');

  // playlistul: un singur card; în istoric intră piesele, nu playlistul
  const p = new Queue({
    historyFile: file,
    run: async (job) => {
      for (const id of ['p1', 'p2']) p.remember({ id: `${job.id}-${id}`, group: job.id, state: 'done', keys: [`yt:${id}`], doneAt: Date.now() });
      return { count: 2 };
    },
  });
  const pl = p.add({ type: 'playlist', noHistory: true, keys: ['yt:p1', 'yt:p2'] });
  await wait(20);
  assert.strictEqual(pl.state, 'done');
  assert.deepStrictEqual(p.history.map((h) => h.group), [pl.id, pl.id]);
  assert.ok(p.findPrevious(['yt:p2']).date, 'piesa din playlist apare la „Ai mai descărcat…”');
  console.log('✓ coada: playlistul e un singur card, piesele intră separat în istoric');
  fs.rmSync(path.dirname(file), { recursive: true, force: true });
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
