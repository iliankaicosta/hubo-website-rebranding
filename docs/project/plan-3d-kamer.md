# Plan: realistische 3D-kamer (zoals IKEA Kreativ)

Status: three.js akkoord (Ilian, 2026-12-19). Spike gebouwd op 2026-12-20; Ilian: "ja, ga door". Stap 2 (materialen en licht) gebouwd op 2026-12-20, met vrij draaien rond x, y en z (wens van Ilian). Texturen zijn zelf getekend (canvas), nog geen CC0-downloads. Stap 3 (meubels plaatsen) gebouwd op 2026-12-20 (keuze 3 van Ilian: ja). Sinds 2026-12-20 standaard aan op de klusplanner; `?kamer=css` toont de oude kamer. Keuze 2 (beeldbronnen) en 3 (reikwijdte) zijn nog open; voor de spike zijn ze niet nodig. Opgesteld 2026-12-19.

## Doel
De kamer in de klusplanner ziet er fotorealistisch uit en voelt echt: echte vloer-, muur- en tegeltexturen, licht en schaduw, en meubels, kasten en spoelbakken die je in de kamer zet. Je draait vrij rond (zoals nu) en ziet wat je klus verandert.

## Waarom de huidige aanpak niet genoeg is
- De kamer is nu CSS 3D (vlakken met illustraties). Dat geeft geen licht, schaduw of dieptegevoel en kan geen echte 3D-objecten tonen.
- De visgraatvloer bestaat uit ongeveer 855 losse elementen. Dat is zwaar voor oudere gsm's en zal met meubels nog erger worden.

## Gekozen aanpak: three.js (WebGL), zonder build-stap
- three.js komt als bestand in `src/vendor/three/` (zoals Leaflet nu), geladen met een import map. Dat past bij de regel "geen build-stap".
- De bestaande kamer-API blijft hetzelfde (`setSurface`, `setPattern`, `turnTo`, animaties), zodat de planner er weinig van merkt.
- Geen WebGL, of `prefers-reduced-motion`? Dan blijft de huidige CSS-kamer de terugval.
- Alternatieven die we niet kiezen: vooraf gerenderde plaatjes per combinatie (niet interactief, te veel combinaties) en CSS 3D uitbreiden (wordt nooit realistisch).

## Wat maakt het realistisch
1. **Materialen (PBR):** vloer (laminaat, visgraat, tegel), muur (verf in elke kleur, tegels met voegen), met kleur-, ruwheids- en normaalkaart. Visgraat wordt een texture in plaats van 855 elementen.
2. **Licht:** zachte omgevingslicht, een raam als lichtbron, schaduwen, filmische tonemapping. Optioneel ambient occlusion voor de contactschaduw in hoeken.
3. **Meubels en objecten:** een catalogus van ongeveer 10 stukken: onderkast, hangkast, kast met spoelbak, rek/plank, bank, spiegel, plant. Je plaatst ze op een rooster, schuift, draait en verwijdert ze.
4. **Koppeling met het plan:** een geplaatst object kan in de lijst/het winkelmandje komen (met prijs), zodat het niet alleen decor is.

## Bronnen voor beelden en modellen (keuze nodig)
| Optie | Voordeel | Nadeel |
|---|---|---|
| Meubels zelf opbouwen uit blokken met PBR-texturen | Past in de huisstijl, geen licenties, klein | Minder levensecht dan echte modellen |
| Gratis CC0-modellen en -texturen (Poly Haven, ambientCG) | Echt uiterlijk, vrij te gebruiken | Eerst downloaden (jij geeft akkoord per bestand), stijl moet kloppen |
| AI-gegenereerde texturen en 3D-modellen via Artlist | Eigen stijl | Kost credits, kwaliteit wisselt, modellen vaak te zwaar |
Aanbeveling: meubels uit blokken met echte (CC0) texturen, aangevuld met een paar CC0-modellen voor spoelbak en toilet. Geen betaalde generatie zonder jouw akkoord.

## Stappen (elke stap = klein, test-first waar mogelijk, demo erna)
1. **Spike (1 sessie):** three.js-kamer met dezelfde vier muren, vloer en plafond achter een schakelaar, met slepen/knoppen/pijltoetsen en de bestaande kleuren en vloerpatronen. Meet prestaties op een echte gsm. Beslismoment: gaan we door?
2. **Echte materialen en licht (1 sessie):** texturen, visgraat als texture, raam met licht, schaduw.
3. **Objecten (1-2 sessies):** de logica (rooster, botsing, plaatsen, verplaatsen, prijs) als gewone, testbare modules; de weergave dun erboven. Eerst 4 stukken, dan uitbreiden.
4. **Afwerking:** camerastanden (bovenaanzicht, ooghoogte), schermafdruk delen, prestatie-instellingen, toetsenbord- en tekstalternatief (lijst van objecten met knoppen).

## Testen
- Vitest/jsdom kan geen WebGL tekenen. Daarom staat alle logica (plaatsen, rooster, prijzen, kameropmetingen, keuze van materialen) in pure modules met tests (rood, groen, refactor). De tekenlaag blijft klein en wordt visueel gecontroleerd in de browser met screenshots, op desktop en op 375 px.
- Bestaande kamertests blijven gelden voor de CSS-terugval.

## Risico's
- **Tijd:** de review is zondag 27 december. Realistisch is: stap 1 en 2 klaar en stap 3 met 4 stukken. De volledige catalogus past waarschijnlijk niet.
- **Gsm-prestaties:** DPR-limiet, lage schaduwkwaliteit op zwakke toestellen, terugval naar de CSS-kamer.
- **Gewicht:** three.js is ongeveer 0,6 MB, plus texturen. We comprimeren en laden de kamer pas als je hem nodig hebt.
- **Licenties:** alleen CC0 of zelf gemaakt, bronvermelding in de repo.
- **Huisstijl:** realistisch betekent niet dat de merkkleuren verdwijnen: de UI eromheen blijft in de huisstijl; het brandbook bepaalt de kleuren van de interface, niet de foto-achtige kamer.

## Te kiezen door Ilian
1. ~~Akkoord met three.js (WebGL) als aanpak?~~ Besloten: ja.
2. Beeldbronnen: blokken met CC0-texturen (aanbevolen), of ook CC0-modellen, of AI-generatie?
3. Reikwijdte voor 27 december: alleen realistische kamer (stap 1-2), of ook meubels plaatsen (stap 3, klein)?
