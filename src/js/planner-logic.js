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
