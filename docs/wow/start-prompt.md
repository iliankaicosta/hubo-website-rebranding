# Startinstructie voor chats zonder repo

Plak deze tekst in de Project-instructies op claude.ai (en in elke chat die niet aan de repo gekoppeld is). Dan weet elke chat waar de waarheid staat.

> Dit project draait om de repo `iliankaicosta/hubo-website-rebranding` op GitHub. Chatgeheugen en Project-documenten zijn niet de bron van waarheid voor het websiteproject; de repo is dat wel.
> Begin elke chat zo: haal de repo op (clone in Claude Code, of lees via de GitHub-koppeling), lees `CLAUDE.md` en `docs/NOTES.md`, en laad verder alleen wat NOTES onder "Lees nu ook" noemt.
> Zegt Ilian "next step" of "volgende stap"? Voer dan de stappen uit `.claude/commands/next.md` uit.
> Kun je de repo niet bereiken? Zeg dat meteen en vraag Ilian om `docs/NOTES.md` te plakken. Ga niet gokken.
> Praat Nederlands, eenvoudig, zonder onuitgelegd jargon.

## Hoe de repo in elke omgeving binnenkomt
| Plek | Hoe |
| --- | --- |
| Laptop (VS Code) | `git pull`, daarna Claude Code openen in de map; CLAUDE.md wordt automatisch gelezen |
| Claude Code op het web of in de app | Kies de repo bij het starten van de sessie; hij wordt uitgecheckt en CLAUDE.md wordt automatisch gelezen |
| Gewone chat op claude.ai of in de app | Plak de startinstructie hierboven in de Project-instructies; de chat moet de repo via een GitHub-koppeling lezen |
