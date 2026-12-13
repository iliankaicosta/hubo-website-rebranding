# Ronde 02: Start een project en zie je ruimte meetekenen

**Periode:** 2026-12-16 tot 2026-12-18 (ongeveer 3 dagen)
**Doel in één zin:** Een bezoeker kiest een voorbeeldproject op de home, beantwoordt de vragen van de klusplanner stap voor stap en ziet zijn ruimte live meetekenen.
**Status:** Goedgekeurd door Ilian op 2026-12-13
**Branch voor dit plan:** `claude/ronde-02`

## Demo-doel
Ilian ziet na deze ronde:
- Op de home een rij met minstens 4 voorbeeldprojecten (beeld, titel, korte zin). Een klik opent de klusplanner met dat project al gekozen.
- Een klusplanner met 4 stappen. Bovenaan staat "stap 2 van 4". Je vult de maten van je ruimte in centimeters in. Kloppen de maten niet, dan krijg je een duidelijke foutmelding in gewone taal.
- Naast de vragen een live voorbeeld van de ruimte dat meeverandert met de maten en je kleurkeuze. Er hoort een tekstuitleg bij voor schermlezers, en bij "verminderde beweging" is er geen animatie.
- Een menselijke tint: bij de ruimtestap staat een duidelijke keuze "Een adviseur helpt me" die naar de winkelpagina leidt. Zo voelt de tool niet als een steriel formulier.
- Alles in de HUBO-huisstijl (logo met rode U, rood en blauw, Clother Black en Evert PE Variable), niet in de donkere stijl van het prototype.

Hoe bekijk je het:
1. Open een terminal in de projectmap en draai `python3 -m http.server -d src`.
2. Open http://localhost:8000.
3. Klik op een voorbeeldproject op de home. Je komt in de klusplanner met dat project.
4. Probeer eerst een lege of ongeldige maat (je ziet een foutmelding), dan 300 en 400, dan 500 en 400. Kijk hoe de ruimte rechts verandert.
5. Bekijk alles ook op gsm-breedte (ongeveer 390 px of de gsm-weergave in de ontwikkeltools). De planner staat dan onder elkaar: eerst de vraag, dan de ruimte.
6. Probeer het toetsenbord (Tab, pijltjes, Enter). Zet in je systeem "verminderde beweging" aan en kijk of de animatie verdwijnt.
7. Tests draaien met `npm test` (alles moet groen zijn).

## Gekozen stories
Het voorstel uit ronde 1 blijft staan: drie stories. De bron (PR #7 (tag `prototype-eerste-aanzet`)) bevat al veel logica voor deze drie, maar die moet test-first opnieuw gebouwd worden in de nieuwe huisstijl. Dat past in 3 dagen. De klusplanner zelf is het grootste stuk.

| Story | Titel | Afhankelijk van | Model en effort | Branch |
| --- | --- | --- | --- | --- |
| US-03.2 | Klusplanner, stap voor stap | US-03.1 (mockdata, klaar), US-01.1 en US-01.2 (huisstijl, menu) | Sonnet, midden | feature/klusplanner-stappen |
| US-03.3 | Live visualisatie van de ruimte | US-03.2 (de maten en keuzes die de visualisatie volgt) | Sonnet, midden | feature/ruimte-visualisatie |
| US-02.2 | Voorbeeldprojecten op de home | US-03.1 (projecten), US-03.2 (de pagina waar je naartoe klikt) | Sonnet, midden | feature/voorbeeldprojecten |

Volgorde van bouwen: US-03.2, dan US-03.3, dan US-02.2. Valt er iets uit bij tijdsdruk, dan eerst de extra's van US-03.3 (kleurkeuze live), nooit de basis van de maten.

Een "token" is een benoemde waarde in `:root` van `styles.css`, zoals `--color-red`. Alle nieuwe stijl gebruikt alleen die tokens (geen hexcodes elders).

### US-03.2: Klusplanner, stap voor stap (omvang: groot)
- Aanpak: de planner heeft 4 stappen: 1 Project (al gekozen op de home of via een keuzelijst), 2 Ruimte, 3 Stijl, 4 Ervaring. Voortgang toont "stap 2 van 4". Stap 2 "Hoe groot is je ruimte?" vraagt breedte en lengte in cm (tekstvelden met label, geen schuifbalk, zodat het echte maten zijn en toetsenbord en schermlezer goed werken). "Volgende" werkt alleen met geldige maten (bijvoorbeeld 200 tot 800 cm); anders blijft de gebruiker op de stap en legt een foutmelding uit wat mist. Bij het openen van een stap gaat de focus naar de titel. De berekening van oppervlakte, wandoppervlak en hoeveel materiaal nodig is komt in een apart bestand `src/js/planner-logic.js` (zonder scherm), zodat we ze los kunnen testen. Het project komt uit `src/data/mockdata.json`. Antwoorden worden bewaard in de sessie van de browser (sessionStorage), geen account.
- Menselijke toon (consultfeedback): korte, warme vragen ("Vertel eens, hoe groot is je ruimte?"), geen vakjargon, en overal een zichtbare uitweg naar een mens: "Twijfel je? Een adviseur helpt je" (link naar de winkelpagina). Dit is de "druppel wegnemen": AI-tool voor de eerste aanzet, medewerker voor technisch advies. In de planner staat die verdeling ook zo in de copy.
- Foto-upload en LiDAR: zie "Open vraag aan Ilian" hieronder. In deze ronde bouwen we de invoermethode "Ik vul de maten in" en "Een adviseur helpt me". De foto-keuze uit het prototype doet daar niets mee en laten we weg.
- Tests eerst: TC-03.2.a (staat er "stap 2 van 4"), TC-03.2.b (lege maten geven foutmelding en je blijft op de stap), TC-03.2.c (300 en 400 gaat naar stap 3). Extra voorgesteld: ongeldige maten (letters, 0, 5000, negatief) en terug naar vorige stap, en een controle dat elke stap met toetsenbord bereikbaar is en een label heeft.
- Afhankelijkheden: de projecten in de mockdata hebben nog geen stappen, tijdsinschatting of afbeelding. Die velden voegen we toe aan `mockdata.json` en de dataset-test (TC-03.1.a tot d moeten groen blijven).

#### Hergebruik uit PR #7 (tag `prototype-eerste-aanzet`)
| Bronbestand | Bruikbaar | Aanpassen | Bewust niet |
| --- | --- | --- | --- |
| `src/js/planner.js` | Opzet met `state` en 4 stappen (Project, Ruimte, Stijl, Ervaring); voortgangslijst met `aria-current="step"`; focus naar de staptitel bij een nieuwe stap; knop "Volgende" is uit tot de stap geldig is (`canContinue`); tekst "Toon mijn klusplan" op de laatste stap; "Terug" gaat naar de vorige stap of de home | Test-first herbouwen; schuifbalken (`range`, in meters) worden tekstvelden in cm met foutmelding in plaats van een uitgeschakelde knop; foutmelding verschijnt bij klikken op "Volgende" (zo vraagt TC-03.2.b het); logica van het scherm scheiden (nu staat alles in één bestand met `innerHTML`); tekst "Stap n van 4" als gewone zin boven de lijst; project uit de URL (`?project=`) lezen en valideren tegen de mockdata | De foto-upload ("Ik upload een foto", nu zonder werking); standaardmaten als stille terugval; de `beschrijving` uit de prompt op de home (komt later bij de AI-zoekbalk) |
| `src/planner.html` | Tweekolommen-opzet (vraag links, voorbeeld rechts) en de `aria-live` zones | Gedeelde header en footer van ronde 1 gebruiken (niet de `layout.js` van het prototype); `klusplanner.html` is de bestaande plaatshouder, vul die; Nederlands, eenvoudige taal | De bestandsnaam `planner.html` (wij houden `klusplanner.html`); de `noscript`-tekst "Prototype met voorbeelddata (Studio Yonnin)" |
| `src/js/data.js` (`buildPlan`, `COLORS`, `LEVELS`) | Rekenregels (wandoppervlak, liters verf bij twee lagen, voorstrijk bij donkere kleur of beginner, tape en folie per m²); de niveaus Beginner, Gevorderd, Ervaren met korte hint | Alle data uit `src/data/mockdata.json` laden (de vaste lijsten PRODUCTS, STORES, PROJECTS in `data.js` vervallen); rekenregels naar `planner-logic.js` met eenheidstests; werken per project (muur schilderen, laminaat, wandrek, badkamertegels) in plaats van alleen schilderen; maten in cm; kleuren en niveaus naar de mockdata of een klein vast configuratiebestand | De eigen producten, prijzen en winkels uit `data.js` (die verschillen van onze mockdata); het projectvoordeel van 10% (niet gecontroleerd, PRD zegt: tonen als concept; komt in ronde 3 bij "Mijn klusplan"); de zoekfunctie `searchProducts` |
| `src/js/cart.js` (`settings`) | Idee om antwoorden en gekozen winkel te bewaren zodat de volgende pagina ze leest | Alleen een heel klein stuk: antwoorden bewaren in sessionStorage met een eenvoudige leesfunctie en test; geen mandje | Het winkelmandje (`addAll`); mag wachten volgens de PRD |

### US-03.3: Live visualisatie van de ruimte (omvang: middel)
- Aanpak: rechts naast de vraag staat een tekening van de ruimte die meeverandert met breedte, lengte en gekozen kleur. De tekening is een SVG (een tekening in code, schaalt mooi mee). De SVG-tekst en een zichtbare tekstregel noemen de maten ("Kamer van 300 bij 400 cm met witte muren"), zodat schermlezers hetzelfde horen als wie ziet. Een kleine overgang bij het wisselen van maat, die uitstaat bij `prefers-reduced-motion` (de instelling "verminderde beweging" van het besturingssysteem). De tekening gebruikt alleen tokens voor kader, vloer en deur/raam (merkkleuren rood en blauw als accent); de muurkleuren van de klant zijn productkleuren en staan als data in de mockdata, niet als merkkleur in de CSS.
- Menselijke tint (consultfeedback "geen steriele pagina"): de tekening is een eenvoudige kamer met een raam, deur en een paar herkenbare dingen, geen kaal vlak. Naast de tekening staat een echt, warm beeld van een klusser of huiskamer (gelicenseerd stockbeeld, keuze door Claude, goedkeuring door Ilian). Tot die keuze staat er een nette plaatshouder met alt-tekst.
- Tests eerst: TC-03.3.a (van 300x400 naar 500x400 verandert de getoonde maat), TC-03.3.b (de tekstuitleg noemt de maten), TC-03.3.c (bij verminderde beweging zijn animaties uit). Extra voorgesteld: maten buiten het bereik geven geen kapotte tekening, en de SVG heeft `role="img"` met een label.
- Afhankelijkheden: US-03.2 (de maten en keuzes). De rekenlogica (verhouding van de tekening) staat in een functie zonder scherm, zodat de test geen browser nodig heeft.

#### Hergebruik uit PR #7 (tag `prototype-eerste-aanzet`)
| Bronbestand | Bruikbaar | Aanpassen | Bewust niet |
| --- | --- | --- | --- |
| `src/js/room.js` (`roomSVG`) | Het idee: een kamer in perspectief met achterwand, twee zijwanden, vloer, raam en kast, waarvan grootte en wandkleur de invoer volgen; `aria-label` met maten en kleurnaam; begrenzing van de maten (min en max) | Maten in cm; kleurvlakken en lijnen via tokens uit `styles.css` (nu verwijst de code naar tokens van het prototype zoals `--color-line` en `--color-primary`); de tekenfuncties opsplitsen in een rekenfunctie (coördinaten) en een tekenfunctie, zodat we ze kunnen testen; extra zichtbare tekstregel naast de SVG; kleine overgang met `prefers-reduced-motion`; kleur en tekst op contrast controleren | De donkere prototype-kleuren; het getal "× m" met komma als alleen-tekst in de tekening (de uitleg komt ook als gewone tekst); vaste sierstijl die niet in het brandbook staat |
| `src/js/data.js` (`COLORS`) | De lijst wandkleuren (Warm wit, Zachtgrijs, Salie, Nachtblauw, Terracotta) als startpunt | Naar de mockdata; namen en hexcodes herzien zodat ze passen bij een warme HUBO-stijl (de hexcodes zijn productdata, geen merkkleuren) | Alle prototypekleuren onveranderd overnemen |
| `src/css/styles.css` (`.room-stage`, `.is-new`) | Alleen het idee van een rustig podium voor de tekening en een korte "verschijn"-animatie | Nieuw schrijven in onze `styles.css`, met tokens en `@media (prefers-reduced-motion: reduce)` | De donkere en korrelige stijl (`grain.png`), Inter-lettertype, het oude logo en andere afbeeldingen uit `assets/` |

### US-02.2: Voorbeeldprojecten op de home (omvang: klein)
- Aanpak: op de home komt onder de hero een rij met de 4 projecten uit `mockdata.json` als kaarten met beeld, titel, een korte zin en een knop "Maak er mijn plan van". Een klik opent `klusplanner.html?project=<id>`. De planner leest het project uit de URL; is het project onbekend, dan toont hij een vriendelijke melding en de keuzelijst. Elke kaart heeft een beeld met alt-tekst. Voor het beeld gebruiken we gelicenseerd stockbeeld waarop echte mensen en echte klussen te zien zijn (consultfeedback: geen foto's en geen mensen gaf een steriel gevoel). Heeft Ilian de beelden nog niet goedgekeurd, dan staan er herkenbare plaatshouders met alt-tekst en wisselen we ze later om.
- Persoonlijk en gekoppeld aan de winkel (consultfeedback): onder de rij staat een korte regel "Liever eerst praten? Praat met mijn winkel", die doorlinkt naar de winkelpagina. Zo loopt online en winkel natuurlijk in elkaar over.
- Tests eerst: TC-02.2.a (minstens 4 projecten, elk met alt-tekst), TC-02.2.b (een klik opent de planner met de projectnaam in de URL of op de pagina). Extra voorgesteld: de kaarten komen uit de mockdata (zet je een project bij, dan verschijnt een kaart) en een onbekend project geeft een melding.
- Afhankelijkheden: US-03.1 (klaar) en US-03.2 (pagina om naartoe te klikken). Projecten in de mockdata krijgen hiervoor een korte beschrijving, niveau, geschatte tijd en beeldverwijzing met alt-tekst.

#### Hergebruik uit PR #7 (tag `prototype-eerste-aanzet`)
| Bronbestand | Bruikbaar | Aanpassen | Bewust niet |
| --- | --- | --- | --- |
| `src/js/home.js` (`PROJECTS` renderen) | Kaart per project met titel, korte zin, niveau en tijdsduur; koppeling naar `planner.html?project=<id>`; knop met één duidelijke actie | Data uit `mockdata.json` in plaats van `data.js`; echt beeld met alt-tekst in plaats van het huis-icoon met `aria-hidden`; link naar `klusplanner.html`; kaarten als echte `article` met koppen en link die met toetsenbord werkt; tekst via kaart-stijl met tokens | Het uitgeschakeld houden van projecten ("Binnenkort beschikbaar", `ready: false`); in ronde 2 hebben alle 4 projecten een werkende planner |
| `src/js/home.js` (andere onderdelen) | Niets in deze ronde | n.v.t. | Categorietegels, filmpje met ondertitels en prompt-chips ("beschrijving"): horen bij zoeken of AI-zoekbalk, mag wachten volgens de PRD |
| `src/index.html` van het prototype | Alleen het idee van de volgorde: hero, dan projecten | Onze eigen home uit ronde 1 uitbreiden met een sectie; niets overnemen van de prototypecode | De prototype-hero en de donkere secties |

## Feedback uit de vorige demo die hier is verwerkt
Er is nog geen demo van ronde 1 beschikbaar als bron, maar de consultfeedback van 2026-12-11 (Open in `docs/project/feedback.md`) raakt ronde 2 wel:
- **Steriel gevoel, geen mensen of foto's:** de voorbeeldprojecten krijgen echte beelden met mensen (stockbeeld door Claude gekozen, Ilian keurt goed), de planner heeft een warme toon en de kamertekening is geen kaal vlak. Dit voldoet aan PRD §4 (menselijk en warm).
- **Persoonlijk, de "druppel wegnemen":** in de planner staat bij elke stap een zichtbare uitweg naar een mens ("Een adviseur helpt me", "Twijfel je? Praat met mijn winkel"). De home koppelt de projectrij aan de winkel.
- **AI-tool voor de eerste aanzet, medewerker voor technisch advies:** in de copy van de planner komt deze verdeling terug. Het plan zelf (materiaal, stappen, prijs) komt in ronde 3.
- **Foto-upload en LiDAR:** niet in de PRD. Zie de open vraag hieronder; we bouwen het niet zonder beslissing.
- **Twee profielen (ervaren klusser gaat direct zoeken, beginner beschrijft zijn project):** al bevestigd en in de PRD. Stap 4 "Ervaring" kiest het niveau en past het advies aan. Een directe weg naar zoeken voor ervaren klussers hoort bij de zoekfunctie en komt later.

## Open vraag aan Ilian: foto-upload en LiDAR-scan
De consultfeedback wil een foto-upload en een LiDAR-scan (iPhone) als invoer voor de klusplanner. Dat staat niet in de PRD en kost veel: LiDAR werkt alleen in een echte iPhone-app (niet in een gewone webpagina) en een foto omzetten in maten vraagt een slim model.
- Ons voorstel voor ronde 2: niet bouwen. Wel in de ruimtestap de keuze "Ik vul de maten in" en "Een adviseur helpt me". Een derde optie "Foto of scan van je ruimte (binnenkort)" kan als uitgeschakelde keuze met uitleg, zodat de jury het idee ziet zonder dat we iets nepwerkends tonen.
- Jouw keuze: MVP (past dan niet meer voor 1 januari 2027 zonder iets anders te schrappen), later, of nooit. Zeg je "later", dan komt het in de lijst "Ideeën voor later" in de backlog.

## Niet in deze ronde (bewust)
- US-03.4 (klusplan bouwt zich blok per blok op) en US-03.5 (Mijn klusplan): het plan zelf, de materiaallijst met voorraad, de stappen, de richtprijs en de knoppen. Komt in ronde 3.
- In deze ronde toont de planner wel een eenvoudige samenvatting van de keuzes, maar nog niet de opbouw blok per blok en geen prijs. Het "Toon mijn klusplan" op stap 4 leidt voorlopig naar de plaatshouder `klusplan.html`.
- Projectvoordeel, klusbox, bewaren, QR-code, mandje: concepten die niet gecontroleerd zijn of mogen wachten.
- Foto-upload en LiDAR-scan (zie open vraag), en een AI-zoekbalk die een beschrijving uitleest.
- Winkelpagina, vakmensen, winkelmodus, camerascan-proef en alle mobiele winkelschermen.
- Zoekresultaten, productpagina en de pagina "Inspiratie en uitleg".

## Risico's
- Tijd: 3 dagen is stevig voor de planner met tests, de visualisatie en de home-rij. De planner is het grootste stuk; houd de eerste versie klein (4 stappen met weinig keuzes).
- Data: de mockdata heeft nog geen stappen, tijdsinschatting, beelden of kleuren. Die uitbreiding moet de dataset-tests van ronde 1 groen houden. Eén extra taak, geen aparte story.
- Projecten verschillen: de rekenregels in het prototype gaan alleen over verven. Voor laminaat, wandrek en tegels volstaan in ronde 2 eenvoudige oppervlakteformules (vloer of wand). Een correcte materiaallijst voor alle vier is een zaak voor ronde 3.
- Beelden: het stockbeeld moet door Ilian goedgekeurd worden. Daarvoor gebruiken we eerst plaatshouders, anders blokkeert de ronde.
- Test-first bij tekenwerk: de SVG-uitvoer testen we op getallen en `aria-label`, niet op uiterlijk. Ilian toetst het uiterlijk in de demo.
- Het prototype (PR #7 (tag `prototype-eerste-aanzet`)) wordt niet gemerged. Alleen ideeën en logica worden hergebruikt en elk stuk wordt opnieuw test-first gebouwd, in onze huisstijl (Clother Black, Evert PE Variable, ons logo).
- Adobe Fonts-kit uit ronde 1: staat nog open als Ilian die niet heeft aangeleverd.

## Voorlopige volgorde voor de volgende rondes
Ronde 3 (klusplan afmaken en camerarisico), ongeveer 3 dagen:
1. US-03.4 Klusplan bouwt zich blok per blok op (wauw-effect)
2. US-03.5 Mijn klusplan (materiaal, stappen, richtprijs, QR, conceptknoppen). Hergebruik uit PR #7 (tag `prototype-eerste-aanzet`): `klusplan.js`, `qr.js`, deel van `data.js`.
3. US-05.3 Camerascan-proef (vroeg, zodat we weten of de scan werkt; hergebruik uit `winkelmodus.js`)

Ronde 4 (winkel en mobiele flow), ongeveer 3 dagen:
1. US-04.1 Winkelpagina en adviseurs (ook de plek waar de planner naar verwijst)
2. US-05.1 Plan tonen via QR en US-05.2 Looproute
3. US-04.2 Vakmensen als dit past

Ronde 5 (afwerking), 1 dag: US-05.4 scanner-controle en US-05.5 bevestiging, echte beelden, bijschaven van de mobiele schermen en een laatste demo vóór 1 januari 2027.

Let op: wordt de tijd te krap, dan vervalt eerst US-04.2 en daarna US-05.5. De vier pagina's op desktop en vier op mobiel uit de PRD blijven het minimum.

## Resultaat (invullen na afloop)
- Gebouwd:
- Niet gehaald en waarom:
- Teststatus:
- Demo: `docs/project/demos/ronde-02.md`
