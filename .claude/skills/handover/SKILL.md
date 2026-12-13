---
name: handover
description: Draag de stand van de huidige chat over aan een nieuwe chat, zodat de lange chat kan stoppen en er minder credits opgaan. Gebruik wanneer Ilian "handover", "overdracht" of "nieuwe chat" zegt, of wanneer de chat lang wordt.
---

Doel: een nieuwe, lege chat kan zonder dit gesprek verder. Een lange chat kost bij elk bericht credits, omdat de hele geschiedenis opnieuw meegestuurd wordt. Een verse chat start klein.

De repo is de bron van waarheid (zie `CLAUDE.md`). Zet dus niets in een los bericht dat ook in de repo kan staan.

## Stappen

1. **Controleer de stand.** Draai `git status` en `git log origin/main..HEAD`. Noteer: niet-gecommitte wijzigingen en niet-gepushte commits. We werken op `main` zonder branches en pull requests.
2. **Werk de repo bij, alleen wat nodig is:**
   - `docs/NOTES.md`: huidige stap, status, volgende actie, "Lees nu ook"-lijst en open vragen. Schrijf zo dat iemand zonder dit gesprek het snapt.
   - `docs/project/feedback.md`: elke nieuwe opmerking van Ilian uit deze chat, met de stap waarop ze slaat.
   - Beslissingen die in de chat vielen: in "Beslissingen" in NOTES.
3. **Laat werk niet half achter.** Zijn tests groen? Dan commit en push je op `main` zonder te vragen en meld je dat (afspraak met Ilian). Zijn ze rood of is iets half af, zet dat dan expliciet in NOTES onder "Status", met de reden.
4. **Maak de startprompt.** Geef Ilian één blok om in de nieuwe chat te plakken, maximaal 8 regels, in dit formaat:

   ```
   Verder met HUBO Website Rebranding. Haal de repo op (git pull) en lees CLAUDE.md en docs/NOTES.md.
   Stap: <nummer en naam>. Tussenstop: <T-nummer uit docs/project/storymap.md>.
   Eerst doen: <één concrete actie>.
   Let op: <alleen wat NIET in de repo staat, bijvoorbeeld een mondelinge afspraak; anders weglaten>.
   ```

5. **Rapporteer** in maximaal 5 regels (zie `CLAUDE.md`): wat is bijgewerkt, teststatus, commits en of ze gepusht zijn, de startprompt, en het advies om `/clear` te typen of een nieuwe chat te openen.

## Regels
- Niet de hele chat samenvatten. Alleen wat de volgende chat nodig heeft om de volgende actie uit te voeren.
- Geen geheimen, sleutels of persoonlijke gegevens in NOTES of in de startprompt.
- Verzin niets. Weet je iets niet zeker, zet het bij "Open vragen aan Ilian".
- Wijzig de acht stappen niet; doe je dat toch, werk dan de drie plekken uit `CLAUDE.md` bij.
