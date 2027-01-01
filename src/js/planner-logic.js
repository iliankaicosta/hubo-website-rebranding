// Pure planner logic (US-03.2). No DOM, so it is easy to test.
export const MIN_CM = 50;
export const MAX_CM = 2000;
// The slider covers the common range; larger sizes can only be typed.
export const SLIDER_MIN_CM = 50;
export const SLIDER_MAX_CM = 800;

// Sizes are typed in meters ("5,5" or "5.5") and kept in whole centimeters internally.
export function parseMeters(text) {
  const clean = String(text ?? '').trim();
  // At most two decimals (whole centimeters), so rounding at the limits is predictable.
  if (!/^\d+([.,]\d{1,2})?$/.test(clean)) return null;
  const cm = Math.round(Number(clean.replace(',', '.')) * 100);
  return cm >= MIN_CM && cm <= MAX_CM ? cm : null;
}

// 550 -> "5,50" (two decimals, comma).
export function formatMeters(cm) {
  return (Math.round(cm) / 100).toFixed(2).replace('.', ',');
}

// Wall, tiled-wall and shelf jobs measure a height; the floor job measures a length.
const HEIGHT_PROJECTS = ['muur-schilderen', 'badkamer-betegelen', 'rek-ophangen'];

export function secondSizeName(projectId) {
  return HEIGHT_PROJECTS.includes(projectId) ? 'hoogte' : 'lengte';
}

// The room shows paint and tiles on every wall, but sizes, materials and price are for one wall (Ilian, 23 dec).
export const isForOneWall = (projectId) => ['muur-schilderen', 'badkamer-betegelen'].includes(projectId);
export function areaLabel(projectId, areaM2) {
  const area = `${areaM2.toFixed(1).replace('.', ',')} m²`;
  return isForOneWall(projectId) ? `1 muur: ${area}` : area;
}

// "tussen 0,5 en 20 m", for explanations and error messages.
export function sizeLimitsText() {
  const meters = (cm) => String(cm / 100).replace('.', ',');
  return `tussen ${meters(MIN_CM)} en ${meters(MAX_CM)} m`;
}

// validateDimensions works in centimeters; the screen converts typed meters with parseMeters first.
function checkSize(name, value) {
  const text = String(value ?? '').trim();
  if (text === '') return `Vul de ${name} van je ruimte in, ${sizeLimitsText()}.`;
  const number = Number(text.replace(',', '.'));
  if (!Number.isFinite(number) || number < MIN_CM || number > MAX_CM) {
    return `De ${name} moet een getal ${sizeLimitsText()} zijn.`;
  }
  return null;
}

export function validateDimensions(width, height, projectId) {
  const errors = {};
  const widthError = checkSize('breedte', width);
  const heightError = checkSize(secondSizeName(projectId), height);
  if (widthError) errors.width = widthError;
  if (heightError) errors.height = heightError;
  return { valid: Object.keys(errors).length === 0, errors };
}

// Round away floating point noise, then up, so we never advise too little.
const roundUp = (value) => Math.ceil(Math.round(value * 1e6) / 1e6);

const RULES = {
  'muur-schilderen': { unit: 'liter', quantity: ({ area }) => roundUp((area * 2) / 10) },
  'laminaat-leggen': { unit: 'pak', quantity: ({ area }) => roundUp((area * 1.1) / 2.2) },
  'rek-ophangen': { unit: 'bevestiging', quantity: ({ widthCm }) => Math.max(2, roundUp(widthCm / 50)) },
  'badkamer-betegelen': { unit: 'm2', quantity: ({ area }) => roundUp(area * 1.1) },
};

// The real floor in m2 and the length of all walls in m, for a scanned room (room-shape.js) of width x length cm.
const sidesOf = ({ corners }) => corners.map((a, i) => [a, corners[(i + 1) % corners.length]]);
export function floorArea(room, width, length) {
  const measured = Math.abs(sidesOf(room).reduce((sum, [a, b]) => sum + a[0] * b[1] - b[0] * a[1], 0)) / 2;
  return (measured * width * length) / 10000 / (room.width * room.length);
}
function wallsLength(room, width, length) {
  const [sx, sz] = [width / 100 / room.width, length / 100 / room.length];
  return sidesOf(room).reduce((sum, [a, b]) => sum + Math.hypot((b[0] - a[0]) * sx, (b[1] - a[1]) * sz), 0);
}

// The surface in m2. After a scan a floor job counts the real floor, also when it is not a rectangle.
export function surfaceArea(projectId, widthCm, heightCm, room = null) {
  if (room && secondSizeName(projectId) === 'lengte') return floorArea(room, widthCm, heightCm);
  // Under a sloping roof that one wall fills only a part of its rectangle (room-shape.js).
  return ((widthCm * heightCm) / 10000) * (room?.wallShare ?? 1);
}

// What somebody says they have or want: "geen gips" and "niet zwaar" do not count, up to the comma or "maar".
export const wantedWords = (answer) => String(answer ?? '').replace(/\b(geen|niet|nooit|zonder)\b.*?(?=[,.;]|\bmaar\b|\bwel\b|$)/gi, ' ');

// What a job for one wall covers, in words; a bathroom can have the floor too.
export function wallText(projectId, answers) {
  if (!isForOneWall(projectId)) return '';
  return projectId === 'badkamer-betegelen' && /vloer/i.test(wantedWords(answers?.answer3)) ? '1 muur en de vloer' : '1 muur';
}

// The amount in one sentence; some finishes go by another measure.
const RULES_BY_ANSWER = [
  { when: /betonlook/i, project: 'muur-schilderen', unit: 'kg', quantity: ({ area }) => roundUp(area / 15) * 10 },
  { when: /visgraat/i, project: 'laminaat-leggen', unit: 'pak', quantity: ({ area }) => roundUp((area * 1.15) / 1.2) },
];
export function buildPlan(projectId, widthCm, heightCm, mockdata, room = null, answers = null) {
  const known = mockdata?.projects?.some((p) => p.id === projectId);
  const rule = RULES_BY_ANSWER.find(({ when, project }) => project === projectId && when.test(wantedWords(answers?.answer4))) ?? RULES[projectId];
  if (!known || !rule) throw new Error(`Onbekend project: ${projectId}`);
  const width = Number(String(widthCm).replace(',', '.'));
  const height = Number(String(heightCm).replace(',', '.'));
  const area = surfaceArea(projectId, width, height, room);
  return {
    projectId,
    unit: rule.unit,
    quantity: rule.quantity({ area, widthCm: width }) + (wallText(projectId, answers).includes('vloer') ? roundUp(bathFloor({ widthCm: width, floor: wallJobFloor(projectId, room) }) * 1.1) : 0),
    areaM2: area,
  };
}

// How the floor is drawn, from the answer on the laying pattern.
export const patternOf = (answer) => (/visgraat/i.test(wantedWords(answer)) ? 'visgraat' : 'recht');

const QUESTIONS = {
  'muur-schilderen': {
    step3: { label: 'Ondergrond', title: 'Wat voor muur ga je schilderen?', options: ['Een gladde, gepleisterde muur', 'Een ruwe of beschadigde muur', 'Een muur met oude verf'] },
    step4: { label: 'Afwerking', title: 'Welke afwerking wil je?', options: ['Mat', 'Zijdeglans', 'Hoogglans', 'Kalkverf', 'Betonlook'] },
  },
  'laminaat-leggen': {
    step3: { label: 'Vloer', title: 'Wat ligt er nu op de vloer?', options: ['Kale betonvloer', 'Oude vloerbekleding', 'Tegels'] },
    step4: { label: 'Legpatroon', title: 'Hoe wil je het laminaat leggen?', options: ['Recht, evenwijdig aan de muur', 'Schuin, in een visgraatpatroon'] },
  },
  'rek-ophangen': {
    step3: { label: 'Muur', title: 'In wat voor muur komt het rek?', options: ['Bakstenen of betonnen muur', 'Gipsplaten muur', 'Houten wand'] },
    step4: { label: 'Gewicht', title: 'Wat komt er op het rek te staan?', options: ['Lichte spullen, zoals boeken', 'Zware spullen, zoals bokalen en gereedschap'] },
  },
  'badkamer-betegelen': {
    step3: { label: 'Zone', title: 'Welk deel van de badkamer betegel je?', options: ['Alleen de wand', 'De wand en de vloer', 'Enkel rond de douche'] },
    step4: { label: 'Voegkleur', title: 'Welke voegkleur past bij jou?', options: ['Wit', 'Grijs', 'Zwart'] },
  },
};

export function getStepQuestions(projectId) {
  const questions = QUESTIONS[projectId];
  if (!questions) throw new Error(`Onbekend project: ${projectId}`);
  return questions;
}

// Material list (US-03.5): product id and how many of it a job of this size needs.
const perimeterM = ({ widthCm, heightCm, room }) => (room ? wallsLength(room, widthCm, heightCm) : (2 * (widthCm + heightCm)) / 100);
const MATERIAL_RULES = {
  'muur-schilderen': {
    p01: ({ area }) => roundUp(area / 50),
    p02: ({ area }) => roundUp(area / 50),
    p03: () => 2,
    p04: (size) => roundUp(perimeterM(size) / 50),
    p05: () => 2,
  },
  'laminaat-leggen': {
    p06: ({ area }) => roundUp((area * 1.1) / 2.2),
    p07: ({ area }) => roundUp(area / 10),
    p08: (size) => roundUp(perimeterM(size) / 2.4),
  },
  'rek-ophangen': {
    p09: ({ widthCm }) => Math.max(1, roundUp(widthCm / 80)),
    p10: () => 1,
  },
  'badkamer-betegelen': {
    p11: ({ area }) => roundUp(area * 1.1),
    p12: ({ area }) => roundUp(area / 5),
    p13: ({ area }) => roundUp(area / 10),
    p14: ({ area }) => roundUp(area / 10),
  },
};

// What an answer in step 3 or 4 changes in that list (feedback Ilian, 1 Jan). Your own words count too: "when" looks for them.
// add: products on top of the list, swap: another product in the place of one, set: another amount,
// more: what comes on top of an amount, drop: not needed, unless the other answer keeps it.
// A scan knows the real floor; without one the bathroom is taken as 2 m deep.
const wallJobFloor = (projectId, room) => (room && secondSizeName(projectId) !== 'lengte' ? floorArea(room, room.width * 100, room.length * 100) : null);
const bathFloor = ({ widthCm, floor }) => floor ?? (widthCm / 100) * 2;
const ANSWER_MATERIALS = {
  'muur-schilderen': {
    answer3: [
      { when: /ruw|beschadigd|barst|gaten/i, add: { p15: ({ area }) => roundUp(area / 15) }, more: { p02: () => 1 }, keep: ['p02'], why: 'Je muur is ruw of beschadigd. Je vult ze eerst, en ze zuigt meer voorstrijk op.' },
      { when: /oude verf|geverfd|geschilderd/i, add: { p16: ({ area }) => roundUp(area / 30) }, drop: ['p02'], why: (size, kept) => `Je maakt je oude verf eerst vetvrij.${kept.includes('p02') ? '' : ' Dan heb je geen voorstrijk nodig.'}` },
    ],
    answer4: [
      { when: /zijdeglans/i, swap: { p01: ['p17', ({ area }) => roundUp(area / 50)] }, why: 'Zijdeglans glanst zacht en kan tegen een vochtige doek.' },
      { when: /hoogglans/i, swap: { p01: ['p18', ({ area }) => roundUp(area / 50)] }, why: 'Hoogglans blinkt en weerkaatst het licht. Elk putje valt op, dus werk je muur goed glad af.' },
      { when: /kalkverf/i, swap: { p01: ['p19', ({ area }) => roundUp(area / 25)] }, add: { p20: () => 1 }, set: { p03: () => 1 }, keep: ['p02'], why: 'Kalkverf breng je aan met een blokkwast, altijd op een laag voorstrijk. De roller is voor de voorstrijk.' },
      { when: /betonlook/i, swap: { p01: ['p21', ({ area }) => roundUp(area / 15)] }, add: { p22: () => 1 }, set: { p03: () => 1 }, keep: ['p02'], why: 'Betonlook strijk je uit met een spaan, altijd op een laag voorstrijk. De roller is voor de voorstrijk.' },
    ],
  },
  'laminaat-leggen': {
    answer3: [
      { when: /bekleding|tapijt|vinyl/i, add: { p23: ({ area }) => roundUp(area / 25) }, why: 'Je oude vloerbekleding moet eerst weg. Daarvoor heb je stevige zakken nodig.' },
      { when: /\btegel/i, add: { p24: ({ area }) => roundUp(area / 10) }, why: 'Je vult eerst de voegen van je tegels, zodat de vloer vlak is.' },
    ],
    answer4: [
      { when: /visgraat/i, swap: { p06: ['p25', ({ area }) => roundUp((area * 1.15) / 1.2)] }, why: 'Voor een visgraat neem je kortere planken. Je zaagt meer, dus we rekenen 15% extra.' },
    ],
  },
  'rek-ophangen': {
    answer3: [
      { when: /gips|holle/i, swap: { p10: ['p26', () => 1] }, why: (size, kept, skipped) => `In een gipsplaten muur houden gewone pluggen niet. ${skipped.includes('p10') ? 'Neem je eigen hollewandpluggen mee.' : 'Je neemt hollewandpluggen.'}` },
      { when: /hout/i, swap: { p10: ['p27', () => 1] }, why: 'In hout schroef je zonder pluggen.' },
    ],
    answer4: [
      { when: /zwa/i, add: { p28: ({ widthCm }) => Math.max(1, roundUp(widthCm / 80)) }, why: 'Voor zware spullen komen er extra steunen onder je rek.' },
    ],
  },
  'badkamer-betegelen': {
    answer3: [
      {
        when: /vloer/i,
        add: { p29: (size) => roundUp(bathFloor(size) * 1.1) },
        more: { p12: (size) => roundUp(bathFloor(size) / 5), p13: (size) => roundUp(bathFloor(size) / 10), p14: (size) => roundUp(bathFloor(size) / 10) },
        why: ({ widthCm, floor }) => (floor ? `Je vloer van ${floor.toFixed(1).replace('.', ',')} m² telt mee, met lijm en voegmortel.` : `We rekenen je vloer als ${formatMeters(widthCm)} × 2,00 m. Is ze groter, pas dan het aantal aan op je lijst.`),
      },
      { when: /douche/i, add: { p30: ({ area }) => roundUp(area / 6) }, why: 'Rond de douche maak je de muur eerst waterdicht.' },
    ],
    answer4: [
      { when: /wit/i, swap: { p13: ['p31', ({ area }) => roundUp(area / 10)] } },
      { when: /zwart/i, swap: { p13: ['p32', ({ area }) => roundUp(area / 10)] } },
    ],
  },
};
// In step 3 two things can be true at once ("oude verf met barsten"); there is only one finish.
// Two that change the same product ("gipsplaat op hout"): the first one counts.
function changesFor(projectId, answers) {
  const found = (key) => ANSWER_MATERIALS[projectId][key].filter(({ when }) => when.test(wantedWords(answers?.[key])));
  const taken = new Set();
  return [...found('answer3'), ...found('answer4').slice(0, 1)].filter(({ swap = {} }) => {
    if (Object.keys(swap).some((id) => taken.has(id))) return false;
    Object.keys(swap).forEach((id) => taken.add(id));
    return true;
  });
}

// The steps of the job, with the ones your answers change. In STEP_TEXTS a step has its place in the list (from 0).
const STEP_TEXTS = {
  p02: { // old paint, and no primer on the list
    2: { title: 'Muur voorbereiden', explanation: 'Was de muur met verfreiniger en laat ze drogen. Vul gaatjes en schuur de oude verf licht op, zodat de nieuwe laag hecht.', short: 'Vetvrij maken, gaatjes vullen en licht opschuren.', tip: 'Wrijf met je hand over de muur. Komt er poeder af, was ze dan nog een keer.' },
  },
  p19: {
    3: { title: 'Eerste laag kalkverf aanbrengen', explanation: 'Roer de kalkverf goed door. Breng ze aan met de blokkwast, in korte streken die elkaar kruisen.', short: 'Met de blokkwast, in korte gekruiste streken.', tip: 'Werk een hele muur in een keer af, anders zie je waar je gestopt bent.' },
    4: { title: 'Tweede laag kalkverf aanbrengen', explanation: 'Laat de eerste laag helemaal drogen, de droogtijd staat op het blik. Breng een dunne tweede laag aan met dezelfde streken. Zo krijg je de wolken.', short: 'Laten drogen en een dunne tweede laag met de blokkwast.', tip: 'Natte kalkverf is donkerder. De echte kleur zie je pas als ze droog is.' },
  },
  p21: {
    3: { title: 'Eerste laag betonlook uitstrijken', explanation: 'Roer de betonlook goed door. Strijk met de spaan een dunne laag uit, in verschillende richtingen.', short: 'Dunne laag uitstrijken met de spaan.', tip: 'Hou de spaan bijna plat, dan krijg je geen strepen.' },
    4: { title: 'Tweede laag betonlook uitstrijken', explanation: 'Laat de eerste laag drogen en schuur bobbels weg. Strijk een tweede dunne laag uit en maak ze glad met de spaan.', short: 'Drogen, licht schuren en een tweede dunne laag.', tip: 'Kleine verschillen mogen: die maken het net echt beton.' },
  },
  p23: {
    0: { title: 'Oude vloer weghalen en laminaat laten wennen', explanation: 'Snijd je oude vloerbekleding in stroken en haal ze weg, met nietjes en lijmresten. Leg de gesloten pakken laminaat in de kamer, zo lang als op de verpakking staat.', short: 'Oude bekleding weg en de pakken laten wennen.', tip: 'Smalle stroken passen makkelijker in een puinzak.' },
  },
  p24: {
    0: { title: 'Voegen vullen en laminaat laten wennen', explanation: 'Maak je tegels schoon en vul de voegen met egaliseermiddel. Laat alles drogen. Leg intussen de gesloten pakken laminaat in de kamer, zo lang als op de verpakking staat.', short: 'Voegen vullen, laten drogen en de pakken laten wennen.', tip: 'Zit er een tegel los? Zet die eerst vast.' },
  },
  p25: {
    2: { title: 'De eerste rijen leggen', explanation: 'Teken een rechte lijn in het midden van de kamer. Leg daar de eerste planken schuin tegen elkaar, in een V.', short: 'Start in het midden, langs een rechte lijn.', tip: 'Leg eerst een paar rijen los, dan zie je of het patroon recht loopt.' },
    3: { title: 'Het patroon verder leggen', explanation: 'Werk van het midden naar de muren en klik elke plank schuin tegen de vorige. Zaag de planken aan de rand op maat en zet er afstandsblokjes tussen.', short: 'Van het midden naar de muren klikken.', tip: 'Kijk om de paar rijen of de punten nog op een rechte lijn liggen.' },
  },
  p27: {
    2: { title: 'Voorboren', explanation: 'Boor met een houtboor die dunner is dan je schroef. Zo splijt het hout niet.', short: 'Dun voorboren met een houtboor.' },
    3: { title: 'Schroeven plaatsen', explanation: 'Draai de schroeven of de steunen recht in het hout tot ze stevig vastzitten. Je hebt geen pluggen nodig.', short: 'Schroeven recht in het hout, zonder plug.', tip: 'Schroef in de balken achter de wand, daar houdt het rek het best.' },
  },
};
export function stepsFor(project, answers) {
  const changes = changesFor(project.id, answers);
  const kept = changes.flatMap(({ keep = [] }) => keep);
  const ids = changes.flatMap(({ add = {}, swap = {}, drop = [] }) => [...Object.keys(add), ...Object.values(swap).map(([id]) => id), ...drop.filter((id) => !kept.includes(id))]);
  return project.steps.map((step, index) => Object.assign({}, step, ...ids.map((id) => STEP_TEXTS[id]?.[index])));
}

// Every product this job can need, whatever you answer.
export function productsOf(projectId) {
  const changes = Object.values(ANSWER_MATERIALS[projectId]).flat();
  return [...new Set([...Object.keys(MATERIAL_RULES[projectId]), ...changes.flatMap(({ add = {}, swap = {} }) => [...Object.keys(add), ...Object.values(swap).map(([id]) => id)])])];
}

const toCents = (amount) => Math.round(amount * 100) / 100;

// Per level: Beginner buys extra of some products, Gevorderd skips some. Gemiddeld is the basic list.
const LEVEL_MATERIALS = {
  'muur-schilderen': { Beginner: { extra: { p03: 1, p04: 1, p05: 1 } }, Gevorderd: { drop: ['p04', 'p05'] } },
  'laminaat-leggen': { Beginner: { extra: { p06: 1, p07: 1, p08: 1 } }, Gevorderd: { drop: ['p08'] } },
  'rek-ophangen': { Beginner: { extra: { p10: 1 } }, Gevorderd: { drop: ['p10'] } },
  'badkamer-betegelen': { Beginner: { extra: { p12: 1, p13: 1, p14: 1 } }, Gevorderd: { drop: ['p14'] } },
};

const LEVEL_PLANS = {
  'muur-schilderen': {
    Beginner: { time: '5 tot 7 uur', note: 'Extra afplaktape, afdekfolie en een tweede roller, en meer tijd om rustig af te plakken.' },
    Gemiddeld: { time: '3 tot 5 uur', note: 'De basislijst: verf, roller, afplaktape, afdekfolie en wat jouw muur nodig heeft.' },
    Gevorderd: { time: '2 tot 4 uur', note: 'Zonder afplaktape en afdekfolie: je werkt met een vaste hand.' },
  },
  'laminaat-leggen': {
    Beginner: { time: '1 tot 2 dagen', note: 'Een extra pak, extra ondervloer en extra plinten voor zaagfouten en reserve.' },
    Gemiddeld: { time: '1 dag', note: 'De basislijst: laminaat, ondervloer en plinten.' },
    Gevorderd: { time: '5 tot 7 uur', note: 'Zonder nieuwe plinten: je hergebruikt de bestaande.' },
  },
  'rek-ophangen': {
    Beginner: { time: '2 tot 3 uur', note: 'Een tweede set om het vast te maken, voor als een gat mislukt.' },
    Gemiddeld: { time: '1 tot 2 uur', note: 'De basislijst: wandrek en een set om het vast te maken.' },
    Gevorderd: { time: '45 tot 60 minuten', note: 'Alleen het rek: je gebruikt je eigen schroeven en pluggen.' },
  },
  'badkamer-betegelen': {
    Beginner: { time: '2 tot 3 dagen', note: 'Extra lijm, voegmortel en tegelkruisjes, en meer tijd om rustig te leggen.' },
    Gemiddeld: { time: '1 tot 2 dagen', note: 'De basislijst: tegels, lijm, voegmortel en tegelkruisjes.' },
    Gevorderd: { time: '1 dag', note: 'Zonder tegelkruisjes: je legt op het oog met je waterpas.' },
  },
};

export function levelPlan(projectId, level) {
  const plan = LEVEL_PLANS[projectId]?.[level];
  if (!plan) throw new Error(`Onbekend project of niveau: ${projectId} / ${level}`);
  return { ...plan, minutes: minutesOf(plan.time) };
}

// Middle of the time range in minutes ("5 tot 7 uur" gives 360); a day counts as 8 hours.
function minutesOf(time) {
  const [, from, to, unit] = time.match(/^(\d+)(?: tot (\d+))?\s*(uur|minuten|dag(?:en)?)$/);
  const middle = (Number(from) + Number(to ?? from)) / 2;
  return middle * (unit === 'uur' ? 60 : unit === 'minuten' ? 1 : 480);
}

// answers: { answer3, answer4 } of step 3 and 4. reasons: why they change the list, in one sentence each.
export function buildMaterials(projectId, widthCm, heightCm, mockdata, level, room = null, answers = null) {
  const rules = MATERIAL_RULES[projectId];
  if (!rules) throw new Error(`Onbekend project: ${projectId}`);
  const { extra = {}, drop = [] } = LEVEL_MATERIALS[projectId][level] ?? {};
  const isFloor = secondSizeName(projectId) === 'lengte';
  const size = {
    widthCm, heightCm, area: surfaceArea(projectId, widthCm, heightCm, room), room: isFloor ? room : null,
    floor: wallJobFloor(projectId, room),
  };
  const changes = changesFor(projectId, answers);
  const merged = (key) => Object.assign({}, ...changes.map((change) => change[key]));
  const [add, swap, set, more] = ['add', 'swap', 'set', 'more'].map(merged);
  const kept = changes.flatMap((change) => change.keep ?? []);
  const skipped = [...drop, ...changes.flatMap((change) => change.drop ?? []).filter((id) => !kept.includes(id))];
  const line = (id, quantity) => {
    const { name, price, aisle, shelf, stock } = mockdata.products.find((p) => p.id === id);
    return { id, name, quantity, unitPrice: price, lineTotal: toCents(quantity * price), aisle, shelf, stock };
  };
  // The preparation (step 3) comes first, what the finish adds (step 4) comes last.
  const first = changes.filter((change) => ANSWER_MATERIALS[projectId].answer3.includes(change)).flatMap((change) => Object.keys(change.add ?? {}));
  const added = (ids) => ids.map((id) => line(id, add[id](size)));
  const lines = [
    ...added(first),
    ...Object.entries(rules).filter(([id]) => !skipped.includes(id)).map(([id, rule]) => {
      const [product, amount] = swap[id] ?? [id, set[id] ?? rule];
      return line(product, amount(size) + (more[id]?.(size) ?? 0) + (extra[id] ?? 0));
    }),
    ...added(Object.keys(add).filter((id) => !first.includes(id))),
  ];
  const reasons = changes.map(({ why }) => (typeof why === 'function' ? why(size, kept, skipped) : why)).filter(Boolean);
  return { lines, total: toCents(lines.reduce((sum, { lineTotal }) => sum + lineTotal, 0)), areaM2: size.area, reasons };
}

// Personal advice (US-02.11): 2 to 4 tips that follow the visitor's choices. Sizes in cm.
const LEVEL_ORDER = ['Beginner', 'Gemiddeld', 'Gevorderd'];
const BIG_ROOM_M2 = 15;
// Paint colours of the palette (paint-colors.js) with a luminance under 0.35. This file has no imports.
const DARK_PAINTS = ['antraciet', 'nachtblauw', 'petrol', 'flessengroen', 'wijnrood', 'espresso'];

export function advisorTips(projectId, { level, color, width, height } = {}, mockdata) {
  const project = mockdata?.projects?.find((p) => p.id === projectId);
  if (!project) throw new Error(`Onbekend project: ${projectId}`);
  const chosen = LEVEL_ORDER.includes(level) ? level : 'Gemiddeld';
  const { time, note } = levelPlan(projectId, chosen);
  const step = project.steps[Math.min(LEVEL_ORDER.indexOf(chosen), project.steps.length - 1)];
  const tips = [step.tip, `Als ${chosen.toLowerCase()} reken je op ${time}. ${note}`];
  if (projectId === 'muur-schilderen' && DARK_PAINTS.includes(color)) {
    tips.push('Donkere kleur: reken op een extra laag en rol met een goede roller, dan blijft het mooi egaal.');
  }
  if ((Number(width) * Number(height)) / 10000 >= BIG_ROOM_M2) {
    tips.push('Grote ruimte: vraag iemand om mee te helpen en werk muur na muur, dan houd je het overzicht.');
  }
  return tips;
}

// Warm tip cards (US-02.13): short, in the "jij" form. Per job: preparation, during and waiting time depend on the
// level; safety and tidying up are the same for every level. Every text stays at 160 characters or fewer.
export const TIP_TITLES = {
  voorbereiding: 'Zo begin je goed',
  tijdens: 'Tijdens het werk',
  wachttijd: 'Wachttijd: benut hem',
  veiligheid: 'Veilig blijven',
  opruimen: 'Opruimen',
};
const TIP_ICONS = { voorbereiding: 'clipboard', tijdens: 'hand', wachttijd: 'coffee', veiligheid: 'shield', opruimen: 'broom' };

// Four cards fit the pop-up; every level skips another type, and the waiting tip is always there.
const TIP_TYPES = {
  Beginner: ['voorbereiding', 'tijdens', 'wachttijd', 'veiligheid'],
  Gemiddeld: ['voorbereiding', 'tijdens', 'wachttijd', 'opruimen'],
  Gevorderd: ['tijdens', 'wachttijd', 'veiligheid', 'opruimen'],
};
const MAX_TIP_CARDS = 4;

const TIP_CARDS = {
  'muur-schilderen': {
    voorbereiding: {
      Beginner: 'Jij kan dit! Leg alles klaar voor je start: verf, roller, tape en folie. Dan hoef je later niet te zoeken met natte handen.',
      Gemiddeld: 'Leg je spullen klaar en plak eerst af. Een scherpe tapelijn is het halve werk.',
      Gevorderd: 'Bekijk de muur met een lamp schuin langs de muur. Plekken die je nu ziet, zie je straks in de verf.',
    },
    tijdens: {
      Beginner: 'Werk in vlakken van ongeveer een meter en rol steeds in dezelfde richting. Rustig tempo, geen stress.',
      Gemiddeld: 'Rol van nat naar nat en werk een hele muur in een keer af. Zo zie je straks geen aanzetten.',
      Gevorderd: 'Trek eerst de randen en hoeken met een kwast, rol daarna meteen de vlakken. Zo blijft alles nat in nat.',
    },
    wachttijd: {
      Beginner: 'Verf aan het drogen? Zet koffie, kijk een aflevering van je favoriete serie of bereid alvast de volgende muur voor.',
      Gemiddeld: 'Droogt de eerste laag? Bereid de volgende muur voor, was je roller of neem gewoon een koffiepauze.',
      Gevorderd: 'Wacht je op de laag? Plak de volgende muur af, of kijk een aflevering van je serie. Verdiend.',
    },
    veiligheid: 'Zet een raam open voor frisse lucht en leg een doek onder de ladder. Zo blijft je klus veilig en proper.',
    opruimen: 'Trek de tape af als de verf nog licht vochtig is, dan scheurt er niets mee. Sluit het blik goed af.',
  },
  'laminaat-leggen': {
    voorbereiding: {
      Beginner: 'Jij kan dit! Leg de pakken een dag in de kamer, zodat het laminaat went aan de temperatuur. Daarna leg je veel mooier.',
      Gemiddeld: 'Laat de pakken in de kamer acclimatiseren en controleer of de ondervloer vlak is voor je begint.',
      Gevorderd: 'Meet de laatste rij vooraf en verdeel het verschil over de eerste en laatste rij. Dat ziet er het mooist uit.',
    },
    tijdens: {
      Beginner: 'Leg de eerste rij heel recht, de rest volgt vanzelf. Laat 8 mm ruimte langs de muur voor uitzetten.',
      Gemiddeld: 'Mix planken uit verschillende pakken en schuif de naden minstens 30 cm. Zo oogt de vloer natuurlijk.',
      Gevorderd: 'Werk met een trekijzer en tikblok. Zo sluiten de naden strak zonder dat je de randen beschadigt.',
    },
    wachttijd: {
      Beginner: 'Even moe van het bukken? Neem een koffiepauze en bekijk je werk vanuit de deuropening. Zie je al wat je bereikt hebt?',
      Gemiddeld: 'Pauze? Zaag alvast de planken van de volgende rij op maat, of kijk een aflevering van je serie.',
      Gevorderd: 'Pak ondertussen de plinten aan: schilder ze of zaag ze alvast op maat, dan ben je daarna sneller klaar.',
    },
    veiligheid: 'Draag knie\u00ebnbeschermers en een stofmasker bij het zagen. Zaag liefst buiten of bij een open raam.',
    opruimen: 'Stofzuig de vloer en veeg zaagsel weg voor je plinten plaatst. Overschot laminaat bewaar je voor later herstel.',
  },
  'rek-ophangen': {
    voorbereiding: {
      Beginner: 'Jij kan dit! Houd het rek tegen de muur en teken met potlood de gaten aan. Gebruik je waterpas voor je boort.',
      Gemiddeld: 'Zoek met een detector naar leidingen en teken je boorgaten af op een strook tape.',
      Gevorderd: 'Controleer het draagvermogen van muur, pluggen en rek samen. Het zwakste punt bepaalt hoeveel het houdt.',
    },
    tijdens: {
      Beginner: 'Boor op een rustig tempo en zet tape op de boor als diepte-merkteken. Schroef daarna eerst alles los vast.',
      Gemiddeld: 'Boor rechtdoor, blaas het gat leeg en klop de plug erin. Span het rek pas aan als alles waterpas hangt.',
      Gevorderd: 'Boor een pilootgat en zet het rek in een keer. Controleer met je waterpas voor je alles vastdraait.',
    },
    wachttijd: {
      Beginner: 'Rek hangt? Laat het even rusten, zet koffie en kom daarna terug om te testen met een eerste paar spullen.',
      Gemiddeld: 'Pauze nodig? Sorteer ondertussen wat er op het rek komt, dan staat alles meteen op zijn plek.',
      Gevorderd: 'Even stilstaan? Bekijk al wat je met het volgende rek of de volgende muur gaat doen.',
    },
    veiligheid: 'Draag een stofmasker en een veiligheidsbril bij het boren. Boor nooit boven of onder een stopcontact.',
    opruimen: 'Zuig het boorstof meteen op en sla je materiaal op in dezelfde doos. Dan vind je alles bij de volgende klus.',
  },
  'badkamer-betegelen': {
    voorbereiding: {
      Beginner: 'Jij kan dit! Leg de tegels eerst droog uit op de vloer, zonder lijm. Dan zie je al hoe het wordt en kan je nog wijzigen.',
      Gemiddeld: 'Kies je startlijn met je waterpas en leg een droge rij uit. Zo zie je meteen of je een tegel moet snijden.',
      Gevorderd: 'Zet een lat als hulplijn en bereken waar je laatste rij uitkomt, dan vermijd je een smalle strook.',
    },
    tijdens: {
      Beginner: 'Werk in kleine stukken van ongeveer een halve vierkante meter. Druk elke tegel stevig aan en controleer met je waterpas.',
      Gemiddeld: 'Kam de lijm in een richting en leg tegelkruisjes op elke hoek. Haal na een paar tegels er een terug los om te controleren.',
      Gevorderd: 'Werk in vlakken en controleer regelmatig met je waterpas. Verwijder lijm uit de voegen voor ze hard wordt.',
    },
    wachttijd: {
      Beginner: 'Lijm moet drogen? Dat duurt een dag. Ruim op, maak foto\u2019s van het resultaat en stuur ze naar iemand die je trots wil maken.',
      Gemiddeld: 'Laat de lijm een nachtje drogen. Ruim ondertussen op, maak een foto en kijk een aflevering van je serie.',
      Gevorderd: 'Lijm droogt? Bereid de voegmortel voor, plan de kit en geniet even van je werk.',
    },
    veiligheid: 'Draag een veiligheidsbril en handschoenen bij het snijden. Tegelsplinters zijn scherp en gaan overal heen.',
    opruimen: 'Spoel de spons vaak uit en veeg lijmresten direct weg. Gedroogde lijm krijg je er later haast niet meer af.',
  },
};

export function advisorTipCards(projectId, { level, color, width, height } = {}, mockdata) {
  if (!mockdata?.projects?.some((p) => p.id === projectId) || !TIP_CARDS[projectId]) throw new Error(`Onbekend project: ${projectId}`);
  const chosen = LEVEL_ORDER.includes(level) ? level : 'Gemiddeld';
  const texts = TIP_CARDS[projectId];
  const text = (type) => (typeof texts[type] === 'string' ? texts[type] : texts[type][chosen]);
  const cards = TIP_TYPES[chosen].map((type) => ({ type, icon: TIP_ICONS[type], title: TIP_TITLES[type], text: text(type) }));
  if (projectId === 'muur-schilderen' && DARK_PAINTS.includes(color)) {
    cards.splice(2, 0, { type: 'tijdens', icon: 'hand', title: 'Donkere kleur', text: 'Reken op een extra laag en rol met een goede roller, dan blijft het mooi egaal.' });
  }
  if ((Number(width) * Number(height)) / 10000 >= BIG_ROOM_M2) {
    cards.splice(2, 0, { type: 'tijdens', icon: 'hand', title: 'Grote ruimte', text: 'Vraag iemand om mee te helpen en werk muur na muur, dan houd je het overzicht.' });
  }
  // Extra cards for a dark colour or a big room push out the last card, but never the waiting tip.
  while (cards.length > MAX_TIP_CARDS) cards.splice(cards.findLastIndex((card) => card.type !== 'wachttijd'), 1);
  return cards;
}
