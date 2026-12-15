# Backlog

Gevuld door de skill `backlog-from-prd` uit de goedgekeurde PRD (2026-12-13). Structuur: use case (UC) bevat stories (US), elke story heeft acceptatiecriteria en test cases (TC).
Statussen: `Idee`, `Klaar om te bouwen`, `Bezig`, `In review`, `Klaar`.
Afspraak: alle tekst is Nederlands, alle gegevens zijn mockdata, kleuren en lettertypes alleen via CSS-variabelen. Elke pagina werkt op desktop en op mobiel.

## Overzicht
| UC | Titel | Stories | MVP | Status |
| --- | --- | --- | --- | --- |
| UC-01 | Basis van de site (huisstijl, menu, footer, online, toegankelijkheid) | 5 | ja | In review (US-01.1 tot US-01.4), Klaar om te bouwen (US-01.5) |
| UC-02 | Een bezoeker start vanaf de home | 2 | ja | Klaar om te bouwen (US-02.1) |
| UC-03 | Een beginnende klusser werkt een project uit en krijgt een klusplan | 6 | ja | In review (US-03.1) |
| UC-04 | Een bezoeker zoekt winkel, advies en vakmensen | 2 | ja | Idee |
| UC-05 | Een klant gebruikt zijn klusplan in de winkel (mobiel) | 5 | ja | Idee |

Volgorde: UC-01, UC-02, UC-03, UC-04, UC-05. De mobiele winkelflow (UC-05) komt laatst, maar US-05.3 (camerascan-proef) kan eerder als het risico snel gecontroleerd moet worden.

## UC-01: Basis van de site
Een bezoeker ziet overal dezelfde HUBO-huisstijl en kan overal navigeren.

### US-01.1: Huisstijl in tokens
**Als** bezoeker **wil ik** een site die er als HUBO uitziet, **zodat ik** het merk herken.
**PRD:** §4 · **Status:** In review · **Ronde:** ronde 1

Acceptatiecriteria:
- [x] `:root` bevat de kleuren wit, rood #E61F3B, blauw #263573 en zwart als variabelen.
- [x] Titels gebruiken Clother Black, lopende tekst Evert PE Variable (Adobe Fonts-kit).
- [x] Het logo staat in blauw met rode U op licht en wit met rode U op donker.

Test cases:
- TC-01.1.a: Gegeven `styles.css`, wanneer ik `:root` lees, dan staan `--color-white`, `--color-red`, `--color-blue` en `--color-black` er met de waarden uit het brandbook.
- TC-01.1.b: Gegeven `styles.css`, wanneer ik zoek naar hexcodes buiten `:root`, dan vind ik er geen.
- TC-01.1.c: Gegeven `index.html`, wanneer ik de head lees, dan staat de Adobe Fonts-kit erin en gebruiken `h1` tot `h3` Clother Black.
- TC-01.1.d: Gegeven de pagina's, wanneer ik de logo's bekijk, dan hebben ze een alt-tekst "HUBO".

### US-01.2: Menu, sticky projectknop en footer
**Als** bezoeker **wil ik** een kort menu met altijd de knop "Start een project", **zodat ik** overal verder kan.
**PRD:** §3 (menu, sticky knop) · **Status:** In review · **Ronde:** ronde 1

Acceptatiecriteria:
- [x] Menu bevat Home, Mijn project, Inspiratie en uitleg, Producten, Winkels en advies.
- [x] De knop "Start een project" blijft zichtbaar bij scrollen.
- [x] Op mobiel opent het menu via een knop en is bedienbaar met toetsenbord.
- [x] Een footer staat op elke pagina.

Test cases:
- TC-01.2.a: Gegeven een pagina, wanneer ik de nav lees, dan staan de vijf menu-items erin.
- TC-01.2.b: Gegeven de nav, wanneer ik de CSS lees, dan heeft de knop "Start een project" `position: sticky` of `fixed`.
- TC-01.2.c: Gegeven een smal scherm, wanneer ik de menuknop activeer (klik of Enter), dan toont het menu en wordt `aria-expanded` waar.
- TC-01.2.d: Gegeven elke pagina, wanneer ik de body lees, dan bevat hij een footer.

### US-01.3: Online link (GitHub Pages)
**Als** Ilian **wil ik** de site via een link kunnen openen, ook op mijn gsm, **zodat ik** altijd kan tonen wat er staat en de camerascan (die https nodig heeft) kan testen.
**PRD:** §5 (hosting op GitHub Pages) · **Status:** In review · **Ronde:** T1 (ronde 1b)

Acceptatiecriteria:
- [ ] De map `src/` wordt automatisch gepubliceerd op GitHub Pages na elke push naar `main`, maar alleen als alle tests groen zijn.
- [x] De link staat in `README.md` en `docs/NOTES.md`.
- [x] De site werkt onder een submap-adres (`.../hubo-website-rebranding/`): alle links en verwijzingen zijn relatief, niet beginnend met `/`.
- [x] Alles wordt via https geladen (geen `http://`-verwijzingen).

Test cases:
- TC-01.3.a: Gegeven alle HTML-bestanden in `src/`, wanneer ik `href`, `src` en `url(...)` lees, dan begint geen enkele lokale verwijzing met `/` (dus geen `/css/styles.css`).
- TC-01.3.b: Gegeven alle HTML- en CSS-bestanden, wanneer ik zoek naar `http://`, dan vind ik niets (alleen `https://`).
- TC-01.3.c: Gegeven `.github/workflows/`, wanneer ik het Pages-bestand lees, dan publiceert het de map `src` en draait het pas na de stap die `npm test` uitvoert.
- TC-01.3.d: Gegeven `README.md` en `docs/NOTES.md`, wanneer ik ze lees, dan staat de link naar de gepubliceerde site erin.
- TC-01.3.e (handmatig, in de demo): Gegeven de link op een gsm, wanneer Ilian hem opent, dan laden de pagina's, het logo en de lettertypes.

### US-01.4: "Komt eraan"-pagina's en navigatie zonder dode links
**Als** bezoeker **wil ik** dat elk menu-item naar een nette pagina leidt, **zodat ik** nooit op een kapotte of lege plek terechtkom.
**PRD:** §3 (volledig menu) · **Status:** In review · **Ronde:** T1 (ronde 1b) · **Bron:** review ronde 1 (`href="#"`, `aria-current`, drie keer gekopieerde header)

Acceptatiecriteria:
- [x] Er zijn de pagina's `producten.html` en `inspiratie.html` met menu, footer, een titel, een korte uitleg ("Dit deel van de demo komt eraan") en een knop terug naar de home en naar "Werk mijn project uit".
- [x] Geen enkele pagina bevat `href="#"`.
- [x] Het menu-item van de huidige pagina heeft `aria-current="page"`.
- [x] Het menu en de footer zijn op alle pagina's hetzelfde (afgezien van `aria-current`).
- [x] Eerst een "Naar de inhoud"-link voor wie met het toetsenbord werkt (ook nodig voor US-01.5).

Test cases:
- TC-01.4.a: Gegeven alle HTML-bestanden in `src/`, wanneer ik de links lees, dan staat er nergens `href="#"` en verwijst elke lokale link naar een bestaand bestand.
- TC-01.4.b: Gegeven het menu, wanneer ik de vijf items lees, dan wijzen ze naar `index.html`, `klusplanner.html`, `inspiratie.html`, `producten.html` en `winkel.html`.
- TC-01.4.c: Gegeven `producten.html` en `inspiratie.html`, wanneer ik ze lees, dan hebben ze één `h1`, de tekst "komt eraan", een link naar de home en een link naar de klusplanner.
- TC-01.4.d: Gegeven elke pagina, wanneer ik het menu lees, dan heeft precies één item `aria-current="page"` en dat is het item van die pagina.
- TC-01.4.e: Gegeven alle pagina's, wanneer ik de `nav` en de `footer` vergelijk (zonder `aria-current`), dan zijn ze op elke pagina gelijk.
- TC-01.4.f: Gegeven elke pagina, wanneer ik het eerste focusbare element lees, dan is het een link "Naar de inhoud" die naar het `main`-gebied wijst.

### US-01.5: Toegankelijkheid en bijschaven
**Als** bezoeker met een beperking of een gsm **wil ik** een site die goed leesbaar en bedienbaar is, **zodat ik** hem zonder hulp kan gebruiken.
**PRD:** §3 (toegankelijkheid) · **Status:** Klaar om te bouwen · **Ronde:** T5 (ronde 5)

Acceptatiecriteria:
- [ ] Elke pagina heeft `lang="nl"`, één `h1`, en de gebieden `nav`, `main` en `footer`.
- [ ] Koppen slaan geen niveau over (`h1`, dan `h2`, enzovoort).
- [ ] Elke afbeelding heeft een alt-tekst (leeg bij pure sier) en elk invoerveld een gekoppeld label.
- [ ] Tekst en achtergrond halen minstens contrast 4,5 op 1 (de gebruikte paren uit de tokens).
- [ ] Knoppen en links die je aantikt zijn minstens 44 px hoog.
- [ ] Bij `prefers-reduced-motion` staan alle animaties en overgangen uit.
- [ ] Geen horizontaal scrollen op 390 px.

Test cases:
- TC-01.5.a: Gegeven elke pagina, wanneer ik de structuur lees, dan staan `lang="nl"`, precies één `h1`, en een `nav`, `main` en `footer` erin.
- TC-01.5.b: Gegeven elke pagina, wanneer ik de koppen op volgorde lees, dan springt het niveau nooit met meer dan één omlaag.
- TC-01.5.c: Gegeven elke pagina, wanneer ik alle `img` en invoervelden tel, dan heeft elke `img` een `alt` en elk veld een `label` of `aria-label`.
- TC-01.5.d: Gegeven de tokens in `:root`, wanneer ik de gebruikte tekst-achtergrondparen bereken (zwart op wit, wit op blauw, wit op rood, blauw op wit), dan is elk contrast minstens 4,5.
- TC-01.5.e: Gegeven `styles.css`, wanneer ik de knopstijlen lees, dan hebben `.btn-primary` en `.btn-secondary` een `min-height` van minstens 44 px.
- TC-01.5.f: Gegeven `styles.css`, wanneer ik zoek naar `animation` en `transition`, dan staat elk in een regel die onder `@media (prefers-reduced-motion: reduce)` wordt uitgezet.
- TC-01.5.g (handmatig, in de demo): Gegeven elke pagina op 390 px, wanneer Ilian scrolt, dan is er geen horizontale schuifbalk en blijft alles leesbaar en aantikbaar.
- TC-01.5.h (handmatig, in de demo): Gegeven alleen het toetsenbord, wanneer Ilian door de hele flow tabt, dan is overal te zien waar de focus staat en kan hij elke stap afronden.

## UC-02: Een bezoeker start vanaf de home
Een bezoeker begrijpt in één blik wat HUBO biedt en kiest een ingang.

### US-02.1: Home met hero en ingangen
**Als** bezoeker **wil ik** een home met de belofte en duidelijke knoppen, **zodat ik** weet waar te beginnen.
**PRD:** §3 (Home) · **Status:** In review · **Ronde:** ronde 1

Acceptatiecriteria:
- [x] Hero toont "Doe-het-zelf, maar niet alleen" en "Jouw project verdient meer dan materiaal".
- [x] Knoppen "Werk mijn project uit" (primair) en "Praat met mijn winkel" staan in de hero.
- [x] Een zoekbalk staat bovenaan als vorm (geen echte zoekfunctie).
- [x] De hero bevat een video of beeld met alt-tekst (in ronde 1 een plaatshouder).
- [x] De doelpagina's `klusplanner.html` en `winkel.html` bestaan als lege plaatshouder met het menu en de footer.

Test cases:
- TC-02.1.a: Gegeven de home, wanneer ik de h1 en subtitel lees, dan staan beide zinnen er.
- TC-02.1.b: Gegeven de home, wanneer ik op "Werk mijn project uit" klik, dan ga ik naar de klusplanner.
- TC-02.1.c: Gegeven de home, wanneer ik "Praat met mijn winkel" activeer, dan ga ik naar de winkelpagina.
- TC-02.1.e: Gegeven de hero, wanneer ik het beeld of de video lees, dan heeft het een alt-tekst of ondertitels.
- TC-02.1.f: Gegeven `klusplanner.html` en `winkel.html`, wanneer ik ze open, dan tonen ze het menu en de footer.
- TC-02.1.d: Gegeven de zoekbalk, wanneer ik tekst typ en Enter druk, dan toont een melding dat zoeken nog een voorbeeld is.

### US-02.3: Hero met projectomschrijving en persoonlijke adviseur
**Als** bezoeker **wil ik** op de home mijn project in eigen woorden beschrijven en meteen een echte adviseur van mijn winkel zien die mij helpt, **zodat ik** me geholpen voel door een mens en dezelfde persoon in de winkel terugvind.
**PRD:** §4 (menselijk en warm) · **Status:** Idee · **Ronde:** T2 (18 dec), op voorstel van Ilian (2026-12-15)

Acceptatiecriteria:
- [ ] De hero toont een duidelijk tekstvak "Vertel wat je wilt klussen" met een knop.
- [ ] Naast het tekstvak staat een visual (illustratie of foto, plaatshouder tot Ilian kiest) van een adviseur met naam en afdeling, bv. "Sofie, verfafdeling" voor een verfklus.
- [ ] De omschrijving wordt herkend op trefwoorden (verven, laminaat, rek, tegels) en kiest een van de 4 projecten; de adviseur past zich aan het project aan (uit mockdata).
- [ ] Wordt niets herkend, dan opent de planner met de projectkeuze en een algemene adviseur, zonder foutmelding.
- [ ] Die adviseur is dezelfde persoon als in de planner en op de winkelpagina ("In jouw winkel helpt Sofie je verder").
- [ ] Het tekstvak heeft een label en werkt met toetsenbord; zonder JavaScript is er een link naar de planner.

Test cases:
- TC-02.3.a: Gegeven de home, wanneer ik de hero lees, dan staat er een tekstvak met label en een knop.
- TC-02.3.b: Gegeven "ik wil mijn muur verven", wanneer ik verstuur, dan opent de planner met project muur-schilderen.
- TC-02.3.c: Gegeven een verfklus, wanneer ik de hero of planner bekijk, dan staat daar de adviseur met expertise verf (Sofie); bij tegels is dat Amina.
- TC-02.3.d: Gegeven een onbegrijpelijke tekst, wanneer ik verstuur, dan opent de planner met de projectkeuze.
- Opmerking: de mockdata mist een adviseur voor 'wandrek ophangen'; die voegen we toe. Welke winkel is "mijn winkel" regelen we met een eenvoudige standaardwinkel in mockdata.

### US-02.2: Voorbeeldprojecten op de home
**Als** inspiratiezoeker **wil ik** voorbeeldprojecten zien, **zodat ik** er een kan starten.
**PRD:** §2, open vraag 1 · **Status:** Idee · **Ronde:** Cool (30 dec)

Acceptatiecriteria:
- [ ] Een rij toont minstens 4 voorbeeldprojecten uit mockdata, met beeld, titel en alt-tekst.
- [ ] Een klik op een project opent de klusplanner met dat project voorgekozen.

Test cases:
- TC-02.2.a: Gegeven de home, wanneer ik de rij projecten tel, dan zijn het er minstens 4 en heeft elk een alt-tekst.
- TC-02.2.b: Gegeven een project, wanneer ik erop klik, dan opent de klusplanner met de projectnaam in de URL of op de pagina.

## UC-03: Een klusplan maken
Een beginnende klusser beantwoordt vragen en krijgt een klusplan met materiaal, stappen en richtprijs.

### US-03.1: Mockdata voor projecten en producten
**Als** ontwikkelaar **wil ik** één mockdatabestand, **zodat** alle pagina's dezelfde voorbeeldgegevens gebruiken.
**PRD:** §5 (mockdata) · **Status:** In review · **Ronde:** ronde 1

Acceptatiecriteria:
- [x] `src/data/mockdata.json` bevat minstens 4 projecten, 12 producten (met barcode, prijs, gang, rek en voorraad), 2 winkels en 3 adviseurs.
- [x] Het bestand is geldig en wordt door tests ingelezen.

Test cases:
- TC-03.1.a: Gegeven de mockdata, wanneer ik ze inlees, dan hebben alle producten naam, barcode, prijs, gang en voorraad.
- TC-03.1.b: Gegeven de mockdata, wanneer ik de projecten lees, dan verwijst elk materiaal naar een bestaand product.
- TC-03.1.c: Gegeven de mockdata, wanneer ik tel, dan zijn er minstens 4 projecten, 12 producten, 2 winkels en 3 adviseurs.
- TC-03.1.d: Gegeven de mockdata, wanneer ik de barcodes bekijk, dan is elke barcode uniek.

### US-03.2: Klusplanner, stap voor stap
**Als** beginner **wil ik** vragen beantwoorden over mijn ruimte, **zodat ik** een plan krijg.
**PRD:** §3 (Klusplanner) · **Status:** Idee · **Ronde:** T2 (18 dec)

Acceptatiecriteria:
- [ ] Voortgang toont "stap 2 van 4".
- [ ] De stap "Hoe groot is je ruimte?" vraagt maten in cm.
- [ ] "Volgende" werkt alleen met geldige maten; een foutmelding legt uit wat mist.
- [ ] Alles werkt met toetsenbord.
- [ ] De 4 voorbeeldprojecten uit de mockdata zijn kiesbaar en elk past vragen, eenheden en materiaal aan (besluit Ilian 2026-12-15).

Test cases:
- TC-03.2.a: Gegeven stap 2, wanneer ik de pagina lees, dan staat er "stap 2 van 4".
- TC-03.2.b: Gegeven lege maten, wanneer ik op "Volgende" klik, dan blijf ik op de stap en zie ik een foutmelding.
- TC-03.2.c: Gegeven maten 300 en 400, wanneer ik op "Volgende" klik, dan ga ik naar stap 3.
- TC-03.2.d: Gegeven elk van de 4 projecten, wanneer ik de planner doorloop, dan verschillen de vragen of eenheden van stap 3 en 4 per project.
- TC-03.2.e: Gegeven maten 300 en 400, wanneer ik het project wissel, dan rekent de planner met de regel van dat project (liters, pakken, m², bevestigingen).

### US-03.3: Live visualisatie van de ruimte
**Als** beginner **wil ik** zien hoe mijn ruimte eruitziet terwijl ik kies, **zodat ik** vertrouwen krijg.
**PRD:** §3 (visualisatie) · **Status:** Idee · **Ronde:** T2 (18 dec)

Acceptatiecriteria:
- [ ] Rechts naast de vraag staat een voorbeeld dat meeverandert met de maten en keuzes.
- [ ] De visualisatie heeft een tekstuitleg voor schermlezers.
- [ ] Animaties worden niet getoond bij "verminderde beweging".
- [ ] De visualisatie hangt af van de klus (besluit Ilian 2026-12-15): bij verven, laminaat en tegels een ruimte die meeverandert met maten en kleur; bij een wandrek of schap een weergave van het ding zelf (3D of schets) dat je in de ruimte kunt plaatsen, om te zien of het past.

Test cases:
- TC-03.3.a: Gegeven maten 300 x 400, wanneer ik ze wijzig naar 500 x 400, dan verandert de weergegeven afmeting in de visualisatie.
- TC-03.3.b: Gegeven de visualisatie, wanneer ik de tekstuitleg lees, dan noemt hij de gekozen maten.
- TC-03.3.c: Gegeven `prefers-reduced-motion`, wanneer de pagina laadt, dan zijn animaties uitgeschakeld.

### US-03.4: Klusplan bouwt zich blok per blok op
**Als** beginner **wil ik** mijn plan zien groeien met elk antwoord, **zodat ik** de vooruitgang voel (wauw-effect).
**PRD:** §3 (wauw-effect) · **Status:** Idee · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Elk beantwoord stap voegt een blok toe (materiaal, stappen, kosten).
- [ ] Blokken verschijnen met een korte animatie die uit te zetten is.
- [ ] Het eindresultaat leidt naar "Mijn klusplan".

Test cases:
- TC-03.4.a: Gegeven stap 1 beantwoord, wanneer ik het plan lees, dan staat er één blok.
- TC-03.4.b: Gegeven alle stappen beantwoord, wanneer ik op "Toon mijn klusplan" klik, dan opent de pagina Mijn klusplan.
- TC-03.4.c: Gegeven verminderde beweging, wanneer een blok verschijnt, dan gebeurt dat zonder animatie.

### US-03.5: Mijn klusplan (materiaal, stappen, prijs, acties)
**Als** beginner **wil ik** één plan met materiaal, stappen en richtprijs, **zodat ik** weet wat ik nodig heb.
**PRD:** §3 (Mijn klusplan) · **Status:** Idee · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Blok Materiaallijst toont producten met prijs en voorraad in de gekozen winkel.
- [ ] Blok Stappen toont stappen met een ondertitelde video-plaats (mock).
- [ ] Zijkolom toont richtprijs en de knoppen "Reserveer mijn klusbox", "Bewaar mijn plan" en "Vraag advies of vakman".
- [ ] "Reserveer mijn klusbox" en "Bewaar mijn plan" tonen een conceptmelding en een QR-code, geen echt account of betaling.
- [ ] Een QR-code van het plan staat bovenaan (voor US-05.1).

Test cases:
- TC-03.5.a: Gegeven een plan, wanneer ik de materiaallijst lees, dan toont elke regel naam, prijs en voorraad.
- TC-03.5.b: Gegeven de richtprijs, wanneer ik de regels optel, dan klopt het totaal.
- TC-03.5.c: Gegeven "Reserveer mijn klusbox", wanneer ik klik, dan zie ik een conceptmelding en geen betaalformulier.
- TC-03.5.d: Gegeven de pagina, wanneer ik zoek naar de QR-code, dan staat er één met een alt-tekst.

### US-03.6: Ervaren klusser slaat de vragen over
**Als** ervaren klusser **wil ik** de vragen overslaan en direct mijn materiaallijst zien, **zodat ik** niet door een stappenplan hoef dat ik niet nodig heb.
**PRD:** §2 (ervaren klusser) · **Status:** Klaar om te bouwen · **Ronde:** Cool (30 dec, na US-03.5) · **Afhankelijk van:** US-03.2, US-03.5. Eerst weg bij tijdsdruk na US-04.2.

Acceptatiecriteria:
- [ ] Op stap 1 van de klusplanner staat een link "Ik weet wat ik doe: sla de vragen over" (met toetsenbord bereikbaar).
- [ ] De korte route vraagt alleen project en maten ("stap 1 van 2" en "stap 2 van 2") en zet het niveau op "ervaren".
- [ ] Het resultaat is Mijn klusplan met de materiaallijst bovenaan, het totaal erbij, en de stappen ingeklapt.
- [ ] Dezelfde rekenregels als de gewone route: geen tweede berekening.
- [ ] Ongeldige maten geven dezelfde foutmelding als in de gewone route.
- [ ] De uitweg naar een adviseur blijft zichtbaar.

Test cases:
- TC-03.6.a: Gegeven stap 1 van de planner, wanneer ik de pagina lees, dan staat er een link "sla de vragen over" die ik met Tab kan bereiken.
- TC-03.6.b: Gegeven de korte route, wanneer ik hem start, dan staat er "stap 1 van 2" en daarna "stap 2 van 2", en komen stijl en ervaring niet voor.
- TC-03.6.c: Gegeven project P en maten 300 en 400, wanneer ik de materiaallijst van de korte route vergelijk met die van de gewone route met dezelfde invoer, dan zijn de producten en hoeveelheden gelijk.
- TC-03.6.d: Gegeven het resultaat van de korte route, wanneer ik de pagina lees, dan staat de materiaallijst vóór de stappen en zijn de stappen een gesloten `details`-blok.
- TC-03.6.e: Gegeven lege of ongeldige maten in de korte route, wanneer ik op "Volgende" klik, dan blijf ik op de stap en zie ik dezelfde foutmelding als in de gewone route.
- TC-03.6.f: Gegeven de korte route doorlopen, wanneer ik de opgeslagen antwoorden lees, dan staat het niveau op "ervaren".
- TC-03.6.g: Gegeven het resultaat, wanneer ik zoek naar "adviseur", dan staat er een link naar de winkelpagina.

## UC-04: Winkel, advies en vakmensen
Een bezoeker vindt zijn winkel, een adviseur en een lokale vakman.

### US-04.1: Winkelpagina
**Als** bezoeker **wil ik** mijn winkel, openingsuren en adviseurs zien, **zodat ik** een afspraak kan plannen.
**PRD:** §3 (Winkel, advies en vakmensen) · **Status:** Idee · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Een winkelkeuze toont adres, openingsuren en een kaartvoorstelling (mock).
- [ ] Adviseurs tonen foto, expertise en een knop "Maak een afspraak".
- [ ] Een afspraak maken toont een bevestiging als concept.

Test cases:
- TC-04.1.a: Gegeven winkel A gekozen, wanneer ik de pagina lees, dan staan adres en openingsuren van winkel A erop.
- TC-04.1.b: Gegeven een adviseur, wanneer ik hem lees, dan heeft hij foto met alt-tekst en expertise.
- TC-04.1.c: Gegeven "Maak een afspraak", wanneer ik klik, dan zie ik een conceptbevestiging.

### US-04.2: Lokale vakmensen en handelaars
**Als** bezoeker **wil ik** lokale vakmensen zien, **zodat ik** hulp vind als het zelf niet lukt.
**PRD:** §3 · **Status:** Idee · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Een lijst toont minstens 3 vakmensen of handelaars met specialisme en afstand (mock).
- [ ] Een knop "Vraag een vakman" toont een conceptbevestiging.

Test cases:
- TC-04.2.a: Gegeven de pagina, wanneer ik de lijst tel, dan zijn er minstens 3 items met specialisme.
- TC-04.2.b: Gegeven "Vraag een vakman", wanneer ik klik, dan zie ik een conceptbevestiging.

## UC-05: Het klusplan in de winkel (mobiel)
Een klant komt met zijn gsm de winkel in, toont zijn plan, volgt een route en controleert producten met de camera.

### US-05.1: Plan tonen aan de expert via QR
**Als** klant **wil ik** mijn plan met een QR-code tonen, **zodat de** medewerker het kan bekijken zonder dat ik alles herhaal.
**PRD:** §3 (mobiel, QR) · **Status:** Idee · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Het scherm toont de QR-code, een samenvatting van het plan en mijn vragen voor de expert.
- [ ] Delen van maten en foto's vraagt eerst toestemming (schakelaar, standaard uit).
- [ ] De knop "Roep een expert" toont een bevestiging als concept.

Test cases:
- TC-05.1.a: Gegeven het scherm, wanneer ik het lees, dan staan QR, samenvatting en vragenveld erop.
- TC-05.1.b: Gegeven de toestemming uit, wanneer ik het scherm open, dan worden maten en foto's niet getoond voor de expert.
- TC-05.1.c: Gegeven "Roep een expert", wanneer ik klik, dan zie ik een conceptbevestiging.

### US-05.2: Looproute door de winkel
**Als** klant **wil ik** de producten in logische volgorde met gang en rek, **zodat ik** niets mis.
**PRD:** §3 (looproute) · **Status:** Idee · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] De lijst is gesorteerd op looproute (gang, dan rek).
- [ ] Het volgende product toont gang, rek en voorraad.
- [ ] "Niet gevonden? Vraag hulp" is zichtbaar.

Test cases:
- TC-05.2.a: Gegeven een plan met 3 producten in gangen 5, 2 en 9, wanneer ik de route open, dan staan ze in volgorde 2, 5, 9.
- TC-05.2.b: Gegeven het volgende product, wanneer ik het lees, dan staan gang, rek en voorraad erbij.

### US-05.3: Proef: barcode lezen met de camera
**Als** ontwikkelaar **wil ik** snel weten of barcodescan in de browser werkt, **zodat het** risico klein blijft.
**PRD:** §5 (risico's), open vraag 4 · **Status:** Idee · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Een kleine testpagina vraagt cameratoestemming en leest een EAN-barcode.
- [ ] Het resultaat (werkt of niet, op welk toestel) staat in `docs/NOTES.md`.
- [ ] Is er geen camera of geen toestemming, dan komt er een duidelijke melding en een alternatief (foto of voorbeeldscan).

Test cases:
- TC-05.3.a: Gegeven een barcode-tekst "5412345678901", wanneer de scanlogica hem verwerkt, dan wordt het bijhorende mockproduct gevonden.
- TC-05.3.b: Gegeven geen camera, wanneer ik de scan start, dan zie ik een melding met een alternatief.
- TC-05.3.c: Gegeven een onbekende barcode, wanneer de scanlogica hem verwerkt, dan zie ik "Product niet gevonden".

### US-05.4: Controleer mijn keuze met de scanner
**Als** klant **wil ik** een barcode scannen, **zodat ik** zeker het juiste item heb.
**PRD:** §3 (barcodescan) · **Status:** Idee · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] De scan vergelijkt de barcode met de materiaallijst van het plan.
- [ ] Het resultaat is "Klopt met je plan" of "Klopt niet", met uitleg en het juiste product.
- [ ] De klant of expert bevestigt; de scan keurt nooit zelf goed.
- [ ] "Twijfel? Vraag de expert" is zichtbaar.

Test cases:
- TC-05.4.a: Gegeven een plan met product P, wanneer ik de barcode van P scan, dan zie ik "Klopt met je plan".
- TC-05.4.b: Gegeven een plan met P, wanneer ik de barcode van product Q scan, dan zie ik "Klopt niet" met het juiste product P.
- TC-05.4.c: Gegeven een goede scan, wanneer ik nog niet bevestig, dan is het product niet afgevinkt.

### US-05.5: Bevestiging en verder
**Als** klant **wil ik** zien hoever ik ben, **zodat ik** vlot naar het volgende product ga.
**PRD:** §3 (bevestiging) · **Status:** Idee · **Ronde:** nog niet gepland

Acceptatiecriteria:
- [ ] Voortgang toont "4 van 12 in je kar".
- [ ] "Naar volgend product" gaat naar het volgende op de route.
- [ ] "Reken mijn lijst af" toont een conceptmelding, geen betaling.

Test cases:
- TC-05.5.a: Gegeven 4 bevestigde producten van 12, wanneer ik de voortgang lees, dan staat er "4 van 12".
- TC-05.5.b: Gegeven het laatste product bevestigd, wanneer ik "Naar volgend product" klik, dan zie ik dat de lijst klaar is.
- TC-05.5.c: Gegeven "Reken mijn lijst af", wanneer ik klik, dan zie ik een conceptmelding en geen betaalformulier.

## Ideeën voor later
- Foto-upload en LiDAR-scan als invoer van de klusplanner (besloten: later, 2026-12-13)
- Zoekresultaten en echte AI-zoekbalk
- Productpagina en winkelmandje
- Pagina "Inspiratie en uitleg" (voorbeeldprojecten, stappenplannen, video's)
- Account, plan bewaren, prijs vastleggen, herinneringen
- Engelse versie van de site
- Medewerkersscherm en kluspunt
