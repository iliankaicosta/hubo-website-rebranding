// The saved klusplan (US-03.5), kept per demo profile; visitors without a profile share the guest slot.
// The plan and the draft are what you work on now. Every work is kept in a list too (feedback Ilian, 25 Dec), so a new
// scan or job never replaces another: a scanned project has an id and a title, any other work goes by its job.
import { getStoredProfileId } from './profile.js';
import { isPaintColor } from './paint-colors.js';
import { readRoom } from './room-shape.js';
import { MIN_CM, MAX_CM, getStepQuestions } from './planner-logic.js';

const owner = (storage) => getStoredProfileId(storage) ?? 'gast';
const keyFor = (storage) => `hubo-plan:${owner(storage)}`;
const draftKeyFor = (storage) => `hubo-draft:${owner(storage)}`;
const listKeyFor = (storage) => `hubo-werk:${owner(storage)}`;
const isId = (value) => typeof value === 'string' && /^k[a-z0-9]{1,40}$/.test(value);
const MAX_TITLE = 60;
export const titleOf = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE) : '');
// What a work is called in the list and in every link to it.
export const workId = (work) => work.id ?? work.project;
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

function parse({ id, title, project, width, height, answer3, answer4, level, color, room }) {
  getStepQuestions(project); // throws for an unknown project
  if (!isSize(width) || !isSize(height)) return null;
  const scanned = readRoom(room);
  const name = titleOf(title);
  // A scan from before projects had an id gets one from its room, so another job of the same kind never replaces it.
  const own = isId(id) ? id : scanned && `k${scanned.id.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40)}`;
  return { ...(own && { id: own }), ...(name && { title: name }), project, width, height, answer3: text(answer3), answer4: text(answer4), level: LEVELS.includes(level) ? level : '', ...(isPaintColor(color) && { color }), ...(scanned && { room: scanned }) };
}

// A work with the step the visitor reached is still a draft; without a step it is a finished plan.
const withStep = (stored) => {
  const answers = parse(stored);
  const { step } = stored;
  return answers && Number.isInteger(step) && step >= 1 && step <= 4 ? { ...answers, step } : null;
};
function parseWork(stored) {
  try {
    if (stored.id !== undefined && !isId(stored.id)) return null;
    return stored.step === undefined ? parse(stored) : withStep(stored);
  } catch {
    return null;
  }
}

// Every work of this profile, the newest first. A plan or draft from before the list counts too.
export function loadWorks(storage) {
  let list = [];
  try {
    const stored = JSON.parse(storage.getItem(listKeyFor(storage)));
    if (Array.isArray(stored)) list = stored.map(parseWork);
  } catch { /* nothing kept yet, or storage blocked */ }
  const works = new Map();
  for (const work of list) if (work && !works.has(workId(work))) works.set(workId(work), work);
  // What you work on now goes before the list: that one stays behind when the storage is full. A draft is newer than a plan.
  const [draft, plan] = [loadDraft(storage), loadPlan(storage)];
  if (plan && works.get(workId(plan))?.step === undefined) works.set(workId(plan), plan);
  if (draft) works.set(workId(draft), draft);
  return [...works.values()];
}
export const findWork = (storage, id) => loadWorks(storage).find((work) => workId(work) === id) ?? null;

// The list is read before the plan or draft changes: what stood there stays in the list.
function keep(key, storage, work) {
  const others = loadWorks(storage).filter((other) => workId(other) !== workId(work));
  const saved = save(key, storage, work);
  return save(listKeyFor, storage, [work, ...others]) && saved;
}

export const savePlan = (storage, plan) => {
  const { step: _, ...finished } = plan;
  const saved = keep(keyFor, storage, finished);
  const draft = loadDraft(storage);
  if (saved && draft && workId(draft) === workId(finished)) clearDraft(storage);
  return saved;
};

// Makes the finished plan of this project the one you work on.
export function openPlan(storage, id) {
  const works = loadWorks(storage);
  const work = works.find((other) => workId(other) === id);
  if (!work || work.step !== undefined) return;
  if (save(listKeyFor, storage, works)) save(keyFor, storage, work);
}

const slots = [[keyFor, loadPlan], [draftKeyFor, loadDraft]];
export function renameWork(storage, id, title) {
  const name = titleOf(title);
  if (!name) return;
  save(listKeyFor, storage, loadWorks(storage).map((work) => (workId(work) === id ? { ...work, title: name } : work)));
  for (const [key, load] of slots) {
    const work = load(storage);
    if (work && workId(work) === id) save(key, storage, { ...work, title: name });
  }
}
export function removeWork(storage, id) {
  const others = loadWorks(storage).filter((work) => workId(work) !== id);
  for (const [key, load] of slots) {
    const work = load(storage);
    if (work && workId(work) === id) remove(key, storage);
  }
  save(listKeyFor, storage, others);
}
// An unfinished job that goes on as a scanned project: only the draft goes, a finished plan of that job stays.
export function dropDraft(storage, id) {
  const others = loadWorks(storage).filter((work) => workId(work) !== id || work.step === undefined);
  const draft = loadDraft(storage);
  if (draft && workId(draft) === id) clearDraft(storage);
  save(listKeyFor, storage, others);
}

// A scan from before projects had an id gets its id for good, and takes along what was kept under the name of its job:
// its status and cost, and the amounts you changed.
function readSlot(key, storage) {
  const stored = JSON.parse(storage.getItem(key(storage)));
  const id = stored && stored.id === undefined ? parse(stored)?.id : null;
  if (!id) return stored;
  const move = (name, part) => {
    const kept = JSON.parse(storage.getItem(`${name}:${owner(storage)}`));
    const values = part(kept);
    if (!values?.[stored.project]) return;
    values[id] ??= values[stored.project];
    delete values[stored.project];
    storage.setItem(`${name}:${owner(storage)}`, JSON.stringify(kept));
  };
  try {
    storage.setItem(key(storage), JSON.stringify({ ...stored, id }));
    move('hubo-projecten', (kept) => kept);
    move('hubo-aantallen', (kept) => kept?.materials);
  } catch { /* storage full or blocked: the scan itself is still read */ }
  return { ...stored, id };
}

export function loadPlan(storage) {
  try {
    return parse(readSlot(keyFor, storage));
  } catch {
    return null;
  }
}

// The unfinished planner (US-03.8): the same answers plus the step the visitor reached.
export const saveDraft = (storage, draft) => keep(draftKeyFor, storage, draft);

export function loadDraft(storage) {
  try {
    return withStep(readSlot(draftKeyFor, storage));
  } catch {
    return null;
  }
}

function remove(key, storage) {
  try {
    storage.removeItem(key(storage));
  } catch {
    /* storage blocked: there is nothing to clear */
  }
}
export const clearDraft = (storage) => remove(draftKeyFor, storage);
