# Ronde 02: Kies je project en zie je ruimte meetekenen

**Periode:** 2026-12-16 tot 2026-12-18 (ongeveer 3 dagen). Dit is tussenstop T2 in `docs/project/storymap.md`.
**Doel in één zin:** Een bezoeker kiest zijn project, vult de maten van zijn ruimte in en ziet de ruimte live meetekenen, met een duidelijke uitweg naar een adviseur.
**Status:** Goedgekeurd door Ilian op 2026-12-15

## Werkwijze in deze ronde
- We werken rechtstreeks op `main`. Geen branches en geen pull requests.
- Test eerst, één gedrag per commit. De falende (rode) test krijgt een eigen commit. Daarna volgt een aparte commit met de minimale code (groen). Tests zijn groen vóór elke push.
- Vóór de push controleert de agent `reviewer`. Ilian doet alleen functionele review in de demo.

## Demo-doel (T2)
Ilian ziet na deze ronde, zonder de voorbeeldprojecten op de home:
- Je opent de klusplanner via het menu of de knop "Start een project" en kiest een project uit een keuzelijst.
- Bij de ruimtestap vul je 300 bij 400 cm in. Je wijzigt dat naar 500 bij 400 en ziet de ruimte rechts veranderen.
- Je typt een foute maat (leeg, letters, 0 of 5000) en leest een duidelijke uitleg in gewone taal. Je blijft op de stap.
- Dit werkt ook op gsm-breedte (390 px). De planner staat dan onder elkaar: eerst de vraag, dan de ruimte.
- Bovenaan staat "stap 2 van 4".
- Bij de ruimtestap staat de uitweg "Een adviseur helpt me". Die leidt naar de winkelpagina. Die pagina is nu nog een "komt eraan"-pagina (zie US-01.4). Dat is goed genoeg: er is geen dode link.
- Er hoort een tekstuitleg bij de tekening voor schermlezers. Bij "verminderde beweging" is er geen animatie.
- Alles in de HUBO-huisstijl (logo met rode U, rood en blauw, Clother Black en Evert PE Variable), niet in de donkere stijl van het prototype.

Hoe bekijk je het:
1. Open een terminal in de projectmap en draai `python3 -m http.server -d src`. Of open de online link (GitHub Pages) op je gsm.
2. Open http://localhost:8000 en klik "Start een project". Kies een project.
3. Doe de planner vier keer, telkens met een ander project, en kijk hoe vragen en materiaal veranderen.
   Probeer dan eerst een lege of ongeldige maat (je ziet een foutmelding), dan 300 en 400, dan 500 en 400. Kijk hoe de ruimte rechts verandert.
4. Klik "Een adviseur helpt me". Je komt op de winkelpagina ("komt eraan").
5. Bekijk alles ook op 390 px (gsm of de gsm-weergave in de ontwikkeltools).
6. Probeer het toetsenbord (Tab, pijltjes, Enter). Zet in je systeem "verminderde beweging" aan en kijk of de animatie verdwijnt.
7. Tests draaien met `npm test` (alles moet groen zijn).

## Gekozen stories
Twee stories, allebei uit de rij Basis, kolom Interact. De bron (PR #7, tag `prototype-eerste-aanzet`) bevat al veel logica, maar die bouwen we test-first opnieuw in de nieuwe huisstijl. De klusplanner zelf is het grootste stuk.

| Story | Titel | Afhankelijk van | Model en effort |
| --- | --- | --- | --- |
| US-03.2 | Klusplanner, stap voor stap | US-03.1 (mockdata, klaar), US-01.1 en US-01.2 (huisstijl, menu), US-01.4 (de winkelpagina als "komt eraan"-pagina) | Sonnet, midden |
| US-03.3 | Live visualisatie van de ruimte | US-03.2 (de maten en keuzes die de visualisatie volgt) | Sonnet, midden |

Volgorde van bouwen: US-03.2, dan US-03.3. Valt er iets uit bij tijdsdruk, dan eerst de extra's van US-03.3 (kleurkeuze live), nooit de basis van de maten.

**Verschoven:** US-02.2 (Voorbeeldprojecten op de home) zat in de eerste versie van deze ronde. In de nieuwe storymap staat die story in de rij Cool en is klaar op 30 december. Zie "Verschoven naar Cool" hieronder.

Een "token" is een benoemde waarde in `:root` van `styles.css`, zoals `--color-red`. Alle nieuwe stijl gebruikt alleen die tokens (geen hexcodes elders).

### US-03.2: Klusplanner, stap voor stap (omvang: groot)
- Aanpak: de planner heeft 4 stappen: 1 Project (gekozen via een keuzelijst), 2 Ruimte, 3 Stijl, 4 Ervaring. Voortgang toont "stap 2 van 4". Stap 2 "Hoe groot is je ruimte?" vraagt breedte en lengte in cm (tekstvelden met label, geen schuifbalk, zodat het echte maten zijn en toetsenbord en schermlezer goed werken). "Volgende" werkt alleen met geldige maten (bijvoorbeeld 200 tot 800 cm). Anders blijft de gebruiker op de stap en legt een foutmelding uit wat mist. Bij het openen van een stap gaat de focus naar de titel. De berekening van oppervlakte, wandoppervlak en hoeveel materiaal nodig is komt in een apart bestand `src/js/planner-logic.js` (zonder scherm), zodat we ze los kunnen testen. Het project komt uit `src/data/mockdata.json`. Antwoorden worden bewaard in de sessie van de browser (sessionStorage), geen account.
- **Vier projecten, elk met eigen aanpak (besluit Ilian 2026-12-15, essentieel):** de planner biedt de 4 voorbeeldprojecten uit de mockdata aan (muur schilderen, laminaat leggen, wandrek ophangen, badkamermuur betegelen). De gekozen klus verandert de tool: de vragen in stap 3 en 4, de eenheden en het materiaal dat berekend wordt (verf in liters, laminaat in pakken, tegels in m², wandrek in bevestigingen) en de uitleg bij de tekening. Elke klus krijgt zijn eigen rekenregel in `planner-logic.js`, met een eenheidstest per project. Zo zie je in de demo dat de tool meebeweegt met de situatie.
- Project uit de URL: de planner kan een project ook lezen uit `klusplanner.html?project=<id>` en controleert dat tegen de mockdata. Is het project onbekend, dan toont hij een vriendelijke melding en de keuzelijst. Dit is een klein stuk dat de voorbeeldprojecten later (Cool) nodig hebben. Zonder de rij op de home is het in T2 alleen een extra, geen demo-onderdeel.
- Menselijke toon (consultfeedback): korte, warme vragen ("Vertel eens, hoe groot is je ruimte?"), geen vakjargon, en overal een zichtbare uitweg naar een mens: "Twijfel je? Een adviseur helpt je". In de ruimtestap heet de keuze "Een adviseur helpt me" en die leidt naar de winkelpagina (nu een "komt eraan"-pagina). Dit is de "druppel wegnemen": AI-tool voor de eerste aanzet, medewerker voor technisch advies. In de planner staat die verdeling ook zo in de copy.
- Foto-upload en LiDAR: zie "Open vraag aan Ilian" hieronder. In deze ronde bouwen we de invoermethode "Ik vul de maten in" en "Een adviseur helpt me". De foto-keuze uit het prototype doet daar niets mee en laten we weg.
- Tests eerst: TC-03.2.a (staat er "stap 2 van 4"), TC-03.2.b (lege maten geven foutmelding en je blijft op de stap), TC-03.2.c (300 en 400 gaat naar stap 3). Extra voorgesteld: ongeldige maten (letters, 0, 5000, negatief), terug naar vorige stap, de uitweg "Een adviseur helpt me" wijst naar de winkelpagina, en een controle dat elke stap met toetsenbord bereikbaar is en een label heeft. Extra tests voor de vier projecten: TC-03.2.d (elk van de 4 projecten geeft een andere vraag of eenheid in stap 3 of 4) en TC-03.2.e (elk project rekent met zijn eigen regel, bv. 300 x 400 geeft bij verf liters en bij laminaat pakken). Elke test is eerst rood en wordt apart gecommit.
- Mockdata uitbreiden: de projecten in de mockdata hebben nog geen stappen, tijdsinschatting of afbeelding. Die velden (stappen, tijd en beelden met alt-tekst) voegen we toe aan `mockdata.json` en de dataset-test (TC-03.1.a tot d moeten groen blijven). Tot Ilian de beelden goedkeurt, zijn het plaatshouders met alt-tekst.

#### Hergebruik uit PR #7 (tag `prototype-eerste-aanzet`)
| Bronbestand | Bruikbaar | Aanpassen | Bewust niet |
| --- | --- | --- | --- |
| `src/js/planner.js` | Opzet met `state` en 4 stappen (Project, Ruimte, Stijl, Ervaring); voortgangslijst met `aria-current="step"`; focus naar de staptitel bij een nieuwe stap; knop "Volgende" is uit tot de stap geldig is (`canContinue`); tekst "Toon mijn klusplan" op de laatste stap; "Terug" gaat naar de vorige stap of de home | Test-first herbouwen; schuifbalken (`range`, in meters) worden tekstvelden in cm met foutmelding in plaats van een uitgeschakelde knop; foutmelding verschijnt bij klikken op "Volgende" (zo vraagt TC-03.2.b het); logica van het scherm scheiden (nu staat alles in één bestand met `innerHTML`); tekst "Stap n van 4" als gewone zin boven de lijst; project uit de URL (`?project=`) lezen en valideren tegen de mockdata | De foto-upload ("Ik upload een foto", nu zonder werking); standaardmaten als stille terugval; de `beschrijving` uit de prompt op de home (komt later bij de AI-zoekbalk) |
| `src/planner.html` | Tweekolommen-opzet (vraag links, voorbeeld rechts) en de `aria-live` zones | Gedeelde header en footer van ronde 1 gebruiken (niet de `layout.js` van het prototype); `klusplanner.html` is de bestaande plaatshouder, vul die; Nederlands, eenvoudige taal | De bestandsnaam `planner.html` (wij houden `klusplanner.html`); de `noscript`-tekst "Prototype met voorbeelddata (Studio Yonnin)" |
| `src/js/data.js` (`buildPlan`, `COLORS`, `LEVELS`) | Rekenregels (wandoppervlak, liters verf bij twee lagen, voorstrijk bij donkere kleur of beginner, tape en folie per m²); de niveaus Beginner, Gevorderd, Ervaren met korte hint | Alle data uit `src/data/mockdata.json` laden (de vaste lijsten PRODUCTS, STORES, PROJECTS in `data.js` vervallen); rekenregels naar `planner-logic.js` met eenheidstests; werken per project (muur schilderen, laminaat, wandrek, badkamertegels) in plaats van alleen schilderen; maten in cm; kleuren en niveaus naar de mockdata of een klein vast configuratiebestand | De eigen producten, prijzen en winkels uit `data.js` (die verschillen van onze mockdata); het projectvoordeel van 10% (niet gecontroleerd, PRD zegt: tonen als concept; komt in ronde 3 bij "Mijn klusplan"); de zoekfunctie `searchProducts` |
| `src/js/cart.js` (`settings`) | Idee om antwoorden en gekozen winkel te bewaren zodat de volgende pagina ze leest | Alleen een heel klein stuk: antwoorden bewaren in sessionStorage met een eenvoudige leesfunctie en test; geen mandje | Het winkelmandje (`addAll`); mag wachten volgens de PRD |

### US-03.3: Live visualisatie van de ruimte (omvang: middel)
- **Per klus een andere weergave (besluit Ilian 2026-12-15):** de live ruimte hoort bij klussen waar de ruimte telt (muur verven, laminaat, tegels). Bij een wandrek of schap tonen we in plaats daarvan het ding zelf, in 3D of als schets, met de gekozen maten, geplaatst in de ruimte zodat je ziet of het past. Voor T2 bouwen we één weergave per type met de gedeelde rekenlogica; echte 3D met draaien is een extra als de tijd het toelaat, anders een schets met maatvoering.
- Aanpak: rechts naast de vraag staat een tekening van de ruimte die meeverandert met breedte, lengte en gekozen kleur. De tekening is een SVG (een tekening in code, schaalt mooi mee). De SVG-tekst en een zichtbare tekstregel noemen de maten ("Kamer van 300 bij 400 cm met witte muren"), zodat schermlezers hetzelfde horen als wie ziet. Een kleine overgang bij het wisselen van maat, die uitstaat bij `prefers-reduced-motion` (de instelling "verminderde beweging" van het besturingssysteem). De tekening gebruikt alleen tokens voor kader, vloer en deur/raam (merkkleuren rood en blauw als accent). De muurkleuren van de klant zijn productkleuren en staan als data in de mockdata, niet als merkkleur in de CSS.
- Menselijke tint (consultfeedback "geen steriele pagina"): de tekening is een eenvoudige kamer met een raam, deur en een paar herkenbare dingen, geen kaal vlak. Naast de tekening staat een echt, warm beeld van een klusser of huiskamer (gelicenseerd stockbeeld, keuze door Claude, goedkeuring door Ilian). Tot die keuze staat er een nette plaatshouder met alt-tekst.
- Tests eerst: TC-03.3.a (van 300x400 naar 500x400 verandert de getoonde maat), TC-03.3.b (de tekstuitleg noemt de maten), TC-03.3.c (bij verminderde beweging zijn animaties uit). Extra voorgesteld: maten buiten het bereik geven geen kapotte tekening, en de SVG heeft `role="img"` met een label. Elke test is eerst rood en wordt apart gecommit.
- Afhankelijkheden: US-03.2 (de maten en keuzes). De rekenlogica (verhouding van de tekening) staat in een functie zonder scherm, zodat de test geen browser nodig heeft.

#### Hergebruik uit PR #7 (tag `prototype-eerste-aanzet`)
| Bronbestand | Bruikbaar | Aanpassen | Bewust niet |
| --- | --- | --- | --- |
| `src/js/room.js` (`roomSVG`) | Het idee: een kamer in perspectief met achterwand, twee zijwanden, vloer, raam en kast, waarvan grootte en wandkleur de invoer volgen; `aria-label` met maten en kleurnaam; begrenzing van de maten (min en max) | Maten in cm; kleurvlakken en lijnen via tokens uit `styles.css` (nu verwijst de code naar tokens van het prototype zoals `--color-line` en `--color-primary`); de tekenfuncties opsplitsen in een rekenfunctie (coördinaten) en een tekenfunctie, zodat we ze kunnen testen; extra zichtbare tekstregel naast de SVG; kleine overgang met `prefers-reduced-motion`; kleur en tekst op contrast controleren | De donkere prototype-kleuren; het getal "× m" met komma als alleen-tekst in de tekening (de uitleg komt ook als gewone tekst); vaste sierstijl die niet in het brandbook staat |
| `src/js/data.js` (`COLORS`) | De lijst wandkleuren (Warm wit, Zachtgrijs, Salie, Nachtblauw, Terracotta) als startpunt | Naar de mockdata; namen en hexcodes herzien zodat ze passen bij een warme HUBO-stijl (de hexcodes zijn productdata, geen merkkleuren) | Alle prototypekleuren onveranderd overnemen |
| `src/css/styles.css` (`.room-stage`, `.is-new`) | Alleen het idee van een rustig podium voor de tekening en een korte "verschijn"-animatie | Nieuw schrijven in onze `styles.css`, met tokens en `@media (prefers-reduced-motion: reduce)` | De donkere en korrelige stijl (`grain.png`), Inter-lettertype, het oude logo en andere afbeeldingen uit `assets/` |

## Verschoven naar Cool: US-02.2 Voorbeeldprojecten op de home (30 dec)
US-02.2 is geen onderdeel meer van ronde 2. De storymap zet de story in de rij Cool (klaar op 30 december), omdat de Basis eerst af moet. Wat we hier al vastleggen:
- Wat we in T2 voorbereiden: de mockdata krijgt al een korte beschrijving, niveau, geschatte tijd en beeldverwijzing met alt-tekst per project (zie "Mockdata uitbreiden" bij US-03.2). De planner kan al een project uit de URL lezen. Zo kan US-02.2 later alleen de kaarten op de home bouwen.
- Wat er in T2 niet is: geen rij voorbeeldprojecten op de home, en dus ook geen regel "Liever eerst praten? Praat met mijn winkel" onder die rij. De uitweg naar de winkel zit in de planner zelf.
- De uitwerking (aanpak, tests TC-02.2.a en b, hergebruik uit `src/js/home.js`) staat bij de story in `docs/project/backlog.md`. Het rondeplan voor Cool wordt bij de start van die ronde opnieuw gemaakt.

## Feedback uit de vorige demo die hier is verwerkt
Er is nog geen demo van ronde 1 beschikbaar als bron, maar de consultfeedback van 2026-12-11 (Open in `docs/project/feedback.md`) raakt ronde 2 wel:
- **Steriel gevoel, geen mensen of foto's:** de planner heeft een warme toon, de kamertekening is geen kaal vlak en naast de tekening komt een warm beeld (plaatshouder tot Ilian goedkeurt). De echte beelden op de home volgen met US-02.2 in Cool.
- **Persoonlijk, de "druppel wegnemen":** in de planner staat bij de ruimtestap een zichtbare uitweg naar een mens ("Een adviseur helpt me", "Twijfel je? Een adviseur helpt je"), die naar de winkelpagina leidt.
- **AI-tool voor de eerste aanzet, medewerker voor technisch advies:** in de copy van de planner komt deze verdeling terug. Het plan zelf (materiaal, stappen, prijs) komt in T3.
- **Foto-upload en LiDAR:** niet in de PRD. Zie de open vraag hieronder; we bouwen het niet.
- **Twee profielen (ervaren klusser gaat direct zoeken, beginner beschrijft zijn project):** al bevestigd en in de PRD. Stap 4 "Ervaring" kiest het niveau en past het advies aan. De snelle route voor ervaren klussers is US-03.6 in Cool.

## Open vraag aan Ilian: foto-upload en LiDAR-scan
De consultfeedback wil een foto-upload en een LiDAR-scan (iPhone) als invoer voor de klusplanner. Dat staat niet in de PRD en kost veel: LiDAR werkt alleen in een echte iPhone-app (niet in een gewone webpagina) en een foto omzetten in maten vraagt een slim model.
- Ons voorstel voor ronde 2: niet bouwen. Wel in de ruimtestap de keuze "Ik vul de maten in" en "Een adviseur helpt me". Een derde optie "Foto of scan van je ruimte (binnenkort)" kan als uitgeschakelde keuze met uitleg, zodat de jury het idee ziet zonder dat we iets nepwerkends tonen.
- Besluit Ilian (2026-12-13): later. Staat in "Ideeën voor later" in de backlog en in de rij Straf van de storymap; we bouwen het niet in deze ronde.

## Niet in deze ronde (bewust)
- US-02.2 (voorbeeldprojecten op de home): verschoven naar Cool, 30 december.
- US-03.4 (klusplan bouwt zich blok per blok op): Cool, 30 december. US-03.6 (snelle route voor ervaren klussers) en US-04.2 (vakmensen): ook Cool.
- US-03.5 (Mijn klusplan): het plan zelf, de materiaallijst met voorraad, de richtprijs en de knoppen. Komt in T3 (21 december).
- In deze ronde toont de planner wel een eenvoudige samenvatting van de keuzes, maar nog geen plan en geen prijs. Het "Toon mijn klusplan" op stap 4 leidt voorlopig naar de plaatshouder `klusplan.html`.
- Projectvoordeel, klusbox, bewaren, QR-code, mandje: concepten die niet gecontroleerd zijn of mogen wachten.
- Foto-upload en LiDAR-scan (zie open vraag), en een AI-zoekbalk die een beschrijving uitleest.
- De echte winkelpagina met adviseurs (US-04.1, T4). In T2 is die pagina nog een "komt eraan"-pagina.
- Zoekresultaten, productpagina en de pagina "Inspiratie en uitleg".

## Risico's
- Tijd: 3 dagen voor de planner met tests en de visualisatie is haalbaar, omdat de home-rij is vervallen. De planner is het grootste stuk; houd de eerste versie klein (4 stappen met weinig keuzes).
- Data: de mockdata heeft nog geen stappen, tijdsinschatting, beelden of kleuren. Die uitbreiding moet de dataset-tests van ronde 1 groen houden. Eén extra taak, geen aparte story.
- Projecten verschillen: de rekenregels in het prototype gaan alleen over verven. Voor laminaat, wandrek en tegels volstaan in ronde 2 eenvoudige oppervlakteformules (vloer of wand). Een correcte materiaallijst voor alle vier is een zaak voor T3.
- Beelden: het stockbeeld moet door Ilian goedgekeurd worden. Daarvoor gebruiken we eerst plaatshouders, anders blokkeert de ronde.
- Test-first bij tekenwerk: de SVG-uitvoer testen we op getallen en `aria-label`, niet op uiterlijk. Ilian toetst het uiterlijk in de demo.
- Het prototype (PR #7, tag `prototype-eerste-aanzet`) wordt niet gemerged. Alleen ideeën en logica worden hergebruikt en elk stuk wordt opnieuw test-first gebouwd, in onze huisstijl (Clother Black, Evert PE Variable, ons logo).
- Adobe Fonts-kit: staat er al (`okf7pkx`), geen risico meer.

## Voorlopige volgorde voor de volgende tussenstops
De storymap (`docs/project/storymap.md`) is de bron. Het plan voor elke volgende ronde wordt bij de start opnieuw gemaakt.
- T3 (21 december): US-03.5 Mijn klusplan en US-05.3 camerascan-proef (vroeg, zodat we weten of de scan werkt). Hergebruik uit PR #7: `klusplan.js`, `qr.js`, deel van `data.js`, en `winkelmodus.js` voor de scan.
- T4 (24 december): US-04.1 winkelpagina en adviseurs (ook de plek waar de planner naar verwijst), US-05.1 QR tonen en US-05.2 looproute.
- T5 = Basis klaar (27 december): US-05.4 scan, US-05.5 bevestiging en US-01.5 toegankelijkheid.
- Cool (30 december): US-03.4, US-02.2, US-03.6 en US-04.2.
- 31 december en 1 januari: buffer, hoogstens één item uit Straf, jury-demo oefenen.

Let op: wordt de tijd te krap, dan vervalt eerst Straf, daarna in Cool van achter naar voor (US-04.2, US-03.6, US-02.2, pas als laatste US-03.4). Basis blijft staan.

## Resultaat (invullen na afloop)
- Gebouwd:
- Niet gehaald en waarom:
- Teststatus:
- Demo: `docs/project/demos/ronde-02.md`
