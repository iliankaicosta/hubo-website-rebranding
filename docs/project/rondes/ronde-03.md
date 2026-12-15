# Ronde 03: Bouw om naar de wireframes en maak de Basis af

**Periode:** 2026-12-16 tot 2026-12-27 (vier tussenstops: T2 op 18 dec, T3 op 21 dec, T4 op 24 dec, T5 op 27 dec). Daarna Cool op 30 december.
**Doel in één zin:** De bestaande bouw (klusplanner, hero met adviseur, visualisatie) wordt omgebouwd naar de goedgekeurde wireframes en het visuele plan, en de rest van de Basis wordt gebouwd: Mijn klusplan, Mijn projecten, Winkel en advies en de mobiele winkelflow.
**Status:** Goedgekeurd door Ilian op 2026-12-15

Dit is een grote ronde: ze loopt over vier tussenstops. Elke tussenstop is een stand die je kunt tonen en krijgt zijn eigen demo-notitie in `docs/project/demos/`. Daarom staat het plan per tussenstop opgedeeld. Valt er iets uit, dan zie je meteen wat (zie "Wat vervalt eerst").

## Werkwijze in deze ronde
- We werken rechtstreeks op `main`. Geen branches en geen pull requests.
- Test eerst, één gedrag per commit. De falende (rode) test krijgt een eigen commit. Daarna volgt een aparte commit met de minimale code (groen). Tests zijn groen vóór elke push (nu 155 groen).
- Vóór de push controleert de agent `reviewer`. Ilian doet alleen functionele review in de demo.
- Geen build-stap, mobile-first, toegankelijk. Merkkleuren staan alleen als token in `:root` van `styles.css`.
- Huisstijlregels uit het visuele plan gelden overal: rode tekst op blauw nooit, wit op rood alleen groot en vet.
- Een "token" is een benoemde waarde in `:root`, zoals `--color-red`. Een "pure functie" is een stukje rekenwerk zonder scherm, dat je los kunt testen. Zie ook `docs/wow/woordenlijst.md`.

## Demo-doel
Na de eerste tussenstop (T2, 18 december) ziet Ilian een home waarin de klusplanner IN de hero zit. Daarna groeit de demo per tussenstop.

### Wat Ilian bij T2 (18 december) ziet
Klikroute, op desktop (1280 px) en gsm (390 px):
1. Open de site (`python3 -m http.server -d src` en http://localhost:8000, of de online link). Je ziet het echte HUBO-logo in menu en footer. De rode U valt in het logo en rust (1,8 s). Staat "verminderde beweging" aan, dan staat het logo meteen stil.
2. Kies in het profielmenu rechtsboven het profiel **Emma**. Het menu toont nu "Mijn projecten" (de pagina zelf komt in T3; tot dan een nette "komt eraan"-pagina) en de hero begroet Emma.
3. Typ in het tekstvak in de hero: "Ik wil mijn slaapkamermuur schilderen" en kies "Maak mijn plan". Stap 1 herkent de klus: **Muur schilderen** staat voorgeselecteerd, met de alternatieven eronder en de uitweg "Een adviseur helpt me" (Sofie, verfafdeling).
4. Loop de stappen door IN de hero: de hero verandert per stap, de URL krijgt `#stap-2`, `#stap-3` enzovoort, en de terugknop van de browser gaat een stap terug. De voortgangsbalk "1 Beschrijf, 2 Plan, 3 Haal op" is blauw gevuld tot de huidige stap, en het overzicht "Jouw stappen" toont wat je al koos, met "wijzig".
5. Vul bij de ruimtestap 300 bij 400 in, wijzig naar 500 bij 400 en zie het rechterpaneel meeveranderen. Typ een foute maat (leeg, letters, 0 of 5000) en lees de uitleg.
6. Probeer Jeroen (laminaat) en Karim (badkamermuur betegelen): andere klus, andere adviseur (Joren, Amina), andere vragen en eenheden. Typ onzin: je krijgt de projectkeuze en een algemene adviseur, zonder foutmelding.
7. Open `klusplanner.html`: dezelfde flow als volledige pagina. Zet JavaScript uit: de hero toont een gewone link naar `klusplanner.html`.
8. Tests: `npm test`, alles groen.

Wat bij T2 nog **niet** te zien is: de animaties in het rechterpaneel (daar staat tot T3 de bestaande tekening van de ruimte), de schuifjes, Mijn klusplan, de pagina Mijn projecten, Winkel en advies en de mobiele winkelflow.

### Wat er later bijkomt
| Tussenstop | Wat Ilian dan extra ziet |
| --- | --- |
| T3 (21 dec) | Rechterpaneel met verfanimatie (roller in 5 banen, 6 s) en schakelaar Vlak / Met textuur; maten met schuifjes; het laatste scherm leidt naar **Mijn klusplan** (materiaallijst eerst, stappen ingeklapt, "Doe het niet alleen" met gele plaatshouder voor HUBO Vision); pagina **Mijn projecten** met het profiel dat je koos; de camerascan-proef op je gsm |
| T4 (24 dec) | Animaties voor tegels en laminaat (met houtnerf); pagina **Winkel en advies** (winkel, adviseurs aanbevolen per klus, 3 vakmensen, HUBO Vision-blok, afspraak in 3 stappen); op gsm: QR-plan met toestemmingsschakelaar en looproute; de vallende U staat ook in de footer |
| T5 (27 dec, Basis klaar) | Op gsm: scanner (klopt / klopt niet, klant bevestigt) en voortgang "2 van 5 in je kar" (afrekenen is concept); nagebootste iPhone-scan; toegankelijkheidscontrole van de hele site; het volledige verhaal van de home tot de kar |
| Cool (30 dec) | Zie "Wat naar Cool schuift" |

## Feedback uit de vorige demo en reviews die hier is verwerkt
De zes open reviewpunten van 2026-12-15 (stap 7, review van US-03.2, US-03.3 en US-02.3) landen als volgt. Ze zijn geen aparte story, maar taken binnen de story waar de code toch wordt omgebouwd.

| # | Reviewpunt | Waar het landt | Hoe (test eerst) |
| --- | --- | --- | --- |
| 1 | Test in `tests/planner.test.js` (rond regel 278) is afgezwakt: `controls.length > 0` is weggehaald | US-03.9, T2 | Per stap vastleggen welke velden verwacht worden (stap 2: twee maatvelden en straks twee schuifjes; stap 3 en 4: keuzerondjes met aantal). Rode test eerst, dan de labeltest die daar echt op slaagt of faalt |
| 2 | Keuzerondjes hebben overal het opschrift "Kies wat past" | US-03.9, T2 | Elke groep krijgt als opschrift (`legend`) de echte vraag. Rode test: het opschrift van elke groep is gelijk aan de vraag van de stap |
| 3 | De grenzen "tussen 200 en 800 cm" staan vast in de tekst | US-03.9, T2 | De foutmelding en de hulptekst lezen `MIN_CM` en `MAX_CM` uit `planner-logic.js`. Rode test: verander de constanten en de tekst volgt. Dezelfde waarden sturen straks de schuifjes (200 tot 800) |
| 4 | Alt-teksten in de mockdata beschrijven echte foto's, maar alle projecten tonen `hero-placeholder.svg` | US-03.7, T2 | Alt-teksten beschrijven wat er echt staat (illustratie van adviseur, animatie, plaatshouder). Rode test: geen alt-tekst belooft een foto zolang het beeld een plaatshouder is. Echte foto's blijven wachten op Ilians goedkeuring |
| 5 | Tekstpunten: introzin "hoe groot is je ruimte?" bij stap 1; "3 liter verf (liter)"; "lengte" bij een muur | US-03.9, T2 | Introzin volgt de stap; de eenheid staat één keer; bij muur schilderen en badkamermuur heten de maten "breedte" en "hoogte", bij laminaat "breedte" en "lengte". Ilian beslist in de T2-demo of de woorden kloppen |
| 6 | CSS voor twee kolommen staat al klaar en laat de rechterhelft leeg | US-03.9, T2 | De tweede kolom is nu het rechterpaneel van de hero. Rode test: de planner heeft altijd een paneel naast de vraag op desktop (onder elkaar op gsm). Daarna is dit punt gesloten |

Ook meegenomen uit de feedback van de wireframes en het visuele plan: alle "Besloten"-rijen van 2026-12-15 (planner in de hero, trefwoorden, nagebootste scan en profielen, blauwtinten, illustraties voor adviseurs, voortgangsbalk, vallende U). Twee oudere open punten uit ronde 1 vallen ook in deze ronde: de logo-SVG's zonder metadata (US-01.6), de EAN-controlecijfertest (US-05.3) en de headercontrole op 390 px (US-01.5). De consultfeedback "steriel en zonder mensen" en "persoonlijk" wordt gedekt door de adviseur-illustraties, de persona's en de uitweg naar een mens op elk scherm.

## Wat we hergebruiken van de bestaande bouw
| Onderdeel | Hergebruiken | Ombouwen |
| --- | --- | --- |
| `src/js/planner-logic.js` (`validateDimensions`, `buildPlan`, `getStepQuestions`, `MIN_CM`, `MAX_CM`) | De rekenregels per klus en de validatie met hun eenheidstests; blijft de enige plek waar gerekend wordt | Laminaat telt ook ondervloer en plinten; wandrek valt af; maten krijgen per klus de juiste naam (breedte en hoogte of lengte); `getStepQuestions` volgt de nieuwe stappen. Nieuw bestand `src/js/match-projects.js` voor `matchProjects` (pure functie) |
| `src/js/planner.js` (`initPlanner`, state, focus naar de staptitel, sessionStorage) | Opzet met state, focusregel, bewaren van antwoorden en project uit de URL | Planner wordt een module die in de hero van de home draait (toestanden per stap, `#stap-N`, terugknop via `hashchange`) én in `klusplanner.html`. Eén code, twee plekken. Zonder JavaScript: gewone link naar `klusplanner.html`. Eerst de bestaande planner-tests groen houden, dan pas verplaatsen |
| Room-visualisatie (de SVG van de ruimte in `planner.js`/`styles.css` uit US-03.3) | Rekenfunctie voor maten en de tekstuitleg voor schermlezers; de regel bij verminderde beweging | Wordt het basis-onderdeel van het rechterpaneel. In T2 blijft de ruimtetekening staan; vanaf T3 komt per klus een animatie bij (verf, tegels, laminaat) met schakelaar Vlak / Met textuur. De ruimtetekening blijft als terugval en voor de maatweergave |
| `src/data/mockdata.json` | Projecten, producten, winkels en adviseurs met hun dataset-tests (TC-03.1.a tot d blijven groen) | Nieuwe velden: `keywords` en ruimtes per project; 3 voorbeeldklussen (wandrek valt af); persona's Emma, Jeroen en Karim met lopende en afgeronde klussen; adviseur per klus (Sofie, Joren, Amina); 3 vakmensen; alt-teksten die kloppen met het echte beeld |
| Hero van de home (US-02.3, `index.html`, `tests/home-hero.test.js`) | Tekstvak met label, adviseur met naam en afdeling, link zonder JavaScript | Tekst volgt de wireframe: baseline vet, korte titel "Beschrijf je klus. Wij maken je plan.", één regel "Met de HUBO-projectplanner", drie stappen in de hero. Adviseur wordt een vlakke illustratie met ballon. Oude trefwoordenlogica gaat naar `matchProjects` |
| Menu en footer (US-01.2, US-01.4) | Structuur, sticky knop, `aria-current`, "Naar de inhoud" | Item "Mijn project" wordt "Mijn projecten" (testen TC-01.4.b en TC-01.2.a aanpassen, rood eerst); profielmenu erbij; echt logo (SVG) |
| `src/css/styles.css` | Tokens en knopstijlen | Twee nieuwe tokens `--color-blue-10` (#E9EBF3) en `--color-blue-20` (#D3D7E7), alleen voor achtergronden en randen; test dat rode tekst op blauw en wit op rood klein nergens voorkomt; het brandbook (`brand/brandbook.md`) krijgt de twee tinten erbij |

## Gekozen stories
Nieuwe stories krijgen een nummer in de bestaande use cases. De backlog (`docs/project/backlog.md`) en de storymap worden bij akkoord bijgewerkt met deze nummers en hun test cases. Dat bestand valt buiten dit plan.

Omvang: klein (minder dan een halve dag), middel (ongeveer een halve tot een hele dag), groot (meer dan een dag).

| Story | Titel | Omvang | Tussenstop | Afhankelijk van | Model en effort |
| --- | --- | --- | --- | --- | --- |
| US-01.6 (nieuw) | Huisstijl uitbreiden: blauwtinten en echt logo | klein | T2 | US-01.1 | Sonnet, laag |
| US-02.4 (nieuw) | Herkenning met trefwoorden (`matchProjects`) | middel | T2 | US-03.1 | Sonnet, midden |
| US-03.7 (nieuw) | Voorbeeldklussen en profielen (Emma, Jeroen, Karim) | middel | T2 | US-02.4, US-03.1 | Sonnet, midden |
| US-03.9 (nieuw) | Planner in de hero met voortgangsbalk en "Jouw stappen" | groot | T2 | US-03.2, US-02.3, US-02.4, US-03.7, US-01.6 | Sonnet, hoog |
| US-03.10 (nieuw) | Animatiepaneel per klus met Vlak / Met textuur | groot, in twee delen | T3 (muur), T4 (tegels en laminaat) | US-03.9, US-03.3 | Sonnet, hoog |
| US-03.11 (nieuw) | Maten met schuifjes (T3) en nagebootste iPhone-scan (T5) | middel | T3 en T5 | US-03.9 | Sonnet, midden |
| US-03.5 | Mijn klusplan | groot | T3 | US-03.9, US-03.1 | Sonnet, hoog |
| US-03.8 (nieuw) | Mijn projecten (overzicht lopend en afgerond) | middel | T3 | US-03.7 | Sonnet, midden |
| US-05.3 | Camerascan-proef | klein | T3 | US-03.1 | Sonnet, midden |
| US-04.1 | Winkel en advies | groot | T4 | US-03.7, US-03.5 | Sonnet, midden |
| US-01.7 (nieuw) | Animatie van de vallende U | klein | T4 | US-01.6 | Sonnet, laag |
| US-05.1 | QR-plan met toestemming | middel | T4 | US-03.5 | Sonnet, midden |
| US-05.2 | Looproute | middel | T4 | US-05.1, US-03.1 | Sonnet, midden |
| US-05.4 | Scanner: klopt / klopt niet | middel | T5 | US-05.3, US-05.2 | Sonnet, midden |
| US-05.5 | Bevestiging en voortgang | klein | T5 | US-05.4 | Sonnet, laag |
| US-01.5 | Toegankelijkheid en bijschaven | middel | T5 | alle pagina's | Sonnet, midden |

Controle van de afhankelijkheden: tokens en logo (US-01.6) en `matchProjects` (US-02.4) komen eerst, de profielen (US-03.7) hangen daaraan, de planner in de hero (US-03.9) hangt aan alle vier. Mijn klusplan (US-03.5) heeft de planner nodig. De winkelpagina en de mobiele flow hebben het plan nodig. Daarom is de volgorde hieronder ook de bouwvolgorde.

### T2 (18 december): planner in de hero
Totaal 4 stories plus de zes reviewpunten. Dit is bewust de zwaarste tussenstop, want alles daarna bouwt erop.

#### US-01.6: Huisstijl uitbreiden (klein)
- Aanpak: voeg `--color-blue-10` en `--color-blue-20` toe aan `:root`. Vervang het logo door het echte SVG-logo uit het brandbook, zonder onnodige metadata (sluit het oude reviewpunt over de logo-SVG's af). Alt-tekst "HUBO". Voeg de tinten toe aan `brand/brandbook.md` (beslissing van Ilian, 2026-12-15).
- Tests (rood eerst): `--color-blue-10` en `--color-blue-20` staan in `:root` met de juiste waarden en worden alleen voor `background` en `border` gebruikt; geen hexcodes buiten `:root` (TC-01.1.b blijft groen); het logo-bestand bevat geen editor-metadata; menu en footer tonen het echte logo met alt "HUBO".

#### US-02.4: Herkenning met trefwoorden (middel)
- Aanpak: pure functie `matchProjects(text, projects)` in `src/js/match-projects.js`. Ze geeft een lijst projecten terug, de beste eerst, op basis van `keywords` en ruimtes in de mockdata (bijvoorbeeld "verven", "muur", "slaapkamer"). Geen echte AI. Hoofdletters, accenten en meervouden tellen niet mee. Bij geen enkele match geeft ze alle projecten terug zonder "beste" en de planner toont de projectkeuze met een algemene adviseur.
- Tests (rood eerst, TC-02.4.a tot e): "ik wil mijn muur verven" geeft Muur schilderen bovenaan; "laminaat in de woonkamer" geeft Laminaat bovenaan; "badkamer betegelen" geeft Badkamermuur betegelen bovenaan; onzin geeft geen beste match en geen fout; een lege tekst geeft geen fout; elk project in de mockdata heeft minstens twee trefwoorden (datasettest).

#### US-03.7: Voorbeeldklussen en profielen (middel)
- Aanpak: de mockdata krijgt de drie voorbeeldklussen met persona's: **Emma** (muur schilderen, adviseur Sofie), **Jeroen** (laminaat leggen, adviseur Joren), **Karim** (badkamermuur betegelen, adviseur Amina). Het wandrek valt af in de showcase. Elk profiel heeft lopende en afgeronde klussen (voor T3). Een klein bestand `src/js/profile.js` bewaart het gekozen profiel in de browser (localStorage) en kent een wisselaar in het profielmenu van de header. Geen echt account; de tekst zegt dat het nagebootst is. Adviseur-illustraties: vlakke SVG's in merkkleuren met naam en rol (Sofie, Joren, Amina). Alt-teksten kloppen met het echte beeld (reviewpunt 4).
- Tests (rood eerst): de mockdata heeft precies 3 voorbeeldklussen en 3 persona's met een bestaande klus en adviseur; het gekozen profiel blijft bewaard na herladen (jsdom); een onbekend bewaard profiel valt terug op "niemand ingelogd" zonder fout; de wisselaar is met toetsenbord bereikbaar en heeft een label; elke adviseur-illustratie heeft een alt-tekst die zegt wat er staat.

#### US-03.9: Planner in de hero met voortgangsbalk en "Jouw stappen" (groot)
- Aanpak: de planner draait in de hero van de home (en dezelfde code in `klusplanner.html`). De hero verandert per stap (toestanden uit `wireframes/home.html` en `home-3-klussen.html`). Elke stap zet `#stap-N` in de URL; de terugknop van de browser gaat een stap terug (`hashchange`). Het laatste scherm leidt naar Mijn klusplan (tot T3: de plaatshouder `klusplan.html`). Stap 1 gebruikt `matchProjects`: beste match voorgeselecteerd, alternatieven en de uitweg "Een adviseur helpt me". De voortgangsbalk "1 Beschrijf, 2 Plan, 3 Haal op" is blauw gevuld met een half gevuld balkje voor de huidige stap, en het overzicht "Jouw stappen" toont de antwoorden met een "wijzig"-knop die naar die stap terugspringt. De adviseur staat als illustratie met een ballon naast de vraag. Maten blijven in T2 typvelden (cm) met de bestaande foutmeldingen; het rechterpaneel toont de bestaande ruimtetekening. De zes reviewpunten (zie boven) worden hier opgelost.
- Volgorde van bouwen: eerst de bestaande planner-tests groen houden, dan de logica van de stappen losmaken van het scherm (`initPlanner` krijgt een container en leest de stap uit de URL), dan de hero-toestanden, dan balk en overzicht.
- Tests (rood eerst, TC-03.9.a tot h): zonder `#stap-N` start de hero in stap 1; `#stap-3` opent stap 3 als stap 2 geldig is, anders stap 2; "Volgende" zet de URL op de volgende stap; de terugknop (`hashchange`) gaat een stap terug en bewaart de antwoorden; "wijzig" in "Jouw stappen" springt naar die stap; de voortgangsbalk heeft drie delen en markeert de huidige stap met `aria-current="step"`; zonder JavaScript staat er een werkende link naar `klusplanner.html`; focus gaat bij elke stap naar de titel; de adviseur in de planner is dezelfde als in de hero (Sofie bij muur, Amina bij tegels). Plus reviewpunten 1, 2, 3, 5 en 6 (zie tabel).

### T3 (21 december): animatie, Mijn klusplan en Mijn projecten
Totaal 4 stories en een kleine proef. Dit is de tussenstop waar de showcase zijn wauw krijgt.

#### US-03.10 deel 1: Animatiepaneel Muur schilderen met Vlak / Met textuur (groot, eerste deel)
- Aanpak: het rechterpaneel toont voor muur schilderen de verfanimatie uit het visuele plan: een roller met steel en zwart handvat die in 5 banen van boven naar beneden rolt en telkens een baan naar rechts schuift. 6 seconden per lus, met zachte versnelling en vertraging (easing). Een schakelaar Vlak / Met textuur (standaard met textuur; textuur is zachte brede verfvegen met onregelmatige randen). De muur vult het hele paneel (geen lege ruimte). Het paneel krijgt een tekstuitleg voor schermlezers en staat stil bij "verminderde beweging". De animatie is CSS of SVG, zonder bibliotheek. De verfkleur is een productkleur uit de mockdata, geen merkkleur. Het paneel is een apart onderdeel (`src/js/panel.js`) dat een klus-id krijgt, zodat tegels en laminaat in T4 alleen een nieuwe weergave toevoegen.
- Tests (rood eerst): het paneel voor muur schilderen bevat 5 banen en een tekstuitleg met de gekozen maten; de schakelaar zet `data-style` van "textuur" naar "vlak" en terug, en is een echte knop met `aria-pressed`; standaard staat hij op textuur; bij `prefers-reduced-motion` is er geen lopende animatie (CSS-test en een test op een klasse); een onbekende klus geeft de ruimtetekening als terugval, geen fout; het paneel verandert niet van afmeting bij het wisselen van maten (geen verspringende lay-out).

#### US-03.11 deel 1: Maten met schuifjes (middel, eerste deel)
- Aanpak: bij de ruimtestap komen naast de typvelden twee schuifjes van 200 tot 800 cm, gekoppeld aan dezelfde waarde (typen en schuiven doen hetzelfde). De grenzen komen uit `MIN_CM` en `MAX_CM`. Het paneel past live aan. Het schuifje heeft een label en pijltjestoetsen werken.
- Tests (rood eerst): schuifje en tekstveld houden dezelfde waarde; een waarde buiten 200 tot 800 geeft de bestaande foutmelding; het schuifje heeft `min` en `max` uit de constanten; het schuifje is met toetsenbord bedienbaar en heeft een label.

#### US-03.5: Mijn klusplan (groot)
- Aanpak: de pagina `klusplan.html` volgt `wireframes/mijn-klusplan.html`. **Materiaallijst eerst**, met prijs en vindplek (gang en rek) uit de mockdata, daarna de richtprijs. De stappen staan ingeklapt (`details`). Het blok "Doe het niet alleen" toont de adviseur van de klus en het blok **HUBO Vision** (AR-bril uit Horizon 3, huren per dag, week of maand). De inhoud van HUBO Vision ontbreekt nog: wat de bril doet, de prijzen en de naam van de expert. Tot Ilian dat levert, staat daar de gele plaatshouder uit het wireframe (zie "Risico's"). Knoppen "Reserveer mijn klusbox" en "Bewaar mijn plan" tonen een conceptmelding (geen betaling, geen account). Laminaat telt ondervloer en plinten mee. De rekenregels komen uit `planner-logic.js`, niet uit een tweede berekening. Een QR-code van het plan staat bovenaan (voor US-05.1).
- Tests (rood eerst, TC-03.5.a tot d plus extra): elke regel toont naam, prijs en vindplek; het totaal klopt met de som van de regels; laminaat bevat ondervloer en plinten; de stappen zijn een gesloten `details`; de materiaallijst staat vóór de stappen in de pagina; "Reserveer mijn klusbox" toont een conceptmelding en geen formulier; er staat precies één QR met alt-tekst; de HUBO Vision-plaatshouder heeft een zichtbaar label "inhoud volgt" en geen verzonnen prijs.

#### US-03.8: Mijn projecten (middel)
- Aanpak: het menu-item heet nu "Mijn projecten" en leidt naar `mijn-projecten.html` (wireframe `mijn-projecten.html`). De pagina toont voor het gekozen profiel de lopende en afgeronde klussen. Zonder gekozen profiel staat er een vriendelijke uitnodiging om een profiel te kiezen. Een klik op een lopende klus opent Mijn klusplan met die klus. Gebruikt het profiel uit US-03.7. De "komt eraan"-pagina van T2 wordt hier vervangen.
- Tests (rood eerst): met profiel Emma staan haar lopende en afgeronde klussen op de pagina; wisselen naar Jeroen toont andere klussen; zonder profiel staat de uitnodiging er en geen foutmelding; elke klus is een link naar een bestaande pagina; het menu heeft `aria-current="page"` op "Mijn projecten"; menu en footer blijven gelijk aan de rest van de site (TC-01.4.e).

#### US-05.3: Camerascan-proef (klein)
- Aanpak: een kleine testpagina vraagt cameratoestemming en leest een EAN-barcode (zie backlog). Het resultaat per toestel komt in `docs/NOTES.md`. De EAN-controlecijfertest (oud reviewpunt) hoort hier. Bij geen camera: melding en voorbeeldscan als alternatief. Dit staat vroeg om het risico te kennen.
- Tests (rood eerst): TC-05.3.a tot c uit de backlog plus een test op het controlecijfer van de EAN.

### T4 (24 december): Winkel en advies, mobiele flow begint
Kerstvakantie begint: reken met minder tempo. De zwaarste punten staan bewust bovenaan.

#### US-04.1: Winkel en advies (groot)
- Aanpak: `winkel.html` volgt `wireframes/winkel-advies.html`: winkelkeuze met adres, openingsuren en een kaartvoorstelling (mock); adviseurs met illustratie en expertise, **aanbevolen per klus** (bij Emma staat Sofie bovenaan); **3 vakmensen** met specialisme en afstand; het HUBO Vision-blok (zelfde gele plaatshouder tot Ilian levert); afspraak in 3 stappen (kies adviseur, kies moment, bevestig) met een toestemmingsschakelaar om je plan te delen (standaard uit); de bevestiging is een concept. Omdat de 3 vakmensen hier al staan, wordt US-04.2 in Cool klein (alleen "Vraag een vakman").
- Tests (rood eerst, TC-04.1.a tot c plus extra): adres en uren van de gekozen winkel; adviseurs hebben illustratie met alt-tekst en expertise; de aanbevolen adviseur van de klus staat eerst; er staan minstens 3 vakmensen met specialisme; de afspraak heeft 3 stappen en kan niet doorgaan zonder keuzes; de toestemming staat standaard uit; de bevestiging zegt dat het een concept is.

#### US-03.10 deel 2: Animaties voor tegels en laminaat (groot, tweede deel)
- Aanpak: tegels worden gelegd (glans en voegen) en laminaat met houtnerf, knoesten, kleurverschillen en verspringende naden, beide met de schakelaar Vlak / Met textuur. De houtkleur is een productkleur. Zelfde paneelonderdeel als T3, dus alleen nieuwe weergaven.
- Tests (rood eerst): elk van de drie klussen geeft een eigen weergave (`data-klus`); schakelaar werkt bij alle drie; reduced motion zet alles stil; laminaat toont ook ondervloer en plinten in de tekstuitleg.

#### US-01.7: Animatie van de vallende U (klein)
- Aanpak: de rode U valt in het logo en rust (1,8 s). H en B blijven heel tot de U inslaat; op dat moment springt de uitsnijding open (zo goedgekeurd in sectie 3b van het visuele plan). Speelt bij het laden, niet bij elke paginawissel. Bij verminderde beweging is het logo meteen stil.
- Tests (rood eerst): bij `prefers-reduced-motion` staat er geen animatie op het logo; het logo heeft nog altijd alt-tekst "HUBO" en blijft bruikbaar zonder JavaScript; de animatie duurt 1,8 s (CSS-test).

#### US-05.1: QR-plan met toestemmingsschakelaar (middel)
- Aanpak: gsm-scherm 1 uit `wireframes/mobiel-winkel.html`: QR, samenvatting van het plan, vragen voor de expert en een schakelaar om maten en foto's te delen (standaard uit). "Roep een expert" geeft een conceptbevestiging.
- Tests (rood eerst, TC-05.1.a tot c): QR, samenvatting en vragenveld staan op het scherm; bij toestemming uit worden maten en foto's niet getoond; "Roep een expert" toont een concept.

#### US-05.2: Looproute (middel)
- Aanpak: de lijst staat in volgorde van de winkel (gang, dan rek); het volgende product toont gang, rek en voorraad; "Niet gevonden? Vraag hulp" is altijd zichtbaar.
- Tests (rood eerst, TC-05.2.a en b): producten in gangen 5, 2 en 9 staan in de volgorde 2, 5, 9; gang, rek en voorraad staan bij het volgende product.

### T5 (27 december): Basis klaar
#### US-05.4: Scanner (middel)
- Aanpak: de scan vergelijkt de barcode met de materiaallijst en toont "Klopt met je plan" of "Klopt niet" met het juiste product; de **klant bevestigt**, de scan keurt nooit zelf goed; "Twijfel? Vraag de expert" is zichtbaar. Als de camera niet werkt: voorbeeldscan-knop (terugval uit de storymap).
- Tests (rood eerst, TC-05.4.a tot c): barcode van het juiste product geeft "Klopt"; een ander product geeft "Klopt niet" met het juiste product; zonder bevestiging is het product niet afgevinkt.

#### US-05.5: Bevestiging en voortgang (klein)
- Aanpak: voortgang "2 van 5 in je kar"; "Naar volgend product" gaat naar het volgende op de route; "Reken mijn lijst af" toont een conceptmelding.
- Tests (rood eerst, TC-05.5.a tot c): het aantal bevestigde producten klopt in de tekst; na het laatste product staat er dat de lijst klaar is; afrekenen toont een concept en geen formulier.

#### US-03.11 deel 2: Nagebootste iPhone-scan (middel, tweede deel)
- Aanpak: in de ruimtestap een keuze "Scan met mijn iPhone". Dit is **alleen nagebootst** (een korte animatie die maten invult, met de tekst dat dit een voorbeeld is), omdat LiDAR niet in een gewone website werkt. Het scherm zegt dat eerlijk.
- Tests (rood eerst): de scan vult de maten in het geldig bereik; de tekst zegt dat het een voorbeeld is; de keuze is met toetsenbord bereikbaar; reduced motion toont het resultaat meteen.
- Dit is de eerste die naar Cool schuift als T5 krap wordt.

#### US-01.5: Toegankelijkheid en bijschaven (middel)
- Aanpak: controles uit de backlog (TC-01.5.a tot h) op alle pagina's, inclusief de nieuwe: `lang`, één `h1`, kopniveaus, alt-teksten en labels, contrast van de tokenparen (ook de nieuwe blauwtinten), knoppen van minstens 44 px, animaties uit bij verminderde beweging, geen horizontaal scrollen op 390 px (ook de header). Handmatig toetsenbordtest van de hele flow.

## Wat naar Cool schuift (30 december)
- US-03.4 (plan bouwt zich blok per blok op), US-03.6 (snelle route voor ervaren klussers), US-02.2 (voorbeeldprojecten op de home: de drie voorbeeldklussen uit US-03.7 maken dit klein) en US-04.2 (vakmensen: grotendeels al gebouwd in US-04.1, blijft alleen "Vraag een vakman" met conceptbevestiging).
- Vallen er dingen uit de Basis, dan schuift eerst US-03.11 deel 2 (nagebootste scan) naar Cool, daarna de tegel- en laminaatanimatie (de klus werkt dan met de ruimtetekening). Basis blijft staan.

## Wat vervalt eerst als de tijd krap wordt
Van eerst naar laatst. Dit sluit aan bij de storymap.
1. Alles in Straf en de Cool-stories van achter naar voor (US-04.2, US-03.6, US-02.2, pas als laatste US-03.4).
2. In de Basis, vereenvoudigen in plaats van schrappen: de nagebootste scan; tegel- en laminaatanimatie (terugval op de ruimtetekening); de vallende U (logo staat dan stil); de scanner (terugval op voorbeeldscan); de afspraak in 3 stappen (wordt één stap).
3. Nooit schrappen: planner in de hero, Mijn klusplan, Winkel en advies, QR-plan, looproute, bevestiging en toegankelijkheid. Dat is het minimum voor de Eindjury (4 pagina's op desktop en 4 schermen op gsm).

## Niet in deze ronde
- Echte AI, echte foto- of LiDAR-scan, echt account, echt bewaren, echte betaling of afrekenen, productpagina en winkelmandje, medewerkersscherm en de pagina "Inspiratie en uitleg" (zie "Ideeën voor later" in de backlog).
- De inhoud van HUBO Vision: wat de bril doet, de huurprijzen en de naam van de expert. Dat levert Ilian. Wij bouwen alleen de plek met een gele plaatshouder.
- Echte foto's van adviseurs of hero: de showcase gebruikt vlakke illustraties. Foto's volgen als HUBO ze aanlevert.
- Wandrek als voorbeeldklus (valt af in de showcase; de rekenregel blijft in `planner-logic.js` en blijft getest).
- Projectvoordeel, klusbox die echt reserveert en herinneringen: concepten die niet gecontroleerd zijn.
- Cool en Straf, behalve wat hierboven staat.

## Risico's
- **Tijd rond kerst.** T4 (24 dec) en T5 (27 dec) vallen in de kerstvakantie en Ilian heeft 1 tot 2 uur per dag. Aanpak: één review-moment per tussenstop met maximaal drie vragen; Claude bundelt de vragen en bouwt door; de lijst "Wat vervalt eerst" is vooraf goedgekeurd.
- **Scope is gegroeid.** Er zijn 10 nieuwe stories bijgekomen ten opzichte van de storymap (profielen, Mijn projecten, herkenning, animaties, schuifjes, scan, logo). Aanpak: omvang per story klein houden (één gedrag per commit), animatie in twee delen, en T2 pas afsluiten als de planner in de hero echt werkt, want daarop bouwt alles. Past T2 niet in drie dagen, dan schuift US-01.6 niet maar wel de voortgangsbalk en "Jouw stappen" naar de eerste dag van T3.
- **HUBO Vision-info ontbreekt.** Zonder tekst, prijzen en expertnaam blijven de blokken in Mijn klusplan en Winkel en advies gele plaatshouders. Dat blokkeert niets, maar de jurydemo toont dan een gat. Vraag aan Ilian: lever de info vóór T3 (21 dec).
- **Animaties en prestaties.** Verfvegen, houtnerf en voegen kunnen zwaar zijn op een gsm. Aanpak: SVG of CSS zonder bibliotheek, geen grote afbeeldingen, één animatie tegelijk, stil bij verminderde beweging, en een controle op een echte gsm via de online link. Is een animatie te zwaar, dan valt ze terug op de stilstaande weergave.
- **LiDAR en profielen zijn nagebootst.** Een jurylid kan denken dat het echt werkt. Aanpak: een korte, eerlijke tekst bij elke nagebootste functie ("voorbeeld") en het in de demo ook zo zeggen.
- **Ombouwen kan bestaande tests breken.** De planner verhuist naar de hero en het menu-item verandert van naam. Aanpak: eerst de bestaande tests groen houden bij het verplaatsen, daarna de bewuste wijzigingen (nieuwe menunaam, nieuwe tekst) als aparte rode test per commit.
- **Trefwoorden zijn bescheiden.** `matchProjects` herkent alleen wat in de mockdata staat. Aanpak: duidelijke terugval (projectkeuze en uitweg naar een adviseur) en de showcase toont de drie klussen waarvoor de trefwoorden zijn gemaakt.
- **Beelden.** Illustraties van adviseurs en de animaties moeten door Ilian goedgekeurd worden. Aanpak: eerst een eenvoudige versie in merkkleuren, doorlopend voorleggen in de demo.

## Open vragen aan Ilian
1. Levert Ilian de HUBO Vision-info (wat de bril doet, prijzen, naam expert) vóór 21 december?
2. Mag "Gratis, in 2 minuten" in de hero blijven staan? Die zin is door Claude bedacht (zie `docs/NOTES.md`).
3. Bij een muur heten de maten "breedte" en "hoogte" in plaats van "breedte" en "lengte". Akkoord? (reviewpunt 5; kijk in de T2-demo.)
4. Mogen US-03.11 deel 2 (nagebootste scan) en de tegel- en laminaatanimatie als eerste naar Cool als de kerstvakantie het tempo breekt?

## Resultaat (invullen na afloop)
- Gebouwd:
- Niet gehaald en waarom:
- Teststatus:
- Demo's: `docs/project/demos/ronde-03-t2.md`, `ronde-03-t3.md`, `ronde-03-t4.md`, `ronde-03-t5.md`
