# Storymap en projectplan tot 1 januari 2027

Dit is ons gezamenlijke plan. De **backlog** (`backlog.md`) bevat de details per story, de **rondeplannen** (`rondes/`) de aanpak per ronde. Dit bestand is het overzicht. Een visuele versie staat in [`storymap.html`](storymap.html) (open in de browser of met Live Server in VS Code).
Bijwerken: na elke ronde zet Claude de status bij en past de datums aan als iets schuift. Het bestand `storymap.html` en de tabellen hieronder komen uit dezelfde gegevens.

**Opgesteld:** 2026-12-13 · **Einddatum:** 2027-01-01 (19 dagen) · **Eigenaar:** Ilian

## Het principe: de site is altijd te presenteren
We bouwen niet pagina na pagina af, maar in lagen. Eerst alles wat nodig is (Basis), dan wat de site warmer maakt (Cool), dan wat echt straf is (Straf). Na elke tussenstop is de hele site bruikbaar en netjes, ook als we daarna stoppen. Vier afspraken (de "Definition of presentable"):

1. **`main` is altijd de presentatieversie.** Er wordt alleen gepusht met groene tests en een controle door de reviewer-agent. Een door Ilian functioneel goedgekeurde tussenstop krijgt een tag.
2. **Altijd een online link** (GitHub Pages, https), ook voor de camerascan.
3. **Geen kapotte plekken.** Elk menu-item leidt naar een nette pagina. Is een pagina nog niet gebouwd, dan toont ze in HUBO-stijl "Dit deel van de demo komt eraan". Nooit een lege pagina of `href="#"`.
4. **Elke tussenstop werkt op desktop (1280 px) én mobiel (390 px)** en heeft een korte demo-notitie in `demos/`.

## De storymap
**Kolommen** zijn de flow waarvoor de site geoptimaliseerd is: **Attract** (aantrekken), **Interact** (laten doen) en **Sale** (omzetten in een aankoop). **Rijen** zijn de mijlpalen: eerst **Basis**, dan **Cool**, dan **Straf**. Binnen een rij staat de bouwvolgorde in de datums.

| | **Attract**<br>Trek de bezoeker aan en maak de belofte duidelijk | **Interact**<br>Laat de bezoeker zelf iets doen en iets moois zien | **Sale**<br>Zet het plan om in een aankoop in de winkel |
| --- | --- | --- | --- |
| **Basis**<br>Alles wat essentieel is om in orde te zijn: het minimum voor de Eindjury. Klaar op 27 dec. | • US-01.1 Ik herken HUBO meteen aan kleur, lettertype en logo<br>• US-01.2 Ik navigeer met het menu en de knop 'Start een project'<br>• US-02.1 Ik zie op de home wat HUBO voor mij doet en kies mijn ingang<br>• US-01.3 Ik open de site via een link, ook op mijn gsm *(15 dec)*<br>• US-01.4 Ik kom nooit op een dode link: 'komt eraan'-pagina's *(15 dec)*<br>• US-02.3 Ik beschrijf mijn project in de hero en word meteen geholpen door een vaste adviseur van mijn winkel *(18 dec)*<br>• US-01.5 Alles werkt met toetsenbord, goed contrast en animaties die uit kunnen (geldt voor de hele site) *(27 dec)* | • US-03.1 Ik gebruik voorbeelddata die overal klopt<br>• US-03.2 Ik kies mijn project en vul de maten van mijn ruimte in, met een uitweg naar een adviseur *(18 dec)*<br>• US-03.3 Ik zie mijn ruimte live meetekenen *(18 dec)*<br>• US-04.1 Ik kies mijn winkel, ontmoet de adviseurs en maak een afspraak (concept) *(24 dec)* | • US-05.3 Ik test of de camerascan werkt op mijn toestel *(21 dec)*<br>• US-03.5 Mijn klusplan toont materiaal, prijs en voorraad, met QR en knoppen om te reserveren of advies te vragen *(21 dec)*<br>• US-05.1 Ik toon mijn plan via QR aan de medewerker, met mijn toestemming, en roep een expert *(24 dec)*<br>• US-05.2 Ik volg de looproute: gang en rek per product *(24 dec)*<br>• US-05.4 Ik scan een product en zie of het klopt met mijn plan *(27 dec)*<br>• US-05.5 Ik bevestig en zie '4 van 12 in je kar', en reken af (concept) *(27 dec)* |
| **Cool**<br>Bijzaak, maar het maakt de site warmer en sterker. Klaar op 30 dec. | • US-02.2 Ik laat me inspireren door voorbeeldprojecten en start er één *(30 dec)* | • US-03.4 Mijn klusplan bouwt zich blok per blok op (wauw-effect) *(30 dec)*<br>• US-03.6 Ik sla als ervaren klusser de vragen over en zie direct mijn lijst *(30 dec)*<br>• US-04.2 Ik vind een lokale vakman of handelaar *(30 dec)* | nog leeg |
| **Straf**<br>Echt straf als het lukt. Bonus tot 1 jan, valt eerst weg. | • Een echte pagina 'Inspiratie en uitleg' met voorbeelden en video's *(idee)* | • Foto of LiDAR-scan van mijn ruimte (besloten: later, hooguit als uitgeschakelde keuze 'binnenkort') *(later)* | • Productpagina en winkelmandje *(idee)*<br>• Medewerkersscherm: de expert ziet mijn plan en helpt mij *(idee)* |

**Later, bewust niet nu:** account en bewaren, Engelse versie. Foto-upload en LiDAR: later (besloten op 2026-12-13); in de rij Straf staat het alleen als herinnering.

## Tijdlijn
Basis is groot, daarom heeft die rij vijf **tussenstops**. Elke tussenstop is een stand die je kunt tonen. De middenperiode valt in de kerstvakantie, dus ik reken daar met minder tempo.

| Tussenstop | Klaar op | Wat erbij komt | Jij ziet in twee minuten |
| --- | --- | --- | --- |
| T0 | 2026-12-13 | US-01.1, US-01.2, US-02.1, US-03.1 (gebouwd) | Home met huisstijl, menu en footer |
| T1 | 2026-12-15 | US-01.3 online link, US-01.4 "komt eraan"-pagina's, review-punten ronde 1 | De link op je gsm; klik het hele menu door, niets is kapot |
| T2 | 2026-12-18 | US-03.2 klusplanner, US-03.3 live ruimte | Vul 300 x 400 in, wijzig naar 500 x 400, zie de ruimte veranderen; typ een foute maat en lees de uitleg |
| T3 | 2026-12-21 | US-03.5 Mijn klusplan, US-05.3 camerascan-proef | Doorloop de planner en open Mijn klusplan met materiaal, prijs en QR; test de scan op je gsm |
| T4 | 2026-12-24 | US-04.1 winkel en adviseurs, US-05.1 QR tonen, US-05.2 looproute | Open de winkelpagina en maak een afspraak (concept); op je gsm: QR tonen en looproute volgen |
| T5 = Basis klaar | 2026-12-27 | US-05.4 scan, US-05.5 bevestiging, US-01.5 toegankelijkheid | Het volledige verhaal van home tot "4 van 12 in je kar", op desktop en gsm |
| Cool klaar | 2026-12-30 | US-03.4, US-02.2, US-03.6, US-04.2 | Plan dat blok per blok groeit, voorbeeldprojecten op de home, snelle route voor ervaren klussers, vakmensen |
| Straf, buffer, oplevering | 2026-12-31 en 2027-01-01 | Hoogstens één item uit Straf; verder herstellen en jury-demo oefenen | De jury-demo, zonder haperingen |

## Het minimum voor de Eindjury zit in Basis
Dit moet er op 1 januari zijn, wat er ook gebeurt (PRD §3):

| Desktop (4 pagina's) | Mobiel (4 schermen) |
| --- | --- |
| Home (US-02.1) | QR van het klusplan (US-05.1) |
| Klusplanner met live ruimte (US-03.2, US-03.3) | Looproute en rek per product (US-05.2) |
| Mijn klusplan (US-03.5) | Barcodescan controleert keuze (US-05.4) |
| Winkel, advies en vakmensen (US-04.1) | Bevestiging en voortgang (US-05.5) |

Plus: volledig menu, sticky knop "Start een project", belangrijkste copy, animaties die uit kunnen, huisstijl uit het brandbook. Let op: het "wauw-effect" (US-03.4, plan bouwt zich blok per blok op) stond in de PRD als onmisbaar en zit nu in Cool. Zie "Wijzigingen".

## Klaar als
- **Tussenstop:** alle tests van de stories erin groen (TC-nummers in `backlog.md`), demo-notitie geschreven, reviewer-agent zonder ernstige punten, Ilian functioneel akkoord.
- **Basis:** alle TC's van US-01.1 tot US-01.5, US-02.1, US-03.1, US-03.2, US-03.3, US-03.5, US-04.1 en US-05.1 tot US-05.5 groen, en de handmatige controles uit US-01.3 en US-01.5 gedaan.
- **Cool:** TC's van US-03.4, US-02.2, US-03.6 en US-04.2 groen.

## Wat vervalt eerst als de tijd krap wordt
Van eerst naar laatst. Basis blijft altijd staan.
1. Alles in **Straf**.
2. In **Cool**, van achter naar voor: US-04.2 vakmensen, dan US-03.6 ervaren route, dan US-02.2 voorbeeldprojecten, en pas als laatste US-03.4.
3. In **Basis** alleen vereenvoudigen, niet schrappen: US-05.5 wordt een onderdeel van het scanscherm; de echte camerascan valt terug op een "voorbeeldscan"-knop als de camera niet werkt (PRD open vraag 4); de hero-video wordt een stilstaand beeld.

## Risico's en wat we eraan doen
| Risico | Aanpak |
| --- | --- |
| Camerascan werkt niet op elk toestel | Proef al in T3, niet pas op het eind. Terugval staat hierboven. |
| Beelden goedkeuren duurt te lang | Plaatshouders met alt-tekst tot jij kiest. Beelden doorlopend voorleggen. |
| Mockdata voelt nep | Eén bestand `mockdata.json`; in T2 uitbreiden met stappen, tijd en beelden; vóór T5 nalezen op geloofwaardigheid. |
| Kerstvakantie (23 tot 27 december) | T4 en T5 vallen erin; Cool en Straf zijn de buffer. |
| Weinig reviewtijd (1 tot 2 uur per dag, niet dagelijks) | Eén review-moment per tussenstop met maximaal drie vragen; Claude bundelt vragen en bouwt door. |
| Basis is groot (16 stories, waarvan 4 al gebouwd; dus 12 te bouwen in 14 dagen) | De rij is bewust klein gehouden; bij vertraging eerst vereenvoudigen volgens de lijst hierboven. |

## Beslissingen van Ilian (2026-12-13)
1. **Foto-upload en LiDAR-scan: later.**
2. **Beschikbaarheid: 1 tot 2 uur per dag voor review, niet dagelijks.** Eén review-moment per tussenstop; Claude bouwt door.
3. **Beelden: doorlopend goedkeuren, bij elke aanpassing.** Tot dan een plaatshouder met alt-tekst.
4. **Adobe Fonts-kit** staat er al (`okf7pkx`).
5. **Indeling storymap:** kolommen Attract, Interact en Sale; rijen Basis, Cool en Straf.
6. **Werkwijze:** commits rechtstreeks op `main`, geen branches of pull requests; Ilian doet alleen functionele review.

## Alle kaarten op een rij
| Kolom | Rij | Story | Wat de bezoeker doet | Profiel | Uiterlijk | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Attract | Basis | US-01.1 | Ik herken HUBO meteen aan kleur, lettertype en logo | B, E, I | - | gebouwd, wacht op akkoord |
| Attract | Basis | US-01.2 | Ik navigeer met het menu en de knop 'Start een project' | B, E, I | - | gebouwd, wacht op akkoord |
| Attract | Basis | US-02.1 | Ik zie op de home wat HUBO voor mij doet en kies mijn ingang | B, E, I | - | gebouwd, wacht op akkoord |
| Attract | Basis | US-01.3 | Ik open de site via een link, ook op mijn gsm | B, E, I | 15 dec | gebouwd, wacht op akkoord |
| Attract | Basis | US-01.4 | Ik kom nooit op een dode link: 'komt eraan'-pagina's | B, E, I | 15 dec | gebouwd, wacht op akkoord |
| Attract | Basis | US-02.3 | Ik beschrijf mijn project in de hero en word meteen geholpen door een vaste adviseur van mijn winkel | B, E | 18 dec | gebouwd, wacht op akkoord |
| Attract | Basis | US-01.5 | Alles werkt met toetsenbord, goed contrast en animaties die uit kunnen (geldt voor de hele site) | B, E, I | 27 dec | te bouwen |
| Attract | Cool | US-02.2 | Ik laat me inspireren door voorbeeldprojecten en start er één | I | 30 dec | te bouwen |
| Attract | Straf | - | Een echte pagina 'Inspiratie en uitleg' met voorbeelden en video's | I | - | idee, nog geen story |
| Interact | Basis | US-03.1 | Ik gebruik voorbeelddata die overal klopt | B, E, I | - | gebouwd, wacht op akkoord |
| Interact | Basis | US-03.2 | Ik kies mijn project en vul de maten van mijn ruimte in, met een uitweg naar een adviseur | B, I | 18 dec | gebouwd, wacht op akkoord |
| Interact | Basis | US-03.3 | Ik zie mijn ruimte live meetekenen | B | 18 dec | te bouwen |
| Interact | Basis | US-04.1 | Ik kies mijn winkel, ontmoet de adviseurs en maak een afspraak (concept) | B, E, I | 24 dec | te bouwen |
| Interact | Cool | US-03.4 | Mijn klusplan bouwt zich blok per blok op (wauw-effect) | B | 30 dec | te bouwen |
| Interact | Cool | US-03.6 | Ik sla als ervaren klusser de vragen over en zie direct mijn lijst | E | 30 dec | te bouwen |
| Interact | Cool | US-04.2 | Ik vind een lokale vakman of handelaar | B | 30 dec | te bouwen |
| Interact | Straf | - | Foto of LiDAR-scan van mijn ruimte (besloten: later, hooguit als uitgeschakelde keuze 'binnenkort') | B | - | later (besloten) |
| Sale | Basis | US-05.3 | Ik test of de camerascan werkt op mijn toestel | E | 21 dec | te bouwen |
| Sale | Basis | US-03.5 | Mijn klusplan toont materiaal, prijs en voorraad, met QR en knoppen om te reserveren of advies te vragen | B, E | 21 dec | te bouwen |
| Sale | Basis | US-05.1 | Ik toon mijn plan via QR aan de medewerker, met mijn toestemming, en roep een expert | B | 24 dec | te bouwen |
| Sale | Basis | US-05.2 | Ik volg de looproute: gang en rek per product | B, E | 24 dec | te bouwen |
| Sale | Basis | US-05.4 | Ik scan een product en zie of het klopt met mijn plan | B, E | 27 dec | te bouwen |
| Sale | Basis | US-05.5 | Ik bevestig en zie '4 van 12 in je kar', en reken af (concept) | B, E | 27 dec | te bouwen |
| Sale | Straf | - | Productpagina en winkelmandje | B, E | - | idee, nog geen story |
| Sale | Straf | - | Medewerkersscherm: de expert ziet mijn plan en helpt mij | B | - | idee, nog geen story |

## Wijzigingen aan dit plan
| Datum | Wijziging | Reden |
| --- | --- | --- |
| 2026-12-13 | Eerste versie met zes kolommen en mijlpalen M0 tot M5 | Verzoek van Ilian om met mijlpalen naar 1 januari te werken |
| 2026-12-13 | Beslissingen verwerkt: LiDAR later, 1 tot 2 uur review per dag, beelden doorlopend, fontkit al aanwezig | Antwoorden van Ilian |
| 2026-12-13 | Vier voorgestelde stories (US-01.3, US-01.4, US-01.5, US-03.6) met test cases in de backlog | Gaten uit de stappen van de bezoeker |
| 2026-12-13 | Storymap herschikt: kolommen Attract, Interact, Sale; rijen Basis, Cool, Straf met tussenstops T0 tot T5 | Verzoek van Ilian. US-03.4 (plan groeit blok per blok) verhuisd van onmisbaar (PRD §3) naar Cool; Ilian bevestigt of de PRD daarop aangepast wordt. Ook US-02.2 verhuist naar Cool, terwijl het goedgekeurde rondeplan 2 die story nog bevat: rondeplan 2 en 3 tot 5 worden bij de start van elke ronde opnieuw gemaakt volgens deze storymap |
| 2026-12-15 | Nieuwe story US-02.3 (hero met projectomschrijving en persoonlijke adviseur) in Basis; de slimme zoekbalk uit Straf is daarin opgegaan | Ilian: de persoonlijke hulp uit het consult moet al in de hero zichtbaar zijn |

## Aanvulling 2026-12-15: stories uit de goedgekeurde wireframes
Zie `docs/project/rondes/ronde-03.md` en `docs/project/backlog.md`. Alles in de rij Basis (ronde 3):
- T2 (18 dec): US-01.6 echt logo en blauwtinten; US-02.4 herkenning met trefwoorden; US-03.7 voorbeeldklussen en profielen; US-03.9 planner in de hero.
- T3 (21 dec): US-03.10 animatiepaneel (muur); US-03.11 schuifjes; US-03.8 Mijn projecten; US-03.5 Mijn klusplan; US-05.3 camerascan-proef.
- T4 (24 dec): US-04.1 Winkel en advies; US-03.10 (tegels en laminaat); US-01.7 vallende U; US-05.1 QR-plan; US-05.2 looproute.
- T5 (27 dec): US-05.4 scanner; US-05.5 voortgang; US-03.11 nagebootste scan; US-01.5 toegankelijkheid.
- Cool (30 dec): US-03.4, US-03.6, US-02.2, US-04.2 (klein, de vakmensen zitten al in US-04.1).


**Stand 2026-12-17:** T4 (ronde 5, inclusief de designronde) is goedgekeurd door Ilian, tag `mijlpaal-T4`. US-01.7 (vallende U) is niet gebouwd en gaat naar T5 of de buffer.
