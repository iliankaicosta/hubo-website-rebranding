# Way of Working

Een herbruikbare werkwijze voor bouwen met Claude: plannen, bouwen, controleren en demonstreren in korte rondes.
Geschreven voor Ilian, die met jargon nog aan het wennen is. Elke term staat uitgelegd in `woordenlijst.md`.

## 1. Het idee in één alinea
Je werkt in rondes van 1 tot 3 dagen. Aan het begin interviewt Claude jou, zodat er een PRD (productdocument) en een backlog (lijst van stories) ontstaan. Elke ronde kies jij een paar stories, Claude bouwt ze test-first, een aparte reviewer controleert, en je krijgt een demo. Jij beslist op vaste momenten. Alles staat in de repo, dus je kunt vanaf je laptop of je telefoon verder.

## 2. De acht stappen
De bron van waarheid voor de stappen is `docs/NOTES.md` (daar leest Claude ze). Hieronder staat dezelfde volgorde met uitleg. Voor het begin is er eenmalig een **Setup** (stap 0): de omgeving staat en `npm test` werkt op je laptop en in de cloud (`docs/wow/setup-runbook.md`).

| # | Stap | Doel | Jouw beslismoment | Output (bestand) |
| --- | --- | --- | --- | --- |
| 1 | Onderzoek en interview | Claude achterhaalt wat je wilt | Klopt de samenvatting? | `docs/project/interview-notes.md` |
| 2 | PRD verfijnen | Wat we bouwen, voor wie, waarom en wat niet, met eerste use cases en stories | PRD goedkeuren | `docs/project/prd.md` |
| 3 | Backlog | Use cases, stories en test cases op volgorde | Volgorde en omvang goedkeuren | `docs/project/backlog.md` |
| 4 | Planning | 2 tot 5 stories kiezen en vastleggen wat je in de eerstvolgende review gaat zien (demo-doel) | Rondeplan en demo-doel goedkeuren | `docs/project/rondes/ronde-NN.md` |
| 5 | Uitwerken | Acceptatiecriteria en test cases per gekozen story | Test cases goedkeuren | `docs/project/backlog.md` |
| 6 | Bouwen (TDD) | Per story: rood, groen, refactor | Alleen bij vragen of blokkades | Commits op `main` |
| 7 | Review en demo | Onafhankelijke controle en een werkend resultaat zien | Functionele review van de demo: doorgaan, bijsturen of stoppen | Review door de reviewer-agent, `docs/project/demos/ronde-NN.md` |
| 8 | Feedback verwerken | Elke opmerking vastleggen en in de volgende stap verwerken | Verwerking per stap | `docs/project/feedback.md` |

Stap 1 tot 3 doe je één keer per project (en opnieuw bij grote wijzigingen). Stap 4 tot 8 herhaal je elke ronde. Stap 8 loopt door alle andere stappen heen. De werkwijze zelf verbeter je met `/retro` (zie sectie 7).

## 3. Wie, welk model, hoeveel denkwerk

**Model** betekent hoe krachtig en duur Claude is. **Effort** betekent hoe diep het nadenkt. Hogere keuzes zijn beter bij moeilijke beslissingen en onnodig duur bij simpele klussen.

| Stap | Agent of skill | Model | Effort | Waarom |
| --- | --- | --- | --- | --- |
| Interview | skill `prd-interview` | Opus | Hoog | Goede vragen stellen en doorvragen vraagt de meeste scherpte |
| PRD schrijven | skill `prd-interview` (tweede deel) | Opus | Midden | Samenvatten en structureren van wat jij zei |
| Backlog maken | skill `backlog-from-prd` | Opus | Midden | Goed knippen in kleine, testbare stories |
| Planning en demo-doel (stap 4) | commando `/start-ronde`, agent `planner` | Sonnet | Midden | Kiezen en ordenen, in plan mode (alleen plannen) |
| Test schrijven (rood) | agent `test-writer` | Sonnet | Midden | Tests moeten precies de story beschrijven |
| Bouwen (groen, refactor) | agent `builder` | Sonnet | Midden | Allrounder voor code |
| Kleine klussen (tekst, kleuren, README) | agent `builder` met kleine opdracht | Haiku | Laag | Snel en goedkoop |
| Review | agent `reviewer` (alleen lezen) | Opus | Hoog | Fouten vinden die de bouwer zelf mist |
| Demo | commando `/demo`, agent `scribe` | Sonnet | Laag | Samenvatten en tonen wat er werkt |
| Retro | commando `/retro` | Opus | Midden | Patronen zien en de werkwijze verbeteren |

Een model wissel je in Claude Code met `/model`. Effort stel je in via hetzelfde menu, of door in je opdracht te vragen om "denk grondig na" bij hoog en niets te vermelden bij laag. Welke opties jouw versie precies toont, zie je in `/help`.

## 4. Twee werkplekken, één bron van waarheid

| | Op je laptop | Onderweg (telefoon of chat) |
| --- | --- | --- |
| Hoe | VS Code met de Claude Code-extensie | Claude Code op het web (claude.ai/code) of in de Claude-app, gekoppeld aan GitHub |
| Omgeving | Je eigen Mac | Een tijdelijke omgeving van Claude die de repo kloont |
| Goed voor | Bouwen, debuggen, designwerk bekijken in de browser | Interviewen, backlog bijwerken, kleine stories, reviews lezen, demo's functioneel beoordelen |
| Overdracht | `git push` | Claude commit en pusht op `main` |

Regels voor soepel wisselen:
1. **Alles staat in de repo.** Plannen, beslissingen, backlog en demo-notities zijn bestanden, geen losse chatgesprekken.
2. **Geen branches, geen PR's.** Je werkt met lokale commits op `main` en pusht ze. Binnen de ronde bouw je story voor story, elke story eigen commits. Werk van laptop en telefoon kruist niet, omdat je altijd eerst `git pull` doet.
3. **Voor je op de laptop begint:** `git pull`. Voor je weggaat: `git push`.
4. **Een mijlpaal-tag is je checkpoint.** Na je functionele akkoord op de demo krijgt de stand een tag (bijvoorbeeld `mijlpaal-M2`). Zo kun je altijd terug naar de laatst goedgekeurde versie.
5. **De cloudomgeving moet vanaf nul werken:** `npm install` gevolgd door `npm test` slaagt op een verse kloon, zonder lokale bestanden.

## 5. Kwaliteitspoorten
Een story is pas klaar (Definition of Done) als:
- [ ] Alle acceptatiecriteria zijn afgevinkt.
- [ ] Er is minstens één test case per criterium, en elke test bestond eerst als falende test (rood).
- [ ] `npm test` is volledig groen, ook de oude tests.
- [ ] De reviewer-agent heeft gekeken en alle ernstige punten zijn opgelost.
- [ ] De code volgt de huisstijl in `brand/`.
- [ ] Jij hebt de demo functioneel goedgekeurd (geen codereview nodig).
- [ ] De backlog en, indien nodig, de PRD zijn bijgewerkt.

## 6. Hoe je volgt en bijstuurt
- **Na elke taak** meldt Claude in maximaal 5 regels wat is gedaan, de teststatus, de commits en wat jij moet beslissen.
- **Je kunt altijd ingrijpen:** typ "stop" of druk op Esc, of stuur een nieuwe opdracht.
- **Plan mode (Shift+Tab)** gebruik je als je eerst een plan wilt zien voordat Claude iets wijzigt.
- **Bijsturen kost weinig** zolang het in de PRD, backlog of rondeplan gebeurt. Bijsturen midden in de code is duurder. Daarom zijn de beslismomenten vóór het bouwen.
- **Bij de demo** noteer je drie dingen: wat bevalt, wat moet anders, wat ontbreekt. Dat wordt input voor de volgende ronde.

## 7. Laten evolueren en kopiëren
- **Retro na elke ronde** (`/retro`): Claude stelt drie vragen (wat ging goed, wat kostte te veel tijd, wat passen we aan) en stelt aanpassingen voor aan `CLAUDE.md`, agents en skills. Jij keurt goed.
- **Versies bijhouden:** elke wijziging aan de werkwijze is een commit met "WoW:" aan het begin, zodat je de evolutie kunt terugzien.
- **Kopiëren naar een nieuw project:** maak van deze repo een template-repo (GitHub: Settings, Template repository). Een nieuw project start je met `gh repo create <naam> --template iliankaicosta/<template-naam> --private`. Daarna vul je alleen `CLAUDE.md` (doel) en `brand/` aan.
- **Wat project-specifiek is** (PRD, backlog, rondes, demo's, branding) wis je in de kopie. **Wat algemeen is** (agents, skills, commando's, woordenlijst, runbook) blijft.

## 8. Eerste ronde in de praktijk
1. Zeg "next step" in een chat op de repo. Claude start het interview (skill `prd-interview`).
2. Keur de PRD goed.
3. Laat de backlog genereren (skill `backlog-from-prd`) en keur hem goed.
4. Laat `/start-ronde` 2 tot 3 stories kiezen en het demo-doel opschrijven; keur dat goed.
5. Werk de gekozen stories uit met test cases; laat Claude daarna bouwen, review doen en een demo maken.
6. Doe de retro en pas de werkwijze aan.
