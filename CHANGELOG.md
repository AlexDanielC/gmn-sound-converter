# Istoricul versiunilor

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
