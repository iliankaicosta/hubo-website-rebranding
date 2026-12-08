# PRD: Hubo Website Rebranding

**Status:** Concept (wacht op akkoord van Ilian)
**Datum:** 2026-12-08
**Eigenaar:** Ilian Costa
**Bron:** `docs/project/briefing-flow.md` (flow en wireframes) en `docs/NOTES.md` (randvoorwaarden Eindjury)

## Open vragen
- Logo, kleuren en lettertypes staan nog niet in `brand/`. Wie levert ze aan en wanneer? Zonder die bestanden blijven de tokens in `src/css/styles.css` tijdelijke waarden.
- Wat is de datum van het Eindjury? (Bepaalt het aantal rondes.)
- Taal van de site: Nederlands (doelgroep is Nederlandstalig; Horizon 2 zelf wordt in het Engels gepresenteerd). Klopt dit?
- Hosting voor de jury: GitHub Pages (gratis, link op de leave-behind). Akkoord?
- Zijn de mockdata (producten, winkels, adviseurs) vrij te verzinnen, of komen ze van het onderzoek?

## 1. Waarom
De nieuwe site laat een bezoeker in één plan van idee tot aankoop gaan, online en in de winkel, zodat niemand het gratis plan van Hubo gebruikt om elders te kopen.

- Probleem dat we oplossen: klanten halen advies of een plan bij Hubo en kopen daarna elders. Online en winkel voelen als twee werelden, en beginners durven niet te starten.
- Wat werkt nu niet op de huidige site: (nog te onderbouwen uit het klantonderzoek; niet beantwoord in de briefing).
- Succes (voor het Eindjury): een klikbaar prototype van 5 desktoppagina's en 4 mobiele winkelschermen waarin de hele flow van idee tot aankoop werkt, perfect uitgewerkt, en dat de jury kan openen via een link.
- Beslisser en inspraak: Ilian bouwt de site en beslist; de groep (Amber, Isabella, Chloë) geeft inspraak via de gedeelde briefing.
- Deadline en vaste randvoorwaarden: Eindjury 2026 (datum nog open). Touchpoint 1 eist minstens 4 uitgewerkte pagina's op desktop en 4 op mobiel, volledig menu, belangrijkste copy ingevuld, animaties en interacties. De site moet meerwaarde bieden "in tijden van LLM's en AI scraping".

## 2. Voor wie
| Doelgroep | Wat komen ze doen | Belangrijkste toestel |
| --- | --- | --- |
| Bezoeker die wil kopen | Zoekt een product via de AI-zoekbalk, ziet voorraad, legt het in het mandje | Desktop |
| Bezoeker die hulp wil | Werkt een project uit in de klusplanner, krijgt een klusplan met materiaallijst, prijs en stappen, en koopt of reserveert | Desktop (plannen), mobiel (in de winkel) |
| Klant in de winkel | Toont zijn plan aan een expert, volgt de looproute en controleert producten met de barcode | Mobiel |

## 3. Wat we bouwen
### Onmisbaar (MVP)
Een klikbaar front-end prototype met mockdata, perfect uitgewerkt, geen volledige website:
- Fundament: huisstijl-tokens, gedeelde componenten (navigatie met sticky "Start een project" en mandje, AI-zoekbalk, klusplanblokken, CTA-knoppen, footer), mockdata.
- 5 desktoppagina's: Home, Klusplanner met visualisatie, Mijn klusplan, Winkel advies en vakmensen, Zoekresultaten.
- 4 mobiele winkelschermen: toon je project, vind je producten, controleer je keuze, bevestiging en verder.
- Menu volledig zichtbaar, belangrijkste copy ingevuld.
- Animatie: het klusplan bouwt zich blok per blok op tijdens de planner.
- Toegankelijkheid: grote knoppen, sterk contrast, toetsenbord, geen hover-only, animaties uitzetbaar, ondertitelde video's.

### Mag wachten
- Andere pagina's uit de sitemap (productpagina, winkelmandjepagina, voorbeeldprojecten, bewaarde plannen, klantenservice).
- Echte AI, camera, QR-scanner en barcodescanner (nu gesimuleerd).
- Medewerkersscherm en kluspunt als werkend scherm (alleen als concept tonen).
- Account en inloggen.

### Bewust niet
- Backend, echte voorraad, echte prijzen of betalingen.
- Een framework of build-stap (zie `CLAUDE.md`).
- Een gewone chatbot.

## 4. Hoe het voelt
- Woorden die de stijl beschrijven: modulair, robuust, menselijk, ordelijk, toegankelijk, Belgisch (blauw en rood).
- Woorden die het zeker niet is: koud, schreeuwerig, druk of schaarste (geen aftelklokken, geen valse schaarste).
- Inspiratie en wat daarin aanspreekt: nog aan te vullen. Richting: blokken die in elkaar klikken, zoals het klusplan.
- Vaste huisstijlonderdelen (zie `brand/`): logo (de U die half uit het woordmerk springt, met animatie), kleuren en typografie uit de brandbook-bestanden van het project. Baseline: "Doe-het-zelf, maar niet alleen". Nog niet in de repo.

## 5. Grenzen
- Techniek en hosting: statische HTML, CSS en JavaScript in `src/`, Vitest voor tests, GitHub Pages voor de demo-link.
- Content (bestaand en nog te leveren): copy komt uit de value proposition en briefing; productnamen, winkels, adviseurs en video's zijn voorbeelddata. Echte foto's en video's moeten nog gemaakt of gekozen worden.
- Risico's en onzekerheden: haalbaarheid van projectvoordeel, prijsvastlegging, klusbox en kluspunt is niet gecontroleerd en wordt als concept getoond. Desktop-first is een aanname die nog getoetst moet worden. Huisstijlbestanden ontbreken in de repo.

## 6. Wijzigingen
| Datum | Wijziging | Reden |
| --- | --- | --- |
| 2026-12-08 | Eerste versie vanuit de briefing; scope = 5 desktop + 4 mobiele pagina's | Ilian: "alle 5, dan is de flow volledig" |
