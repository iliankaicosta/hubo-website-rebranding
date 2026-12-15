# Stand van zaken (lees dit eerst, niets anders)

Dit bestand is het startpunt van elke chat, op elk toestel. Het zegt waar we zijn en wat de volgende stap is.
Zegt Ilian "next step" of "volgende stap"? Voer dan het commando `/next` uit (`.claude/commands/next.md`).

## Nu
- **Huidige stap:** 6/6 ronde 3 / T2 (18 dec) is **gebouwd, gedemo'd en door Ilian voorlopig goedgekeurd** (2026-12-15: "voorlopig goed genoeg"). Volgende is T3 (21 dec).
- **Status:** `main` staat gelijk met origin (478 tests groen). Gebouwd in T2: US-01.6, US-02.4, US-03.7, US-03.9, plus demofeedback: stappenbalk "Jouw stappen" direct onder de grote voortgangsbalk (horizontaal ook op mobiel), stap 1 met herkenningschecklist en niveaukeuze (Sofie past haar ballon aan), stap 2 met schuifjes, maten in meters met komma en twee decimalen (typen 0,5 tot 20 m; schuifje 0,5 tot 8 m). De laatste commit (4418e31, één getal per maat en grens tot 20 m) is nog niet door de reviewer bekeken. Open verbeterpunten staan in `docs/project/feedback.md` (rijen van 2026-12-15).
- **Wireframe-afspraken Home (Ilian):** hero met tekstvak links en adviseur rechts (illustratie van bv. Sofie, verfafdeling); baseline "Doe-het-zelf, maar niet alleen." vet erboven; korte titel "Beschrijf je klus. Wij maken je plan."; één regel "Met de HUBO-projectplanner"; drie stappen (Zo werkt het) zitten IN de hero onder de knop; daaronder belofte en "Jouw winkel en adviseurs". Te druk en te veel tekst is af te raden. "Gratis, in 2 minuten" is door Claude bedacht, nog bevestigen.
- **Volgende actie:** start T3 met `/start-ronde` (rondeplan 4 of ronde 3 deel 2 voor T3, 21 dec). Kandidaten (zie `docs/project/backlog.md`, blok "Nieuwe stories en ideeën uit demo T2"): Mijn klusplan (US-03.5), Mijn projecten (US-03.8) en Emma begroeten, animatiepaneel met live meeveranderende ruimte (US-03.10, US-03.11), niveau gebruiken in Mijn klusplan, Sofie rechts in de home-hero. Eerst de reviewer laten kijken naar commit 4418e31. Wireframes (`docs/project/wireframes/`) en visueel plan (`docs/project/visueel-plan.html`) zijn bindend voor het uiterlijk. Open vragen aan Ilian: HUBO Vision-info (wat de bril doet, prijzen, naam expert; liefst vóór 21 dec), "Gratis, in 2 minuten" ja/nee, en of scan en tegel- en laminaatanimatie als eerste naar Cool mogen. (De vraag over muur "breedte en hoogte" is beantwoord door de demo: zo blijft het.)
- **Site online:** https://iliankaicosta.github.io/hubo-website-rebranding/ (GitHub Pages; ververst na elke push met groene tests).
- **Projectplan:** `docs/project/storymap.md` (storymap: kolommen Attract, Interact, Sale; rijen Basis, Cool, Straf met tussenstops T0 tot T5 tot 1 januari 2027; visueel in `storymap.html`; werk de status daar bij na elke ronde).
- **Lees nu ook:** `docs/project/storymap.md`, `docs/project/demos/ronde-01.md`, `docs/project/rondes/ronde-02.md`, `docs/project/feedback.md`, `docs/project/wireframes/` (home, home-3-klussen, klusplanner, mijn-klusplan)
- **Open vragen aan Ilian:** (1) persoonlijk e-mailadres staat in `docs/wow/setup-runbook.md` regel 28 en de repo is nu openbaar: vervangen door een neutrale tekst? (2) Rondeplan 2: goedgekeurd (3) wat komt er in de lege cel Sale/Cool van de storymap? (6) Adviseur in de hero: illustratie of foto? (7) Bouwvolgorde US-02.3 vóór US-03.3?? (8) Kloppen de woorden en rekenregels in de klusplanner ("lengte" bij muur, "3 liter verf (liter)")? Ilian controleert in de demo. (4) demo ronde 1: footertekst, copy zoekbalk, knopkleuren, stockbeeld en mockdata (zie `docs/project/demos/ronde-01.md`). (5) Beelden doorlopend goedkeuren: plaatshouders staan er nog.

## De acht stappen
Elke stap eindigt met een beslismoment van Ilian. Pas na zijn akkoord gaat de stand hierboven naar de volgende stap.

| # | Stap | Hoe (skill, commando of agent) | Model, effort | Resultaat in de repo | Akkoord van Ilian op |
| --- | --- | --- | --- | --- | --- |
| 1 | Onderzoek en interview voor de PRD | skill `prd-interview` | Opus, hoog | `docs/project/interview-notes.md` | Klopt de samenvatting? |
| 2 | PRD verfijnen tot eerste use cases en stories | skill `prd-interview` (afronding) | Opus, midden | `docs/project/prd.md` | PRD goedgekeurd |
| 3 | Backlog opstellen met stories | skill `backlog-from-prd` | Opus, midden | `docs/project/backlog.md` | Volgorde en omvang |
| 4 | Planning: wat tonen we in de eerstvolgende review? | `/start-ronde`, agent `planner` | Sonnet, midden | `docs/project/rondes/ronde-NN.md`, sectie "Demo-doel" | Is dit wat je wilt zien? |
| 5 | Gekozen stories uitwerken met acceptatiecriteria en test cases | agent `planner`, in `docs/project/backlog.md` | Sonnet, midden | Test cases per story in de backlog | Test cases kloppen |
| 6 | Stories bouwen, test-first (TDD) | `/bouw-story`, agents `test-writer` en `builder` | Sonnet, midden | branch `claude/<story>` met tests en code | Alleen bij vragen |
| 7 | Review en demo van de wijzigingen | `/review` (agent `reviewer`), `/demo` | Opus hoog, Sonnet laag | PR en `docs/project/demos/ronde-NN.md` | PR goedgekeurd |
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
