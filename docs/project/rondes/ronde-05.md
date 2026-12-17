# Ronde 05: Naar de winkel, en een volledig menu (tussenstop T4)

**Periode:** 2026-12-17 tot 2026-12-23. Voorstel voor de review: **woensdag 23 december**, met donderdag 24 december (T4 in de storymap) als uitloop.
**Doel in één zin:** Elk menu-item leidt naar een echte pagina, je neemt je klusplan op je gsm mee naar de winkel, en ook laminaat en tegels bewegen in de 3D-kamer.
**Status:** Goedgekeurd door Ilian op 2026-12-17. HUBO Vision-blok blijft weg zolang er geen tekst is.

## Demo-doel
In de review van 23 december klik je het hele menu door zonder "komt eraan" te zien. Daarna loop je met Emma van haar klusplan naar de winkel.

**Zo bekijk je het**
- Online (ook op je gsm): https://iliankaicosta.github.io/hubo-website-rebranding/ (ververst na een push met groene tests)
- Lokaal: `python3 -m http.server -d src` en open http://localhost:8000
- Gebruik een privévenster, dan staan er geen antwoorden van het oefenen in.

**Desktop (1280 px), ongeveer 3 minuten**
1. Kies **Emma** en open **Winkels en advies**. Sofie staat bovenaan, omdat zij bij Emma's klus past. Maak een afspraak: moment kiezen, wel of niet je plan delen, bevestiging (concept).
2. Wissel naar **Jeroen**, ga naar stap 2 van zijn klus: de planken worden rij per rij gelegd.
3. Wissel naar **Karim**, ga naar stap 2: de tegels komen rij per rij op de muur.
4. Open **Producten** en filter op een klus: materiaal met voorbeeldprijs, voorraad en vindplek.
5. Open **Inspiratie en uitleg**, lees een stappenplan en kies "Start deze klus".

**Gsm (390 px), ongeveer 2 minuten**
1. Scan de QR-code op Emma's klusplan op je laptop (of tik op "Toon in de winkel"). Je plan opent. "Deel mijn maten" staat uit. Tik op "Roep een expert" (concept).
2. Tik op "Start mijn looproute": producten op volgorde van gang en rek, het volgende product groot bovenaan.
3. Open Winkels en advies, Producten en Inspiratie: alles past zonder opzij te scrollen.

**Wat dit betekent voor de jury**
- Desktop: ruim meer dan 4 uitgewerkte pagina's, volledig menu, copy ingevuld, animaties voor de drie klussen.
- Gsm: de gewone pagina's werken, plus 2 van de 4 winkelschermen (QR en looproute). De andere 2 (scan en "in je kar") volgen in T5.

**Wat je nog niet ziet**
- Scannen in de winkel, "4 van 12 in je kar", de nagebootste iPhone-scan, de grote toegankelijkheidscontrole (T5).
- Echte afspraken, een echte expert, winkelmandje, video's.
- De vallende U (zie "Wat vervalt eerst").

## Wat er al is (nagekeken in `src/`)
- `winkel.html` heeft alleen een titel en "Deze pagina komt binnenkort".
- `producten.html` en `inspiratie.html` zijn "komt eraan"-pagina's.
- De mockdata (voorbeeldgegevens) heeft al 14 producten met prijs, voorraad, gang en rek, 2 winkels, 3 adviseurs met illustratie en 4 klussen met uitgeschreven stappen. Producten en Inspiratie kunnen daaruit gevuld worden.
- De QR-code op Mijn klusplan is een plaatje dat nergens naartoe gaat. Er is nog geen winkelscherm voor de gsm.
- De 3D-kamer kent al een muur en een vloer. Alleen de verf beweegt; de pauzeknop bestaat al.

## Werkwijze
Zoals in ronde 4: rechtstreeks op `main`, eerst een falende (rode) test in een eigen commit, dan de minimale code. De agent `reviewer` kijkt vóór elke push. Vakwoorden: `docs/wow/woordenlijst.md`. Het uiterlijk volgt `wireframes/winkel-advies.html`, `wireframes/mobiel-winkel.html` en `visueel-plan.html`.

## Stories in bouwvolgorde
Vijf blokken. Na elk blok is de site te tonen. Omvang is ten opzichte van elkaar: klein, middel, groot.

| # | Story | Omvang | Afhankelijk van | Model en effort |
| --- | --- | --- | --- | --- |
| 1 | US-04.1: Winkels en advies | groot | profielen (klaar) | Sonnet, hoog |
| 2 | US-05.1 + US-05.2: QR-plan en looproute | groot | Mijn klusplan (klaar) | Sonnet, hoog |
| 3 | Rest van US-03.10: laminaat en tegels in 3D | middel | 3D-kamer (klaar) | Sonnet, hoog |
| 4 | US-02.5 (nieuw): Producten | klein | mockdata (klaar) | Sonnet, midden |
| 5 | US-02.2, verruimd: Inspiratie en uitleg | klein | mockdata (klaar) | Sonnet, midden |

### 1. Winkels en advies
- Aanpak: `winkel.html` volgens het wireframe. Winkelkeuze uit de twee voorbeeldwinkels met adres, uren en een getekende kaart. Drie adviseurs, die van jouw klus eerst. Afspraak in 3 stappen als venster over de pagina. Onderaan een korte, vaste lijst van 3 vakmensen, gemarkeerd als voorbeeld (klein stukje van US-04.2).
- Rode tests: TC-04.1.a tot c; met Karim staat Amina bovenaan; zonder "Ja, deel mijn plan" zegt de bevestiging dat het plan niet gedeeld is; het venster werkt met toetsenbord en sluit met Escape.

### 2. QR-plan en looproute
- Aanpak: nieuwe pagina voor de gsm, `in-de-winkel.html`, met twee schermen: plan tonen en looproute. De QR-code wordt per profiel een vast plaatje dat naar deze pagina op de online site wijst. Op de gsm zelf is er ook een gewone knop vanuit Mijn klusplan. Sorteren op gang en rek is een pure functie (rekenwerk zonder scherm, los te testen).
- Rode tests: TC-05.1.a tot c; TC-05.2.a en b; gang 10 komt na gang 9; een product met voorraad 0 toont "Niet op voorraad" en "Vraag hulp"; zonder bewaard plan toont de pagina het voorbeeldplan van het profiel.

### 3. Laminaat en tegels in de 3D-kamer
- Aanpak: dezelfde opzet als de verf. Laminaat: planken met nerf, rij per rij op de vloer. Tegels: rij per rij op de achtermuur, met voegen en glans. Zoals goedgekeurd in het visuele plan. **Geen schakelaar Vlak / Met textuur**; verf blijft altijd vlak. Mijn klusplan toont het eindbeeld.
- Rode tests: TC-03.10.a en b voor beide klussen; laminaat beweegt op de vloer, tegels op de muur; geen roller bij deze klussen; de pauzeknop werkt; wisselen van klus laat geen resten achter.
- TC-03.10.c (schakelaar op Vlak) vervalt in de backlog, na jouw feedback van 16 december.

### 4. Producten
- Nieuwe story. **Als** ervaren klusser **wil ik** per klus zien welk materiaal er is en waar het ligt, **zodat ik** snel weet wat ik nodig heb.
- Aanpak: één pagina met productkaarten uit de mockdata en filterknoppen per klus. Per kaart naam, "voorbeeldprijs", voorraad, gang en rek. Onder elke klus "Maak mijn plan". Geen productpagina, geen mandje, geen echt zoeken.
- Rode tests: alle 14 producten staan er; filter "Laminaat" toont alleen het laminaatmateriaal; een bezoeker leest dat prijzen en voorraad voorbeelden zijn; TC-01.4.c geldt niet meer voor deze pagina.

### 5. Inspiratie en uitleg
- Aanpak: we halen US-02.2 naar voren uit de rij Cool en zetten het op `inspiratie.html`. Vier klussen als kaart met duur, niveau, ingeklapte stappen (die tekst bestaat al) en "Start deze klus". Geen video's, geen rij op de home.
- Rode tests: TC-02.2.a en b, op deze pagina; "Start deze klus" wint van de klus van het actieve profiel; TC-01.4.c geldt niet meer voor deze pagina.

## Nog open na ronde 4, en waar dat landt
| Open punt (storymap en demo) | Landt in |
| --- | --- |
| Winkel en advies ontbreekt | Story 1 |
| QR en looproute ontbreken; de QR "werkt nog niet" | Story 2 |
| Laminaat en tegels bewegen niet | Story 3 |
| Producten en Inspiratie zijn leeg | Story 4 en 5 |
| Verf vlak, geen schakelaar | Blijft zo, ook bij het bouwen van story 3 |
| Consult 11 december: website en winkel dichter bij elkaar, persoonlijker | Story 1 en 2: dezelfde adviseur, hetzelfde plan |

## Niet in deze ronde (bewust)
- US-05.4 scanner, US-05.5 "in je kar", nagebootste iPhone-scan en US-01.5 toegankelijkheid: T5.
- Open opkuispunten uit de reviews van ronde 4: samen met US-01.5 in T5.
- US-03.4 en US-03.6 (Cool), en de rest van US-04.2.
- Productpagina, winkelmandje, video's en een rij voorbeeldprojecten op de home.

## Wat vervalt eerst
**US-01.7, de vallende U, past hier eerlijk gezegd niet vast in.** Ze stond in T4, maar deze ronde is al vol en de jury krijgt met story 3 al duidelijke animaties. We bouwen ze alleen als alles hieronder af is, anders gaat ze naar T5 of de buffer van 28 tot 31 december.

Wordt het verder krap, dan in deze volgorde:
1. De vallende U (US-01.7).
2. De vakmensenlijst in story 1: terug naar Cool.
3. Inspiratie (story 5) wordt alleen vier kaarten met "Start deze klus", zonder stappen.
4. Producten (story 4) wordt een lijst zonder filterknoppen.
5. De tegelanimatie (helft van story 3): naar T5. Laminaat blijft.
6. Nooit: de winkelpagina met afspraak, QR-plan en looproute.

## Risico's
- **Veel voor één ronde, in de kerstvakantie.** Jij hebt 1 tot 2 uur per dag. Staan story 1 en 2 er zondag 20 december niet, dan passen we "Wat vervalt eerst" toe. 27 december (T5) volgt kort na de review.
- **De QR neemt je antwoorden niet mee.** Zonder backend (server die gegevens bewaart) staat een plan alleen in de browser waar je het maakte. Na het scannen zie je daarom het voorbeeldplan van het profiel, niet de maten die je net op je laptop invulde.
- **Amina werkt in de mockdata in de andere voorbeeldwinkel.** Bij Karim moet de winkelkeuze meegaan met zijn adviseur, anders klopt de afspraak niet.
- **Textuur op iPhone.** Safari tekent sommige effecten anders. Bekijk story 3 ook op een echte gsm.
- **Geloofwaardige maar verzonnen gegevens.** Winkels, vakmensen, prijzen en voorraad blijven herkenbaar als voorbeeld. We verzinnen geen feiten over HUBO.

## Administratie bij akkoord
- `backlog.md`: US-02.5 toevoegen, US-02.2 verruimen en naar T4, TC-01.4.c en TC-03.10.c aanpassen.
- `storymap.md` en `storymap.html`: ronde 4 goedgekeurd, Producten en Inspiratie in T4, vallende U als "vervalt eerst".
- `docs/NOTES.md`: huidige stap en volgende actie naar ronde 5.

## Open vragen aan Ilian
1. **HUBO Vision:** het wireframe van de winkelpagina heeft een blok over de bril. Heb je de tekst al? Zonder antwoord laten we dat blok weg, zodat de jury geen gele plaatshouder ziet.
2. **Camerascan:** kun je deze week `scan-proef.html` (achter de online link) op je gsm proberen? Dat bepaalt hoe we de scanner in T5 bouwen. Deze ronde wacht er niet op.

## Resultaat (invullen na afloop)
- Gebouwd: alle vijf stories. US-04.1 Winkels en advies. US-05.1 + US-05.2 QR-plan en looproute (`in-de-winkel.html`). Rest van US-03.10: laminaat en tegels in 3D. US-02.5 Producten. US-02.2 verruimd: Inspiratie en uitleg. Gereviewd en gepusht naar `main`.
- Niet gehaald en waarom: US-01.7, de vallende U. De ronde was vol, dus die gaat naar T5 of de buffer. De scanner, "in je kar", de iPhone-scan en de toegankelijkheidscontrole stonden al in T5.
- Open na de demo: de QR neemt antwoorden niet mee, de kaart "Wandrek ophangen" is leeg, de filterknoppen zijn rond, en animaties en QR zijn nog niet op een echte gsm getest.
- Teststatus: 1084 groen, 0 rood.
- Demo: `docs/project/demos/ronde-05.md`
- Na de demo, in dezelfde ronde (designronde): nieuw design op de hele site, productfoto's, sfeerfoto's en echte foto's van de experten. 1164 tests groen.
- **Functioneel akkoord van Ilian op 2026-12-17.** Tag `mijlpaal-T4`.
