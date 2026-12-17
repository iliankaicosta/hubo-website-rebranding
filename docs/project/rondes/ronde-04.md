# Ronde 04: Van plan naar klusplan (tussenstop T3)

**Periode:** 2026-12-15 tot 2026-12-21 (klaar op 21 december)
**Doel in één zin:** De planner krijgt rechts een ruimte die live meebeweegt en eindigt in een echte pagina Mijn klusplan, die je terugvindt via Mijn projecten.
**Status:** Goedgekeurd door Ilian op 2026-12-15

## Demo-doel
In de review van 21 december loop je het verhaal van Emma af: klus beschrijven, maten schuiven en de muur zien meebewegen, je klusplan openen en het terugvinden in Mijn projecten.

**Zo bekijk je het**
- Online (ook op je gsm): https://iliankaicosta.github.io/hubo-website-rebranding/ (ververst na een push met groene tests)
- Lokaal: `python3 -m http.server -d src` en open http://localhost:8000

**Desktop (1280 px), ongeveer 3 minuten**
1. Kies rechtsboven **Emma**. De home groet haar bij naam en Sofie staat rechts naast het tekstvak.
2. Typ "ik wil mijn slaapkamermuur schilderen" en kies "Maak mijn plan". Kies bij je niveau **Beginner**.
3. Stap 2: sleep de breedte van 4,00 naar 5,00 m. De muur rechts wordt breder en het aantal m² verandert mee. De verfroller rolt. Probeer Vlak / Met textuur.
4. Maak de stappen af en kies "Bekijk mijn klusplan". Bovenaan staat de materiaallijst met prijs en vindplek, daaronder de ingeklapte stappen en "Doe het niet alleen".
5. Ga terug naar de planner, kies **Gevorderd** en open het plan opnieuw: je krijgt minder uitleg.
6. Open **Mijn projecten** in het menu: Emma's lopende en afgeronde klus. Wissel naar Karim: andere klussen.

**Gsm (390 px), ongeveer 2 minuten**
1. Open de online link: tekstvak en Sofie staan onder elkaar, niets schuift opzij.
2. Doe stap 2 met je duim: schuifje en muur blijven bruikbaar.
3. Open Mijn klusplan: de materiaallijst is leesbaar zonder opzij te scrollen.
4. Open `scan-proef.html` achter de online link, geef toestemming voor de camera en scan een barcode. Zeg ons: werkt het, kwam er een melding, welke gsm en browser?

**Wat je nog niet ziet**
- Animaties voor tegels en laminaat (T4). Die klussen tonen de ruimtetekening zonder animatie.
- Winkel en advies, QR-scherm in de winkel, looproute, vallende U (T4).
- Echte scanner in de flow en de nagebootste iPhone-scan (T5).
- Echt reserveren, bewaren of een echt account. De QR is een voorbeeld.
- De tekst en prijzen van HUBO Vision, zolang jij die niet levert (gele plaatshouder).

## Wat er al is (nagekeken in `src/`)
- Planner in de hero, stappen in de URL, niveaukeuze, schuifjes in meters (typen 0,5 tot 20 m, schuifje 0,5 tot 8 m), profielkeuze, drie adviseur-illustraties.
- **Er is geen ruimtetekening meer.** In `src/` bestaat geen tekening uit US-03.3. We bouwen ze eerst opnieuw, als basis van het animatiepaneel.
- `klusplan.html` is een plaatshouder. `mijn-projecten.html` bestaat niet. Menu "Mijn project" en profiellink "Mijn projecten" wijzen naar `klusplanner.html`.
- **De antwoorden van de planner worden nog niet bewaard** voor een andere pagina. Dat is nodig voor Mijn klusplan en voor "Hervat".
- De mockdata heeft producten, prijzen en vindplekken, maar geen klusstappen en vaste materiaalaantallen. Die moeten erbij of gaan meerekenen.

## Werkwijze
Rechtstreeks op `main`. Test eerst: de falende (rode) test krijgt een eigen commit, daarna de minimale code. Eén gedrag per commit. De agent `reviewer` kijkt vóór elke push. Vakwoorden: zie `docs/wow/woordenlijst.md`. "Pure functie" = rekenwerk zonder scherm, los te testen.

## Stories in bouwvolgorde
Omvang: klein is minder dan een halve dag, middel een halve tot een hele dag, groot meer dan een dag.

| # | Story | Omvang | Afhankelijk van | Model en effort |
| --- | --- | --- | --- | --- |
| 1 | US-03.10 deel 1 + rest van US-03.11: live ruimte met verfanimatie | groot | US-03.9 (klaar) | Sonnet, hoog |
| 2 | US-03.5: Mijn klusplan, met niveau | groot | US-03.9 (klaar); paneel uit 1 voor het eindbeeld | Sonnet, hoog |
| 3 | US-03.8: Mijn projecten | middel | US-03.7 (klaar), bewaarde antwoorden uit 2 | Sonnet, midden |
| 4 | Rest van US-02.3: Sofie in de hero en Emma begroeten | klein | US-03.7 (klaar) | Sonnet, laag |
| 5 | US-05.3: camerascan-proef | klein | geen; moet online staan vóór de review | Sonnet, midden |

### 1. Live ruimte met verfanimatie
- Aanpak: `src/js/panel.js` tekent de muur of vloer uit breedte en tweede maat (SVG, geen bibliotheek) en staat in de rechterkolom boven de adviseur. Daarna de verflaag uit het visuele plan: roller in 5 banen, 6 s, easing (zachte versnelling), schakelaar Vlak / Met textuur, standaard textuur.
- Rode tests: 4,00 naar 5,00 m verandert tekening en m²; tekstuitleg noemt de maten; muur heeft 5 banen, laminaat geen roller; schakelaar is een knop met `aria-pressed`; bij verminderde beweging alleen het eindbeeld.
- Reviewpunten die meegaan: grens "0,5 en 20 m" uit `MIN_CM`/`MAX_CM`; pijl-links bij een maat boven 8 m; schuifje bij leeg veld; `aria-live` op opmerking en ballon; `hashchange`-listener opruimen.

### 2. Mijn klusplan
- Aanpak: antwoorden bewaren in de browser, per profiel. `klusplan.html` volgt `wireframes/mijn-klusplan.html`: materiaallijst eerst, stappen in gesloten `details`, "Doe het niet alleen" met adviseur en gele plaatshouder voor HUBO Vision, voorbeeld-QR. Aantallen komen uit één pure functie bij `planner-logic.js`. Klusstappen komen in de mockdata.
- Niveau: Beginner krijgt per stap uitleg en een tip van de adviseur, Gemiddeld een korte uitleg, Gevorderd alleen de staptitels. Geen keuze telt als Beginner.
- Rode tests: TC-03.5.a tot d; grotere maat geeft meer verf of pakken; laminaat bevat ondervloer en plinten; lijst staat vóór de stappen; de drie niveaus geven elk hun uitleg; zonder bewaard plan een link naar de planner; plaatshouder bevat geen verzonnen prijs.
- Reviewpunt dat meegaat: knop "Bekijk mijn klusplan" groot genoeg voor het contrast.

### 3. Mijn projecten
- Aanpak: nieuwe pagina volgens `wireframes/mijn-projecten.html`. Menu-item heet "Mijn projecten" op alle pagina's en wijst, net als de profiellink, naar `mijn-projecten.html`. Status en stap per klus komen uit mockdata of uit het bewaarde plan.
- Rode tests: TC-03.8.a en b; wisselen van profiel toont andere klussen; zonder profiel een uitnodiging; "+ Nieuw project" opent de planner; TC-01.4.b, d en e passen bij de nieuwe link en naam.

### 4. Sofie in de hero en Emma begroeten
- Aanpak: in de begintoestand van de home tekstvak links en Sofie rechts (gsm: onder elkaar), volgens `wireframes/home.html`. De plaatshouder-afbeelding vervalt. Met een profiel staat er "Dag Emma" met de naam van dat profiel.
- Rode tests: illustratie van Sofie met alt-tekst staat in de hero; geen `hero-placeholder.svg` op de home; met profiel Emma staat haar naam er, zonder profiel geen naam; zonder JavaScript werkt het formulier nog.
- Reviewpunten die meegaan: `maxlength` op het tekstvak, `mockdata.json` één keer ophalen, test voor de link "Naar de inhoud".

### 5. Camerascan-proef
- Aanpak: losse pagina `scan-proef.html`, niet in het menu. Scanlogica is een pure functie, de camera een dun laagje erboven. Zonder camera of ondersteuning: melding en knop "Voorbeeldscan". Resultaat per toestel komt in `docs/NOTES.md`.
- Rode tests: TC-05.3.a tot c (met een testbarcode die in de testdata staat) en het controlecijfer van de EAN (het laatste cijfer van de barcode, dat de rest controleert).

### 6. Jouw kamer in 3D (toegevoegd op 2026-12-16, akkoord Ilian op de proef)
- US-03.12, zie backlog. Wordt gebouwd vóór story 5, op vraag van Ilian.

## Feedback uit de demo van T2, en waar die landt
| Feedback | Landt in |
| --- | --- |
| Ruimtetekening die live meebeweegt ontbreekt | Story 1 |
| Niveau wordt na stap 1 nergens gebruikt | Story 2 |
| Pagina Mijn projecten ontbreekt, menu wijst naar de planner | Story 3 |
| Sofie staat niet rechts, Emma wordt niet begroet | Story 4 |
| Terugknop van de browser op de home vanaf `#stap-1`; "Stap N van 4" staat op gsm onder het formulier | Samen bekijken in de review, niet vooraf bouwen |

## Niet in deze ronde (bewust)
- Tegel- en laminaatanimatie (T4), nagebootste iPhone-scan (T5).
- Oude links met maten in cm: zulke links bestaan nog niet.
- Extra trefwoorden en opkuis uit de review van US-02.4: de herkenning werkt voor de drie showcaseklussen.
- Klein opknapwerk naar T5 (US-01.5): lange CSS-regel van het schuifje, lettergrootte `.step-value`, lettergewicht 900, test op de reservelabels "Vraag 1/2", `aria-label` op de `aside`'s, header op 390 px. `ROOM_NAMES` en de blijvende hint alleen als we die regels toch aanraken.

## Wat vervalt eerst
1. Emma begroeten en daarna Sofie in de hero (story 4), naar T4.
2. "Hervat" op de exacte stap (story 3): opent dan de planner bij stap 1.
3. De verfanimatie met schakelaar (story 1): de live ruimtetekening blijft, de roller naar T4.
4. De camerascan-proef (story 5): naar de eerste dag van T4.
5. Nooit: Mijn klusplan, de live ruimtetekening en een werkende pagina Mijn projecten.

## Risico's
- **Twee grote stories in zes dagen.** We kijken op 18 december: staan story 1 en 2 er dan niet, dan passen we "Wat vervalt eerst" toe.
- **Camerascan op iPhone.** Safari heeft geen ingebouwde barcodelezer. De proef kan daar "werkt niet" opleveren; dat is ook een bruikbaar resultaat (zie vraag 3).
- **Aantallen die niet kloppen.** De mockdata heeft vaste aantallen, de planner rekent met maten. Daarom één rekenfunctie en tests met twee verschillende maten.
- **Beperkte reviewtijd.** Jij hebt 1 tot 2 uur per dag, niet dagelijks. We bouwen door en bundelen de vragen in één review op 21 december.
- **HUBO Vision-info ontbreekt.** Blokkeert niets, maar er blijft een gele plaatshouder zichtbaar.

## Administratie bij akkoord (uitgevoerd op 2026-12-15)
- `backlog.md`: US-03.3 staat op "Idee" terwijl NOTES goedgekeurd zegt en de tekening niet meer bestaat (voorstel: "Bezig", komt terug in story 1). Ook verouderd: US-03.2 en US-02.3 ("Idee", grotendeels gebouwd), US-03.5 en US-05.3 ("Idee, nog niet gepland", nu T3) en de overzichtstabel per UC.
- `storymap.md` en `storymap.html`: gebouwde kaarten staan nog op "te bouwen".
- `feedback.md`: reviewpunten van ronde 2 staan nog "Open" terwijl ze bij US-03.7 en US-03.9 zijn verwerkt.
- `docs/NOTES.md`: volgende actie, open vragen en de opmerking dat 4418e31 nog niet gereviewd is (de reviewpunten staan al in `feedback.md`); de stappentabel noemt nog branches en PR's.

## Open vragen aan Ilian
1. **HUBO Vision:** kun je vóór 21 december leveren wat de bril doet, de huurprijzen en de naam van de expert? Zo niet, dan blijft de gele plaatshouder staan.
2. **"Gratis, in 2 minuten":** mag die zin in de hero als we Sofie ernaast zetten? Zonder antwoord laten we hem weg, want Claude heeft hem bedacht.
3. **Camerascan:** als de proef niet werkt op jouw gsm, mogen we een kleine gratis bibliotheek (kant-en-klare code van anderen, zonder build-stap) toevoegen? Zonder antwoord houden we het op "Voorbeeldscan".

## Resultaat (invullen na afloop)
- Gebouwd: alle vijf de stories, plus de kamer in 3D (US-03.12). Goedgekeurd door Ilian op 2026-12-17, tag `mijlpaal-T3`.
- Niet gehaald en waarom: de camerascan-proef is nog niet op een echte gsm getest; HUBO Vision-info is nog niet aangeleverd.
- Teststatus: 931 groen, 0 rood
- Demo: `docs/project/demos/ronde-04.md`
