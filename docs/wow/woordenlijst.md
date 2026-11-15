# Woordenlijst: jargon in gewone taal

| Term | In gewone taal | Voorbeeld bij Hubo |
| --- | --- | --- |
| PRD (product requirements document) | Eén document dat vastlegt wat we bouwen, voor wie, waarom en wat we bewust niet bouwen. | "De nieuwe site moet bezoekers sneller naar de juiste afdeling brengen." |
| Interview | Claude stelt jou vragen, één voor één, om de PRD te vullen. Jij hoeft niets te schrijven. | "Wie bezoekt de site het vaakst en wat komen ze doen?" |
| Backlog | De lijst van alles wat nog gebouwd moet worden, op volgorde van belang. | Een lijst met 30 stories, de belangrijkste bovenaan. |
| UC (use case) | Een doel dat een bezoeker wil bereiken. Een UC is een groep van stories. | "Een klant vindt een product en ziet waar het te koop is." |
| Story | Eén klein stuk werk binnen een UC: "Als [wie] wil ik [wat], zodat [waarom]". Klein genoeg voor één sessie. | "Als bezoeker wil ik een zoekbalk, zodat ik snel een product vind." |
| Acceptatiecriteria | Het afvinklijstje waaraan je ziet dat een story klaar is. | "Zoeken op een deel van de naam geeft resultaten." |
| TC (test case) | Een concrete controle: doe dit, verwacht dat. Elke story heeft er minstens één; zo valideer je dat de story echt werkt. | "Typ 'boor' in de zoekbalk, zie minstens één boormachine." |
| TDD (test-driven development) | Eerst de test schrijven, dan pas de code. Zo weet je zeker dat de code doet wat je vroeg. | De test voor de zoekbalk bestaat vóór de zoekbalk. |
| Rood, groen, refactor | De drie stappen van TDD: test faalt (rood), code laat hem slagen (groen), daarna wordt de code netter gemaakt zonder iets stuk te maken. | Rood: zoektest faalt. Groen: zoekfunctie werkt. Refactor: opruimen. |
| Ronde (iteratie, sprint) | Een korte periode (1 tot 3 dagen) waarin je een kleine set stories bouwt en afsluit met een demo. | Ronde 1: homepage en navigatie. |
| Demo | Een werkende versie laten zien en feedback ophalen. Jij beslist wat er daarna gebeurt. | Preview van de nieuwe homepage. |
| Review | Een tweede, onafhankelijke controle van de code door een andere agent, zodat niet dezelfde "hersenen" hun eigen werk beoordelen. | De reviewer-agent leest de wijzigingen en meldt problemen. |
| Repo (repository) | De map met alle code en documenten, bewaard op GitHub. | `hubo-website-rebranding` |
| Branch | Een veilige kopie van de code om aan te werken zonder het origineel te beschadigen. | `feature/zoekbalk` |
| Commit | Een opgeslagen momentopname met een korte beschrijving. | "Add search bar" |
| PR (pull request) | Een voorstel om een branch samen te voegen met de hoofdcode. Hier doe je de review en geef jij akkoord. | PR "Zoekbalk" wacht op jouw akkoord. |
| Merge | De wijzigingen van een branch echt in de hoofdcode opnemen. | Na akkoord: PR gemerged. |
| Agent / subagent | Een gespecialiseerde Claude met eigen instructies en beperkte rechten, bijvoorbeeld "alleen lezen en commentaar geven". | De reviewer mag niets aanpassen. |
| Skill | Een herbruikbare handleiding die Claude volgt voor een vaste klus. | Skill `prd-interview`. |
| Slash command | Een opdracht die je intypt met een `/` en die een vaste werkwijze start. | `/start-ronde` |
| Model | Hoe slim, snel en duur Claude is. Haiku is snel en goedkoop, Sonnet is de allrounder, Opus is het sterkst bij moeilijke keuzes. | Opus voor reviews, Sonnet voor bouwen. |
| Effort | Hoeveel Claude nadenkt voor het antwoordt. Meer is beter bij moeilijke taken, maar langzamer en duurder. | Hoog bij review, laag bij tekstjes aanpassen. |
| Plan mode | Claude mag alleen nadenken en een plan voorleggen, niets wijzigen. In Claude Code met Shift+Tab. | Eerst plan mode, dan pas bouwen. |
| CI (continuous integration) | Een robot op GitHub die na elke wijziging automatisch alle tests draait. | Rood kruisje op een PR = tests falen. |
| Definition of Done (DoD) | De vaste checklist die elke story moet halen voor hij als klaar telt. | Zie `docs/wow/way-of-working.md`, sectie 5. |
| MVP | De kleinste versie die al nut heeft. Je bouwt die eerst. | Alleen homepage, productpagina en contact. |
| CLAUDE.md | Het geheugenbestand in de repo dat Claude bij elke sessie leest. | Staat in de root van de repo. |
| Template-repo | Een lege repo met de volledige werkwijze erin, die je kopieert voor een nieuw project. | `wow-template` |
