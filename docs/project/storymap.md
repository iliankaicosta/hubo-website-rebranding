# Storymap en projectplan tot 1 januari 2027

Dit is ons gezamenlijke plan. De **backlog** (`backlog.md`) bevat de details per story, de **rondeplannen** (`rondes/`) de aanpak per ronde. Dit bestand is het overzicht: wat bouwen we in welke volgorde, en wat kun je na elke mijlpaal tonen.
Bijwerken: na elke ronde zet Claude de status hieronder bij (`[x]` klaar, `[~]` bezig, `[ ]` nog niet) en noteert de datum.

**Opgesteld:** 2026-12-13 · **Einddatum:** 2027-01-01 (19 dagen) · **Eigenaar:** Ilian

## Het principe: de site is altijd te presenteren
We bouwen niet pagina na pagina af, maar in mijlpalen. Na elke mijlpaal is de hele site bruikbaar en netjes, ook als je daarna stopt. Dat lukt met vier afspraken (de "Definition of presentable"):

1. **`main` is altijd de presentatieversie.** Een mijlpaal gaat pas naar `main` als alle tests groen zijn en Ilian akkoord geeft.
2. **Altijd een online link** (GitHub Pages, https). Zo kun je overal tonen, ook op je gsm, en de camerascan heeft https nodig.
3. **Geen kapotte plekken.** Elk menu-item leidt naar een nette pagina. Is een pagina nog niet gebouwd, dan toont ze in HUBO-stijl "Dit deel van de demo komt eraan" met een link terug. Nooit een lege pagina of `href="#"`.
4. **Elke mijlpaal werkt op desktop (1280 px) én mobiel (390 px)** en heeft een korte demo-notitie in `demos/` met de route om te tonen.

## De storymap
Bovenaan de **route van de bezoeker** (van links naar rechts). Elke rij eronder is een **mijlpaal**: een stukje site dat je kunt tonen. Hoe lager de rij, hoe later. Een cel zegt wat er in die kolom bij komt.

| Mijlpaal | Basis en huisstijl | Ontdekken (home) | Project uitwerken (klusplanner) | Mijn klusplan | Winkel en advies | In de winkel (mobiel) |
| --- | --- | --- | --- | --- | --- | --- |
| **M0 Fundament** (klaar) | US-01.1 tokens, US-01.2 menu en footer | US-02.1 hero, ingangen, zoekbalk als vorm | plaatshouder | n.v.t. | plaatshouder | n.v.t. |
| **M1 Online en netjes** | online link, review-punten ronde 1, "komt eraan"-pagina's | echte hero-beeld (plaatshouder tot akkoord) | n.v.t. | n.v.t. | n.v.t. | n.v.t. |
| **M2 Start een project** | | US-02.2 voorbeeldprojecten | US-03.2 stappen en maten, US-03.3 live ruimte | n.v.t. | n.v.t. | n.v.t. |
| **M3 Jouw klusplan** | | | US-03.4 plan groeit blok per blok | US-03.5 materiaal, stappen, prijs, QR, knoppen | n.v.t. | US-05.3 camerascan-proef |
| **M4 Samen met je winkel** | | | | | US-04.1 winkel en adviseurs, US-04.2 vakmensen (eerste die vervalt) | US-05.1 plan tonen via QR, US-05.2 looproute |
| **M5 Scannen en afronden** | echte beelden, toegankelijkheidscontrole, bijschaven | | | | | US-05.4 scanner controleert keuze, US-05.5 bevestiging en voortgang |
| **Buffer en oplevering** | niets nieuws, alleen herstellen en oefenen | | | | | |

**Later, bewust niet nu:** pagina "Inspiratie en uitleg", zoekresultaten en AI-zoekbalk, productpagina en mandje, account en bewaren, Engelse versie, medewerkersscherm. Foto-upload en LiDAR: later (besloten op 2026-12-13).

## Tijdlijn
Elke mijlpaal is een ronde (één branch, één PR, zie `CLAUDE.md`). Datums zijn streefdata; de middenperiode valt in de kerstvakantie, dus ik reken daar met minder tempo.

| Mijlpaal | Klaar op | Ronde | Jij ziet |
| --- | --- | --- | --- |
| M0 Fundament | 2026-12-13 | 1 | Home met huisstijl, menu en footer |
| M1 Online en netjes | 2026-12-15 | 1b (voorwerk) | Dezelfde site, nu via een link op je gsm; geen kapotte plekken |
| M2 Start een project | 2026-12-18 | 2 | Kies een project, vul maten in, zie je ruimte meetekenen |
| M3 Jouw klusplan | 2026-12-22 | 3 | Je plan groeit en je krijgt een klusplan met prijs en QR; camerascan getest |
| M4 Samen met je winkel | 2026-12-27 | 4 | Winkel en adviseurs; op je gsm: QR tonen en looproute |
| M5 Scannen en afronden | 2026-12-30 | 5 | Scan controleert je product, bevestiging, echte beelden, alles afgewerkt |
| Buffer en oplevering | 2026-12-31 en 2027-01-01 | n.v.t. | Herstellen, jury-demo oefenen, oplevering |

### Wat je na elke mijlpaal in twee minuten toont
- **M1:** open de link op je gsm, klik het hele menu door. Alles werkt of toont "komt eraan".
- **M2:** home, klik "Maak er mijn plan van", vul 300 x 400 cm in, wijzig naar 500 x 400 en zie de ruimte veranderen. Typ een foute maat en zie de uitleg.
- **M3:** doorloop de vier stappen, zie het plan groeien, open "Mijn klusplan" met materiaal, richtprijs en QR. Open op je gsm de scanproef.
- **M4:** open de winkelpagina, maak een afspraak (concept). Op je gsm: toon de QR van je plan en volg de looproute.
- **M5:** het volledige verhaal van home tot "4 van 12 in je kar", op desktop en gsm, zonder haperingen.

### Klaar als (per mijlpaal)
- M1: online link werkt; geen `href="#"` meer; review-punten ronde 1 verwerkt; tests groen.
- M2: TC-03.2.a-c, TC-03.3.a-c en TC-02.2.a-b groen; demo-notitie `ronde-02.md`.
- M3: TC-03.4.a-c, TC-03.5.a-d en TC-05.3.a-c groen; resultaat van de scanproef in `NOTES.md`.
- M4: TC-04.1.a-c, TC-05.1.a-c en TC-05.2.a-b groen; (TC-04.2 als er tijd was).
- M5: TC-05.4.a-c en TC-05.5.a-c groen; minstens 4 pagina's op desktop en 4 schermen op mobiel uitgewerkt (zie hieronder).
- Elke mijlpaal: PR beoordeeld door de reviewer, Ilian akkoord, nieuwe feedback in `feedback.md`.

## Het minimum voor de Eindjury
Dit moet er op 1 januari zijn, wat er ook gebeurt (PRD §3):

| Desktop (4 pagina's) | Mobiel (4 schermen) |
| --- | --- |
| Home (M0 en M2) | QR van het klusplan (M4) |
| Klusplanner met live ruimte (M2) | Looproute en rek per product (M4) |
| Mijn klusplan (M3) | Barcodescan controleert keuze (M5) |
| Winkel, advies en vakmensen (M4) | Bevestiging en voortgang (M5) |

Plus: volledig menu, sticky knop "Start een project", belangrijkste copy, animaties die uit kunnen, huisstijl uit het brandbook.

## Wat vervalt eerst als de tijd krap wordt
Van eerst naar laatst. Het minimum hierboven blijft altijd staan.
1. US-04.2 lokale vakmensen (de winkelpagina blijft).
2. Extra's van US-03.3: live kleurkeuze (de maten blijven).
3. US-05.5 wordt een onderdeel van het scanscherm in plaats van een apart scherm; de inhoud blijft.
4. Echte camerascan valt terug op een "voorbeeldscan"-knop als de camera op je toestel niet werkt (PRD open vraag 4).
5. Hero-video wordt een stilstaand beeld.

## Risico's en wat we eraan doen
| Risico | Aanpak |
| --- | --- |
| Camerascan werkt niet op elk toestel | Proef al in M3, niet pas op het eind. Terugval staat hierboven. |
| Beelden goedkeuren duurt te lang | Plaatshouders met alt-tekst tot jij kiest. Beelden doorlopend voorleggen, niet pas in M5. |
| Mockdata voelt nep | Eén bestand `mockdata.json`; in M2 uitbreiden met stappen, tijd en beelden; in M5 nalezen op geloofwaardigheid. |
| Kerstvakantie (23 tot 27 december) | M4 heeft de meeste speling; vakmensen (US-04.2) is daar de buffer. |
| Eén grote laatste PR | Vermijden: één PR per mijlpaal, dus `main` blijft presentabel. |
| Weinig reviewtijd (1 tot 2 uur per dag, niet dagelijks) | Eén review-moment per mijlpaal met maximaal drie vragen; Claude bundelt vragen en bouwt door. |

## Beslissingen van Ilian (2026-12-13)
1. **Foto-upload en LiDAR-scan: later.** Niet in dit plan. Komt in "Ideeën voor later" in de backlog.
2. **Beschikbaarheid: 1 tot 2 uur per dag voor review, niet elke dag.** Gevolg: per mijlpaal één review-moment van ongeveer 1 tot 2 uur (demo bekijken, drie vragen beantwoorden, akkoord geven). Claude bouwt door tussen de reviews en wacht niet op elk detail. Een dag zonder review vertraagt niets, een mijlpaal zonder review wel; sla je er een over, dan meld ik dat meteen en schuift de rest mee.
3. **Beelden: doorlopend goedkeuren, bij elke aanpassing.** Claude stelt beelden voor in de demo van elke mijlpaal (of eerder, in het gesprek) en Ilian keurt goed of wijst af. Tot een beeld goedgekeurd is, staat er een plaatshouder met alt-tekst. Geen aparte beeldronde aan het eind.
4. **Adobe Fonts-kit: staat er al** (`https://use.typekit.net/okf7pkx.css`, geladen in alle pagina's). Geen actie meer.

## Wijzigingen aan dit plan
| Datum | Wijziging | Reden |
| --- | --- | --- |
| 2026-12-13 | Eerste versie | Verzoek van Ilian om met mijlpalen naar 1 januari te werken |
| 2026-12-13 | Beslissingen verwerkt: LiDAR later, 1 tot 2 uur review per dag, beelden doorlopend, fontkit al aanwezig | Antwoorden van Ilian |
