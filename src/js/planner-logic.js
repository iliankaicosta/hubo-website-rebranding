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

export function buildPlan(projectId, widthCm, heightCm, mockdata) {
  const known = mockdata?.projects?.some((p) => p.id === projectId);
  const rule = RULES[projectId];
  if (!known || !rule) throw new Error(`Onbekend project: ${projectId}`);
  const width = Number(String(widthCm).replace(',', '.'));
  const height = Number(String(heightCm).replace(',', '.'));
  const area = (width * height) / 10000;
  return {
    projectId,
    unit: rule.unit,
    quantity: rule.quantity({ area, widthCm: width }),
    areaM2: area,
  };
}

const QUESTIONS = {
  'muur-schilderen': {
    step3: { label: 'Ondergrond', title: 'Wat voor muur ga je schilderen?', options: ['Een gladde, gepleisterde muur', 'Een ruwe of beschadigde muur', 'Een muur met oude verf'] },
    step4: { label: 'Afwerking', title: 'Welke afwerking wil je?', options: ['Mat', 'Zijdeglans'] },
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
const perimeterM = ({ widthCm, heightCm }) => (2 * (widthCm + heightCm)) / 100;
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
    Gemiddeld: { time: '3 tot 5 uur', note: 'De basislijst: verf, voorstrijk, roller, afplaktape en afdekfolie.' },
    Gevorderd: { time: '2 tot 4 uur', note: 'Zonder afplaktape en afdekfolie: je werkt met een vaste hand.' },
  },
  'laminaat-leggen': {
    Beginner: { time: '1 tot 2 dagen', note: 'Een extra pak, extra ondervloer en extra plinten voor zaagfouten en reserve.' },
    Gemiddeld: { time: '1 dag', note: 'De basislijst: laminaat, ondervloer en plinten.' },
    Gevorderd: { time: '5 tot 7 uur', note: 'Zonder nieuwe plinten: je hergebruikt de bestaande.' },
  },
  'rek-ophangen': {
    Beginner: { time: '2 tot 3 uur', note: 'Een tweede set schroeven en pluggen voor als een gat mislukt.' },
    Gemiddeld: { time: '1 tot 2 uur', note: 'De basislijst: wandrek en een set schroeven en pluggen.' },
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

export function buildMaterials(projectId, widthCm, heightCm, mockdata, level) {
  const rules = MATERIAL_RULES[projectId];
  if (!rules) throw new Error(`Onbekend project: ${projectId}`);
  const { extra = {}, drop = [] } = LEVEL_MATERIALS[projectId][level] ?? {};
  const size = { widthCm, heightCm, area: (widthCm * heightCm) / 10000 };
  const lines = Object.entries(rules).filter(([id]) => !drop.includes(id)).map(([id, rule]) => {
    const { name, price, aisle, shelf, stock } = mockdata.products.find((p) => p.id === id);
    const quantity = rule(size) + (extra[id] ?? 0);
    return { id, name, quantity, unitPrice: price, lineTotal: toCents(quantity * price), aisle, shelf, stock };
  });
  return { lines, total: toCents(lines.reduce((sum, line) => sum + line.lineTotal, 0)), areaM2: size.area };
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

// Example calculation (US-03.16): what a visitor saves with a plan, assuming overbuying and extra shop trips without one.
const SAVINGS_ASSUMPTIONS = {
  Beginner: { overbuyPercent: 30, extraTrips: 3 },
  Gemiddeld: { overbuyPercent: 20, extraTrips: 2 },
  Gevorderd: { overbuyPercent: 10, extraTrips: 1 },
};
const MINUTES_PER_TRIP = 40;

export function planSavings(level, total) {
  const { overbuyPercent, extraTrips } = SAVINGS_ASSUMPTIONS[level] ?? SAVINGS_ASSUMPTIONS.Gemiddeld;
  const withoutPlan = Math.round(total * (100 + overbuyPercent)) / 100;
  const savedEuro = Math.round((withoutPlan - total) * 100) / 100;
  const percent = withoutPlan ? Math.round((savedEuro / withoutPlan) * 100) : 0;
  return { withoutPlan, withPlan: total, savedEuro, percent, savedMinutes: extraTrips * MINUTES_PER_TRIP, overbuyPercent, extraTrips };
}
