# Hubo Website Rebranding

Een rebranding van de Hubo-website, gebouwd in korte rondes met Claude: eerst plannen en interviewen, dan test-first bouwen, dan een review met demo. Alles staat in deze repo, dus je kunt vanaf je laptop of je telefoon verder.

**De site bekijken:** [https://iliankaicosta.github.io/hubo-website-rebranding/](https://iliankaicosta.github.io/hubo-website-rebranding/) (wordt automatisch bijgewerkt na elke push met groene tests).

**Waar staan we nu?** Open [`docs/NOTES.md`](docs/NOTES.md). Daar staat de huidige stap en wat er als volgende gebeurt.

## Verdergaan in één woord
Open een chat of sessie op deze repo en zeg **"next step"** (of "volgende stap"). Claude leest `docs/NOTES.md`, doet de volgende actie, vraagt jouw akkoord en schrijft de nieuwe stand terug in de repo. Een andere chat kan daarna zonder jouw gesprek verder.

| Waar je werkt | Hoe je start |
| --- | --- |
| Laptop (VS Code) | `git pull`, open Claude Code in de map en zeg "next step" |
| Onderweg (Claude-app of claude.ai/code) | Kies de repo bij het starten van de sessie en zeg "next step" |
| Gewone chat zonder repo | Plak de tekst uit [`docs/wow/start-prompt.md`](docs/wow/start-prompt.md) in de Project-instructies. Kan de chat de repo niet lezen, plak dan `docs/NOTES.md` erin |

## De acht stappen
Jij beslist aan het einde van elke stap. Zonder jouw akkoord gaat Claude niet verder.

| # | Stap | Wat gebeurt er | Jij beslist |
| --- | --- | --- | --- |
| 1 | Onderzoek en interview | Claude stelt je vragen, één per keer, over doel, bezoekers, inhoud en stijl | Klopt de samenvatting? |
| 2 | PRD verfijnen | Claude schrijft op wat we bouwen en wat niet, met eerste use cases en stories | PRD goedgekeurd |
| 3 | Backlog | De lijst van stories, gegroepeerd per use case, op volgorde | Volgorde en omvang |
| 4 | Planning | Claude kiest de stories voor de volgende ronde en zegt wat je in de eerstvolgende review zult zien (het demo-doel) | Is dit wat je wilt zien? |
| 5 | Uitwerken | Elke gekozen story krijgt een afvinklijst en test cases | Test cases kloppen |
| 6 | Bouwen, test-first | Eerst een falende test, dan de code, dan opruimen | Alleen bij vragen |
| 7 | Review en demo | Een tweede Claude controleert de code, jij krijgt een demo en doet de functionele review | Demo functioneel goedgekeurd |
| 8 | Feedback verwerken | Loopt door alle stappen: elke opmerking van jou wordt vastgelegd en verwerkt | Verwerking per stap |

Na stap 7 begint de volgende ronde bij stap 4. Verandert het doel, dan ga je terug naar stap 1 of 2.
De volledige uitleg (model en effort per stap, kwaliteitspoorten, bijsturen) staat in [`docs/wow/way-of-working.md`](docs/wow/way-of-working.md).

## Waar staat wat
| Map of bestand | Inhoud |
| --- | --- |
| `docs/NOTES.md` | De stand: huidige stap, volgende actie, wat gelezen moet worden |
| `docs/project/` | Wat we bouwen: PRD, backlog, interviewnotities, rondes, demo's, feedback |
| `docs/wow/` | Hoe we werken: werkwijze, woordenlijst, setup-runbook, changelog, sjablonen |
| `CLAUDE.md` | De vaste regels die Claude bij elke sessie leest |
| `.claude/` | Agents, skills en commando's van de werkwijze |
| `src/` | De website (gewone HTML, CSS en JavaScript) |
| `brand/` | Logo en huisstijl, alleen als referentie |
| `tests/` | Automatische tests |

## Commando's
| Commando | Doet |
| --- | --- |
| `/next` | Gaat door met de volgende stap (hetzelfde als "next step") |
| `/start-ronde` | Maakt het rondeplan en het demo-doel (stap 4) |
| `/bouw-story` | Bouwt één story test-first (stap 6) |
| `/review` | Laat de reviewer de wijzigingen controleren (stap 7) |
| `/demo` | Maakt de demo van de ronde (stap 7) |
| `/retro` | Terugblik op de ronde en voorstellen om de werkwijze te verbeteren |

## Vaste afspraken (kort)
- Eerst een falende test, dan pas de code. Tests moeten groen zijn voor elke commit.
- Werk rechtstreeks op `main` met lokale commits en push daarna. Geen branches of pull requests. Een tweede Claude controleert de code; jij doet alleen functionele review.
- Geen geheimen in de repo.
- Gesprekken en documenten in eenvoudig Nederlands; code en commitberichten in het Engels.
- De volledige lijst staat in `CLAUDE.md`.

## De site bekijken en testen
- Bekijken: `python3 -m http.server -d src` en open http://localhost:8000
- Eenmalig installeren: `npm install`
- Tests draaien: `npm test`
- Alles vanaf nul opzetten (Mac en cloud): [`docs/wow/setup-runbook.md`](docs/wow/setup-runbook.md)

## Jargon
Een term die je niet kent (PRD, TDD, PR, backlog)? Zie [`docs/wow/woordenlijst.md`](docs/wow/woordenlijst.md).

## De werkwijze aanpassen of kopiëren
- De stappen staan op drie plekken: `docs/NOTES.md` (de bron, die Claude leest), `docs/wow/way-of-working.md` (uitleg) en deze README (samenvatting voor mensen). Wijzig je de stappen, werk dan alle drie bij en noteer het in `docs/wow/wow-changelog.md` met een commit die met `WoW:` begint.
- Nieuw project met dezelfde werkwijze: maak van deze repo een template-repo en wis daarna de projectspecifieke delen (`docs/project/`, `brand/`, `src/`). Zie het einde van `docs/wow/way-of-working.md`.
