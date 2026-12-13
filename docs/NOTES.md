# Stand van zaken (lees dit eerst, niets anders)

Dit bestand is het startpunt van elke chat, op elk toestel. Het zegt waar we zijn en wat de volgende stap is.
Zegt Ilian "next step" of "volgende stap"? Voer dan het commando `/next` uit (`.claude/commands/next.md`).

## Nu
- **Huidige stap:** 7 (review en demo van ronde 1)
- **Status:** ronde 1 staat op `main` (PR #17 gemerged, 48 van 48 tests groen). Rondeplan 2 is goedgekeurd (`docs/project/rondes/ronde-02.md`, bron voor hergebruik: PR #7, niet mergen). Review en demo van ronde 1 lopen nu.
- **Volgende actie:** `/review` (reviewer-agent) op de code van ronde 1, daarna `/demo` naar `docs/project/demos/ronde-01.md` en toetsen aan het Demo-doel. Daarna stap 5 voor ronde 2 (test cases US-03.2, US-03.3, US-02.2), dan bouwen. Werkwijze-afspraak (voorstel, wacht op akkoord): één PR per ronde in plaats van één per story.
- **Lees nu ook:** `docs/project/rondes/ronde-01.md`, `docs/project/rondes/ronde-02.md`, `docs/project/feedback.md`
- **Open vragen aan Ilian:** (1) footertekst ok? (2) copy zoekbalk ok? (3) rode hoofdknop en blauwe tweede knop ok? (4) stockbeeld voor de hero (consult: echte beelden met mensen). (5) verzonnen mockdata ok? (6) foto-upload en LiDAR: niet bouwen of toch MVP? (7) PR #7 sluiten na ronde 2 en branch opruimen? PR #19 (consultfeedback) wacht op merge.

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
