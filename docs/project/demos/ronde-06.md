# Demo ronde 06

**Datum:** 2026-12-20 (bijgewerkt voor de review op zondag 27 december; eerste versie van 18 december)
**Teststatus:** 1922 groen, 0 rood
**Status:** alles is gepusht (laatste wijziging: a5ac12c). De site staat online.

**Doel van deze ronde:** Het hele verhaal werkt, van de home tot "alles in je kar", en we kunnen het aan de jury tonen (zie `docs/project/rondes/ronde-06.md`).
**Doel gehaald?** Nog niet vastgesteld, dat beslist de review op 27 december. Volgens de tests en de reviewer werkt het hele verhaal: winkelroute, planner, klusplan, projecten, winkelpagina en de nieuwe realistische 3D-kamer met meubels. Twee dingen zijn nog nooit echt gecontroleerd: de gsm (draaien, zoomen, snelheid) en de keuzes onderaan.

## Wat werkt nu

### Het verhaal van ronde 6 (18 december)

- **Voorbeeldscan in de winkel.** Open de winkelroute via het kar-icoon bovenin. Kies "Voorbeeldscan": eerst een verkeerd product ("Klopt niet"), dan het juiste ("Klopt met je plan"). Bevestig. De teller loopt op ("2 van 5 in je kar").
- **In je kar.** Na het laatste product zie je "Reken mijn lijst af". Dat is een concept: je betaalt niets. Een getalletje (badge) op het kar-icoon telt mee. Het kar-paneel toont vooral de lijst die de klusplanner maakte. Scannen zie je alleen op de gsm (hamburgermenu), want daar sta je in de winkel.
- **Home.** Drie voorbeeldprojecten en het blok "Vraag het aan een expert" (Sofie, Joren, Amina). De poster blijft op de gezichten gericht bij elke schermgrootte.
- **Niveaus.** Beginner, Gemiddeld en Gevorderd staan naast elkaar, met tijd en aantal producten.
- **Kleuren.** Kleurbolletjes en "Alle kleuren": een pop-up met 28 kleuren (naam en code).
- **Keuzevragen.** Bij keuzevragen kun je ook "Iets anders" kiezen en zelf typen.
- **Vraag-knop van de adviseur.** "Vraag [naam]" (voor Emma: Sofie). De tips staan nu als kaartjes met een icoon, in warme toon, met tips voor de wachttijd (bv. verf moet drogen: doe intussen iets anders).
- **Mijn klusplan.** Bovenaan het statusblok over de volle breedte (waar stond je, waar loop je vast). Daaronder een compact blok "Dit bespaar je" (voorbeeldberekening: Beginner 30% overkoop en 3 extra ritten, Gemiddeld 20% en 2, Gevorderd 10% en 1).
- **Toegankelijkheid.** Knoppen zijn minstens 44 px hoog. De focusmarkering is zichtbaar. Schermlezers krijgen de scanuitslag en de voortgang te horen. Nog niet op een echte gsm of schermlezer gecontroleerd.

### Nieuw sinds 19 december

- **Menu.** Onder 1024 px klapt het menu naar het hamburgermenu, zodat het nooit over 2 rijen breekt.
- **Plattegrond van de winkel.** Genummerde stops, een lijn en een "Jij"-stip. De plek van "Jij" is gesimuleerd.
- **Mijn projecten.** Elke kaart heeft een foto (6 AI-beelden, gemarkeerd als "Voorbeeldfoto"), een status (Bezig, Vastgelopen, Afgerond), voortgang, kost en overschot. De foto is klikbaar naar het klusplan. Het klusplan toont dezelfde status.
- **Winkelpagina.** Kaart met OpenStreetMap en de 160 echte HUBO-winkels (bron hubo.be, 19 december 2026). Zoeken, openingsuren en route. Klik op een winkel: een infokaartje met "Kies deze winkel". Er staan ook 10 voorbeeld-kluspartners op.
- **Specialisten.** 25 voorbeeldspecialisten per winkel en vakgebied, netjes gefilterd op één rij. Klik op een specialist: je ziet de winkels waar die werkt (naburige winkels), met uren en routeknop.
- **Gereedschap bij het klusplan.** Lijst met gereedschap en werkmateriaal, van essentieel tot nice-to-have per niveau. Een aparte groep "Huren of lenen". Per tool icoonknoppen, onder meer "heb ik al" en "in winkelmandje".
- **Mijn winkel per profiel.** De gekozen winkel wordt per profiel bewaard. De kaart start erop en de footer van alle pagina's toont die echte winkel. De nepwinkel is weg. De routeknop is een pil met icoon. "Bekijk op hubo.be" is weggehaald.
- **Pop-ups.** Een klik buiten een pop-up (adviseur, winkelmand, afspraak) sluit hem.
- **Links.** Links staan in de huisstijl en zijn toch duidelijk als link te herkennen.
- **Klusplanner op de gsm.** De header blijft staan tijdens het scrollen (jouw besluit van 20 december). In de kamer staat de knop "Richt je kamer in".

### De realistische 3D-kamer (nieuw, 20 december)

De kamer staat nu standaard aan op de klusplanner. Wil je de oude kamer zien? Voeg `?kamer=css` toe aan de link. Die oude kamer verschijnt ook als de telefoon geen WebGL (3D in de browser) kan of als "minder beweging" aanstaat.

- **Uiterlijk.** Licht door het raam met schaduw, materialen met reliëf (planken, visgraat, tegels, pleister) en een hanglamp.
- **Draaien.** De vloer blijft altijd waterpas. Zijwaarts slepen draait de kamer. Omhoog en omlaag slepen kantelt, van boven tot onder.
- **Zoomen.** Met twee vingers (omhoog = in), met het trackpad, met de vergrootglasknoppen en met + en -. De knop "Standaard kijkhoek" zet alles terug.
- **Meubels.** Klik op "Richt je kamer in". Het paneel "Meubels in je kamer" staat rechts (op de gsm onder de kamer). Er zijn geen prijzen: HUBO verkoopt geen meubels, het is alleen om je ruimte zo echt mogelijk te tonen.
  - Kasten: onderkast, hangkast, wastafelkast met lavabo, hoge kast.
  - Wonen: tv-meubel, tv aan de muur, zetel, tafel met stoelen, tapijt.
  - Decoratie: fotokader, plant.
  - Je sleept ze in de kamer. Ze botsen niet met elkaar, met de deur (ook niet met de draaicirkel) of met het raam. Meubels tegen een muur die naar je toe staat, worden doorzichtig.
- **De waaier.** Klik een meubel aan. Er opent een waaier met: Muur, Grootte (bv. tv 43/55/65 inch, tafel met 2/4/6 stoelen), Kleur, Draai, Verwijder en Sluit. Zo krijg je bv. de tv op de muur met de deur.
- **Per profiel bewaard.** Je meubels blijven bewaard per profiel. Past een meubel niet meer in een kleinere kamer, dan verdwijnt het (jouw besluit).
- **Profielwissel.** De oude 3D-kamer wordt netjes opgeruimd. Drie wissels na elkaar zijn in de browser getest.

## Zo bekijk je het zelf

- Online (ook op je gsm): https://iliankaicosta.github.io/hubo-website-rebranding/ (klusplanner: `klusplanner.html`)
- Lokaal: `python3 -m http.server -d src` en open http://localhost:8000
- Gebruik een privévenster, dan staan er geen antwoorden van het oefenen in.

**Snelle weg naar een plan met niveau:** open `klusplan.html?voorbeeld=rek-ophangen` met het profiel Emma.

**Korte demo-route, ongeveer 5 minuten (laptop of gsm)**
1. Open de klusplanner (`klusplanner.html`) en kies "laminaat".
2. Draai de kamer: sleep zijwaarts, dan omhoog en omlaag. De vloer blijft waterpas.
3. Zoom in en uit: met twee vingers, met het trackpad of met de vergrootglasknoppen.
4. Tik op "Richt je kamer in". Het paneel "Meubels in je kamer" opent.
5. Voeg een zetel, een tv en een tapijt toe en sleep ze op hun plek.
6. Zet de tv op de muur met de deur: klik de tv aan en kies in de waaier "Muur".
7. Pas in de waaier de grootte van de tv aan (bv. 65 inch) en de kleur van de zetel (de tv heeft geen kleurkeuze).
8. Wissel van profiel en kijk of de meubels per profiel blijven staan.
9. Voeg `?kamer=css` toe aan de link voor de oude kamer, ter vergelijking.
10. Loop daarna de rest van het verhaal: Mijn klusplan (status, besparing, gereedschap), Mijn projecten, de winkelpagina met kaart, en op de gsm het kar-icoon met "Voorbeeldscan".

Werkt de camera niet (op Ilians gsm werkt die niet), dan is "Voorbeeldscan" de vaste weg. De winkelroute is ook direct te openen via `in-de-winkel.html#scan`.

## Wat is bewust niet gebouwd of anders

- **Camerascan:** werkt niet op Ilians gsm. "Voorbeeldscan" is daarom de vaste weg. Er komt geen extra bibliotheek bij.
- **Betalen:** niets. "Reken mijn lijst af" is een concept.
- **Besparingscijfers:** zijn aannames, geen echte berekening. De kaart zegt dat ook.
- **Plek "Jij" op de plattegrond:** gesimuleerd, geen echte locatie.
- **Winkelspecialisten, kluspartners en projectfoto's:** voorbeelden. De 160 winkels zijn echt.
- **Teller na herladen:** de kar wordt per profiel bewaard in de browser. Kijk dit even na in de demo.
- **HUBO Vision:** nog geen tekst, dus weggelaten.
- **Vallende U (US-01.7):** niet in deze ronde.
- **QR met je antwoorden:** neemt je ingevulde antwoorden niet mee.
- **3D-kamer, nog niet:** knop voor bovenaanzicht, animaties tijdens het werk, scan-animatie, meubels op de klusplan-pagina. De meubelstand geldt voor alle klussen van een profiel samen.
- **Grootte van de 3D-bibliotheek:** de bibliotheek (three.js) is zwaar, ongeveer 420 KB gecomprimeerd. Verkleinen zou de eerste keer laden versnellen.
- **Texturen:** de materialen zijn zelf getekend, er zijn geen foto-texturen gedownload.

## Welke feedback is nodig

1. **Echte gsm-test (nog nooit gedaan).** Draai de kamer, zoom met twee vingers, open de waaier en let op de snelheid. Past alles op een kleine gsm met header en kamer? Blijft de pagina bruikbaar als je op de kamer veegt? Geen horizontaal scrollen op 390 px (US-01.5)? Kleurbolletjes van 44 px en de knop "Vraag [naam]" goed bereikbaar? Volgorde van het toetsenbord in de gsm-planner?
2. **Waaier.** Voelt "meubel aanklikken, dan Muur, Grootte, Kleur" logisch? Is dit genoeg om de tv op de muur met de deur te krijgen? Zijn de 11 meubels genoeg?
3. **Beeldbronnen.** Houden we de getekende texturen, of downloaden we gratis CC0-foto-texturen (vrij te gebruiken)? De foto's zouden realistischer zijn, maar de pagina wordt zwaarder.
4. **Winkelkaart.** Voelt "eerst infokaartje, dan kiezen" goed?
5. **Open vragen uit NOTES:**
   - "Gratis, in 2 minuten" in de hero: mag die zin blijven? Zonder antwoord gaat hij weg.
   - HUBO Vision: wat doet de bril, wat is de huurprijs, hoe heet de expert?
   - Persoonlijk e-mailadres in `docs/wow/setup-runbook.md` (regel 28): de repo is openbaar. Vervangen door een neutrale tekst?
   - Wat komt er in de lege cel Sale/Cool van de storymap?
   - Bronvermelding van de foto's: op de home staat alleen "Sfeerfoto's: Unsplash". Welke site of fotograaf voor de expertfoto's en de poster, en is een bronvermelding nodig?
6. **Plan zonder niveau.** Het label zegt Beginner, maar de lijst en de besparing rekenen met Gemiddeld. Kies één.
7. **Besparing bij Beginner.** Beginner koopt meer en krijgt toch de grootste besparing. Een korte uitleg erbij?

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
