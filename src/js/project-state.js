// Shared state of a job (US-03.8, US-03.24): "Mijn projecten" and "Mijn klusplan" read and change the same data.
import { findProfile, getStoredProfileId } from './profile.js';
import { loadPlan, loadWorks, removeWork, saveDraft, savePlan, workId } from './plan-store.js';
import { buildMaterials } from './planner-logic.js';
import { cartContents, jobTools, planMaterials } from './cart-contents.js';

export const STATUS = { lopend: ['bezig', 'Bezig'], vastgelopen: ['vastgelopen', 'Vastgelopen'], afgerond: ['afgerond', 'Afgerond'] };
export const euro = (n) => `€ ${n.toFixed(2).replace('.', ',')}`;

// Changes the visitor made (finished, stuck), kept per profile on top of the example data.
const changesKey = (storage) => `hubo-projecten:${getStoredProfileId(storage) ?? 'gast'}`;

function loadChanges(storage) {
  try {
    return JSON.parse(storage.getItem(changesKey(storage))) ?? {};
  } catch {
    return {};
  }
}

export function saveChange(storage, id, values) {
  const changes = loadChanges(storage);
  changes[id] = { ...changes[id], ...values };
  try { storage.setItem(changesKey(storage), JSON.stringify(changes)); } catch { /* storage blocked: the change lasts until the page reloads */ }
}

// Other answers make a new job: it does not take over "finished" or the cost of the one before.
// `before` holds the answers the planner had for this job (own work or the example); only looking changes nothing.
const ANSWERS = ['project', 'width', 'height', 'answer3', 'answer4', 'level', 'color'];
const sameAnswers = (a, b) => ANSWERS.every((key) => (a?.[key] || '') === (b?.[key] || '')) && a?.room?.id === b?.room?.id;

function startAgain(storage, before, now) {
  const { [workId(now)]: change, ...others } = loadChanges(storage);
  if (change?.status !== 'afgerond' || sameAnswers(before, now)) return;
  try { storage.setItem(changesKey(storage), JSON.stringify(others)); } catch { /* storage blocked: the new work is not kept either */ }
}

export function saveNewPlan(storage, plan, before) {
  const own = loadPlan(storage);
  startAgain(storage, own && workId(own) === workId(plan) ? own : before, plan);
  return savePlan(storage, plan);
}

export function saveNewDraft(storage, draft, before) {
  startAgain(storage, before, draft);
  return saveDraft(storage, draft);
}

// Removes your own project with everything you changed about it. An example of the same job comes back.
export function removeProject(storage, id) {
  removeWork(storage, id);
  const { [id]: _, ...others } = loadChanges(storage);
  try { storage.setItem(changesKey(storage), JSON.stringify(others)); } catch { /* storage blocked: nothing was kept */ }
}

// Scanned projects come first. Other own work replaces the example of the same job.
export function loadProjects(data, storage) {
  const now = loadPlan(storage);
  const own = loadWorks(storage).map(({ step, ...answers }) => ({
    id: workId(answers), projectId: answers.project, status: 'lopend', own: true,
    ...(answers.title && { title: answers.title }),
    ...(step === undefined ? { plan: answers, current: Boolean(now) && workId(now) === workId(answers) } : { draft: { ...answers, step } }),
  }));
  const examples = (findProfile(data, getStoredProfileId(storage))?.projects ?? []).map((p) => ({ id: p.projectId, ...p }));
  const byId = new Map([...own.filter(({ id, projectId }) => id !== projectId), ...examples, ...own].map((p) => [p.id, p]));
  const changes = loadChanges(storage);
  return [...byId.values()].map((p) => ({ ...p, ...changes[p.id] }));
}

// The cost as a number, or null when it is not known yet. A finished job keeps the cost it had (`finalCost`).
// Your own plan costs what is in the cart: the amounts you chose and the tools count too.
export function costOf(item, data, storage) {
  if (typeof item.finalCost === 'number') return item.finalCost;
  if (typeof item.cost === 'number') return item.cost;
  const answers = item.draft ?? item.plan;
  if (!item.plan || !answers.level) return null;
  if (item.own && !item.draft && !item.current) {
    // Another project than the one in the cart: its own materials and the tools it needs.
    const lines = [...planMaterials(storage, data, item.plan), ...jobTools(storage, item.plan)];
    return Math.round(lines.reduce((sum, { lineTotal }) => sum + lineTotal, 0) * 100) / 100;
  }
  if (item.own && !item.draft) {
    // Loose products are in the cart too, but they are not part of this job.
    const { total, totals } = cartContents(storage, data, item.plan);
    return Math.round((total - totals.loose) * 100) / 100;
  }
  const materials = buildMaterials(item.projectId, answers.width, answers.height, data, answers.level, answers.room, answers).total;
  // An example job counts the tools you chose for it, the same as on its plan page. A draft has no tools yet,
  // and a finished example no longer changes with what you pick now.
  const tools = item.draft || item.status === 'afgerond' ? [] : jobTools(storage, { project: item.projectId, level: answers.level });
  return tools.reduce((sum, { lineTotal }) => sum + lineTotal, materials);
}

export function totalCost(item, data, storage) {
  const cost = costOf(item, data, storage);
  return cost === null ? 'Nog niet berekend' : euro(cost);
}

export function leftoverText(item) {
  if (item.leftover?.length) return item.leftover.join(', ');
  return item.status === 'afgerond' ? 'Niets over' : 'Nog niet bekend';
}

export const progressOf = (item) => (item.status === 'afgerond' ? 100 : Math.min(100, Math.max(0, Number(item.progress) || 0)));

// One progress bar, the same markup on both pages.
export function progressBar(document, className, label, progress) {
  const bar = document.createElement('div');
  bar.className = className;
  const fill = document.createElement('span');
  fill.style.width = `${progress}%`;
  bar.append(fill);
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-label', label);
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', '100');
  bar.setAttribute('aria-valuenow', String(progress));
  return bar;
}
