# Backlog

Gevuld door de skill `backlog-from-prd` uit de goedgekeurde PRD (2026-12-13). Structuur: use case (UC) bevat stories (US), elke story heeft acceptatiecriteria en test cases (TC).
Statussen: `Idee`, `Klaar om te bouwen`, `Bezig`, `In review`, `Klaar`.
Afspraak: alle tekst is Nederlands, alle gegevens zijn mockdata, kleuren en lettertypes alleen via CSS-variabelen. Elke pagina werkt op desktop en op mobiel.

## Overzicht
| UC | Titel | Stories | MVP | Status |
| --- | --- | --- | --- | --- |
| UC-01 | Basis van de site (huisstijl, menu, footer, online, toegankelijkheid) | 5 | ja | In review (US-01.1 tot US-01.5) |
| UC-02 | Een bezoeker start vanaf de home | 2 | ja | In review (US-02.1), Bezig (US-02.3) |
| UC-03 | Een beginnende klusser werkt een project uit en krijgt een klusplan | 6 | ja | In review (US-03.1, US-03.2, US-03.7, US-03.9), In review (US-03.3, US-03.10, US-03.11), In review (US-03.5), In review (US-03.8) |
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
- TC-01.4.c: Gegeven alle pagina's, wanneer ik ze lees, dan zegt geen enkele pagina nog "komt eraan".
- TC-01.4.d: Gegeven elke pagina, wanneer ik het menu lees, dan heeft precies één item `aria-current="page"` en dat is het item van die pagina.
- TC-01.4.e: Gegeven alle pagina's, wanneer ik de `nav` en de `footer` vergelijk (zonder `aria-current`), dan zijn ze op elke pagina gelijk.
- TC-01.4.f: Gegeven elke pagina, wanneer ik het eerste focusbare element lees, dan is het een link "Naar de inhoud" die naar het `main`-gebied wijst.

### US-01.5: Toegankelijkheid en bijschaven
**Als** bezoeker met een beperking of een gsm **wil ik** een site die goed leesbaar en bedienbaar is, **zodat ik** hem zonder hulp kan gebruiken.
**PRD:** §3 (toegankelijkheid) · **Status:** In review · **Ronde:** T5 (ronde 6)

Acceptatiecriteria:
- [x] Elke pagina heeft `lang="nl"`, één `h1`, en de gebieden `nav`, `main` en `footer`.
- [x] Koppen slaan geen niveau over (`h1`, dan `h2`, enzovoort).
- [x] Elke afbeelding heeft een alt-tekst (leeg bij pure sier) en elk invoerveld een gekoppeld label.
- [x] Tekst en achtergrond halen minstens contrast 4,5 op 1 (de gebruikte paren uit de tokens).
- [x] Knoppen en links die je aantikt zijn minstens 44 px hoog.
- [x] Bij `prefers-reduced-motion` staan alle animaties en overgangen uit.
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
**PRD:** §4 (menselijk en warm) · **Status:** In review · **Ronde:** T2 (18 dec), op voorstel van Ilian (2026-12-15)

Acceptatiecriteria:
- [ ] De hero toont een duidelijk tekstvak "Vertel wat je wilt klussen" met een knop.
- [x] Naast het tekstvak staat een visual (illustratie of foto, plaatshouder tot Ilian kiest) van een adviseur met naam en afdeling, bv. "Sofie, verfafdeling" voor een verfklus.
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

### US-02.2: Inspiratie en uitleg
**Als** inspiratiezoeker **wil ik** voorbeeldklussen met uitleg zien, **zodat ik** er een kan starten.
**PRD:** §2, open vraag 1 · **Status:** Klaar · **Ronde:** 5 (T4). Verruimd op 2026-12-17: een eigen pagina in plaats van een rij op de home.

Acceptatiecriteria:
- [x] `inspiratie.html` toont de 4 klussen uit de mockdata als kaart, met een illustratie (met tekstalternatief), titel, duur en niveau.
- [x] De stappen van een klus staan ingeklapt op de kaart.
- [x] "Start deze klus" opent de klusplanner met dat project voorgekozen, ook als er een profiel actief is.

Test cases:
- TC-02.2.a: Gegeven de pagina, wanneer ik de kaarten tel, dan zijn het er 4 en heeft elke illustratie een tekstalternatief.
- TC-02.2.b: Gegeven een klus, wanneer ik "Start deze klus" volg, dan opent de klusplanner met dat project, ook met profiel Emma.
- TC-02.2.c: Gegeven een kaart, wanneer ik de stappen openklap, dan lees ik de stappen van die klus uit de mockdata.

### US-02.5: Productoverzicht per klus
**Als** ervaren klusser **wil ik** per klus zien welk materiaal er is en waar het ligt, **zodat ik** snel weet wat ik nodig heb.
**PRD:** §3 · **Status:** Klaar · **Ronde:** 5 (T4)

Acceptatiecriteria:
- [x] `producten.html` toont alle producten uit de mockdata met naam, voorbeeldprijs, voorraad, gang en rek.
- [x] Filterknoppen per klus tonen alleen het materiaal van die klus, met een link naar de planner voor die klus.
- [x] De pagina zegt dat prijzen en voorraad voorbeelden zijn.

Test cases:
- TC-02.5.a: Gegeven de pagina, wanneer ik de kaarten tel, dan zijn het er evenveel als producten in de mockdata.
- TC-02.5.b: Gegeven het filter "Laminaat", wanneer ik klik, dan staat alleen het laminaatmateriaal er en is de knop actief.
- TC-02.5.c: Gegeven een gekozen klus, wanneer ik "Maak mijn plan" volg, dan opent de planner met die klus.
- TC-02.5.d: Gegeven de pagina, dan lees ik dat prijzen en voorraad voorbeelden zijn.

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
**PRD:** §3 (Klusplanner) · **Status:** In review · **Ronde:** T2 (18 dec)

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
**PRD:** §3 (visualisatie) · **Status:** In review · **Ronde:** T3 (ronde 4)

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
**PRD:** §3 (Mijn klusplan) · **Status:** In review · **Ronde:** T3 (ronde 4)

Acceptatiecriteria:
- [x] Blok Materiaallijst toont producten met prijs en voorraad in de gekozen winkel. (Deel A: gebouwd met mockvoorraad; een winkel kiezen kan nog niet.)
- [x] Blok Stappen toont stappen met een ondertitelde video-plaats (mock). (Niveau Gevorderd ziet alleen de lijst met staptitels.)
- [x] Zijkolom toont richtprijs en de knoppen "Reserveer mijn klusbox", "Bewaar mijn plan" en "Vraag advies of vakman" (sinds 23 dec "Vraag advies", opent het afspraakvenster). (Volgens de wireframe staan prijs en knoppen onder de materiaallijst; rechts staan eindresultaat en adviseur.)
- [x] "Reserveer mijn klusbox" en "Bewaar mijn plan" tonen een conceptmelding en een QR-code, geen echt account of betaling. (De QR-code is een voorbeeld en staat altijd boven de materiaallijst.)
- [x] Een QR-code van het plan staat bovenaan (voor US-05.1).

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

### US-02.7: Overige pagina's in het nieuwe design
**Als** bezoeker **wil ik** dat elke pagina er hetzelfde uitziet als de home en de planner, **zodat ik** het gevoel heb dat ik op één site zit.
**PRD:** §2 · **Status:** Klaar · **Ronde:** designronde, fase 3 (voorstel `docs/project/voorstel-design/`)

Acceptatiecriteria:
- [x] Mijn projecten, Inspiratie, Producten, Winkels en advies, Mijn klusplan en In de winkel hebben dezelfde header als de home.
- [x] Kaarten, knoppen, filters, velden en vensters volgen het design: rechthoekig met licht ronde hoeken, blauwe koppen, lichte vlakken.
- [x] "Praat met mijn winkel" staat één keer op de home, in het blok met Sofie.

Test cases:
- TC-02.7.a: Gegeven elke genoemde pagina, dan gebruikt de body het gedeelde design (class `site-app`).
- TC-02.7.b: Gegeven de pagina Producten, dan zijn de filterknoppen rechthoekig (hoek 8 px), niet rond.
- TC-02.7.c: Gegeven de home, dan is er één link "Praat met mijn winkel" en die staat in het blok met Sofie.

### US-02.8: Productfoto's
**Als** klusser **wil ik** foto's van de producten zien, **zodat ik** ze herken in de lijst en in de winkel.
**PRD:** §2 · **Status:** Klaar · **Ronde:** designronde (vraag Ilian 2026-12-17, bron hubo.be)

Acceptatiecriteria:
- [x] Elk van de 14 producten heeft een foto op Producten, in de materiaallijst van Mijn klusplan en in de looproute.
- [x] De pagina Producten vermeldt dat de foto's van hubo.be komen en voor een schoolproject dienen.

Test cases:
- TC-02.8.a: bij elk product-id hoort een bestand in `assets/images/products/`.
- TC-02.8.b: elke productkaart toont zijn foto (lege alt, lazy).
- TC-02.8.c en d: materiaallijst en looproute tonen de foto per regel.
- TC-02.8.e: de bronvermelding staat op Producten.

### US-02.9: Sfeerfoto's
**Als** bezoeker **wil ik** echte foto's van klussen en kamers zien, **zodat ik** zin krijg om te beginnen.
**PRD:** §2 · **Status:** Klaar · **Ronde:** designronde (akkoord Ilian 2026-12-17, bron Unsplash)

Acceptatiecriteria:
- [x] De vier klustegels op de home hebben een foto, met leesbare tekst erop.
- [x] Elke kaart op Inspiratie toont een voorbeeldfoto naast de 3D-kamer, en de pagina vermeldt Unsplash.

Test cases:
- TC-02.9.a: elke klustegel toont zijn foto (lege alt, lazy).
- TC-02.9.b: elke inspiratiekaart toont zijn foto (met alt) naast de 3D-kamer.
- TC-02.9.c: de bronvermelding Unsplash staat op Inspiratie.

### US-02.10: Echte gezichten voor de experten
**Als** bezoeker **wil ik** de experten als echte mensen zien, **zodat** het advies persoonlijk voelt.
**PRD:** §2 · **Status:** Klaar · **Ronde:** designronde (vraag Ilian 2026-12-17, foto's van Unsplash)

Acceptatiecriteria:
- [x] Rechts in de hero van de home staat een uitgesneden poster van Sofie, Joren en Amina, in plaats van de 3D-kamer met verfstalen.
- [x] Overal waar een adviseur met illustratie stond, staat zijn of haar foto.

Test cases:
- TC-02.10.a: de home toont de poster in de hero, zonder kamer of verfstalen.
- TC-02.10.b: elke adviseur in de data heeft een foto, en het blok met Sofie op de home toont haar foto.
- TC-02.10.c: de poster is 1600 px breed en de portretten 640 px, scherp genoeg voor schermen met veel pixels.

### US-02.11: Persoonlijke hulp in de planner
**Als** bezoeker **wil ik** in de planner een duidelijke knop om mijn adviseur te vragen, **zodat** ik tips krijg die passen bij mijn klus.
**PRD:** §2 · **Status:** In review · **Ronde:** Ronde 6 (T5) (feedback Ilian 2026-12-18, punt 4)

Acceptatiecriteria:
- [x] In elke stap staat een ronde foto-knop "Vraag <voornaam>" van de adviseur van de gekozen klus, rechtsonder en zonder de knoppen Volgende en Terug te bedekken. Op de gsm staat Opslaan rechtsonder in de kamer en scrolt de kop mee (feedback 2026-12-18 b).
- [x] De knop opent een pop-up (bottom sheet op gsm) met de spraakbalk en 2 tot 4 tips die live meeveranderen met klus, niveau, kleur en maten, een link "Laat je helpen in de winkel" en een knop "Sluiten".
- [x] Een rode stip toont nieuw advies; Escape en Sluiten sluiten de pop-up en geven de focus terug; de kleurdialoog sluit de pop-up.

Test cases:
- TC-02.11.a: advisorTips geeft 2 tot 4 tips per klus, per niveau andere tekst, een donkere-kleurtip en een "Grote ruimte"-tip vanaf 15 m² (tests/advisor-help.test.js, "advisorTips").
- TC-02.11.b: de knop en de pop-up (titel, tips live, winkellink, sluiten, focus, een pop-up tegelijk) en de nieuw-advies-stip (tests/advisor-help.test.js, "advisor button", "advisor pop-up", "new-advice dot").
- TC-02.11.c: de stijlen: knop vast in de hoek van minstens 56 px, bottom sheet op gsm, geen vaste kleuren (tests/advisor-help.test.js, "advisor styles").

### US-02.6: Home in het nieuwe design
_Aangepast 2026-12-18: kleurenrij vervangen door voorbeeldprojecten (feedback Ilian)_
**Als** bezoeker **wil ik** een home die meteen laat zien wat ik met mijn kamer kan doen, **zodat ik** zin krijg om te starten.
**PRD:** §2 · **Status:** Klaar · **Ronde:** designronde, fase 2 (voorstel `docs/project/voorstel-design/`, scherm home)

Acceptatiecriteria:
- [x] Hero met blauw vlak (klusvraag) en daarnaast de 3D-kamer met verfstalen; een staal verandert de muur.
- [x] "Maak mijn plan" opent de schermvullende planner met mijn tekst (vervangt de planner in de hero van US-03.9).
- [x] Onder de hero: drie beloftes, vier klustegels naar de planner, drie voorbeeldprojecten en een blok met Sofie.
- [x] Het voorbeeldproject van Emma opent de planner met muur schilderen in Salie.

Test cases:
- TC-02.6.a: Gegeven de home, wanneer ik op het staal Terracotta klik, dan is de muur terracotta.
- TC-02.6.b: Gegeven een getypte klus, wanneer ik "Maak mijn plan" kies, dan gaat het formulier naar klusplanner.html met die tekst.
- TC-02.6.c: Gegeven de home, dan zijn er vier klustegels en linkt elke tegel naar de planner met die klus.
- TC-02.6.d: Gegeven de kleur Oker in de rij, wanneer ik die volg, dan opent de planner op muur schilderen met Oker gekozen.

### US-04.3: Winkelkaart met alle echte HUBO-winkels
**Als** klant **wil ik** alle HUBO-winkels op een kaart zien en er een kiezen, **zodat ik** de dichtstbijzijnde vind.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 3) punt 4

Bron: de 160 winkelpagina's van hubo.be (naam, adres, telefoon, coördinaten, openingsuren), opgehaald op 2026-12-19 in `src/data/stores.json`. Bronvermelding op de pagina.

Acceptatiecriteria:
- [x] `winkel.html` toont een OpenStreetMap-kaart (Leaflet, in `src/vendor/leaflet/`, geen build-stap) met alle winkels als klikbare markeringen; de gekozen winkel is anders gekleurd en de kaart schuift ernaartoe.
- [x] Een winkel kiezen (markering of lijst/zoekveld op naam of postcode) toont adres, telefoon, openingsuren (vandaag open/gesloten) en de knop "Route in Google Maps".
- [x] Lokale kluspartners (voorbeeldgegevens) staan met een andere markering op de kaart, met filter aan/uit.
- [x] De kaart is bruikbaar met het toetsenbord (lijst als alternatief), heeft een tekstalternatief en "© OpenStreetMap" staat erbij.

Test cases:
- TC-04.3.a: Gegeven `stores.json`, dan bevat het 160 winkels met naam, adres, coördinaten in België en openingsuren.
- TC-04.3.b: Gegeven de winkelpagina, dan zijn er evenveel markeringen (of lijstitems) als winkels, en een winkel kiezen toont adres, uren en de Google Maps-route.
- TC-04.3.c: Gegeven zoeken op "Mechelen" of "2800", dan blijven alleen passende winkels over.
- TC-04.3.d: Gegeven partners aan/uit, dan verschijnen of verdwijnen de partnermarkeringen.
(Tests: `tests/store-locator.test.js`.)

### US-04.4: Specialisten per winkel
**Als** klant **wil ik** weten welke specialist in welke winkel werkt, **zodat ik** gericht langs kom.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 3) punt 5

Acceptatiecriteria:
- [x] "Jouw adviseurs" toont een grotere lijst specialisten (verf, vloeren, tegels, hout, elektriciteit, sanitair, tuin, gereedschap) met foto of initialen, vakgebied en de winkel(s) waar je hen vindt (voorbeeldgegevens, duidelijk als voorbeeld).
- [x] Filter op vakgebied en op de gekozen winkel; de aanbevolen specialist voor jouw klus staat bovenaan.
- [x] "Maak een afspraak" blijft werken.

Test cases:
- Vervallen sinds 22 dec: TC-04.4.a, b en c, de namenlijst en het filter (geen verzonnen mensen meer, ronde 3).
- TC-04.4.a: Gegeven de gegevens, dan zijn er minstens 12 specialisten met een winkel uit `stores.json`.
- TC-04.4.b: Gegeven een vakgebied-filter, dan blijven alleen die specialisten over.
- TC-04.4.c: Gegeven een gekozen winkel, dan staan de specialisten van die winkel bovenaan of zijn de enige.
- TC-04.4.d: Gegeven een klus, dan kent de aanbevolen expert het vakgebied van die klus (besluit 23 dec).
- TC-04.4.e: Gegeven een gekozen winkel, dan toont "Advies per vakgebied" alleen advies dat je in die winkel krijgt (besluit 23 dec).
(Tests: `tests/specialists.test.js`, `tests/job-experts.test.js`.)

### US-03.23: Gereedschap en werkmateriaal bij je klusplan
**Als** klusser **wil ik** weten welke tools ik nodig heb, **zodat ik** niets vergeet en grote tools kan huren of lenen.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 3) punt 3

Acceptatiecriteria:
- [x] Mijn klusplan heeft naast "Dit heb je nodig" een sectie "Gereedschap en werkmateriaal", gegroepeerd in Essentieel en Nice to have, per niveau (Beginner heeft er meer nodig of handigere varianten, Gevorderd minder).
- [x] Per tool: naam, waarom je het nodig hebt, en waar het kan: "Heb ik al", "Huur bij HUBO" (verhuurservice) of "Leen bij een klussenpartner" (voorbeeldpartners).
- [x] Grote tools (bv. tegelsnijder, schuurmachine, vloerzaag) hebben rechtstreeks de knoppen "Huur bij HUBO" en "Leen bij een partner" (link naar winkelpagina of hubo.be verhuurservice); "Heb ik al" wordt per profiel bewaard.

Test cases:
- TC-03.23.a: Gegeven een klus en een niveau, dan geeft de logica essentiële en nice-to-have tools, met een andere lijst per niveau.
- TC-03.23.b: Gegeven Mijn klusplan, dan staat de sectie met beide groepen en per tool de knoppen.
- TC-03.23.c: Gegeven "Heb ik al" aangevinkt, dan blijft dat bewaard per profiel.
(Tests: `tests/tools-list.test.js`.)

### US-03.24: Mijn projecten en klusplan zeggen hetzelfde
**Als** klusser **wil ik** op mijn klusplan dezelfde status zien als in Mijn projecten, **zodat ik** niet verward raak.
**PRD:** §2 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 3) punt 2

Acceptatiecriteria:
- [x] De foto op de projectkaart is een link naar de klusplanpagina van dat project.
- [x] Op Mijn klusplan staan status, voortgang (balk en procent), totale kost, overschot en bij Vastgelopen de reden en de hulpknop, uit dezelfde gegevens en opslag als Mijn projecten.
- [x] Status wijzigen op de ene pagina geldt ook op de andere.

Test cases:
- TC-03.24.a: Gegeven een projectkaart, dan is de foto een link naar `klusplan.html` (met voorbeeld-parameter indien nodig).
- TC-03.24.b: Gegeven een vastgelopen project, dan toont Mijn klusplan de reden, voortgang en hulpknop.
- TC-03.24.c: Gegeven een statuswijziging op Mijn projecten, dan toont Mijn klusplan dezelfde status.
(Tests: `tests/project-status-sync.test.js`.)

### US-02.13: Adviseur met warme, visuele tips
**Als** klusser **wil ik** tips die menselijk en duidelijk zijn, **zodat ik** me begeleid voel en geen muur van tekst lees.
**PRD:** §2 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 3) punt 1

Acceptatiecriteria:
- [x] De adviseurspop-up toont tips als kaartjes met een icoon of kleine illustratie en een korte kop (bv. Voorbereiding, Tijdens het werk, Wachttijd, Veiligheid, Opruimen), in warme taal ("Jij kan dit").
- [x] Er staat per klus minstens één "Wachttijd"-tip met een leuk alternatief (bv. bij verf die droogt: bereid de volgende muur voor, zet koffie, kijk een aflevering van je favoriete serie); ook voor vloer, tegels en rek.
- [x] De tips blijven per klus en niveau verschillen en zijn kort (maximaal twee zinnen per kaartje).

Test cases:
- TC-02.13.a: Gegeven een klus, dan geeft de adviseurslogica tips met type, icoon en tekst, waaronder minstens één Wachttijd-tip per klus.
- TC-02.13.b: Gegeven de pop-up, dan staan de tips als kaartjes met icoon en kop in plaats van een gewone lijst.
- TC-02.13.c: Gegeven een tip, dan is hij niet langer dan 160 tekens.
(Tests: `tests/advisor-tips.test.js`.)

### US-03.25: Rustiger klusplan met status bovenaan
**Als** klusser **wil ik** direct zien waar ik stond en het echte plan niet verdrinken zien, **zodat ik** snel verder kan.
**PRD:** §2 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 4) punten 1, 3, 4, 5

Acceptatiecriteria:
- [x] Het statusblok ("Waar sta je met deze klus?") staat bovenaan het klusplan, direct onder de titel en chips, vóór het besparingsblok.
- [x] Het statusblok gebruikt de volle breedte: op brede schermen staan status, voortgang, kost en overschot netjes naast elkaar in één rij met de reden en de hulpknop eronder; op smalle schermen onder elkaar.
- [x] Het besparingsblok "Dit bespaar je met je klusplan" is compact: één lage balk met percentage, bedrag en tijd naast elkaar, kleiner lettertype, geen groot blok meer.
- [x] Bij gereedschap staan de huur- of leen-items in een eigen groep "Huren of lenen" bovenaan of apart van de groepen Essentieel en Nice to have, met "Heb ik al" per item; de andere groepen tonen alleen wat je zelf koopt of al hebt.

Test cases:
- TC-03.25.a: Gegeven het klusplan, dan staat `section.plan-status` vóór `section.plan-savings`.
- TC-03.25.b: Gegeven het besparingsblok, dan heeft het de klasse voor compacte weergave en geen groot percentage-element van een apart blok (`.savings-main` is inline).
- TC-03.25.c: Gegeven de gereedschapslijst, dan staan alle `rentable` tools in `ul.tool-list[data-group="huren"]` onder het kopje "Huren of lenen", en komen ze niet nog eens voor bij Essentieel of Nice to have.
(Tests: `tests/plan-layout.test.js`.)

### US-01.9: Pop-up sluit bij een klik erbuiten
**Als** bezoeker **wil ik** een pop-up sluiten door ernaast te klikken of te tikken, **zodat ik** niet naar een knop moet zoeken.
**PRD:** §2 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 4) punt 2

Acceptatiecriteria:
- [x] De adviseurspop-up, het winkelpaneel/de winkelmand en de afspraakdialoog sluiten bij een klik of tik buiten het paneel (bij een onderblad op gsm: op het scherm erboven).
- [x] Een klik binnen het paneel of op de knop die hem opent sluit hem niet; Escape sluit hem nog steeds en de focus gaat terug naar de knop.
- [x] Er komt een lichte donkere achtergrond (scrim) achter het paneel die dat duidelijk maakt.

Test cases:
- TC-01.9.a: Gegeven een open pop-up, dan sluit een klik op het scrim of ergens buiten het paneel hem.
- TC-01.9.b: Gegeven een klik binnen het paneel, dan blijft hij open.
- TC-01.9.c: Gegeven Escape, dan sluit hij en staat de focus weer op de openknop.
(Tests: `tests/popup-outside-click.test.js`.)

### US-04.5: Winkelkaart toont meteen de gegevens, nette filters en andere winkel kiezen
**Als** klant **wil ik** na een klik op een winkel direct de gegevens zien, **zodat ik** zeker weet dat de winkel gekozen is.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 4) punten 6 en 7

Acceptatiecriteria:
- [x] Een klik op een markering opent een infokaartje op de kaart zelf (Leaflet-popup) met naam, adres, vandaag open/gesloten, telefoon en de knoppen "Kies deze winkel" en "Route".
- [x] "Kies deze winkel" maakt hem de gekozen winkel, kleurt de markering rood, werkt de detailkaart bij en scrolt die zacht in beeld (zonder dat de focus verspringt).
- [x] Bij de specialisten staat bovenaan "Gekozen winkel: <naam>" met een knop "Andere winkel kiezen" die naar de kaart scrolt en de zoek focust.
- [x] De filterbalk van de specialisten is netjes uitgelijnd: Vakgebied, het vinkje "Alleen in mijn winkel" en de gekozen winkel staan op één rij (smal scherm onder elkaar), met gelijke hoogtes en lijnen.

Test cases:
- TC-04.5.a: Gegeven een klik op een winkelmarkering, dan opent een popup met adres, open/gesloten en een knop "Kies deze winkel".
- TC-04.5.b: Gegeven "Kies deze winkel", dan is die winkel gekozen en toont `.store-card` zijn gegevens.
- TC-04.5.c: Gegeven de specialistenbalk, dan staat daar de gekozen winkel met de knop "Andere winkel kiezen" die de zoek focust.
(Tests: `tests/store-locator-select.test.js`.)

### US-04.6: Mijn winkel overal gelijk, klikbare specialisten en nettere winkelkaart
**Als** klant **wil ik** dat mijn gekozen winkel overal terugkomt en dat ik via een specialist de juiste winkel vind, **zodat ik** zonder zoeken bij de juiste winkel kom.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 5)

Acceptatiecriteria:
- [x] "Mijn winkel" wordt per profiel bewaard (`hubo-winkel:<profielid>`); zonder keuze geldt de winkel van de aanbevolen adviseur. De kaart op `winkel.html` start op die winkel, en wie een andere winkel kiest, bewaart die keuze.
- [x] De footer van alle pagina's toont "Mijn winkel: <naam>, <adres>, <uren>" van die winkel (echte gegevens uit `stores.json`) met een link naar `winkel.html`; geen "HUBO Voorbeeldstad" meer.
- [x] De knop "Route" in het kaartje en op de winkelkaart is een nette knop met icoon (pijl/route), geen onderlijnde link; "Bekijk op hubo.be" verdwijnt, evenals de bronregel "Winkelgegevens: hubo.be".
- [x] De filterbalk van de specialisten staat op één lijn (gelijke hoogte en onderlijn van select, vinkje, gekozen winkel en knop) en de select heeft een eigen pijltje met ademruimte aan de rechterrand.
- [x] Een specialistenkaartje is klikbaar (knop, toetsenbord): hierboven (tussen filterbalk en raster) verschijnt een paneel "<naam> is te vinden in" met per winkel naam, adres, openingsuren van vandaag en knoppen "Kies deze winkel" en "Route", onder elkaar bij meerdere winkels; kiezen selecteert de winkel (kaart, winkelkaart, bewaard).
- [x] De winkels per specialist zijn realistisch: 1 tot 3 naburige winkels (binnen ± 40 km van elkaar), geen verre combinaties zoals Mechelen met Brugge.

Test cases:
- TC-04.6.a: Gegeven een bewaarde winkel, dan start de kaart daarop (setView/flyTo naar die winkel) en toont `.store-card` hem; zonder bewaarde keuze de winkel van de aanbevolen adviseur.
- TC-04.6.b: Gegeven een pagina, dan toont `footer .footer-store` de gekozen echte winkel en komt "Voorbeeldstad" nergens in de HTML of JS meer voor.
- TC-04.6.c: Gegeven de winkelkaart, dan is `a.store-route` een knop met icoon (class `btn-route` en een svg) en bestaat `a.store-site` niet.
- TC-04.6.d: Gegeven een klik op een specialist, dan staat `.specialist-stores-panel` met één blok per winkel met knoppen; kiezen selecteert die winkel.
- TC-04.6.e: Gegeven `specialists.json`, dan liggen alle winkels van één specialist binnen 40 km van elkaar.
(Tests: `tests/my-store.test.js`, `tests/specialist-panel.test.js`.)

### US-03.26: Tools met icoontjes en toevoegen aan het winkelmandje
**Als** klusser **wil ik** een tool in één tik in mijn winkelmandje leggen of afvinken, **zodat ik** niets vergeet.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 5) punt 1

Acceptatiecriteria:
- [x] Per tool staan rechts twee icoonknoppen met toegankelijke naam en tooltip: "Heb ik al" (vinkje, aan/uit, `aria-pressed`) en "Voeg toe aan winkelmandje" (mandje, verandert in "In mandje" met vinkje; nogmaals tikken haalt hem eruit).
- [x] Een toegevoegde tool komt in de winkelmand/het winkelpaneel van die gebruiker (zelfde opslag als de materialen) en wordt per profiel bewaard; "Heb ik al" en "in mandje" sluiten elkaar niet uit maar "Heb ik al" zet de mand-knop uit.
- [x] Huren/lenen-knoppen blijven zichtbaar bij grote tools, de rij blijft rustig (geen lange teksten naast de iconen).

Test cases:
- TC-03.26.a: Gegeven een tool, dan heeft hij `button.tool-have` (aria-pressed) en `button.tool-cart` met een svg-icoon en aria-label.
- TC-03.26.b: Gegeven een klik op `button.tool-cart`, dan staat de tool in de winkelmand en blijft dat na herladen.
- TC-03.26.c: Gegeven "Heb ik al" aangezet, dan is de mand-knop uitgeschakeld.
(Tests: `tests/tool-actions.test.js`.)

### US-01.10: Links in de huisstijl
**Als** bezoeker **wil ik** links die bij de huisstijl passen, **zodat ik** geen standaardblauw zie dat botst.
**PRD:** §2 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 5) punt 6

Acceptatiecriteria:
- [x] Gewone tekstlinks (zoals telefoonnummers) gebruiken het HUBO-donkerblauw uit `:root` met een dunne rode of blauwe onderstreping met afstand, bij hover/focus in het rood uit het brandbook; contrast minstens 4,5:1, focusrand zichtbaar.
- [x] Geen link op de site valt nog terug op het browserstandaardblauw (`#0000ee`) of paars bij bezocht.

Test cases:
- TC-01.10.a: Gegeven de stylesheet, dan heeft `a` een kleur met `var(--color-…)`, en `a:visited` blijft in dezelfde huisstijlkleur.
- TC-01.10.b: Gegeven de gerenderde winkelpagina, dan heeft de telefoonlink die kleur (computed style niet `rgb(0, 0, 238)`).
(Tests: `tests/link-style.test.js`.)

### US-05.7: Plattegrond van de winkel met je locatie
**Als** klant **wil ik** op een plattegrond zien waar ik naartoe moet, **zodat ik** mijn producten sneller vind.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 2) punt 2

Acceptatiecriteria:
- [x] Op "Jouw route" staat een plattegrond (SVG) met gangen en rekken van de voorbeeldwinkel; de producten van het plan staan er als genummerde punten op de juiste gang en rek, in routevolgorde, met een lijn ertussen.
- [x] Een stip "Jij" toont je locatie (gesimuleerd): bij de start bij de ingang, daarna bij het laatst afgevinkte product; het huidige product is gemarkeerd.
- [x] De plattegrond heeft een tekstalternatief ("Plattegrond: ga naar gang 5, rek A1") en de lijst eronder blijft de volledige toegankelijke route.
- [x] Duidelijk als demo gemarkeerd (geen echte plaatsbepaling).

Test cases:
- TC-05.7.a: Gegeven een plan, dan staat per routeproduct een genummerd punt op de plek van zijn gang en rek.
- TC-05.7.b: Gegeven 0 producten bevestigd, dan staat "Jij" bij de ingang; na 1 bevestigd, dan bij product 1; het huidige product heeft `aria-current`.
- TC-05.7.c: Gegeven de plattegrond, dan heeft hij een titel/beschrijving met het huidige product en de plek, en staat de melding "demo" erbij.
(Tests: `tests/store-map.test.js`.)

### US-03.21: Kamer volledig 360 graden draaien
**Als** klusser **wil ik** de kamer volledig rond kunnen draaien, **zodat ik** het resultaat van alle kanten zie.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 2) punt 4

Acceptatiecriteria:
- [x] De kamer is een gesloten ruimte: vier muren en een plafond (of open boven) zodat je er van elke kant naar kunt kijken zonder lege plekken; muren die naar je toe wijzen zijn doorzichtig of weggelaten zodat je erin blijft kijken.
- [x] Je kunt 360 graden draaien door te slepen (muis/vinger) en met de pijltoetsen; de bestaande draaiknoppen blijven werken.
- [x] Bij verminderde beweging draait de kamer niet vanzelf.

Test cases:
- TC-03.21.a: Gegeven de kamer, dan bestaan de vier muren (achter, links, rechts, voor) als vlakken.
- TC-03.21.b: Gegeven een sleepbeweging van -720 tot 720 px of pijltoetsen, dan loopt de draaihoek zonder grens (geen klem op ±45 graden) en wordt hij genormaliseerd.
- TC-03.21.c: Gegeven een hoek waarbij een muur naar de kijker wijst, dan krijgt die muur een kenmerk (bv. `data-facing="front"`) en is hij doorzichtig.
(Tests: `tests/room-360.test.js`.)

### US-03.22: Mijn projecten uitgewerkt
**Als** klusser **wil ik** per project zien hoe ver ik ben en wat het kost, **zodat ik** mijn klussen kan volgen.
**PRD:** §2 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 (deel 2) punt 3

Acceptatiecriteria:
- [x] Elke projectkaart toont een foto van de ruimte (voorbeeldfoto in de stijl van een gsm-foto, duidelijk als voorbeeld gemarkeerd), een status (Bezig, Vastgelopen of Afgerond), voortgang in procent met balk, de totale kost en het overgebleven materiaal.
- [x] Een lopend project kan met een knop als "Afgerond" gemarkeerd worden (per profiel bewaard) en een afgerond project kan weer heropend worden.
- [x] Een project kan als "Vastgelopen" gemarkeerd worden met een korte reden en een knop "Vraag hulp van een expert" (link naar de winkelpagina).
- [x] De voorbeeldprofielen hebben projecten in alle drie de statussen.

Test cases:
- TC-03.22.a: Gegeven een project, dan toont de kaart foto, status, voortgang %, totale kost en overschot.
- TC-03.22.b: Gegeven "Markeer als afgerond", dan verhuist het project naar Afgeronde projecten en blijft dat na herladen.
- TC-03.22.c: Gegeven "Vastgelopen", dan staat er een reden en een knop naar een expert.
- TC-03.22.d: Gegeven de voorbeeldprofielen, dan komen alle drie de statussen voor.
(Tests: `tests/projects-detail.test.js`.)

### US-03.20: Niveauregel weg uit de planner
**Als** klusser **wil ik** geen dubbele informatie zien, **zodat ik** niet twijfel welk niveau geldt.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 punt 5

Acceptatiecriteria:
- [x] De zin "Niveau van deze klus: ..." staat niet meer in de planner; de regel "Geschatte tijd voor jou" blijft (volgt live het gekozen niveau), net als de niveaukeuze en het lijstje met drie niveaus.

Test cases:
- TC-03.20.a: Gegeven stap 1 van de planner, dan bevat de pagina de tekst "Niveau van deze klus" niet meer, en de drie niveaus staan er nog.
(Tests: `tests/planner-level-line.test.js`.)

### US-03.19: "Iets anders" bij keuzevragen
**Als** klusser **wil ik** zelf iets kunnen schrijven als mijn situatie er niet bij staat, **zodat ik** toch verder kan.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 punt 3

Acceptatiecriteria:
- [x] Elke keuzevraag heeft als laatste optie "Iets anders"; kies je die, dan verschijnt een tekstvak met label.
- [x] Het antwoord telt als beantwoord zodra er tekst staat; leeg geeft de bestaande foutmelding.
- [x] Het eigen antwoord wordt per profiel bewaard en hersteld, en komt in Mijn klusplan.

Test cases:
- TC-03.19.a: Gegeven een keuzevraag, dan staat "Iets anders" erbij en is het tekstvak verborgen.
- TC-03.19.b: Gegeven "Iets anders" gekozen en leeg tekstvak, wanneer ik op Volgende klik, dan zie ik de foutmelding.
- TC-03.19.c: Gegeven "Iets anders" met tekst, wanneer ik Volgende klik en later terugkom, dan staat de tekst er nog.
(Tests: `tests/planner-other-answer.test.js`.)

### US-03.17: Visgraat in de 3D-kamer
**Als** klusser **wil ik** het gekozen legpatroon in de kamer zien, **zodat ik** weet hoe mijn vloer eruit komt te zien.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 punt 4

Acceptatiecriteria:
- [x] Kies je "Schuin, in een visgraatpatroon", dan toont de kamer een visgraatpatroon; "Recht" toont het rechte patroon.
- [x] Wisselen tussen de opties past de kamer meteen aan, zonder herladen.

Test cases:
- TC-03.17.a: Gegeven legpatroon visgraat, dan heeft de vloer in de kamer het kenmerk `data-pattern="visgraat"`; bij recht `data-pattern="recht"`.
- TC-03.17.b: Gegeven de stijlen, dan heeft visgraat een eigen planken-opmaak met schuine planken.
(Tests: `tests/room-herringbone.test.js`.)

### US-03.18: Wandrek zichtbaar in de kamer
**Als** klusser **wil ik** het rek in de kamer zien hangen, **zodat ik** het resultaat van mijn klus begrijp.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 punt 7

Acceptatiecriteria:
- [x] Bij de klus "Een wandrek ophangen" toont de 3D-kamer een rek met plank(en) op de muur; het rek staat op een vaste plek op de achterwand (volgt de maten nog niet; Ilian beoordeelt in de demo).
- [x] Het rek heeft een alt-beschrijving voor schermlezers (via de bestaande kamerbeschrijving).

Test cases:
- TC-03.18.a: Gegeven de klus wandrek, dan bevat de kamer een element `.room-shelf` op de achterwand.
- TC-03.18.b: Gegeven een andere klus, dan staat er geen `.room-shelf`.
(Tests: `tests/room-shelf.test.js`.)

### US-02.12: Gezichten blijven in beeld op de poster
**Als** bezoeker **wil ik** de experten altijd zien op de home, **zodat ik** meteen een mens zie, ook als het scherm van vorm verandert.
**PRD:** §2 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 punt 2

Acceptatiecriteria:
- [x] De posterfoto wordt bijgesneden rond de gezichten (`object-position` op de gezichten) in plaats van het midden.

Test cases:
- TC-02.12.a: Gegeven de stijlen, dan heeft `.hero-poster img` `object-fit: cover` en een `object-position` met een verticaal deel kleiner dan 50%.
(Tests: `tests/poster-focus.test.js`.)

### US-05.6: Kar-paneel als lijst, scannen alleen op gsm
**Als** klant **wil ik** in het kar-paneel mijn lijst zien, **zodat ik** in de winkel weet wat ik moet halen.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5), feedback 2026-12-19 punt 1

Acceptatiecriteria:
- [x] Het paneel toont bovenaan "Jouw lijst" met per product naam, aantal en prijs, plus het totaal; zonder plan een lege staat met "Start een project".
- [x] Gewijzigd 25 dec (Ilian): één tegel "Vind je producten in de winkel" onder de lijst, op gsm en computer, in plaats van "Scan een product" en "Mijn looproute"; `in-de-winkel.html#scan` blijft bereikbaar.
- [x] "Toon je plan aan een expert" blijft als kleine link onder de lijst.

Test cases:
- TC-05.6.a: Gegeven een plan, dan staat de lijst met producten en totaal in het paneel.
- TC-05.6.b: Gegeven geen plan, dan staat er een lege staat met link naar de planner.
- TC-05.6.c: Vervallen op 25 dec: de tegel staat nu op elk scherm.
(Tests: `tests/store-panel-list.test.js`.)

### US-03.16: Wat het plan je bespaart
**Als** klusser **wil ik** aan het einde van mijn plan zien hoeveel geld en tijd ik bespaar, **zodat ik** extra reden heb om het plan te volgen.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5)

Acceptatiecriteria:
- [x] Bovenaan Mijn klusplan (direct onder de chips en 'Wijzig mijn antwoorden', feedback 2026-12-18 b) staat een blauwe kaart met het percentage minder uitgeven, de besparing in geld en tijd en een balk.
- [x] De berekening volgt het niveau (Beginner 30% overkoop en 3 extra ritten, Gemiddeld 20% en 2, Gevorderd 10% en 1) en is duidelijk als voorbeeldberekening gemarkeerd.

Test cases:
- Vervangen op 21 dec 2026 (optimalisaties, A7): Mijn klusplan toont nu de berekening van het hoofdmateriaal in plaats van een aangenomen besparing. Sinds 22 dec staat er alleen nog "Berekend op jouw maten." Onderstaande test cases gelden niet meer.
- TC-03.16.a: Gegeven een totaal en niveau, dan geeft `planSavings` besparing, percentage en minuten (onbekend niveau telt als Gemiddeld).
- TC-03.16.b: Gegeven een plan, dan staat de sectie direct na de wijzig-link en vóór het overzicht, met percentage, geld, tijd en disclaimer van dat niveau.
- TC-03.16.c: Gegeven de stijlen, dan is het percentage groot en staan er geen vaste kleuren buiten :root.
(Tests: `tests/savings.test.js`.)

### US-03.15: Plan per niveau
**Als** klusser **wil ik** zien wat mijn niveau verandert aan tijd en materiaal, **zodat ik** een plan krijg dat bij mij past.
**PRD:** §3 · **Status:** In review · **Ronde:** 6 (T5)

Acceptatiecriteria:
- [x] In stap 1 staat het lijstje direct onder de niveaukeuze (drie naast elkaar), met stapnummer en tijdbalkje; alleen de uitleg van het gekozen niveau is open (feedback 2026-12-18 b).
- [x] In stap 1 vergelijkt een lijstje drie niveaus (Beginner, Gemiddeld, Gevorderd) met tijd, aantal producten en een korte toelichting; het gekozen niveau is gemarkeerd en "Geschatte tijd voor jou" volgt live.
- [x] Prijs bovenaan, Mijn klusplan (lijst, totaal, tijd-chip) en In de winkel gebruiken de lijst van het gekozen niveau; Gemiddeld is de basislijst.

Test cases:
- TC-03.15.a: Gegeven een project, dan geven `buildMaterials` en `levelPlan` per niveau een andere lijst en tijd (Beginner meer, Gevorderd minder).
- TC-03.15.b: Gegeven stap 1, wanneer ik een niveau kies, dan verschuift de markering en verandert de tijd en de prijs.
- TC-03.15.c: Gegeven een plan met niveau, dan tonen Mijn klusplan en In de winkel de lijst van dat niveau.
(Tests: `tests/plan-per-level.test.js`.)

### US-03.14: Mijn klusplan in het nieuwe design
**Als** klusser **wil ik** mijn plan zien als een overzicht van mijn kamer met de prijs ernaast, **zodat ik** in één blik weet wat het wordt.
**PRD:** §2 · **Status:** Klaar · **Ronde:** designronde, fase 2 (voorstel, scherm overzicht)

Acceptatiecriteria:
- [x] Bovenaan links het eindbeeld van de kamer met vier hoeken (Voor, Schuin, Recht, Boven), rechts de totaalprijs en de knoppen; daaronder de rest van het plan.

Test cases:
- TC-03.14.a: Gegeven een plan, dan staan totaalprijs en "Toon in de winkel" in het blok naast het eindbeeld.
- TC-03.14.b: Gegeven de hoek Boven, wanneer ik klik, dan toont de kamer van boven; Voor zet hem terug.

### US-03.13: Klusplanner in het nieuwe design
**Als** klusser **wil ik** de planner schermvullend, met mijn kamer groot in beeld en mijn keuzes ernaast, **zodat ik** meteen zie wat mijn keuzes doen.
**PRD:** §2 · **Status:** Klaar · **Ronde:** designronde (voorstel `docs/project/voorstel-design/`, akkoord Ilian 2026-12-17)

Acceptatiecriteria:
- [x] `klusplanner.html` is schermvullend: 3D-kamer links, paneel met de huidige stap rechts, een balk met de stappen helemaal rechts; op de gsm kamer boven, stappen en paneel eronder.
- [x] De kamer staat in elke stap in beeld, met een knop voor bovenaanzicht en 3D.
- [x] De totaalprijs (voorbeeldprijs) staat in beeld zodra klus en maten bekend zijn.
- [x] "Opslaan" bewaart de antwoorden; het logo leidt naar de home en het profiel blijft wisselbaar.
- [x] Rechthoekige knoppen met licht afgeronde hoeken, in de merkkleuren.

Test cases:
- TC-03.13.a: Gegeven stap 1, 3 of 4, dan staat de 3D-kamer in beeld.
- TC-03.13.b: Gegeven stap 1 zonder maten, dan is stap 3 in de stappenbalk niet bereikbaar; na geldige maten wel.
- TC-03.13.c: Gegeven een klus en geldige maten, wanneer ik een maat wijzig, dan past de totaalprijs mee.
- TC-03.13.d: Gegeven de knop bovenaanzicht, wanneer ik klik, dan toont de kamer van boven en weer 3D na de 3D-knop.
- TC-03.13.e: Gegeven antwoorden, wanneer ik op Opslaan klik, dan staat het concept bewaard en lees ik een bevestiging.
- TC-03.13.f: Gegeven de planner op de home (hero), dan verandert daar niets.

## UC-04: Winkel, advies en vakmensen
Een bezoeker vindt zijn winkel, een adviseur en een lokale vakman.

### US-04.1: Winkelpagina
**Als** bezoeker **wil ik** mijn winkel, openingsuren en adviseurs zien, **zodat ik** een afspraak kan plannen.
**PRD:** §3 (Winkel, advies en vakmensen) · **Status:** Klaar · **Ronde:** 5 (T4)

Acceptatiecriteria:
- [x] Een winkelkeuze toont adres, openingsuren en een kaartvoorstelling (mock).
- [x] Adviseurs tonen foto, expertise en een knop "Maak een afspraak".
- [x] Een afspraak maken toont een bevestiging als concept.

Test cases:
- TC-04.1.a: Gegeven winkel A gekozen, wanneer ik de pagina lees, dan staan adres en openingsuren van winkel A erop.
- TC-04.1.b: Gegeven een adviseur, wanneer ik hem lees, dan heeft hij foto met alt-tekst en expertise.
- TC-04.1.c: Gegeven "Maak een afspraak", wanneer ik klik, dan zie ik een conceptbevestiging.
- TC-04.1.d: Gegeven profiel Karim, wanneer ik de pagina open, dan staat Amina bovenaan met "Aanbevolen voor jouw klus".
- TC-04.1.e: Gegeven "Nee, alleen de afspraak", wanneer ik bevestig, dan zegt de bevestiging dat mijn klusplan niet gedeeld is.
- TC-04.1.f: Gegeven het afspraakvenster, wanneer ik Escape druk, dan sluit het en staat de focus terug op de knop.
- TC-04.1.g: Gegeven de pagina, dan staan er 3 vakmensen met specialisme en afstand, gemarkeerd als voorbeeld.
- TC-04.1.h: Gegeven een gekozen winkel, wanneer ik een afspraak maak, dan is die in mijn winkel, op een dag dat ze open is (besluit 23 dec).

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
**PRD:** §3 (mobiel, QR) · **Status:** Klaar · **Ronde:** 5 (T4)

Acceptatiecriteria:
- [x] Het scherm toont de QR-code, een samenvatting van het plan en mijn vragen voor de expert.
- [x] Delen van maten en foto's vraagt eerst toestemming (schakelaar, standaard uit).
- [x] De knop "Roep een expert" toont een bevestiging als concept.

Test cases:
- TC-05.1.a: Gegeven het scherm, wanneer ik het lees, dan staan QR, samenvatting en vragenveld erop.
- TC-05.1.b: Gegeven de toestemming uit, wanneer ik het scherm open, dan worden maten en foto's niet getoond voor de expert.
- TC-05.1.c: Gegeven "Roep een expert", wanneer ik klik, dan zie ik een conceptbevestiging.
- TC-05.1.d: Gegeven profiel Emma, wanneer ik Mijn klusplan open, dan wijst de QR naar de winkelpagina voor de gsm met haar profiel, en is er ook een knop "Toon in de winkel".
- TC-05.1.e: Gegeven een gsm zonder bewaard plan, wanneer ik de link met `?profiel=karim` open, dan zie ik het voorbeeldplan van Karim.

### US-05.2: Looproute door de winkel
**Als** klant **wil ik** de producten in logische volgorde met gang en rek, **zodat ik** niets mis.
**PRD:** §3 (looproute) · **Status:** Klaar · **Ronde:** 5 (T4)

Acceptatiecriteria:
- [x] De lijst is gesorteerd op looproute (gang, dan rek).
- [x] Het volgende product toont gang, rek en voorraad.
- [x] "Niet gevonden? Vraag hulp" is zichtbaar.

Test cases:
- TC-05.2.a: Gegeven een plan met 3 producten in gangen 5, 2 en 9, wanneer ik de route open, dan staan ze in volgorde 2, 5, 9.
- TC-05.2.b: Gegeven het volgende product, wanneer ik het lees, dan staan gang, rek en voorraad erbij.
- TC-05.2.c: Gegeven gangen 10 en 9, wanneer ik de route open, dan komt gang 9 eerst.
- TC-05.2.d: Gegeven een product met voorraad 0, wanneer het aan de beurt is, dan lees ik "Niet op voorraad" en "Vraag hulp".

### US-05.3: Proef: barcode lezen met de camera
**Als** ontwikkelaar **wil ik** snel weten of barcodescan in de browser werkt, **zodat het** risico klein blijft.
**PRD:** §5 (risico's), open vraag 4 · **Status:** In review · **Ronde:** T3 (ronde 4)

Acceptatiecriteria:
- [x] Een kleine testpagina vraagt cameratoestemming en leest een EAN-barcode.
- [ ] Het resultaat (werkt of niet, op welk toestel) staat in `docs/NOTES.md`.
- [x] Is er geen camera of geen toestemming, dan komt er een duidelijke melding en een alternatief (foto of voorbeeldscan).

Test cases:
- TC-05.3.a: Gegeven een barcode-tekst "5400900000110", wanneer de scanlogica hem verwerkt, dan wordt het bijhorende mockproduct gevonden.
- TC-05.3.b: Gegeven geen camera, wanneer ik de scan start, dan zie ik een melding met een alternatief.
- TC-05.3.c: Gegeven een onbekende barcode, wanneer de scanlogica hem verwerkt, dan zie ik "Product niet gevonden".

### US-05.4: Controleer mijn keuze met de scanner
**Als** klant **wil ik** een barcode scannen, **zodat ik** zeker het juiste item heb.
**PRD:** §3 (barcodescan) · **Status:** In review · **Ronde:** 6 (T5)

Acceptatiecriteria:
- [x] De scan vergelijkt de barcode met de materiaallijst van het plan.
- [x] Het resultaat is "Klopt met je plan" of "Klopt niet", met uitleg en het juiste product.
- [x] Gewijzigd 25 dec (Ilian): een juiste scan gaat meteen in de kar, met "Haal er weer uit" als weg terug.
- [x] "Twijfel? Vraag de expert" is zichtbaar.

Test cases:
- TC-05.4.a: Gegeven een plan met product P, wanneer ik de barcode van P scan, dan ligt P in mijn kar en zie ik "Klopt!" met naam en foto.
- TC-05.4.b: Gegeven een plan met P, wanneer ik de barcode van product Q scan, dan zie ik "Klopt niet" met het juiste product P.
- TC-05.4.c: Gegeven een goede scan, wanneer ik op "Haal er weer uit" klik, dan is het product niet meer afgevinkt en zoek ik het opnieuw.

### US-05.5: Bevestiging en verder
**Als** klant **wil ik** zien hoever ik ben, **zodat ik** vlot naar het volgende product ga.
**PRD:** §3 (bevestiging) · **Status:** In review · **Ronde:** 6

Acceptatiecriteria:
- [x] Voortgang toont "4 van 12 in je kar".
- [x] "Naar volgend product" gaat naar het volgende op de route.
- [x] "Reken mijn lijst af" toont een conceptmelding, geen betaling.

Opmerking: TC-05.5.a is getest met 4 van 5 in plaats van 12, omdat het mockplan maximaal 5 producten heeft.

Test cases:
- TC-05.5.a: Gegeven 4 bevestigde producten van 12, wanneer ik de voortgang lees, dan staat er "4 van 12".
- TC-05.5.b: Gegeven het laatste product bevestigd, wanneer ik "Naar volgend product" klik, dan zie ik dat de lijst klaar is.
- TC-05.5.c: Gegeven "Reken mijn lijst af", wanneer ik klik, dan zie ik een conceptmelding en geen betaalformulier.

## Nieuwe stories uit de goedgekeurde wireframes (ronde 3, 2026-12-15)
Bron: `docs/project/wireframes/`, `docs/project/visueel-plan.html` en `docs/project/rondes/ronde-03.md`. Alle stories hieronder: **Status:** Klaar om te bouwen.

### US-01.6: Huisstijl uitbreiden: blauwtinten en echt logo
**Als** bezoeker **wil ik** het echte HUBO-logo zien in menu en footer, **zodat ik** de huisstijl direct herken. **Ronde:** T2 (18 dec)
**Status:** In review

Acceptatiecriteria:
- [x] `styles.css` heeft de tokens `--color-blue-10` (#E9EBF3) en `--color-blue-20` (#D3D7E7), alleen voor achtergronden en randen.
- [x] Menu en footer tonen het logo uit `src/assets/images/` (geen getypte letters).
- [x] Geen rode tekst op blauw; wit op rood alleen groot en vet.

Test cases:
- TC-01.6.a: Gegeven `styles.css`, wanneer ik de tokens lees, dan bestaan beide blauwtinten met de juiste waarde.
- TC-01.6.b: Gegeven elke pagina, wanneer ik het logo zoek, dan is het een afbeelding met alt-tekst "HUBO".
- TC-01.6.c: Gegeven de CSS, wanneer ik hexcodes zoek buiten `:root`, dan vind ik er geen.

### US-01.7: Animatie van de vallende U
**Als** bezoeker **wil ik** de rode U in het logo zien vallen, **zodat de** site levendig begint. **Ronde:** T4 (24 dec)

Acceptatiecriteria:
- [ ] Bij laden valt de U één keer (1,8 s), stuitert twee keer en rust op zijn plek; H en B zijn heel tot de inslag, daarna opent de uitsnijding.
- [ ] Bij "verminderde beweging" staat het logo meteen stil.

Test cases:
- TC-01.7.a: Gegeven verminderde beweging, wanneer de pagina laadt, dan heeft de U geen animatie.
- TC-01.7.b: Gegeven het logo, wanneer ik de SVG lees, dan heeft het een toegankelijke naam en is de animatie alleen decoratie.

### US-01.8: Menu klapt op tijd naar het hamburgermenu
**Als** bezoeker **wil ik** dat het menu naar het hamburgermenu klapt voordat het over twee rijen kan splitsen, **zodat de** header nooit half kapot oogt. **Status:** In review

Acceptatiecriteria:
- [x] Het hamburgermenu geldt tot 64em (1024px); het volledige menu staat vanaf 64em op één rij.
- [x] Tussen 59em en 64em blijft geen menuregel voor het volledige menu over.
- [x] De scantegel in de winkel verdwijnt vanaf hetzelfde breekpunt.

Test cases:
- TC-01.8.a: Gegeven de stylesheet, dan collapst het menu onder 63.99em en verdwijnt de hamburgerknop vanaf 64em.
- TC-01.8.b: Gegeven de stylesheet, dan heeft geen menu- of headerregel een min-width tussen 59em en 64em.

### US-02.4: Herkenning met trefwoorden
**Als** bezoeker **wil ik** dat de site uit mijn tekst herkent welke klus ik bedoel, **zodat ik** meteen passende opties zie. **Ronde:** T2 (18 dec)
**Status:** Klaar (logica gereviewd en goedgekeurd; weergave in stap 1 volgt in US-03.9)

Acceptatiecriteria:
- [x] Elk project in de mockdata heeft `keywords` en een ruimte-lijst (slaapkamer, living, badkamer).
- [x] Een pure functie `matchProjects(tekst)` geeft de projecten gesorteerd op treffers en de herkende ruimte terug.
- [ ] Stap 1 toont de beste match voorgeselecteerd, de rest als alternatief en de uitweg naar een adviseur; zonder treffers staan alle klussen neutraal.

Test cases:
- TC-02.4.a: Gegeven "ik wil mijn slaapkamer een nieuwe kleur geven", dan staat muur schilderen bovenaan (ruimte wordt herkend maar niet apart getoond).
- TC-02.4.b: Gegeven "nieuw laminaat in mijn living", dan staat laminaat leggen bovenaan (ruimte wordt herkend maar niet apart getoond).
- TC-02.4.c: Gegeven tekst zonder treffers, dan zijn alle klussen neutraal en staat de uitweg naar een adviseur erbij.

### US-03.7: Voorbeeldklussen en profielen
**Als** bezoeker **wil ik** een profiel kiezen (Emma, Jeroen, Karim), **zodat ik** de site met eigen projecten zie. **Ronde:** T2 (18 dec)
**Status:** In review

Acceptatiecriteria:
- [x] De mockdata bevat 3 profielen met eigen lopende en afgeronde projecten (nagebootst, geen echt account).
- [x] Het profielmenu rechtsboven toont de naam, "Mijn projecten", "Wissel profiel (demo)"; de keuze blijft in de browser bewaard.
- [x] Elke persona heeft een adviseur (Sofie, Joren, Amina) die past bij de klus.

Test cases:
- TC-03.7.a: Gegeven profiel Emma, wanneer ik de projecten lees, dan staat er 1 lopend project.
- TC-03.7.b: Gegeven "Wissel profiel", wanneer ik Jeroen kies, dan zie ik 2 lopende projecten en blijft de keuze na verversen.
- TC-03.7.c: Gegeven een project, wanneer ik de adviseur lees, dan hoort die bij de klus.

### US-03.8: Mijn projecten
**Als** bezoeker **wil ik** al mijn klussen zien, **zodat ik** kan verdergaan of een afgerond plan bekijken. **Ronde:** T3 (21 dec)
**Status:** In review

Acceptatiecriteria:
- [x] Het menu heet "Mijn projecten" en opent een overzicht met lopende en afgeronde klussen, elk met status.
- [x] "Hervat" opent de planner op de juiste stap; "+ Nieuw project" leidt naar de planner.

Test cases:
- TC-03.8.a: Gegeven profiel Karim, wanneer ik de pagina lees, dan staan er 1 lopend en 1 afgerond project.
- TC-03.8.b: Gegeven een planner bezig, wanneer ik "Hervat" klik, dan kom ik op de stap waar ik stopte.

### US-03.9: Planner in de hero met voortgangsbalk en "Jouw stappen"
**Als** bezoeker **wil ik** mijn plan maken in de hero van de home, **zodat ik** niet van pagina wissel. **Ronde:** T2 (18 dec)
**Status:** Klaar (gereviewd; Sofie rechts in de home-hero en kleine reviewpunten staan Open in feedback.md)

Acceptatiecriteria:
- [x] Na "Maak mijn plan" blijft de bezoeker op de home; de hero verandert per stap, de URL krijgt `#stap-N` en de terugknop werkt.
- [x] Zonder JavaScript is de knop een link naar `klusplanner.html`; die pagina toont dezelfde flow.
- [x] De voortgangsbalk (1 Beschrijf, 2 Plan, 3 Haal op) vult zich; "Jouw stappen" toont gekozen waarden met "wijzig".
- [x] Het laatste scherm leidt naar Mijn klusplan; per stap is er "Een adviseur helpt me".

Test cases:
- TC-03.9.a: Gegeven de hero, wanneer ik "Maak mijn plan" klik, dan blijf ik op de home en staat `#stap-1` in de URL.
- TC-03.9.b: Gegeven stap 3, wanneer ik de terugknop gebruik, dan ga ik naar stap 2.
- TC-03.9.c: Gegeven zonder JavaScript, dan wijst de knop naar `klusplanner.html`.
- TC-03.9.d: Gegeven stap 3, wanneer ik "wijzig" bij Ruimte klik, dan ga ik naar die stap met mijn waarden.

### US-03.10: Animatiepaneel per klus
**Als** bezoeker **wil ik** rechts een animatie zien die past bij mijn klus, **zodat ik** vertrouwen krijg. **Ronde:** T3 (muur), T4 (tegels en laminaat)
**Status:** Klaar

Acceptatiecriteria:
- [x] Muur schilderen: roller in 5 banen van boven naar beneden (6 s, met easing); tegels en laminaat volgen in T4.
- [x] Geen schakelaar: verf is altijd vlak (feedback Ilian, 2026-12-16).
- [x] Laminaat: planken rij per rij op de vloer. Tegels: rij per rij op de achtermuur, met voegen.
- [x] Tekstuitleg voor schermlezers; geen animatie bij verminderde beweging.

Test cases:
- TC-03.10.a: Gegeven een klus, wanneer ik het paneel lees, dan hoort de animatie bij die klus.
- TC-03.10.b: Gegeven verminderde beweging, dan toont het paneel alleen het eindbeeld.
- TC-03.10.c: Gegeven muur schilderen, dan is de verf vlak en is er geen schakelaar.
- TC-03.10.d: Gegeven laminaat leggen, dan komen planken rij per rij op de vloer, zonder roller.
- TC-03.10.e: Gegeven badkamer betegelen, dan komen tegels rij per rij op de achtermuur, zonder roller.
- TC-03.10.f: Gegeven een andere klus na laminaat of tegels, dan blijft er niets van de vorige animatie staan.

### US-03.11: Maten met schuifjes en nagebootste iPhone-scan
**Als** bezoeker **wil ik** mijn ruimte met schuifjes instellen of scannen, **zodat ik** snel maten heb. **Ronde:** T3 (schuifjes), T5 (scan)
**Status:** In review (schuifjes en live ruimte; scan volgt in T5)

Acceptatiecriteria:
- [x] Schuifjes voor breedte en hoogte/lengte, ook typen, met foutmelding buiten het bereik (T2 gebouwd: maten in meters met komma en twee decimalen, typen van 0,5 tot 20 m, schuifje van 0,5 tot 8 m in stappen van 5 cm).
- [x] De virtuele ruimte past live mee met de schuifjes (T3: tekening van muur of vloer met m²; verfroller volgt met US-03.10).
- [ ] "Scan met iPhone" is een nagebootste demo (QR, scanbeeld, gevonden maten met bijstellen); duidelijk als demo.

Test cases:
- TC-03.11.a: Gegeven breedte 4,00 m, wanneer ik het schuifje naar 5,00 m zet, dan staat de maat op 5,00 en verandert de ruimte (maat gebouwd, live ruimte in T3).
- TC-03.11.b: Gegeven een maat buiten 0,5 tot 20 m, dan zie ik een foutmelding.
- TC-03.11.c: Gegeven "Scan met iPhone", dan zie ik de nagebootste scan en kan ik de gevonden maten bijstellen.

## Nieuwe stories en ideeën uit demo T2 (2026-12-15)
- **Niveau gebruiken in Mijn klusplan** (T3): het gekozen niveau (Beginner, Gemiddeld, Gevorderd) uit stap 1 bepaalt hoeveel uitleg je krijgt; nu bepaalt het alleen Sofies ballon en een opmerking bij een lager niveau dan de klus.
- **Live virtuele ruimte bij de schuifjes** (T3, met US-03.10).
- **Oude links met maten in cm** (bv. `breedte=400`): bepalen hoe ze gelezen worden zodra zulke links bestaan.
- Kleine toegankelijkheidspunten uit de reviews staan in `docs/project/feedback.md`.

## Nieuwe story uit de bouw van US-03.10
- **Pauzeknop voor het animatiepaneel:** het visueel plan noemt een pauzeknop in het paneel (ook WCAG 2.2.2, beweging langer dan 5 seconden); ze zat niet in de tests van US-03.10. **In review** (2026-12-16, `tests/planner-pause.test.js`): klein rondje rechtsonder in de tekening.

### US-03.12: Jouw kamer in 3D
**Als** bezoeker **wil ik** in stap 2 een geïllustreerde 3D-kamer zien die ik kan instellen en laten scannen, **zodat ik** het gevoel heb dat het mijn eigen kamer is. **Ronde:** T3 (ronde 4), op vraag van Ilian na de proef (akkoord 2026-12-16)
**Status:** In review

Acceptatiecriteria:
- [x] Stap 2 toont een kamer in 3D (illustratiestijl, naar `docs/project/proeven/kamer-3d.html`) in plaats van de platte tekening; de achtermuur (of de vloer bij laminaat) volgt de ingevulde maten.
- [x] Ik kan de kamer draaien door te slepen en met twee knoppen (toetsenbord).
- [x] "Scan mijn kamer (demo)" speelt een nagebootste scan af en vult daarna voorbeeldmaten in.
- [x] Bij muur schilderen kies ik een kleur; de verfroller schildert de achtermuur in die kleur. Vlak / Met textuur en de pauzeknop blijven. Mijn klusplan toont dezelfde kleur.
- [x] Bij verminderde beweging is er geen scananimatie.
- [x] Uitgebreid 2026-12-18: 'Alle kleuren'-pop-up met 24+ voorbeeldkleuren met naam en code (feedback Ilian)

Test cases:
- TC-03.12.a: Gegeven stap 2, wanneer ik de breedte verander, dan verandert de achtermuur mee.
- TC-03.12.b: Gegeven de kamer, wanneer ik op "Draai naar links" klik, dan verandert de kijkhoek.
- TC-03.12.c: Gegeven "Scan mijn kamer (demo)", wanneer de scan klaar is, dan staan de voorbeeldmaten in de velden.
- TC-03.12.d: Gegeven kleur Salie, wanneer ik mijn klusplan open, dan is de muur in het eindbeeld Salie.
- TC-03.12.e: Gegeven verminderde beweging, wanneer ik scan, dan staan de maten er meteen.

## Ideeën voor later
- Foto-upload en LiDAR-scan als invoer van de klusplanner (besloten: later, 2026-12-13)
- Zoekresultaten en echte AI-zoekbalk
- Productpagina en winkelmandje
- Pagina "Inspiratie en uitleg" (voorbeeldprojecten, stappenplannen, video's)
- Account, plan bewaren, prijs vastleggen, herinneringen
- Engelse versie van de site
- Medewerkersscherm en kluspunt
