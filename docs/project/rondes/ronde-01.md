# Ronde 01: Huisstijl, menu en een home die er al uitziet als HUBO

**Periode:** 2026-12-13 tot 2026-12-15 (ongeveer 2 dagen)
**Doel in één zin:** De basis van de site staat (huisstijl, menu, footer) en de home toont de belofte met twee duidelijke knoppen.
**Status:** Goedgekeurd door Ilian op 2026-12-13

## Demo-doel
Ilian ziet na deze ronde:
- Een home die er als HUBO uitziet: logo met rode U, rood en blauw, de juiste lettertypes, de twee hero-zinnen, twee knoppen en een zoekbalk (alleen als vorm).
- Een menu met vijf items en een knop "Start een project" die blijft staan bij scrollen. Op gsm-breedte opent het menu via een knop.
- Een footer onderaan.
- Twee knoppen op de home die al naar een eigen (nog lege) pagina leiden: klusplanner en winkel. Zo klik je alvast door.

Hoe bekijk je het:
1. Open een terminal in de projectmap en draai `python3 -m http.server -d src`.
2. Open http://localhost:8000.
3. Bekijk eerst op desktopbreedte. Maak daarna het browservenster smal (ongeveer 390 px, of gebruik de gsm-weergave in de browser-ontwikkeltools) en bekijk het menu en de hero opnieuw.
4. Probeer ook het toetsenbord (Tab en Enter) en tik op de zoekbalk: je krijgt de melding dat zoeken een voorbeeld is.
5. Tests draaien met `npm test` (alles moet groen zijn).

## Gekozen stories
| Story | Titel | Afhankelijk van | Model en effort | Branch |
| --- | --- | --- | --- | --- |
| US-01.1 | Huisstijl in tokens | niets | Sonnet, midden | claude/huisstijl-tokens |
| US-01.2 | Menu, sticky projectknop en footer | US-01.1 (kleuren en lettertypes) | Sonnet, midden | claude/menu-footer |
| US-02.1 | Home met hero en ingangen | US-01.1 en US-01.2 (stijl, menu, footer) | Sonnet, midden | claude/home-hero |
| US-03.1 | Mockdata voor projecten en producten | niets (alleen tests, geen scherm) | Sonnet, laag | claude/mockdata |

Volgorde van bouwen: US-01.1, dan US-01.2, dan US-02.1. US-03.1 kan er los van gebeuren. Het is de eerste die we laten vallen als de tijd krap wordt.

### US-01.1: Huisstijl in tokens (omvang: klein)
- Aanpak: kleuren (wit, rood #E61F3B, blauw #263573, zwart) als variabelen in `:root`. Een "token" is een benoemde waarde, zoals `--color-red`, die we overal hergebruiken. Titels in Clother Black, tekst in Evert PE Variable via de Adobe Fonts-kit. Logo in twee varianten (blauw met rode U op licht, wit met rode U op donker), alleen zoals in het brandbook.
- Tests eerst: TC-01.1.a tot en met d (variabelen aanwezig, geen hexcodes buiten `:root`, fonts-kit in de head, logo-alt "HUBO").
- Let op: voor de Adobe Fonts-kit is een kit-ID nodig (zie Risico's).

### US-01.2: Menu, sticky projectknop en footer (omvang: middel)
- Aanpak: één menu met Home, Mijn project, Inspiratie en uitleg, Producten, Winkels en advies. De knop "Start een project" blijft zichtbaar bij scrollen. Op mobiel opent het menu via een knop met `aria-expanded` en werkt het met toetsenbord. Een footer op elke pagina. Zo bouwen we het dat de volgende pagina's het menu en de footer makkelijk hergebruiken (gedeelde componenten).
- Tests eerst: TC-01.2.a tot en met d.

### US-02.1: Home met hero en ingangen (omvang: middel)
- Aanpak: hero met "Doe-het-zelf, maar niet alleen" en "Jouw project verdient meer dan materiaal", knoppen "Werk mijn project uit" (primair) en "Praat met mijn winkel", en een zoekbalk als vorm die bij Enter een melding toont. De twee knoppen verwijzen naar eenvoudige plaatshouderpagina's (`klusplanner.html` en `winkel.html`), zodat de klikproef al werkt. Voor het beeld gebruiken we eerst een neutrale plaatshouder met alt-tekst; het echte stockbeeld kiest Claude later en Ilian keurt het goed.
- Tests eerst: TC-02.1.a tot en met d.

### US-03.1: Mockdata (omvang: klein)
- Aanpak: één databestand met projecten, producten (barcode, prijs, gang, rek, voorraad), winkels en adviseurs, plus tests die het inlezen en controleren. Je ziet er niets van op het scherm, maar de volgende rondes bouwen erop (voorbeeldprojecten, klusplan, looproute, scan).
- Tests eerst: TC-03.1.a en b.

## Feedback uit de vorige demo die hier is verwerkt
- Nog geen eerdere ronde of demo, dus geen feedback. Wel verwerkt: de open vragen uit de PRD zijn beslist (bewaren is later, camerascan eerst als proef, stockbeeld door Claude gekozen en door Ilian goedgekeurd).

## Niet in deze ronde (bewust)
- US-02.2 (voorbeeldprojecten op de home): heeft de mockdata (US-03.1) nodig en een klusplanner die al bestaat om naartoe te klikken. Komt in ronde 2.
- US-05.3 (camerascan-proef): hoort bij de mobiele winkelflow en heeft hosting op https nodig. We zetten hem in ronde 3, zodat we het risico vroeg genoeg kennen maar deze ronde niet overladen wordt.
- Alle echte pagina's van de klusplanner, winkel en mobiele flow (alleen lege plaatshouders).
- Echt stockbeeld of video in de hero, animaties en de inspiratiesites voor de stijl (Ilian levert die tijdens deze review).

## Risico's
- Adobe Fonts-kit: Ilian moet een kit-ID aanleveren of de kit aanmaken voor Clother Black en Evert PE Variable. Ontbreekt die, dan gebruiken we tijdelijk een nette reservefont en passen we later aan. Vraag aan Ilian: heb je de kit al?
- Het logo moet exact volgens het brandbook; als de logobestanden in `brand/` niet bruikbaar zijn (bijvoorbeeld geen losse SVG), vragen we Ilian om een bestand.
- Hero-beeld is een plaatshouder tot Ilian een stockkeuze goedkeurt.
- Tijd: 4 stories in 2 dagen is stevig. Valt er iets uit, dan US-03.1 (schuift naar ronde 2).

## Voorlopige volgorde voor de volgende rondes
Ronde 2 (klusplanner starten):
1. US-03.2 Klusplanner stap voor stap
2. US-03.3 Live visualisatie van de ruimte
3. US-02.2 Voorbeeldprojecten op de home (nodig: US-03.1, US-03.2)
Demo: je start een project vanaf de home en ziet je ruimte meetekenen.

Ronde 3 (klusplan afmaken, camerarisico):
1. US-03.4 Klusplan bouwt zich blok per blok op
2. US-03.5 Mijn klusplan
3. US-05.3 Camerascan-proef (vroeg, zodat we weten of de scan werkt)
Daarna (ronde 4 en 5, kort bekeken): winkel en vakmensen (US-04.1, US-04.2), en de mobiele flow (US-05.1, US-05.2, US-05.4, US-05.5), met ruimte om bij te schaven vóór 1 januari 2027.

## Resultaat (invullen na afloop)
- Gebouwd:
- Niet gehaald en waarom:
- Teststatus:
- Demo: `docs/project/demos/ronde-01.md`
