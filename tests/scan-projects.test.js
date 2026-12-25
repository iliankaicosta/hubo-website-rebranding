// Feedback Ilian, 25 Dec: every profile remembers its scans. A scan is a project of its own, with a name.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { initPlanner } from '../src/js/planner.js';
import { initProjectsPage } from '../src/js/projects-page.js';
import { initKlusplan } from '../src/js/klusplan.js';
import { findWork, loadDraft, loadPlan, loadWorks, removeWork, renameWork, saveDraft, savePlan } from '../src/js/plan-store.js';
import { loadProjects } from '../src/js/project-state.js';
import { suggestName } from '../src/js/room-name.js';
import { loadFurniture, saveFurniture } from '../src/js/furniture-store.js';
import { fitLayout, belongsIn } from '../src/js/room-furniture.js';
import { finishRoom } from '../src/js/room-edit.js';
import { roomFromScan } from '../src/js/room-scanned.js';
import { L_SCAN } from './l-scan.js';

const read = (file) => readFileSync(resolve(process.cwd(), 'src', file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const windowOf = (file, suffix = '') => new JSDOM(read(file), { url: `http://localhost/${file}${suffix}` }).window;
const thing = (kind, more = {}) => ({ kind, form: '', x: 1.5, y: 2, turn: 0, width: 1.9, depth: 0.9, height: 0.8, bottom: 0, ...more });
const BEDROOM = { ...L_SCAN, objects: [thing('bed')] };
const LIVING = { ...L_SCAN, objects: [thing('sofa')] };
const room = (id) => roomFromScan(L_SCAN, id).room;
const work = (id, title, more = {}) => ({ id, title, project: 'laminaat-leggen', width: 500, height: 400, answer3: '', answer4: '', level: '', room: room(`s-${id}`), ...more });

describe('works of a profile', () => {
  it('keeps every work, and the newest version of each', () => {
    const { localStorage: storage } = windowOf('klusplanner.html');
    saveDraft(storage, { ...work('k1', 'Slaapkamer'), step: 2 });
    saveDraft(storage, { ...work('k2', 'Keuken'), step: 2 });
    savePlan(storage, work('k1', 'Slaapkamer', { width: 600 }));
    expect(loadWorks(storage).map(({ id, title, width, step }) => [id, title, width, step])).toEqual([['k1', 'Slaapkamer', 600, undefined], ['k2', 'Keuken', 500, 2]]);
    expect(findWork(storage, 'k2').room.corners).toHaveLength(6);
  });
  it('is kept per profile', () => {
    const { localStorage: storage } = windowOf('klusplanner.html');
    savePlan(storage, work('k1', 'Slaapkamer'));
    storage.setItem('hubo-profile', 'jeroen');
    expect(loadWorks(storage)).toEqual([]);
    savePlan(storage, work('k2', 'Keuken'));
    storage.setItem('hubo-profile', 'emma');
    expect(loadWorks(storage)).toEqual([]);
    storage.setItem('hubo-profile', 'jeroen');
    expect(loadWorks(storage).map(({ id }) => id)).toEqual(['k2']);
  });
  it('a job without a scan has the job as its name, and work saved before this version counts too', () => {
    const { localStorage: storage } = windowOf('klusplanner.html');
    const { id, title, room: _, ...plain } = work('k1', 'x');
    storage.setItem('hubo-plan:gast', JSON.stringify(plain));
    expect(findWork(storage, 'laminaat-leggen').width).toBe(500);
    savePlan(storage, { ...plain, project: 'muur-schilderen' });
    savePlan(storage, work('k1', 'Slaapkamer'));
    expect(loadProjects({ profiles: [] }, storage).map((p) => p.id).sort()).toEqual(['k1', 'laminaat-leggen', 'muur-schilderen']);
  });
  it('can be renamed and removed everywhere', () => {
    const { localStorage: storage } = windowOf('klusplanner.html');
    savePlan(storage, work('k1', 'Slaapkamer'));
    saveDraft(storage, { ...work('k1', 'Slaapkamer'), step: 3 });
    renameWork(storage, 'k1', '  Kamer van Ilian ');
    expect([loadPlan(storage).title, loadDraft(storage).title, findWork(storage, 'k1').title]).toEqual(Array(3).fill('Kamer van Ilian'));
    renameWork(storage, 'k1', '   ');
    expect(findWork(storage, 'k1').title).toBe('Kamer van Ilian');
    removeWork(storage, 'k1');
    expect([loadPlan(storage), loadDraft(storage), findWork(storage, 'k1')]).toEqual([null, null, null]);
  });
  it('broken data in the list is left out', () => {
    const { localStorage: storage } = windowOf('klusplanner.html');
    storage.setItem('hubo-werk:gast', JSON.stringify([null, 5, { project: 'x' }, work('k1', 'Goed'), work('<b>', 'Fout')]));
    expect(loadWorks(storage).map(({ title }) => title)).toContain('Goed');
    expect(loadWorks(storage).some(({ id }) => id === '<b>')).toBe(false);
  });
});

describe('a name from what the scan saw', () => {
  const name = (kinds, more = {}, taken = []) => {
    const { room: shape, pieces } = roomFromScan({ ...L_SCAN, objects: kinds.map((kind) => thing(kind)) }, 's1');
    return suggestName(pieces, { ...shape, ...more }, taken);
  };
  it.each([
    [['bed', 'television'], 'Slaapkamer'], [['mattress'], 'Slaapkamer'], [['sofa', 'television'], 'Woonkamer'], [['stove', 'table'], 'Keuken'],
    [['stove', 'sofa'], 'Leefkeuken'], [['bathtub', 'toilet'], 'Badkamer'], [['toilet'], 'Toilet'], [['washerDryer'], 'Wasplaats'], [['table'], 'Eetkamer'], [[], 'Kamer'],
  ])('%j is %s', (kinds, expected) => expect(name(kinds)).toBe(expected));
  it('knows an attic', () => {
    expect(name(['bed'], { roof: [[1, 0, 2]] })).toBe('Slaapkamer op zolder');
    expect(name([], { roof: [[1, 0, 2]] })).toBe('Zolderkamer');
  });
  it('does not give a name twice', () => expect(name(['bed'], {}, ['slaapkamer', 'Slaapkamer 2'])).toBe('Slaapkamer 3'));
});

const tick = () => new Promise((r) => setTimeout(r, 2));
async function planner(answers, { profile, search = '?project=laminaat-leggen' } = {}) {
  const w = windowOf('klusplanner.html', search);
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  const queue = [...answers];
  w.webkit = { messageHandlers: { huboScan: { postMessage: vi.fn(async () => queue.shift()) } } };
  initPlanner({ document: w.document, data, search });
  const button = (name) => [...w.document.querySelectorAll('button')].find((b) => flat(b.textContent) === name && !b.closest('[hidden]'));
  const naming = () => w.document.querySelector('.name-project');
  return {
    w, button, naming, input: () => naming().querySelector('input'),
    click: (name) => button(name).click(),
    async scan() { w.document.querySelector('.room-scan').click(); await tick(); },
    works: () => loadWorks(w.localStorage),
  };
}

describe('a scan becomes a project', () => {
  it('is kept at once, before you go on, and asks for a name after the check of the room', async () => {
    const p = await planner([BEDROOM], { profile: 'jeroen' });
    if (p.button('Volgende')) p.click('Volgende');
    await p.scan();
    expect(p.works()).toMatchObject([{ title: 'Slaapkamer', step: 2 }]);
    expect(p.naming()).toBeNull();
    p.click('Klaar');
    expect(p.input().value).toBe('Slaapkamer');
    p.input().value = 'Kamer van Ilian';
    p.click('Bewaar project');
    expect(p.naming()).toBeNull();
    expect(p.works()).toMatchObject([{ title: 'Kamer van Ilian', project: 'laminaat-leggen' }]);
    p.click('Volgende');
    expect(p.works()).toMatchObject([{ title: 'Kamer van Ilian', step: 3 }]);
  });
  it('without a new name it keeps the suggestion', async () => {
    const p = await planner([BEDROOM]);
    p.click('Volgende');
    await p.scan();
    p.click('Klaar');
    p.input().value = ' ';
    p.click('Bewaar project');
    expect(p.works()[0].title).toBe('Slaapkamer');
  });
  it('closing the check asks for the name too', async () => {
    const p = await planner([BEDROOM]);
    p.click('Volgende');
    await p.scan();
    p.w.document.querySelector('.editor-close').click();
    expect(p.input().value).toBe('Slaapkamer');
  });
  it('correcting the room later does not ask again', async () => {
    const p = await planner([BEDROOM]);
    p.click('Volgende');
    await p.scan();
    p.click('Klaar');
    p.click('Bewaar project');
    p.click('Pas je kamer aan');
    p.click('Klaar');
    expect(p.naming()).toBeNull();
    expect(p.works()).toHaveLength(1);
  });
  it('a second scan is another project: the first keeps its room and its furniture', async () => {
    const p = await planner([BEDROOM, LIVING]);
    p.click('Volgende');
    await p.scan();
    p.click('Klaar');
    p.click('Bewaar project');
    await p.scan();
    p.click('Klaar');
    expect(p.input().value).toBe('Woonkamer');
    p.click('Bewaar als nieuw project');
    expect(p.works().map(({ title }) => title).sort()).toEqual(['Slaapkamer', 'Woonkamer']);
    const scans = loadFurniture(p.w.localStorage).map(({ id, scan }) => [id, scan]);
    for (const { title, room: own } of p.works()) expect(scans).toContainEqual([title === 'Slaapkamer' ? 'bed' : 'zetel', own.id]);
  });
  it('a second scan can also replace the room of the project', async () => {
    const p = await planner([BEDROOM, LIVING]);
    p.click('Volgende');
    await p.scan();
    p.click('Klaar');
    p.click('Bewaar project');
    const [first] = p.works();
    saveFurniture(p.w.localStorage, [...loadFurniture(p.w.localStorage), { uid: 'own', id: 'onderkast', wall: 'w0', along: 0, x: 0, z: 0, room: first.room.id }]);
    await p.scan();
    p.click('Klaar');
    p.click('Vervang ‘Slaapkamer’');
    expect(p.works()).toMatchObject([{ id: first.id, title: 'Slaapkamer' }]);
    const [{ room: now }] = p.works();
    expect(now.id).not.toBe(first.room.id);
    expect(loadFurniture(p.w.localStorage).filter((piece) => belongsIn(piece, now.id)).map(({ id }) => id).sort()).toEqual(['onderkast', 'zetel']);
  });
  it('a project opens again with its own room', async () => {
    const p = await planner([BEDROOM, LIVING]);
    p.click('Volgende');
    await p.scan(); p.click('Klaar'); p.click('Bewaar project');
    await p.scan(); p.click('Klaar'); p.click('Bewaar als nieuw project');
    const bedroom = p.works().find(({ title }) => title === 'Slaapkamer');
    const search = `?hervat=${bedroom.id}`;
    const w = windowOf('klusplanner.html', `${search}#stap-2`);
    for (const key of Object.keys(p.w.localStorage)) w.localStorage.setItem(key, p.w.localStorage.getItem(key));
    initPlanner({ document: w.document, data, search });
    [...w.document.querySelectorAll('button')].find((b) => flat(b.textContent) === 'Volgende').click();
    expect(loadDraft(w.localStorage)).toMatchObject({ id: bedroom.id, title: 'Slaapkamer', step: 3, room: { id: bedroom.room.id } });
    expect(loadWorks(w.localStorage)).toHaveLength(2);
  });
});

describe('your own furniture belongs to one room', () => {
  const chair = { uid: 'own', id: 'eettafel', x: 0, z: 0, rot: 0, room: 's1' };
  const dims = { width: 5, depth: 4, height: 2.5 };
  it('is only shown there; pieces from before this version show everywhere', () => {
    expect(fitLayout([chair], { ...dims, scan: 's1' })).toHaveLength(1);
    expect(fitLayout([chair], { ...dims, scan: 's2' })).toHaveLength(0);
    expect(fitLayout([chair], dims)).toHaveLength(0);
    const { room: _, ...old } = chair;
    expect(fitLayout([old], { ...dims, scan: 's2' })).toHaveLength(1);
    expect(fitLayout([{ ...chair, room: '' }], dims)).toHaveLength(1);
  });
  it('goes along when the room is corrected', () => {
    const { pieces } = finishRoom(room('s1'), [chair], 's9');
    expect(pieces[0]).toMatchObject({ id: 'eettafel', room: 's9' });
    expect(pieces[0].uid).not.toBe('own');
  });
});

describe('"Mijn projecten" with scans', () => {
  async function page(profile = 'jeroen') {
    const w = windowOf('mijn-projecten.html');
    w.localStorage.setItem('hubo-profile', profile);
    savePlan(w.localStorage, work('k1', 'Slaapkamer'));
    savePlan(w.localStorage, work('k2', 'Keuken'));
    saveDraft(w.localStorage, { ...work('k3', 'Zolder'), step: 3 });
    await initProjectsPage({ document: w.document, data, storage: w.localStorage });
    const card = (id) => w.document.querySelector(`.project-card[data-project="${id}"]`);
    const inCard = (id, name) => [...card(id).querySelectorAll('button')].find((b) => flat(b.textContent) === name);
    return { w, card, inCard };
  }
  it('every scan has a card with its name, a drawing of its room and its own link', async () => {
    const { card } = await page();
    expect(['k1', 'k2', 'k3'].map((id) => flat(card(id).querySelector('h3').textContent))).toEqual(['Slaapkamer', 'Keuken', 'Zolder']);
    expect(card('k1').querySelector('svg.project-room polygon')).toBeTruthy();
    expect(card('k1').querySelector('.project-actions a').getAttribute('href')).toBe('klusplan.html?project=k1');
    expect(card('k3').querySelector('.project-actions a').getAttribute('href')).toBe('klusplanner.html?hervat=k3#stap-3');
  });
  it('the examples of the profile stay', async () => {
    const { w } = await page();
    const examples = data.profiles.find(({ id }) => id === 'jeroen').projects;
    expect(w.document.querySelectorAll('.project-card')).toHaveLength(examples.length + 3);
  });
  it('finishing one leaves the others running', async () => {
    const { card, inCard } = await page();
    inCard('k1', 'Markeer als afgerond').click();
    expect(['k1', 'k2', 'k3'].map((id) => card(id).dataset.status)).toEqual(['afgerond', 'bezig', 'bezig']);
  });
  it('can be renamed', async () => {
    const { w, card, inCard } = await page();
    inCard('k1', 'Wijzig de naam').click();
    const input = card('k1').querySelector('input');
    expect(input.value).toBe('Slaapkamer');
    input.value = 'Logeerkamer';
    inCard('k1', 'Bewaar').click();
    expect(flat(card('k1').querySelector('h3').textContent)).toBe('Logeerkamer');
    expect(findWork(w.localStorage, 'k1').title).toBe('Logeerkamer');
  });
  it('can be removed, after a question', async () => {
    const { w, card, inCard } = await page();
    inCard('k2', 'Verwijder project').click();
    expect(findWork(w.localStorage, 'k2')).toBeTruthy();
    inCard('k2', 'Behouden').click();
    inCard('k2', 'Verwijder project').click();
    inCard('k2', 'Ja, verwijder').click();
    expect(card('k2')).toBeNull();
    expect(findWork(w.localStorage, 'k2')).toBeNull();
    expect(card('k1')).toBeTruthy();
  });
  it('the plan page opens the plan of the project you chose', async () => {
    const { w } = await page();
    const plan = windowOf('klusplan.html', '?project=k1');
    for (const key of Object.keys(w.localStorage)) plan.localStorage.setItem(key, w.localStorage.getItem(key));
    await initKlusplan({ document: plan.document, data, storage: plan.localStorage, search: '?project=k1' });
    expect(loadPlan(plan.localStorage).id).toBe('k1');
    expect(flat(plan.document.querySelector('.plan-chips').textContent)).toContain('Slaapkamer');
    expect(loadWorks(plan.localStorage)).toHaveLength(3);
  });
});

// Found by the review of 25 Dec: nothing may get lost without a question.
describe('nothing gets lost', () => {
  const shapeless = { ...L_SCAN, corners: [] };
  const openWith = (fill, search) => {
    const w = windowOf('klusplanner.html', search);
    fill(w.localStorage);
    const queue = [];
    w.webkit = { messageHandlers: { huboScan: { postMessage: vi.fn(async () => queue.shift()) } } };
    initPlanner({ document: w.document, data, search: search.split('#')[0] });
    const click = (name) => [...w.document.querySelectorAll('button')].find((b) => flat(b.textContent) === name && !b.closest('[hidden]')).click();
    return { w, storage: w.localStorage, click, async scan(answer) { queue.push(answer); w.document.querySelector('.room-scan').click(); await tick(); } };
  };
  const bedIn = (id) => ({ uid: `bed-${id}`, id: 'bed', scan: id, x: 0, z: 0, rot: 0, w: 1.6, d: 2, h: 0.5, lift: 0 });

  it('a finished plan keeps its furniture while you correct its room', () => {
    const p = openWith((storage) => {
      savePlan(storage, work('k1', 'Slaapkamer'));
      saveFurniture(storage, [bedIn('s-k1')]);
    }, '?wijzig=1#stap-2');
    p.click('Pas je kamer aan');
    const input = p.w.document.querySelector('.room-editor .editor-row input');
    input.value = '2,60';
    input.dispatchEvent(new p.w.Event('change', { bubbles: true }));
    p.click('Klaar');
    expect(loadDraft(p.storage).room.id).not.toBe('s-k1');
    expect(loadPlan(p.storage).room.id).toBe('s-k1');
    expect(loadFurniture(p.storage).map(({ scan }) => scan).sort()).toEqual(['s-k1', loadDraft(p.storage).room.id].sort());
  });
  it('a scan without a shape leaves the project alone, and so does the scan after it', async () => {
    const p = openWith((storage) => {
      saveDraft(storage, { ...work('k1', 'Slaapkamer'), step: 2 });
      saveFurniture(storage, [bedIn('s-k1')]);
    }, '?hervat=k1#stap-2');
    await p.scan(shapeless);
    p.click('Volgende');
    expect(findWork(p.storage, 'k1')).toMatchObject({ title: 'Slaapkamer', room: { id: 's-k1' } });
    p.click('Terug');
    await p.scan(LIVING);
    p.click('Klaar');
    p.click('Bewaar project');
    expect(loadWorks(p.storage).map(({ title }) => title).sort()).toEqual(['Slaapkamer', 'Woonkamer']);
    expect(loadFurniture(p.storage).some(({ scan }) => scan === 's-k1')).toBe(true);
  });
  it('a scan from before projects had a name stays when you start the same job again', async () => {
    const { id: _, title: __, ...old } = work('k1', 'x');
    const p = openWith((storage) => {
      storage.setItem('hubo-draft:gast', JSON.stringify({ ...old, step: 4 }));
      saveFurniture(storage, [bedIn('s-k1')]);
    }, '?project=laminaat-leggen');
    p.click('Volgende');
    await p.scan(LIVING);
    p.click('Klaar');
    expect(loadWorks(p.storage).map((w) => w.room?.id)).toContain('s-k1');
    expect(loadFurniture(p.storage).some(({ scan }) => scan === 's-k1')).toBe(true);
  });
  it('the scans of a guest go along to the first profile', async () => {
    const p = openWith(() => {}, '?project=laminaat-leggen');
    p.click('Volgende');
    await p.scan(BEDROOM);
    p.click('Klaar');
    p.click('Bewaar project');
    saveFurniture(p.storage, [...loadFurniture(p.storage)]);
    p.storage.setItem('hubo-meubels:emma', JSON.stringify([bedIn('s-emma')]));
    const { initProfileMenu } = await import('../src/js/profile-menu.js');
    initProfileMenu(p.w.document, p.storage, data);
    p.w.document.querySelector('header button[data-profile="emma"]').click();
    expect(p.storage.getItem('hubo-profile')).toBe('emma');
    const [mine] = loadWorks(p.storage);
    expect(mine.title).toBe('Slaapkamer');
    expect(loadFurniture(p.storage).map(({ scan }) => scan).sort()).toEqual([mine.room.id, 's-emma'].sort());
  });
  it('a full storage does not bring back older answers', () => {
    const { localStorage: storage } = windowOf('klusplanner.html');
    saveDraft(storage, { ...work('k1', 'Slaapkamer'), step: 2 });
    storage.setItem('hubo-draft:gast', JSON.stringify({ ...work('k1', 'Slaapkamer', { width: 777 }), step: 3 }));
    expect(findWork(storage, 'k1')).toMatchObject({ width: 777, step: 3 });
  });
  it('a finished scan from before projects had an id stays finished, with its cost and its amounts', () => {
    const { localStorage: storage } = windowOf('mijn-projecten.html');
    storage.setItem('hubo-profile', 'jeroen');
    const { id: _, title: __, ...old } = work('k1', 'x');
    storage.setItem('hubo-plan:jeroen', JSON.stringify(old));
    storage.setItem('hubo-projecten:jeroen', JSON.stringify({ 'laminaat-leggen': { status: 'afgerond', finalCost: 999 } }));
    storage.setItem('hubo-aantallen:jeroen', JSON.stringify({ materials: { 'laminaat-leggen': { p1: { n: 3, need: 2 } } }, tools: { t: 2 } }));
    const projects = loadProjects(data, storage);
    expect(projects.find(({ id }) => id === 'ksk1')).toMatchObject({ status: 'afgerond', finalCost: 999 });
    expect(projects.find(({ id }) => id === 'laminaat-leggen')?.finalCost).toBeUndefined();
    expect(JSON.parse(storage.getItem('hubo-aantallen:jeroen'))).toEqual({ materials: { ksk1: { p1: { n: 3, need: 2 } } }, tools: { t: 2 } });
  });
});
