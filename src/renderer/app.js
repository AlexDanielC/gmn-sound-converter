// Interfața: platformele, câmpul de link, formatele, folderul, progresul și tema.
'use strict';

const $ = (id) => document.getElementById(id);
const api = window.gmn;

// ---------- Platformele și formatele ----------
// kind = folderul în care ajunge fișierul (audio / video / photo); ready = funcționează deja.
const ICONS = {
  youtube: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24"><path d="M14 3.5v11.2a3.8 3.8 0 1 1-3.8-3.8"/><path d="M14 3.5c.5 2.6 2.3 4.3 5 4.6"/></svg>',
  instagram: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7v.01"/></svg>',
};
const PLATFORMS = {
  youtube: {
    name: 'YouTube',
    ready: true,
    re: /^(https?:\/\/)?((www|m|music)\.)?(youtube\.com\/(watch\?|shorts\/|live\/|embed\/)|youtu\.be\/)\S+/i,
    placeholder: 'Lipește aici linkul clipului de pe YouTube',
    formats: [
      { id: 'mp3', kind: 'audio', name: 'Audio MP3', sub: '320 kbps, cu copertă și titlu', ready: true },
      { id: 'mp4', kind: 'video', name: 'Video MP4', sub: 'merge pe orice telefon, TV sau calculator', ready: true, quality: true },
      { id: 'original', kind: 'audio', name: 'Audio original', sub: 'M4A, sunetul de pe YouTube fără conversie', ready: true },
    ],
  },
  instagram: {
    name: 'Instagram',
    ready: true,
    re: /^(https?:\/\/)?(www\.)?(instagram\.com|instagr\.am)\/\S+/i,
    placeholder: 'Lipește aici linkul de pe Instagram',
    formats: [
      { id: 'post', kind: 'video', kinds: ['video', 'photo'], name: 'Postarea întreagă', sub: 'clipuri, poze, carusele și story', ready: true },
      { id: 'audio', kind: 'audio', name: 'Doar sunetul', sub: 'MP3 320 kbps, cu copertă', ready: true },
    ],
  },
  tiktok: {
    name: 'TikTok',
    re: /^(https?:\/\/)?((www|m|vm|vt)\.)?tiktok\.com\/\S+/i,
    placeholder: 'Lipește aici linkul de pe TikTok',
    formats: [
      { id: 'video', kind: 'video', name: 'Video', sub: 'fără watermark' },
      { id: 'photo', kind: 'photo', name: 'Poze', sub: 'din postările cu imagini' },
      { id: 'audio', kind: 'audio', name: 'Doar sunetul', sub: 'MP3' },
    ],
  },
};
// Calitatea video: „Maximă” = cea mai bună calitate care merge peste tot (pe YouTube, de obicei 1080p).
const QUALITIES = [['max', 'Maximă'], ['1080', '1080p'], ['720', '720p'], ['480', '480p'], ['360', '360p']];
const KIND_LABEL = { audio: 'Salvează muzica în', video: 'Salvează clipurile în', photo: 'Salvează pozele în' };

const ui = {
  platforms: $('platforms'), form: $('linkForm'), url: $('url'), paste: $('paste'), go: $('go'), note: $('note'),
  formats: $('formats'), unavailable: $('unavailable'), unavailableText: $('unavailableText'),
  destLabel: $('destLabel'), destRows: $('destRows'), destHint: $('destHint'),
  job: $('job'), thumb: $('jobThumb'), title: $('jobTitle'), meta: $('jobMeta'), bar: $('jobBar'),
  status: $('jobStatus'), actions: $('jobActions'), play: $('play'), showFile: $('showFile'),
  guideBtn: $('guideBtn'), guide: $('guide'), guideBody: $('guideBody'), guideClose: $('guideClose'),
  quality: $('quality'), qualityChips: $('qualityChips'),
  account: $('account'), accountText: $('accountText'), accountBtn: $('accountBtn'),
  version: $('version'), engine: $('engine'), engineText: $('engineText'),
};

let state = { settings: null, platform: 'youtube' };
let lastFile = null;
let lastKind = 'audio';
let jobFormat = 'mp3';
let working = false;

// ---------- Formatări ----------
const fmtDuration = (s) => {
  s = Math.round(s || 0);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
};
const fmtSpeed = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB/s` : `${Math.round(b / 1024)} KB/s`);
const fmtSize = (b) => (b >= 1e9 ? `~${(b / 1e9).toFixed(1).replace('.', ',')} GB` : `~${Math.max(1, Math.round(b / 1e6))} MB`);
const fmtEta = (s) => (s >= 60 ? `~${Math.ceil(s / 60)} min` : `~${Math.max(1, Math.round(s))} s`);
const shortPath = (p) => p.split(/[\\/]/).filter(Boolean).slice(-3).join('  ›  ');

// ---------- Tema ----------
function showTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll('[data-theme-btn]').forEach((b) => b.classList.toggle('on', b.dataset.themeBtn === theme));
}
document.querySelectorAll('[data-theme-btn]').forEach((b) =>
  b.addEventListener('click', async () => {
    showTheme(b.dataset.themeBtn);
    state.settings = await api.setPref('theme', b.dataset.themeBtn);
  }));

// ---------- Platforme, formate, folder ----------
const platform = () => PLATFORMS[state.platform];
const currentFormat = () => {
  const p = platform();
  return p.formats.find((f) => f.id === state.settings.formats[state.platform]) || p.formats[0];
};

function renderPlatforms() {
  ui.platforms.innerHTML = '';
  for (const [id, p] of Object.entries(PLATFORMS)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tab' + (id === state.platform ? ' on' : '');
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', id === state.platform);
    b.innerHTML = ICONS[id] + `<span>${p.name}</span>` + (p.ready ? '' : '<span class="tag">în curând</span>');
    b.addEventListener('click', () => selectPlatform(id, true));
    ui.platforms.appendChild(b);
  }
}

function renderFormats() {
  const p = platform();
  const cur = currentFormat();
  ui.formats.innerHTML = '';
  ui.formats.style.gridTemplateColumns = `repeat(${p.formats.length}, 1fr)`;
  for (const f of p.formats) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'format' + (f.id === cur.id ? ' on' : '');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', f.id === cur.id);
    b.disabled = !p.ready;
    const soon = p.ready && !f.ready ? '<span class="soon">în curând</span>' : '';
    b.innerHTML = `<span class="f-name">${f.name}</span><span class="f-sub">${f.sub}</span>${soon}`;
    b.addEventListener('click', () => selectFormat(f.id));
    ui.formats.appendChild(b);
  }
  renderQuality();
  renderAccount();
  ui.unavailable.hidden = p.ready;
  ui.unavailableText.textContent =
    `${p.name} este indisponibil momentan – vine într-o versiune următoare.`;
  ui.url.placeholder = p.placeholder;
  renderDest();
}

function renderQuality() {
  const show = platform().ready && !!currentFormat().quality;
  ui.quality.hidden = !show;
  if (!show) return;
  ui.qualityChips.innerHTML = '';
  for (const [id, label] of QUALITIES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (id === (state.settings.quality || 'max') ? ' on' : '');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', b.classList.contains('on'));
    b.textContent = label;
    b.addEventListener('click', async () => {
      state.settings.quality = id;
      renderQuality();
      state.settings = await api.setPref('quality', id);
    });
    ui.qualityChips.appendChild(b);
  }
}

// ---------- Contul de Instagram (conectarea se face o singură dată) ----------
let igAccount = { connected: false };
let igBusy = false;
function renderAccount() {
  const show = state.platform === 'instagram';
  ui.account.hidden = !show;
  if (!show) return;
  ui.account.classList.toggle('off', !igAccount.connected);
  ui.accountBtn.disabled = igBusy;
  if (igBusy) {
    ui.accountText.textContent = 'Conectează-te în fereastra Instagram care s-a deschis…';
    ui.accountBtn.textContent = 'Se așteaptă…';
  } else if (igAccount.connected) {
    ui.accountText.innerHTML = 'Conectat la Instagram' + (igAccount.username ? ' ca <b></b>' : '');
    if (igAccount.username) ui.accountText.querySelector('b').textContent = '@' + igAccount.username;
    ui.accountBtn.textContent = 'Deconectează';
  } else {
    ui.accountText.textContent = 'Instagram cere un cont pentru descărcări. Conectarea se face o singură dată.';
    ui.accountBtn.textContent = 'Conectează-te';
  }
}
ui.accountBtn.addEventListener('click', async () => {
  if (igBusy) return;
  if (igAccount.connected) {
    igAccount = await api.igLogout();
  } else {
    igBusy = true;
    renderAccount();
    try {
      igAccount = await api.igLogin();
    } finally {
      igBusy = false;
    }
  }
  renderAccount();
});

// Unde se salvează: un rând pe tip de fișier (la „Postarea întreagă” de pe Instagram: clipuri și poze).
const KIND_SHORT = { audio: 'Muzica', video: 'Clipurile', photo: 'Pozele' };
function renderDest() {
  const f = currentFormat();
  const kinds = f.kinds || [f.kind];
  ui.destLabel.textContent = kinds.length > 1 ? 'Salvează în' : KIND_LABEL[f.kind];
  ui.destRows.innerHTML = '';
  for (const kind of kinds) {
    const row = document.createElement('div');
    row.className = 'dest';
    row.innerHTML = '<svg class="dest-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5h6l2 2h10v10H3z"/></svg>' +
      (kinds.length > 1 ? `<span class="dest-kind">${KIND_SHORT[kind]}</span>` : '') +
      '<button type="button" class="dest-path"></button><button type="button" class="ghost">Schimbă folderul</button>';
    const [pathBtn, change] = row.querySelectorAll('button');
    pathBtn.textContent = shortPath(state.settings.folders[kind]);
    pathBtn.title = `${state.settings.folders[kind]}\nClic ca să deschizi folderul`;
    pathBtn.addEventListener('click', () => api.openFolder(kind));
    change.addEventListener('click', async () => {
      state.settings = await api.chooseFolder(kind);
      renderDest();
    });
    ui.destRows.appendChild(row);
  }
  ui.destHint.hidden = state.settings.folderChosen;
}

async function selectPlatform(id, save) {
  if (state.platform === id) return;
  state.platform = id;
  renderPlatforms();
  renderFormats();
  if (save) state.settings = await api.setPref('platform', id);
}

async function selectFormat(id) {
  state.settings.formats[state.platform] = id;
  renderFormats();
  state.settings = await api.setPref('format', { platform: state.platform, format: id });
}


// ---------- Câmpul de link: „Lipește” când e gol, săgeata „Descarcă” când are text ----------
function detectPlatform(text) {
  return Object.keys(PLATFORMS).find((id) => PLATFORMS[id].re.test(text.trim())) || null;
}

function onLinkChanged() {
  const text = ui.url.value.trim();
  ui.paste.hidden = !!text;
  ui.go.hidden = !text;
  note('');
  const found = detectPlatform(text);
  if (found && found !== state.platform) selectPlatform(found, true);
  if (found && !PLATFORMS[found].ready) note(`Linkurile de pe ${PLATFORMS[found].name} vor funcționa într-o versiune următoare.`);
}

function note(text, isError = false) {
  ui.note.textContent = text || '';
  ui.note.classList.toggle('err', !!isError);
  ui.form.classList.toggle('bad', !!isError && !working);
}

ui.url.addEventListener('input', onLinkChanged);
ui.paste.addEventListener('click', async () => {
  const text = (await api.readClipboard()).trim();
  if (!text) return note('Nu ai nimic copiat. Copiază linkul și apasă din nou „Lipește”.', true);
  ui.url.value = text;
  onLinkChanged();
  if (!detectPlatform(text)) note('Textul copiat nu pare să fie un link de pe YouTube, TikTok sau Instagram.', true);
  ui.url.focus();
});

// ---------- Componenta de descărcare (yt-dlp) ----------
let engineHideTimer;
function showEngine(s) {
  clearTimeout(engineHideTimer);
  ui.engine.className = 'engine';
  ui.engine.title = 'Componenta de descărcare (yt-dlp) se actualizează singură la fiecare pornire, ' +
    'ca descărcarea să meargă și când YouTube își schimbă site-ul.' + (s.version ? `\nVersiunea ${s.version}` : '');
  let text = '';
  if (s.state === 'installing') text = `Prima pornire: se instalează componenta de descărcare… ${Math.round((s.progress || 0) * 100)}%`;
  else if (s.state === 'updating') text = 'Se verifică actualizările componentei de descărcare…';
  else if (s.state === 'error') {
    ui.engine.classList.add('error');
    text = 'Componenta de descărcare nu s-a putut pregăti. Verifică internetul și repornește aplicația.';
  } else if (s.state === 'ready' && s.updated) {
    ui.engine.classList.add('ok');
    text = 'Componenta de descărcare a fost actualizată';
    engineHideTimer = setTimeout(() => (ui.engine.hidden = true), 8000);
  }
  ui.engineText.textContent = text;
  ui.engine.hidden = !text; // când totul e în regulă, nu afișăm nimic
}

// ---------- Descărcarea ----------
function setWorking(on) {
  working = on;
  ui.go.disabled = on;
}

function showJob(m) {
  const j = ui.job;
  switch (m.stage) {
    case 'info':
      j.hidden = false;
      j.className = 'job';
      ui.thumb.removeAttribute('src');
      ui.title.textContent = 'Se citesc detaliile…';
      ui.meta.textContent = '';
      ui.bar.parentElement.classList.add('indeterminate');
      ui.bar.style.width = '';
      ui.status.textContent = 'Un moment…';
      ui.actions.hidden = true;
      break;
    case 'meta': {
      const c = m.choice || {};
      let what = 'MP3 320 kbps';
      if (m.format === 'mp4') what = 'MP4' + (c.height ? ` · ${c.height}p` : '') + (c.fps > 30 ? ` · ${c.fps} fps` : '');
      if (m.format === 'original') what = 'M4A' + (c.abr ? ` · ${c.abr} kbps` : '');
      ui.title.textContent = m.meta.fileBase;
      if (m.meta.summary) {
        // Instagram: contul și ce conține postarea
        ui.meta.textContent = `${m.meta.channel} · ${m.meta.summary}` + (m.format === 'audio' ? ' · MP3 320 kbps' : '');
      } else {
        ui.meta.textContent = `${m.meta.channel} · ${fmtDuration(m.meta.duration)} · ${what}` + (c.size ? ` · ${fmtSize(c.size)}` : '');
      }
      jobFormat = m.format;
      if (m.meta.thumbnail) ui.thumb.src = m.meta.thumbnail;
      ui.status.textContent = 'Începe descărcarea…';
      break;
    }
    case 'download':
      ui.bar.parentElement.classList.remove('indeterminate');
      ui.bar.style.width = `${Math.round(m.percent * 100)}%`;
      ui.status.textContent = (m.total > 1 ? `${m.index} din ${m.total} · ` : '') +
        `${jobFormat === 'mp4' ? (m.part === 'video' ? 'Se descarcă imaginea' : 'Se descarcă sunetul') : 'Se descarcă'}… ${Math.round(m.percent * 100)}%` +
        (m.speed ? ` · ${fmtSpeed(m.speed)}` : '') + (m.eta ? ` · ${fmtEta(m.eta)}` : '');
      break;
    case 'convert':
    case 'merge':
    case 'recode':
    case 'finish':
      ui.bar.parentElement.classList.add('indeterminate');
      ui.status.textContent = {
        convert: jobFormat === 'audio' ? 'Se convertește în MP3 320 kbps și se adaugă coperta…' : jobFormat === 'original' ? 'Se salvează ca M4A și se adaugă coperta…' : 'Se convertește în MP3 320 kbps și se adaugă coperta…',
        merge: 'Se îmbină imaginea cu sunetul…',
        recode: 'Se convertește într-un format compatibil peste tot (poate dura câteva minute)…',
        finish: 'Se adaugă coperta și titlul…',
      }[m.stage];
      break;
    case 'done':
      lastFile = m.file;
      j.className = 'job done';
      ui.bar.parentElement.classList.remove('indeterminate');
      ui.bar.style.width = '100%';
      lastKind = m.folder || lastKind;
      ui.status.textContent = m.count > 1
        ? (m.existed ? `✓ Toate cele ${m.count} fișiere erau deja în folder` : `✓ Gata, ${m.count} fișiere salvate`)
        : (m.existed ? '✓ Fișierul era deja în folder' : '✓ Gata, fișierul e salvat');
      ui.actions.hidden = false;
      state.settings.folderChosen = true;
      renderDest();
      break;
    case 'error':
      j.hidden = false;
      j.className = 'job error';
      ui.bar.parentElement.classList.remove('indeterminate');
      ui.bar.style.width = '100%';
      if (ui.title.textContent === 'Se citesc detaliile…') ui.title.textContent = 'Descărcarea nu a reușit';
      ui.status.textContent = m.message;
      ui.actions.hidden = true;
      break;
  }
}

async function startDownload() {
  if (working) return;
  const url = ui.url.value.trim();
  if (!url) {
    note('Lipește mai întâi un link.', true);
    return ui.url.focus();
  }
  const found = detectPlatform(url);
  if (!found) return note('Linkul nu pare să fie de pe YouTube, TikTok sau Instagram.', true);
  if (!PLATFORMS[found].ready) return note(`Descărcarea de pe ${PLATFORMS[found].name} nu este disponibilă momentan.`, true);
  const f = currentFormat();
  if (!f.ready) return note(`„${f.name}” vine în curând.`, true);
  note('');
  setWorking(true);
  lastKind = f.kind;
  const res = await api.download(url, f.id);
  setWorking(false);
  if (res.ok) {
    ui.url.value = '';
    onLinkChanged();
    ui.url.focus();
  }
}

ui.form.addEventListener('submit', (e) => {
  e.preventDefault();
  startDownload();
});
ui.showFile.addEventListener('click', () => lastFile && api.showFile(lastFile));
ui.play.addEventListener('click', async () => {
  if (!lastFile) return;
  const err = await api.playFile(lastFile);
  if (err) note(err, true);
});

// ---------- Ghidul în aplicație (copie locală a GHID_UTILIZARE.md) ----------
ui.guideBtn.addEventListener('click', async () => {
  if (!ui.guideBody.innerHTML) ui.guideBody.innerHTML = await api.getGuide();
  ui.guide.showModal();
  ui.guideBody.scrollTop = 0;
});
ui.guideClose.addEventListener('click', () => ui.guide.close());
ui.guide.addEventListener('click', (e) => {
  if (e.target === ui.guide) ui.guide.close(); // clic în afara ghidului
});
// cuprinsul: derulare în interiorul ghidului
ui.guideBody.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  e.preventDefault();
  const t = ui.guideBody.querySelector(`[id="${link.getAttribute('href').slice(1)}"]`);
  if (t) t.scrollIntoView({ block: 'start' });
});

api.onEngine(showEngine);
api.onJob(showJob);

// ---------- Pornirea ----------
(async () => {
  const s = await api.getState();
  state.settings = s.settings;
  state.platform = PLATFORMS[s.settings.platform] ? s.settings.platform : 'youtube';
  showTheme(s.settings.theme);
  ui.version.textContent = `GMN Sound Converter · versiunea ${s.appVersion}`;
  renderPlatforms();
  renderFormats();
  showEngine(s.engine);
  ui.url.focus();
  igAccount = await api.igStatus();
  renderAccount();
})();

// ---------- Stări demonstrative pentru capturile ghidului (doar în modul de capturi) ----------
if (api.captureMode) {
  document.body.classList.add('capture');
  const meta = {
    fileBase: 'Me at the zoo', channel: 'jawed', duration: 19,
    thumbnail: 'https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg',
  };
  window.gmnDemo = async (name, theme) => {
    if (ui.guide.open) ui.guide.close();
    showTheme(theme);
    showEngine({ state: 'ready' });
    ui.job.hidden = true;
    ui.url.value = '';
    state.settings.folderChosen = false;
    selectPlatform(name === 'tiktok' || name === 'instagram' ? name : 'youtube', false);
    state.settings.formats.youtube = name === 'video' ? 'mp4' : 'mp3';
    state.settings.quality = 'max';
    renderFormats();
    onLinkChanged();
    ui.url.blur();
    setWorking(false);
    if (name === 'ghid') {
      ui.guideBody.innerHTML = await api.getGuide();
      ui.guide.showModal();
      ui.guideBody.scrollTop = 0;
      return;
    }
    if (name === 'gol' || name === 'tiktok' || name === 'instagram') return;
    ui.url.value = 'https://www.youtube.com/watch?v=jNQXAC9IVRw';
    onLinkChanged();
    if (name === 'link') return;
    showJob({ stage: 'info' });
    if (name === 'video') {
      showJob({ stage: 'meta', meta: { ...meta, fileBase: 'Big Buck Bunny - Official Blender Foundation Short Film', channel: 'Blender', duration: 635, thumbnail: 'https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg' }, format: 'mp4', choice: { height: 1080, fps: 60, size: 292e6 } });
      ui.url.value = '';
      onLinkChanged();
      return showJob({ stage: 'done', file: '', folder: 'video' });
    }
    showJob({ stage: 'meta', meta, format: 'mp3', choice: {} });
    if (name === 'descarcare') {
      setWorking(true);
      return showJob({ stage: 'download', percent: 0.62, speed: 3.4 * 1048576, eta: 4 });
    }
    ui.url.value = '';
    onLinkChanged();
    showJob({ stage: 'done', file: '' });
  };
}
