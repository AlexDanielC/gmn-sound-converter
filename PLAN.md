# GMN Sound Converter – planul proiectului

> Document viu: se actualizează la fiecare decizie. Nicio etapă nu începe fără acordul lui Alex.

## 1. Ideea
O aplicație desktop pentru Windows, foarte simplă, care descarcă muzică și clipuri de pe YouTube **la cea mai înaltă calitate**:
fără reclame și pop-up-uri, cu cât mai puține clicuri. Interfața e premium, în identitatea vizuală **GMN Sound**.

## 2. Decizii luate (14.12.2026)
| Subiect | Decizie |
|---|---|
| Platformă | **Aplicație desktop Windows**, instalată local, cu scurtătură pe Desktop. Fără server. |
| Depozit GitHub | **Public**: `AlexDanielC/gmn-sound-converter` |
| Formate | **MP4 compatibil peste tot** (H.264 + AAC stereo; implicit calitatea maximă compatibilă, de obicei 1080p; alegere 1080p/720p/480p/360p) · **MP3 320 kbps** · **Audio original M4A** (fără conversie). Fără formate „de cinema” (AV1/VP9, 4K) – decis 14.12.2026 |
| Limbă | **Română** |
| Identitate vizuală | `Desktop\GMN-Sound-Brand-Kit` (logo-primary white/black, culori Ink #0B0B0D / White / Graphite #6E6E73 / Fog #F2F2F3, font Jost) |
| Tema | **Deschisă implicit** (14.12.2026); întunecată la un clic; iconița aplicației = varianta albă |
| Culoare de accent | **Ambră caldă `#E3A93B`** pe fond Ink – aleasă de Claude, se poate schimba oricând |
| Folder de salvare | Implicit **`Desktop\GMN Sound Converter`**; **Audio, Video și Poze separat, schimbabile oricând** din secțiunea „Salvează în” (vizibilă, cu indicație la prima folosire) |
| Numele fișierelor | `Artist - Titlu.mp3` / `.mp4` / `.m4a` |
| Clip / Playlist | **Comutator „Clip · Playlist”** lângă câmpul de link, ținut minte. Fără pop-up: în modul Clip se descarcă doar clipul, chiar dacă linkul e dintr-un playlist |
| Pop-up-uri | **Doar cele necesare** (ex. o eroare reală). Restul = mesaje discrete în pagină |
| Interfața | **Electron** (aprobat 14.12.2026): Node era deja instalat, dezvoltare simplă; aplicația are ~145 MB |
| Numele | **GMN Sound Converter** (decis 14.12.2026, înainte „GMNSound YT Converter”); depozitul GitHub: `gmn-sound-converter` |
| Direcția | **Converter general** (YouTube, TikTok, Instagram), **aplicație locală Windows + macOS**, fără server (decis 14.12.2026; Alex poate reveni la un server pe Raspberry Pi mai târziu) |
| Mac | Copie identică a aplicației de Windows; se face când Alex revine de pe un macOS. La fiecare versiune nouă, ambele se actualizează simultan |
| Colegii | Aplicația trebuie să ruleze și la colegi: **un singur installer** dintr-un link, fără GitHub/VS Code, fără instalări separate |
| Instagram (15.12.2026) | Fără cont nu merge nimic (verificat), deci **conectare o singură dată cu un cont secundar**, în fereastra oficială de login (aplicația nu vede parola). **Fără descărcare automată**: previzualizare, apoi „Descarcă” / „Descarcă tot” / clic dreapta „Salvează ca…”. Căutare după numele contului (story-uri, momente evidențiate, postări). **Pauzele dintre cereri rămân cele implicite (6–12 s)**: încărcare mai lentă, dar contul e protejat (decizia lui Alex) |
| Motoare | **yt-dlp** (YouTube, reels la 1080p) + **gallery-dl** (Instagram: citirea postărilor, story-urilor, profilurilor); ambele se descarcă și se actualizează singure |

## 3. Cum funcționează (fluxul propus)
1. **Copiezi un link YouTube** (oriunde: browser, WhatsApp…) → aplicația îl detectează singură.
2. Apare **cardul piesei**: copertă, titlu, canal, durată + butoanele mari **MP3**, **MP4** și **Original**.
3. **Un clic** → descărcarea pornește în coadă, cu progres; la final „Deschide folderul”.
- Alternative: **„Lipește linkul”** (câmpul clasic) și **tragerea linkului** în fereastră.
- Fișierele merg direct în folderul ales o singură dată (fără întrebări la fiecare descărcare).

## 4. Tehnic (decizia dezvoltării)
- Motorul: **yt-dlp** (extragerea celor mai bune fluxuri) + **ffmpeg** (îmbinarea video+audio, conversia MP3, coperta și etichetele piesei).
- Interfața: **Electron**. Installer NSIS (electron-builder), fără drepturi de administrator, cu scurtătură pe Desktop.
- yt-dlp se descarcă la prima pornire în `%APPDATA%\GMN Sound Converter\bin` și se actualizează la fiecare pornire a aplicației; ffmpeg vine în installer (`ffmpeg-static`).
- YouTube cere de la sfârșitul lui 2025 un „JS runtime” pentru yt-dlp: îl folosim pe **Electron însuși în mod Node** (`ELECTRON_RUN_AS_NODE`), deci colegii nu instalează nimic în plus.
- Distribuire: **GitHub Releases** (depozitul e public, linkul de descărcare merge fără cont). Publicarea unei versiuni – doar cu acordul lui Alex.
- Calitate: video = cel mai bun flux disponibil (1080p / 4K / 8K) + cel mai bun audio; MP3 = 320 kbps CBR, cu copertă și titlu/artist în fișier.
- Notă onestă: YouTube păstrează audio la ~160 kbps (Opus) / 256 kbps (AAC). MP3 320 nu adaugă calitate peste sursă – de aceea există și „Original”.

## 5. Etapele (refăcute 14.12.2026 – fiecare se discută înainte)
| Versiune | Etapă |
|---|---|
| v0.1.0 ✅ | Scheletul aplicației: fereastra cu logo-ul GMN Sound, „Lipește linkul”, o descărcare MP3 funcțională + installerul pentru colegi |
| v0.1.1 ✅ | yt-dlp se actualizează la fiecare pornire; prima versiune publicată (GitHub Releases) |
| v0.2.1 ✅ | Numele nou **GMN Sound Converter**; setările, componenta de descărcare și folderul de pe Desktop se mută automat |
| v0.2.0 ✅ | **Interfața nouă**: temă întunecată/deschisă (logo-ul se schimbă), logo mare în centru, file YouTube / TikTok / Instagram (ultimele două „indisponibil momentan”), formate alese o dată și ținute minte, „Lipește” → săgeata „Descarcă”, secțiunea „Salvează în” cu „Schimbă folderul”, versiunea vizibilă |
| v0.3.0 ✅ | YouTube: **Video MP4** mereu compatibil (H.264 + AAC stereo; Maximă/1080p/720p/480p/360p) + **Audio original** M4A + butonul **„Redă”** |
| v0.4.0 ✅ | **Ghidul în aplicație** (butonul „Ghid”), cardul sub „Ce vrei să descarci?”, „Salvează în” mereu jos, doar „Redă” + „Arată fișierul”, tema deschisă implicită, iconița albă, nume de fișiere mai curate (muzică vs. restul) |
| v0.5.0 ✅ | **Instagram**: conectarea cu un cont secundar (fereastra oficială de login); din link (postări, reels 1080p, carusele, story-uri, momente evidențiate) și după numele contului (story-uri active, momente evidențiate, postări); previzualizare fără descărcare automată, „Descarcă” / „Descarcă tot” / clic dreapta „Salvează ca…”; doar sunetul MP3 320 |
| v0.6.0 ✅ | **TikTok** (fără cont): link și căutare după cont, previzualizare, clipuri fără watermark la 1080p (H.265 → H.264), postări cu poze, doar sunetul; **poza de profil** la clic (Instagram și TikTok); logo-ul orizontal actualizat. Story-urile TikTok (cer cont) – nu deocamdată (decizia lui Alex) |
| v0.7.0 ✅ | **Coada de descărcări** (una câte una, pe rând; mai multe linkuri YouTube deodată; Instagram/TikTok în aceeași coadă), **anulare** (✕, „Anulează tot”), **istoricul** ultimelor 200 (5 la vedere + „Vezi tot”, „Fișierul nu mai există”, „Golește istoricul”), **„Ai mai descărcat…”** (informare, nu blochează – ideea lui Alex), **linkul copiat** apare singur în câmp (fără descărcare automată), **link tras** în fereastră, **progres pe taskbar** |
| v0.8.0 ✅ | **Playlisturi YouTube**: fără comutator – linkul de playlist deschide lista; la un clip din playlist, alegerea „Doar clipul / Tot playlistul” (ținută minte); lista cu bife (cele descărcate deja: ✓ și nebifate), subfolder cu numele playlistului, album + numărul piesei în fișier, un singur card în „Descărcări” (clipurile la „Vezi clipurile”), fiecare piesă separat în istoric; Mix-urile YouTube nu se pot citi (doar clipul) |
| v0.9.0 ✅ | **Canal YouTube**: linkul canalului sau „@canal” pe fila YouTube → filele **Clipuri / Shorts / Playlisturi** (câte 30, „Mai multe”), grilă cu bife (nimic bifat la deschidere – decizia lui Alex), bifele rămân între file, un singur card în coadă, subfolder cu numele canalului (fără album/număr de piesă); un playlist al canalului deschide lista cu bife. „@nume” pe fila YouTube = canal YouTube (înainte: Instagram) |
| v1.0.0 ✅ | **Varianta finală, Windows + macOS în aceeași zi** (decis 17.12.2026): mesaj discret „Versiune nouă disponibilă” în subsol (fără pop-up), trecerea finală prin toate funcțiile, ghidul complet; **Mac**: installer `.dmg` construit pe GitHub Actions (Apple Silicon + Intel), adaptările de Mac (Dock, motoarele de Mac), testat de Alex pe laptopul lui. **Fără semnătură digitală** (Windows și Mac) – pașii de deschidere explicați în ghid |
| final | **Montajul before/after** cu procesul de dezvoltare (ca la „Eu Știu!”) |

**Unde am rămas (17.12.2026):** v1.0.0 (varianta finală, Windows + Mac) e construită; installerul de Mac vine din GitHub Actions („Installer Mac”, `gh workflow run mac.yml -f tag=v1.0.0`). Alex o testează pe Mac. Urmează **montajul before/after**.

## 6. Documentație (de la început)
- `CHANGELOG.md` – istoricul versiunilor.
- `GHID_UTILIZARE.md` – ghidul de utilizare, cu **capturi refăcute automat** la fiecare versiune (`docs/capturi/`).
- `CLAUDE.md` – regulile proiectului pentru Claude.
- **Clipul before/after** (sistemul de la „Eu Știu!”): la finalul fiecărei etape, capturi în
  `Documents\gmn-converter-clip\<data>_etapa-X\` (în afara depozitului); la final, montajul cu toate etapele.

## 7. De stabilit pe parcurs
- Semnătura digitală: **fără** (decis 17.12.2026), pe Windows și pe Mac; ghidul explică „Rulează oricum” / „Deschide oricum”.
- Versiunile noi: **mesaj discret în subsol** când apare un release nou pe GitHub (decis 17.12.2026), nu actualizare automată.

- Legal: descărcarea e permisă pentru conținutul propriu sau liber de drepturi – notă în ghid.
