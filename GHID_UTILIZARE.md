# Ghid de utilizare – GMN Sound Converter

*Versiunea 0.3.0 · capturile se refac automat la fiecare versiune*

## 1. Instalarea (o singură dată)
1. Deschide linkul primit: **https://github.com/AlexDanielC/gmn-sound-converter/releases/latest**
   și descarcă fișierul **`GMN-Sound-Converter-Setup-….exe`** din secțiunea *Assets*.
2. Deschide-l cu dublu clic. Instalarea durează câteva secunde, nu cere parolă de administrator și pornește aplicația la final.
3. Pe Desktop apare scurtătura **GMN Sound Converter**.

> **„Windows a protejat computerul”?** Mesajul apare pentru că aplicația e nouă și nu are încă semnătură digitală
> (o semnătură costă anual). Apasă **„Mai multe informații” → „Rulează oricum”**. Mesajul apare doar la instalare.

La prima pornire, aplicația instalează singură componenta de descărcare. Durează câteva secunde, iar progresul apare jos, în dreapta.

## 2. Fereastra pe scurt
![Fereastra aplicației](docs/capturi/gol.png)

De sus în jos:
- **Sus, în stânga**: logo-ul GMN Sound Converter.
- **Comutatorul de temă** (sus, în dreapta): ☀ temă deschisă, ☾ temă întunecată. Alegerea e ținută minte.
- **Platforma**: YouTube, TikTok sau Instagram. Nu trebuie s-o alegi tu: când lipești un link, fila potrivită se selectează singură.
- **Câmpul pentru link**, cu butonul **Lipește**.
- **Ce vrei să descarci?**: formatul (Audio MP3, Video MP4 sau Audio original). Îl alegi o dată și aplicația îl ține minte.
- **Salvează în**: folderul în care ajung fișierele, cu butonul **Schimbă folderul**.

## 3. Descărcarea unei piese în MP3 (YouTube)
1. În YouTube, copiază linkul clipului (din bara browserului sau din **Distribuie → Copiază linkul**).
2. În aplicație, apasă **Lipește**. Poți și să dai clic în câmp și să apeși `Ctrl+V`.
   În locul butonului „Lipește” apare **săgeata**:

   ![Link lipit](docs/capturi/link.png)

3. Apasă **săgeata** (sau tasta **Enter**). Pe card vezi coperta, titlul și progresul:

   ![Descărcare în curs](docs/capturi/descarcare.png)

4. Gata! Fișierul are numele `Artist - Titlu.mp3`, cu copertă și titlu.
   Apasă **Redă** ca să-l asculți imediat, **Arată fișierul** sau **Deschide folderul**.

   ![Descărcare terminată](docs/capturi/gata.png)

**Bine de știut**
- Dacă linkul e dintr-un playlist, se descarcă doar clipul respectiv.
- Dacă piesa e deja în folder, aplicația nu o mai descarcă și îți spune asta.

## 4. Video MP4 și Audio original
![Video MP4](docs/capturi/video.png)

- **Video MP4** se descarcă într-un format care merge **peste tot**: telefon, TV, calculator sau programe de editare.
  - Sub formate apare **Calitatea video**: **Maximă** (implicit, cea mai bună calitate care merge peste tot, de obicei 1080p), **1080p**, **720p**, **480p** sau **360p**.
  - O calitate mai mică înseamnă un fișier mai mic. Pe card vezi calitatea și mărimea estimată.
  - Clipurile ajung în folderul **Video**.
- **Audio original** salvează sunetul exact cum e pe YouTube, ca fișier **M4A**, fără nicio conversie, cu copertă și titlu.
  Merge în orice player, inclusiv pe iPhone și în iTunes.

## 5. Unde se salvează fișierele
- Implicit, pe Desktop, în folderul **GMN Sound Converter**, cu câte un subfolder pentru fiecare tip: **Audio** (muzică), **Video** (clipuri) și **Poze**.
- Secțiunea **Salvează în** arată mereu folderul pentru formatul ales.
  - **Clic pe cale**: se deschide folderul.
  - **Schimbă folderul**: alegi alt loc. Alegerea e ținută minte.

## 6. Tema deschisă
![Tema deschisă](docs/capturi/gol-light.png)

## 7. Instagram și TikTok (în curând)
Filele există deja, ca să vezi ce vor putea descărca, dar sunt marcate **indisponibil momentan**:
- **Instagram**: video și reels, poze și carusele, story, doar sunetul.
- **TikTok**: video fără watermark, pozele din postările cu imagini, doar sunetul.

![TikTok – în curând](docs/capturi/tiktok.png)

## 8. Despre calitate
- **MP3 320 kbps** e cea mai mare calitate a formatului MP3 și merge pe orice dispozitiv.
- YouTube păstrează sunetul la aproximativ 160 kbps (Opus) sau 256 kbps (AAC). Un MP3 320 nu poate suna mai bine decât sursa.
  Pentru sunetul exact al sursei, alege **Audio original** (M4A).

## 9. Când ceva nu merge
| Mesaj | Ce faci |
|---|---|
| „Linkul nu pare să fie de pe YouTube, TikTok sau Instagram.” | Copiază din nou linkul (din bara browserului sau din „Distribuie”). |
| „Clipul este privat / nu este disponibil.” | Clipul nu poate fi descărcat de nimeni. |
| „Nu există conexiune la internet…” | Verifică internetul și încearcă din nou. |
| „YouTube cere confirmarea că nu ești robot.” | Așteaptă câteva minute și încearcă din nou. |
| Jos, în dreapta: „Componenta de descărcare nu s-a putut pregăti” | De obicei lipsește internetul. Verifică-l și repornește aplicația. |

**Ce e „componenta de descărcare”?** E programul care preia efectiv clipurile (yt-dlp). YouTube își schimbă des site-ul,
iar componenta trebuie ținută la zi ca descărcarea să meargă în continuare. Aplicația o actualizează singură la fiecare pornire, fără să faci nimic.

## 10. Notă legală
Descarcă doar conținut propriu, conținut liber de drepturi sau conținut pentru care ai permisiunea autorului.
