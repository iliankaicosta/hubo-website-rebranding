// Tools and work material per job and level (US-03.23).
// `levels` lists who needs the tool: B = Beginner, G = Gemiddeld, V = Gevorderd.
// A big tool is worth renting instead of buying.
const tool = (id, name, why, priority, levels, big = false) => ({ id, name, why, priority, levels, big, rentable: big });

// Already in the material of the job (planner-logic.js), so no list of tools shows it.
// It stays here because a cart from before can still hold it.
const NOBODY = '';

const TOOLS = {
  'muur-schilderen': [
    tool('verfroller', 'Verfroller met rolsteel', 'Brengt de verf snel en gelijkmatig aan op grote vlakken.', 'essentieel', NOBODY),
    tool('hoekkwast', 'Hoekkwast', 'Voor de randen, hoeken en alles wat de roller niet haalt.', 'essentieel', 'BGV'),
    tool('verfbak', 'Verfbak met rooster', 'Zo neemt je roller precies genoeg verf op en druipt er niets.', 'essentieel', 'BGV'),
    tool('afdekfolie', 'Afdekfolie', 'Houdt vloer en meubels vrij van spatten.', 'essentieel', NOBODY),
    tool('schuurblok', 'Schuurblok met schuurpapier', 'Een licht opgeruwde muur laat de verf beter hechten.', 'essentieel', 'BGV'),
    tool('afplaktape', 'Schilderstape', 'Voor scherpe randen bij plinten, stopcontacten en het plafond.', 'essentieel', NOBODY),
    tool('vulmes', 'Vulmes en plamuur', 'Maak gaatjes en barsten dicht voor je schildert.', 'essentieel', 'BG'),
    tool('trapladder', 'Trapladder', 'Zo kom je veilig en zonder te rekken bij de bovenkant.', 'nice', 'BG'),
    tool('verflat', 'Verfroerder en roerhoutjes', 'Goed roeren zorgt voor dezelfde kleur over de hele muur.', 'nice', 'B'),
    tool('verlengsteel', 'Verlengsteel voor de roller', 'Je schildert plafondrand en bovenkant zonder ladder.', 'nice', 'BGV'),
    tool('handschoenen', 'Werkhandschoenen en oude kleren', 'Verf gaat overal heen, dus zo blijf je netjes.', 'nice', 'B'),
    tool('schuurmachine', 'Excentrische schuurmachine', 'Schuurt een oude of ruwe muur in een fractie van de tijd. Huren is goedkoper dan kopen.', 'nice', 'BGV', true),
  ],
  'laminaat-leggen': [
    tool('vloerzaag', 'Vloerzaag', 'Zaagt laminaatplanken in een keer netjes op maat, zonder splinters.', 'essentieel', 'BGV', true),
    tool('meetlint', 'Meetlint en potlood', 'Meet dubbel en zaag één keer.', 'essentieel', 'BGV'),
    tool('afstandhouders', 'Afstandshouders', 'Laten 8 tot 10 mm ruimte langs de muur, zodat de vloer kan werken.', 'essentieel', 'BGV'),
    tool('aantrekijzer', 'Aantrekijzer en slagblok', 'Duwt de laatste planken van een rij strak tegen elkaar.', 'essentieel', 'BG'),
    tool('hobbymes', 'Hobbymes', 'Snijdt de ondervloer af en kerft planken in.', 'essentieel', 'BGV'),
    tool('rubberhamer', 'Rubberen hamer', 'Tikt planken vast zonder ze te beschadigen.', 'essentieel', 'B'),
    tool('kniebeschermers', 'Kniebeschermers', 'Je zit uren op je knieën: dit scheelt een pijnlijke dag.', 'nice', 'BGV'),
    tool('waterpas', 'Waterpas', 'Controleert of de ondergrond vlak is voor je begint.', 'nice', 'BG'),
    tool('decoupeerzaag', 'Decoupeerzaag', 'Voor uitsparingen rond leidingen en hoeken.', 'nice', 'GV'),
    tool('multitool', 'Multitool', 'Zaagt deurkozijnen een stukje af, zodat de planken er netjes onder schuiven.', 'nice', 'BGV'),
    tool('stofzuiger', 'Stofzuiger', 'Een schone ondergrond voorkomt kraken en oneffenheden.', 'nice', 'B'),
  ],
  'badkamer-betegelen': [
    tool('tegelsnijder', 'Tegelsnijder', 'Breekt tegels recht en schoon op maat. Je kunt hem per dag huren.', 'essentieel', 'BGV', true),
    tool('lijmkam', 'Lijmkam', 'Trekt de lijm in gelijke ribbels, voor een stevige hechting.', 'essentieel', 'BGV'),
    tool('tegelkruisjes', 'Tegelkruisjes', 'Houden de voegen overal even breed.', 'essentieel', NOBODY),
    tool('tegelwaterpas', 'Waterpas', 'Zonder rechte eerste rij loopt de hele wand scheef.', 'essentieel', 'BGV'),
    tool('voegrubber', 'Voegrubber', 'Perst de voegspecie diep in de voegen.', 'essentieel', 'BGV'),
    tool('spons', 'Spons en emmer', 'Maakt de tegels schoon voordat de lijm of voeg opdroogt.', 'essentieel', 'BGV'),
    tool('veiligheidsbril', 'Veiligheidsbril', 'Beschermt je ogen tegen scherven bij het snijden.', 'essentieel', 'BG'),
    tool('tegeltang', 'Tegeltang', 'Knabbelt kleine stukjes weg, handig voor bochten en hoeken.', 'nice', 'BGV'),
    tool('hoekslijper', 'Hoekslijper met diamantschijf', 'Voor schuine sneden en gaten rond leidingen die de snijder niet haalt.', 'nice', 'GV', true),
    tool('menger', 'Mengstaaf voor de boormachine', 'Lijm zonder klonten, en je arm blijft heel.', 'nice', 'BG'),
    tool('kruislaser', 'Kruislijnlaser', 'Projecteert een rechte lijn op de wand voor een perfecte eerste rij.', 'nice', 'GV'),
    tool('kniebeschermers-tegels', 'Kniebeschermers', 'Handig voor de onderste rij.', 'nice', 'B'),
  ],
  'rek-ophangen': [
    tool('boormachine', 'Accuboormachine', 'Boort de gaten en draait de schroeven vast.', 'essentieel', 'BGV'),
    tool('boorset', 'Steenboren en houtboren', 'Het juiste boortje voor jouw muur voorkomt barsten.', 'essentieel', 'BGV'),
    tool('rekwaterpas', 'Waterpas', 'Een rek dat recht hangt, blijft ook je spullen recht houden.', 'essentieel', 'BGV'),
    tool('rekmeetlint', 'Meetlint en potlood', 'Markeer de plaats van de gaten voor je boort.', 'essentieel', 'BGV'),
    tool('leidingzoeker', 'Leidingzoeker', 'Waarschuwt voor stroomkabels en waterleidingen in de muur.', 'essentieel', 'BG'),
    tool('schroevendraaier', 'Schroevendraaier', 'Voor het afwerken en het bijstellen van de bevestiging.', 'essentieel', 'B'),
    tool('boorhamer', 'Boorhamer', 'Boort moeiteloos door beton en steen. Voor een enkel rek huur je hem beter.', 'nice', 'BGV', true),
    tool('hamer', 'Hamer', 'Tikt pluggen op hun plaats.', 'nice', 'BG'),
    tool('stofvanger', 'Boorstofvanger', 'Vangt het stof op terwijl je boort.', 'nice', 'B'),
  ],
};

// Example prices in euro (demo data, not real HUBO prices): buying, and for big tools renting per period.
const PRICES = {
  verfroller: 6.95, hoekkwast: 4.95, verfbak: 3.95, afdekfolie: 2.99, schuurblok: 3.49, afplaktape: 3.49, vulmes: 5.95,
  trapladder: 49.95, verflat: 2.49, verlengsteel: 9.95, handschoenen: 7.95, schuurmachine: 89.95,
  vloerzaag: 129, meetlint: 4.95, afstandhouders: 3.95, aantrekijzer: 12.95, hobbymes: 3.95, rubberhamer: 8.95,
  kniebeschermers: 14.95, waterpas: 11.95, decoupeerzaag: 59.95, multitool: 79.95, stofzuiger: 69.95,
  tegelsnijder: 119, lijmkam: 4.95, tegelkruisjes: 2.49, tegelwaterpas: 11.95, voegrubber: 5.95, spons: 4.49,
  veiligheidsbril: 6.95, tegeltang: 14.95, hoekslijper: 99.95, menger: 12.95, kruislaser: 49.95,
  'kniebeschermers-tegels': 14.95, boormachine: 79.95, boorset: 19.95, rekwaterpas: 11.95, rekmeetlint: 4.95,
  leidingzoeker: 24.95, schroevendraaier: 6.95, boorhamer: 149, hamer: 9.95, stofvanger: 3.95,
};
// Renting costs about 6% of the price of the tool per day; 3 to 6% is the rule of thumb of rental companies.
const RENT = {
  schuurmachine: { price: 5.5, per: 'dag' },
  vloerzaag: { price: 7.95, per: 'dag' },
  tegelsnijder: { price: 6.95, per: 'dag' },
  hoekslijper: { price: 5.95, per: 'dag' },
  boorhamer: { price: 8.95, per: 'dag' },
};
// Where a tool stands in the example store: aisle 8 hand tools and painting, aisle 9 electric tools and safety.
// The third value is its number, the last digits of its (made up) barcode. The same thing in two jobs has one number.
const PLACES = {
  verfroller: [8, 'A1', 1], hoekkwast: [8, 'A2', 2], verfbak: [8, 'A3', 3], afdekfolie: [8, 'A4', 4], schuurblok: [8, 'A5', 5],
  afplaktape: [8, 'A6', 6], vulmes: [8, 'B1', 7], trapladder: [8, 'F4', 8], verflat: [8, 'B2', 9], verlengsteel: [8, 'B3', 10],
  handschoenen: [9, 'F1', 11], schuurmachine: [9, 'A1', 12], vloerzaag: [9, 'A3', 13], meetlint: [8, 'C1', 14],
  afstandhouders: [8, 'C2', 15], aantrekijzer: [8, 'C3', 16], hobbymes: [8, 'C4', 17], rubberhamer: [8, 'D1', 18],
  kniebeschermers: [9, 'F3', 19], waterpas: [8, 'D2', 20], decoupeerzaag: [9, 'B1', 21], multitool: [9, 'B3', 22],
  stofzuiger: [9, 'E1', 23], tegelsnijder: [9, 'C1', 24], lijmkam: [8, 'E1', 25], tegelkruisjes: [8, 'E2', 26],
  tegelwaterpas: [8, 'D2', 20], voegrubber: [8, 'E3', 27], spons: [8, 'E4', 28], veiligheidsbril: [9, 'F2', 29],
  tegeltang: [8, 'E5', 30], hoekslijper: [9, 'C3', 31], menger: [9, 'C5', 32], kruislaser: [9, 'D1', 33],
  'kniebeschermers-tegels': [9, 'F3', 19], boormachine: [9, 'D3', 34], boorset: [9, 'D4', 35], rekwaterpas: [8, 'D2', 20],
  rekmeetlint: [8, 'C1', 14], leidingzoeker: [9, 'D5', 36], schroevendraaier: [8, 'D4', 37], boorhamer: [9, 'E3', 38],
  hamer: [8, 'D3', 39], stofvanger: [9, 'E4', 40],
};
// You collect every rented tool at the rental desk.
export const RENTAL_DESK = { aisle: '10', shelf: 'F4' };

const barcodeOf = (number) => {
  const digits = `5400901${String(number).padStart(5, '0')}`;
  const sum = [...digits].reduce((total, digit, i) => total + digit * (i % 2 ? 3 : 1), 0);
  return `${digits}${(10 - (sum % 10)) % 10}`;
};
for (const list of Object.values(TOOLS)) {
  for (const t of list) {
    const [aisle, shelf, number] = PLACES[t.id];
    Object.assign(t, { price: PRICES[t.id], aisle: String(aisle), shelf, barcode: barcodeOf(number) });
    if (t.big) t.rent = RENT[t.id];
  }
}

const LEVEL_CODE = { Beginner: 'B', Gemiddeld: 'G', Gevorderd: 'V' };

// Tools for a job and level, essential ones first; an unknown level counts as Beginner.
export function toolsFor(projectId, level) {
  const code = LEVEL_CODE[level] ?? 'B';
  const order = { essentieel: 0, nice: 1 };
  return (TOOLS[projectId] ?? [])
    .filter((t) => t.levels.includes(code))
    .map(({ levels, ...rest }) => rest)
    .sort((a, b) => order[a.priority] - order[b.priority]);
}

export const allTools = () => Object.values(TOOLS).flat();

// A tool by its id, from any job; null when unknown (for example an old cart).
export function findTool(id) {
  for (const list of Object.values(TOOLS)) {
    const found = list.find((t) => t.id === id);
    if (found) return found;
  }
  return null;
}

// Cart ids of tools: "tool:<id>" to buy, "tool:<id>:rent" to rent.
export const toolCartId = (id, rent = false) => `tool:${id}${rent ? ':rent' : ''}`;

// The tool and the way (buy or rent) behind a cart id; null when it is no tool or the tool is unknown.
export function parseToolCartId(cartId) {
  const match = /^tool:(.+?)(:rent)?$/.exec(cartId);
  const tool = match ? findTool(match[1]) : null;
  return tool ? { tool, rent: Boolean(match[2]) && Boolean(tool.rent) } : null;
}
