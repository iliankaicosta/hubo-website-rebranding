# Ronde 06: Scannen, in je kar en klaar voor de jury (tussenstop T5, laatste ronde)

**Periode:** 2026-12-17 tot 2026-12-27. Review op **zondag 27 december**, daarna buffer en oefenen tot 1 januari.
**Doel in één zin:** Het hele verhaal werkt, van de home tot "alles in je kar", en we kunnen het zonder haperen aan de jury tonen.
**Status:** Goedgekeurd door Ilian op 2026-12-17. Scanproef werkt niet op zijn gsm: "Voorbeeldscan" wordt de vaste weg, geen bibliotheek erbij.

## Demo-doel
In de review van 27 december doe je de jurydemo één keer van begin tot eind, met Emma.

**Zo bekijk je het**
- Online (ook op je gsm): https://iliankaicosta.github.io/hubo-website-rebranding/
- Lokaal: `python3 -m http.server -d src` en open http://localhost:8000
- Gebruik een privévenster, dan staan er geen antwoorden van het oefenen in.

**Laptop, ongeveer 2 minuten**
1. Start op de home, beschrijf Emma's klus en open de planner.
2. Kies bij de maten "Scan met iPhone (demo)": QR, scanbeeld, gevonden maten. Stel één maat bij.
3. Open Mijn klusplan.

**Gsm, ongeveer 2 minuten**

4. Tik op "Toon in de winkel" en daarna op "Start mijn looproute".
5. Scan een product: eerst een verkeerd ("Klopt niet"), dan het juiste ("Klopt met je plan"). Bevestig.
6. Zie de teller oplopen ("2 van 5 in je kar"). Na het laatste product: "Reken mijn lijst af" (concept, je betaalt niets).

Werkt de camera niet, dan doe je stap 5 met de knop "Voorbeeldscan".

## Wat er al is
- De proef heeft al scanlogica (`scan-logic.js`) en een knop "Voorbeeldscan". Story 1 bouwt daarop.
- De looproute staat in `in-de-winkel.html`. Story 2 bouwt daarop.
- Er is al een nagebootste kamerscan (`room-scan.js`). Story 3 is daarom klein.

## Stories in bouwvolgorde
Zelfde werkwijze: eerst een rode test (een test die nog faalt) in een eigen commit, dan de code, en de agent `reviewer` vóór elke push. Vakwoorden: `docs/wow/woordenlijst.md`.

| # | Story | Omvang | Af tegen | Rode tests | Model en effort |
| --- | --- | --- | --- | --- | --- |
| 1 | US-05.4: scanner in de winkel | groot | zo 20 dec | TC-05.4.a tot c; geen camera of geen barcodelezer geeft "Voorbeeldscan"; "Twijfel? Vraag de expert" staat er altijd | Sonnet, hoog |
| 2 | US-05.5: in je kar (na 1) | middel | di 22 dec | TC-05.5.a tot c; de teller blijft staan na herladen en is per profiel apart; na het laatste product kun je de route opnieuw starten | Sonnet, hoog |
| 3 | Rest van US-03.11: nagebootste iPhone-scan | klein | wo 23 dec | TC-03.11.c; er staat duidelijk "demo"; ingevulde maten worden niet overschreven zonder te vragen; bij verminderde beweging geen animatie | Sonnet, midden |
| 4 | US-01.5: toegankelijkheid (na 1-3, dan vallen de nieuwe schermen mee) | middel | za 26 dec | TC-01.5.a tot f op alle pagina's; rand van de filters haalt genoeg contrast; focus blijft goed na "Volgend product" | Sonnet, hoog |
| 5 | Open reviewpunten | klein | za 26 dec | zie hieronder; alleen testen waar gedrag verandert | Sonnet, midden |

**Story 5 bevat alleen dit:**
1. Poster op de home kleiner dan 470 KB, en breedte en hoogte bij Sofies foto. TC-02.10.c past mee aan.
2. Bronvermelding van de foto's: expertfoto's als de bron dat vraagt, en Unsplash ook op de home.
3. Zwakke tests sterker: TC-02.8.c en d moeten de pagina echt opbouwen in plaats van de broncode te lezen.
4. Ongebruikte CSS (`hero-room`), oude adviseur-tekeningen en `qr-voorbeeld.svg` weg.
5. Geen Kerstmis of andere feestdag kiesbaar bij "Maak een afspraak".
6. Administratie: statussen van oude stories die nog "In review" staan nalopen. Goedgekeurd en af wordt "Klaar"; een story met een open vinkje benoemen we apart. Storymap bijwerken.

## Wijziging van 2026-12-18 (akkoord Ilian)
Na de eerste stories kwam er nieuwe feedback over de planner en de home (zie `feedback.md`, 18 december). Story 3 (extra iPhone-scan) en delen van story 5 (opruimen) vallen weg ten gunste van deze blokken, in deze volgorde:

| Blok | Wat | Omvang |
| --- | --- | --- |
| A | Gsm: voordelen onder de hero kleiner en naast elkaar; planner-indeling zodat het paneel de 3D-kamer niet bedekt | klein tot middel |
| B | Home: "Begin bij een kleur" vervangen door voorbeeldprojecten die je met het klusplan uitvoert | middel |
| C | Kleurkiezer: pop-up met scrollbare lijst (naam en code), vijf snelkeuzes blijven | middel |
| D | Plan per niveau (Beginner, Gemiddeld, Gevorderd): andere tijd en ander materiaal | middel tot groot |
| E | Adviseur prominenter, met tips voor jouw klus in de pop-up | groot |
| F | Besparing op het einde van Mijn klusplan (voorbeeldcijfers, duidelijk als voorbeeld) | middel |
| G | Toegankelijkheid (US-01.5) en controle op gsm | middel |

Vervalt eerst: F, dan E, dan D. G blijft.

## Wijziging van 2026-12-19 (akkoord Ilian, feedback op de demo)
Zes kleine stories, gebouwd in deze volgorde: US-03.20 (niveauregel weg), US-03.19 ("Iets anders"), US-03.17 (visgraat), US-03.18 (wandrek in de kamer), US-02.12 (poster op de gezichten), US-05.6 (kar-paneel als lijst, scannen alleen op gsm). De realistische kamer met meubels (punt 6) is buiten deze ronde tot Ilian de omvang kiest.

## Wijziging van 2026-12-19, deel 2 (akkoord Ilian)
Na punt 1 tot 7 (zie hierboven) kwamen er drie grotere stories bij, in deze volgorde: US-05.7 (plattegrond met je locatie), US-03.21 (kamer 360 graden) en US-03.22 (Mijn projecten uitgewerkt). Het menu-breekpunt is al gebouwd (US-01.8). De realistische kamer met meubels blijft buiten deze ronde.

## Wijziging van 2026-12-19, deel 3 (akkoord Ilian)
Vijf stories bij de feedback van die dag, in deze volgorde: US-04.3 (winkelkaart met alle 160 echte winkels van hubo.be, OpenStreetMap met Leaflet), US-04.4 (specialisten per winkel), US-03.23 (gereedschap en werkmateriaal met huren en lenen), US-03.24 (Mijn projecten en klusplan gelijk, foto klikbaar), US-02.13 (adviseur met warme, visuele tips en wachttijdtips).

## Feedback uit de vorige demo die hier is verwerkt
- Alles wat naar T5 was doorgeschoven: scanner, "in je kar", iPhone-scan, toegankelijkheid.
- De reviewpunten van de designronde (poster, foto's, tests, CSS): story 5.
- Andere open punten in `feedback.md` die je in de demo niet merkt, blijven bewust liggen.

## Niet in deze ronde (bewust)
- QR die je ingevulde antwoorden meeneemt (vraagt meer dan een schoolprototype nodig heeft).
- US-03.4, US-03.6 en de rest van US-04.2 (rij Cool).
- HUBO Vision zolang er geen tekst is, en alles uit de rij Straf.
- **US-01.7, de vallende U:** alleen als story 1 tot 5 op 26 december af zijn.

## Wat vervalt eerst
1. De vallende U.
2. Story 5, punt 3 en 4 (tests en opruimen).
3. Story 3: we houden de bestaande "Scan mijn kamer (demo)" zoals ze is.
4. Story 1: geen echte camera, alleen "Voorbeeldscan".
5. Story 2: geen bewaren na herladen, alleen de teller.
6. Nooit: scannen met bevestigen, "in je kar", en de controle van toetsenbord en gsm-breedte.

## Buffer en oefenen
| Dag | Wat |
| --- | --- |
| do 24 en vr 25 dec | Kerst. Niets gepland voor jou. |
| zo 27 dec | Review. Bij akkoord tag `mijlpaal-T5`. |
| ma 28 dec | Fouten uit de review herstellen. |
| di 29 dec | **Oefenen 1:** de hele jurydemo, in het Engels, met je echte laptop en gsm, en met een timer. Noteer waar je hapert. |
| wo 30 dec | Laatste fixes. Vanaf 's avonds verandert er niets meer aan de site. Maak een schermopname als reserve voor als de wifi uitvalt. |
| do 31 dec | **Oefenen 2:** nog één keer, liefst voor iemand die de site niet kent. |
| vr 1 jan | Deadline. Niets gepland. |

## Risico's
- **Camerascan op de iPhone.** Safari heeft geen ingebouwde barcodelezer. Daarom is "Voorbeeldscan" een volwaardige weg en geen noodknop.
- **Jij hebt 1 tot 2 uur per dag, in de kerstvakantie.** Er is één reviewmoment (27 dec). Staan story 1 en 2 er niet op 22 december, dan passen we "Wat vervalt eerst" toe.
- **Nooit op echte toestellen bekeken:** animaties en QR. Daarom gebeurt oefenen 1 op je eigen gsm.

## Open vragen aan Ilian
1. Van welke site komen de drie expertfoto's? Dan weten we of er een bronvermelding bij moet.
2. Heb je `scan-proef.html` al op je gsm geprobeerd, en welke gsm is het? Zonder antwoord bouwen we met "Voorbeeldscan" als vaste weg en wordt er geen bibliotheek toegevoegd.

## Resultaat (invullen na afloop)
- Gebouwd:
- Niet gehaald en waarom:
- Teststatus:
- Demo: `docs/project/demos/ronde-06.md`
