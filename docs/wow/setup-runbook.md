# Setup-runbook: de omgeving van nul opnieuw opzetten

Doel: met alleen dit document een werkende ontwikkelomgeving hebben op een Mac en in de cloud (voor werken onderweg).
Commando's staan gescheiden door `;`. Kopieer alleen de commando's, nooit de prompt (`ilian@... %`). Bij `;` gaat Terminal door als een commando faalt, dus lees de uitvoer.

## Deel A: Mac (Apple Silicon)

### A1. Homebrew, Git, GitHub CLI, Node
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)";
brew update;
brew install git gh node;
brew --version; git --version; gh --version; node --version; npm --version
```
Als `brew update` klaagt over `homebrew/core`, is dat meestal onschuldig (oude tap wordt opgeruimd). Voer `brew update` nog een keer uit.

### A2. VS Code en het `code`-commando
1. Installeer VS Code (code.visualstudio.com) en sleep het naar Programma's.
2. Open VS Code, ⇧⌘P, kies **Shell Command: Install 'code' command in PATH**.
3. Sluit Terminal (⌘Q), open het opnieuw en controleer:
```bash
code --version
```

### A3. Git-identiteit en GitHub-login
```bash
git config --global user.name "Ilian Costa";
git config --global user.email "jouw-e-mailadres@voorbeeld.be";
git config --global init.defaultBranch main;
gh auth login;
gh auth status
```
Keuzes bij `gh auth login`: GitHub.com, HTTPS, Authenticate Git: Yes, Login with a web browser.

### A4. Claude Code installeren
```bash
curl -fsSL https://claude.ai/install.sh | bash;
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc;
source ~/.zshrc;
claude --version;
claude doctor
```
Daarna in de projectmap `claude` starten en inloggen met je Claude-account.

### A5. Repo ophalen (op een nieuwe computer)
```bash
mkdir -p ~/Developer;
cd ~/Developer;
gh repo clone iliankaicosta/hubo-website-rebranding;
cd hubo-website-rebranding;
code .
```
Zet projecten liever buiten iCloud-mappen zoals Documenten, omdat `node_modules` duizenden bestanden bevat die iCloud kunnen vertragen.

### A6. VS Code-extensie en instellingen
1. ⇧⌘X, zoek **Claude Code**, installeer de extensie van uitgever **Anthropic**.
2. Instellingen (⇧⌘P, `Open User Settings (JSON)`):
```json
"files.autoSave": "afterDelay",
"files.autoSaveDelay": 1000,
"terminal.integrated.fontFamily": "Menlo, Monaco, 'Courier New', monospace",
"terminal.integrated.letterSpacing": 0,
"terminal.integrated.fontSize": 14
```

### A7. Testopzet voor een statische site (eenmalig)
Het project is een gewone statische site (`src/`) zonder build-stap. Voor tests voegen we alleen Vitest en jsdom toe.
```bash
npm init -y;
npm pkg set type=module;
npm pkg set scripts.test="vitest run";
npm pkg set scripts.test:watch="vitest";
npm install -D vitest jsdom;
npm test
```
Het bestand `vitest.config.js` en de eerste test `tests/smoke.test.js` staan al in de repo. `npm test` moet daarna groen zijn.
Commit `package.json` en `package-lock.json` (nodig voor de cloud en voor CI). `node_modules/` staat al in `.gitignore`.
Alleen als er later een framework of build-stap nodig is (alleen als Ilian dat besluit), komt Vite aan bod.

### A8. Controlelijst Mac
- [ ] `git`, `gh`, `node`, `code`, `claude` geven allemaal een versienummer
- [ ] `gh auth status` toont `iliankaicosta`
- [ ] `claude` start in de projectmap en vraagt geen login meer
- [ ] `npm test` slaagt
- [ ] `git push` werkt

## Deel B: Cloud (werken onderweg)

### B1. GitHub koppelen aan je Claude-account
1. Open de Claude-app of claude.ai, ga naar de instellingen en kies **Connectors**.
2. Koppel **GitHub** en geef toegang tot `hubo-website-rebranding`.
3. Installeer indien gevraagd de **Claude GitHub-app** op je account en kies de repo.

### B2. Een cloudsessie starten
1. Open Claude Code op het web (claude.ai/code) of het Code-gedeelte in de Claude-app.
2. Kies de repo `hubo-website-rebranding` en de branch `main`.
3. Geef een opdracht, bijvoorbeeld `/start-ronde`. Claude kloont de repo, werkt op een branch en opent een pull request.

### B3. Wat de cloudomgeving nodig heeft
- `package.json` en `package-lock.json` zijn gecommit, zodat `npm ci` werkt.
- Geen lokale bestanden of geheimen nodig. Sleutels komen in de omgevingsinstellingen van de cloudsessie, nooit in de repo.
- `npm install` gevolgd door `npm test` slaagt op een verse kloon. Controleer dit lokaal met: `git clone <repo> /tmp/check; cd /tmp/check; npm ci; npm test`.
- Netwerktoegang van de cloudomgeving kan beperkt zijn. Lukt een installatie niet, kijk dan in de omgevingsinstellingen van de cloudsessie.

### B4. Controlelijst cloud
- [ ] De repo is zichtbaar bij het kiezen van een project in de cloudsessie
- [ ] Een testopdracht ("maak een branch met een lege testfile en push") slaagt
- [ ] De pull request verschijnt op GitHub
- [ ] CI (`.github/workflows/test.yml`) draait op die PR en is groen

## Deel C: Van nul alle bestanden van de werkwijze terugzetten
Zijn alleen de instructies beschikbaar? Maak in een lege repo deze bestanden aan (inhoud staat in de template-repo of in de eerdere versie van deze repo):
`CLAUDE.md`, `docs/wow/way-of-working.md`, `docs/wow/woordenlijst.md`, `docs/wow/setup-runbook.md`, `docs/project/prd.md`, `docs/project/backlog.md`, `docs/wow/templates/ronde.md`, `docs/wow/templates/demo.md`, `.claude/agents/{planner,test-writer,builder,reviewer,scribe}.md`, `.claude/skills/{prd-interview,backlog-from-prd}/SKILL.md`, `.claude/commands/{start-ronde,bouw-story,review,demo,retro}.md`, `.github/pull_request_template.md`, `.github/workflows/test.yml`, `vitest.config.js`, `tests/smoke.test.js`.

Tip: maak van deze repo een **template-repo** (GitHub: Settings, vink "Template repository" aan). Dan start je een nieuw project met één commando:
```bash
gh repo create <nieuwe-naam> --template iliankaicosta/hubo-website-rebranding --private --clone
```
