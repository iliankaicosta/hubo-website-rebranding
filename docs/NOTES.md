# Stand van zaken (lees dit eerst, niets anders)

Dit bestand is het startpunt van elke chat, op elk toestel. Het zegt waar we zijn en wat de volgende stap is.
Zegt Ilian "next step" of "volgende stap"? Voer dan het commando `/next` uit (`.claude/commands/next.md`).

## Nu
- **Huidige stap:** 6 bouwen, ronde 6 / T5 (rondeplan goedgekeurd op 2026-12-17, review zo 27 dec). Ronde 5 is goedgekeurd (tag `mijlpaal-T4`).
- **Status:** 1812 tests groen. Realistische 3D-kamer (three.js) stap 1 en 2 gebouwd en gepusht (20 dec): draaien met de vloer altijd waterpas, echte materialen en licht: bekijk hem met `klusplanner.html?project=laminaat-leggen&kamer=3d` (ook `muur-schilderen`, `badkamer-betegelen`, `rek-ophangen`). Home, klusplanner, Mijn klusplan en Mijn projecten werken voor de demo per profiel. Antwoorden worden per profiel bewaard; een profielwissel hervat de klus van dat profiel (voor de jury: privévenster, dan is er nog niet geoefend). Open verbeterpunten staan in `docs/project/feedback.md`.
- **Wireframe-afspraken Home (Ilian):** hero met tekstvak links en adviseur rechts (illustratie van bv. Sofie, verfafdeling); baseline "Doe-het-zelf, maar niet alleen." vet erboven; korte titel "Beschrijf je klus. Wij maken je plan."; één regel "Met de HUBO-projectplanner"; drie stappen (Zo werkt het) zitten IN de hero onder de knop; daaronder belofte en "Jouw winkel en adviseurs". Te druk en te veel tekst is af te raden. "Gratis, in 2 minuten" is door Claude bedacht, nog bevestigen.
- **Feedback van 19 dec verwerkt (demo ronde 6):** niveauzin weg, "Iets anders" bij keuzevragen, echt visgraatpatroon, wandrek in de kamer, poster op de gezichten, kar-paneel als lijst met scannen alleen onder 59em. 1642 tests groen, reviewer-punten verwerkt. NOG OPEN: punt 6 van Ilian (realistischer kamer met meubels, kasten en lavabo's zoals IKEA): omvang kiezen; en de antwoorden op de open vragen hieronder.
- **Nog open vóór de review (zo 27 dec):** demo-notitie `docs/project/demos/ronde-06.md` bijwerken voor alle nieuwe functies van 19 dec; echte gsm-controle (nog nooit gedaan); kleine reviewer-punten uit `docs/project/feedback.md` (o.a. Escape op het specialistenpaneel, mandtellertje telt geen tools, profielpaneel sluit niet bij klik erbuiten); realistische kamer met meubels wacht op Ilian (zie plan). Oefendagen 29 en 31 dec, tag `mijlpaal-T5` bij akkoord.
- **Volgende actie (20 dec, na stap 2):** Ilian zei "ja, ga door" en wilde vrij draaien op x, y en z; daarna: "de vloer moet altijd horizontaal blijven". Gebouwd: zijwaarts draaien rond de verticale as, kantelen van recht van boven tot recht van onder, geen rollen. Wacht op Ilian: (a) bekijk `?kamer=3d` op laptop én echte gsm (vegen kantelt nu de kamer en scrollt de pagina niet op de kamer; vloeiend? kijk `data-fps`); (b) keuze beeldbronnen (CC0-texturen downloaden of de getekende texturen houden) en (c) reikwijdte voor 27 dec: stap 3 (meubels plaatsen, 4 stukken) of niet. Daarna: stap 3 met Opus, of de 3D-kamer standaard aanzetten.
- **Spike 3D-kamer, wat er is (20 dec):** three.js 0.187 in `src/vendor/three/` (niet geminificeerd, ca. 420 KB gzip, alleen geladen met `?kamer=3d`), import map in `klusplanner.html`. Logica in `src/js/room-scene.js` (getest), tekenlaag in `src/js/room-webgl.js`, koppeling via `attachView` in `panel.js`. Zelfde muren, raam, deur, bank, plant; verf, tegels, rechte en visgraatplanken (als texture, niet 855 elementen), rek; licht door het raam met schaduw; slepen, knoppen en pijltoetsen. Stap 2 (20 dec): draaien met waterpasse vloer (slepen zijwaarts draait, op en neer kantelt tussen -90 en 90 graden; pijl omhoog/omlaag kantelt; knoppen kantelen en 'Standaard kijkhoek'; logica `orientation`, `clampTilt` in `room-scene.js`), vlakken tussen jou en de kamer verdwijnen van elke kant (`hiddenFaces`), reliëf in planken, tegels, pleister en vloer (getekend, geen downloads), studiolicht (RoomEnvironment-add-on), hanglamp. Nog niet: bovenaanzicht-knop, animaties tijdens het werk, scan-animatie, klusplan-pagina, echte gsm-meting.
- **Feedback van 19 dec, deel 5, verwerkt:** 'Mijn winkel' wordt per profiel bewaard, de kaart start erop en de footer van alle pagina's toont die echte winkel (geen nepwinkel meer); route-knop als pil met icoon, 'Bekijk op hubo.be' weg; specialistenfilter netjes op één lijn; specialisten klikbaar met paneel van winkels (25 specialisten, naburige winkels); gereedschap met icoonknoppen (heb ik al, in winkelmandje); links in de huisstijl. 1768 tests groen. WACHT NOG: de realistische kamer met meubels (Ilian zegt wanneer).
- **Feedback van 19 dec, deel 4, verwerkt:** klusplan met statusblok bovenaan over de volle breedte, compact besparingsblok en gereedschap met een aparte groep 'Huren of lenen'; pop-ups (adviseur, winkelmand, afspraak) sluiten bij een klik erbuiten; klik op een winkel op de kaart opent een infokaartje met 'Kies deze winkel'; specialistenbalk netjes op één rij met 'Andere winkel kiezen'. 1768 tests groen. In de demo beslissen: voelt 'eerst infokaartje, dan kiezen' goed?
- **Feedback van 19 dec, deel 3, verwerkt:** winkelpagina met OpenStreetMap-kaart en alle 160 echte HUBO-winkels (bron hubo.be, 19 dec 2026; zoeken, uren, route in Google Maps, 10 voorbeeld-kluspartners); 16 voorbeeldspecialisten per winkel en vakgebied; adviseurstips als kaartjes met icoon en wachttijdtips; gereedschap en werkmateriaal bij het klusplan met huren of lenen; Mijn projecten en klusplan tonen dezelfde status en de foto is klikbaar. 1768 tests groen. OPEN: footer op alle pagina's noemt nog de nepwinkel 'HUBO Voorbeeldstad'; kaart start ingezoomd op één winkel (heel België tonen?); realistische kamer met meubels (punt 6); echte gsm-controle.
- **Feedback van 19 dec, deel 2, verwerkt:** menu klapt onder 1024 px naar het hamburgermenu; plattegrond van de winkel met je (gesimuleerde) locatie; kamer volledig 360 graden draaibaar; Mijn projecten uitgewerkt met foto's (6 AI-beelden via Artlist, gemarkeerd Voorbeeldfoto), status Bezig/Vastgelopen/Afgerond, voortgang, kost, overschot. 1642 tests groen. NOG OPEN: de realistische kamer met meubels (punt 6); echte gsm-controle; bronvermelding van de foto's.
- **Volgende actie:** ronde 6 is gebouwd (scanner, kar, "in je kar", feedback van 18 dec: kleurkiezer, plan per niveau, adviseur met tips, besparing, voorbeeldprojecten, toegankelijkheid). De demo staat klaar en is gepusht (`docs/project/demos/ronde-06.md`); wacht op Ilians antwoorden (wat bevalt, wat moet anders, wat ontbreekt) en verwerk die in de demo-notitie en `docs/project/backlog.md`. Daarna: review met Ilian op zo 27 dec, tag `mijlpaal-T5` bij akkoord, oefendagen 29 en 31 dec. Nog te beslissen door Ilian: bron van de expertfoto's en poster (bronvermelding), standaardniveau voor een plan zonder niveau, uitleg besparing bij Beginner, nakijken op een echte gsm. Wireframes (`docs/project/wireframes/`) en visueel plan (`docs/project/visueel-plan.html`) zijn bindend voor het uiterlijk, behalve de ruimtetekening: die volgt `docs/project/proeven/kamer-3d.html`.
- **Site online:** https://iliankaicosta.github.io/hubo-website-rebranding/ (GitHub Pages; ververst na elke push met groene tests).
- **Projectplan:** `docs/project/storymap.md` (storymap: kolommen Attract, Interact, Sale; rijen Basis, Cool, Straf met tussenstops T0 tot T5 tot 1 januari 2027; visueel in `storymap.html`; werk de status daar bij na elke ronde).
- **Lees nu ook:** `docs/project/plan-3d-kamer.md`, `docs/project/rondes/ronde-06.md`, `docs/project/feedback.md`, `docs/project/visueel-plan.html`, `docs/project/wireframes/` (home, klusplanner, mijn-klusplan, mijn-projecten)
- **Open vragen aan Ilian:** (1) HUBO Vision-info: wat de bril doet, huurprijzen, naam expert (liefst vóór 21 dec). (2) Mag "Gratis, in 2 minuten" in de hero? Zonder antwoord laten we de zin weg. (3) Werkt de camerascan niet op zijn gsm, mag er een kleine gratis bibliotheek zonder build-stap bij? Zonder antwoord: "Voorbeeldscan". (4) Persoonlijk e-mailadres staat in `docs/wow/setup-runbook.md` regel 28 en de repo is openbaar: vervangen door een neutrale tekst? (5) Wat komt er in de lege cel Sale/Cool van de storymap?

## De acht stappen
Elke stap eindigt met een beslismoment van Ilian. Pas na zijn akkoord gaat de stand hierboven naar de volgende stap.

| # | Stap | Hoe (skill, commando of agent) | Model, effort | Resultaat in de repo | Akkoord van Ilian op |
| --- | --- | --- | --- | --- | --- |
| 1 | Onderzoek en interview voor de PRD | skill `prd-interview` | Opus, hoog | `docs/project/interview-notes.md` | Klopt de samenvatting? |
| 2 | PRD verfijnen tot eerste use cases en stories | skill `prd-interview` (afronding) | Opus, midden | `docs/project/prd.md` | PRD goedgekeurd |
| 3 | Backlog opstellen met stories | skill `backlog-from-prd` | Opus, midden | `docs/project/backlog.md` | Volgorde en omvang |
| 4 | Planning: wat tonen we in de eerstvolgende review? | `/start-ronde`, agent `planner` | Sonnet, midden | `docs/project/rondes/ronde-NN.md`, sectie "Demo-doel" | Is dit wat je wilt zien? |
| 5 | Gekozen stories uitwerken met acceptatiecriteria en test cases | agent `planner`, in `docs/project/backlog.md` | Sonnet, midden | Test cases per story in de backlog | Test cases kloppen |
| 6 | Stories bouwen, test-first (TDD) | `/bouw-story`, agents `test-writer` en `builder` | Sonnet, midden | commits op `main` met tests en code | Alleen bij vragen |
| 7 | Review en demo van de wijzigingen | `/review` (agent `reviewer`), `/demo` | Opus hoog, Sonnet laag | Review door de reviewer-agent, `docs/project/demos/ronde-NN.md` | Functionele review van de demo |
| 8 | Feedback verwerken (loopt door alle stappen) | zie "Feedback" hieronder | n.v.t. | `docs/project/feedback.md` | Verwerking per stap |

**Demo-doel (stap 4):** de planning zegt in gewone taal wat Ilian in de eerstvolgende review gaat zien en hoe hij het kan bekijken (bijvoorbeeld "de homepage met menu op telefoon en laptop, via deze link"). De demo in stap 7 wordt aan dit doel getoetst: is het gehaald, ja of nee, en waarom.

Na stap 7 begint een nieuwe ronde: terug naar stap 4 met de volgende stories. Verandert het doel? Dan terug naar stap 1 of 2.

## Feedback (stap 8, bij elke stap)
- Elke opmerking van Ilian over een tussenresultaat gaat meteen als regel in `docs/project/feedback.md`, met de stap waarop ze slaat.
- Aan het begin van de volgende stap leest Claude de open feedback en verwerkt die: aanpassen, of bewust niet doen met reden. Zo zie je altijd wat er met je opmerking gebeurde.
- Feedback over de werkwijze zelf komt in `docs/wow/wow-changelog.md` (via `/retro`).

## Bekende randvoorwaarden (uit de opdracht Eindjury 2026, bron: Projectdocument "Expectations Eindjury")
- Website is touchpoint 1 voor Horizon 2: minstens 4 uitgewerkte pagina's op desktop en 4 op mobiel, volledig menu, belangrijkste copy ingevuld, animaties en interacties waar relevant.
- Meerwaarde voor bezoekers in tijden van LLM's en AI-scraping; vertrekt vanuit value proposition en purpose van het merk.
- Horizon 2 wordt in het Engels gepresenteerd. Besloten in het interview: de site-inhoud is Nederlands.

## Beslissingen
- Werkwijze (WoW) staat in `docs/wow/`, projectdocumenten in `docs/project/`.
- Elke chat start vanuit de repo; chatgeheugen is nooit de bron van waarheid.

## Andere TODO's
- [ ] Logo en huisstijl in `brand/` zetten (Ilian maakt het logo)
- [ ] Kleur- en lettertype-tokens in `src/css/styles.css`
