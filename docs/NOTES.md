# Stand van zaken (lees dit eerst, niets anders)

Dit bestand is het startpunt van elke chat, op elk toestel. Het zegt waar we zijn en wat de volgende stap is.
Zegt Ilian "next step" of "volgende stap"? Voer dan het commando `/next` uit (`.claude/commands/next.md`).

## Nu
- **Huidige stap:** 7 review en demo, ronde 6, tussenstop T5. Review met Ilian op zo 27 dec. Ronde 5 is goedgekeurd (tag `mijlpaal-T4`).
- **Status (25 dec):** alles is gebouwd, gepusht en online. 2992 tests groen (plus 48 van de app). Niets is half af.
- **Site online:** https://iliankaicosta.github.io/hubo-website-rebranding/
- **Volgende actie:** wacht op Ilian: zijn test op een echte gsm en zijn antwoorden op de open vragen in `docs/project/demos/ronde-06.md`. Verwerk wat hij meldt. Na zijn akkoord in de review: tag `mijlpaal-T5`. Oefendagen op 29 en 31 dec.
- **Laatst gedaan (25 dec):** elke scan is een eigen project met een naam bij Mijn projecten, elk vlak heeft een breedte en hoogte, en een klein meetwiel bij elke maat (zie "Scans als projecten").
- **Daarvoor (24 dec):** na Ilians echte scan van zijn zolderkamer: knik in het dak, verf op de schuine vlakken, trap en matras, de bewerkstap "Klopt je kamer?" en een tweede scan voor dak en verdiep (zie "Zolderkamer scannen" en "Kamer aanpassen").
- **Daarvoor (23 dec):** de hulpknoppen op Mijn klusplan openen meteen het afspraakvenster. De afspraak is in de winkel die de bezoeker koos (besluit van Ilian), ook op Winkels en advies. Elke aangeraden expert kent het vakgebied van de klus en is beschikbaar in de gekozen winkel; "Advies per vakgebied" toont alleen die winkel.
- **Daarvoor (22 dec, Ilians feedback):** klusplanner op gsm (10 punten, zie `docs/project/feedback.md`): de kamer blijft even groot en alleen de knoppen en witruimte errond verdwijnen bij het scrollen, "Volgende" staat vast onderaan, elke stap start bovenaan, maten met een rolmeter zoals de iPhone-timer (vasthouden = per centimeter), geen half geladen pagina meer bij het wisselen van pagina, één niveaukeuze, gewone header, disclaimers alleen in de footer. Daarvoor: 3D-kamer: opties op gsm in een balk onderaan, eerst aantikken en dan pas slepen, geen flikkering meer bij een maatwijziging, en meubels komen terug op hun eigen plek als de kamer weer groter wordt. Daarvoor: na "Ik ga bestellen" meteen naar de bedankpagina; menu, zoeken, mandje en profiel zijn vier gelijke losse tegels met een grijze achtergrond; menu en footer hebben dezelfde tegels en iconen; een gekozen knop in de bestelwaarschuwing krijgt een vinkje.
- **Lees nu ook:** `docs/project/demos/ronde-06.md`. Alleen om iets op te zoeken: `docs/project/logboek.md` (wat er eerder gebouwd is en waar het zit), `docs/project/feedback.md`, `docs/project/storymap.md`.

### Nog open
- **HUBO-app met kamerscan (23 dec):** iPhone-app in `ios/` (uitleg: `ios/README.md`) met de hele website erin. "Scan mijn kamer" opent er een echte scan; die werkt op Ilians iPhone 15 Pro Max (bevestigd 23 dec, app openen via het icoon, niet via Xcode). De 3D-kamer neemt de echte vorm aan, met deuren, ramen en de herkende meubels op hun plek en maat. Vloer en prijs rekenen met de echte oppervlakte. De kamer hoort bij het plan, de meubels bij de scan (`room-shape.js`, `room-scanned.js`). Nog te testen met een echte scan: kloppen de meubels? Kleuren herkent Apple niet. **De app vervalt na 7 dagen (gratis account): zet ze kort voor de demo opnieuw op de iPhone.** Beslissen op 27 dec of de app in de demo komt. Aandachtspunten in de app: komen de maten na een scan niet aan, dan herlaadde iOS wellicht de pagina door te weinig geheugen (`WebsiteView.swift`); "Gebruik mijn locatie" werkt er waarschijnlijk niet.
- **Zolderkamer scannen (24 dec):** de app leest naast Apple's muren ook het ruwe LiDAR-oppervlak (`RoomMesh.swift`) en haalt er dakvlakken en één extra verdiep uit (`Roof.swift`). De site tekent ze (`roof`, `lofts`, `skylights` in `room-shape.js`). Gecontroleerd met Ilians echte scan (dat bestand blijft buiten de repo): twee dakvlakken links en rechts van de nok, rechts met een knik, verdiep, steile trap en matras worden gevonden. Een dakvlak met een knik is in `roof` een lijst van vlakken (het hoogste telt). **Tweede scan** ("Scan dak of verdiep erbij"): eigen scherm zonder RoomPlan, zelfde camera en dus zelfde coördinaten; gaat de app intussen naar de achtergrond, dan kan het niet meer. Nog te testen op de iPhone. Het verdiep in Ilians kamer is een open vide die je van beneden ziet (bevestigd 24 dec), dus één ruimte volstaat. Ilian moet de app opnieuw installeren en zijn kamer opnieuw scannen. Klopt het niet, dan stuurt hij "Deel de ruwe scan" (`kamerscan.json`) door; zet dat bestand niet in de repo. Kan nog niet: een dakkapel, meer dan één extra verdiep, een trapgat, gebogen vlakken.
- **Kamer aanpassen (24 dec):** na elke echte scan opent "Klopt je kamer?" (`room-editor.js`, tekening `room-draft.js`, regels `room-edit.js`): kale 3D-tekening, elke lengte, hoek in graden, helling, hoogte, deur, raam, dakraam en verdiep is te verbeteren. Later opnieuw via "Pas je kamer aan" (potlood op gsm). Klaar maakt een nieuwe kamer-id; gescande en eigen meubels blijven bij hun muur staan. Muren die niet aansluiten tekent de app dicht (`doubt`, `guessed`: stippellijn), dus opnieuw scannen hoeft niet.
- **Scans als projecten (25 dec):** elk profiel houdt een lijst van al zijn werk (`hubo-werk:<profiel>`, `loadWorks` in `plan-store.js`); `hubo-plan` en `hubo-draft` zijn alleen nog waar je nu aan bezig bent. Een scan wordt meteen bewaard als project (`k...`) en na "Klopt je kamer?" vraagt de site een naam (`name-project.js`), met een voorstel uit de gevonden meubels (`room-name.js`). Scan je opnieuw, dan kies je: nieuw project of de kamer vervangen. Eigen meubels horen bij één kamer (`room`); meubels van voor 25 dec tonen in elke kamer. Mijn projecten toont een tekening van de kamer, met "Wijzig de naam" en "Verwijder project". Ander werk (zonder scan) blijft nu ook staan als je een nieuwe klus begint. Alles staat op dat ene toestel: app en browser delen niets. Scan je zonder profiel, dan gaan die scans mee naar het eerste profiel dat je kiest.
- **Dakramen (25 dec):** Apple herkent de twee Velux-ramen in Ilians dak niet. De app zoekt ze nu zelf in het ruwe oppervlak (`Skylight.swift`): een gat in een dakvlak met de zijkanten van een kader erboven. Ramen naast elkaar krijgen dezelfde lengte als de bovenkant van één ervan niet gezien is. Gecontroleerd met zijn scan: twee ramen van ongeveer 0,75 op 1,09 m, ook met 40% minder metingen. Een kamer die al bewaard is, krijgt ze niet vanzelf: opnieuw scannen, of "+ Dakraam" in "Klopt je kamer?".
- **Maten per vlak (25 dec):** in "Klopt je kamer?" heeft elke muur, elk dakvlak, elke deur, elk raam en de hele kamer een breedte en hoogte (`setWallHeight`, `setSlopeLong`, `setSlopeWidth`, `setFloor` in `room-edit.js`). Een muur onder een schuin dak hoger maken kantelt dat dakvlak; de nok blijft. Reikt de muur tot de nok, dan gaat het hele dak mee. Onder een vlak plafond zijn alle muren even hoog. Het kleine wiel is `createTape` met `small` (per 5 cm, vasthouden: per cm); pijltjes omhoog en omlaag werken ook.
- **Verdiep voorbij de muur (24 dec, avond):** in Ilians kamer loopt het verdiep door boven de muur met de deur. De app ziet dat aan het dak dat daar doorloopt (`Roof.upstairs`) en stuurt een tweede stuk verdiep. De site geeft elk stuk verdiep buiten de muren eigen muren en dak (`upstairsOf` in `room-shape.js`) en opent de muur ertussen boven de planken; ook als je een verdiep met de hand groter maakt. **Draaipunt:** de 3D-kamer draait rond het gekozen meubel, zonder keuze rond het midden (`turnCentre`). **Ruwe scan delen** kan nu ook in "Klopt je kamer?", ook later: de app bewaart de laatste 10 scans op de iPhone (`ScanArchive.swift`), de kamer onthoudt het nummer (`raw`). Kamers van voor deze versie hebben die knop niet. De muren van het bovenstuk zitten niet in de richtprijs.
- **Wegwijzer (23 dec):** "Jouw route" toont per product een pijl, gang en rek, één zin, een geschatte afstand en een schuine kaart met de looplijn (`store-map.js`). Ze volgt de lijst, niet waar je echt staat. Idee, nog te beslissen door Ilian: in de iPhone-app een echte AR-pijl die meeloopt vanaf de ingang.
- **Gereedschap in de winkel (23 dec):** het gereedschap dat je bij je klusplan koos, staat nu ook op "Jouw route" en in de scanner. Plaats en (verzonnen) barcode staan in `tools-list.js`; huurgereedschap haal je af bij de verhuur (gang 10, rek F4). Gekozen gereedschap telt pas als "in je kar" na de scan (`picked` in `cart-store.js`). De kaartjes in `barcodes.pdf` bevatten nu ook het gereedschap.
- **Barcodescanner (23 dec):** "Scan dit product" op de looproute leest echte barcodes: in de app met Apple's lezer (zonder internet), in de browser met de camera (Safari krijgt een gratis lezer uit `src/vendor/barcode`). Een barcode is alleen een nummer: we herkennen de 14 producten uit `mockdata.json` en het gereedschap uit `tools-list.js`, waarvan de nummers verzonnen zijn. Kaartjes om te scannen: `docs/project/drukwerk/barcodes.pdf`. Een echt product koppel je door het te scannen en het juiste product te kiezen; dat onthoudt alleen dat toestel (app en Safari apart, `own-barcodes.js`). Vangnet: nummer typen of voorbeeldscan. Nog te testen op Ilians iPhone.
- **Echte gsm:** Ilian zag op 22 dec de online footer op zijn gsm. De rest is daar nog niet bevestigd: panelen, bestellen, mandje omhoog vegen op Mijn klusplan, de 3D-kamer en de camerascan. Safari is ook nog niet getest.
- **Klein, niet dringend:** op een liggende gsm staat "Start een project" in het menu pas na scrollen, en je ziet niet dat er meer komt.
- **Klein:** bij een voorbeeldklus kan het mandpaneel een ander aantal tonen ("1 van 1") dan de looproute ("1 van 5"). Een plan zonder niveau rekent materiaal als Gemiddeld en gereedschap als Beginner (vraag staat in de demo-notitie).
- **Open vragen aan Ilian:** (1) HUBO Vision-info: wat de bril doet, huurprijzen, naam expert (liefst vóór 21 dec). (2) Beantwoord 20 dec: "Gratis, in 2 minuten" staat niet in de hero en blijft weg. (3) Beantwoord 20 dec: werkt de camerascan niet op zijn gsm, dan mag een kleine gratis bibliotheek zonder build-stap erbij (pas na de gsm-controle). (4) Opgelost 20 dec: e-mailadres in `setup-runbook.md` vervangen door neutrale tekst (staat nog wel in de git-geschiedenis). (5) Wat komt er in de lege cel Sale/Cool van de storymap?

### Waar zit wat (veel gebruikt)
- Panelen onder de header: `holdPanel` in `src/js/dismiss-outside.js`; menu in `src/js/menu-panel.js`, zoeken in `src/js/header-search.js`.
- Mandje en bestellen: `src/js/cart-contents.js` (één berekening), `src/js/order.js`, `src/js/order-check.js`.
- 3D-kamer: `src/js/room-webgl.js` (tekenen), `room-furniture.js` (`fitLayout` en `keepWishes`: waar jij een meubel zette blijft bewaard), `room-press.js` (tikken of slepen), `room-fan.js` (opties), `room-fold.js` (op gsm: schermhoogte vastzetten in `--screen`, de kleinste per breedte blijft bewaard in sessionStorage, knoppen laten vervagen; het scrollen zelf doet de browser met `position: sticky`, dus geen script dat de scroll volgt), knoppen in de laag `.room-tools`.
- Maten: `src/js/size-tape.js` (rolmeter). De hoogte van de kamer op gsm: `--room-full` in `styles.css`.
- Laden van pagina's: klasse `loading` in de head, `src/js/show-page.js` en `warm-pages.js`. Krijgt een script een nieuwe import, zet het bestand dan ook in de lijst `modulepreload` van de pagina's; `tests/page-loading.test.js` zegt welke ontbreekt.
- Tokens in `:root` van `src/css/styles.css`: iconen van de pagina's `--icon-*`, grijze achtergrond `--scrim`, kaarten `--card-*`, doorschijnende lagen `--layer-*`.

### Werkafspraken die je makkelijk vergeet
- Na elke push: controleer of "Publish site" op GitHub gelukt is (`gh run list --workflow pages.yml --limit 1`) en of de online versie klopt. Op 22 dec mislukte dat door een hapering bij GitHub. Oplossing: een nieuwe publicatie met `gh workflow run pages.yml --ref main`, niet de oude herhalen.
- Zet nooit de video `10 design tips.mp4` op GitHub; voeg bestanden gericht toe (`git add src tests docs`).
- Geen Engelse tekst op de site. Eén rode hoofdknop per scherm.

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
