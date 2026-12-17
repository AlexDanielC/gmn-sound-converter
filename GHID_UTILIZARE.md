# Ghid de utilizare – GMN Sound Converter

*Versiunea 1.0.0 · Windows și Mac · capturile se refac automat la fiecare versiune · ghidul se deschide și din aplicație, cu butonul **Ajutor** (sus, în dreapta)*

**Cuprins:** [Instalarea](#1-instalarea-o-singură-dată) · [Fereastra](#2-fereastra-pe-scurt) · [MP3](#3-descărcarea-unei-piese-în-mp3) · [Video și Audio original](#4-video-mp4-și-audio-original) · [Playlisturi](#5-playlisturi-youtube) · [Canale](#6-canale-youtube) · [Coada și istoricul](#7-mai-multe-descărcări-coada-și-istoricul) · [Numele fișierelor](#8-numele-fișierelor) · [Unde se salvează](#9-unde-se-salvează-fișierele) · [Tema](#10-tema-deschisă-și-tema-întunecată) · [Instagram](#11-instagram) · [TikTok](#12-tiktok) · [Calitatea](#13-despre-calitate) · [Probleme](#14-când-ceva-nu-merge)

## 1. Instalarea (o singură dată)
### Pe Windows
1. Deschide linkul primit: **https://github.com/AlexDanielC/gmn-sound-converter/releases/latest**
   și descarcă fișierul **`GMN-Sound-Converter-Setup-….exe`** din secțiunea *Assets*.
2. Deschide-l cu dublu clic. Instalarea durează câteva secunde, nu cere parolă de administrator și pornește aplicația la final.
   Dacă ai deja o versiune mai veche, installerul o înlocuiește; nu trebuie să dezinstalezi nimic.
3. Pe Desktop apare scurtătura **GMN Sound Converter**.

> **„Windows a protejat computerul”?** Mesajul apare pentru că aplicația e nouă și nu are semnătură digitală
> (o semnătură costă anual). Apasă **„Mai multe informații” → „Rulează oricum”**. Mesajul apare doar la instalare.

La prima pornire, aplicația instalează singură componenta de descărcare. Durează câteva secunde, iar progresul apare jos, în dreapta.

### Pe Mac
Merge pe orice Mac cu macOS 12 sau mai nou, cu procesor Apple (M1, M2, M3, M4) sau Intel: același fișier pentru toate.
1. Din același link, descarcă fișierul **`GMN-Sound-Converter-…-Mac.dmg`**.
2. Deschide-l și trage iconița **GMN Sound Converter** peste folderul **Aplicații** (Applications).
3. Deschide aplicația din **Aplicații** sau din Launchpad.

> **„Apple nu a putut verifica…”** la prima deschidere? Mesajul apare pentru că aplicația nu are semnătura Apple (costă anual).
> Apasă **Gata** (nu „Mută la coș”), apoi deschide **Setări sistem › Confidențialitate și securitate**, coboară până jos
> și apasă **Deschide oricum** lângă *GMN Sound Converter*. Confirmă cu parola sau cu Touch ID. Se face o singură dată.
>
> Dacă macOS spune că aplicația **„este deteriorată”**, deschide aplicația **Terminal** și scrie, apoi apasă Enter:
> `xattr -cr "/Applications/GMN Sound Converter.app"`. După asta, aplicația se deschide normal.

La prima descărcare, macOS poate întreba dacă aplicația are voie să folosească folderul **Desktop** (acolo ajung fișierele): apasă **Permite**.
Pe Mac, scurtăturile folosesc tasta `Cmd` în loc de `Ctrl` (de exemplu `Cmd+V` pentru lipire). Progresul apare pe iconița din Dock.

### Versiunile noi
Când apare o versiune nouă, jos, în stânga, apare **Versiune nouă: … – descarcă**. Clic pe el deschide pagina de descărcare.
Instalezi versiunea nouă peste cea veche (pe Mac, o tragi din nou în **Aplicații** și alegi **Înlocuiește**). Setările, istoricul și fișierele rămân.

## 2. Fereastra pe scurt
![Fereastra aplicației](docs/capturi/gol.png)

De sus în jos:
- **Sus, în dreapta**: butonul **Ajutor** (acest ghid) și comutatorul de temă ☀ / ☾.
- **Platforma**: YouTube, Instagram sau TikTok. Când lipești un link, fila potrivită se alege singură.
- **Câmpul pentru link**, cu butonul **Lipește**. Pe fila YouTube poți scrie și numele unui canal, de exemplu `@numecanal`.
- **Ce vrei să descarci?**: formatul (pe YouTube: Audio MP3, Video MP4 sau Audio original; pe Instagram și TikTok: Postarea întreagă sau Doar sunetul). Îl alegi o dată și aplicația îl ține minte.
- Sub formate apare lista **Descărcări**: cea în curs, cele care așteaptă și ultimele descărcări (istoricul).
- **Secțiunile își schimbă locul după ce faci.** Cea cu care lucrezi acum urcă imediat sub formate:
  - deschizi un cont de Instagram sau TikTok, un canal sau un playlist: panoul lui apare deasupra listei **Descărcări**;
  - pornești o descărcare: lista **Descărcări** urcă deasupra panoului, iar fereastra derulează singură până la ea.
- **Jos de tot, Salvează în**: folderul în care ajung fișierele, cu butonul **Schimbă folderul**.
- **Subsolul**: versiunea aplicației și, când e cazul, **Versiune nouă: … – descarcă** (vezi [Versiunile noi](#versiunile-noi)).

## 3. Descărcarea unei piese în MP3
1. În YouTube, copiază linkul clipului (din bara browserului sau din **Distribuie → Copiază linkul**).
2. În aplicație, apasă **Lipește**. Poți și să dai clic în câmp și să apeși `Ctrl+V` (pe Mac, `Cmd+V`).
   În locul butonului „Lipește” apare **săgeata**:

   ![Link lipit](docs/capturi/link.png)

3. Apasă **săgeata** sau tasta **Enter** (pe Mac, **Return**). Enter merge de oriunde din fereastră, și după ce ai ales formatul, cât timp în câmp e un link. Sub formate, în lista **Descărcări**, apare cardul, cu coperta, titlul și progresul:

   ![Descărcare în curs](docs/capturi/descarcare.png)

4. Gata! Fișierul are copertă și titlu.
   - **Redă** îl pornește direct în playerul tău.
   - **Arată fișierul** deschide folderul cu fișierul selectat.

   ![Descărcare terminată](docs/capturi/gata.png)

**Bine de știut**
- Dacă linkul e dintr-un playlist, alegi sub câmp dacă descarci doar clipul sau tot playlistul (vezi [Playlisturi](#5-playlisturi-youtube)).
- Dacă fișierul e deja în folder, aplicația nu îl mai descarcă și îți spune asta.

## 4. Video MP4 și Audio original
![Video MP4](docs/capturi/video.png)

- **Video MP4** se descarcă într-un format care merge **peste tot**: telefon, TV, calculator sau programe de editare.
  - Sub formate apare **Calitatea video**: **Maximă** (implicit, cea mai bună calitate care merge peste tot, de obicei 1080p), **1080p**, **720p**, **480p** sau **360p**.
  - O calitate mai mică înseamnă un fișier mai mic. Pe card vezi calitatea și mărimea estimată.
  - Clipurile ajung în folderul **Video**.
- **Audio original** salvează sunetul exact cum e pe YouTube, ca fișier **M4A**, fără nicio conversie, cu copertă și titlu.
  Merge în orice player, inclusiv pe iPhone și în iTunes.

## 5. Playlisturi YouTube
**Linkul unui playlist** (de exemplu `youtube.com/playlist?list=…`, din **Distribuie** pe pagina playlistului): lipește-l și apasă săgeata.
Se deschide lista clipurilor:

![Lista unui playlist](docs/capturi/playlist.png)

- Fiecare clip are o **bifă**. **Bifează tot** și **Debifează tot** sunt sus, în dreapta listei.
- Clipurile pe care **le-ai descărcat deja** au ✓ și data și sunt **nebifate**, ca să nu le descarci de două ori. Le poți bifa oricând.
- Clipurile private sau șterse apar estompate și nu se pot bifa.
- Deasupra listei scrie ce primești și unde, de exemplu *Se salvează ca MP3 320 kbps, în Audio › Hituri vara 2026*.
  Formatul e cel ales la **Ce vrei să descarci?** (MP3, MP4 sau Audio original).
- Apasă **Descarcă (n)**. Clipurile intră în coadă și se descarcă pe rând.

**Un clip dintr-un playlist** (linkul are și `&list=…`): sub câmp apare alegerea **Doar clipul** sau **Tot playlistul**, cu numărul de clipuri.
Aplicația ține minte ce ai ales ultima dată.

![Clip dintr-un playlist](docs/capturi/playlist-link.png)

**În lista Descărcări**, tot playlistul are **un singur card**: ce clip se descarcă acum, „4 din 6” și progresul total.
**Vezi clipurile** arată fiecare clip cu starea lui (✓ gata, ▶ acum, ✕ nu a reușit). ✕ din dreapta oprește tot playlistul; clipurile terminate rămân salvate.

![Playlistul în coadă](docs/capturi/playlist-coada.png)

**Ce primești**
- Toate clipurile ajung într-un **subfolder cu numele playlistului**, de exemplu `Audio\Hituri vara 2026\`. La final, **Deschide folderul** îl deschide.
- Fiecare fișier are ca **album** numele playlistului și ca **număr de piesă** poziția din playlist. În player și pe telefon, piesele apar grupate, în ordinea din playlist.
- În istoric, fiecare piesă apare separat.
- Mix-urile făcute automat de YouTube („Mix – …”) nu se pot citi ca playlist; la ele se descarcă doar clipul.

## 6. Canale YouTube
**Linkul unui canal** (de exemplu `youtube.com/@numecanal`) sau doar **`@numecanal`**, scris pe fila YouTube: apasă săgeata.
Se deschide pagina canalului, cu poza, numele și trei file:

![Canalul YouTube](docs/capturi/canal.png)

- **Clipuri**: clipurile canalului, cele mai noi primele. Se încarcă **câte 30**; restul, la **Mai multe**.
- **Shorts**: clipurile scurte (verticale).
- **Playlisturi**: playlisturile canalului. Clic pe unul îi deschide lista cu bife, ca la [Playlisturi](#5-playlisturi-youtube).

Cum alegi:
- La deschidere **nu e nimic bifat** (un canal poate avea sute de clipuri). Bifează clipurile dorite sau apasă **Bifează tot** pentru cele încărcate în fila deschisă.
- Bifele rămân când treci de la **Clipuri** la **Shorts**: poți alege din amândouă și le descarci deodată.
- Ce **ai descărcat deja** are ✓ și data.
- Deasupra grilei scrie ce primești și unde, de exemplu *Se salvează ca MP3 320 kbps, în Audio › Numele canalului*.
- Apasă **Descarcă (n)**. Clipurile intră în coadă pe **un singur card**, ca la playlist, și ajung într-un **subfolder cu numele canalului**.
  Canalul rămâne deschis, ca să mai poți alege și altele; cele trimise apar „în coadă”.

Dacă linkul e chiar al filei Shorts sau Playlisturi (`youtube.com/@numecanal/shorts`), canalul se deschide direct pe fila aceea.

## 7. Mai multe descărcări: coada și istoricul
![Coada de descărcări](docs/capturi/coada.png)

- **Nu trebuie să aștepți.** Lipește linkul următor și apasă săgeata cât timp se descarcă altceva.
  Descărcările se fac **pe rând, una câte una**; cele care așteaptă apar sub cea în curs.
- **Mai multe linkuri deodată**: copiază mai multe linkuri de YouTube (de exemplu dintr-un mesaj) și lipește-le în câmp. Intră toate în coadă.
- **Instagram și TikTok**: butonul **Descarcă** din previzualizare pune postarea în aceeași coadă. Poți închide previzualizarea și deschide alt link.
- **Anulare**: ✕ din dreapta cardului. Descărcarea în curs se oprește, iar fișierul neterminat se șterge.
  Când sunt mai mult de 2 în listă, apare și **Anulează tot**.
- **„Ai mai descărcat asta pe … (MP3)”**: dacă pui din nou ceva ce ai descărcat deja, cardul îți spune când și în ce format.
  E doar o informare: descărcarea merge mai departe. La Instagram și TikTok, postările descărcate deja au bifa ✓ în grila contului.

**Istoricul**
- Aplicația ține minte ultimele **200** de descărcări, și după ce o închizi.
- În listă se văd ultimele 5. Restul apar cu **Vezi tot**.
- **Redă** și **Arată fișierul** merg și pe descărcările mai vechi. Dacă ai mutat sau ai șters fișierul, cardul spune **„Fișierul nu mai există”**.
- **Golește istoricul** (sus, în dreapta listei) șterge doar lista. Fișierele rămân unde sunt.

**Scurtături**
- **Linkul copiat apare singur.** Copiezi un link în browser și revii în aplicație: dacă câmpul e gol, linkul e deja acolo.
  Nu se descarcă nimic până nu apeși săgeata.
- **Trage linkul în fereastră.** Prinde linkul (sau adresa din bara browserului) cu mouse-ul și lasă-l oriunde în aplicație.
  De pe YouTube începe direct descărcarea; Instagram și TikTok se deschid în previzualizare.
- **Pe taskbar** (pe Mac, în Dock), iconița aplicației arată progresul. Când totul e gata și lucrezi în altă fereastră, iconița clipește.

## 8. Numele fișierelor
- **Muzică**: `Artist - Titlu`, de exemplu `Inna - Flashbacks.mp3`.
- **Restul clipurilor** (filme, vloguri, rețete, tutoriale): doar titlul, de exemplu `Cum faci cozonac pufos.mp4`.
- Din nume se scot automat adaosurile care nu țin de el: „(Official Video)”, „Lyrics”, „4K”, „60fps”, emoji și hashtag-uri (#shorts).

## 9. Unde se salvează fișierele
- Implicit, pe Desktop, în folderul **GMN Sound Converter**, cu câte un subfolder pentru fiecare tip: **Audio** (muzică), **Video** (clipuri) și **Poze**.
- Secțiunea **Salvează în**, din partea de jos a ferestrei, arată mereu folderul pentru formatul ales.
  La **Postarea întreagă** de pe Instagram și TikTok apar două rânduri: **Clipurile** și **Pozele**.
  - **Clic pe cale**: se deschide folderul.
  - **Schimbă folderul**: alegi alt loc. Alegerea e ținută minte.

## 10. Tema deschisă și tema întunecată
Aplicația pornește cu **tema deschisă**. Pentru tema întunecată apasă ☾, sus, în dreapta. Alegerea e ținută minte.

![Tema întunecată](docs/capturi/gol-dark.png)

## 11. Instagram
La Instagram, aplicația **nu descarcă nimic automat**: întâi îți arată pozele și clipurile, iar tu alegi ce salvezi.

### Conectarea (o singură dată)
Instagram nu mai lasă pe nimeni să vadă story-uri, profiluri sau poze fără cont. De aceea, la prima folosire:
1. Pe fila **Instagram**, apasă **Conectează-te**.
2. Se deschide pagina oficială de login Instagram. Te conectezi acolo, iar aplicația nu vede parola.
3. Fereastra se închide singură, iar bara arată **Conectat la Instagram ca `@numecont`** (numele apare dacă te-ai conectat cu numele de utilizator, nu cu email sau telefon). Conectarea rămâne ținută minte.

![Conectarea la Instagram](docs/capturi/instagram.png)

> **Recomandare:** folosește un **cont secundar**, nu contul tău principal. Instagram poate cere verificări
> sau poate restricționa temporar conturile folosite des pentru descărcări.

### Dintr-un link
Lipește linkul unei postări, al unui reel, al unui story sau al unui moment evidențiat și apasă săgeata.
Se deschide **previzualizarea**:

![Previzualizarea](docs/capturi/previzualizare.png)

- La carusele și story-uri treci de la un element la altul cu săgețile **‹ ›** sau cu tastele ← →. Clipurile pornesc singure.
- **Descarcă poza / Descarcă clipul**: salvează elementul afișat în folderul aplicației.
- **Descarcă tot (N)**: salvează toată postarea.
- **Clic dreapta pe poză sau clip**: **Salvează ca…** (alegi tu locul, numele e deja completat) sau **Copiază poza**.
- Dacă doar te uiți și închizi (**Închide**, **Esc** sau clic în afara ferestrei), nu se salvează nimic.

### După numele contului
Pe fila **Instagram**, scrie în câmp numele contului (de exemplu `gmn.sound` sau `@gmn.sound`) și apasă săgeata. Apar poza și numele contului, cu trei file:

![Profilul unui cont](docs/capturi/profil.png)

- **Story-uri active**: story-urile din ultimele 24 de ore, fiecare separat.
- **Momente evidențiate**: câte o miniatură pentru fiecare moment, cu titlul lui.
- **Postări**: câte o miniatură pe postare. **▶** înseamnă clip, iar o cifră înseamnă un carusel cu atâtea elemente.

**Clic pe poza de profil** o deschide mare, la rezoluția maximă (1080×1080), cu **Descarcă poza**.
**Clic pe o miniatură** o deschide în previzualizare. **Descarcă tot** salvează tot ce e încărcat în fila respectivă,
iar **Mai multe** încarcă următoarele postări sau momente. Ce ai descărcat primește bifa ✓.

### Ce primești
- **Postarea întreagă**: pozele ca **JPG** la rezoluția originală (în folderul **Poze**), clipurile ca **MP4** care merge peste tot (în folderul **Video**).
  Reels-urile se descarcă la **1080p** cu butoanele *Descarcă*. Prin *Salvează ca…* clipurile sunt la 720p.
- **Doar sunetul**: **MP3 320 kbps** cu copertă, în folderul **Audio**. Dacă reel-ul are o melodie cunoscută, fișierul se numește `Artist - Piesă`.
- **Numele fișierelor**: `cont - primele cuvinte din descriere`, fără emoji și hashtag-uri.
  Story-urile se numesc `cont - story 14.12.2026`, iar elementele dintr-un carusel sunt numerotate: `(1)`, `(2)`…

**Bine de știut**
- **Momentele evidențiate și „Mai multe” se încarcă mai greu, intenționat.** Aplicația face pauze de câteva secunde
  între cererile către Instagram, ca să nu atragă atenția asupra contului.
- **Conturile private** se văd doar dacă contul tău le urmărește.

## 12. TikTok
Funcționează exact ca Instagram, dar **fără cont**: TikTok arată liber conținutul public.

![TikTok](docs/capturi/tiktok.png)

- **Dintr-un link**: lipește linkul unui clip sau al unei postări cu poze (merg și linkurile scurte `vm.tiktok.com`) și apasă săgeata.
  Se deschide previzualizarea, cu **Descarcă**, **Descarcă tot** și clic dreapta **Salvează ca…**.
- **După numele contului**: pe fila **TikTok**, scrie numele (de exemplu `gmn.sound`) și apasă săgeata. Apare fila **Postări**, câte 12 odată, cu **Mai multe**.
  **Clic pe poza de profil** o deschide mare, cu **Descarcă poza**.

### Ce primești
- **Postarea întreagă**: clipurile **fără watermark**, la **1080p**, ca MP4 care merge peste tot (folderul **Video**).
  TikTok oferă 1080p doar într-un format care nu merge pe toate dispozitivele, așa că aplicația îl convertește. Durează cam cât clipul.
  La postările cu poze se descarcă toate pozele (folderul **Poze**).
- **Doar sunetul**: MP3 cu copertă (folderul **Audio**). TikTok păstrează sunetul la cel mult 128 kbps, iar aplicația îl lasă exact așa:
  convertit la 320 kbps ar fi doar mai mare, nu mai bun. La postările cu poze se descarcă melodia lor.
- Prin **Salvează ca…**, clipurile sunt la 540p (varianta deja compatibilă). 1080p iese doar prin **Descarcă clipul**.

## 13. Despre calitate
- **MP3 320 kbps** e cea mai mare calitate a formatului MP3 și merge pe orice dispozitiv.
- YouTube păstrează sunetul la aproximativ 128–256 kbps. Un MP3 320 nu poate suna mai bine decât sursa.
  Pentru sunetul exact al sursei, alege **Audio original** (M4A).

## 14. Când ceva nu merge
| Mesaj | Ce faci |
|---|---|
| „Linkul nu pare să fie de pe YouTube, TikTok sau Instagram.” | Copiază din nou linkul (din bara browserului sau din „Distribuie”). |
| „Clipul este privat / nu este disponibil.” | Clipul nu poate fi descărcat de nimeni. |
| „Playlistul nu există, e privat sau nu poate fi citit.” | Playlistul trebuie să fie public sau nelistat. Mix-urile făcute de YouTube nu se pot citi. |
| „Canalul nu există pe YouTube.” | Verifică numele: e cel de după @ din adresa canalului (de exemplu `youtube.com/@numecanal`). |
| „Nu există conexiune la internet…” | Verifică internetul și încearcă din nou. |
| „YouTube cere confirmarea că nu ești robot.” | Așteaptă câteva minute și încearcă din nou. |
| „Instagram limitează temporar descărcările.” | Instagram a observat prea multe cereri. Încearcă din nou peste câteva minute. |
| „Instagram a cerut din nou conectarea.” | Apasă **Deconectează**, apoi **Conectează-te** și intră din nou în cont. |
| „Postarea nu există, a fost ștearsă sau contul este privat.” | Verifică linkul. La conturile private, contul tău trebuie să le urmărească. |
| Jos, în dreapta: „Componenta de descărcare nu s-a putut pregăti” | De obicei lipsește internetul. Verifică-l și repornește aplicația. |

**Ce e „componenta de descărcare”?** E programul care preia efectiv clipurile (yt-dlp). YouTube își schimbă des site-ul,
iar componenta trebuie ținută la zi ca descărcarea să meargă în continuare. Aplicația o actualizează singură la fiecare pornire, fără să faci nimic.
Pentru Instagram există o a doua componentă (gallery-dl), verificată o dată pe săptămână și imediat după o eroare neclară.

## 15. Notă legală
Descarcă doar conținut propriu, conținut liber de drepturi sau conținut pentru care ai permisiunea autorului.
