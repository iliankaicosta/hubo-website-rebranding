---
description: Bouw één story test-first (rood, groen, refactor) rechtstreeks op main
argument-hint: <story-id, bv. US-01.2>
model: sonnet
---

Bouw story $ARGUMENTS volgens de werkwijze.

1. Lees de story, de acceptatiecriteria en de test cases in `docs/project/backlog.md`. Staat de story niet in het huidige rondeplan, stop en meld dat.
2. Werk op `main` (geen branches, besluit van Ilian). Doe eerst `git pull`.
3. **Rood:** gebruik de agent `test-writer`. Toon dat de nieuwe tests falen.
4. **Groen en refactor:** gebruik de agent `builder`. `npm test` moet volledig groen zijn.
5. Zet de story op `In review` in `docs/project/backlog.md`.
6. Commit (één gedrag per commit, tests groen). Push pas nadat `/review` geen ernstige punten meer heeft.
7. Rapporteer in maximaal 5 regels volgens `CLAUDE.md`. Voer zelf **geen** review uit; dat doet `/review`.
