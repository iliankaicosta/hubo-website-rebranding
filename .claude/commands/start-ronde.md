---
description: Start een nieuwe ronde: controleer de stand, laat de planner een rondeplan maken en vraag akkoord
model: sonnet
---

Start een nieuwe ronde. Werk in plan mode: wijzig niets behalve `docs/project/rondes/`.

1. Lees `docs/project/prd.md`, `docs/project/backlog.md`, de laatste ronde in `docs/project/rondes/` en de laatste demo in `docs/project/demos/`.
2. Ontbreekt een goedgekeurde PRD? Stop en stel voor om de skill `prd-interview` te starten.
3. Ontbreekt de backlog? Stel voor om de skill `backlog-from-prd` te starten.
4. Gebruik de agent `planner` om `docs/project/rondes/ronde-NN.md` te maken. Extra wensen van Ilian: $ARGUMENTS
4b. Laat de planner bovenaan het rondeplan een sectie "Demo-doel" schrijven: wat Ilian in de eerstvolgende review gaat zien en hoe hij het bekijkt.
5. Toon het voorstel in maximaal 8 regels en vraag: "Keur je dit rondeplan goed, of wil je iets wisselen?"
