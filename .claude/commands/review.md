---
description: Laat de reviewer-agent een branch of pull request onafhankelijk controleren
argument-hint: <PR-nummer, branchnaam of story-ID>
model: opus
---

Laat de agent `reviewer` de wijzigingen van $ARGUMENTS controleren.

1. Haal de branch of PR op (`gh pr checkout` of `git switch`).
2. Start de agent `reviewer` met de story-ID (of de stories van de ronde) en de vraag om het oordeel in het vaste formaat. Bij een ronde-PR beoordeelt hij per story.
3. Plaats het resultaat als commentaar op de PR (`gh pr comment`).
4. Vat samen in maximaal 5 regels en vraag Ilian: goedkeuren, laten aanpassen of afkeuren?
5. Voeg zelf **niets** samen. Alleen Ilian geeft akkoord om te mergen.
