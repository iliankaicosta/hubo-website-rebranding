# Interviewnotities

Antwoorden van Ilian in zijn eigen woorden, bijgehouden door de skill `prd-interview`.

## Blok A: Waarom
- **Probleem dat de site oplost:** "de site voelt nu erg verouderd, en we willen tegelijkertijd ook een kwalitatieve omnichannel service aanbieden dat de ervaring online als in de winkel zowel vlotter is als even waardevol"- **Wat werkt nu niet:** geen hulp bij projecten; online en winkel zijn los van elkaar; uitstraling is gedateerd (gekozen uit: gedateerd, moeilijk te vinden, geen projecthulp, online/winkel los; "moeilijk te vinden" niet gekozen).
- **Succes:** "het is voor een school project, dus de site gaat nooit echt live gaan voor testing, maar we kunnen wel feedback van docenten en eventuele familie en vrienden vragen voor te testen" (dus: succes = positieve testfeedback, geen echte cijfers).
- **Beslisser en inspraak:** Ilian beslist; docenten geven feedback (ook testers uit familie en vrienden).
- **Deadline en vaste punten:** "1 januari 2027 om het safe te spelen" (eigen streefdatum). Vast: minstens 4 pagina's desktop en 4 mobiel, volledig menu, belangrijkste copy, animaties/interacties; huisstijl uit het brandbook.

## Blok B: Voor wie- **Doelgroepen (max. 3):** beginnende klusser, ervaren klusser, inspiratiezoeker. ("Klant die een vakman wil" niet als eigen groep gekozen.)
- **Wat ze komen doen (use cases):** beginner: project uitwerken in klusplanner en klusplan krijgen. Ervaren: AI-zoekbalk, producten en voorraad, mandje. Inspiratiezoeker: voorbeeldprojecten en stappenplannen bekijken, daarna een project starten. (Ilian: "Ja, zo laten".)
- **Toestel:** beide even belangrijk (elke pagina volwaardig op desktop en mobiel). Let op: de briefing zei "desktop eerst"; Ilian koos bewust "beide even belangrijk".

**Samenvatting blok B (Ilian: "Ja, klopt"):** drie groepen, desktop en mobiel even belangrijk.

## Blok C: Wat- **Onmisbaar (MVP), desktop:** Home, Klusplanner met visualisatie, Mijn klusplan, Winkel/advies/vakmensen. (Zoekresultaten niet aangevinkt.)
- **Onmisbaar, mobiel:** "voor mobiel zeker het stuk van de winkel ervaring, dus dat de klant met een QR-code in de winkel kan komen en zo de werknemer toegang kan geven tot het plan dat die op de website heeft gemaakt, en zo daar nog extra persoonlijk advies kan krijgen en een plan krijgt over waar ze alles in de winkel kunnen vinden, en een scanner ingebouwd om de barcode te scannen en te dubbelchecken dat ze zeker het juiste item hebben" (= mobiele winkelflow, 4 schermen).
- **Mag wachten:** zoekresultaten en AI-zoekbalk, productpagina en winkelmandje, inspiratie en uitleg (pagina's). Account/bewaren/herinneringen niet gekozen, dus nog onbeslist.
- **Open punt:** inspiratiezoeker is wel een doelgroep, maar de pagina "Inspiratie en uitleg" mag wachten. Hoe bedienen we hen in de MVP? (bv. voorbeeldprojecten op de home)
- **Bewust niet:** echte backend en data (mockdata), echte accounts en betalingen, medewerkersscherm en kluspunt. (Echte AI/camera-AI niet aangevinkt, maar valt onder "geen backend"; barcodescanner: echt de camera gebruiken of gesimuleerd? Nog te bevestigen.)
- **Behouden van de huidige site:** niets (volledig nieuw). **Barcodescanner:** echte camerascan op de gsm, niet gesimuleerd (technisch: vraagt https/localhost en cameratoestemming; te onderzoeken in stap 2).

**Samenvatting blok C:** MVP = Home, Klusplanner, Mijn klusplan, Winkel/advies/vakmensen op desktop, plus de mobiele winkelflow (QR, looproute, echte barcodescan). Wacht: zoeken, product/mandje, inspiratiepagina. Niet: backend, accounts/betalingen, medewerkersscherm. Niets van de oude site blijft.

## Blok D: Hoe het voelt- **Stijlwoorden (wel):** modulair en robuust, menselijk en warm, ordelijk en helder. ("Modern en speels" niet gekozen.)
- **Stijl is zeker niet:** kil en technisch, druk en schreeuwerig, verouderd en saai, speels of kinderachtig.
- **Inspiratie:** nog geen voorbeelden; referenties zoeken en voorleggen in stap 2.
- **Huisstijl:** logo, kleuren (wit, rood, blauw), zwarte tekst en lettertypes liggen vast (brandbook bindend). Claude mag voorstellen (Ilian keurt goed): extra grijstinten, marges en witruimte, minimale logogrootte en vrije ruimte, vormen en hoeken.

**Samenvatting blok D:** modulair, robuust, menselijk, warm, ordelijk en helder; zeker niet kil, druk, saai of kinderachtig. Huisstijl ligt vast, kleine ontwerpkeuzes stel ik voor.

## Blok E: Grenzen
- **Techniek en hosting:** gewone HTML/CSS/JS zonder framework of build-stap (CLAUDE.md); hosting op GitHub Pages (https, nodig voor de camerascan op gsm).
- **Content:** bestaand = brandbook, logo, briefing (flow, sitemap, wireframes). Claude schrijft copy, mockdata en kiest stockbeeld; Ilian keurt goed. Taal van de site-inhoud nog niet beslist (zie open vragen).
- **Taal van de site:** Nederlands (presentatie van Horizon 2 blijft Engels).
- **Risico's:** weinig tijd tot 1 januari 2027 (vanaf 13 december 2026 ongeveer 19 dagen); alles zonder backend geloofwaardig tonen met mockdata; haalbaarheid van projectvoordeel, klusbox en prijsvastlegging niet gecontroleerd (tonen als concept). Camerascan werd niet als risico aangevinkt maar blijft een technisch aandachtspunt.

**Samenvatting blok E:** gewone HTML/CSS/JS op GitHub Pages, Nederlandse tekst, Claude schrijft copy en mockdata en kiest stockbeeld. Grootste risico's: tijd, geloofwaardige mockdata, onbewezen concepten.
