# Stand van zaken (lees dit eerst, niets anders)

Dit bestand is het startpunt van elke chat, op elk toestel. Het zegt waar we zijn en wat de volgende stap is.
Zegt Ilian "next step" of "volgende stap"? Voer dan het commando `/next` uit (`.claude/commands/next.md`).

## Nu
- **Huidige stap:** 4/6 ronde 2 / T2, wireframes en visueel plan zijn goedgekeurd (2026-12-15); de bouw mag weer starten volgens de wireframes, met een nieuw rondeplan.
- **Status:** `main` staat gelijk met origin, alles gepusht (155 tests groen). US-03.2 (klusplanner), US-02.3 en US-03.3 zijn door de reviewer-agent goedgekeurd zonder blokkades; de 6 verbeterpunten staan als `Open` in `docs/project/feedback.md` (rijen van 2026-12-15, stap 7). Map `docs/project/wireframes/` bevat `home.html` (versie 2: hero met planner-toestanden, plus de goedgekeurde beginschets). Bekijken: `python3 -m http.server 8001 -d docs/project` en open `http://localhost:8001/wireframes/home.html` (of Simple Browser in VS Code).
- **Wireframe-afspraken Home (Ilian):** hero met tekstvak links en adviseur rechts (illustratie van bv. Sofie, verfafdeling); baseline "Doe-het-zelf, maar niet alleen." vet erboven; korte titel "Beschrijf je klus. Wij maken je plan."; één regel "Met de HUBO-projectplanner"; drie stappen (Zo werkt het) zitten IN de hero onder de knop; daaronder belofte en "Jouw winkel en adviseurs". Te druk en te veel tekst is af te raden. "Gratis, in 2 minuten" is door Claude bedacht, nog bevestigen.
- **Volgende actie:** Wireframes (`docs/project/wireframes/`) en visueel plan (`docs/project/visueel-plan.html`) zijn volledig goedgekeurd door Ilian (2026-12-15). Besluiten: planner in de hero van de home; trefwoorden per klus zijn genoeg (geen AI); iPhone-scan en profielen nagebootst (echt account later); lichte blauwtinten 10% en 20% toegevoegd; adviseurs als illustraties; animaties met schakelaar Vlak / Met textuur (standaard textuur, verf met rolbanen van boven naar beneden, 6 s); voortgangsbalk blauw met half gevuld huidig balkje; echt logo in menu en footer met vallende U (goedgekeurd: H en B heel tot de U inslaat, 1,8 s, sectie 3b van het visuele plan). Nu: (1) laat de planner een nieuw rondeplan maken (`/start-ronde`) dat de bouw volgens de wireframes ordent en de reviewpunten uit `feedback.md` (test eerst) meeneemt; Ilian keurt het plan goed; (2) HUBO Vision-info van Ilian (wat de bril doet, verhuurprijzen, naam expert) is nog nodig voor de gele plaatshouders in `mijn-klusplan.html` en `winkel-advies.html`; (3) daarna bouwen met `/bouw-story`: tokens (`--color-blue-10`, `--color-blue-20`), `keywords` en `matchProjects`, profielen en Mijn projecten, planner in de hero met animatiepaneel, schuifjes, "Jouw stappen", voortgangsbalk, Winkel en advies, mobiele winkelflow.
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
