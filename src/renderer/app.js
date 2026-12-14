// Interfața: câmpul de link, butonul MP3, progresul și starea motorului.
'use strict';

const $ = (id) => document.getElementById(id);
const api = window.gmn;
const YT_RE = /^(https?:\/\/)?((www|m|music)\.)?(youtube\.com\/(watch\?|shorts\/|live\/|embed\/)|youtu\.be\/)\S+/i;

const ui = {
  form: $('linkForm'), url: $('url'), paste: $('paste'), mp3: $('mp3'), note: $('note'),
  job: $('job'), thumb: $('jobThumb'), title: $('jobTitle'), meta: $('jobMeta'), bar: $('jobBar'),
  status: $('jobStatus'), actions: $('jobActions'), showFile: $('showFile'), openFolder: $('openFolder'),
  dest: $('dest'), destText: $('destText'), engine: $('engine'), engineText: $('engineText'),
};

let lastFile = null;
let working = false;

// ---------- Formatări ----------
const fmtDuration = (s) => {
  s = Math.round(s || 0);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
};
const fmtSpeed = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB/s` : `${Math.round(b / 1024)} KB/s`);
const fmtEta = (s) => (s >= 60 ? `~${Math.ceil(s / 60)} min` : `~${Math.max(1, Math.round(s))} s`);
const shortPath = (p) => p.split(/[\\/]/).slice(-3).join(' › ');

// ---------- Mesaje discrete ----------
function note(text, isError = false) {
  ui.note.textContent = text || '';
  ui.note.classList.toggle('err', !!isError);
  ui.form.classList.toggle('bad', !!isError && !working);
}

// ---------- Motorul ----------
function showEngine(s) {
  ui.engine.className = 'engine';
  if (s.state === 'ready') {
    ui.engine.classList.add('ready');
    ui.engineText.textContent = s.updated ? `Motor actualizat · ${s.version}` : `Motor la zi · ${s.version}`;
  } else if (s.state === 'installing') {
    ui.engine.classList.add('busy');
    ui.engineText.textContent = `Se instalează motorul… ${Math.round((s.progress || 0) * 100)}%`;
  } else if (s.state === 'updating') {
    ui.engine.classList.add('busy');
    ui.engineText.textContent = 'Se caută actualizări pentru motor…';
  } else if (s.state === 'error') {
    ui.engine.classList.add('error');
    ui.engineText.textContent = s.message;
  } else {
    ui.engine.classList.add('busy');
    ui.engineText.textContent = 'Se pregătește motorul…';
  }
}

// ---------- Descărcarea ----------
function setWorking(on) {
  working = on;
  ui.mp3.disabled = on;
}

function showJob(m) {
  const j = ui.job;
  switch (m.stage) {
    case 'info':
      j.hidden = false;
      j.className = 'job';
      ui.thumb.removeAttribute('src');
      ui.title.textContent = 'Se citesc detaliile clipului…';
      ui.meta.textContent = '';
      ui.bar.parentElement.classList.add('indeterminate');
      ui.bar.style.width = '';
      ui.status.textContent = 'Un moment…';
      ui.actions.hidden = true;
      break;
    case 'meta':
      ui.title.textContent = m.meta.fileBase;
      ui.meta.textContent = `${m.meta.channel} · ${fmtDuration(m.meta.duration)} · MP3 320 kbps`;
      if (m.meta.thumbnail) ui.thumb.src = m.meta.thumbnail;
      ui.status.textContent = 'Începe descărcarea…';
      break;
    case 'download':
      ui.bar.parentElement.classList.remove('indeterminate');
      ui.bar.style.width = `${Math.round(m.percent * 100)}%`;
      ui.status.textContent = `Se descarcă… ${Math.round(m.percent * 100)}%` +
        (m.speed ? ` · ${fmtSpeed(m.speed)}` : '') + (m.eta ? ` · ${fmtEta(m.eta)}` : '');
      break;
    case 'convert':
      ui.bar.parentElement.classList.add('indeterminate');
      ui.status.textContent = 'Se convertește în MP3 320 kbps și se adaugă coperta…';
      break;
    case 'done':
      lastFile = m.file;
      j.className = 'job done';
      ui.bar.parentElement.classList.remove('indeterminate');
      ui.bar.style.width = '100%';
      ui.status.textContent = m.existed ? '✓ Piesa era deja în folder' : '✓ Gata – salvată în folderul Audio';
      ui.actions.hidden = false;
      break;
    case 'error':
      j.hidden = false;
      j.className = 'job error';
      ui.bar.parentElement.classList.remove('indeterminate');
      ui.bar.style.width = '100%';
      if (ui.title.textContent === 'Se citesc detaliile clipului…') ui.title.textContent = 'Descărcarea nu a reușit';
      ui.status.textContent = m.message;
      ui.actions.hidden = true;
      break;
  }
}

async function startMp3() {
  if (working) return;
  const url = ui.url.value.trim();
  if (!url) {
    note('Lipește mai întâi un link YouTube.', true);
    ui.url.focus();
    return;
  }
  if (!YT_RE.test(url)) {
    note('Linkul nu pare să fie un clip YouTube.', true);
    return;
  }
  note('');
  setWorking(true);
  const res = await api.downloadMp3(url);
  setWorking(false);
  if (res.ok) {
    ui.url.value = '';
    ui.url.focus();
  }
}

// ---------- Evenimente ----------
ui.form.addEventListener('submit', (e) => {
  e.preventDefault();
  startMp3();
});
ui.mp3.addEventListener('click', startMp3);
ui.url.addEventListener('input', () => note(''));
ui.paste.addEventListener('click', async () => {
  const text = (await api.readClipboard()).trim();
  if (!text) return note('Nu ai nimic copiat. Copiază linkul din YouTube și apasă din nou.', true);
  ui.url.value = text;
  if (YT_RE.test(text)) note('Link YouTube lipit. Alege formatul.');
  else note('Textul copiat nu pare să fie un link YouTube.', true);
});
ui.openFolder.addEventListener('click', () => api.openFolder('audio'));
ui.dest.addEventListener('click', () => api.openFolder('audio'));
ui.showFile.addEventListener('click', () => lastFile && api.showFile(lastFile));

api.onEngine(showEngine);
api.onJob(showJob);

(async () => {
  const s = await api.getState();
  ui.destText.textContent = shortPath(s.settings.audioDir);
  showEngine(s.engine);
  ui.url.focus();
})();

// ---------- Stări demonstrative pentru capturile ghidului (doar în modul de capturi) ----------
if (api.captureMode) {
  document.body.classList.add('capture');
  const demo = {
    meta: {
      fileBase: 'jawed - Me at the zoo', channel: 'jawed', duration: 19,
      thumbnail: 'https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg',
    },
  };
  window.gmnDemo = (state) => {
    showEngine({ state: 'ready', version: '2026.12.12' });
    ui.job.hidden = true;
    note('');
    ui.url.value = '';
    ui.url.blur();
    if (state === 'gol') return;
    ui.url.value = 'https://www.youtube.com/watch?v=jNQXAC9IVRw';
    if (state === 'link') return note('Link YouTube lipit. Alege formatul.');
    showJob({ stage: 'info' });
    showJob({ stage: 'meta', meta: demo.meta });
    if (state === 'descarcare') {
      setWorking(true);
      return showJob({ stage: 'download', percent: 0.62, speed: 3.4 * 1048576, eta: 4 });
    }
    setWorking(false);
    ui.url.value = '';
    showJob({ stage: 'done', file: '' });
  };
}
