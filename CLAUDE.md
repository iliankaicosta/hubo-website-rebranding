# HUBO Website Rebranding

Rebranding van de HUBO-website, ontwikkeld vanaf twee plekken die synchroniseren via GitHub:
- Laptop: Claude Code in VS Code op Ilians MacBook.
- Onderweg: Claude-chats (Claude-app of claude.ai/code) die aan deze repo werken.

Gebouwd in kleine rondes, test-first, met een demo na elke ronde.

## Start van elke chat (op elk toestel)
1. Haal de repo op: `git pull` (laptop) of de verse checkout (cloud). Chatgeheugen en Project-documenten zijn nooit de bron van waarheid.
2. Lees `docs/NOTES.md`. Daar staat de huidige stap van de acht stappen, de volgende actie en welke bestanden je nog moet lezen. Laad niets extra.
3. Zegt Ilian "next step" of "volgende stap"? Voer `.claude/commands/next.md` uit.
4. Sluit elke werksessie af met een bijgewerkte `docs/NOTES.md` en nieuwe feedback in `docs/project/feedback.md`, zodat de volgende chat zonder dit gesprek verder kan.
Chat zonder repo? Zie `docs/wow/start-prompt.md`.

## Structuur
- `src/`: de website (gewone statische HTML/CSS/JS). Bekijken: open `src/index.html` of draai `python3 -m http.server -d src`.
- `src/css/styles.css`: design tokens (kleuren, lettertypes) staan in `:root`. Pas de huisstijl daar eerst aan.
- `src/assets/images/`: afbeeldingen van de site.
- `brand/`: huisstijl, logo's en bronbestanden (alleen referentie, wordt niet getoond op de site).
- `tests/`: automatische tests (Vitest met jsdom).
- `docs/NOTES.md`: beslissingen en open TODO's, zodat elke sessie de context oppikt.
- `docs/project/`: **wat we bouwen**: PRD, backlog, interviewnotities, rondes en demo's.
- `docs/wow/`: **hoe we werken** (way of working): werkwijze, woordenlijst, setup-runbook, changelog en sjablonen. Houd dit gescheiden van `docs/project/`.
- `.claude/` en `.github/`: agents, skills, commando's, PR-sjabloon en CI van de werkwijze.

## Hoe we werken
De volledige werkwijze staat in `docs/wow/way-of-working.md`. Jargon uitgelegd: `docs/wow/woordenlijst.md`.
De stappen staan op drie plekken die gelijk moeten blijven: `docs/NOTES.md` (bron), `docs/wow/way-of-working.md` en `README.md`. Wijzig je de stappen, werk dan alle drie bij en noteer het in `docs/wow/wow-changelog.md`.
Lees aan het begin van elke sessie `docs/NOTES.md`; de rest laad je alleen als NOTES erom vraagt.

## Regels die altijd gelden
1. **Test eerst (TDD).** Schrijf een falende test, toon dat hij faalt (rood), schrijf de minimale code (groen), ruim daarna op (refactor). Geen productiecode zonder test.
2. **Klein werken.** Eén branch en één pull request per ronde. Binnen die branch bouw je story voor story, met één gedrag per commit en tests groen na elke story.
3. **Tests moeten groen zijn** vóór elke commit en vóór elke pull request.
4. **Nooit rechtstreeks op `main`.** `main` is de stabiele, werkende versie. Werk op een branch, maak een pull request en wacht op akkoord van Ilian.
5. **Nooit** geheimen, sleutels of wachtwoorden in de repo. Gebruik `.env` (staat in `.gitignore`).
6. **Geen force-push**, geen geschiedenis herschrijven, geen bestanden verwijderen buiten de huidige story.
7. **Twijfel je over wat gevraagd wordt?** Stel één duidelijke vraag in plaats van te gokken.
8. **Het brandbook is bindend.** `brand/Brandbook_HUBO.pdf` (tekstversie: `brand/brandbook.md`) bepaalt logo, kleuren en lettertypes van de site. Wijk er niet van af zonder akkoord van Ilian. Het logo mag alleen worden gebruikt zoals in het brandbook.

## Technische regels
- Houd het eenvoudig: geen build-stap of framework, tenzij Ilian erom vraagt. Test-tooling (Vitest) is alleen voor ontwikkeling en telt niet als build-stap.
- Mobile-first, responsive en toegankelijk (alt-teksten, contrast, semantische HTML).
- Gebruik de CSS-variabelen in `:root`; zet merkkleuren nergens anders hard in de code.
- Kleine, gerichte commits met een duidelijke boodschap.

## Synchroniseren tussen laptop en cloud
- Branches: `feature/ronde-NN` op de laptop, `claude/ronde-NN` in cloudsessies (NN = rondenummer). Eén pull request per ronde naar `main`, geopend bij de eerste story en bijgewerkt per story. Losse documentwijzigingen (werkwijze, huisstijlbesluit) mogen een eigen kleine PR krijgen.
- Laptop: `git pull` voor je begint, `git push` als je klaar bent.
- Beslissingen en open TODO's komen in `docs/NOTES.md`.

## Rapportage na elke taak (max. 5 regels)
- Wat is gedaan, in gewone taal.
- Teststatus (aantal groen/rood).
- Branch of PR-link.
- Wat Ilian nu moet beslissen of controleren.

## Taal en stijl
- Gesprekken en documenten in het Nederlands, eenvoudig en zonder onuitgelegd jargon. Gebruik termen uit `docs/wow/woordenlijst.md`.
- Code, bestandsnamen en commentaar in het Engels.
- Commitberichten: korte Engelse zin in de gebiedende wijs ("Add search bar").

## Commando's
- Site bekijken: `python3 -m http.server -d src` en open http://localhost:8000
- Eenmalig installeren: `npm install`
- Tests draaien: `npm test`
- Tests blijven draaien tijdens het werken: `npm run test:watch`
