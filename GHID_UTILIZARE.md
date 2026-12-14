# Ghid de utilizare – GMNSound YT Converter

*Versiunea 0.1.1 · capturile se refac automat la fiecare versiune*

## 1. Instalarea (o singură dată)
1. Descarcă fișierul **`GMNSound-YT-Converter-Setup-0.1.1.exe`** din linkul primit.
2. Deschide-l cu dublu clic. Instalarea durează câteva secunde, nu cere parolă de administrator și pornește aplicația la final.
3. Pe Desktop apare scurtătura **GMNSound YT Converter**.

> **„Windows a protejat computerul”?** Mesajul apare pentru că aplicația e nouă și nu are încă semnătură digitală
> (o semnătură costă anual). Apasă **„Mai multe informații” → „Rulează oricum”**. Mesajul apare doar la instalare.

La prima pornire, aplicația își descarcă singură motorul (câteva secunde, cu progres afișat jos, în dreapta).

## 2. Descărcarea unei piese în MP3
![Fereastra aplicației](docs/capturi/gol.png)

1. În YouTube, copiază linkul clipului (din bara browserului sau din **Distribuie → Copiază linkul**).
2. În aplicație, apasă **Lipește**. Poți și să dai clic în câmp și să apeși `Ctrl+V`.

   ![Link lipit](docs/capturi/link.png)

3. Apasă **MP3** (sau tasta **Enter**). Pe card vezi coperta, titlul și progresul:

   ![Descărcare în curs](docs/capturi/descarcare.png)

4. Gata! Fișierul e în **`Desktop\GMNSound YT Converter\Audio`**, cu numele `Artist - Titlu.mp3`, copertă și titlu.
   Apasă **Arată fișierul** sau **Deschide folderul**.

   ![Descărcare terminată](docs/capturi/gata.png)

**Bine de știut**
- Dacă linkul e dintr-un playlist, se descarcă doar clipul respectiv.
- Dacă piesa e deja în folder, aplicația nu o mai descarcă și îți spune asta.
- Folderul de salvare se deschide oricând din colțul din stânga jos.
- Punctul verde din dreapta jos înseamnă că motorul e la zi. Aplicația îl actualizează singură la fiecare pornire.

## 3. Despre calitate
- **MP3 320 kbps** e cea mai mare calitate a formatului MP3 și merge pe orice dispozitiv.
- YouTube păstrează sunetul la aproximativ 160 kbps (Opus) sau 256 kbps (AAC). Un MP3 320 nu poate suna mai bine decât sursa.
  Pentru sunetul exact al sursei, fără nicio pierdere, va exista formatul **Original** (în curând).

## 4. Când ceva nu merge
| Mesaj | Ce faci |
|---|---|
| „Linkul nu pare să fie un clip YouTube.” | Copiază din nou linkul clipului (trebuie să conțină `youtube.com` sau `youtu.be`). |
| „Clipul este privat / nu este disponibil.” | Clipul nu poate fi descărcat de nimeni. |
| „Nu există conexiune la internet…” | Verifică internetul și încearcă din nou. |
| „YouTube cere confirmarea că nu ești robot.” | Așteaptă câteva minute și încearcă din nou. |
| Punct roșu jos, în dreapta | Motorul nu s-a putut instala (de obicei din lipsă de internet). Repornește aplicația. |

## 5. Notă legală
Descarcă doar conținut propriu, conținut liber de drepturi sau conținut pentru care ai permisiunea autorului.
