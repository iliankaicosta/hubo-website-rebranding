# Feedback

Alle opmerkingen van Ilian op tussenresultaten. Nieuwste onderaan. Status: `Open`, `Verwerkt`, `Bewust niet` (met reden).

| Datum | Stap (1-7) | Feedback in Ilians woorden | Verwerkt in | Status |
| --- | --- | --- | --- | --- |
| 2026-12-11 | 6/7 (eerste aanzet, consult) | Wireframe is visueel nog kaal: geen mensen, geen foto's, steriel gevoel. Volgende stap: echte visuals en menselijke elementen toevoegen. | PRD §4 (menselijk en warm); aandachtspunt bij ronde 2 en hero-beeld | Open |
| 2026-12-11 | 6/7 | Het persoonlijke aspect (de "druppel wegnemen") moet sterker in de flow zitten. Website en winkelervaring dichter aan elkaar koppelen, op een natuurlijke manier. | Backlog UC-05 (winkelflow) en UC-04 (advies); toets bij planning | Open |
| 2026-12-11 | 6/7 | Verdeling: AI-tool voor de eerste aanzet, winkelmedewerker voor technisch advies. | Copy en flow van klusplan en adviesknop | Open |
| 2026-12-11 | 6/7 | Foto-upload en LiDAR-scan (iPhone) als invoer van de klusplanner zijn gewenst, nog niet geïmplementeerd. | Staat niet in de PRD; Ilian beslist: MVP, later of nooit. Besluit 2026-12-13: later, nu in backlog onder Ideeën voor later | Verwerkt |
| 2026-12-11 | 6/7 | De flow onderscheidt twee profielen: ervaren klussers gaan direct naar zoeken, beginners beschrijven hun project en krijgen een plan en materiaallijst. Plan-tool berekent oppervlakte en prijzen; QR in de winkel geeft de medewerker toegang tot het plan. (Bevestiging, geen wijziging.) | Reeds in PRD en backlog | Verwerkt |
| 2026-12-13 | 7 (review ronde 1) | Review: CSS-regel `.on-dark .logo` is dode code en de bijhorende test slaagt alleen daardoor; test herschrijven naar "footer toont wit logo" en regel verwijderen. | T1 (commit 419eec0) | Verwerkt |
| 2026-12-13 | 7 (review ronde 1) | Review: het menu is zonder JavaScript onbereikbaar op smal scherm; menu pas verbergen als JS draait (test-first). | T1 (commit 419eec0) | Verwerkt |
| 2026-12-13 | 7 (review ronde 1) | Review, kleine punten: `href="#"` bij Inspiratie en Producten, geen `aria-current`, header en footer drie keer gekopieerd, logo-SVG's met onnodige metadata, EAN-controlecijfertest voor de scan, controle van de header op 390 px. | US-01.4 (`href="#"`, `aria-current`, gelijke header en footer); rest nog open (logo-SVG's, EAN-controlecijfer, header op 390 px) | Open |
| 2026-12-13 | 7 (review ronde 1) | US-01.1: kleuren en lettertypes kwamen binnen in één commit zonder eerst falende test (brandbook-commit). Code klopt; afwijking van de werkwijze genoteerd. | Genoteerd, geen codewijziging | Verwerkt |
| 2026-12-13 | 7 | Ilian: de footer mag het witte logo met rode U op blauw tonen ("Blauw is goed"). | `brand/brandbook.md`, sectie Beslissingen van Ilian | Verwerkt |
| 2026-12-13 | Plan | Ilian: foto-upload en LiDAR later; 1 tot 2 uur review per dag, niet dagelijks; beelden doorlopend goedkeuren bij elke aanpassing; Adobe Fonts-kit staat er al. | `storymap.md`, `ronde-02.md`, backlog | Verwerkt |
| 2026-12-13 | 6 (T1) | Reviewer: T1 (US-01.3, US-01.4 en twee reviewpunten) zit in één commit en de rode testfase staat niet apart in de geschiedenis. De tests waren rood (23 faalden) vóór de code, maar de commit bundelt alles. Voortaan één gedrag per commit en de rode tests apart committen. | Genoteerd, geen herschrijving (geen force-push) | Verwerkt |
| 2026-12-15 | 6/7 (T1) | Ilian: de website en het menu zien er qua skelet goed uit op gsm (TC-01.3.e). | T1 functioneel akkoord; NOTES bijgewerkt | Verwerkt |
| 2026-12-15 | 4/5 (ronde 2) | Ilian: 3 à 4 voorbeeldprojecten zijn essentieel, om te simuleren hoe de tool verandert met de klus die gedaan moet worden. | US-03.2 (extra eis, TC-03.2.d en e) in backlog en `ronde-02.md`; kaartjes op de home (US-02.2) blijven Cool | Verwerkt |

## Bijlage: feedback van het consult van 2026-12-11 buiten de website
Dit hoort bij andere onderdelen van het project (campagne en Horizon 3), niet bij de site. Bewaard zodat het niet verloren gaat.
- **Activatieconcept "Kapotte Objecten in de Stad":** QR op een object met keuzes en revelatie "van Hubo"; hologram te duur en te los van het merk; scherm realistischer maar het "samen" ontbreekt. Kernfeedback: dichter bij de value proposition, direct duidelijk waarover het gaat; kleinere objecten (lantaarnpaal, kleerkast, speeltuinonderdeel) haalbaarder. Sterkste richting: puzzel of challenge (repareren, vastlopen, tip krijgen).
- **Key visuals en campagne:** het kastje met onderhoudsproducten is het sterkste idee (onderhoudsproducten vervangen door klusmateriaal); dozenconcept te abstract; animatie waarbij een plan als overlay over een kapot object verschijnt; baseline "Doe-het-zelf, maar niet alleen" altijd bij de visual; één beeld, één boodschap, geen split-visuals; volgende keer visual, baseline en logo samen beoordelen.
- **Hubo Vision (AR-bril, Horizon 3):** sterkste van vier ideeën in de decision matrix; 83% van 64 respondenten geïnteresseerd; huurmodel per dag, week of maand; POV-simulatie (winkel en thuis) nog uit te werken; de expert in de bril een naam geven.
