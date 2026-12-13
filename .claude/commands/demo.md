---
description: Maak de demo van de ronde: wat werkt, hoe bekijk je het en welke feedback is nodig
argument-hint: <ronde-nummer>
model: sonnet
---

Maak de demo voor ronde $ARGUMENTS.

1. Lees `docs/project/rondes/ronde-$ARGUMENTS.md` en de commits van deze ronde (`git log`).
2. Draai `npm test` en meld het resultaat. Start de lokale server (`python3 -m http.server -d src`) en noteer hoe Ilian het resultaat zelf kan bekijken (link naar een preview als die bestaat, anders het commando).
3. Gebruik de agent `scribe` om `docs/project/demos/ronde-$ARGUMENTS.md` te schrijven volgens `docs/wow/templates/demo.md`.
4. Eindig met drie vragen aan Ilian: wat bevalt, wat moet anders, wat ontbreekt?
5. Zet de antwoorden daarna in de demo-notitie en maak er nieuwe stories of ideeën van in `docs/project/backlog.md`.
