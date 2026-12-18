# Demo ronde 06

**Datum:** 2026-12-18 (klaar voor de review op zondag 27 december)
**Teststatus:** 1527 groen, 0 rood (57 testbestanden)
**Status:** alles is gepusht (laatste wijziging: 47f0e36). De site staat online.

**Doel van deze ronde:** Het hele verhaal werkt, van de home tot "alles in je kar", en we kunnen het aan de jury tonen (zie `docs/project/rondes/ronde-06.md`).
**Doel gehaald?** Nog niet vastgesteld, dat beslist de review op 27 december. De winkelroute, de planner op de gsm en de besparing werken. Open staan een paar keuzes voor jou (zie onderaan) en de controle op een echte gsm.

## Wat werkt nu

- **Voorbeeldscan in de winkel.** Open de winkelroute via het kar-icoon bovenin (naast het profielicoon). Het paneel toont drie tegels, met "Scan een product" als grote blauwe tegel. Kies "Voorbeeldscan": eerst een verkeerd product ("Klopt niet"), dan het juiste ("Klopt met je plan"). Bevestig. De teller loopt op ("2 van 5 in je kar").
- **In je kar.** Na het laatste product zie je "Reken mijn lijst af". Dat is een concept: je betaalt niets. Een getalletje (badge) op het kar-icoon telt mee.
- **Home.** Drie voorbeeldprojecten die je met het klusplan kunt uitvoeren. Daarnaast het blok "Vraag het aan een expert" met de drie experts (Sofie, Joren, Amina).
- **Planner op de gsm.** De kop scrolt weg, de 3D-kamer blijft staan. "Opslaan" staat rechtsonder in de kamer. Kleurbolletjes en "Alle kleuren": een pop-up met 28 kleuren (naam en code).
- **Niveaus.** Beginner, Gemiddeld en Gevorderd staan als stappen naast elkaar, met tijd en aantal producten per niveau. Het gekozen niveau opent zijn uitleg.
- **Vraag-knop van de adviseur.** Rechtsonder in elke stap: "Vraag [naam]" (voor Emma's klus: Sofie). De pop-up geeft 2 tot 4 tips die meeveranderen met je klus, niveau, kleur en maten. Er is een link "Laat je helpen in de winkel" en een knop "Sluiten".
- **Mijn klusplan.** Bovenaan een blauwe kaart met hoeveel je bespaart (percentage, geld en tijd). Het is duidelijk een voorbeeldberekening. De aannames: Beginner 30% overkoop en 3 extra ritten, Gemiddeld 20% en 2, Gevorderd 10% en 1.
- **Toegankelijkheid.** Knoppen zijn minstens 44 px hoog (groot genoeg om met je vinger te raken). De markering van de focus (waar je met het toetsenbord bent) is zichtbaar. Schermlezers (programma's die tekst voorlezen) krijgen de scanuitslag en de voortgang te horen. Dit is nog niet op een echte gsm of met een echte schermlezer gecontroleerd.

## Zo bekijk je het zelf

- Online (ook op je gsm): https://iliankaicosta.github.io/hubo-website-rebranding/
- Lokaal: `python3 -m http.server -d src` en open http://localhost:8000
- Gebruik een privévenster, dan staan er geen antwoorden van het oefenen in.

**Snelle weg naar een plan met niveau:** open `klusplan.html?voorbeeld=rek-ophangen` met het profiel Emma. Dan zie je direct het plan met niveau en besparing.

**Laptop, ongeveer 2 minuten**
1. Start op de home. Bekijk de voorbeeldprojecten en het blok met de experts.
2. Open de planner. Kies een niveau en open de kleurenpop-up.
3. Open Mijn klusplan en kijk naar de besparing bovenaan.

**Gsm, ongeveer 2 minuten**
1. Open het kar-icoon en kies "Scan een product".
2. Kies "Voorbeeldscan": eerst "Klopt niet", dan "Klopt met je plan". Bevestig.
3. Zie de teller. Na het laatste product: "Reken mijn lijst af" (concept).
4. Open de planner en tik op "Vraag [naam]" rechtsonder.

Werkt de camera niet (op Ilians gsm werkt die niet), dan is "Voorbeeldscan" de vaste weg. De winkelroute is ook direct te openen via `in-de-winkel.html#scan`.

## Wat is bewust niet gebouwd of anders

- **Camerascan:** werkt niet op Ilians gsm. "Voorbeeldscan" is daarom de vaste weg. Er komt geen extra bibliotheek bij.
- **Betalen:** niets. "Reken mijn lijst af" is een concept.
- **Besparingscijfers:** zijn aannames, geen echte berekening. De kaart zegt dat ook.
- **Teller na herladen:** je kar wordt per profiel bewaard in de browser, dus de teller blijft staan na herladen en na een profielwissel krijg je de kar van dat profiel. Kijk dit even na in de demo.
- **HUBO Vision:** nog geen tekst, dus weggelaten.
- **Vallende U (US-01.7):** niet in deze ronde. Komt alleen als de rest op 26 december af is.
- **QR met je antwoorden:** neemt je ingevulde antwoorden niet mee.

## Open vragen en beslissingen voor Ilian

1. **Bron van de expertfoto's en de poster.** Op de home staat nu alleen "Sfeerfoto's: Unsplash". Vraag: welke site of fotograaf, en is een bronvermelding nodig?
2. **Plan zonder niveau.** Het label zegt Beginner, maar de lijst en de besparing rekenen met Gemiddeld. Kies één: Beginner of Gemiddeld?
3. **Besparing bij Beginner.** Beginner koopt meer en krijgt toch de grootste besparing. Moet er bij Beginner een korte uitleg bij, zodat het eerlijk voelt?
4. **HUBO Vision.** We hebben nog tekst nodig: wat de bril doet, de huurprijs en de naam van de expert.
5. **"Gratis, in 2 minuten"** in de hero. Mag die zin blijven? Zonder antwoord gaat hij weg.
6. **Nakijken op een echte gsm.** Kleurbolletjes van 44 px naast "Alle kleuren", de knop "Vraag [naam]" rechtsonder, en de volgorde van het toetsenbord (de reviewer meldt dat die in de gsm-planner anders loopt dan wat je ziet). Zonder jouw check weten we dit niet zeker.
7. **Geen horizontaal scrollen op 390 px** (US-01.5). Nog niet gecontroleerd op een echt toestel.

## Drie vragen voor Ilian

1. **Wat bevalt?** Denk aan de winkelroute, de planner op de gsm, het klusplan met besparing en de toegankelijkheid.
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
