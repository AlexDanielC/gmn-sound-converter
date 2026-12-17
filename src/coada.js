// Coada de descărcări: rulează pe rând, una câte una; se poate anula; ține minte ultimele descărcări (istoricul).
// Nu depinde de Electron (se testează din Node: scripts/test-coada.js).
'use strict';

const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');

const HISTORY_LIMIT = 200;
// Ce se păstrează din fiecare descărcare reușită (fără progres și alte detalii de moment)
const KEEP = ['id', 'group', 'state', 'keys', 'platform', 'format', 'url', 'title', 'channel', 'duration', 'choice', 'thumb', 'summary', 'file', 'folder', 'count', 'existed', 'doneAt'];

class Queue extends EventEmitter {
  /**
   * @param {object} o
   * @param {function} o.run       async (job, update) => rezultat; update(patch) schimbă cardul
   * @param {function} o.cancel    oprește tot ce rulează acum (procese, descărcări)
   * @param {string}   [o.historyFile] unde se ține istoricul (lipsă = doar în memorie)
   */
  constructor({ run, cancel, historyFile }) {
    super();
    this.runJob = run;
    this.cancelRunning = cancel || (() => {});
    this.historyFile = historyFile;
    this.jobs = []; // în așteptare, în curs și terminate în sesiunea asta (inclusiv erorile)
    this.running = null;
    this.nextId = Date.now();
    this.history = [];
    try {
      this.history = JSON.parse(fs.readFileSync(historyFile, 'utf8')).slice(0, HISTORY_LIMIT);
    } catch {}
  }

  /** Adaugă o descărcare. job: { platform, format, url?, ids?, keys[], title?, thumb?, ... }. Rezultat: cardul. */
  add(job) {
    const j = { ...job, id: String(this.nextId++), state: 'waiting', addedAt: Date.now(), dup: this.findPrevious(job.keys, null) };
    this.jobs.push(j);
    this.emit('update', j);
    this.pump();
    return j;
  }

  /**
   * Ultima descărcare cu aceeași piesă / postare (din istoric sau din coada de acum), pentru informarea
   * „Ai mai descărcat…”. Nu blochează nimic.
   */
  findPrevious(keys, exceptId) {
    if (!keys || !keys.length) return null;
    const hit = (k) => k && k.some((x) => keys.includes(x));
    const live = this.jobs.find((j) => j.id !== exceptId && ['waiting', 'running'].includes(j.state) && hit(j.keys));
    if (live) return { inQueue: true, format: live.format };
    const h = this.history.find((x) => x.id !== exceptId && hit(x.keys));
    return h ? { date: h.doneAt, format: h.format } : null;
  }

  /** Anulează: din așteptare se scoate; cea în curs se oprește (fișierele pe jumătate se șterg). */
  cancel(id) {
    const j = this.jobs.find((x) => x.id === id);
    if (!j) return;
    if (j.state === 'waiting') {
      this.jobs = this.jobs.filter((x) => x !== j);
      j.state = 'canceled';
      this.emit('update', j);
    } else if (j.state === 'running') {
      j.canceling = true;
      this.cancelRunning();
    } else {
      // card terminat sau cu eroare: doar dispare din listă (istoricul rămâne)
      this.jobs = this.jobs.filter((x) => x !== j);
      j.state = 'removed';
      this.emit('update', j);
    }
  }

  cancelAll() {
    for (const j of [...this.jobs]) if (j.state === 'waiting') this.cancel(j.id);
    if (this.running) this.cancel(this.running.id);
  }

  async pump() {
    if (this.running) return;
    const j = this.jobs.find((x) => x.state === 'waiting');
    if (!j) {
      this.emit('idle');
      return;
    }
    this.running = j;
    j.state = 'running';
    j.progress = { stage: 'info' };
    this.emit('update', j);
    const update = (patch) => {
      if (j.canceling) return;
      Object.assign(j, patch);
      this.emit('update', j);
    };
    try {
      const res = await this.runJob(j, update);
      if (j.canceling) throw new Error('Anulat');
      Object.assign(j, res, { state: 'done', doneAt: Date.now(), progress: null });
      if (!j.noHistory) this.remember(j); // playlist: în istoric intră piesele, una câte una
    } catch (e) {
      if (j.canceling) {
        j.state = 'canceled';
        this.jobs = this.jobs.filter((x) => x !== j);
      } else {
        j.state = 'error';
        j.error = e.message || 'A apărut o eroare.';
      }
      j.progress = null;
    }
    this.running = null;
    this.emit('update', j);
    this.pump();
  }

  /** Ține minte o descărcare reușită (și piesele dintr-un playlist, cu group = id-ul playlistului). */
  remember(j) {
    const entry = Object.fromEntries(KEEP.filter((k) => j[k] !== undefined).map((k) => [k, j[k]]));
    this.history = [entry, ...this.history.filter((h) => h.id !== j.id)].slice(0, HISTORY_LIMIT);
    this.save();
  }

  /** Actualizează o intrare din istoric (ex. miniatura micșorată, gata mai târziu). */
  patchHistory(id, patch) {
    const h = this.history.find((x) => x.id === id);
    if (!h) return;
    Object.assign(h, patch);
    this.save();
  }

  clearHistory() {
    this.history = [];
    this.save();
  }

  save() {
    if (!this.historyFile) return;
    try {
      fs.mkdirSync(path.dirname(this.historyFile), { recursive: true });
      fs.writeFileSync(this.historyFile, JSON.stringify(this.history));
    } catch {}
  }

  /** Tot ce trebuie pentru listă: coada de acum + istoricul. */
  snapshot() {
    return { jobs: this.jobs, history: this.history };
  }
}

// ---------- Cheile pentru „Ai mai descărcat…” ----------
/** Cheia unui link YouTube: id-ul clipului (același clip din linkuri diferite = aceeași cheie). */
function youtubeKey(url) {
  const m = String(url).match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([\w-]{11})/);
  return m ? `yt:${m[1]}` : `url:${String(url).trim()}`;
}

module.exports = { Queue, youtubeKey, HISTORY_LIMIT };
