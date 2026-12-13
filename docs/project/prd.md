# PRD: Hubo Website Rebranding

**Status:** Goedgekeurd op 2026-12-13
**Datum:** 2026-12-13
**Eigenaar:** Ilian Costa

## Open vragen
Ilian heeft op 2026-12-13 akkoord gegeven: de voorstellen bij onderstaande vragen gelden als beslissing.
1. Inspiratiezoekers (doelgroep) maar de pagina "Inspiratie en uitleg" mag wachten. *Voorstel:* op de home een rij voorbeeldprojecten die doorklikt naar de klusplanner.
2. Account, bewaren en herinneringen: MVP of later? *Voorstel:* later; "Bewaar mijn plan" is in de MVP alleen een knop met QR-code, zonder echt account.
3. Inspiratiesites voor de stijl. *Voorstel:* Ilian levert ze tijdens de review van het eerste ontwerp.
4. Echte camerascan op de gsm (barcode). *Voorstel:* eerst technisch uitproberen in een kleine proef (https via GitHub Pages, cameratoestemming); lukt het niet op een toestel, dan valt het scherm terug op een foto-uploadveld of voorbeeldscan.
5. Stockbeeld of eigen illustraties? *Voorstel:* gelicenseerd stockbeeld, Ilian keurt de keuze.

## 1. Waarom
De kern in één zin: de huidige HUBO-site voelt verouderd en helpt niet bij projecten, dus bouwen we een nieuwe site die online en winkel samenbrengt in één klusplan.

- Probleem dat we oplossen: de site is verouderd, geeft geen hulp bij projecten en online en winkel zijn los van elkaar. De nieuwe site biedt een omnichannel service die online en in de winkel vlotter en even waardevol is.
- Wat werkt nu niet op de huidige site: geen hulp bij projecten, online en winkel zijn niet gekoppeld, uitstraling is gedateerd.
- Succes na drie maanden: dit is een schoolproject dat niet echt live gaat. Succes is positieve testfeedback van docenten, familie en vrienden (geen echte cijfers) en dat de Eindjury de site ziet als sterk touchpoint 1 van Horizon 2.
- Beslisser en inspraak: Ilian beslist; docenten geven feedback.
- Deadline en vaste randvoorwaarden: 1 januari 2027 (eigen streefdatum). Vast: minstens 4 uitgewerkte pagina's op desktop en 4 op mobiel, volledig menu, belangrijkste copy, animaties en interacties waar relevant; brandbook is bindend.

## 2. Voor wie
Drie groepen. Elke rij is een use case voor de backlog.

| Doelgroep | Wat komen ze doen | Belangrijkste toestel |
| --- | --- | --- |
| Beginnende klusser | Project uitwerken in de klusplanner en een klusplan krijgen; in de winkel via QR advies en een looproute krijgen | Desktop thuis, mobiel in de winkel |
| Ervaren klusser | Snel weten wat ze nodig hebben: producten en voorraad bekijken, controleren met barcodescan | Desktop en mobiel (even belangrijk) |
| Inspiratiezoeker | Voorbeeldprojecten bekijken en daarna een project starten | Desktop en mobiel (even belangrijk) |

## 3. Wat we bouwen
De kern in één zin: een klikbaar front-end prototype met mockdata, rond het klusplan en de mobiele winkelervaring.

### Onmisbaar (MVP)
- Desktop (5 pagina's volgens de briefing, hiervan 4 onmisbaar): Home, Klusplanner met live visualisatie, Mijn klusplan (materiaallijst, stappen, richtprijs, CTA's), Winkel, advies en vakmensen.
- Mobiel (winkelflow, 4 schermen): QR-code van het klusplan zodat de medewerker het plan kan bekijken met toestemming van de klant; looproute en rayon per product; echte barcodescan met de camera om het juiste item te controleren; bevestiging en voortgang.
- Menu met sticky knop "Start een project", gedeelde componenten (navigatie, CTA-knoppen, klusplanblokken, footer).
- Toegankelijkheid: grote knoppen, sterk contrast, eenvoudige taal, bediening met toetsenbord, animaties uitzetbaar.

### Mag wachten
- Wauw-effect: het klusplan bouwt zich blok per blok op terwijl de klant antwoordt (US-03.4, rij Cool in de storymap; besluit Ilian 2026-12-13).
- Zoekresultaten en AI-zoekbalk (op de home alleen als vorm).
- Productpagina en winkelmandje.
- Pagina "Inspiratie en uitleg".
- Account, bewaren, prijs vastleggen en herinneringen (open vraag 2).
- Tweetalige site (Engels).

### Bewust niet
- Echte backend en data: alles werkt met mockdata.
- Echte accounts en betalingen.
- Medewerkersscherm en kluspunt (alleen als concept in uitleg, niet gebouwd).
- Niets van de oude site wordt overgenomen.

## 4. Hoe het voelt
- Woorden die de stijl beschrijven: modulair en robuust, menselijk en warm, ordelijk en helder.
- Woorden die het zeker niet is: kil en technisch, druk en schreeuwerig, verouderd en saai, speels of kinderachtig.
- Inspiratie en wat daarin aanspreekt: nog niet aangeleverd (open vraag 3).
- Vaste huisstijlonderdelen (zie `brand/brandbook.md`): logo (HUBO met rode U), kleuren wit, rood #E61F3B en blauw #263573, zwarte tekst, Clother Black voor titels en Evert PE Variable voor lopende tekst. Claude stelt voor (Ilian keurt goed): extra grijstinten, marges en witruimte, minimale logogrootte en vrije ruimte, vormen en hoeken.

## 5. Grenzen
- Techniek en hosting: gewone HTML/CSS/JS zonder framework of build-stap; hosting op GitHub Pages (https, nodig voor de camerascan); Nederlandse tekst.
- Content (bestaand en nog te leveren): bestaand zijn brandbook, logo en de briefing (flow, sitemap, wireframes). Claude schrijft copy en mockdata en kiest stockbeeld; Ilian keurt goed.
- Risico's en onzekerheden: weinig tijd (ongeveer 19 dagen vanaf 13 december 2026); mockdata geloofwaardig laten voelen; haalbaarheid van projectvoordeel, klusbox en prijsvastlegging is niet gecontroleerd (tonen als concept); camerascan werkt mogelijk niet op elk toestel.

## 6. Wijzigingen
| Datum | Wijziging | Reden |
| --- | --- | --- |
| 2026-12-13 | Eerste volledige versie vanuit de interviewnotities | Stap 2 van de werkwijze |
| 2026-12-13 | Goedgekeurd door Ilian, voorstellen bij open vragen gelden | Akkoord stap 2 |
| 2026-12-13 | Wauw-effect (US-03.4) verhuisd van onmisbaar naar rij Cool; vier stories toegevoegd aan de backlog (US-01.3, US-01.4, US-01.5, US-03.6) | Besluit Ilian bij de storymap |
