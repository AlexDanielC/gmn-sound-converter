// Conectarea la Instagram: o fereastră cu pagina oficială de login, într-o sesiune separată a aplicației.
// Aplicația nu vede parola; păstrează doar cookie-urile sesiunii, local (profilul aplicației), ca motoarele
// de descărcare să le poată folosi printr-un fișier cookies.txt. Nimic din toate acestea nu ajunge în git.
'use strict';

const { BrowserWindow, session } = require('electron');
const fs = require('fs');
const path = require('path');

const PARTITION = 'persist:instagram';
const LOGIN_URL = 'https://www.instagram.com/accounts/login/';
const APP_ID = '936619743392459'; // identificatorul public al site-ului web Instagram

class Instagram {
  constructor({ dataDir }) {
    this.dataDir = dataDir;
    this.infoFile = path.join(dataDir, 'instagram.json'); // doar numele contului, pentru afișare
    this.cookiesFile = path.join(dataDir, 'instagram-cookies.txt');
    this.ses = session.fromPartition(PARTITION);
    // Fără „Electron/…” în identificarea browserului: Instagram tratează altfel browserele necunoscute.
    this.ses.setUserAgent(this.ses.getUserAgent().replace(/ (Electron|gmn-sound-converter)\/\S+/g, ''));
  }

  async sessionId() {
    const [c] = await this.ses.cookies.get({ url: 'https://www.instagram.com', name: 'sessionid' });
    return c && c.value ? c : null;
  }

  // { connected, username }
  async status() {
    if (!(await this.sessionId())) return { connected: false };
    let info = {};
    try {
      info = JSON.parse(fs.readFileSync(this.infoFile, 'utf8'));
    } catch {}
    await this.exportCookies().catch(() => {}); // sesiunea la zi pentru motoare
    return { connected: true, username: info.username || '' };
  }

  // Deschide fereastra de login; se închide singură când apare sesiunea. Rezultat: status().
  login(parent) {
    if (this.loginWin && !this.loginWin.isDestroyed()) {
      this.loginWin.focus();
      return this.pending;
    }
    const w = (this.loginWin = new BrowserWindow({
      parent,
      modal: false,
      width: 480,
      height: 720,
      title: 'Conectare la Instagram',
      autoHideMenuBar: true,
      backgroundColor: '#ffffff',
      webPreferences: { partition: PARTITION, contextIsolation: true, sandbox: true, nodeIntegration: false },
    }));
    w.removeMenu();
    // Paginile care ar deschide ferestre noi rămân în aceeași fereastră.
    w.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https:\/\/([a-z0-9-]+\.)*(instagram|facebook)\.com\//i.test(url)) w.loadURL(url);
      return { action: 'deny' };
    });
    this.pending = new Promise((resolve) => {
      let done = false;
      const finish = async () => {
        if (done) return;
        done = true;
        this.ses.cookies.removeListener('changed', onCookie);
        if (await this.sessionId()) await this.fetchUsername();
        if (!w.isDestroyed()) w.close();
        resolve(await this.status());
      };
      const onCookie = (e, cookie, cause, removed) => {
        if (!removed && cookie.name === 'sessionid' && cookie.value) setTimeout(finish, 1500); // lasă pagina să termine
      };
      this.ses.cookies.on('changed', onCookie);
      w.on('closed', finish);
    });
    w.loadURL(LOGIN_URL);
    return this.pending;
  }

  // Numele contului (@...), cerut o singură dată după conectare. Dacă Instagram nu-l dă, bara arată
  // doar „Conectat la Instagram” (nu insistăm: cererile repetate pot atrage restricții pe cont).
  async fetchUsername() {
    let username = '';
    const [id] = await this.ses.cookies.get({ url: 'https://www.instagram.com', name: 'ds_user_id' });
    const [csrf] = await this.ses.cookies.get({ url: 'https://www.instagram.com', name: 'csrftoken' });
    const urls = [
      id && `https://www.instagram.com/api/v1/users/${id.value}/info/`,
    ].filter(Boolean);
    for (const url of urls) {
      try {
        const r = await this.ses.fetch(url, {
          headers: {
            'X-IG-App-ID': APP_ID,
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRFToken': csrf ? csrf.value : '',
            Referer: 'https://www.instagram.com/',
          },
        });
        if (r.ok) username = ((await r.json()).user || {}).username || '';
      } catch {}
      if (username) break;
    }
    fs.mkdirSync(this.dataDir, { recursive: true });
    fs.writeFileSync(this.infoFile, JSON.stringify({ username }));
    return username;
  }

  // Scrie cookie-urile curente în formatul Netscape (cookies.txt), citit de yt-dlp și gallery-dl.
  // Se rescrie înainte de fiecare descărcare, ca să conțină mereu sesiunea la zi. Rezultat: calea sau null.
  async exportCookies() {
    if (!(await this.sessionId())) return null;
    const cookies = await this.ses.cookies.get({ domain: 'instagram.com' });
    const lines = ['# Netscape HTTP Cookie File', ''];
    for (const c of cookies) {
      const domain = c.domain.startsWith('.') || !c.hostOnly ? '.' + c.domain.replace(/^\./, '') : c.domain;
      lines.push([
        domain,
        domain.startsWith('.') ? 'TRUE' : 'FALSE',
        c.path || '/',
        c.secure ? 'TRUE' : 'FALSE',
        Math.round(c.expirationDate || 0),
        c.name,
        c.value,
      ].join('\t'));
    }
    fs.mkdirSync(this.dataDir, { recursive: true });
    fs.writeFileSync(this.cookiesFile, lines.join('\n') + '\n', { mode: 0o600 });
    return this.cookiesFile;
  }

  async logout() {
    await this.ses.clearStorageData();
    for (const f of [this.infoFile, this.cookiesFile]) fs.rmSync(f, { force: true });
    return this.status();
  }
}

module.exports = { Instagram };
