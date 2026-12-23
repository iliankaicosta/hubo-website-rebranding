// The saved klusplan (US-03.5), kept per demo profile; visitors without a profile share the guest slot.
import { getStoredProfileId } from './profile.js';
import { isPaintColor } from './paint-colors.js';
import { readRoom } from './room-shape.js';
import { MIN_CM, MAX_CM, getStepQuestions } from './planner-logic.js';

const owner = (storage) => getStoredProfileId(storage) ?? 'gast';
const keyFor = (storage) => `hubo-plan:${owner(storage)}`;
const draftKeyFor = (storage) => `hubo-draft:${owner(storage)}`;
const isSize = (value) => typeof value === 'number' && value >= MIN_CM && value <= MAX_CM;
const LEVELS = ['Beginner', 'Gemiddeld', 'Gevorderd'];
const text = (value) => (typeof value === 'string' ? value : '');

function save(key, storage, value) {
  try {
    storage.setItem(key(storage), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function parse({ project, width, height, answer3, answer4, level, color, room }) {
  getStepQuestions(project); // throws for an unknown project
  if (!isSize(width) || !isSize(height)) return null;
  const scanned = readRoom(room);
  return { project, width, height, answer3: text(answer3), answer4: text(answer4), level: LEVELS.includes(level) ? level : '', ...(isPaintColor(color) && { color }), ...(scanned && { room: scanned }) };
}

export const savePlan = (storage, plan) => save(keyFor, storage, plan);

export function loadPlan(storage) {
  try {
    return parse(JSON.parse(storage.getItem(keyFor(storage))));
  } catch {
    return null;
  }
}

// The unfinished planner (US-03.8): the same answers plus the step the visitor reached.
export const saveDraft = (storage, draft) => save(draftKeyFor, storage, draft);

export function loadDraft(storage) {
  try {
    const stored = JSON.parse(storage.getItem(draftKeyFor(storage)));
    const answers = parse(stored);
    const { step } = stored;
    return answers && Number.isInteger(step) && step >= 1 && step <= 4 ? { ...answers, step } : null;
  } catch {
    return null;
  }
}

export function clearDraft(storage) {
  try {
    storage.removeItem(draftKeyFor(storage));
  } catch {
    /* storage blocked: there is no draft to clear */
  }
}
