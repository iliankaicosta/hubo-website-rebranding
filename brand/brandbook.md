# Brandbook HUBO (tekstversie)

Bron: `brand/Brandbook_HUBO.pdf` (1 pagina). Bij twijfel geldt de pdf. Deze tekst staat er zodat Claude de regels kan lezen zonder de pdf te openen.

## Logo
- Het logo is compact en heeft **geen** andere oriëntaties. Het wordt alleen gebruikt zoals in de pdf: woordmerk HUBO, met de U in rood tussen de H en de B.
- Opbouw: de letters H, B en O staan op rechte lijnen, evenwijdig, met 40,5 px ertussen. De U staat 9,1 px hoger, op een diagonaal. De H is een parallellogram en de U helt de andere kant op.
- Mobiele versie en app-icoon: vierkant met afgeronde hoeken in blauw, met daarin de H (wit) en de U (rood). Formaat 100 x 100 px voor mobiel. App-icoon in 16, 32, 64, 128, 256 en 512 px.
- Alternatieve kleuren: blauw logo met rode U op witte achtergrond, of wit logo op zwarte achtergrond.

## Kleuren
| Naam | HEX | RGB | CMYK |
|---|---|---|---|
| Wit | #FFFFFF | 255, 255, 255 | 0, 0, 0, 0 |
| Rood | #E61F3B | 230, 31, 59 | 0, 96, 71, 0 |
| Blauw | #263573 | 38, 53, 115 | 100, 89, 23, 6 |

Op de site: tokens `--color-white`, `--color-red` en `--color-blue` in `src/css/styles.css`. Gebruik ze alleen via CSS-variabelen.

## Tekstkleur
Algemene tekst is zwart (`#000000`, token `--color-black`). Dit is een keuze van Ilian en staat niet in de pdf.

## Logobestanden
- `src/assets/images/logo-hubo.svg`: blauw met rode U, voor lichte achtergronden.
- `src/assets/images/logo-hubo-white.svg`: wit met rode U, voor donkere achtergronden.
- `brand/Logo-HUBO-origineel.svg`: het aangeleverde bestand (witte letters, U in #D33641).

## Lettertypes (beide via Adobe Fonts)
- Titels en subtitels: **Clother Black**.
- Lopende tekst: **Evert PE Variable**.
- Adobe Fonts-kit: `https://use.typekit.net/okf7pkx.css`, geladen in `src/index.html`.

## Wat de pdf niet zegt (nog te beslissen met Ilian)
- Extra grijstinten, hoeverhouding van marges, minimale logogrootte en vrije ruimte rond het logo.

## Beslissingen van Ilian (niet in de pdf)
- 2026-12-13: de footer toont het witte logo met rode U (#E61F3B) op de blauwe merkkleur (#263573). Het brandbook noemt voor donker alleen "wit logo op zwarte achtergrond"; Ilian keurde blauw goed.
- 2026-12-15: lichte tinten van het merkblauw zijn toegestaan voor achtergronden en randen: 10% (#E9EBF3, token `--color-blue-10`) en 20% (#D3D7E7, token `--color-blue-20`). Niet voor tekst; tekst blijft zwart. Rode tekst op blauw is nooit toegestaan (contrast 2,5 : 1, alleen de U in het logo).
- 2026-12-15: in illustraties van mensen (adviseurs, persona's) mogen twee huidtinten gebruikt worden: #E8B999 en #F1C9AB. Alleen in die illustraties, nooit in de interface of voor tekst.
