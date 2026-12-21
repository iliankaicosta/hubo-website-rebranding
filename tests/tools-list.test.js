// Ronde 6 (T5), US-03.23: tools and work material on "Mijn klusplan".
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(htmlOf('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));

const JOBS = ['muur-schilderen', 'laminaat-leggen', 'badkamer-betegelen', 'rek-ophangen'];
const LEVELS = ['Beginner', 'Gemiddeld', 'Gevorderd'];
const plans = {
  'badkamer-betegelen': { project: 'badkamer-betegelen', width: 300, height: 240, answer3: 'Alleen de wand', answer4: 'Grijs', level: 'Beginner' },
  'muur-schilderen': { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Gemiddeld' },
};
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];

async function open(plan, { profile } = {}) {
  const w = new JSDOM(htmlOf('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  if (plan) (await load('plan-store.js')).savePlan(w.localStorage, plan);
  await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage });
  return w;
}

describe('TC-03.23.a: toolsFor gives essential and nice-to-have tools per job and level', () => {
  it('every tool has an id, name, reason, priority, big and rentable', async () => {
    const { toolsFor } = await load('tools-list.js');
    for (const job of JOBS) {
      for (const level of LEVELS) {
        const tools = toolsFor(job, level);
        expect(tools.length, `${job} ${level}`).toBeGreaterThan(2);
        for (const t of tools) {
          expect(typeof t.id).toBe('string');
          expect(t.name.length).toBeGreaterThan(2);
          expect(t.why.length).toBeGreaterThan(5);
          expect(['essentieel', 'nice']).toContain(t.priority);
          expect(typeof t.big).toBe('boolean');
          expect(typeof t.rentable).toBe('boolean');
        }
        expect(new Set(tools.map((t) => t.id)).size, 'unique ids').toBe(tools.length);
        expect(tools.some((t) => t.priority === 'essentieel')).toBe(true);
        expect(tools.some((t) => t.priority === 'nice')).toBe(true);
      }
    }
  });

  it('a Beginner gets more tools than a Gevorderd, for every job', async () => {
    const { toolsFor } = await load('tools-list.js');
    for (const job of JOBS) {
      expect(toolsFor(job, 'Beginner').length, job).toBeGreaterThan(toolsFor(job, 'Gevorderd').length);
    }
  });

  it('the list differs per level and per job', async () => {
    const { toolsFor } = await load('tools-list.js');
    const names = (job, level) => toolsFor(job, level).map((t) => t.id).sort().join();
    for (const job of JOBS) expect(names(job, 'Beginner')).not.toBe(names(job, 'Gevorderd'));
    expect(names('muur-schilderen', 'Beginner')).not.toBe(names('laminaat-leggen', 'Beginner'));
  });

  it('big tools can be rented, and tiles and laminate each have at least one big tool', async () => {
    const { toolsFor } = await load('tools-list.js');
    for (const job of JOBS) {
      for (const t of toolsFor(job, 'Beginner')) if (t.big) expect(t.rentable, t.name).toBe(true);
    }
    const names = (job) => toolsFor(job, 'Beginner').filter((t) => t.big).map((t) => t.name.toLowerCase()).join(' ');
    expect(names('badkamer-betegelen')).toMatch(/tegelsnijder/);
    expect(names('laminaat-leggen')).toMatch(/vloerzaag|zaag/);
  });
});

describe('TC-03.23.b: the klusplan page shows the tools section', () => {
  it('has section.plan-tools titled "Gereedschap en werkmateriaal" next to "Dit heb je nodig"', async () => {
    const w = await open(plans['badkamer-betegelen']);
    const s = $(w, 'main#inhoud section.plan-tools');
    expect(s, 'section.plan-tools').not.toBeNull();
    expect(flat(s.querySelector('h2').textContent)).toContain('Gereedschap en werkmateriaal');
    expect(flat($(w, 'main#inhoud').textContent)).toContain('Dit heb je nodig');
  });

  it('has the groups Essentieel and Handig om te hebben, with every tool of the logic as li.tool-item', async () => {
    const { toolsFor } = await load('tools-list.js');
    const plan = plans['badkamer-betegelen'];
    const w = await open(plan);
    const headings = $$(w, 'section.plan-tools h3').map((h) => flat(h.textContent));
    expect(headings).toContain('Essentieel');
    expect(headings).toContain('Handig om te hebben');
    const expected = toolsFor(plan.project, plan.level);
    const items = $$(w, 'section.plan-tools li.tool-item');
    expect(items).toHaveLength(expected.length);
    for (const t of expected) {
      const item = items.find((li) => flat(li.textContent).includes(t.name));
      expect(item, t.name).toBeTruthy();
      expect(flat(item.textContent)).toContain(t.why);
    }
  });

  it('shows a different list for another level of the same job', async () => {
    const a = await open({ ...plans['muur-schilderen'], level: 'Beginner' });
    const b = await open({ ...plans['muur-schilderen'], level: 'Gevorderd' });
    expect($$(a, 'li.tool-item').length).toBeGreaterThan($$(b, 'li.tool-item').length);
  });

  it('big tools have "Huur bij HUBO" and "Leen bij een partner" links, small tools do not', async () => {
    const { toolsFor } = await load('tools-list.js');
    const plan = plans['badkamer-betegelen'];
    const w = await open(plan);
    const tools = toolsFor(plan.project, plan.level);
    const items = $$(w, 'li.tool-item');
    for (const t of tools) {
      const item = items.find((li) => flat(li.textContent).includes(t.name));
      const rent = item.querySelector('a.tool-rent');
      const borrow = item.querySelector('a.tool-borrow');
      if (t.big) {
        expect(flat(rent?.textContent), t.name).toBe('Huur bij HUBO');
        expect(rent.getAttribute('href')).toBe('https://www.hubo.be/nl/diensten/diensten-in-de-winkel/verhuurservice/');
        expect(flat(borrow?.textContent), t.name).toBe('Leen bij een partner');
        expect(borrow.getAttribute('href')).toBe('winkel.html#kluspartners');
      } else {
        expect(rent, t.name).toBeNull();
        expect(borrow, t.name).toBeNull();
      }
    }
    expect($$(w, 'a.tool-rent').length).toBeGreaterThan(0);
  });

  it('every tool has a "Heb ik al" icon button with an accessible name', async () => {
    const w = await open(plans['muur-schilderen']);
    for (const li of $$(w, 'li.tool-item')) {
      const have = li.querySelector('button.tool-have');
      expect(have, flat(li.textContent)).not.toBeNull();
      expect(have.getAttribute('aria-pressed')).toBe('false');
      expect(have.getAttribute('aria-label')).toContain('Heb ik al');
    }
  });
});

describe('TC-03.23.c: "Heb ik al" is kept per profile', () => {
  it('saves the tick under hubo-tools:<profile>:<job> and shows it again after a reload', async () => {
    const plan = plans['badkamer-betegelen'];
    const w = await open(plan, { profile: 'karim' });
    const box = $(w, 'li.tool-item button.tool-have');
    const name = flat(box.closest('li').querySelector('.tool-name, h4, strong')?.textContent ?? '');
    box.click();
    expect(w.localStorage.getItem('hubo-tools:karim:badkamer-betegelen')).toBeTruthy();
    await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage });
    const again = $$(w, 'li.tool-item button.tool-have');
    expect(again[0].getAttribute('aria-pressed')).toBe('true');
    expect(again.slice(1).some((b) => b.getAttribute('aria-pressed') === 'true')).toBe(false);
    expect(name.length).toBeGreaterThan(0);
  });

  it('does not show the tick for another profile', async () => {
    const plan = plans['badkamer-betegelen'];
    const w = await open(plan, { profile: 'karim' });
    $(w, 'li.tool-item button.tool-have').click();
    w.localStorage.setItem('hubo-profile', 'emma');
    (await load('plan-store.js')).savePlan(w.localStorage, plan);
    await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage });
    expect($$(w, 'li.tool-item button.tool-have').some((b) => b.getAttribute('aria-pressed') === 'true')).toBe(false);
    expect(w.localStorage.getItem('hubo-tools:emma:badkamer-betegelen')).toBeFalsy();
  });
});
