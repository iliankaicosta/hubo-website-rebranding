# Demo ronde 06

**Datum:** 2026-12-22 (bijgewerkt voor de review op zondag 27 december; eerste versie van 18 december)
**Teststatus:** 2561 groen, 0 rood
**Status:** alles is gepusht en staat online.

**Doel van deze ronde:** Het hele verhaal werkt, van de home tot "alles in je kar", en we kunnen het aan de jury tonen (zie `docs/project/rondes/ronde-06.md`).
**Doel gehaald?** Dat beslist de review op 27 december. Op 22 december is de hoofdlijn van de route hieronder doorlopen op gsm-formaat (375 px, in een browser op de laptop) en alles werkte. Meubels plaatsen en het mandje omhoog vegen zijn toen niet nagespeeld. Daarbij bleken sommige spullen dubbel in de lijst te staan (materiaal en gereedschap); dat is dezelfde dag hersteld. Nog nooit gedaan: een echte gsm en Safari.

## De demo-route met Emma (ongeveer 5 minuten)

- Online, ook op je gsm: https://iliankaicosta.github.io/hubo-website-rebranding/
- Gebruik een privévenster, dan staan er geen antwoorden van het oefenen in.

1. **Home.** Klik op het profiel-icoon en kies Emma. Haar klus staat al ingevuld. Klik op "Maak mijn plan".
2. **Klusplanner.** Kies "Beginner". Draai de kamer, kies een kleur en zet via "Richt je kamer in" een zetel neer. Ga met "Volgende" door de vragen en sluit af met "Bekijk mijn klusplan".
3. **Mijn klusplan.** Toon de maten, de richtprijs en het materiaal. Leg een stuk gereedschap in het mandje en open het mandje onderaan (op gsm: veeg omhoog).
4. **Winkelmandje.** Pas een aantal aan en klik op "Ik ga bestellen". Je krijgt een waarschuwing over essentieel gereedschap. Kies "Leg alles in mandje" en bestel. Je komt op de bedankpagina.
5. **In de winkel (gsm).** Open het mandje-icoon en kies "Vind je producten in de winkel". Tik op "Scan dit product". Zet de schakelaar op "Fout" en tik op "Voorbeeldscan" ("Klopt niet"), dan "Scan opnieuw", zet hem op "Juist" en tik weer op "Voorbeeldscan". Het product ligt meteen in je kar en de teller loopt op. Met "Haal er weer uit" maak je dat ongedaan. Het volgende product verschijnt vanzelf: klik op "Scan dit product" en herhaal. ("Volgend product" slaat een product over.) Na het laatste product zie je "Reken mijn lijst af" (concept, je betaalt niets).
6. **Zoeken.** Klik op het vergrootglas en typ "laminaat" of je gemeente.

De camera werkt niet op Ilians gsm, dus "Voorbeeldscan" is de vaste weg.

## Wat is nieuw sinds 20 december

- **Zoeken op elke pagina**, voor klussen, producten en winkels.
- **Winkelmandje als eigen pagina**: aantallen aanpassen, gereedschap kopen of per dag huren (1 tot 14 dagen), losse producten toevoegen.
- **Bestellen**: waarschuwing als essentieel gereedschap ontbreekt, en een bedankpagina.
- **Mijn klusplan**: één totaalprijs, een mandje dat onderaan meeloopt, en gereedschap verdeeld in essentieel en handig om te hebben.
- **Winkels en advies**: je eigen winkel en de 3 dichtste eerst, hulp per vakgebied.
- **Eén stijl**: rustige kaarten zonder rand, grote foto's, leesbare tekst, en het logo (gsm) en menu (laptop) in het midden. Op smalle vensters schuift het menu iets naar links.
- **Aanvoelen**: knoppen en panelen reageren zachter, en de 3D-kamer rolt door als je hem loslaat.

### De realistische 3D-kamer (20 december)

De kamer staat nu standaard aan op de klusplanner. Wil je de oude kamer zien? Voeg `?kamer=css` toe aan de link. Die oude kamer verschijnt ook als de telefoon geen WebGL (3D in de browser) kan of als "minder beweging" aanstaat.

- **Uiterlijk.** Licht door het raam met schaduw, materialen met reliëf (planken, visgraat, tegels, pleister) en een hanglamp.
- **Draaien.** De vloer blijft altijd waterpas. Zijwaarts slepen draait de kamer. Omhoog en omlaag slepen kantelt, van boven tot onder.
- **Zoomen.** Met twee vingers (omhoog = in), met het trackpad, met de vergrootglasknoppen en met + en -. De knop "Standaard kijkhoek" zet alles terug.
- **Meubels.** Klik op "Richt je kamer in". Het paneel "Meubels in je kamer" staat rechts (op de gsm onder de kamer). Er zijn geen prijzen: HUBO verkoopt geen meubels, het is alleen om je ruimte zo echt mogelijk te tonen.
  - Kasten: onderkast, hangkast, wastafelkast met lavabo, hoge kast.
  - Wonen: tv-meubel, tv aan de muur, zetel, tafel met stoelen, tapijt.
  - Decoratie: fotokader, plant.
  - Je sleept ze in de kamer. Randen klikken tegen elkaar vast, en een meubel springt vanzelf op wat eronder staat (sinds 26 dec). Ze botsen niet met de deur (ook niet met de draaicirkel) of met het raam. Meubels tegen een muur die naar je toe staat, worden doorzichtig.
- **De opties.** Klik een meubel aan. Er opent een waaier (op gsm een balk onderaan de kamer) met: Muur, Grootte (vaste maten, of je eigen breedte, diepte en hoogte), Kleur (ook elke eigen kleur), Tillen (hoger of lager), Draai, Weg en Sluit. Zo krijg je bv. de tv op de muur met de deur.
- **Op gsm (22 dec).** Als je scrolt blijft de kamer even groot; de knoppen en de witruimte errond verdwijnen en komen terug als je helemaal bovenaan bent. "Volgende" staat vast onderaan, met de richtprijs ernaast. De maten kies je met een rolmeter; houd hem vast om per centimeter te kiezen.
- **Per profiel bewaard.** Je meubels blijven bewaard per profiel. Past een meubel niet meer in een kleinere kamer, dan verdwijnt het even; maak je de kamer weer groter, dan staat het terug op zijn plek. Verslepen kan pas nadat je het meubel aantikt.
- **Profielwissel.** De oude 3D-kamer wordt netjes opgeruimd. Drie wissels na elkaar zijn in de browser getest.

## Wat is bewust nagebootst of niet gebouwd

- **Nagebootst:** bestellen, betalen, inloggen, afspreken, scannen en je plek op de plattegrond. Op de site staat dat erbij.
- **Voorbeelden:** kluspartners, lokale klussers, prijzen van gereedschap en projectfoto's. De 160 winkels zijn echt.
- **HUBO Vision:** weggelaten tot er informatie is.
- **3D-kamer:** geen animaties tijdens het werk en geen scan-animatie. De materialen zijn zelf getekend.

## Welke feedback is nodig

1. **Test op je eigen gsm (nog nooit gedaan).** Loop de route hierboven één keer. Let op: draaien en zoomen met twee vingers, snelheid, het mandje omhoog vegen, en of niets over elkaar ligt.
2. **Beeldbronnen:** welke bron hebben de expertfoto's en de poster, en is een bronvermelding nodig?
3. **HUBO Vision:** wat doet de bril, wat is de huurprijs, hoe heet de expert? Zonder antwoord blijft het weg.
4. **Storymap:** wat komt er in de lege cel Sale/Cool?
5. **Plan zonder niveau:** het materiaal rekent dan met Gemiddeld, het gereedschap met Beginner. Kies één niveau.

## Drie vragen voor Ilian

1. **Wat bevalt?** Denk aan de realistische kamer met meubels, de winkelroute, de winkelpagina, het klusplan met gereedschap en de toegankelijkheid.
2. **Wat moet anders?**
3. **Wat ontbreekt er nog voor jou?**

## Jouw feedback (invullen door Ilian)
- Wat bevalt:
- Wat moet anders:
- Wat ontbreekt:

## Wat we hiermee doen
| Feedback | Actie (story of idee) |
| --- | --- |
| | |
