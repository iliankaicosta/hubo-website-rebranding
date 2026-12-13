# Stand van zaken (lees dit eerst, niets anders)

Dit bestand is het startpunt van elke chat, op elk toestel. Het zegt waar we zijn en wat de volgende stap is.
Zegt Ilian "next step" of "volgende stap"? Voer dan het commando `/next` uit (`.claude/commands/next.md`).

## Nu
- **Huidige stap:** 6/7 (tussenstop T1 gebouwd en gereviewd; wacht op functioneel akkoord van Ilian; ronde 1 demo staat nog open)
- **Status:** T1 klaar op `main` en live. Gebouwd: online publicatie (`pages.yml`), pagina's Inspiratie en Producten als 'komt eraan', `aria-current`, skip link, menu werkt zonder JavaScript. 104 tests groen. De repo is openbaar gemaakt (nodig voor gratis GitHub Pages) en Pages staat aan. Besluiten: storymap met Attract/Interact/Sale en Basis/Cool/Straf; US-03.4 naar Cool; werken op `main` zonder branches, pushen zonder te vragen; LiDAR later.
- **Volgende actie:** (1) Ilian opent de site op zijn gsm en klikt het menu door (TC-01.3.e). (2) T2: rondeplan 2 opnieuw maken volgens de storymap (US-03.2 en US-03.3; US-02.2 is nu Cool) met de planner-agent en laten goedkeuren, dan bouwen test-first met `/bouw-story` (rode tests apart committen). (3) Daarna T3 volgens de tijdlijn in `storymap.md`.
- **Site online:** https://iliankaicosta.github.io/hubo-website-rebranding/ (GitHub Pages; ververst na elke push met groene tests).
- **Projectplan:** `docs/project/storymap.md` (storymap: kolommen Attract, Interact, Sale; rijen Basis, Cool, Straf met tussenstops T0 tot T5 tot 1 januari 2027; visueel in `storymap.html`; werk de status daar bij na elke ronde). Let op: `rondes/ronde-02.md` is nog gemaakt voor de oude indeling (bevat US-02.2, die nu in Cool zit); pas het aan bij de start van ronde 2.
- **Lees nu ook:** `docs/project/storymap.md`, `docs/project/demos/ronde-01.md`, `docs/project/rondes/ronde-02.md`, `docs/project/feedback.md`
- **Open vragen aan Ilian:** (1) persoonlijk e-mailadres staat in `docs/wow/setup-runbook.md` regel 28 en de repo is nu openbaar: vervangen door een neutrale tekst? (2) US-02.2 naar Cool en rondeplan 2 opnieuw maken: akkoord? (3) wat komt er in de lege cel Sale/Cool van de storymap? (4) demo ronde 1: footertekst, copy zoekbalk, knopkleuren, stockbeeld en mockdata (zie `docs/project/demos/ronde-01.md`). (5) Beelden doorlopend goedkeuren: plaatshouders staan er nog.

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
