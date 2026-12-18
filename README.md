



# GMN Sound Converter

Aplicație desktop pentru **Windows și Mac** care descarcă muzică, clipuri și poze de pe YouTube, TikTok și Instagram
la cea mai înaltă calitate, fără reclame și fără pop-up-uri, în identitatea GMN Sound.

**Descarcă:** [ultima versiune](https://github.com/AlexDanielC/gmn-sound-converter/releases/latest)

**Versiunea:** 1.0.0 – YouTube (clipuri, playlisturi și canale; MP3 320 kbps, Video MP4 compatibil până la 1080p, Audio original M4A), Instagram (postări, reels, story-uri, momente evidențiate) și TikTok (clipuri fără watermark la 1080p, postări cu poze), cu căutare după cont și previzualizare; coadă de descărcări și istoric · [ghidul de utilizare](GHID_UTILIZARE.md) · [istoricul versiunilor](CHANGELOG.md) · [planul](PLAN.md)

<!-- CLIPUL DE PREZENTARE: trage aici (pe linia goală de mai jos) fișierul GMN-Sound-Converter-prezentare-github.mp4 -->
https://github.com/user-attachments/assets/147a7589-e9cd-449b-bb04-7381e191626e

![GMN Sound Converter](docs/capturi/gol.png)

## Pentru dezvoltare
```
npm install
npm start                       # pornește aplicația
npm test                        # mutarea de la numele vechi + motorul (o descărcare reală)
npm run capturi                 # reface capturile din docs/capturi
npm run dist                    # creează installerul de Windows în dist/
npm run dist:mac                # installerul de Mac (.dmg), doar pe un Mac; altfel: GitHub Actions › „Installer Mac”
npm run instaleaza              # construiește, instalează peste versiunea veche și pornește aplicația
```
