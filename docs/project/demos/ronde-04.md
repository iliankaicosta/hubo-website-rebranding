# Demo ronde 04

**Datum:** 2026-12-16 (voor tussenstop T3, review op 21 december)
**Teststatus:** 911 groen, 0 rood

**Doel van deze ronde:** Van plan naar klusplan (zie `docs/project/rondes/ronde-04.md`).
**Doel gehaald?** Ja, het verhaal van Emma loopt van begin tot eind: klus beschrijven, maten schuiven, klusplan openen en terugvinden in Mijn projecten. Niet getest op een echte gsm: de camerascan. Zie ook "Wat is bewust nog niet klaar".

## Wat werkt nu
- Planner bovenin de startpagina, met de klus per profiel al ingevuld:
  - Emma: muur slaapkamer schilderen.
  - Jeroen: laminaat living.
  - Karim: badkamermuur betegelen.
- Niveaukeuze in de planner.
- Stap 2: de kamer in 3D, met schuifjes voor de maten op schaal. Scan-demo en verfkleuren zitten in stap 2.
- Mijn klusplan: materiaallijst met prijs en vindplek, en de stappen per niveau.
- Mijn projecten: de lopende en afgeronde klus, met de knop Hervat.
- Sofie staat in de startpagina. Met profiel Emma zegt de site "Dag Emma".
- Nieuwe header, zoekbalk en startpagina, op gsm en op desktop.
- Rode adviseurslink onderaan elke stap.

## Zo bekijk je het zelf
- Online (ook op je gsm): https://iliankaicosta.github.io/hubo-website-rebranding/
- Lokaal: `python3 -m http.server -d src` en open http://localhost:8000

**Draaiboek voor de jury, ongeveer 2 minuten:**
0. Open de site in een nieuw privévenster (Cmd+Shift+N). Dan staan er geen antwoorden van het oefenen in.
1. Kies Emma via de profielknop rechtsboven. Er staat "Dag Emma" en de klus staat al ingevuld.
2. Klik "Maak mijn plan". Stap 1: kies Beginner, dan Volgende.
3. Stap 2: versleep de breedte. De kamer beweegt mee. Dan Volgende.
4. Stap 3: kies het soort muur. Stap 4: kies de afwerking.
5. Klik "Bekijk mijn klusplan": materiaallijst, prijs, waar in de winkel, stappen.
6. Open het menu "Mijn projecten": Emma's lopende en afgeronde klus.

Gsm: dezelfde route via de online link.

## Drie vragen voor Ilian
1. **HUBO Vision:** kun je vóór 21 december leveren wat de bril doet, de huurprijzen en de naam van de expert? Zo niet, dan blijft de gele plaatshouder staan.
2. **"Gratis, in 2 minuten":** mag die zin in de startpagina naast Sofie? Zonder antwoord laten we hem weg.
3. **Camerascan:** werkt `scan-proef.html` op jouw gsm en browser? Zo niet, mogen we een kleine gratis bibliotheek toevoegen? Zonder antwoord blijft het bij "Voorbeeldscan".

## Wat is bewust nog niet klaar
- Animaties voor tegels en laminaat (T4). Die klussen tonen de ruimtetekening zonder animatie.
- Winkel en advies, QR-scherm in de winkel, looproute, vallende U (T4).
- Echte scanner in de flow en de nagebootste iPhone-scan (T5).
- Camerascan-proef (`scan-proef.html`) is nog niet op een echte gsm getest.
- QR, reserveren en account zijn een voorbeeld. Echt reserveren of een echt account bestaat nog niet.
- De tekst en prijzen van HUBO Vision zijn nog niet aangeleverd (gele plaatshouder).
- Bewaarde antwoorden worden per profiel in de browser bewaard. Heb je geoefend als Emma, dan staat haar eigen plan er nog en vervangt het het voorbeeld van dezelfde klus. Gebruik daarom het privévenster.

## Jouw feedback (invullen door Ilian)
- Goedgekeurd door Ilian op 2026-12-17. Zijn punten tijdens de review (klus per profiel, footer, verf, profielwissel, schuifjes op gsm) zijn vóór het akkoord verwerkt, zie `docs/project/feedback.md`.

## Wat we hiermee doen
| Feedback | Actie (story of idee) |
| --- | --- |
| Winkel en advies, QR en looproute, animaties laminaat en tegels, lege pagina's | Voorstel voor ronde 5 |
