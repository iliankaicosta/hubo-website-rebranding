---
description: Bouw één story test-first (rood, groen, refactor) op een eigen branch
argument-hint: <story-id, bv. US-01.2>
model: sonnet
---

Bouw story $ARGUMENTS volgens de werkwijze.

1. Lees de story, de acceptatiecriteria en de test cases in `docs/project/backlog.md`. Staat de story niet in het huidige rondeplan, stop en meld dat.
2. Maak een branch `feature/<korte-naam>` vanaf een bijgewerkte `main`.
3. **Rood:** gebruik de agent `test-writer`. Toon dat de nieuwe tests falen.
4. **Groen en refactor:** gebruik de agent `builder`. `npm test` moet volledig groen zijn.
5. Zet de story op `In review` in `docs/project/backlog.md`.
6. Push de branch en open een pull request met de beschrijving uit `.github/pull_request_template.md`.
7. Rapporteer in maximaal 5 regels volgens `CLAUDE.md`. Voer zelf **geen** review uit; dat doet `/review`.
