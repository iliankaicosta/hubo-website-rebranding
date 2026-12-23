// Decision Ilian, 23 Dec: every expert we recommend knows the trade of the job and is available in the chosen store.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { initWinkelPage } from '../src/js/winkel-page.js';
import { initProjectsPage } from '../src/js/projects-page.js';
import { savePlan, saveDraft, loadDraft, loadPlan } from '../src/js/plan-store.js';
import { saveChange, saveNewDraft, loadProjects } from '../src/js/project-state.js';
import { setMyStore } from '../src/js/my-store.js';

const read = (file) => readFileSync(resolve(process.cwd(), 'src', file), 'utf8');
const json = (file) => JSON.parse(read(`data/${file}.json`));
const [data, stores, partners, specialists] = ['mockdata', 'stores', 'partners', 'specialists'].map(json);
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const answers = { width: 400, height: 260, answer3: '', answer4: '', level: 'Beginner' };
const advisorOf = (id) => data.advisors.find((a) => a.id === data.projects.find((p) => p.id === id).advisorId);

async function open({ profile, store, plan, draft, finished = [], search = '' } = {}) {
  const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  if (store) setMyStore(w.localStorage, store);
  if (plan) savePlan(w.localStorage, { ...answers, project: plan });
  if (draft) saveDraft(w.localStorage, { ...answers, project: draft, step: 2 });
  for (const id of finished) saveChange(w.localStorage, id, { status: 'afgerond' });
  await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, partners, specialists, search });
  return w;
}
const recommended = (w) => [...w.document.querySelectorAll('.advisor-card.is-recommended h3')].map((h) => flat(h.textContent));
const trades = (w) => [...w.document.querySelectorAll('.trade-list > li')].map((li) => flat(li.querySelector('h4').textContent));

describe('the expert of a job', () => {
  it.each(data.projects.map((p) => [p.id, p]))('%s: knows the trade of the job', (_id, project) => {
    expect(project.trade).toBeTruthy();
    expect(advisorOf(project.id).trades).toContain(project.trade);
  });
  it('the home page gives every expert the role from the data', () => {
    for (const { role, image } of data.advisors) {
      expect(read('index.html')).toContain(`<span>${role}</span>`);
      expect(read('index.html')).toContain(`alt="${image.alt}"`);
    }
  });
});

describe('"Aanbevolen voor jouw klus"', () => {
  it.each(data.projects.map((p) => [p.id]))('follows the saved plan for %s, also without a profile', async (id) => {
    expect(recommended(await open({ plan: id }))).toEqual([advisorOf(id).name]);
  });
  it('a job you are busy with goes before the saved plan and the job of the profile', async () => {
    expect(recommended(await open({ profile: 'emma', plan: 'muur-schilderen', draft: 'laminaat-leggen' }))).toEqual(['Joren']);
  });
  it('without a plan it is the job of the profile, and a guest without a plan gets no recommendation', async () => {
    expect(recommended(await open({ profile: 'karim' }))).toEqual(['Amina']);
    expect(recommended(await open())).toEqual([]);
  });
  it('a finished job no longer counts, your own or an example', async () => {
    expect(recommended(await open({ profile: 'karim', plan: 'muur-schilderen', finished: ['muur-schilderen'] }))).toEqual(['Amina']);
    expect(recommended(await open({ profile: 'karim', finished: ['badkamer-betegelen'] }))).toEqual([]);
  });
  describe('starting a finished job again in the planner', () => {
    const next = (w) => [...w.document.querySelectorAll('main button')].find((b) => flat(b.textContent) === 'Volgende').click();
    async function restart(width) {
      const { initPlanner } = await import('../src/js/planner.js');
      const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html?wijzig' }).window;
      w.localStorage.setItem('hubo-profile', 'karim');
      savePlan(w.localStorage, { ...answers, project: 'laminaat-leggen' });
      saveChange(w.localStorage, 'laminaat-leggen', { status: 'afgerond', progress: 100, finalCost: 50 });
      initPlanner({ document: w.document, data, search: '?wijzig' });
      if (!w.document.querySelector('#breedte')) next(w);
      const input = w.document.querySelector('#breedte');
      input.value = width;
      input.dispatchEvent(new w.Event('input', { bubbles: true }));
      next(w);
      expect(loadDraft(w.localStorage)?.width).toBe(parseFloat(width.replace(',', '.')) * 100);
      return loadProjects(data, w.localStorage).find((p) => p.projectId === 'laminaat-leggen');
    }
    it('with other answers it is a running job at once, without the old cost', async () => {
      const job = await restart('5,2');
      expect(job.status).toBe('lopend');
      expect(job.finalCost).toBeUndefined();
    });
    it('with the same answers it stays finished: you only had a look', async () => {
      expect((await restart('4')).status).toBe('afgerond');
    });
    const examples = data.profiles.flatMap(({ id, projects }) => projects.filter((p) => p.plan ?? p.draft).map((p) => [id, p.projectId]));
    it.each(examples)('the example of %s, %s: only a look keeps it finished, up to the plan; another size starts it again', async (profile, id) => {
      const { initPlanner } = await import('../src/js/planner.js');
      const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html?hervat=${id}` }).window;
      w.localStorage.setItem('hubo-profile', profile);
      saveChange(w.localStorage, id, { status: 'afgerond', finalCost: 50 });
      const start = () => initPlanner({ document: w.document, data, search: `?hervat=${id}` });
      const job = () => loadProjects(data, w.localStorage).find((p) => p.projectId === id);
      const planLink = () => w.document.querySelector('main a.btn-primary[href="klusplan.html"]');
      start();
      for (let i = 0; i < 4 && !planLink(); i += 1) next(w);
      expect(loadDraft(w.localStorage)?.project).toBe(id);
      expect(job()).toMatchObject({ status: 'afgerond', finalCost: 50 });
      // An example that is only half filled in stops at the first open question.
      if (loadDraft(w.localStorage).answer3) {
        planLink().addEventListener('click', (event) => event.preventDefault());
        planLink().click();
        expect(job()).toMatchObject({ status: 'afgerond', finalCost: 50 });
      }
      w.location.hash = '';
      start();
      for (let i = 0; i < 4 && !w.document.querySelector('#breedte'); i += 1) next(w);
      const input = w.document.querySelector('#breedte');
      input.value = '3,33';
      input.dispatchEvent(new w.Event('input', { bubbles: true }));
      next(w);
      expect(job().status).toBe('lopend');
    });
    it('the store page then recommends the expert of that job', async () => {
      const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
      w.localStorage.setItem('hubo-profile', 'karim');
      savePlan(w.localStorage, { ...answers, project: 'laminaat-leggen' });
      saveChange(w.localStorage, 'laminaat-leggen', { status: 'afgerond' });
      saveNewDraft(w.localStorage, { ...answers, project: 'laminaat-leggen', width: 520, step: 3 }, loadPlan(w.localStorage));
      await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, partners, specialists, search: '' });
      expect(recommended(w)).toEqual(['Joren']);
    });
  });
  it('a job the planner does not recognise gets no recommendation from an older job', async () => {
    const { initPlanner } = await import('../src/js/planner.js');
    const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html?klus=xyzzy' }).window;
    initPlanner({ document: w.document, data, search: '?klus=xyzzy' });
    const href = w.document.querySelector('.planner-help a').getAttribute('href');
    expect(recommended(await open({ profile: 'karim', plan: 'muur-schilderen', search: href.slice('winkel.html'.length) }))).toEqual([]);
  });
  it('the help links in the store ask for the expert of the plan you walk with', async () => {
    const { initInStorePage } = await import('../src/js/in-de-winkel.js');
    const w = new JSDOM(read('in-de-winkel.html'), { url: 'http://localhost/in-de-winkel.html#route' }).window;
    savePlan(w.localStorage, { ...answers, project: 'badkamer-betegelen' });
    await initInStorePage({ document: w.document, data, storage: w.localStorage });
    const help = (text) => [...w.document.querySelectorAll('main a')].find((a) => flat(a.textContent) === text).getAttribute('href');
    expect(help('Niet gevonden? Vraag hulp')).toBe('winkel.html?klus=badkamer-betegelen');
    [...w.document.querySelectorAll('main button')].find((b) => flat(b.textContent) === 'Scan dit product').click();
    expect(help('Twijfel? Vraag de expert')).toBe('winkel.html?klus=badkamer-betegelen');
  });
  it('a stuck job on Mijn projecten asks for the expert of that job', async () => {
    const w = new JSDOM(read('mijn-projecten.html'), { url: 'http://localhost/mijn-projecten.html' }).window;
    w.localStorage.setItem('hubo-profile', 'karim');
    await initProjectsPage({ document: w.document, data, storage: w.localStorage });
    const href = w.document.querySelector('a.project-help').getAttribute('href');
    expect(href).toBe('winkel.html?klus=badkamer-betegelen');
    expect(recommended(await open({ profile: 'karim', plan: 'muur-schilderen', search: href.slice(href.indexOf('?')) }))).toEqual(['Amina']);
  });
});

describe('the help links of the planner', () => {
  it.each(data.projects.map((p) => [p.id]))('%s: both links take the job along', async (id) => {
    const { initPlanner } = await import('../src/js/planner.js');
    const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html?project=${id}` }).window;
    initPlanner({ document: w.document, data, search: `?project=${id}` });
    expect(w.document.querySelector('.planner-help a').getAttribute('href')).toBe(`winkel.html?klus=${id}`);
    w.document.querySelector('button.advisor-fab').click();
    expect(w.document.querySelector('.advisor-popup a').getAttribute('href')).toBe(`winkel.html?klus=${id}`);
  });
});

describe('"Advies per vakgebied"', () => {
  it('names the chosen store and only shows advice you get there', async () => {
    const w = await open({ store: 'wilrijk' });
    expect(flat(w.document.querySelector('.trades h3').textContent)).toBe('Advies per vakgebied in HUBO Wilrijk');
    expect(trades(w)).toEqual(['Verf', 'Vloeren', 'Tegels', 'Hout', 'Elektriciteit']);
    expect(w.document.querySelector('.trades').textContent).not.toMatch(/\bkm\b/);
  });
  it('has the trade of every job in every store', async () => {
    const { adviceIn } = await import('../src/js/specialists.js');
    for (const store of stores) {
      const list = adviceIn(specialists, data.advisors, store).map((t) => t.trade);
      for (const project of data.projects) expect(list, store.id).toContain(project.trade);
    }
  });
  it('puts the trade of your job first, with the expert to ask for', async () => {
    const w = await open({ plan: 'rek-ophangen' });
    const first = w.document.querySelector('.trade-list > li');
    expect(flat(first.querySelector('h4').textContent)).toBe('Hout');
    expect(flat(first.querySelector('.trade-who').textContent)).toBe('Vraag naar Joren');
  });
  it('follows the store you choose', async () => {
    expect(trades(await open({ store: 'sint-niklaas' }))).toEqual(['Verf', 'Vloeren', 'Tegels', 'Hout', 'Tuin']);
  });
});
