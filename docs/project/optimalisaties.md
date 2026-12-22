# Optimalisaties: intuïtiever, rustiger, echter

Nagekeken op 2026-12-21: alle pagina's op desktop (1280 px) en de belangrijkste op gsm (375 px), in de browser. Niet nagekeken: een echte iPhone, Safari, en de planner stap 2 tot 4. Ronde 1 en 2 zijn gebouwd op 21 dec, ronde 3 op 22 dec.
Omvang: S = klein, M = halve ronde, L = eigen ronde.

## A. Wat nu nep of onaf aanvoelt (eerst doen)
| # | Pagina | Wat ik zag | Voorstel | Omvang |
| --- | --- | --- | --- | --- |
| A1 | Home | De zoekbalk staat bovenaan, maar zoeken geeft "Zoeken is nog een voorbeeld". | Echt laten zoeken in onze 14 producten, 4 klussen en 160 winkels. | M |
| A2 | Mijn klusplan | Geel blok "HUBO Vision: beeld, uitleg en prijs nog aan te leveren". | Weghalen tot de inhoud er is. | S |
| A3 | Home | Citaten in de ik-vorm van Emma, Jeroen en Karim, terwijl erboven staat dat het geen echte klantverhalen zijn. | Citaten vervangen door feiten uit het plan: materiaal, prijs, tijd, aantal stappen. | S |
| A4 | Winkels en advies | 25 verzonnen specialisten met initialen en 6 klussers met namen als "Vloeren Demo & Zoon". | Drie adviseurs met foto houden, verder tonen per vakgebied zonder namen. Klussers tonen als soorten hulp ("Schilder in de buurt"). | M |
| A5 | Hele site | "Voorbeeld", "demo" en "concept" staan overal, bij elk van de 14 producten zelfs apart. | Eén duidelijke zin in de footer van elke pagina ("Schoolproject: prijzen, voorraad en personen zijn voorbeelden"). Alleen bij bestellen, reserveren en afspreken blijft het erbij staan. | S |
| A6 | Mijn klusplan | "Reserveer mijn klusbox" en "Bewaar mijn plan" tonen alleen een melding dat het een concept is. | Klusbox weg, want "Ik ga bestellen" doet hetzelfde. "Bewaar" wordt "Bewaard op dit toestel", want dat gebeurt al echt. | S |
| A7 | Mijn klusplan | "17% minder uitgeven" is een aanname in een groot blauw vlak. | Vervangen door iets dat klopt: "Precies genoeg voor 12 m²: 6 pakken", met de berekening erbij. | S |

## B. Intuïtiever
| # | Pagina | Wat ik zag | Voorstel | Omvang |
| --- | --- | --- | --- | --- |
| B1 | Mijn klusplan | Twee prijzen: bovenaan € 212,20, lager € 247,10 (met gereedschap). | Overal één totaal, met de opsplitsing eronder. | S |
| B2 | Mijn klusplan (gsm) | De pagina is 7282 px hoog, ongeveer 9 schermen. Status en besparing staan vóór je plan. | Volgorde: plan en prijs, materiaal, gereedschap, stappen, hulp. Status wordt één regel. Vaste mini-inhoud (Materiaal, Gereedschap, Stappen). | M |
| B3 | Winkels en advies (gsm) | 10348 px hoog, ongeveer 13 schermen. | Lijst standaard op je eigen winkel, de rest achter "Toon meer". Adviseurs en klussers in tabbladen. | M |
| B4 | Winkels en advies | De winkellijst begint alfabetisch bij Aalst, ook als je winkel Wilrijk is. | Jouw winkel eerst, daarna op afstand. Knop "Gebruik mijn locatie". | S |
| B5 | Header | Het menu toont niet op welke pagina je bent (de code weet het, de opmaak niet). | Rode streep onder de actieve pagina, zoals bij de baseline. | S |
| B6 | Producten | Productkaarten doen niets: geen klik en geen "In mandje". | Knop "In mandje" en een kleine detailweergave. | M |
| B7 | Mijn klusplan | Gereedschap heeft twee ronde iconen: kruis en mandje. Een kruis leest als "verwijderen", niet als "heb ik al". | Eén knop met tekst "In mandje" en een rustige tekstlink "Heb ik al". | S |
| B8 | Klusplanner (gsm) | De knop "Vraag Joren" ligt over de keuze "Gevorderd". | Knop naar de bovenbalk of pas tonen als er plaats is. | S |
| B9 | Mijn klusplan (gsm) | "Scan met je gsm" met QR-code, terwijl je al op je gsm zit. | QR alleen op desktop. Op gsm: "Start mijn looproute". | S |
| B10 | Mijn projecten | Drie grote knoppen per kaart en soms twee voortgangsbalken onder elkaar. | Eén hoofdknop, de rest in een menu "Meer". Eén balk. | S |

## C. Premium afwerking
| # | Pagina | Wat ik zag | Voorstel | Omvang |
| --- | --- | --- | --- | --- |
| C1 | Hele site | Rood wordt vaak gebruikt: vier rode knoppen op Inspiratie, vier op Winkels, plus altijd "Start een project" in de header. | Eén rode knop per scherm. Herhaalde knoppen op kaarten worden secundair. | S |
| C2 | Hele site | Kaarten hebben verschillende randen (grijs, 2 px blauw, geen), hoeken en vlakken. Vaak een kader in een kader. | Eén kaartstijl: wit vlak, één hoekmaat, geen rand. Ruimte in plaats van kaders. | M |
| C3 | Mijn klusplan | Producttabel: foto boven de naam, veel lege ruimte en voorraad in kleinere letters. | Zelfde regel als in het nieuwe winkelmandje: foto links, naam, aantal, prijs. | M |
| C4 | Mijn klusplan | De knoppen Voor, Schuin, Recht en Boven zijn lege vlakken met een woord. | Kleine beelden van de kamer erin, of één smalle keuzebalk. | S |
| C5 | Inspiratie | Kleine 3D-kamers waarbij de knoppen een groot deel bedekken, naast een foto die niets met de kamer te maken heeft. | Grote foto per klus. De 3D-kamer opent pas na een klik, groot in beeld. Dat scheelt ook laadtijd (nu 2,4 MB). | M |
| C6 | Home | De klustegels hebben een zware blauwe laag, waardoor de foto's op elkaar lijken. | Foto helder tonen, alleen onderaan een verloop voor de tekst. | S |
| C7 | Mijn projecten | Hoge foto's van 3:5, waaronder een plank, en het vak "Nieuw project" is een groot leeg vlak. | Foto's liggend (4:3) van een echte kamer, "Nieuw project" als smalle kaart. | S |
| C8 | Foto's | Mengeling van sfeerfoto's, winkelfoto's en eigen renders met verschillend licht. Sommige producten zijn klein of afgesneden. | Alle productfoto's op dezelfde schaal en witruimte, sfeerfoto's in één kleurtoon. | M |
| C9 | Hele site | Kleine letters van 12 px in beloften, labels en tabelkoppen op gsm. | Minimaal 14 px, en minder hoofdletterlabels. | S |
| C10 | Winkels en advies (gsm) | Telefoonnummer (19 px hoog), kaartknoppen (30 px) en het vinkje "Toon kluspartners" (13 px) zijn klein om te tikken. | Tikvlak van minstens 44 px. | S |

## Al goed, niet aankomen
Winkelmandje, looproute, de 3D-kamer in de planner, de kop en het tekstvak op de home, en de footer. Geen enkele pagina scrolt zijwaarts op gsm.

## Voorgestelde volgorde
1. **Ronde 1 (gebouwd 21 dec):** A2, A3, A5, A6, A7, B1, B5, B8, B9, C1. Bij C1 werd "Start een project" in de header blauw.
2. **Ronde 2 (gebouwd 21 dec):** A1, B2, B7, C2, C3 (zoeken en een rustig klusplan). Het winkelmandje en de looproute houden bij C2 hun goedgekeurde look (witte pagina). Mijn klusplan is op gsm maar iets korter (ongeveer 6700 px in plaats van 7282); de vaste mini-inhoud vangt dat op.
3. **Ronde 3:** A4, B3, B4, B6, C5 en de rest.

Keuzes bij het bouwen van ronde 3:
- B3: de lijst start met je eigen winkel en de 3 dichtste, daarna "Toon meer winkels".
- C4: één smalle keuzebalk boven de kamer, geen kleine beelden.
- C5: de pagina laadt nu ongeveer 0,95 MB; de 3D-kamer komt er pas bij na een klik.
- C7: de foto's waren al liggend en van echte kamers, maar werden door een opmaakfout uitgerekt. Dat is hersteld.
- C8: de sfeerfoto's krijgen één zachte kleurtoon via de stijl; de bestanden zelf zijn niet veranderd.
- C9: alleen de verplichte bronvermelding op de kaart en de tekst in de winkelplattegrond blijven kleiner.
