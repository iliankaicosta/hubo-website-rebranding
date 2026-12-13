---
description: Laat de reviewer-agent een branch of pull request onafhankelijk controleren
argument-hint: <story-ID, commitbereik of ronde>
model: opus
---

Laat de agent `reviewer` de wijzigingen van $ARGUMENTS controleren.

1. Bepaal de te controleren commits op `main` (bijvoorbeeld `git log origin/main..HEAD` of de commits van de story).
2. Start de agent `reviewer` met de story-ID (of de stories van de ronde) en de vraag om het oordeel in het vaste formaat. Bij een ronde beoordeelt hij per story.
3. Zet het resultaat in je antwoord. Ilian doet geen codereview, dus vertaal bevindingen naar gewone taal.
4. Vat samen in maximaal 5 regels en vraag Ilian: pushen, laten aanpassen of terugdraaien?
5. Push alleen na groene tests en geen ernstige punten. Het functionele akkoord op de demo is aan Ilian.
