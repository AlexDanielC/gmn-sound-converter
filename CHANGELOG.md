# Istoricul versiunilor

## v1.0.0 – 17.12.2026 · Varianta finală, Windows și Mac
- **Versiunea de Mac**: același installer (`.dmg`) pentru Mac-urile cu procesor Apple (M1–M4) și cu Intel, macOS 12 sau mai nou. Aplicația e identică cu cea de Windows.
  - Butoanele ferestrei stau în stânga sus, meniul de sus e în română, iar `Cmd+C` / `Cmd+V` merg în câmpul de link.
  - Progresul descărcărilor apare pe iconița din Dock.
  - Programele de descărcare se instalează și se actualizează singure, în varianta lor de Mac.
  - Programul de descărcare pentru YouTube vine pe Mac în varianta despachetată: pornește în sub o secundă, nu în ~20 de secunde la fiecare clip, cât dura verificarea făcută de macOS la fiecare pornire. Aplicația îl actualizează singură, după ultima versiune de pe GitHub.
  - **Instagram și TikTok** sunt la fel de rapide pe Mac: componenta lor (gallery-dl) rulează printr-un Python propriu al aplicației, instalat o singură dată (~22 MB). Pornește în sub o secundă, nu în ~20 de secunde la fiecare citire, și se actualizează ca pe Windows.
- **Secțiunile își schimbă locul după ce faci.** Cea cu care lucrezi acum urcă imediat sub „Ce vrei să descarci?”:
  - un cont, un canal sau un playlist deschis apare deasupra istoricului;
  - când pornești o descărcare, lista **Descărcări** urcă deasupra lui și fereastra derulează lin până la ea.
- **Enter (pe Mac, Return) face exact ce face săgeata**, de oriunde din fereastră, cât timp în câmp e un link: și după ce ai ales formatul sau calitatea. Pe Mac, Enter nu pornea descărcarea după un clic pe un buton.
- **Versiune nouă: … – descarcă**: un link discret în subsol, doar când apare o versiune nouă pe GitHub. Fără pop-up.
- Ghidul are pașii de instalare pe Mac (inclusiv „Deschide oricum”) și explică versiunile noi.

## v0.9.0 – 17.12.2026 · Canale YouTube
- **Linkul unui canal** (`youtube.com/@numecanal`) sau doar **`@numecanal`**, scris pe fila YouTube, deschide pagina canalului: poza, numele și filele **Clipuri · Shorts · Playlisturi**.
- Clipurile apar într-o **grilă cu bife**, câte 30, cu **Mai multe** pentru restul. La deschidere nu e nimic bifat; **Bifează tot** bifează ce e încărcat în fila deschisă.
- Bifele rămân când treci de la Clipuri la Shorts, așa că poți alege din amândouă deodată. Ce ai descărcat deja are ✓ și data.
- **Descarcă (n)** pune clipurile alese în coadă, pe **un singur card**, într-un **subfolder cu numele canalului**. Canalul rămâne deschis, ca să mai alegi.
- **Playlisturi**: clic pe un playlist al canalului îi deschide lista cu bife.
- Linkul filei Shorts sau Playlisturi (`youtube.com/@numecanal/shorts`) deschide canalul direct pe fila aceea.
- **`@numecanal`** pe fila YouTube înseamnă acum un canal YouTube. Pentru un cont de Instagram, scrie numele pe fila Instagram.

## v0.8.0 – 17.12.2026 · Playlisturi YouTube
- **Linkul unui playlist** deschide lista clipurilor: miniatură, titlu, durată și o bifă pentru fiecare. **Descarcă (n)** le pune în coadă.
- **Clip dintr-un playlist** (`watch?v=…&list=…`): sub câmp apare **Doar clipul / Tot playlistul (8)**. Alegerea e ținută minte.
- **Ce ai descărcat deja** are ✓ și data și rămâne **nebifat**, ca să nu descarci de două ori. Îl poți bifa oricând. Clipurile private sau șterse apar estompate și sunt sărite.
- **Subfolder cu numele playlistului**, de exemplu `Audio\Hituri vara 2026\`.
- **Album și număr de piesă** în fișier: numele playlistului și poziția din playlist. În player și pe telefon, piesele apar grupate și în ordine.
- **Un singur card** în „Descărcări” pentru tot playlistul: clipul de acum, „3 din 24”, progresul total și **Vezi clipurile**. La final, **Deschide folderul**. În istoric, fiecare piesă apare separat.
- Mix-urile generate de YouTube („Mix – …”) nu se pot citi; la ele se descarcă doar clipul.

## v0.7.2 – 15.12.2026
- Jos, în stânga, lângă versiune: **© Alex Daniel Chișea**, cu anul curent (se actualizează singur).

## v0.7.1 – 15.12.2026
- Informarea despre descărcările repetate spune acum simplu **„Ai mai descărcat asta pe … (MP3)”**, fără „piesa” sau „clipul”: poate fi orice video, nu doar muzică.

## v0.7.0 – 15.12.2026 · Coada de descărcări, istoricul
- **Coada de descărcări**: poți adăuga linkuri cât timp se descarcă altceva. Se descarcă pe rând, una câte una.
  - Poți lipi **mai multe linkuri YouTube deodată** (copiate împreună, pe rânduri sau separate prin spațiu).
  - **Descarcă** din previzualizarea Instagram/TikTok intră în aceeași coadă; poți deschide alt link între timp.
- **Anulare**: ✕ pe fiecare card. Cea în curs se oprește, iar fișierul neterminat se șterge. **Anulează tot** apare când sunt mai mult de 2.
- **Istoricul**: aplicația ține minte ultimele 200 de descărcări, și după repornire.
  - În listă se văd ultimele 5; restul, la **Vezi tot**.
  - Dacă un fișier a fost mutat sau șters, cardul spune **„Fișierul nu mai există”**.
  - **Golește istoricul** șterge doar lista, nu și fișierele.
- **„Ai mai descărcat asta pe … (MP3)”**: o informare pe card când pui din nou ceva descărcat deja. Nu oprește descărcarea.
  La Instagram și TikTok, postările descărcate deja au bifa ✓ în grila contului, iar previzualizarea spune când le-ai descărcat.
- **Linkul copiat** apare singur în câmp când revii în aplicație (doar dacă e gol). Se descarcă numai după ce apeși săgeata.
- **Link tras cu mouse-ul** din browser în fereastră: YouTube începe direct, Instagram și TikTok se deschid în previzualizare.
- **Taskbar**: progresul apare pe iconița aplicației; când totul e gata și lucrezi în altă fereastră, iconița clipește.

## v0.6.0 – 15.12.2026 · TikTok, poza de profil
- **Fila TikTok funcționează**, fără cont. Merge la fel ca Instagram:
  - din link (clipuri, postări cu poze, linkuri scurte `vm.tiktok.com`) sau după numele contului (fila **Postări**);
  - previzualizare, **Descarcă**, **Descarcă tot**, clic dreapta **Salvează ca…**.
- **Clipurile TikTok** vin **fără watermark**, la **1080p**, convertite în H.264 ca să meargă peste tot. TikTok dă 1080p doar în H.265.
- **Postările cu poze** se descarcă integral. Melodia lor iese la **Doar sunetul**.
- **Doar sunetul** la TikTok: MP3 la calitatea originală (cel mult 128 kbps la sursă), cu copertă.
- **Poza de profil**, la Instagram și TikTok: clic pe poza contului o deschide mare (Instagram 1080×1080, TikTok la mărimea originală), cu **Descarcă poza**.
- **Logo-ul orizontal** din colțul din stânga sus e cel actualizat din kitul de brand.

## v0.5.1 – 15.12.2026
- Bara de Instagram arată acum **„Conectat la Instagram ca `@numecont`”**. Numele e cel scris la login, dacă te conectezi cu numele de utilizator (nu cu email sau telefon).
  Aplicația nu mai face nicio cerere în plus către Instagram pentru el. Dacă erai deja conectat, apasă o dată „Deconectează” și „Conectează-te”.

## v0.5.0 – 15.12.2026 · Instagram
- **Fila Instagram funcționează.** Conectarea se face o singură dată, în fereastra oficială de login Instagram.
  Aplicația nu vede parola, iar sesiunea rămâne doar pe calculator. Se recomandă un cont secundar.
- **Din link**: postări, reels, carusele, story-uri și momente evidențiate.
- **După numele contului** (ex. `gmn.sound`): story-urile active, momentele evidențiate și postările, în grile cu miniaturi.
  Se încarcă pe bucăți, cu „Mai multe”.
- **Fără descărcare automată**: totul se deschide întâi în previzualizare.
  - **Descarcă** salvează elementul afișat, **Descarcă tot** toată postarea.
  - **Clic dreapta → Salvează ca… / Copiază poza**.
  - Dacă doar te uiți, nu se salvează nimic.
- **Ce primești**:
  - pozele ca JPG la rezoluția originală (folderul **Poze**);
  - clipurile ca MP4 H.264 + AAC, reels-urile la 1080p (folderul **Video**);
  - **Doar sunetul** ca MP3 320 kbps cu copertă (folderul **Audio**).
- **Nume de fișiere**: `cont - primele cuvinte din descriere`, `cont - story 14.12.2026`, elementele din carusele numerotate.
  La reels cu o melodie cunoscută, MP3-ul se numește `Artist - Piesă`.
- **„Salvează în”** arată două rânduri la Postarea întreagă: Clipurile și Pozele, fiecare cu folderul lui.
- O componentă nouă, **gallery-dl**, se instalează singură. Se verifică o dată pe săptămână și imediat după o eroare neclară.
- Momentele evidențiate se încarcă mai lent intenționat: pauzele dintre cereri protejează contul.

## v0.4.1 – 14.12.2026
- Butonul **Ghid** se numește acum **Ajutor**. Fereastra lui are titlul „Ajutor – cum se folosește aplicația”.

## v0.4.0 – 14.12.2026 · Ghidul în aplicație, așezarea nouă
- **Ghidul în aplicație**: butonul **Ghid**, sus, în dreapta, deschide ghidul complet, cu capturi și cuprins pe care se poate da clic.
  Ghidul e o copie locală, deci merge și fără internet.
- **Așezarea**:
  - cardul descărcării apare imediat sub **„Ce vrei să descarci?”**;
  - **„Salvează în”** stă mereu în partea de jos a ferestrei.
- La final rămân doar **Redă** și **Arată fișierul**. „Deschide folderul” ducea în același loc, iar folderul se deschide oricum cu un clic pe calea din „Salvează în”.
- **Tema deschisă e implicită.** Tema întunecată rămâne la un clic (☾), iar alegerea e ținută minte.
- **Iconița aplicației** e acum cea albă.
- **Numele fișierelor**:
  - muzica rămâne „Artist - Titlu”;
  - restul clipurilor (filme, vloguri, tutoriale) primesc doar titlul;
  - se scot emoji-urile, hashtag-urile și etichetele de tipul „4K”, „60fps”, „HD”.
- Pentru dezvoltare: `npm run instaleaza` construiește, instalează și pornește ultima versiune.

## v0.3.0 – 14.12.2026 · Video MP4, Audio original, „Redă”
- **Video MP4 de pe YouTube**, mereu **compatibil peste tot**: H.264 + sunet AAC stereo, merge pe orice telefon, TV sau calculator și în orice program de editare.
  - **Calitatea video** se alege din butoanele **Maximă · 1080p · 720p · 480p · 360p**. Implicit e „Maximă”, adică cea mai bună calitate compatibilă, de obicei 1080p. Alegerea e ținută minte.
  - Clipurile care pe YouTube nu au variantă compatibilă (rar) sunt convertite automat.
  - Coperta și titlul sunt scrise în fișier. Fișierele ajung în folderul **Video**.
- **Audio original**: sunetul de pe YouTube salvat ca **M4A**, fără conversie, cu copertă și titlu.
- Pe cardul descărcării apar calitatea (de exemplu „1080p · 60 fps”) și **mărimea estimată**. Progresul arată pe rând: imaginea, sunetul, îmbinarea.
- **Butonul „Redă”** deschide fișierul descărcat în playerul tău.
- Ordinea filelor: **YouTube · Instagram · TikTok**.
- Fișierele nu mai conțin o pistă separată de capitole, care încurca unele televizoare și programe.

## v0.2.2 – 14.12.2026
- Sus, în stânga, revine logo-ul GMN Sound cu eticheta **„Converter”**. Își schimbă și el culoarea după temă.
- Depozitul GitHub se numește acum **gmn-sound-converter**. Linkurile vechi duc automat la cel nou.

## v0.2.1 – 14.12.2026 · Numele nou
- Aplicația se numește acum **GMN Sound Converter** (înainte: „GMNSound YT Converter”). Numele nou apare pe scurtătura de pe Desktop, în meniul Start și în installer.
- La prima pornire, aplicația mută singură ce exista deja:
  - setările (tema, folderele alese);
  - componenta de descărcare, care nu se mai descarcă din nou;
  - folderul de pe Desktop, care devine **GMN Sound Converter**, cu tot cu fișierele din el.

  Folderele alese de utilizator în alte locuri rămân neatinse.
- Installerul nou înlocuiește versiunea veche: nu trebuie dezinstalat nimic.

## v0.2.0 – 14.12.2026 · Interfața nouă
- **Temă întunecată și temă deschisă**, cu un comutator sus, în dreapta. Logo-ul își schimbă culoarea după temă, iar tema aleasă e ținută minte.
- **Logo-ul GMN Sound, mare, în centru**. Sloganul a fost scos.
- **File pentru platforme: YouTube, TikTok și Instagram.** Când lipești un link, fila potrivită se alege singură.
  TikTok și Instagram arată deja ce vor putea descărca (video, poze, story, doar sunetul), dar sunt marcate „indisponibil momentan”.
- **„Ce vrei să descarci?”**: formatul se alege o dată și rămâne ținut minte pentru fiecare platformă.
- **Butonul „Lipește”** devine o **săgeată „Descarcă”** de îndată ce în câmp există un link (și când e lipit manual, cu Ctrl+V). Enter face același lucru.
- **„Salvează în”**: secțiune vizibilă cu folderul curent și butonul **„Schimbă folderul”**. La prima folosire apare o indicație.
  Muzica, clipurile și pozele au fiecare folderul lor (Audio / Video / Poze). Un clic pe cale deschide folderul.
- În subsol apare **versiunea aplicației**. Componenta de descărcare (yt-dlp) se afișează doar când contează (instalare, actualizare, eroare), explicată pe înțeles.
- Corectură: testele automate folosesc acum un profil separat și nu mai pot modifica setările utilizatorului.

## v0.1.1 – 14.12.2026
- Motorul (yt-dlp) caută actualizări **la fiecare pornire** a aplicației, nu o dată pe zi.

## v0.1.0 – 14.12.2026 · Prima versiune
- Fereastra aplicației, în identitatea GMN Sound: fundal Ink, font Jost, accent ambră.
- Câmp pentru link cu butonul **„Lipește”** (ia linkul copiat dintr-un singur clic). Descărcarea pornește și cu tasta Enter.
- Descărcare **MP3 320 kbps**:
  - copertă pătrată și etichetele Artist / Titlu scrise în fișier;
  - numele fișierului e `Artist - Titlu.mp3`, fără „(Official Video)” și alte adaosuri;
  - dacă piesa există deja în folder, nu se descarcă din nou.
- Cardul descărcării: copertă, titlu, durată, progres, viteză și timpul rămas. La final apar „Arată fișierul” și „Deschide folderul”.
- Folderul de salvare: `Desktop\GMNSound YT Converter\Audio`. Se deschide din subsolul ferestrei.
- **Motorul (yt-dlp)** se instalează singur la prima pornire și se actualizează automat. Starea lui apare discret în subsol.
- Erorile apar în pagină, pe înțeles și în română (clip privat, indisponibil, fără internet…), fără pop-up-uri.
- **Installer Windows** dintr-un singur fișier: fără drepturi de administrator, cu scurtătură pe Desktop și în meniul Start. ffmpeg e inclus, iar colegii nu trebuie să instaleze nimic în plus.
- Butoanele MP4 și Original sunt vizibile, marcate „în curând” (v0.2.0).
