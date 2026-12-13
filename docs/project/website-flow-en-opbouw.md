# HUBO website: flow en opbouw (briefing voor de bouw)

> Bron: Claude-project "XMI - Bachelorproef", overgenomen op 2026-12-13. De huisstijl staat nu in de repo: `brand/brandbook.md` en `brand/Brandbook_HUBO.pdf`. Die gaan voor op de verwijzingen naar pdf's hieronder.

Auteur: Ilian Costa, Studio Yonnin. Doel: de nieuwe HUBO-website bouwen volgens deze flow. Context: bachelorproef Cross Media Management (XMI), rebranding van HUBO. Bouwen gebeurt lokaal (VS Code, GitHub). Huisstijl, logo en kleuren staan in het project "XMI - Bachelorproef" (o.a. XMI_Branding.pdf, OverLogosbrandbook.pdf). Gebruik die, verzin geen eigen kleuren.

## 1. Kernidee
- Baseline: **"Doe-het-zelf, maar niet alleen."**
- Value proposition: **"Jouw project verdient meer dan materiaal."** HUBO is de persoonlijke kluspartner: digitale tools, lokale vakmensen en gespecialiseerde handelaars op één platform, voor beginners en ervaren klussers, makkelijker en betaalbaarder.
- Technologie maakt het makkelijker, echte mensen maken het verschil. De site is geen gewone chatbot: ze heeft lokale voorraad, menselijk advies en één plan dat met de klant meegaat.
- Centraal object: het **klusplan**, opgebouwd uit modulaire blokken: materiaallijst, kostenraming, stappen met korte video's, winkelvoorraad en advies. Eén plan met QR-code, online en in de winkel.
- Look en feel: sluit aan bij de richting "modulair en robuust". Blokken klikken in elkaar. Herkenbaar HUBO (Belgisch, blauw en rood), maar menselijker, ordelijker en toegankelijker.

## 2. Twee soorten bezoekers
1. **Wil rechtstreeks kopen:** gebruikt de AI-zoekbalk (gewone taal, toont voorraad) en komt meteen bij producten. Nooit verplicht in een project geduwd.
2. **Wil hulp:** klikt op de vaste knop "Start een project" (sticky, altijd bovenaan zichtbaar) of op de project-CTA op de home.
Het winkelmandje staat altijd bovenaan.

## 3. Sitemap (menu blijft kort)
| Menu-item | Onderliggende pagina's | Doel |
|---|---|---|
| Home | Projectkeuze, uitgelichte projecten | Meteen op weg |
| Mijn project | Klusplanner, visualisatie, mijn klusplan, bewaarde plannen | Plannen en opvolgen |
| Inspiratie en uitleg | Voorbeeldprojecten, stappenplannen, video's | Ideeën en vertrouwen |
| Producten | Categorieën, productpagina, winkelmandje | Rechtstreeks kopen |
| Winkels en advies | Winkelzoeker, voorraad, adviesafspraak, lokale vakmensen, gespecialiseerde handelaars, klantenservice | Menselijk contact |

## 4. Gebruikersflow: drie ingangen, één doel
Home ("Doe-het-zelf, maar niet alleen") leidt naar drie ingangen:
1. **Ik heb een project** → klusplanner (ruimte, maten of foto, live visualisatie) → **Mijn klusplan**
2. **Ik zoek inspiratie** → voorbeeldprojecten en stappenplannen → kiest een project → klusplanner → **Mijn klusplan**
3. **Ik weet wat ik nodig heb** → AI-zoekbalk, geen project nodig → zoekresultaten → mandje

Daarna: Mijn klusplan → voorraad in mijn winkel → **bestellen of reserveren** (online of in de winkel). Op elk moment kan de klant advies vragen. Een klusplan kan bewaard en later op gsm heropend worden.

## 5. Van plan tot aankoop (conversie, zonder druk)
Doel: kopen bij HUBO is makkelijker en zekerder dan het plan elders gebruiken.
| Moment | Knop (CTA) | Reden |
|---|---|---|
| Plan is klaar | **Zet alles in mijn mandje** | Lijst gekoppeld aan echte HUBO-producten, in één klik |
| Klant twijfelt | **Bewaar mijn prijs** | Projectprijs blijft beperkt, echt geldig |
| Voorraad bekijken | **Reserveer mijn klusbox** | Alles klaargezet of geleverd per fase |
| Hele lijst kopen | **Bestel mijn volledige project** | Projectvoordeel, gratis nazicht, ongeopende overschotten terugbrengen |
| Zelf lukt niet alles | **Vind een vakman** | Lokale vakmensen werken verder op hetzelfde plan |
| Plan blijft liggen | Herinnering "Klaar voor stap 1?" | Alleen met toestemming, met link terug naar het mandje |

Regels: plan en richtprijs zijn gratis en zonder account zichtbaar. Een account is nodig om te bewaren, de prijs vast te leggen en advies te koppelen. Geen valse schaarste, geen aftelklokken.
Macroconversie: volledig project bestellen of klusbox reserveren (adviesafspraak is de belangrijkste stap ernaartoe). Microconversies: klusplan starten of bewaren, voorraad checken, uitlegvideo bekijken.

## 6. Omnichannel: online en winkel lopen in elkaar over
Klant en medewerker werken in hetzelfde klusplan (QR-code).
- Kluspunt met adviseur in de winkel: scant de QR, de klant hoeft zijn verhaal niet opnieuw te doen.
- Medewerkersscherm: toont plan, vragen en foto's, alleen met toestemming van de klant.
- Winkelmodus op gsm: looproute en rayon per product, barcode scannen om de keuze te controleren.
- Zonder online plan: de adviseur start het plan samen met de klant en stuurt het door.
- Zonder smartphone: plan afgedrukt, met dezelfde QR-code.

## 7. Wireframes (desktop eerst, 5 pagina's)
Desktop is het vertrekpunt (assumptie: planning vraagt overzicht; er zijn geen bezoekcijfers van HUBO). Mobiel heeft een eigen rol in de winkel (zie 8). Op elke desktoppagina: nav met sticky knop "Start een project" en mandje.
1. **Home:** nav; AI-zoekbalk ("wat zoek je? Bv. schroeven voor gipsplaat"); hero met "Doe-het-zelf, maar niet alleen" + "Jouw project verdient meer dan materiaal" + video (klant en adviseur samen); CTA's "Werk mijn project uit" (primair) en "Praat met mijn winkel"; rij met productcategorieën, promoties, voorbeeldprojecten; footer.
2. **Klusplanner met visualisatie:** voortgang (stap 2 van 4); links vraag "Hoe groot is je ruimte?" (maten, foto of hulp van een adviseur) + knop "Volgende"; rechts live voorbeeld van de ruimte dat meeverandert met elke keuze.
3. **Mijn klusplan (hier gebeurt de aankoop):** nav met QR voor in de winkel en bewaren; blok Materiaallijst (voorraad per product); blok Stappen en video (ondertiteld); zijkolom: Richtprijs en projectvoordeel, "Zet alles in mijn mandje" (primair), "Bewaar mijn prijs", "Vraag advies of vakman".
4. **Winkel, advies en vakmensen:** kaart en voorraad (openingsuren); jouw adviseurs (foto, expertise, afspraak); lokale vakmensen en handelaars; "Reserveer mijn klusbox" (primair).
5. **Zoekresultaten (rechtstreeks kopen):** filters (maat, prijs, voorraad); producten met prijs en winkelvoorraad, meest passende eerst; "In mijn mandje" (primair) en "Hulp nodig? Vraag advies"; sticky "Start een project".

## 8. Mobiele winkelflow (4 schermen)
1. **Toon je project aan de expert:** QR-code van mijn klusplan; visualisatie, maten en foto's delen met toestemming; mijn vragen voor de expert; knop "Roep een expert".
2. **Vind je producten:** nagekeken lijst (bv. 3 van 12); winkelplan met looproute in logische volgorde; volgend product met gang, rek en voorraad; "Niet gevonden? Vraag hulp"; knop "Gevonden: controleer".
3. **Controleer je keuze:** camerabeeld; de **barcode** bepaalt over welk product het gaat en wordt vergeleken met de nagekeken materiaallijst; camera-AI helpt herkennen (bv. zonder barcode, "Neem een foto") maar keurt nooit zelf goed: klant of expert bevestigt; "Twijfel? Vraag de expert"; knop "Scan barcode".
4. **Bevestiging en verder:** "Klopt met je plan" (product, formaat, aantal) of "Klopt het niet?" (uitleg, juiste product, waar het ligt); voortgang (4 van 12 in je kar); "Reken mijn lijst af"; "Naar volgend product".
Alle winkelgegevens en producten in de schermen zijn voorbeelddata.

## 9. Toegankelijkheid en kwaliteit
Grote knoppen, sterk contrast, eenvoudige taal, ondertitelde video's, volledig bedienbaar met toetsenbord, niets dat alleen via hover werkt, animaties uitzetbaar. Wauw-effect: het klusplan bouwt zich blok per blok op terwijl de klant antwoordt.

## 10. Wat nog niet vaststaat (nodig voor de bouw)
- De backend (echte voorraad, prijzen, winkelgegevens, AI-zoekbalk) bestaat niet: bouw een front-end prototype met mockdata en maak het later koppelbaar.
- Haalbaarheid van projectvoordeel, prijsvastlegging, klusbox, kluspunt en medewerkersscherm is niet gecontroleerd. Toon ze als concept in het prototype.
- Desktop-first is een aanname die nog getoetst moet worden.
- Eindjury verwacht minstens 4 desktoppagina's en 4 mobiele pagina's: dit voldoet daaraan (5 desktop, 4 mobiel).

## Gevraagde eerste stap voor de bouwchat
Zet eerst de projectstructuur op (pagina's uit sectie 3 en 7, gedeelde componenten: navigatie met sticky projectknop, AI-zoekbalk, klusplanblokken, CTA-knoppen, footer) met de huisstijl uit het project. Bouw daarna de flow uit sectie 4 klikbaar met mockdata, en pas daarna de mobiele winkelflow.
