---
name: backlog-from-prd
description: Zet een goedgekeurde PRD om in een backlog met use cases (UC's), stories en test cases (TC's). Gebruik nadat de PRD is goedgekeurd of wanneer de PRD verandert.
---

# Backlog uit de PRD

Doel: `docs/project/backlog.md` vullen met use cases, kleine stories en test cases waarmee elke story gevalideerd wordt.

## Werkwijze
1. Lees `docs/project/prd.md` volledig. Werk alleen met een goedgekeurde PRD.
2. **Use cases:** maak per bezoekersdoel uit de PRD een UC met een ID (`UC-01`, `UC-02`...), een titel en één zin.
3. **Stories:** knip elke UC in stories die elk in één sessie af kunnen (`US-01.1`, `US-01.2`...). Schrijf ze als: *Als [wie] wil ik [wat], zodat [waarom].*
4. **Acceptatiecriteria:** geef elke story 2 tot 5 afvinkbare criteria.
5. **Test cases:** geef elk criterium minstens één TC (`TC-01.1.a`) in de vorm: *Gegeven [situatie], wanneer [handeling], dan [verwachte uitkomst].*
6. **Volgorde:** zet de stories in volgorde van waarde en afhankelijkheid. Markeer de MVP-stories.
7. **Grootte:** is een story te groot voor één sessie, knip hem verder.
8. **Traceerbaarheid:** koppel elke story aan een regel uit de PRD ("PRD §3.2").

## Eindcontrole voor Ilian
- Elke UC heeft stories, elke story heeft criteria, elk criterium heeft een TC.
- Geen enkele story bevat iets wat niet in de PRD staat. Nieuwe ideeën komen in een lijst "Ideeën voor later".
- Toon een overzichtstabel (UC, aantal stories, MVP ja of nee) en vraag: "Keur je volgorde en omvang goed?"

## Statussen in de backlog
`Idee`, `Klaar om te bouwen`, `Bezig`, `In review`, `Klaar`.
