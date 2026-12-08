# Backlog

Gevuld door de skill `backlog-from-prd` op basis van de PRD (concept, 2026-12-08). Structuur: use case (UC) bevat stories (US), elke story heeft acceptatiecriteria en test cases (TC).
Statussen: `Idee`, `Klaar om te bouwen`, `Bezig`, `In review`, `Klaar`.
Alle producten, winkels en adviseurs zijn voorbeelddata (PRD §5).

## Overzicht
| UC | Titel | Stories | MVP | Status |
| --- | --- | --- | --- | --- |
| UC-00 | Fundament: huisstijl, componenten en mockdata | 3 | ja | Klaar om te bouwen |
| UC-01 | Een bezoeker kiest een ingang op de home | 2 | ja | Klaar om te bouwen |
| UC-02 | Een bezoeker werkt een project uit in de klusplanner | 3 | ja | Klaar om te bouwen |
| UC-03 | Een bezoeker bekijkt zijn klusplan en koopt | 3 | ja | Klaar om te bouwen |
| UC-04 | Een bezoeker zoekt en koopt een product rechtstreeks | 2 | ja | Klaar om te bouwen |
| UC-05 | Een bezoeker zoekt menselijk advies en een winkel | 2 | ja | Klaar om te bouwen |
| UC-06 | Een klant volgt het klusplan in de winkel (mobiel) | 4 | ja | Klaar om te bouwen |
| UC-07 | Toegankelijkheid en afwerking | 2 | ja | Klaar om te bouwen |

Volgorde: UC-00, dan UC-01 tot en met UC-05 (de desktopflow, klikbaar), dan UC-06 (mobiel), dan UC-07.

## UC-00: Fundament: huisstijl, componenten en mockdata
Eén set tokens en bouwblokken, zodat alle pagina's er hetzelfde uitzien.

### US-00.1: Huisstijl-tokens
**Als** ontwerper **wil ik** alle kleuren, lettertypes en afstanden als CSS-variabelen **zodat ik** de huisstijl op één plek kan wijzigen.
**PRD:** §4 · **Status:** Klaar om te bouwen (wacht op `brand/` voor echte waarden) · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] `:root` in `src/css/styles.css` bevat tokens voor kleuren, lettertypes, afstanden en rondingen.
- [ ] Geen merkkleur staat ergens anders hard in de code.

Test cases:
- TC-00.1.a: Gegeven `styles.css`, wanneer ik de tokens lees, dan bestaan `--color-primary`, `--color-accent`, `--font-body` en `--space-m`.
- TC-00.1.b: Gegeven alle CSS-bestanden, wanneer ik zoek op hexcodes buiten `:root`, dan vind ik er geen.

### US-00.2: Gedeelde navigatie en footer
**Als** bezoeker **wil ik** op elke pagina dezelfde navigatie **zodat ik** altijd een project kan starten of mijn mandje zien.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] De navigatie toont de 5 menu-items, de knop "Start een project" (sticky) en het mandje met aantal.
- [ ] Het huidige menu-item is zichtbaar gemarkeerd.
- [ ] De footer staat op elke pagina.

Test cases:
- TC-00.2.a: Gegeven een willekeurige pagina, wanneer ik de nav bekijk, dan zie ik Home, Mijn project, Inspiratie en uitleg, Producten en Winkels en advies.
- TC-00.2.b: Gegeven een lange pagina, wanneer ik naar beneden scrol, dan blijft "Start een project" zichtbaar.
- TC-00.2.c: Gegeven de pagina "Zoekresultaten", wanneer ik de nav bekijk, dan is "Producten" gemarkeerd.

### US-00.3: Mockdata en basisonderdelen
**Als** bouwer **wil ik** voorbeelddata en herbruikbare onderdelen (knoppen, klusplanblokken, productkaart) **zodat ik** pagina's snel en gelijk kan bouwen.
**PRD:** §3, §5 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Eén bestand met producten, winkels, adviseurs en een voorbeeldklusplan.
- [ ] Primaire en secundaire knop, klusplanblok en productkaart bestaan als herbruikbare onderdelen.

Test cases:
- TC-00.3.a: Gegeven de mockdata, wanneer ik het voorbeeldklusplan lees, dan bevat het een materiaallijst, stappen en een richtprijs.
- TC-00.3.b: Gegeven een primaire knop, wanneer ik hem render, dan heeft hij de primaire stijl en een toegankelijke naam.

## UC-01: Een bezoeker kiest een ingang op de home
Home leidt in drie ingangen naar één doel.

### US-01.1: Hero met baseline en twee CTA's
**Als** bezoeker **wil ik** meteen zien waar Hubo voor staat **zodat ik** weet wat ik hier kan doen.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] De hero toont "Doe-het-zelf, maar niet alleen" en "Jouw project verdient meer dan materiaal".
- [ ] Er zijn twee CTA's: "Werk mijn project uit" (primair) en "Praat met mijn winkel".
- [ ] Er is een video (klant en adviseur samen) met ondertitels.

Test cases:
- TC-01.1.a: Gegeven de home, wanneer ik de hero lees, dan staan de baseline en de value proposition erin.
- TC-01.1.b: Gegeven de home, wanneer ik op "Werk mijn project uit" klik, dan kom ik in de klusplanner.
- TC-01.1.c: Gegeven de home, wanneer ik op "Praat met mijn winkel" klik, dan kom ik op "Winkel, advies en vakmensen".

### US-01.2: AI-zoekbalk en overzichtsrijen
**Als** bezoeker **wil ik** op de home zoeken en bladeren **zodat ik** zonder project een product vind.
**PRD:** §2, §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Een zoekbalk met voorbeeldtekst ("schroeven voor gipsplaat") staat bovenaan.
- [ ] Zoeken brengt de bezoeker naar de zoekresultaten, zonder dat een project verplicht is.
- [ ] Rijen tonen productcategorieën, promoties en voorbeeldprojecten.

Test cases:
- TC-01.2.a: Gegeven de home, wanneer ik "schroeven" zoek, dan kom ik op de zoekresultaten voor "schroeven" en word ik niet gevraagd een project te starten.
- TC-01.2.b: Gegeven de home, wanneer ik de rijen bekijk, dan zie ik categorieën, promoties en voorbeeldprojecten.

## UC-02: Een bezoeker werkt een project uit in de klusplanner
De klusplanner bouwt het plan blok per blok op terwijl de bezoeker antwoordt.

### US-02.1: Voortgang en ruimtevraag
**Als** bezoeker **wil ik** stap voor stap mijn ruimte beschrijven **zodat ik** weet hoever ik ben.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Een voortgangsbalk toont "stap 2 van 4".
- [ ] De vraag "Hoe groot is je ruimte?" biedt maten, foto of hulp van een adviseur.
- [ ] "Volgende" is pas actief na een keuze.

Test cases:
- TC-02.1.a: Gegeven de planner, wanneer ik hem open, dan staat er "stap 2 van 4".
- TC-02.1.b: Gegeven de planner zonder keuze, wanneer ik kijk naar "Volgende", dan is de knop uitgeschakeld.
- TC-02.1.c: Gegeven de planner, wanneer ik maten invul, dan wordt "Volgende" actief.

### US-02.2: Live visualisatie
**Als** bezoeker **wil ik** mijn ruimte zien veranderen met elke keuze **zodat ik** vertrouwen krijg in het plan.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Rechts staat een voorbeeld van de ruimte dat verandert bij elke keuze.
- [ ] De visualisatie heeft een tekstalternatief dat de keuze beschrijft.

Test cases:
- TC-02.2.a: Gegeven de planner, wanneer ik een andere maat kies, dan verandert de visualisatie.
- TC-02.2.b: Gegeven de visualisatie, wanneer een screenreader ze leest, dan beschrijft het alternatief de huidige keuze.

### US-02.3: Het klusplan bouwt zich blok per blok op
**Als** bezoeker **wil ik** zien hoe mijn plan ontstaat **zodat ik** begrijp wat Hubo voor me doet.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Na elk antwoord verschijnt een nieuw blok (materiaal, kost, stappen) in het plan.
- [ ] Na de laatste stap gaat "Volgende" naar "Mijn klusplan".
- [ ] Bij "beweging verminderen" verschijnen de blokken zonder animatie.

Test cases:
- TC-02.3.a: Gegeven de planner, wanneer ik een stap beantwoord, dan komt er minstens één blok bij.
- TC-02.3.b: Gegeven stap 4, wanneer ik "Volgende" klik, dan kom ik op "Mijn klusplan".
- TC-02.3.c: Gegeven "beweging verminderen" aan, wanneer een blok verschijnt, dan is er geen animatie.

## UC-03: Een bezoeker bekijkt zijn klusplan en koopt
Op "Mijn klusplan" gebeurt de aankoop.

### US-03.1: Materiaallijst met voorraad
**Als** bezoeker **wil ik** per product de voorraad in mijn winkel zien **zodat ik** weet wat ik kan krijgen.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Elke regel toont productnaam, aantal, prijs en voorraad in de gekozen winkel.
- [ ] Een product zonder voorraad is duidelijk gemarkeerd.

Test cases:
- TC-03.1.a: Gegeven het voorbeeldklusplan, wanneer ik de materiaallijst bekijk, dan heeft elke regel naam, aantal, prijs en voorraad.
- TC-03.1.b: Gegeven een product met voorraad 0, wanneer ik de lijst bekijk, dan staat er "niet in voorraad".

### US-03.2: Zijkolom met richtprijs en aankoopknoppen
**Als** bezoeker **wil ik** de richtprijs zien en met één klik alles in mijn mandje zetten **zodat ik** snel kan afronden zonder druk.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] De zijkolom toont richtprijs en projectvoordeel.
- [ ] "Zet alles in mijn mandje" (primair) vult het mandje met alle producten uit de lijst.
- [ ] "Bewaar mijn prijs" en "Vraag advies of vakman" staan als secundaire knoppen.
- [ ] Er is geen aftelklok en geen schaarstemelding.

Test cases:
- TC-03.2.a: Gegeven het klusplan, wanneer ik op "Zet alles in mijn mandje" klik, dan toont het mandje in de nav het aantal producten van de lijst.
- TC-03.2.b: Gegeven het klusplan, wanneer ik de pagina doorzoek op tellers of "nog maar", dan vind ik er geen.
- TC-03.2.c: Gegeven het klusplan, wanneer ik "Vraag advies of vakman" klik, dan kom ik op "Winkel, advies en vakmensen".

### US-03.3: Stappen en video, QR en bewaren
**Als** bezoeker **wil ik** de stappen met video bekijken en mijn plan meenemen **zodat ik** het in de winkel kan gebruiken.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Het blok "Stappen en video" toont de stappen met ondertitelde video.
- [ ] De nav van het plan toont een QR-code (voorbeeld) en een knop "Bewaar".
- [ ] Plan en richtprijs zijn zichtbaar zonder account.

Test cases:
- TC-03.3.a: Gegeven het klusplan, wanneer ik de stappen bekijk, dan heeft elke video ondertitels.
- TC-03.3.b: Gegeven het klusplan zonder ingelogde gebruiker, wanneer ik de pagina open, dan zie ik plan en richtprijs.
- TC-03.3.c: Gegeven het klusplan, wanneer ik de nav bekijk, dan zie ik een QR-code en "Bewaar".

## UC-04: Een bezoeker zoekt en koopt een product rechtstreeks
Wie weet wat hij nodig heeft, hoeft geen project te starten.

### US-04.1: Zoekresultaten met filters
**Als** bezoeker **wil ik** resultaten filteren **zodat ik** het juiste product vind.
**PRD:** §2, §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Filters voor maat, prijs en voorraad staan naast de resultaten.
- [ ] De meest passende producten staan bovenaan.
- [ ] Een lege uitkomst geeft een vriendelijke melding met een voorstel.

Test cases:
- TC-04.1.a: Gegeven resultaten voor "schroeven", wanneer ik het filter "op voorraad" aanzet, dan zie ik alleen producten met voorraad.
- TC-04.1.b: Gegeven een zoekterm zonder resultaten, wanneer ik zoek, dan zie ik een vriendelijke melding.

### US-04.2: Product in mandje of hulp vragen
**Als** bezoeker **wil ik** een product direct in mijn mandje leggen of hulp vragen **zodat ik** niet vastloop.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Elke productkaart toont prijs, winkelvoorraad en de knop "In mijn mandje" (primair).
- [ ] "Hulp nodig? Vraag advies" staat zichtbaar en leidt naar advies.
- [ ] "Start een project" blijft sticky zichtbaar.

Test cases:
- TC-04.2.a: Gegeven de resultaten, wanneer ik "In mijn mandje" klik, dan stijgt het aantal in de nav met 1.
- TC-04.2.b: Gegeven de resultaten, wanneer ik "Hulp nodig? Vraag advies" klik, dan kom ik op "Winkel, advies en vakmensen".

## UC-05: Een bezoeker zoekt menselijk advies en een winkel
Hier komen echte mensen in beeld.

### US-05.1: Winkelkaart en voorraad
**Als** bezoeker **wil ik** een winkel in mijn buurt kiezen **zodat ik** weet waar mijn voorraad ligt.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Een kaart en lijst tonen winkels met openingsuren.
- [ ] Een winkel kiezen zet hem als "mijn winkel" en past de voorraad in het klusplan aan.

Test cases:
- TC-05.1.a: Gegeven de winkelpagina, wanneer ik een winkel kies, dan staat hij als "mijn winkel" in de nav of pagina.
- TC-05.1.b: Gegeven een andere gekozen winkel, wanneer ik terug naar het klusplan ga, dan toont de materiaallijst de voorraad van die winkel.

### US-05.2: Adviseurs, vakmensen en klusbox reserveren
**Als** bezoeker **wil ik** een adviseur of vakman vinden en mijn klusbox reserveren **zodat ik** menselijke hulp krijg.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Adviseurs tonen foto, expertise en een knop om een afspraak te maken.
- [ ] Lokale vakmensen en gespecialiseerde handelaars staan in een eigen blok.
- [ ] "Reserveer mijn klusbox" (primair) toont een bevestiging.

Test cases:
- TC-05.2.a: Gegeven de pagina, wanneer ik een adviseur bekijk, dan zie ik foto, expertise en een afspraakknop.
- TC-05.2.b: Gegeven de pagina, wanneer ik "Reserveer mijn klusbox" klik, dan zie ik een bevestiging met mijn winkel en lijst.

## UC-06: Een klant volgt het klusplan in de winkel (mobiel)
Vier schermen op de gsm. Barcode, camera en QR zijn gesimuleerd.

### US-06.1: Toon je project aan de expert
**Als** klant in de winkel **wil ik** mijn plan tonen **zodat ik** mijn verhaal niet opnieuw moet doen.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Het scherm toont de QR-code van mijn klusplan, visualisatie, maten en foto's.
- [ ] Delen gebeurt alleen na toestemming.
- [ ] "Roep een expert" is een grote knop.

Test cases:
- TC-06.1.a: Gegeven het scherm, wanneer ik het open, dan zie ik de QR-code en mijn vragen voor de expert.
- TC-06.1.b: Gegeven geen toestemming, wanneer ik kijk naar de gedeelde foto's, dan worden ze niet getoond.
- TC-06.1.c: Gegeven het scherm, wanneer ik "Roep een expert" klik, dan zie ik een bevestiging.

### US-06.2: Vind je producten met looproute
**Als** klant **wil ik** een looproute en het volgende product met gang en rek **zodat ik** snel alles vind.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Het scherm toont voortgang (bv. 3 van 12) en de route in logische volgorde.
- [ ] Het volgende product toont gang, rek en voorraad.
- [ ] "Niet gevonden? Vraag hulp" en "Gevonden: controleer" staan zichtbaar.

Test cases:
- TC-06.2.a: Gegeven de lijst, wanneer ik het scherm open, dan zie ik "3 van 12" en gang, rek en voorraad van het volgende product.
- TC-06.2.b: Gegeven het scherm, wanneer ik "Gevonden: controleer" klik, dan kom ik op het controle-scherm.

### US-06.3: Controleer je keuze met barcode
**Als** klant **wil ik** mijn keuze laten controleren **zodat ik** zeker ben dat het product klopt.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Een camerabeeld (gesimuleerd) en de knop "Scan barcode" staan op het scherm.
- [ ] De barcode bepaalt het product en wordt vergeleken met de materiaallijst.
- [ ] Zonder barcode kan de klant "Neem een foto"; de AI stelt voor maar keurt nooit zelf goed.
- [ ] "Twijfel? Vraag de expert" staat zichtbaar.

Test cases:
- TC-06.3.a: Gegeven een geldige barcode, wanneer ik scan, dan wordt het bijhorende product met de lijst vergeleken.
- TC-06.3.b: Gegeven een foto-herkenning, wanneer de AI een product voorstelt, dan moet de klant of expert het bevestigen voor het telt.

### US-06.4: Bevestiging en verder
**Als** klant **wil ik** zien of mijn product klopt **zodat ik** door kan naar het volgende.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] "Klopt met je plan" toont product, formaat en aantal.
- [ ] "Klopt het niet?" toont uitleg, het juiste product en waar het ligt.
- [ ] De voortgang (bv. 4 van 12 in je kar), "Naar volgend product" en "Reken mijn lijst af" staan zichtbaar.

Test cases:
- TC-06.4.a: Gegeven een juist product, wanneer ik controleer, dan zie ik product, formaat en aantal.
- TC-06.4.b: Gegeven een fout product, wanneer ik controleer, dan zie ik het juiste product en waar het ligt.
- TC-06.4.c: Gegeven het scherm, wanneer ik "Naar volgend product" klik, dan gaat de teller met 1 omhoog.

## UC-07: Toegankelijkheid en afwerking
Alle pagina's voldoen aan de eisen uit de briefing, §9.

### US-07.1: Toegankelijk en bruikbaar met toetsenbord
**Als** bezoeker **wil ik** de site met toetsenbord en screenreader kunnen gebruiken **zodat ik** niet buitengesloten word.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Alle knoppen en links zijn bedienbaar met Tab en Enter, met zichtbare focus.
- [ ] Niets werkt alleen via hover.
- [ ] Afbeeldingen hebben alt-tekst, tekst heeft voldoende contrast.

Test cases:
- TC-07.1.a: Gegeven elke pagina, wanneer ik alle interactieve elementen opsom, dan hebben ze een toegankelijke naam.
- TC-07.1.b: Gegeven elke afbeelding, wanneer ik controleer, dan heeft ze een `alt`.

### US-07.2: Animaties uitzetbaar en snelle pagina's
**Als** bezoeker **wil ik** animaties kunnen uitzetten **zodat ik** er niet last van heb.
**PRD:** §3 · **Status:** Klaar om te bouwen · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Een schakelaar of de systeeminstelling "beweging verminderen" zet alle animaties uit.
- [ ] De pagina's laden zonder framework of build-stap.

Test cases:
- TC-07.2.a: Gegeven "beweging verminderen", wanneer een pagina laadt, dan is geen enkele animatie actief.

## Ideeën voor later
- Productpagina en winkelmandjepagina.
- Voorbeeldprojecten en bewaarde plannen.
- Medewerkersscherm en kluspunt als werkend scherm.
- Echte AI-zoekbalk en echte QR- en barcodescanner.
