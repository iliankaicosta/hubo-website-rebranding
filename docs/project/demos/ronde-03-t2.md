# Demo ronde 03, tussenstop T2: de planner zit in de hero

**Datum:** 2026-12-15 (tussenstop T2 staat gepland op 18 december)
**Teststatus:** 323 groen, 0 rood (15 testbestanden, `npm test`)

## Wat werkt nu
Alles hieronder heb ik zelf in de browser gezien, tenzij ik het anders zeg.

- **Home met planner in de hero (US-03.9).** De hero toont de baseline, de titel "Beschrijf je klus. Wij maken je plan.", een tekstvak en de knop "Maak mijn plan". De planner draait in de hero zelf.
- **Stappen in de URL.** Elke stap zet `#stap-1` tot `#stap-4` in de webadresbalk. De terugknop van de browser gaat een stap terug. Klik je op "Volgende" zonder te kiezen, dan krijg je een foutmelding.
- **Herkenning in stap 1 (US-02.4).** Typ je "ik wil mijn slaapkamer een nieuwe kleur geven", dan staat **Een muur schilderen** voorgeselecteerd en zie je "Ruimte: slaapkamer". Typ je "nieuw laminaat in mijn living", dan staat laminaat voorgeselecteerd.
- **Zonder JavaScript.** De hero is dan een gewoon formulier dat naar `klusplanner.html` gaat (met `?klus=` in het adres).
- **Voortgangsbalk en "Jouw stappen".** De balk heeft drie delen. "Jouw stappen" toont wat je koos, met een "wijzig"-knop.
- **Adviseur met ballon.** Sofie, Joren en Amina staan als illustratie met een ballon naast de vraag.
- **Rekenvoorbeeld.** Een muur van 400 bij 300 cm geeft "3 liter verf" voor 12,0 m².
- **Hoogte bij een muur.** Bij een muur en bij de badkamermuur heet de maat nu "hoogte". Bij het wandrek ook.
- **Profielmenu rechtsboven (US-03.7).** Je kiest Emma, Jeroen of Karim. De keuze blijft bewaard na verversen. Met Escape sluit het menu. Het is nagebootst: er is geen echt account.
- **Mijn klusplan.** De link in het eind van de planner gaat naar een plaatshouderpagina (`klusplan.html`). De echte pagina komt in T3.
- **Huisstijl (US-01.6).** De twee blauwtinten staan als tokens in `:root`. De logo-bestanden zijn schoon (geen onnodige editor-gegevens). Tests bewaken de contrastregels.
- **Herkenning in de data.** De functie `matchProjects` en de trefwoorden in de mockdata zijn getest.
- **Reviews.** Alle vier de stories van T2 zijn gereviewd en gepusht: US-01.6, US-02.4, US-03.7 en US-03.9.

## Zo bekijk je het zelf
- Lokaal: `python3 -m http.server -d src`, daarna open http://localhost:8000 (de server draait nu al).
- Online: https://iliankaicosta.github.io/hubo-website-rebranding/ (bijgewerkt met commit ac06afe).
- Tests: `npm test` (alles moet groen zijn).

Probeer dit, op desktop en op gsm (ongeveer 390 px breed):
1. Open de home. Kijk naar het logo in menu en footer.
2. Kies rechtsboven een profiel. Ververs de pagina en kijk of de keuze blijft. Druk op Escape om het menu te sluiten.
3. Typ in het tekstvak "ik wil mijn slaapkamer een nieuwe kleur geven" en kies "Maak mijn plan".
4. Loop de stappen door. Let op de URL, de voortgangsbalk, "Jouw stappen" (probeer "wijzig") en de adviseur met ballon. Probeer de terugknop van de browser.
5. Vul bij de muur 400 bij 300 in. Je ziet "3 liter verf".
6. Probeer ook "nieuw laminaat in mijn living" en een badkamermuur.
7. Open `klusplanner.html` en kijk of dezelfde flow daar werkt.

## Toets aan het Demo-doel
Het Demo-doel staat in `docs/project/rondes/ronde-03.md` (sectie "Wat Ilian bij T2 ziet"). Hieronder staat elke stap, met een eerlijk oordeel.

**Samengevat: de kern is gehaald (planner in de hero, stappen in de URL, herkenning, voortgangsbalk, Jouw stappen, adviseur). Een deel van de klikroute is nog niet gehaald, vooral de vallende U, de begroeting van Emma en het meeveranderende rechterpaneel.**

| # | Stap uit het Demo-doel | Oordeel | Reden |
| --- | --- | --- | --- |
| 1 | Echt logo in menu en footer; de rode U valt en rust (1,8 s) | **Deels** | Het echte, schone logo staat er. De vallende U staat niet in T2. Die zit in US-01.7 en staat op T4 in de backlog. Het plan zelf zet hem ook op T4. De zin in het Demo-doel is dus te vroeg. |
| 2 | Profiel Emma kiezen: menu toont "Mijn projecten", hero begroet Emma | **Deels** | De profielkeuze werkt en blijft bewaard. De hero begroet Emma niet. Het menu en het profielmenu hebben "Mijn projecten", maar die linken nu allebei naar `klusplanner.html`. De pagina Mijn projecten komt in T3. Er is nog geen "komt eraan"-pagina voor Mijn projecten. Alleen Mijn klusplan heeft een plaatshouder. |
| 3 | Tekst typen: Muur schilderen voorgeselecteerd, alternatieven, uitweg naar Sofie | **Gehaald** | Gezien met een iets andere zin dan in het Demo-doel ("nieuwe kleur geven" in plaats van "schilderen"). Muur schilderen staat voor en "Ruimte: slaapkamer" verschijnt. Laminaat werkt ook. |
| 4 | Stappen in de hero, `#stap-N`, terugknop, voortgangsbalk, Jouw stappen met "wijzig" | **Gehaald** | Alles gezien. De hero zelf wijzigt zichtbaar per stap. |
| 5 | Maat 300 bij 400, wijzigen naar 500 bij 400, rechterpaneel verandert mee; foute maten geven uitleg | **Niet gehaald** | Het rechterpaneel toont geen ruimtetekening die meeverandert. Er staan alleen de adviseur en "Jouw stappen". De tekening uit US-03.3 is in de ombouw niet meeverhuisd. Let op: US-03.3 staat in de backlog nog als "Idee", terwijl `docs/NOTES.md` zegt dat het goedgekeurd is. Dat moet nog rechtgezet worden. De uitkomst van de rekenregel zie je wel (3 liter verf). De foutmeldingen bij foute maten heb ik in deze sessie niet opnieuw in de browser gecontroleerd. |
| 6 | Jeroen en Karim proberen; onzin typen geeft projectkeuze en algemene adviseur | **Deels** | De drie profielen bestaan en de adviseurs Joren en Amina ook. Laminaat, badkamermuur en de eenheden zijn gebouwd en getest. Dat het kiezen van een profiel de hele planner verandert, heb ik niet gezien. Onzin typen is door tests gedekt, maar ik heb het niet met eigen ogen in de browser gezien. |
| 7 | `klusplanner.html` werkt als volledige pagina; zonder JavaScript een gewone link | **Gehaald** | Zonder JavaScript is de hero een formulier naar `klusplanner.html`. |
| 8 | `npm test` is groen | **Gehaald** | 323 groen, 0 rood. |

Verder staat in het plan voor de hero: "de hero toont Sofie rechts naast het tekstvak". Dat is **niet gehaald**. De plaatshouder-afbeelding staat er nog onder.

## Wat is bewust nog niet klaar
- **De vallende U** (US-01.7): staat op T4.
- **Emma begroeten in de hero** en een **"komt eraan"-pagina voor Mijn projecten**: niet gebouwd. De echte pagina komt in T3.
- **Ruimtetekening die meeverandert** in het rechterpaneel: niet gebouwd in T2. De animatie van verf, tegels en laminaat komt in T3 en T4.
- **Sofie rechts naast het tekstvak** in de home-hero: nog niet gebouwd. Er staat nog een plaatshouder-afbeelding.
- **Schuifjes voor de maten, Mijn klusplan, Mijn projecten, Winkel en advies, mobiele winkelflow:** later in de ronde.
- **Twee kolommen vanaf 900 px:** de stijl bestaat, maar ik heb dit niet met eigen ogen gezien. Kijk er zelf naar.
- **Portretten en alt-teksten:** het zijn plaatshouders in merkkleuren. De twee huidtinten (#E8B999 en #F1C9AB) heb jij goedgekeurd. Echte foto's wachten op HUBO.
- **Open punten van de reviewer:** na de review van US-03.9 staan nog enkele kleine punten open. Zie `docs/project/feedback.md`, de rijen van 2026-12-15 bij "review US-03.9".
- **Wandrek:** blijft staan als afgerond project van Emma (jouw besluit). Het is geen voorbeeldklus meer in de showcase.

## Open vragen voor jou
Deze vier staan al in `docs/NOTES.md`.
1. **HUBO Vision:** wat doet de bril, wat zijn de prijzen en hoe heet de expert? Graag vóór 21 december, anders blijft er een gele plaatshouder staan.
2. **"Gratis, in 2 minuten"** in de hero: ja of nee? Claude heeft die zin bedacht.
3. **Maten bij een muur:** "breedte" en "hoogte". Dit is nu zo gebouwd. Klopt het?
4. **Kerstvakantie:** mogen de scan en de tegel- en laminaatanimatie als eerste naar Cool als de tijd krap wordt?

## Jouw feedback (invullen door Ilian)
Ilian gaf feedback tijdens de demo met geannoteerde schermafbeeldingen (zie `docs/project/feedback.md`, rijen van 2026-12-15, stap 7) en sloot af met: "het zit nu voorlopig goed genoeg".
- Wat bevalt: de compacte stappenbalk ("heel nice"), de schuifjes bij de maten, de herkenning van de klus.
- Wat moet anders (verwerkt in T2): "Jouw stappen" compacter en direct onder de grote voortgangsbalk, met duidelijke hiërarchie; op mobiel horizontaal. Stap 1: grote plaatshouderafbeelding eruit, herkenning als checklist, niveau zelf kunnen kiezen. Stap 2: schuifjes, maten in meters met komma en twee decimalen, één getal per maat, typen tot 20 m.
- Wat ontbreekt: de ruimtetekening die live meeverandert met de schuifjes (T3, US-03.10), Sofie rechts in de home-hero, Emma begroeten en de Mijn projecten-pagina (T3).


## Wat we hiermee doen
| Feedback | Actie (story of idee) |
| --- | --- |
| Rechterpaneel toont geen meeveranderende ruimtetekening | Beslissen: terugbrengen in T3 (samen met US-03.10) of laten vallen. US-03.3 in de backlog rechtzetten. |
| Hero begroet Emma niet; Mijn projecten heeft geen "komt eraan"-pagina | Beslissen: nu klein oplossen of wachten op T3 (US-03.8) |
| Sofie staat nog niet rechts naast het tekstvak | Beslissen: bij de volgende ronde van de hero |
| Vallende U staat niet in T2 | Klopt met plan (T4). Demo-doel in de ronde-notitie aanpassen. |
| Kleine reviewpunten US-03.9 | Zie `docs/project/feedback.md` |
| | |
