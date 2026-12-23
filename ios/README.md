# HUBO Scan (proef)

Een kleine iPhone-app die een kamer scant en de vorm met maten toont. Ze staat los van de website.
Nodig: een iPhone Pro (12 Pro of nieuwer) met iOS 17 of nieuwer, en Xcode op de Mac.

## Op je iPhone zetten
1. Open `ios/HuboScan.xcodeproj` in Xcode.
2. Xcode > Settings > Accounts: voeg je Apple-account toe. Een gratis account volstaat.
3. Klik links op het blauwe HuboScan-icoon, dan op het tabblad **Signing & Capabilities**. Kies bij **Team** je eigen naam. Zegt Xcode dat de naam van de app al bezet is, verander dan bij **Bundle Identifier** een paar letters.
4. Verbind je iPhone met een kabel en tik op de iPhone op **Vertrouw**.
5. Zet op de iPhone de ontwikkelaarsmodus aan: Instellingen > Privacy en beveiliging > Ontwikkelaarsmodus. De iPhone herstart. Je ziet deze optie pas nadat hij met Xcode verbonden is.
6. Kies bovenaan in Xcode je iPhone en druk op de knop met het driehoekje.
7. Weigert de iPhone de app? Instellingen > Algemeen > VPN- en apparaatbeheer: tik op je account en kies **Vertrouw**.

Met een gratis account werkt de app 7 dagen. Doe daarna stap 6 opnieuw.

## Proef
Scan een rechthoekige kamer en een kamer met een hoek eruit. Meet telkens twee muren na met een rolmeter en noteer het verschil.

Controleer ook of de plattegrond niet gespiegeld is. Gebogen muren worden recht getekend: daar klopt de oppervlakte niet.

## Voor ontwikkeling
- `RoomShape/`: maakt van losse muren een gesloten vorm. Tests: `swift test --package-path ios/RoomShape`.
- `HuboScan/`: de schermen. De scan zelf (RoomPlan van Apple) werkt niet in de simulator; het voorbeeld wel.
