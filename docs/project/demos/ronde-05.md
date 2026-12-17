# Demo ronde 05

**Datum:** 2026-12-17 (eerder klaar dan de geplande review van 23 december)
**Teststatus:** 1084 groen, 0 rood

**Doel van deze ronde:** Elk menu-item leidt naar een echte pagina. Je neemt je klusplan mee naar de winkel. Laminaat en tegels bewegen in de 3D-kamer (zie `docs/project/rondes/ronde-05.md`).
**Doel gehaald?** Ja, de vijf stories zijn af. Eén ding niet: de vallende U (US-01.7). Zie "Wat is bewust nog niet klaar".

## Wat werkt nu
- **Winkels en advies:** kies een winkel (adres, uren, kaart). Drie adviseurs, met die van jouw klus bovenaan. Emma ziet Sofie eerst, Karim ziet Amina eerst. Maak een afspraak in 3 stappen. De bevestiging is een concept.
- **Vakmensen:** een vaste lijst van 3, gemarkeerd als voorbeeld.
- **Producten:** 14 producten met voorbeeldprijs, voorraad, gang en rek. Filter op een klus. Onder elke klus staat "Maak mijn plan".
- **Inspiratie en uitleg:** vier klussen met duur, niveau en stappen. Met "Start deze klus" open je de klus in de planner.
- **Winkelschermen op de gsm:**
  - Plan tonen. Je komt er via de QR-code (vierkant plaatje) of via "Toon in de winkel" op Mijn klusplan. "Deel mijn maten" staat uit.
  - Looproute: producten op volgorde van gang en rek. Een product zonder voorraad zegt "Niet op voorraad".
- **3D-kamer:** laminaat (planken, rij per rij op de vloer) en tegels (rij per rij op de achterwand). De verf blijft vlak.
- **Menu:** alle menu-items openen een echte pagina. Geen "komt eraan" meer.

## Zo bekijk je het zelf
- Online (ook op je gsm): https://iliankaicosta.github.io/hubo-website-rebranding/
- Lokaal: `python3 -m http.server -d src` en open http://localhost:8000
- Gebruik een privévenster (Cmd+Shift+N). Dan staan er geen antwoorden van het oefenen in.

**Desktop, ongeveer 3 minuten**
1. Kies Emma en open Winkels en advies. Sofie staat bovenaan. Maak een afspraak.
2. Wissel naar Jeroen, stap 2: de planken komen rij per rij.
3. Wissel naar Karim, stap 2: de tegels komen rij per rij op de muur.
4. Open Producten en filter op een klus.
5. Open Inspiratie en uitleg, en kies "Start deze klus".

**Gsm, ongeveer 2 minuten**
1. Open Emma's klusplan en tik op "Toon in de winkel". Je plan opent.
2. Tik op "Start mijn looproute".
3. Open Winkels en advies, Producten en Inspiratie. Alles past zonder opzij te scrollen.

## Wat is bewust nog niet klaar
- **Vallende U (US-01.7):** niet gebouwd. Gaat naar T5 of de buffer.
- Scannen in de winkel, "4 van 12 in je kar", de nagebootste iPhone-scan en de grote toegankelijkheidscontrole: T5.
- Animaties en de QR nog niet op een echte iPhone of gsm bekeken.
- De QR neemt je ingevulde antwoorden niet mee. Je ziet het voorbeeldplan van het profiel.
- Op Inspiratie toont de kaart "Wandrek ophangen" een lege muur zonder rek.
- De filterknoppen op Producten zijn rond. De rest van de site is hoekiger.
- Afspraak en "Roep een expert" zijn concept. Er wordt niets echt gemaakt.
- HUBO Vision-blok: weggelaten, want er is nog geen tekst.
- Geen winkelmandje, video's of productpagina.

## Drie vragen voor Ilian
1. Wat bevalt? Denk aan het menu, de winkelpagina en de schermen op de gsm.
2. Wat moet anders?
3. Wat ontbreekt er nog voor jou?

## Jouw feedback (invullen door Ilian)
- Wat bevalt:
- Wat moet anders:
- Wat ontbreekt:

## Wat we hiermee doen
| Onderwerp | Voorstel, nog niet besproken |
| --- | --- |
| Vallende U, scanner, "in je kar", iPhone-scan, toegankelijkheid | T5 (vanaf 27 december) of buffer |
| QR neemt antwoorden niet mee, wandrek-kaart, filterknoppen, iPhone-test | Open punt, besluit na jouw feedback |
