# Demo ronde 01: huisstijl, menu en de home

**Datum:** 2026-12-13
**Teststatus:** 48 groen, 0 rood (6 testbestanden, `npm test`)

## Wat werkt nu
- **Huisstijl (US-01.1):** kleuren, lettertypes en het logo staan in één plek in de stijlregels (`src/css/styles.css`). Titels in Clother Black, tekst in Evert PE Variable, via de Adobe Fonts-kit. Het logo volgt het brandbook.
- **Menu (US-01.2):** vijf items: Home, Mijn project, Inspiratie en uitleg, Producten, Winkels en advies. De knop "Start een project" blijft zichtbaar als je scrolt. Op smal scherm opent het menu via een knop.
- **Footer (US-01.2):** onderaan elke pagina. Blauw, met het witte logo met rode U. Die keuze heb jij goedgekeurd.
- **Home (US-02.1):** de twee hero-zinnen ("Doe-het-zelf, maar niet alleen" en "Jouw project verdient meer dan materiaal"), twee knoppen ("Werk mijn project uit" en "Praat met mijn winkel") en een zoekbalk. De zoekbalk is alleen een vorm: bij Enter zie je een melding dat zoeken een voorbeeld is. Het beeld in de hero is een plaatshouder.
- **Klikdoel:** de twee knoppen gaan naar `klusplanner.html` en `winkel.html`. Dat zijn nog lege pagina's.
- **Mockdata (US-03.1):** 4 projecten, 14 producten, 2 winkels en 3 adviseurs staan in een databestand, met tests. Je ziet ze nog niet op de site.

## Zo bekijk je het zelf
1. Open een terminal in de projectmap en draai: `python3 -m http.server -d src`
2. Open http://localhost:8000 (home). Ook mogelijk:
   - http://localhost:8000/klusplanner.html
   - http://localhost:8000/winkel.html
3. Bekijk eerst op desktopbreedte.
4. Maak het venster smal (ongeveer 390 px, of gebruik de gsm-weergave in de ontwikkeltools van je browser). Bekijk het menu en de hero opnieuw.
5. Probeer het toetsenbord: Tab om langs de menu-items en knoppen te gaan, Enter om te kiezen.
6. Tik in de zoekbalk, druk op Enter en kijk naar de melding.
7. Tests: `npm test` (alles moet groen zijn).

## Toets aan het Demo-doel
Het Demo-doel uit `docs/project/rondes/ronde-01.md`: een home die er als HUBO uitziet, een menu met vijf items en een blijvende knop, een footer, en twee knoppen die naar eigen pagina's leiden.

**Gehaald: ja, met twee kanttekeningen.**
- **Hero niet in een browser bekeken.** Deze demo is opgesteld op basis van de code en de tests. Het uiterlijk van de hero (en het hele menu) is nog niet met eigen ogen in een browser nagekeken. Dat check jij nu zelf, met de stappen hierboven.
- **Het beeld is een plaatshouder.** Een echt stockbeeld is nog niet gekozen en goedgekeurd. Daardoor ziet de hero nog niet "af" uit.
- **Menu op smal scherm werkt alleen met JavaScript.** Zonder JavaScript is het menu op smal scherm niet te bereiken. Dat is een review-punt, zie hieronder.

## Review-uitkomst
- Oordeel van de reviewer: **kleine aanpassingen nodig, niets blokkeert.**
- Twee punten gaan als voorwerk naar ronde 2:
  1. Een dode CSS-regel (`.on-dark .logo`) en de test die daardoor slaagt. Die test wordt herschreven naar "footer toont het witte logo", en de regel gaat weg.
  2. Het menu is zonder JavaScript onbereikbaar op smal scherm. Eerst een test, dan het menu alleen verbergen als JavaScript draait.
- Kleine punten (bij een passende story of demo): lege links (`href="#"`) bij Inspiratie en Producten, geen aanduiding van de huidige pagina in het menu, header en footer drie keer gekopieerd, onnodige metadata in de logo-bestanden, een controle op het EAN-cijfer voor de scan, en een controle van de header op 390 px.

## Wat is bewust nog niet klaar
- Echt stockbeeld of video in de hero (wacht op jouw keuze).
- Voorbeeldprojecten op de home (US-02.2, ronde 2).
- De klusplanner, winkel en mobiele flow: alleen lege plaatshouders.
- Camerascan-proef (US-05.3, ronde 3).
- Animaties en de inspiratiesites voor de stijl (jij levert die).
- Mockdata is nog niet zichtbaar op de site.

## Open vragen voor jou
- **Footertekst:** "© HUBO. Alle rechten voorbehouden." Akkoord?
- **Zoekbalk:** de teksten "Zoek in HUBO", "Zoek een product, klus of winkel" en "Zoek". Akkoord?
- **Knopkleuren:** rode primaire knop en blauwe secundaire knop. Akkoord?
- **Stockbeeld:** het consult van 11 december vond de site nog kaal, zonder mensen. Welk beeld met echte mensen kiezen we?
- **Mockdata:** de winkels in Gent en Mechelen en de adviseurs Sofie, Joren en Amina zijn verzonnen. Akkoord als voorbeelddata?

## Jouw feedback (invullen door Ilian)
- Wat bevalt:
  
- Wat moet anders:
  
- Wat ontbreekt:
  

## Wat we hiermee doen
| Feedback | Actie (story of idee) |
| --- | --- |
| Dode CSS-regel `.on-dark .logo` en testje | Voorwerk ronde 2 |
| Menu op smal scherm werkt niet zonder JavaScript | Voorwerk ronde 2 (eerst test) |
| Kleine review-punten (lege links, aria-current, dubbele header/footer, logo-metadata, EAN-test, header op 390 px) | Bij passende story of demo |
| Stockbeeld met echte mensen (consult 11 december) | Claude stelt een keuze voor, jij keurt goed |
| Blauwe footer met wit logo en rode U | Verwerkt (goedgekeurd door Ilian) |
| | |
