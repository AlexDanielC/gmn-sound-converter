# CLAUDE.md – GMN Sound Converter

Aplicație desktop Windows + macOS (română), **GMN Sound Converter**: descarcă de pe YouTube, TikTok și Instagram la calitate maximă (MP3 320, Original, MP4, poze). Locală, fără server.
Planul și deciziile: `PLAN.md` (se citește la începutul fiecărei sesiuni).

## Mod de lucru (obligatoriu)
- **Întrebări și plan înainte de cod.** Fiecare etapă se discută și se aprobă de Alex înainte de implementare; vii mereu cu sugestii de îmbunătățire.
- Pași mici; un commit pe pas, mesaj în română. **Push doar la cerere.**
- **Versiuni:** funcție nouă → 0.x.0 / 1.x.0; corecturi → x.y.z; fiecare versiune are intrare în `CHANGELOG.md`.
- **Ghidul (`GHID_UTILIZARE.md`) se actualizează la fiecare funcție nouă**, cu capturi refăcute automat (`docs/capturi/`).
- **La finalul fiecărei etape: capturi în `Documents\gmn-converter-clip\<data>_etapa-X\`** (în afara depozitului), pentru montajul final before/after (ca la `Documents\eu-stiu-clip`).
- **Fără pop-up-uri inutile** (Alex le urăște): doar cele cu adevărat necesare; restul – mesaje discrete în pagină, opțiuni ținute minte.
- **Fără PowerShell** în scripturi și comenzi (antivirusul Bitdefender le blochează); se folosesc Bash / cmd / Node.
- Identitatea vizuală: `Desktop\GMN-Sound-Brand-Kit` (logo, culori, font Jost).
- Depozitul e **public**: nicio dată personală, nicio cheie/parolă în git.
