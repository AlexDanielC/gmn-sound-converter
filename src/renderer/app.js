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
  job: $('job'), thumb: $('jobThumb'), title: $('jobTitle'), meta: $('jobMeta'), bar: $('jobBar'),
  status: $('jobStatus'), actions: $('jobActions'), play: $('play'), showFile: $('showFile'),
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
  let found = detectPlatform(text);
  if (!found && /^@[\w.]{1,30}$/.test(text) && state.platform === 'youtube') found = 'instagram'; // „@cont” pe YouTube = Instagram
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
  ui.pAll.disabled = on;
}

function showJob(m) {
  showJobCard(m);
  if (view && view.busy && ui.viewer.open && m.stage !== 'done' && m.stage !== 'error') {
    ui.vStatus.className = 'v-status';
    ui.vStatus.textContent = ui.status.textContent;
  }
}

function showJobCard(m) {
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
      setTileState(`${Math.round(m.percent * 100)}%`);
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
      for (const x of activeTiles) {
        x.done = true;
        if (x.el) x.el.classList.add('done');
      }
      setTileState('✓');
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
      setTileState('');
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
  const acc = accountFromText(url);
  if (acc) return openProfile(acc.user, acc.platform);
  const found = detectPlatform(url);
  if (!found) return note('Linkul nu pare să fie de pe YouTube, TikTok sau Instagram.', true);
  if (!PLATFORMS[found].ready) return note(`Descărcarea de pe ${PLATFORMS[found].name} nu este disponibilă momentan.`, true);
  if (found === 'instagram' || found === 'tiktok') return openPost(url, found); // întâi previzualizarea, descarci doar dacă vrei
  const f = currentFormat();
  if (!f.ready) return note(`„${f.name}” vine în curând.`, true);
  note('');
  setWorking(true);
  lastKind = f.kind;
  activeTiles = [];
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

// ---------- Profilul de Instagram: scrii numele contului → story-uri, momente evidențiate, postări ----------
const IG_RESERVED = /^(p|reel|reels|tv|stories|explore|accounts|direct|about|legal|developer)$/i;
/**
 * Un cont din text: „gmn.sound”, „@gmn.sound”, „instagram.com/gmn.sound/” sau „tiktok.com/@gmn.sound”.
 * Rezultat: { user, platform } sau null. Un nume simplu ține de fila aleasă (Instagram sau TikTok);
 * „@nume” pe fila YouTube înseamnă Instagram.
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
  if (state.platform === 'instagram' || t.startsWith('@')) return { user: m[1].toLowerCase(), platform: 'instagram' };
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
let activeTiles = []; // miniaturile descărcate acum (primesc progresul și bifa)

async function openProfile(user, platform = 'instagram') {
  if (state.platform !== platform) selectPlatform(platform, true);
  note('');
  if (platform === 'instagram' && !igAccount.connected) return note('Conectează-te mai întâi la Instagram, cu butonul „Conectează-te” de mai jos.', true);
  prof = { username: user, platform, loading: true };
  ui.profile.hidden = false;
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
  ui.pAll.disabled = working;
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
  b.className = 'tile' + (tile.done ? ' done' : '') + (activeTiles.includes(tile) ? ' busy' : '');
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
  b.insertAdjacentHTML('beforeend', '<span class="state">✓</span>');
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

async function downloadTiles(tiles) {
  if (working) return note('Așteaptă să se termine descărcarea în curs.', true);
  const f = currentFormat();
  note('');
  setWorking(true);
  activeTiles = tiles;
  renderProfile();
  setTileState('…');
  lastKind = f.kind;
  const ids = tiles.flatMap((x) => x.ids);
  const r = await api.igDownload(ids, f.id);
  if (r.ok) ids.forEach((id) => downloadedIds.add(id));
  activeTiles = [];
  setWorking(false);
  renderProfile();
}

function setTileState(text) {
  for (const x of activeTiles) {
    const s = x.el && x.el.querySelector('.state');
    if (s) s.textContent = text;
  }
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
let view = null; // { group: { name, user, summary, items: [{ id, kind, src, poster }] }, index, busy, error }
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
  ui.go.disabled = working;
  if (!r.ok) return note(r.message, true);
  note('');
  ui.url.value = '';
  onLinkChanged();
  openViewer(r.post, 0);
}

function openViewer(group, index = 0) {
  view = { group, index, busy: false, error: '' };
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
  ui.vOne.disabled = working || (audio && it.kind !== 'video' && !music);
  ui.vAll.hidden = n < 2;
  ui.vAll.textContent = `Descarcă tot (${n})`;
  ui.vAll.disabled = working;
  if (!view.busy) {
    const saved = downloadedIds.has(it.id);
    ui.vStatus.className = 'v-status' + (view.error ? ' err' : saved ? ' ok' : '');
    ui.vStatus.textContent = view.error || (saved ? '✓ Salvat'
      : it.kind === 'video' && !it.src ? 'Se încarcă clipul…'
      : audio && it.kind !== 'video' && !music ? 'Poza nu are sunet.'
      : 'Clic dreapta pe imagine pentru „Salvează ca…”');
  }
}

async function loadPlayable(it, v) {
  const r = await api.ttPlay(it.id);
  if (!view || !v.isConnected) return;
  if (r.ok) {
    it.src = r.url;
    v.src = r.url;
  } else view.error = r.message;
  if (!view.busy) renderViewer();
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

async function viewerDownload(ids) {
  if (working || !view) return;
  const f = currentFormat();
  view.busy = true;
  view.error = '';
  ui.vStatus.className = 'v-status';
  ui.vStatus.textContent = 'Un moment…';
  setWorking(true);
  renderViewer();
  lastKind = f.kind;
  const r = await api.igDownload(ids, f.id);
  setWorking(false);
  if (!view) return;
  view.busy = false;
  if (r.ok) {
    ids.forEach((id) => downloadedIds.add(id));
    ui.vShow.hidden = false;
    markTiles();
  } else view.error = r.message;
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
ui.vShow.addEventListener('click', () => lastFile && api.showFile(lastFile));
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
    if (ui.viewer.open) ui.viewer.close();
    showTheme(theme);
    showEngine({ state: 'ready' });
    ui.job.hidden = true;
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
    setWorking(false);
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
