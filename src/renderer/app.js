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
    re: /^(https?:\/\/)?((www|m|music)\.)?(youtube\.com\/(watch\?|shorts\/|live\/|embed\/|playlist\?|@|channel\/|c\/|user\/)|youtu\.be\/)\S+/i,
    placeholder: 'Lipește linkul clipului, al playlistului sau al canalului (ex. @numecanal)',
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
    placeholder: 'Lipește linkul sau scrie numele contului (ex. gmn.sound)',
    formats: [
      { id: 'post', kind: 'video', kinds: ['video', 'photo'], name: 'Postarea întreagă', sub: 'clipuri, poze, carusele și story', ready: true },
      { id: 'audio', kind: 'audio', name: 'Doar sunetul', sub: 'MP3 320 kbps, cu copertă', ready: true },
    ],
  },
  tiktok: {
    name: 'TikTok',
    ready: true,
    re: /^(https?:\/\/)?((www|m|vm|vt)\.)?tiktok\.com\/\S+/i,
    placeholder: 'Lipește linkul sau scrie numele contului (ex. gmn.sound)',
    formats: [
      { id: 'post', kind: 'video', kinds: ['video', 'photo'], name: 'Postarea întreagă', sub: 'clipuri fără watermark și postări cu poze', ready: true },
      { id: 'audio', kind: 'audio', name: 'Doar sunetul', sub: 'MP3 la calitatea originală, cu copertă', ready: true },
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
  plChoice: $('plChoice'), plCount: $('plCount'), playlist: $('playlist'), plCover: $('plCover'), plTitle: $('plTitle'), plSub: $('plSub'),
  plClose: $('plClose'), plInfo: $('plInfo'), plAllOn: $('plAllOn'), plAllOff: $('plAllOff'), plList: $('plList'), plGo: $('plGo'),
  channel: $('channel'), chPic: $('chPic'), chName: $('chName'), chUser: $('chUser'), chClose: $('chClose'), chTabs: $('chTabs'),
  chTools: $('chTools'), chInfo: $('chInfo'), chAllOn: $('chAllOn'), chAllOff: $('chAllOff'), chEmpty: $('chEmpty'), chGrid: $('chGrid'),
  chMore: $('chMore'), chGo: $('chGo'),
  jobsBlock: $('jobsBlock'), jobs: $('jobs'), jobsMore: $('jobsMore'), cancelAll: $('cancelAll'), clearHistory: $('clearHistory'),
  guideBtn: $('guideBtn'), guide: $('guide'), guideBody: $('guideBody'), guideClose: $('guideClose'),
  quality: $('quality'), qualityChips: $('qualityChips'),
  account: $('account'), accountText: $('accountText'), accountBtn: $('accountBtn'),
  profile: $('profile'), pPic: $('pPic'), pName: $('pName'), pUser: $('pUser'), pClose: $('pClose'), pTabs: $('pTabs'),
  pEmpty: $('pEmpty'), pGrid: $('pGrid'), pActions: $('pActions'), pMore: $('pMore'), pAll: $('pAll'),
  viewer: $('viewer'), vTitle: $('vTitle'), vSub: $('vSub'), vClose: $('vClose'), vMedia: $('vMedia'), vPrev: $('vPrev'),
  vNext: $('vNext'), vStatus: $('vStatus'), vShow: $('vShow'), vAll: $('vAll'), vOne: $('vOne'),
  version: $('version'), engine: $('engine'), engineText: $('engineText'),
};

let state = { settings: null, platform: 'youtube' };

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
  renderPlInfo();
  renderChInfo();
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
  let found = detectPlatform(text);
  if (found && found !== state.platform) selectPlatform(found, true);
  if (found && !PLATFORMS[found].ready) note(`Linkurile de pe ${PLATFORMS[found].name} vor funcționa într-o versiune următoare.`);
  renderPlChoice();
}

function note(text, isError = false) {
  ui.note.textContent = text || '';
  ui.note.classList.toggle('err', !!isError);
  ui.form.classList.toggle('bad', !!isError);
}

ui.url.addEventListener('input', onLinkChanged);
// Mai multe linkuri copiate pe rânduri separate: câmpul are un singur rând, așa că rândurile devin spații
// (altfel linkurile s-ar lipi unul de altul).
const oneLine = (t) => t.trim().replace(/\s+/g, ' ');
ui.url.addEventListener('paste', (e) => {
  const text = e.clipboardData.getData('text');
  if (!/[\r\n]/.test(text.trim())) return;
  e.preventDefault();
  ui.url.setRangeText(oneLine(text), ui.url.selectionStart, ui.url.selectionEnd, 'end');
  onLinkChanged();
});
ui.paste.addEventListener('click', async () => {
  const text = oneLine(await api.readClipboard());
  if (!text) return note('Nu ai nimic copiat. Copiază linkul și apasă din nou „Lipește”.', true);
  usedLinks.add(text);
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

// ---------- Descărcările: coada (una câte una, pe rând) și istoricul ----------
// Cardurile vin din procesul principal (coada); aici doar se afișează.
// ---------- Ordinea secțiunilor: cea cu care lucrezi acum urcă imediat sub „Ce vrei să descarci?” ----------
// Deschizi un cont, un canal sau un playlist → panoul lui urcă deasupra listei „Descărcări”.
// Pornești o descărcare → „Descărcări” urcă deasupra panoului, iar fereastra derulează lin până la ea.
const formatsBlock = ui.formats.closest('section');
const homeOrder = [ui.channel, ui.playlist, ui.jobsBlock, ui.profile];
function bringUp(el) {
  if (formatsBlock.nextElementSibling !== el) {
    formatsBlock.after(el);
    el.classList.remove('moved');
    void el.offsetWidth; // repornește animația
    el.classList.add('moved');
  }
  if (api.captureMode) return;
  // „Descărcări” poate fi încă ascunsă (cardul nou vine o clipă mai târziu)
  requestAnimationFrame(() => setTimeout(() => !el.hidden && el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60));
}
const showDownloads = () => bringUp(ui.jobsBlock);

const HISTORY_SHOWN = 5;
const live = new Map(); // descărcările din sesiunea asta, după id
let history = []; // descărcările reușite, ținute minte (cele mai noi primele)
let showAllHistory = false;
const cards = new Map(); // id → elementul cardului
const fileExists = new Map(); // fișier → există încă? (verificat la nevoie)
const jobTiles = new Map(); // id descărcare → miniaturile din profil (progres și bifă)
const openPieces = new Set(); // playlisturile cu lista clipurilor desfăcută
const isPlaylist = (j) => j.type === 'playlist';

const fmtDate = (t) => {
  const d = new Date(t);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
};
const FORMAT_LABEL = { mp3: 'MP3', mp4: 'MP4', original: 'M4A', audio: 'MP3', post: 'postarea' };
const isLive = (j) => j.state === 'waiting' || j.state === 'running';
const isGallery = (j) => j.platform === 'instagram' || j.platform === 'tiktok';

// „Ai mai descărcat asta pe 12.12.2026 (MP3)” – doar o informare, nu oprește nimic.
function dupText(j) {
  const d = j.dup;
  if (!d || isPlaylist(j)) return ''; // la playlist, clipurile descărcate deja se văd (și se debifează) în listă
  if (d.inQueue) return 'ℹ Ai pus deja asta în coadă.';
  const fmt = d.format === 'post' ? '' : ` (${FORMAT_LABEL[d.format] || d.format})`;
  return `ℹ Ai mai descărcat asta pe ${fmtDate(d.date)}${fmt}.`;
}

function metaText(j) {
  const c = j.choice || {};
  if (isPlaylist(j)) {
    const n = j.entries.length;
    return [j.channel, `${j.kind === 'channel' ? 'canal' : 'playlist'} · ${n} ${n === 1 ? 'clip' : 'clipuri'}`, { mp3: 'MP3 320 kbps', mp4: 'MP4', original: 'M4A' }[j.format]].filter(Boolean).join(' · ');
  }
  if (isGallery(j)) return [j.channel, j.summary, j.format === 'audio' && (j.platform === 'tiktok' ? 'MP3' : 'MP3 320 kbps')].filter(Boolean).join(' · ');
  let what = 'MP3 320 kbps';
  if (j.format === 'mp4') what = 'MP4' + (c.height ? ` · ${c.height}p` : '') + (c.fps > 30 ? ` · ${c.fps} fps` : '');
  if (j.format === 'original') what = 'M4A' + (c.abr ? ` · ${c.abr} kbps` : '');
  return [j.channel, j.duration && fmtDuration(j.duration), what, c.size && j.state !== 'done' && fmtSize(c.size)].filter(Boolean).join(' · ');
}

function statusText(j) {
  if (j.state === 'waiting') return 'În așteptare – începe după cele dinainte';
  if (j.state === 'error') return j.error;
  if (isPlaylist(j) && j.state === 'done') {
    if (fileExists.get(j.file) === false) return 'Folderul nu mai există (a fost mutat sau șters)';
    const fail = j.failed ? ` · ${j.failed} nu ${j.failed === 1 ? 'a reușit' : 'au reușit'}` : '';
    return (j.existed ? `✓ Toate cele ${j.count} fișiere erau deja în folder` : `✓ Gata, ${j.count} ${j.count === 1 ? 'fișier salvat' : 'fișiere salvate'}`) + fail;
  }
  if (isPlaylist(j) && j.state === 'running' && !j.canceling) {
    return `${Math.min((j.current || 0) + 1, j.entries.length)} din ${j.entries.length} · ` + statusText({ ...j, type: '', progress: { ...(j.progress || {}), total: 0 } });
  }
  if (j.state === 'done') {
    if (j.doneAt && !live.has(j.id)) return fileExists.get(j.file) === false ? 'Fișierul nu mai există (a fost mutat sau șters)' : `✓ Descărcat pe ${fmtDate(j.doneAt)}`;
    if (fileExists.get(j.file) === false) return 'Fișierul nu mai există (a fost mutat sau șters)';
    return j.count > 1
      ? (j.existed ? `✓ Toate cele ${j.count} fișiere erau deja în folder` : `✓ Gata, ${j.count} fișiere salvate`)
      : (j.existed ? '✓ Fișierul era deja în folder' : '✓ Gata, fișierul e salvat');
  }
  if (j.canceling) return 'Se anulează…';
  const m = j.progress || {};
  switch (m.stage) {
    case 'download':
      return (m.total > 1 ? `${m.index} din ${m.total} · ` : '') +
        `${j.format === 'mp4' ? (m.part === 'video' ? 'Se descarcă imaginea' : 'Se descarcă sunetul') : 'Se descarcă'}… ${Math.round(m.percent * 100)}%` +
        (m.speed ? ` · ${fmtSpeed(m.speed)}` : '') + (m.eta ? ` · ${fmtEta(m.eta)}` : '');
    case 'convert': return j.format === 'original' ? 'Se salvează ca M4A și se adaugă coperta…' : 'Se convertește în MP3 și se adaugă coperta…';
    case 'merge': return 'Se îmbină imaginea cu sunetul…';
    case 'recode': return 'Se convertește într-un format compatibil peste tot (poate dura câteva minute)…';
    case 'finish': return 'Se adaugă coperta și titlul…';
    case 'meta': return 'Începe descărcarea…';
    default: return 'Se citesc detaliile…';
  }
}

function cardEl(id) {
  let el = cards.get(id);
  if (el) return el;
  el = document.createElement('div');
  el.className = 'job';
  el.innerHTML = `<div class="thumb"><img alt="" referrerpolicy="no-referrer"></div>
    <div class="job-body">
      <div class="job-title"></div><div class="job-meta"></div><div class="job-dup" hidden></div><div class="job-now" hidden></div>
      <div class="bar"><div class="bar-fill"></div></div>
      <div class="job-foot"><span class="job-status"></span>
        <span class="job-actions" hidden>
          <button type="button" class="ghost play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>Redă</button>
          <button type="button" class="ghost show">Arată fișierul</button>
        </span>
      </div>
      <button type="button" class="link-btn pl-toggle" hidden></button>
      <div class="pl-pieces" hidden></div>
    </div>
    <button type="button" class="job-x" title="Anulează" aria-label="Anulează">✕</button>`;
  const j = () => live.get(id) || history.find((h) => h.id === id);
  el.querySelector('.play').addEventListener('click', async () => {
    const err = await api.playFile(j().file);
    if (err) markMissing(j().file);
  });
  el.querySelector('.show').addEventListener('click', async () => {
    if (!(await api.filesExist([j().file]))[0]) return markMissing(j().file);
    api.showFile(j().file);
  });
  el.querySelector('.job-x').addEventListener('click', () => api.queueCancel(id));
  el.querySelector('.pl-toggle').addEventListener('click', () => {
    if (openPieces.has(id)) openPieces.delete(id);
    else openPieces.add(id);
    renderJobs();
  });
  cards.set(id, el);
  return el;
}

function markMissing(file) {
  fileExists.set(file, false);
  renderJobs();
}

function fillCard(el, j) {
  const old = !live.has(j.id);
  const missing = j.state === 'done' && fileExists.get(j.file) === false;
  el.className = 'job' + (j.state === 'done' ? ' done' : j.state === 'error' ? ' error' : j.state === 'waiting' ? ' waiting' : '') +
    (old ? ' old' : '') + (missing ? ' missing' : '');
  const img = el.querySelector('img');
  if (j.thumb && img.getAttribute('src') !== j.thumb) img.src = j.thumb;
  if (!j.thumb) img.removeAttribute('src');
  const title = j.platform === 'youtube' && (!j.title || j.title === j.url) ? (j.state === 'error' ? 'Descărcarea nu a reușit' : j.state === 'waiting' ? j.url.replace(/^https?:\/\/(www\.)?/, '') : 'Se citesc detaliile…') : j.title;
  el.querySelector('.job-title').textContent = title;
  el.querySelector('.job-title').title = j.platform === 'youtube' ? j.url || '' : '';
  el.querySelector('.job-meta').textContent = metaText(j);
  const dup = el.querySelector('.job-dup');
  dup.textContent = isLive(j) ? dupText(j) : '';
  dup.hidden = !dup.textContent;
  const bar = el.querySelector('.bar');
  const m = j.progress || {};
  bar.hidden = old;
  const plPct = isPlaylist(j) && j.state === 'running' ? ((j.current || 0) + (m.stage === 'download' ? m.percent || 0 : 0)) / j.entries.length : null;
  bar.classList.toggle('indeterminate', plPct === null && j.state === 'running' && m.stage !== 'download');
  el.querySelector('.bar-fill').style.width = plPct !== null ? `${Math.round(plPct * 100)}%`
    : j.state === 'running' && m.stage === 'download' ? `${Math.round(m.percent * 100)}%`
    : j.state === 'done' || j.state === 'error' ? '100%' : j.state === 'waiting' ? '0' : '';
  el.querySelector('.job-status').textContent = statusText(j);
  const actions = el.querySelector('.job-actions');
  actions.hidden = j.state !== 'done' || missing || !j.file;
  el.querySelector('.play').hidden = j.count > 1 || j.folder === 'photo' || isPlaylist(j);
  el.querySelector('.show').textContent = isPlaylist(j) ? 'Deschide folderul' : 'Arată fișierul';
  fillPieces(el, j);
  const x = el.querySelector('.job-x');
  x.hidden = j.state === 'done'; // cele reușite rămân în istoric
  x.title = isLive(j) ? 'Anulează' : 'Scoate din listă';
  x.setAttribute('aria-label', x.title);
}

// Playlist: clipul de acum și (la cerere) lista tuturor clipurilor, cu starea fiecăruia.
function fillPieces(el, j) {
  const now = el.querySelector('.job-now');
  const toggle = el.querySelector('.pl-toggle');
  const list = el.querySelector('.pl-pieces');
  const pl = isPlaylist(j) && j.entries;
  const cur = pl && j.state === 'running' && j.entries[j.current];
  now.hidden = !cur;
  if (cur) now.textContent = `▶ ${cur.title}`;
  toggle.hidden = !pl;
  const open = pl && openPieces.has(j.id);
  list.hidden = !open;
  if (!pl) return;
  toggle.textContent = open ? 'Ascunde clipurile' : `Vezi clipurile (${j.entries.length})`;
  if (!open) return;
  list.innerHTML = '';
  for (const e of j.entries) {
    const row = document.createElement('span');
    const mark = { done: ['ok', '✓'], error: ['bad', '✕'], running: ['now', '▶'] }[e.state] || ['', '·'];
    row.className = mark[0];
    row.textContent = `${mark[1]} ${e.title}` + (e.state === 'error' ? ` – ${e.error}` : '');
    list.appendChild(row);
  }
}

// Ordinea: în curs, în așteptare, apoi cele terminate (cele mai noi primele; din istoric doar ultimele 5, restul la „Vezi tot”).
function renderJobs() {
  const all = [...live.values()];
  const running = all.filter((j) => j.state === 'running');
  const waiting = all.filter((j) => j.state === 'waiting');
  const finished = [
    ...all.filter((j) => j.state === 'error' || j.state === 'done'),
    ...history.filter((h) => !live.has(h.id) && !(h.group && live.has(h.group))), // piesele unui playlist din listă stau în cardul lui
  ].sort((a, b) => (b.doneAt || b.addedAt || 0) - (a.doneAt || a.addedAt || 0));
  const shown = showAllHistory ? finished : finished.slice(0, HISTORY_SHOWN);
  const list = [...running, ...waiting, ...shown];
  const keep = new Set(list.map((j) => j.id));
  for (const [id, el] of cards) if (!keep.has(id)) {
    el.remove();
    if (!live.has(id) && !history.some((h) => h.id === id)) cards.delete(id);
  }
  list.forEach((j) => {
    const el = cardEl(j.id);
    fillCard(el, j);
    ui.jobs.appendChild(el); // mută la locul lui (fără să reîncarce miniatura)
  });
  ui.jobsBlock.hidden = !list.length;
  ui.cancelAll.hidden = running.length + waiting.length <= 2;
  ui.clearHistory.hidden = !history.length;
  ui.jobsMore.hidden = finished.length <= HISTORY_SHOWN;
  ui.jobsMore.textContent = showAllHistory ? 'Arată mai puține' : `Vezi tot (${finished.length})`;
  checkFiles(shown);
}

// Verifică (o singură dată) dacă fișierele din cardurile terminate mai există.
let checking = false;
async function checkFiles(list) {
  const files = list.filter((j) => j.state === 'done' && j.file && !fileExists.has(j.file)).map((j) => j.file);
  if (!files.length || checking) return;
  checking = true;
  const ok = await api.filesExist(files);
  checking = false;
  files.forEach((f, i) => fileExists.set(f, ok[i]));
  if (ok.some((x) => !x)) renderJobs();
}

async function refreshHistory() {
  history = (await api.queueState()).history;
  renderJobs();
}

function onQueue(j) {
  if (j.state === 'canceled' || j.state === 'removed') live.delete(j.id);
  else live.set(j.id, j);
  if (isPlaylist(j) && !isLive(j)) refreshHistory(); // piesele lui au intrat în istoric (în procesul principal)
  if (j.state === 'done') {
    if (!isPlaylist(j)) history = [{ ...j }, ...history.filter((h) => h.id !== j.id)];
    fileExists.set(j.file, true);
    if (!state.settings.folderChosen) {
      state.settings.folderChosen = true;
      renderDest();
    }
  }
  onJobForTiles(j);
  renderJobs();
}

// Miniaturile și previzualizarea urmăresc descărcarea lor din coadă.
function onJobForTiles(j) {
  const tiles = jobTiles.get(j.id) || [];
  const m = j.progress || {};
  const text = j.state === 'running' ? (m.stage === 'download' ? `${Math.round(m.percent * 100)}%` : '…') : j.state === 'waiting' ? '…' : '✓';
  for (const x of tiles) {
    x.busy = isLive(j);
    if (j.state === 'done') x.done = true;
    if (!x.el) continue;
    x.el.classList.toggle('busy', x.busy);
    x.el.classList.toggle('done', !!x.done);
    const s = x.el.querySelector('.state');
    if (s) s.textContent = x.busy ? text : '✓';
  }
  if (j.state === 'done') (j.ids || []).forEach((id) => downloadedIds.add(id));
  if (!isLive(j)) jobTiles.delete(j.id);
  if (view && view.jobId === j.id) {
    if (j.state === 'done') {
      view.jobId = null;
      view.file = j.file;
      ui.vShow.hidden = false;
    } else if (j.state === 'error') {
      view.jobId = null;
      view.error = j.error;
    } else if (!isLive(j)) view.jobId = null;
    renderViewer();
  }
}

ui.jobsMore.addEventListener('click', () => {
  showAllHistory = !showAllHistory;
  renderJobs();
});
ui.cancelAll.addEventListener('click', () => api.queueCancelAll());
ui.clearHistory.addEventListener('click', async () => {
  const s = await api.historyClear();
  history = s.history;
  for (const [id, j] of live) if (j.state === 'done') live.delete(id);
  showAllHistory = false;
  renderJobs();
});

// Linkurile din câmp: YouTube intră direct în coadă (și mai multe deodată); Instagram/TikTok se deschid întâi în previzualizare.
async function startDownload() {
  const text = ui.url.value.trim();
  if (!text) {
    note('Lipește mai întâi un link.', true);
    return ui.url.focus();
  }
  const links = text.split(/\s+/).filter(Boolean);
  if (links.length === 1) {
    const ch = ytChannelText(text);
    if (ch) return openChannel(ch.text, ch.tab);
    const acc = accountFromText(text);
    if (acc) return openProfile(acc.user, acc.platform);
    // playlist: linkul lui sau „Tot playlistul” ales la un clip din playlist → lista cu bife
    if (ytPlaylistId(text) && (isPlaylistOnly(text) || state.settings.playlistMode === 'all')) return openPlaylist(text);
  }
  const found = links.map((l) => ({ url: l, p: detectPlatform(l) }));
  const single = (u) => isPlaylistOnly(u) || !!ytChannelText(u); // playlisturile și canalele se deschid câte unul
  const lists = found.filter((x) => x.p === 'youtube' && single(x.url));
  const yt = found.filter((x) => x.p === 'youtube' && !single(x.url));
  const gallery = found.filter((x) => x.p === 'instagram' || x.p === 'tiktok');
  if (!yt.length && !gallery.length && !lists.length) return note('Linkul nu pare să fie de pe YouTube, TikTok sau Instagram.', true);
  if (!yt.length && !lists.length && gallery.length === 1) return openPost(gallery[0].url, gallery[0].p);
  if (!yt.length && lists.length + gallery.length === 1) return ytChannelText(lists[0].url) ? openChannel(lists[0].url) : openPlaylist(lists[0].url); // întâi previzualizarea, descarci doar dacă vrei
  const fmt = PLATFORMS.youtube.formats.find((f) => f.id === state.settings.formats.youtube) || PLATFORMS.youtube.formats[0];
  let added = 0;
  let error = '';
  for (const x of yt) {
    const r = await api.queueAdd(x.url, fmt.id);
    if (r.ok) added++;
    else error = r.message;
  }
  if (added) showDownloads();
  const skipped = found.length - yt.length;
  const later = [...lists, ...gallery];
  ui.url.value = skipped && later.length ? later.map((x) => x.url).join(' ') : '';
  onLinkChanged();
  if (error && !added) return note(error, true);
  if (skipped) note(later.length
    ? `${added ? `${added} ${added === 1 ? 'clip a intrat' : 'clipuri au intrat'} în coadă. ` : ''}Playlisturile, canalele și linkurile de Instagram și TikTok se deschid câte unul – lasă unul singur în câmp și apasă săgeata.`
    : `${skipped === 1 ? 'Un link nu a fost recunoscut' : `${skipped} linkuri nu au fost recunoscute`} și a${skipped === 1 ? '' : 'u'} fost sărit${skipped === 1 ? '' : 'e'}.`);
  else if (added > 1) note(`${added} clipuri au intrat în coadă – se descarcă pe rând.`);
  ui.url.focus();
}

// Enter = săgeata, de oriunde din fereastră cât timp în câmp e un link: și din câmp, și după ce ai ales formatul,
// calitatea sau platforma (fără asta, Enter ar apăsa din nou butonul ales). Alte butoane își păstrează Enter-ul lor.
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector('dialog[open]')) return;
  const t = e.target;
  const choice = t.closest && t.closest('#formats, #qualityChips, #platforms, #plChoice, .theme-switch');
  if (t !== ui.url && !choice && t !== document.body && t.matches('button, a, input, select, textarea, [contenteditable]')) return;
  if (!ui.url.value.trim() || ui.go.disabled) return;
  e.preventDefault();
  usedLinks.add(ui.url.value.trim());
  startDownload();
});

ui.form.addEventListener('submit', (e) => {
  e.preventDefault();
  usedLinks.add(ui.url.value.trim());
  startDownload();
});

// Link copiat: când revii în aplicație și câmpul e gol, linkul apare singur în câmp – descarci doar dacă apeși săgeata.
const usedLinks = new Set(); // linkuri deja puse în câmp sau trimise (nu le mai punem a doua oară)
window.addEventListener('focus', async () => {
  fileExists.clear(); // poate între timp s-au mutat fișiere
  renderJobs();
  if (api.captureMode || ui.url.value.trim() || ui.viewer.open || ui.guide.open) return;
  const text = (await api.readClipboard()).trim();
  if (!text || /\s/.test(text) || usedLinks.has(text) || !detectPlatform(text) || ui.url.value.trim()) return;
  usedLinks.add(text);
  ui.url.value = text;
  onLinkChanged();
  note('Am pus în câmp linkul copiat – apasă săgeata ca să-l descarci.');
});

// Link tras cu mouse-ul în fereastră (din browser): YouTube intră direct în coadă, Instagram/TikTok se deschid în previzualizare.
document.addEventListener('dragover', (e) => {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
});
document.addEventListener('drop', (e) => {
  e.preventDefault();
  const text = (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '').split(/\r?\n/).filter((l) => l && !l.startsWith('#'))[0];
  if (!text) return;
  if (!detectPlatform(text.trim())) return note('Linkul tras nu pare să fie de pe YouTube, TikTok sau Instagram.', true);
  if (ui.viewer.open) ui.viewer.close();
  usedLinks.add(text.trim());
  ui.url.value = text.trim();
  onLinkChanged();
  startDownload();
});

// ---------- Playlist YouTube: lista clipurilor, cu bife; descărcarea e un singur card în „Descărcări” ----------
// Același test ca în motor: Mix-urile (RD…), „Îmi place” (LL) și „Vizionează mai târziu” (WL) nu se pot citi.
function ytPlaylistId(text) {
  const t = String(text || '').trim();
  if (!/^(https?:\/\/)?((www|m|music)\.)?youtube\.com\//i.test(t)) return '';
  const m = t.match(/[?&]list=([\w-]{10,})/);
  return m && !/^(RD|LL|WL|UL)/.test(m[1]) ? m[1] : '';
}
const isPlaylistOnly = (text) => /youtube\.com\/playlist\?/i.test(text) && !!ytPlaylistId(text);
const plCounts = new Map(); // id playlist → câte clipuri are (citit în fundal, pentru „Tot playlistul (8)”)
let plView = null; // { pl: { id, title, channel, entries }, selected: Set }

// Sub câmp: alegerea „Doar clipul / Tot playlistul”, doar la un link de clip care face parte dintr-un playlist.
function renderPlChoice() {
  const text = ui.url.value.trim();
  const id = !/\s/.test(text) && ytPlaylistId(text);
  const show = !!id && !isPlaylistOnly(text);
  ui.plChoice.hidden = !show;
  if (!show) return;
  const mode = state.settings.playlistMode || 'clip';
  ui.plChoice.querySelectorAll('[data-pl-mode]').forEach((b) => {
    b.classList.toggle('on', b.dataset.plMode === mode);
    b.setAttribute('aria-checked', b.dataset.plMode === mode);
  });
  ui.plCount.textContent = plCounts.has(id) ? ` (${plCounts.get(id)})` : '';
  if (!plCounts.has(id) && !api.captureMode) {
    plCounts.set(id, null); // o singură citire
    api.ytPlaylist(text).then((r) => {
      if (r.ok) plCounts.set(id, r.playlist.entries.length);
      else plCounts.delete(id);
      if (ytPlaylistId(ui.url.value) === id) ui.plCount.textContent = r.ok ? ` (${r.playlist.entries.length})` : '';
    });
  }
}
ui.plChoice.querySelectorAll('[data-pl-mode]').forEach((b) =>
  b.addEventListener('click', async () => {
    state.settings.playlistMode = b.dataset.plMode;
    renderPlChoice();
    state.settings = await api.setPref('playlistMode', b.dataset.plMode);
    ui.url.focus();
  }));

async function openPlaylist(url) {
  if (reading) return;
  reading = true;
  ui.go.disabled = true;
  note('Se citește playlistul…');
  const r = await api.ytPlaylist(url);
  reading = false;
  ui.go.disabled = false;
  if (!r.ok) return note(r.message, true);
  note('');
  ui.url.value = '';
  onLinkChanged();
  showPlaylist(r.playlist);
}

function showPlaylist(pl) {
  // bifate: toate, în afară de cele indisponibile și de cele descărcate deja (decizia lui Alex)
  const selected = new Set(pl.entries.filter((e) => e.available && !e.prev).map((e) => e.id));
  plView = { pl, selected };
  plCounts.set(pl.id, pl.entries.length);
  ui.playlist.hidden = false;
  ui.plCover.src = pl.entries[0]?.thumb || '';
  ui.plTitle.textContent = pl.title;
  ui.plList.innerHTML = '';
  for (const e of pl.entries) {
    const row = document.createElement('label');
    row.className = 'pl-row' + (e.available ? '' : ' off');
    row.innerHTML = '<input type="checkbox"><span class="pl-n"></span><img alt="" loading="lazy" referrerpolicy="no-referrer"><span class="pl-text"><span class="pl-title"></span><span class="pl-sub"></span></span>';
    const box = row.querySelector('input');
    box.checked = selected.has(e.id);
    box.disabled = !e.available;
    box.addEventListener('change', () => {
      if (box.checked) selected.add(e.id);
      else selected.delete(e.id);
      renderPlInfo();
    });
    row.querySelector('.pl-n').textContent = e.index;
    if (api.captureMode) row.querySelector('img').loading = 'eager';
    if (e.available) row.querySelector('img').src = e.thumb;
    row.querySelector('.pl-title').textContent = e.available ? e.title : 'Clip indisponibil (privat sau șters)';
    const sub = row.querySelector('.pl-sub');
    sub.textContent = [e.channel, e.duration && fmtDuration(e.duration)].filter(Boolean).join(' · ');
    if (e.prev) sub.insertAdjacentHTML('beforeend', `${sub.textContent ? ' · ' : ''}<b>${e.prev.inQueue ? '… e deja în coadă' : `✓ descărcat pe ${fmtDate(e.prev.date)}`}</b>`);
    ui.plList.appendChild(row);
  }
  ui.plList.scrollTop = 0;
  renderPlInfo();
  bringUp(ui.playlist);
}

// Ce și unde se salvează, spus concret (formatul ales pe fila YouTube).
function renderPlInfo() {
  if (!plView) return;
  const { pl, selected } = plView;
  const f = PLATFORMS.youtube.formats.find((x) => x.id === state.settings.formats.youtube) || PLATFORMS.youtube.formats[0];
  const n = pl.entries.length;
  ui.plSub.textContent = [pl.channel, `${n} ${n === 1 ? 'clip' : 'clipuri'}`].filter(Boolean).join(' · ');
  const label = { mp3: 'MP3 320 kbps', mp4: 'MP4', original: 'M4A' }[f.id];
  ui.plInfo.textContent = `Se salvează ca ${label}, în ${shortPath(state.settings.folders[f.kind]).split('  ›  ').pop()}  ›  ${pl.title}`;
  ui.plGo.textContent = `Descarcă (${selected.size})`;
  ui.plGo.disabled = !selected.size;
}

function setAllPl(on) {
  if (!plView) return;
  ui.plList.querySelectorAll('.pl-row').forEach((row, i) => {
    const e = plView.pl.entries[i];
    if (!e.available) return;
    row.querySelector('input').checked = on;
    if (on) plView.selected.add(e.id);
    else plView.selected.delete(e.id);
  });
  renderPlInfo();
}
ui.plAllOn.addEventListener('click', () => setAllPl(true));
ui.plAllOff.addEventListener('click', () => setAllPl(false));
ui.plClose.addEventListener('click', closePlaylist);
function closePlaylist() {
  plView = null;
  ui.playlist.hidden = true;
}
ui.plGo.addEventListener('click', async () => {
  if (!plView || !plView.selected.size) return;
  const { pl, selected } = plView;
  const r = await api.queuePlaylist(pl.id, [...selected], state.settings.formats.youtube);
  if (!r.ok) return note(r.message, true);
  closePlaylist();
  showDownloads();
  note(`„${pl.title}” a intrat în coadă: ${selected.size} ${selected.size === 1 ? 'clip' : 'clipuri'}, pe rând.`);
});


// ---------- Canal YouTube: Clipuri / Shorts / Playlisturi, cu bife; descărcarea e un singur card, ca la playlist ----------
/** Linkul unui canal (youtube.com/@nume, /channel/UC…) sau „@nume” scris pe fila YouTube → { text, tab } sau null. */
function ytChannelText(text) {
  const t = String(text || '').trim();
  if (/^@[\w.\-]{3,30}$/.test(t)) return state.platform === 'youtube' ? { text: t, tab: 'videos' } : null;
  const m = t.match(/^(?:https?:\/\/)?(?:(?:www|m|music)\.)?youtube\.com\/(?:@[\w.\-]{3,30}|channel\/UC[\w-]{20,}|c\/[\w.\-]+|user\/[\w.\-]+)(?:\/(\w*))?\/?(?:[?#].*)?$/i);
  if (!m) return null;
  const tab = { shorts: 'shorts', playlists: 'playlists' }[(m[1] || '').toLowerCase()] || 'videos';
  return { text: t, tab };
}
const CH_TABS = [['videos', 'Clipuri'], ['shorts', 'Shorts'], ['playlists', 'Playlisturi']];
const CH_EMPTY = { videos: 'Canalul nu are clipuri.', shorts: 'Canalul nu are Shorts.', playlists: 'Canalul nu are playlisturi publice.' };
let chView = null; // { text, info, current, selected: Map id→clip, tabs: { videos: { items, page, more, loading, loaded, error } … } }

async function openChannel(text, tab = 'videos') {
  if (reading) return;
  closePlaylist();
  prof = null;
  ui.profile.hidden = true;
  const t = () => ({ items: [], page: 0, more: true, loading: false, loaded: false, error: '' });
  chView = { text, info: null, current: tab, selected: new Map(), tabs: { videos: t(), shorts: t(), playlists: t() } };
  ui.channel.hidden = false;
  bringUp(ui.channel);
  ui.chPic.removeAttribute('src');
  ui.chName.textContent = 'Se citește canalul…';
  ui.chUser.textContent = '';
  note('');
  renderChannel();
  const ok = await loadChannelTab(tab);
  if (!ok && chView && !chView.info) {
    const msg = chView.tabs[tab].error;
    closeChannel();
    return note(msg, true);
  }
  ui.url.value = '';
  onLinkChanged();
}

async function loadChannelTab(which) {
  const v = chView;
  const t = v.tabs[which];
  if (t.loading) return true;
  t.loading = true;
  t.error = '';
  renderChannel();
  const r = await api.ytChannel(v.text, which, t.page);
  if (chView !== v) return false; // între timp s-a închis sau s-a deschis alt canal
  t.loading = false;
  t.loaded = true;
  if (r.ok) {
    v.info = r.channel;
    t.items.push(...r.entries);
    t.page++;
    t.more = r.more;
  } else {
    t.error = r.message;
    t.more = false;
  }
  renderChannel();
  return r.ok;
}

function renderChannel() {
  const v = chView;
  if (!v) return;
  if (v.info) {
    if (v.info.avatar && ui.chPic.getAttribute('src') !== v.info.avatar) ui.chPic.src = v.info.avatar;
    ui.chName.textContent = v.info.name;
    ui.chUser.textContent = v.info.handle || 'Canal YouTube';
  }
  ui.chTabs.innerHTML = '';
  for (const [id, label] of CH_TABS) {
    const t = v.tabs[id];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'p-tab' + (id === v.current ? ' on' : '');
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', id === v.current);
    b.textContent = label + (t.loaded && !t.more && t.items.length ? ` (${t.items.length})` : '');
    b.addEventListener('click', () => {
      v.current = id;
      renderChannel();
      if (!t.loaded) loadChannelTab(id);
    });
    ui.chTabs.appendChild(b);
  }
  const t = v.tabs[v.current];
  const lists = v.current === 'playlists';
  ui.chGrid.classList.toggle('tall', v.current === 'shorts');
  ui.chGrid.innerHTML = '';
  for (const x of t.items) ui.chGrid.appendChild(lists ? chListTile(x) : chTile(x));
  if (t.loading) {
    for (let i = 0; i < (t.items.length ? 6 : 12); i++) {
      ui.chGrid.insertAdjacentHTML('beforeend', '<div class="ch-tile skeleton"><span class="ch-thumb"></span></div>');
    }
  }
  const empty = t.error || (t.loaded && !t.items.length ? CH_EMPTY[v.current] : '');
  ui.chEmpty.textContent = empty;
  ui.chEmpty.classList.toggle('err', !!t.error);
  ui.chEmpty.hidden = !empty;
  ui.chTools.hidden = lists || !t.items.length;
  ui.chMore.hidden = !t.more || !t.loaded;
  ui.chMore.disabled = t.loading;
  renderChInfo();
}

// Ce și unde se salvează, spus concret; bifele rămân ținute minte când treci de la Clipuri la Shorts.
function renderChInfo() {
  const v = chView;
  if (!v) return;
  const f = PLATFORMS.youtube.formats.find((x) => x.id === state.settings.formats.youtube) || PLATFORMS.youtube.formats[0];
  const label = { mp3: 'MP3 320 kbps', mp4: 'MP4', original: 'M4A' }[f.id];
  const name = v.info ? v.info.name : '';
  ui.chInfo.textContent = name ? `Se salvează ca ${label}, în ${shortPath(state.settings.folders[f.kind]).split('  ›  ').pop()}  ›  ${name}` : '';
  const n = v.selected.size;
  ui.chGo.textContent = `Descarcă (${n})`;
  ui.chGo.disabled = !n;
  ui.chGo.hidden = v.current === 'playlists' && !n;
}

function chTile(x) {
  const v = chView;
  const el = document.createElement('label');
  el.className = 'ch-tile' + (x.available ? '' : ' off') + (v.selected.has(x.id) ? ' sel' : '');
  el.title = x.title;
  el.innerHTML = '<span class="ch-thumb"><img alt="" referrerpolicy="no-referrer"><input type="checkbox"></span><span class="ch-title"></span>';
  const img = el.querySelector('img');
  img.loading = api.captureMode ? 'eager' : 'lazy';
  if (x.available && x.thumb) img.src = x.thumb;
  if (x.duration) el.querySelector('.ch-thumb').insertAdjacentHTML('beforeend', `<span class="ch-dur">${fmtDuration(x.duration)}</span>`);
  el.querySelector('.ch-title').textContent = x.available ? x.title : 'Clip indisponibil (privat sau șters)';
  if (x.prev) {
    el.insertAdjacentHTML('beforeend', '<span class="ch-sub"></span>');
    el.querySelector('.ch-sub').textContent = x.prev.inQueue ? '… e în coadă' : `✓ descărcat pe ${fmtDate(x.prev.date)}`;
  }
  const box = el.querySelector('input');
  box.checked = v.selected.has(x.id);
  box.disabled = !x.available;
  box.addEventListener('change', () => {
    if (box.checked) v.selected.set(x.id, x);
    else v.selected.delete(x.id);
    el.classList.toggle('sel', box.checked);
    renderChInfo();
  });
  return el;
}

// Un playlist al canalului: clic → lista lui cu bife (aceeași ca la linkul unui playlist)
function chListTile(x) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'ch-tile list';
  b.title = 'Deschide playlistul ca să alegi clipurile';
  b.innerHTML = '<span class="ch-thumb"><img alt="" referrerpolicy="no-referrer"></span><span class="ch-title"></span><span class="ch-sub">Playlist – clic ca să alegi clipurile</span>';
  const img = b.querySelector('img');
  img.loading = api.captureMode ? 'eager' : 'lazy';
  if (x.thumb) img.src = x.thumb;
  b.querySelector('.ch-title').textContent = x.title;
  b.addEventListener('click', () => openPlaylist(x.url));
  return b;
}

function setAllCh(on) {
  const v = chView;
  if (!v) return;
  for (const x of v.tabs[v.current].items) {
    if (!x.available) continue;
    if (on) v.selected.set(x.id, x);
    else v.selected.delete(x.id);
  }
  renderChannel();
}
function closeChannel() {
  chView = null;
  ui.channel.hidden = true;
}
ui.chAllOn.addEventListener('click', () => setAllCh(true));
ui.chAllOff.addEventListener('click', () => setAllCh(false));
ui.chClose.addEventListener('click', closeChannel);
ui.chMore.addEventListener('click', () => chView && loadChannelTab(chView.current));
ui.chGo.addEventListener('click', async () => {
  const v = chView;
  if (!v || !v.selected.size) return;
  const picked = [...v.selected.values()];
  const r = await api.queueChannel(v.text, picked.map((x) => x.id), state.settings.formats.youtube);
  if (!r.ok) return note(r.message, true);
  // canalul rămâne deschis (poți alege și altele); cele trimise apar „în coadă”
  for (const x of picked) x.prev = { inQueue: true };
  v.selected.clear();
  renderChannel();
  showDownloads();
  note(`${picked.length} ${picked.length === 1 ? 'clip de pe canal a intrat' : 'clipuri de pe canal au intrat'} în coadă, pe rând.`);
});

// ---------- Profilul de Instagram: scrii numele contului → story-uri, momente evidențiate, postări ----------
const IG_RESERVED = /^(p|reel|reels|tv|stories|explore|accounts|direct|about|legal|developer)$/i;
/**
 * Un cont din text: „gmn.sound”, „@gmn.sound”, „instagram.com/gmn.sound/” sau „tiktok.com/@gmn.sound”.
 * Rezultat: { user, platform } sau null. Un nume simplu ține de fila aleasă (Instagram sau TikTok);
 * „@nume” pe fila YouTube e un canal YouTube (vezi ytChannelText).
 */
function accountFromText(text) {
  const t = text.trim();
  let m = t.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]{1,30})\/?(?:\?.*)?$/i);
  if (m && !IG_RESERVED.test(m[1])) return { user: m[1].toLowerCase(), platform: 'instagram' };
  m = t.match(/^(?:https?:\/\/)?(?:www\.|m\.)?tiktok\.com\/@([A-Za-z0-9._]{1,30})\/?(?:\?.*)?$/i);
  if (m) return { user: m[1].toLowerCase(), platform: 'tiktok' };
  m = t.match(/^@?([A-Za-z0-9._]{1,30})$/);
  if (!m || /^\d+$/.test(m[1])) return null;
  if (state.platform === 'tiktok') return { user: m[1].toLowerCase(), platform: 'tiktok' };
  if (state.platform === 'instagram') return { user: m[1].toLowerCase(), platform: 'instagram' };
  return null;
}

const SECTIONS = {
  instagram: [['stories', 'Story-uri active'], ['highlights', 'Momente evidențiate'], ['posts', 'Postări']],
  tiktok: [['posts', 'Postări']],
};
const EMPTY = {
  stories: 'Contul nu are story-uri active acum (story-urile dispar după 24 de ore).',
  highlights: 'Contul nu are momente evidențiate.',
  posts: 'Contul nu are postări.',
};
let prof = null; // { username, fullName, pic, isPrivate, posts, hasStories, current, tabs: { stories: {tiles, page, more, loading, error} … } }

async function openProfile(user, platform = 'instagram') {
  if (state.platform !== platform) selectPlatform(platform, true);
  note('');
  if (platform === 'instagram' && !igAccount.connected) return note('Conectează-te mai întâi la Instagram, cu butonul „Conectează-te” de mai jos.', true);
  closeChannel();
  prof = { username: user, platform, loading: true };
  ui.profile.hidden = false;
  bringUp(ui.profile);
  ui.pPic.removeAttribute('src');
  ui.pPic.classList.remove('can-open');
  ui.pName.textContent = `Se caută @${user}…`;
  ui.pUser.textContent = '';
  ui.pTabs.innerHTML = '';
  ui.pEmpty.hidden = true;
  ui.pActions.hidden = true;
  renderSkeleton(6);
  const r = await api.igProfile(user, platform);
  if (prof?.username !== user || prof?.platform !== platform) return; // între timp s-a cerut alt cont
  if (!r.ok) {
    ui.profile.hidden = true;
    prof = null;
    return note(r.message, true);
  }
  const tab = () => ({ tiles: [], page: 0, more: true, loading: false, loaded: false, error: '' });
  prof = { ...r.profile, platform, current: r.profile.hasStories ? 'stories' : 'posts', tabs: { stories: tab(), highlights: tab(), posts: tab() } };
  ui.url.value = '';
  onLinkChanged();
  if (r.profile.pic) ui.pPic.src = r.profile.pic;
  // clic pe poza de profil = o vezi mare și o poți descărca (fără buton separat)
  ui.pPic.classList.toggle('can-open', !!r.profile.picId);
  ui.pPic.title = r.profile.picId ? 'Vezi poza de profil' : '';
  ui.pName.textContent = r.profile.fullName || '@' + r.profile.username;
  ui.pUser.textContent = '@' + r.profile.username + (r.profile.isPrivate ? ' · cont privat' : '');
  renderProfile();
  loadSection(prof.current);
}

function renderProfile() {
  if (!prof || !prof.tabs) return;
  ui.pTabs.innerHTML = '';
  for (const [id, label] of SECTIONS[prof.platform || 'instagram']) {
    const t = prof.tabs[id];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'p-tab' + (id === prof.current ? ' on' : '');
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', id === prof.current);
    const n = id === 'posts' ? prof.posts : t.loaded && !t.more ? t.tiles.length : 0;
    b.textContent = label + (n ? ` (${n})` : '');
    b.addEventListener('click', () => {
      prof.current = id;
      renderProfile();
      if (!t.loaded) loadSection(id);
    });
    ui.pTabs.appendChild(b);
  }
  const t = prof.tabs[prof.current];
  ui.pGrid.classList.toggle('tall', prof.current === 'stories');
  ui.pGrid.innerHTML = '';
  for (const tile of t.tiles) ui.pGrid.appendChild(tileEl(tile));
  if (t.loading) renderSkeleton(prof.current === 'highlights' ? 6 : 12, true);
  const empty = t.error || (t.loaded && !t.tiles.length ? (prof.isPrivate ? 'Contul e privat: conținutul se vede doar dacă contul tău îl urmărește.' : EMPTY[prof.current]) : '');
  ui.pEmpty.textContent = empty;
  ui.pEmpty.classList.toggle('err', !!t.error);
  ui.pEmpty.hidden = !empty;
  ui.pActions.hidden = !t.tiles.length;
  ui.pMore.hidden = !t.more || !t.loaded;
  ui.pMore.disabled = t.loading;
  const total = t.tiles.reduce((n, x) => n + x.items.length, 0);
  ui.pAll.textContent = `Descarcă tot (${total})`;
}

function renderSkeleton(n, append = false) {
  if (!append) ui.pGrid.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div');
    d.className = 'tile skeleton';
    ui.pGrid.appendChild(d);
  }
}

function tileEl(tile) {
  const b = document.createElement('button');
  b.type = 'button';
  // bifa: descărcată acum sau mai demult (din istoric)
  if (tile.prev && tile.prev.date) tile.done = true;
  b.className = 'tile' + (tile.done ? ' done' : '') + (tile.busy ? ' busy' : '');
  const img = document.createElement('img');
  img.loading = api.captureMode ? 'eager' : 'lazy';
  img.alt = '';
  img.referrerPolicy = 'no-referrer';
  if (tile.thumb) img.src = tile.thumb;
  b.appendChild(img);
  const n = tile.items.length;
  const badge = n > 1 ? `${n}` : tile.video ? '▶' : '';
  if (badge) b.insertAdjacentHTML('beforeend', `<span class="badge">${tile.video && n > 1 ? '▶ ' : ''}${badge}</span>`);
  if (tile.title) {
    const c = document.createElement('span');
    c.className = 'caption';
    c.textContent = tile.title;
    b.appendChild(c);
  }
  b.insertAdjacentHTML('beforeend', `<span class="state">${tile.busy ? '…' : '✓'}</span>`);
  b.title = tile.title || (tile.video ? 'Clip' : 'Poză') + (n > 1 ? ` (${n} elemente)` : '') + ' – clic ca să vezi';
  b.addEventListener('click', () => openViewer(tile, 0));
  tile.el = b;
  return b;
}

async function loadSection(which) {
  const t = prof.tabs[which];
  if (t.loading) return;
  t.loading = true;
  t.error = '';
  const user = prof.username;
  const platform = prof.platform;
  renderProfile();
  const r = await api.igSection(user, which, t.page, platform);
  if (prof?.username !== user || prof?.platform !== platform) return;
  t.loading = false;
  t.loaded = true;
  if (r.ok) {
    t.tiles.push(...r.tiles);
    t.page++;
    t.more = r.more;
  } else {
    t.error = r.message;
    t.more = false;
  }
  renderProfile();
}

// „Descarcă tot” din profil: o singură descărcare în coadă, cu toate miniaturile din fila deschisă
async function downloadTiles(tiles) {
  const todo = tiles.filter((x) => !x.busy);
  if (!todo.length) return;
  const r = await api.queueItems(todo.flatMap((x) => x.ids), currentFormat().id);
  if (!r.ok) return note(r.message, true);
  note('');
  showDownloads();
  jobTiles.set(r.job.id, todo);
  onJobForTiles(r.job);
}

ui.pMore.addEventListener('click', () => prof && loadSection(prof.current));
ui.pPic.addEventListener('click', () => {
  if (!prof || !prof.picId) return;
  openViewer({ name: `${prof.username} - poza de profil`, user: prof.username, ids: [prof.picId], items: [{ id: prof.picId, kind: 'photo', src: prof.pic }] }, 0);
});
ui.pAll.addEventListener('click', () => prof && downloadTiles(prof.tabs[prof.current].tiles));
ui.pClose.addEventListener('click', () => {
  prof = null;
  ui.profile.hidden = true;
});

// ---------- Previzualizarea (Instagram): vezi poza sau clipul; se salvează doar dacă vrei ----------
// Clic dreapta pe poză/clip → „Salvează ca…” (meniul vine din procesul principal).
let view = null; // { group: { name, user, summary, prev, items: [{ id, kind, src, poster }] }, index, jobId, file, error }
const downloadedIds = new Set();
let reading = false;

async function openPost(url, platform = 'instagram') {
  if (reading) return;
  if (platform === 'instagram' && !igAccount.connected) return note('Conectează-te mai întâi la Instagram, cu butonul „Conectează-te” de mai jos.', true);
  reading = true;
  ui.go.disabled = true;
  note('Se citește postarea…');
  const r = await api.igRead(url);
  reading = false;
  ui.go.disabled = false;
  if (!r.ok) return note(r.message, true);
  note('');
  ui.url.value = '';
  onLinkChanged();
  openViewer(r.post, 0);
}

function openViewer(group, index = 0) {
  view = { group, index, jobId: null, file: '', error: '' };
  ui.vShow.hidden = true;
  if (!ui.viewer.open) ui.viewer.showModal();
  renderViewer(true);
}

function renderViewer(media = false) {
  if (!view) return;
  const g = view.group;
  const n = g.items.length;
  const it = g.items[view.index];
  ui.vTitle.textContent = g.name || '@' + g.user;
  ui.vSub.textContent = [g.user && '@' + g.user, n > 1 && `${view.index + 1} din ${n}`].filter(Boolean).join(' · ');
  if (media) {
    stopViewerMedia();
    if (it.kind === 'video') {
      const v = document.createElement('video');
      v.controls = true;
      v.autoplay = !api.captureMode;
      v.playsInline = true;
      if (it.poster) v.poster = it.poster;
      if (it.src) v.src = it.src;
      else loadPlayable(it, v); // TikTok: adresa clipului se cere abia acum
      ui.vMedia.appendChild(v);
    } else {
      const img = document.createElement('img');
      img.alt = '';
      img.src = it.src || it.poster;
      ui.vMedia.appendChild(img);
    }
  }
  ui.vPrev.hidden = view.index === 0;
  ui.vNext.hidden = view.index >= n - 1;
  const audio = currentFormat().id === 'audio';
  const music = hasMusic(g); // postare TikTok cu poze: are melodie
  ui.vOne.textContent = audio ? 'Descarcă sunetul (MP3)' : it.kind === 'video' ? 'Descarcă clipul' : 'Descarcă poza';
  ui.vOne.disabled = audio && it.kind !== 'video' && !music;
  ui.vAll.hidden = n < 2;
  ui.vAll.textContent = `Descarcă tot (${n})`;
  const job = view.jobId && live.get(view.jobId);
  const saved = downloadedIds.has(it.id);
  const prev = g.prev && g.prev.date && !saved ? `Ai mai descărcat asta pe ${fmtDate(g.prev.date)}. ` : '';
  ui.vStatus.className = 'v-status' + (view.error ? ' err' : saved && !job ? ' ok' : '');
  ui.vStatus.textContent = view.error || (job ? statusText(job) : saved ? '✓ Salvat'
    : it.kind === 'video' && !it.src ? 'Se încarcă clipul…'
    : audio && it.kind !== 'video' && !music ? 'Poza nu are sunet.'
    : prev + 'Clic dreapta pe imagine pentru „Salvează ca…”');
}

async function loadPlayable(it, v) {
  const r = await api.ttPlay(it.id);
  if (!view || !v.isConnected) return;
  if (r.ok) {
    it.src = r.url;
    v.src = r.url;
  } else view.error = r.message;
  renderViewer();
}

function stopViewerMedia() {
  const v = ui.vMedia.querySelector('video');
  if (v) {
    v.pause();
    v.removeAttribute('src');
    v.load();
  }
  ui.vMedia.innerHTML = '';
}

function moveViewer(step) {
  if (!view) return;
  const i = view.index + step;
  if (i < 0 || i >= view.group.items.length) return;
  view.index = i;
  view.error = '';
  renderViewer(true);
}

// Descarcă din previzualizare: intră în coadă; progresul apare aici și în lista „Descărcări”.
async function viewerDownload(ids) {
  if (!view) return;
  const v = view;
  v.error = '';
  const r = await api.queueItems(ids, currentFormat().id);
  if (view !== v) return;
  if (!r.ok) v.error = r.message;
  else {
    v.jobId = r.job.id;
    onJobForTiles(r.job);
    showDownloads();
  }
  renderViewer();
}

// miniaturile din profil cu toate elementele descărcate primesc bifa
function markTiles() {
  if (!prof || !prof.tabs) return;
  for (const t of Object.values(prof.tabs)) for (const x of t.tiles) if (x.items.every((it) => downloadedIds.has(it.id))) x.done = true;
  renderProfile();
}

// id-urile grupului includ și melodia ascunsă a postărilor cu poze (TikTok)
const groupIds = (g) => (g.ids && g.ids.length ? g.ids : g.items.map((x) => x.id));
const hasMusic = (g) => !!g.ids && g.ids.length > g.items.length;
ui.vOne.addEventListener('click', () => {
  if (!view) return;
  const it = view.group.items[view.index];
  // „Doar sunetul” pe o poză cu melodie: se descarcă melodia postării
  if (currentFormat().id === 'audio' && it.kind !== 'video' && hasMusic(view.group)) return viewerDownload(groupIds(view.group));
  viewerDownload([it.id]);
});
ui.vAll.addEventListener('click', () => view && viewerDownload(groupIds(view.group)));
ui.vShow.addEventListener('click', () => view && view.file && api.showFile(view.file));
ui.vPrev.addEventListener('click', () => moveViewer(-1));
ui.vNext.addEventListener('click', () => moveViewer(1));
ui.vClose.addEventListener('click', () => ui.viewer.close());
ui.viewer.addEventListener('click', (e) => {
  if (e.target === ui.viewer) ui.viewer.close(); // clic în afara ferestrei
});
ui.viewer.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') moveViewer(-1);
  if (e.key === 'ArrowRight') moveViewer(1);
});
ui.viewer.addEventListener('close', () => {
  stopViewerMedia();
  view = null;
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

// Versiune nouă pe GitHub: un link discret în subsol, care deschide pagina de descărcare.
const ui2 = { newVersion: $('newVersion') };
function showNewVersion(v) {
  ui2.newVersion.textContent = `Versiune nouă: ${v.version} – descarcă`;
  ui2.newVersion.title = 'Deschide pagina de unde descarci versiunea nouă';
  ui2.newVersion.hidden = false;
}
ui2.newVersion.addEventListener('click', () => api.openRelease());
if (api.isMac) document.body.classList.add('mac');
api.onNewVersion(showNewVersion);
api.onEngine(showEngine);
api.onQueue(onQueue);

// ---------- Pornirea ----------
(async () => {
  const s = await api.getState();
  state.settings = s.settings;
  state.platform = PLATFORMS[s.settings.platform] ? s.settings.platform : 'youtube';
  showTheme(s.settings.theme);
  // anul din copyright e mereu cel curent
  ui.version.textContent = `GMN Sound Converter · versiunea ${s.appVersion} · © ${new Date().getFullYear()} Alex Daniel Chișea`;
  if (s.newVersion) showNewVersion(s.newVersion);
  renderPlatforms();
  renderFormats();
  showEngine(s.engine);
  ui.url.focus();
  const q = await api.queueState();
  history = q.history;
  q.jobs.forEach((j) => live.set(j.id, j));
  renderJobs();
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
    if (ui.viewer.open) ui.viewer.close();
    showTheme(theme);
    showEngine({ state: 'ready' });
    live.clear();
    closePlaylist();
    closeChannel();
    formatsBlock.after(...homeOrder);
    document.querySelector('.stage').scrollTop = 0;
    openPieces.clear();
    history = [];
    fileExists.clear();
    showAllHistory = false;
    renderJobs();
    ui.url.value = '';
    state.settings.folderChosen = false;
    const insta = name === 'profil' || name === 'previzualizare';
    selectPlatform(name === 'tiktok' || name === 'instagram' ? name : insta ? 'instagram' : 'youtube', false);
    prof = null;
    ui.profile.hidden = true;
    igAccount = insta ? { connected: true, username: '' } : { connected: false };
    state.settings.formats.youtube = name === 'video' ? 'mp4' : 'mp3';
    state.settings.quality = 'max';
    renderFormats();
    onLinkChanged();
    ui.url.blur();
    if (name === 'ghid') {
      ui.guideBody.innerHTML = await api.getGuide();
      ui.guide.showModal();
      ui.guideBody.scrollTop = 0;
      return;
    }
    if (name === 'previzualizare') {
      const src = (k) => `https://i.ytimg.com/vi/aqz-KE-bpKQ/${k}.jpg`;
      return openViewer({
        name: 'contul.demo - Seara de film', user: 'contul.demo',
        items: [{ id: 'd1', kind: 'photo', src: src('maxresdefault') }, { id: 'd2', kind: 'photo', src: src('hq1') }, { id: 'd3', kind: 'photo', src: src('hq2') }],
      }, 0);
    }
    if (name === 'profil') {
      // date inventate; miniaturile sunt cadre din filmele demonstrative de mai sus
      const t = (v, k) => `https://i.ytimg.com/vi/${v}/hq${k}.jpg`;
      const tab = (tiles, more) => ({ tiles, page: 1, more, loading: false, loaded: true, error: '' });
      const tile = (thumb, n = 1, video = false, title = '') => {
        const ids = Array.from({ length: n }, (_, i) => String(i));
        return { ids, items: ids.map((id) => ({ id, kind: video ? 'video' : 'photo', src: thumb, poster: thumb })), thumb, video, title };
      };
      prof = {
        username: 'contul.demo', fullName: 'Contul Demo', pic: '', isPrivate: false, posts: 48, hasStories: true, current: 'stories',
        tabs: {
          stories: tab([tile(t('aqz-KE-bpKQ', 1)), tile(t('aqz-KE-bpKQ', 2), 1, true), tile(t('aqz-KE-bpKQ', 3)), tile(t('jNQXAC9IVRw', 1), 1, true), tile(t('jNQXAC9IVRw', 2))], false),
          highlights: tab([], true),
          posts: tab([], true),
        },
      };
      ui.profile.hidden = false;
      ui.pPic.src = t('aqz-KE-bpKQ', 'default');
      ui.pName.textContent = prof.fullName;
      ui.pUser.textContent = '@' + prof.username;
      renderProfile();
      prof.tabs.stories.tiles[1].done = true;
      renderProfile();
      return;
    }
    if (name === 'gol' || name === 'tiktok' || name === 'instagram') return;
    // playlist demonstrativ: jurnalele de producție ale filmului deschis „WING IT!” (Blender Studio)
    const PL = 'PLav47HAVZMjkgw-ueySUvvq1aynJ4s7ry';
    const plEntries = [['p6ESaby2KDA', 'Developing the 2D look of Wing It!', 58], ['vFeyjmKdAFU', 'WING IT! Production Log 07 (Pet Projects)', 858],
      ['8Q_t7qXfrjs', 'WING IT! Production Log 06 (Pet Projects)', 587], ['Wq-hWGIYhvo', 'WING IT! Production Log 05 (Pet Projects)', 657],
      ['BH5Evxcf9Ks', 'WING IT! Production Log 04 (Pet Projects)', 579], ['Ri_uMEswdn8', 'WING IT! Production Log 03 (Pet Projects)', 663],
      ['xxxxxxxxxxx', '[Private video]', 0], ['JrhK5fkjadk', 'WING IT! Production Log 02 - Road Bumps & Workarounds!', 742],
      ['O-DEMvBvnhk', 'WING IT! Production Log 01 - It Begins!', 769]]
      .map(([id, title, duration], i) => ({ id, index: i + 1, url: `https://www.youtube.com/watch?v=${id}`, title, duration, channel: 'Blender Studio', thumb: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, available: duration > 0 }));
    const plDemo = { id: PL, title: 'WING IT! Production Logs', channel: 'Blender Studio', entries: plEntries };
    if (name === 'playlist-link') {
      plCounts.set(PL, plEntries.length);
      state.settings.playlistMode = 'all';
      ui.url.value = `https://www.youtube.com/watch?v=p6ESaby2KDA&list=${PL}`;
      return onLinkChanged();
    }
    if (name === 'playlist') {
      plEntries[7].prev = { date: Date.now() - 2 * 86400000, format: 'mp3' };
      plEntries[8].prev = { date: Date.now() - 2 * 86400000, format: 'mp3' };
      return showPlaylist(plDemo);
    }
    if (name === 'playlist-coada') {
      const entries = plEntries.filter((e) => e.available && e.index < 8).map((e, i) => ({ ...e, state: i < 3 ? 'done' : i === 3 ? 'running' : 'waiting' }));
      live.set('p1', { id: 'p1', type: 'playlist', platform: 'youtube', format: 'mp3', title: plDemo.title, channel: plDemo.channel, thumb: entries[0].thumb,
        entries, current: 3, state: 'running', progress: { stage: 'download', percent: 0.4, speed: 2.8 * 1048576, eta: 6 } });
      openPieces.add('p1');
      return renderJobs();
    }
    if (name === 'canal') {
      // canalul demonstrativ: Blender Studio (clipuri publice), cu 3 clipuri bifate și unul descărcat deja
      const vids = [['d1cjv4So_Ys', 'Bowie Unleashed: Blender Clay Pencil Animation Breakdown', 36], ['yTQJ8duzcH0', 'Bowie Unleashed: Clay Pencil Showcase', 25],
        ['cQCznrRC9L0', 'Training Galore & DOGWALK XR - Blender Studio Log 33', 718], ['Q1fMMYyt0I4', 'Raising the Steaks - Blender Studio Log 32', 855],
        ['685eur9lMGc', 'OVERGROWN Project: What will you get?', 282], ['39h7ZJbRcsw', 'OVERGROWN - Blender Feature Film (Teaser)', 82],
        ['RuLkBVIvEUs', 'Overgrown - Blender Studio Log 31', 870], ['QkIr1-lDPW0', 'Brand New Material Assets in Blender 5.2 LTS', 327],
        ['-hwMHF1rXvU', 'We are making a feature film!', 70]]
        .map(([id, title, duration], i) => ({ id, index: i + 1, url: `https://www.youtube.com/watch?v=${id}`, title, duration, channel: 'Blender Studio', thumb: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, available: true }));
      vids[2].prev = { date: Date.now() - 3 * 86400000, format: 'mp3' };
      const t = (items, more, loaded = true) => ({ items, page: 1, more, loading: false, loaded, error: '' });
      chView = {
        text: '@BlenderStudio', current: 'videos', selected: new Map([0, 5, 8].map((i) => [vids[i].id, vids[i]])),
        info: { name: 'Blender Studio', handle: '@BlenderStudio', avatar: 'https://yt3.googleusercontent.com/YbwH7a-sj1obL4iayp8McKsoU7xSWmcI5T-V6UMAokamhlm0WOtWsSVnlaC6uv5l0BCWzZbodA=s176-c-k-c0x00ffffff-no-rj' },
        tabs: { videos: t(vids, true), shorts: t([], true, false), playlists: t([], true, false) },
      };
      ui.channel.hidden = false;
      renderChannel();
      await Promise.all([...ui.channel.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
      ui.channel.scrollIntoView({ block: 'start' });
      return;
    }
    ui.url.value = 'https://www.youtube.com/watch?v=jNQXAC9IVRw';
    onLinkChanged();
    if (name === 'link') return;
    // date inventate pentru lista „Descărcări”
    const day = 86400000;
    const zoo = { platform: 'youtube', url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw', title: meta.fileBase, channel: meta.channel, duration: meta.duration, thumb: meta.thumbnail };
    const bunny = { platform: 'youtube', url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', title: 'Big Buck Bunny - Official Blender Foundation Short Film', channel: 'Blender', duration: 635, thumb: 'https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg' };
    const demoFile = (n) => `C:\\demo\\${n}`;
    const old = [
      { ...bunny, id: 'h1', format: 'mp4', choice: { height: 1080, fps: 60 }, state: 'done', file: demoFile(1), folder: 'video', count: 1, doneAt: Date.now() - day },
      { id: 'h2', platform: 'instagram', format: 'post', title: 'contul.demo - Seara de film', channel: '@contul.demo', summary: '3 poze', thumb: 'https://i.ytimg.com/vi/aqz-KE-bpKQ/hq2.jpg', state: 'done', file: demoFile(2), folder: 'photo', count: 3, doneAt: Date.now() - 2 * day },
      { ...zoo, id: 'h3', format: 'original', choice: { abr: 128 }, state: 'done', file: demoFile(3), folder: 'audio', count: 1, doneAt: Date.now() - 3 * day },
    ];
    old.forEach((h, i) => fileExists.set(h.file, i !== 2)); // al treilea: mutat din folder → „Fișierul nu mai există”
    ui.url.value = '';
    onLinkChanged();
    if (name === 'video') {
      history = old.slice(1);
      live.set('j1', { ...bunny, id: 'j1', format: 'mp4', choice: { height: 1080, fps: 60, size: 292e6 }, state: 'done', file: demoFile(4), folder: 'video', count: 1, doneAt: Date.now() });
      fileExists.set(demoFile(4), true);
      history.unshift(live.get('j1'));
      return renderJobs();
    }
    if (name === 'descarcare') {
      live.set('j1', { ...zoo, id: 'j1', format: 'mp3', choice: {}, state: 'running', progress: { stage: 'download', percent: 0.62, speed: 3.4 * 1048576, eta: 4 } });
      return renderJobs();
    }
    if (name === 'coada') {
      history = old;
      live.set('j1', { ...zoo, id: 'j1', format: 'mp3', choice: {}, state: 'running', progress: { stage: 'download', percent: 0.62, speed: 3.4 * 1048576, eta: 4 } });
      live.set('j2', { ...bunny, id: 'j2', format: 'mp4', choice: { height: 1080, fps: 60, size: 292e6 }, state: 'waiting', dup: { date: old[0].doneAt, format: 'mp4' } });
      live.set('j3', { id: 'j3', platform: 'tiktok', format: 'audio', title: 'contul.demo - Seara de film', channel: '@contul.demo', summary: '1 clip', thumb: 'https://i.ytimg.com/vi/aqz-KE-bpKQ/hq3.jpg', state: 'waiting' });
      return renderJobs();
    }
    history = old;
    live.set('j1', { ...zoo, id: 'j1', format: 'mp3', choice: {}, state: 'done', file: demoFile(5), folder: 'audio', count: 1, doneAt: Date.now() });
    fileExists.set(demoFile(5), true);
    history.unshift(live.get('j1'));
    renderJobs();
  };
}
