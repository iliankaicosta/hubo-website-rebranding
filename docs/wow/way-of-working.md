# Way of Working

Een herbruikbare werkwijze voor bouwen met Claude: plannen, bouwen, controleren en demonstreren in korte rondes.
Geschreven voor Ilian, die met jargon nog aan het wennen is. Elke term staat uitgelegd in `woordenlijst.md`.

## 1. Het idee in één alinea
Je werkt in rondes van 1 tot 3 dagen. Aan het begin interviewt Claude jou, zodat er een PRD (productdocument) en een backlog (lijst van stories) ontstaan. Elke ronde kies jij een paar stories, Claude bouwt ze test-first, een aparte reviewer controleert, en je krijgt een demo. Jij beslist op vaste momenten. Alles staat in de repo, dus je kunt vanaf je laptop of je telefoon verder.

## 2. De fasen

| # | Fase | Doel | Jouw beslismoment | Output (bestand) |
| --- | --- | --- | --- | --- |
| 0 | Setup | Omgeving staat, repo gekoppeld | Werkt `npm test` op laptop en in de cloud? | `docs/wow/setup-runbook.md` |
| 1 | Interview | Claude achterhaalt wat je wilt | Klopt de samenvatting van jouw antwoorden? | `docs/project/interview-notes.md` |
| 2 | PRD | Wat we bouwen, voor wie, waarom en wat niet | PRD goedkeuren | `docs/project/prd.md` |
| 3 | Backlog | Use cases, stories en test cases | Volgorde en omvang goedkeuren | `docs/project/backlog.md` |
| 4 | Rondeplan | Kies 2 tot 5 stories voor deze ronde | Rondeplan goedkeuren | `docs/project/rondes/ronde-NN.md` |
| 5 | Bouwen (TDD) | Per story: rood, groen, refactor | Alleen bij vragen of blokkades | Branch met commits |
| 6 | Review | Onafhankelijke controle voor samenvoegen | Pull request goedkeuren of terugsturen | PR met review-commentaar |
| 7 | Demo | Werkend resultaat zien en bijsturen | Doorgaan, bijsturen of stoppen | `docs/project/demos/ronde-NN.md` |
| 8 | Retro | Wat leerden we, wat passen we aan in de werkwijze | Aanpassingen aan de werkwijze goedkeuren | Wijzigingen in `.claude/` en `docs/` |

Fase 1 en 2 doe je één keer per project (en opnieuw bij grote wijzigingen). Fase 3 tot 8 herhaal je elke ronde.

## 3. Wie, welk model, hoeveel denkwerk

**Model** betekent hoe krachtig en duur Claude is. **Effort** betekent hoe diep het nadenkt. Hogere keuzes zijn beter bij moeilijke beslissingen en onnodig duur bij simpele klussen.

| Fase | Agent of skill | Model | Effort | Waarom |
| --- | --- | --- | --- | --- |
| Interview | skill `prd-interview` | Opus | Hoog | Goede vragen stellen en doorvragen vraagt de meeste scherpte |
| PRD schrijven | skill `prd-interview` (tweede deel) | Opus | Midden | Samenvatten en structureren van wat jij zei |
| Backlog maken | skill `backlog-from-prd` | Opus | Midden | Goed knippen in kleine, testbare stories |
| Rondeplan | commando `/start-ronde`, agent `planner` | Sonnet | Midden | Kiezen en ordenen, in plan mode (alleen plannen) |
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
| Goed voor | Bouwen, debuggen, designwerk bekijken in de browser | Interviewen, backlog bijwerken, kleine stories, reviews lezen, PR's goedkeuren |
| Overdracht | `git push` | Claude pusht een branch en opent een PR |

Regels voor soepel wisselen:
1. **Alles staat in de repo.** Plannen, beslissingen, backlog en demo-notities zijn bestanden, geen losse chatgesprekken.
2. **Eén story per branch.** Zo kruisen werk van laptop en telefoon elkaar nooit.
3. **Voor je op de laptop begint:** `git pull`. Voor je weggaat: `git push`.
4. **Een PR is je checkpoint.** Onderweg keur je een PR goed of stuur je hem terug met een opmerking.
5. **De cloudomgeving moet vanaf nul werken:** `npm install` gevolgd door `npm test` slaagt op een verse kloon, zonder lokale bestanden.

## 5. Kwaliteitspoorten
Een story is pas klaar (Definition of Done) als:
- [ ] Alle acceptatiecriteria zijn afgevinkt.
- [ ] Er is minstens één test case per criterium, en elke test bestond eerst als falende test (rood).
- [ ] `npm test` is volledig groen, ook de oude tests.
- [ ] De reviewer-agent heeft gekeken en alle ernstige punten zijn opgelost.
- [ ] De code volgt de huisstijl in `brand/`.
- [ ] De PR heeft een duidelijke beschrijving en jij hebt goedgekeurd.
- [ ] De backlog en, indien nodig, de PRD zijn bijgewerkt.

## 6. Hoe je volgt en bijstuurt
- **Na elke taak** meldt Claude in maximaal 5 regels wat is gedaan, de teststatus, de branch en wat jij moet beslissen.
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
1. Start `/start-ronde` en beantwoord de interviewvragen (skill `prd-interview`).
2. Keur de PRD goed.
3. Laat de backlog genereren (skill `backlog-from-prd`) en keur hem goed.
4. Kies samen 2 tot 3 stories als ronde 1.
5. Laat Claude bouwen, review doen en een demo maken.
6. Doe de retro en pas de werkwijze aan.
