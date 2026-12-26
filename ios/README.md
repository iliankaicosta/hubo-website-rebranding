# HUBO-app (proef)

Een iPhone-app met de hele website erin. "Scan mijn kamer" in de klusplanner opent er een echte scan. De 3D-kamer krijgt daarna de echte vorm, met deuren, ramen en de herkende meubels. "Scan dit product" in de winkel leest echte barcodes. In een gewone browser blijft "Scan mijn kamer" een nagebootste scan; barcodes scannen werkt daar wel echt.
De app bevat een kopie van `src/`: na een wijziging aan de site moet je de app opnieuw installeren. De site werkt er zonder internet; alleen de merklettertypes en de kaart hebben internet nodig.
Nodig: een iPhone Pro (12 Pro of nieuwer) met iOS 17 of nieuwer, en Xcode op de Mac.

## Op je iPhone zetten
1. Open `ios/HuboScan.xcodeproj` in Xcode.
2. Xcode > Settings > Accounts: voeg je Apple-account toe. Een gratis account volstaat.
3. Klik links op het blauwe HuboScan-icoon, dan op het tabblad **Signing & Capabilities**. Kies bij **Team** je eigen naam. Zegt Xcode dat de naam van de app al bezet is, verander dan bij **Bundle Identifier** een paar letters.
4. Verbind je iPhone met een kabel en tik op de iPhone op **Vertrouw**.
5. Zet op de iPhone de ontwikkelaarsmodus aan: Instellingen > Privacy en beveiliging > Ontwikkelaarsmodus. De iPhone herstart. Je ziet deze optie pas nadat hij met Xcode verbonden is.
6. Ontgrendel je iPhone, kies hem bovenaan in Xcode en druk op de knop met het driehoekje.
7. Weigert de iPhone de app? Instellingen > Algemeen > VPN- en apparaatbeheer: tik op je account en kies **Vertrouw**.

Klik daarna op stop in Xcode en open de app via het icoon op je beginscherm. Start je de scan terwijl Xcode meekijkt, dan kan de app stilvallen (gezien op 23 dec, oorzaak nog niet zeker).

Met een gratis account werkt de app 7 dagen. Doe daarna stap 6 opnieuw, dus ook kort voor een demo.

## Proef
Scan een rechthoekige kamer en een kamer met een hoek eruit. Meet telkens twee muren na met een rolmeter en noteer het verschil.

Controleer ook of de plattegrond niet gespiegeld is en of elk meubel op de juiste plek staat, met de rug naar de juiste kant. Gebogen muren worden recht getekend: daar klopt de oppervlakte niet.

## Schuin dak of extra verdiep
1. Scan eerst de kamer zelf en tik op **Klaar**.
2. Tik op **Scan dak of verdiep erbij**. Je ziet nu meteen wat de iPhone meet: wat gekleurd is, zit erin. Richt op het hele dak tot in de nok, op het verdiep (van onderen en, als dat veilig kan, van boven) en op de trap. Tik op **Klaar**: beide scans worden één kamer.
3. Laat de app openstaan tussen de twee scans. Ga je naar een andere app, dan weet de iPhone zijn plaats niet meer en verdwijnt de knop.

Daarna opent de site **Klopt je kamer?**: verbeter er elke maat, hoek en helling. Dan geef je het project een naam; je vindt het terug bij **Mijn projecten**. Muren die de scan niet zag, staan er in stippellijn.

Loopt het verdiep verder dan de muur eronder, film dan ook daar het dak: de app tekent het stuk erbij.

Klopt het dak niet, tik dan op **Deel de ruwe scan**: dat bestand toont wat de iPhone echt gemeten heeft. Dat kan meteen na de scan en later in **Klopt je kamer?**. De app bewaart de laatste 10 scans, alleen op je iPhone. Het bevat de vorm van je kamer, geen foto's.

Niet herkend: een dakkapel, een trapgat, en meer dan één extra verdiep. Een verdiep of dakraam dat ontbreekt, voeg je toe in **Klopt je kamer?**.

Dakramen herkent de app aan het kader rond het glas (`Skylight.swift`). Scan daarom de onderkant en minstens één zijkant van dat kader goed; het glas zelf ziet de iPhone niet. Een kleine dakkapel of een open vak tussen twee balken kan ook als dakraam verschijnen: haal het dan weg in **Klopt je kamer?**.

## Voor ontwikkeling
- Zet je eigen team-ID in `ios/Team.xcconfig` (`DEVELOPMENT_TEAM = ...`). Dat bestand komt niet in de repo. Vult Xcode het team toch in `project.pbxproj` in, commit die regel dan niet.
- `WebsiteView.swift` toont de site en geeft de scan door; de afspraak staat in `forWebsite` (RoomShape) en `roomFromScan` (`src/js/room-scanned.js`). Een voorbeeld van het antwoord: `tests/l-scan.js`.
- `BarcodeSheet.swift` leest de barcode; de site vraagt erom in `src/js/barcode-reader.js`. Werkt niet in de simulator: daar toont de site het vangnet.
- `ScanPictures.swift` neemt tijdens het scannen kleine beelden (ze verlaten de iPhone niet); `RoomShape/.../ObjectColor.swift` haalt er de kleur van elk meubel uit.
- `RoomMesh.swift` leest het ruwe oppervlak van de LiDAR; `RoomShape/.../Roof.swift` zoekt er de dakvlakken, het verdiep, een steile trap en een matras in.
- `ExtraScanView.swift` is de tweede scan; `ScanCamera.swift` houdt de camera daarvoor aan. Samenvoegen gebeurt in `ScannedRoom.merged` (RoomShape).
- `RoomShape/`: maakt van losse muren een gesloten vorm. Tests: `swift test --package-path ios/RoomShape`.
- `HuboScan/`: de schermen. De scan zelf (RoomPlan van Apple) werkt niet in de simulator; het voorbeeld wel.
