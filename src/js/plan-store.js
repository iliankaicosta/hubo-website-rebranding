// The saved klusplan (US-03.5), kept per demo profile; visitors without a profile share the guest slot.
import { getStoredProfileId } from './profile.js';
import { MIN_CM, MAX_CM, getStepQuestions } from './planner-logic.js';

const keyFor = (storage) => `hubo-plan:${getStoredProfileId(storage) ?? 'gast'}`;
const isSize = (value) => typeof value === 'number' && value >= MIN_CM && value <= MAX_CM;
const text = (value) => (typeof value === 'string' ? value : '');

export function savePlan(storage, plan) {
  try {
    storage.setItem(keyFor(storage), JSON.stringify(plan));
    return true;
  } catch {
    return false;
  }
}

export function loadPlan(storage) {
  try {
    const { project, width, height, answer3, answer4, level } = JSON.parse(storage.getItem(keyFor(storage)));
    getStepQuestions(project); // throws for an unknown project
    if (!isSize(width) || !isSize(height)) return null;
    return { project, width, height, answer3: text(answer3), answer4: text(answer4), level: text(level) };
  } catch {
    return null;
  }
}
