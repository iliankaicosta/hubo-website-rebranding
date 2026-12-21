// Feedback Ilian, 2026-12-18 (second batch): save button, level choice in steps, scrolling header on phones,
// savings at the top of Mijn klusplan, general expert block on the home.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { levelPlan } from '../src/js/planner-logic.js';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(root, 'src/js', f));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const LEVELS = ['Beginner', 'Gemiddeld', 'Gevorderd'];

// --- CSS helpers (strict: the last compound selector must be exactly the class) ---
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
function media(query) {
  let out = '';
  for (let i = css.indexOf(query); i !== -1; i = css.indexOf(query, i + 1)) {
    let j = css.indexOf('{', i) + 1;
    const start = j;
    for (let depth = 1; depth > 0; j++) depth += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0;
    out += css.slice(start, j - 1);
  }
  return out;
}
const rules = (block) => [...block.matchAll(/([^{}]+){([^}]*)}/g)].map(([, sel, body]) => ({ sels: sel.split(',').map((s) => s.trim()), body }));
function decl(block, cls, prop) {
  let v = null;
  for (const r of rules(block)) {
    if (!r.sels.some((s) => s.split(/\s+/).pop().replace(/:[a-z-]+(\([^)]*\))?$/g, '').split('.').filter(Boolean).includes(cls.slice(1)) && s.split(/\s+/).pop().startsWith('.') && !/\s/.test(s.slice(s.lastIndexOf(cls))))) continue;
    const m = r.body.match(new RegExp('(?:^|;|\\s)' + prop + ':\\s*([^;]+)'));
    if (m) v = m[1].trim();
  }
  return v;
}
const phone = media('@media (max-width: 899px)');

describe('planner on phones: save button in the bottom right corner (punt 1)', () => {
  it('puts the save button at the bottom right of the room, not at the top', () => {
    expect(decl(phone, '.planner-save', 'bottom')).not.toBeNull();
    expect(decl(phone, '.planner-save', 'right')).not.toBeNull();
    const top = decl(phone, '.planner-save', 'top');
    expect(top === null || top === 'auto').toBe(true);
    expect(decl(phone, '.planner-save', 'left')).toBe('auto');
  });

  it('keeps the save button inside the room (.planner-stage)', async () => {
    const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html?project=muur-schilderen' }).window;
    w.document.body.classList.add('planner-app');
    (await load('planner.js')).initPlanner({ document: w.document, data, search: '?project=muur-schilderen' });
    expect($(w, '.planner-stage .planner-save')).not.toBeNull();
  });
});

describe('planner step 1: level choice in steps, visible at once (punt 2)', () => {
  async function planner(search = '?project=muur-schilderen', plan = null) {
    const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
    w.document.body.classList.add('planner-app');
    if (plan) (await load('plan-store.js')).savePlan(w.localStorage, plan);
    (await load('planner.js')).initPlanner({ document: w.document, data, search });
    return w;
  }
  const choose = (w, level) => {
    const radio = $$(w, 'input[name="niveau"]').find((r) => r.value === level);
    radio.checked = true;
    radio.dispatchEvent(new w.Event('change', { bubbles: true }));
  };
  const collapsed = (li) => {
    const t = li.querySelector('.level-note-text');
    return t.hidden || t.classList.contains('is-collapsed');
  };
  const barOf = (li) => parseFloat((li.querySelector('span.level-bar').getAttribute('style') ?? '').match(/--bar:\s*([\d.]+)%/)?.[1]);

  it('still has the three level radios, in a row-style fieldset on the page', async () => {
    const w = await planner();
    expect($$(w, 'fieldset input[type="radio"][name="niveau"]').map((r) => r.id)).toEqual(['niveau-0', 'niveau-1', 'niveau-2']);
  });

  it('lays the level choices out horizontally (flex row or three grid columns)', () => {
    const body = rules(css).filter((r) => r.sels.some((s) => /fieldset/.test(s) && /planner/.test(s))).map((r) => r.body).join(';');
    expect(body).toMatch(/flex-direction:\s*row|display:\s*flex|grid-template-columns:\s*repeat\(3/);
  });

  it('shows the level comparison right below the level question, before description and meta', async () => {
    const w = await planner();
    const set = $(w, 'fieldset');
    const next = set.nextElementSibling;
    const list = next.matches('ul.level-compare') ? next : next.firstElementChild;
    expect(list?.matches('ul.level-compare')).toBe(true);
    const meta = $(w, '.meta');
    const description = $(w, '.project-summary > p:not(.meta)');
    for (const other of [meta, description].filter(Boolean)) {
      expect(list.compareDocumentPosition(other) & w.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('gives each level a step number and a time bar, longest time = 100%', async () => {
    const w = await planner();
    const items = $$(w, 'ul.level-compare li[data-level]');
    expect(items.map((li) => li.dataset.step)).toEqual(['1', '2', '3']);
    const bars = items.map(barOf);
    expect(bars[0]).toBe(100);
    expect(bars[1]).toBeLessThan(bars[0]);
    expect(bars[2]).toBeLessThan(bars[1]);
    expect(bars[2]).toBeGreaterThan(0);
  });

  it('shows no explanation of any level while none is chosen', async () => {
    const w = await planner();
    const items = $$(w, 'ul.level-compare li[data-level]');
    expect(items.every(collapsed)).toBe(true);
  });

  it('shows the full explanation of the chosen level only, and follows a change live', async () => {
    const w = await planner();
    choose(w, 'Gemiddeld');
    let items = $$(w, 'ul.level-compare li[data-level]');
    expect(items.filter((li) => !collapsed(li)).map((li) => li.dataset.level)).toEqual(['Gemiddeld']);
    expect(flat(items[1].querySelector('.level-note-text').textContent)).toBe(levelPlan('muur-schilderen', 'Gemiddeld').note);
    choose(w, 'Gevorderd');
    items = $$(w, 'ul.level-compare li[data-level]');
    expect(items.filter((li) => !collapsed(li)).map((li) => li.dataset.level)).toEqual(['Gevorderd']);
    expect($$(w, 'ul.level-compare li[aria-current="true"]').map((li) => li.dataset.level)).toEqual(['Gevorderd']);
  });

  it('opens the explanation of a saved level straight away', async () => {
    const w = await planner('?wijzig', { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Beginner' });
    const items = $$(w, 'ul.level-compare li[data-level]');
    expect(items.filter((li) => !collapsed(li)).map((li) => li.dataset.level)).toEqual(['Beginner']);
  });
});

// Changed by Ilian on 2026-12-20: the header stays visible while scrolling (it was scrolling away, punt 3).
describe('planner on phones: the header stays, the room stays right under it', () => {
  it('the site header is sticky at the top on phones', () => {
    expect(decl(phone, '.site-header', 'position')).toBe('sticky');
    expect(decl(phone, '.site-header', 'top')).toMatch(/^0(px)?$/);
  });
  it('the room stays pinned right under the header', () => {
    expect(decl(phone, '.planner-stage', 'position')).toBe('sticky');
    expect(decl(phone, '.planner-stage', 'top')).toBe('var(--planner-header)');
  });
  it('scrolling to the furniture part stops below the pinned header and room', () => {
    expect(String(decl(phone, '.room-furniture', 'scroll-margin-top'))).toContain('var(--planner-header)');
  });
  it('the "Richt je kamer in" button moves into the room on the same phone layout (up to 899 px)', () => {
    expect(String(decl(phone, '.room-furnish', 'bottom'))).toMatch(/^8px$/);
  });
  it('the steps bar is not pinned separately over the room', () => {
    expect(String(decl(phone, '.planner-rail', 'position'))).not.toBe('fixed');
  });
});

describe('Mijn klusplan: the calculation comes first (punt 4)', () => {
  it('puts plan-reason right after the chips and edit link, before the overview', async () => {
    const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
    (await load('plan-store.js')).savePlan(w.localStorage, { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Gemiddeld' });
    await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage });
    const kids = [...$(w, 'main#inhoud').children];
    const i = kids.findIndex((k) => k.matches('section.plan-reason'));
    expect(i).toBeGreaterThan(-1);
    // Changed: US-03.25, the status block now sits between the edit link and the calculation (was: the savings).
    expect(kids[i - 1].matches('section.plan-status')).toBe(true);
    expect(kids[i - 2].matches('p.plan-edit')).toBe(true);
    expect(kids[i - 3].matches('ul.plan-chips')).toBe(true);
    expect(kids[i + 1].matches('div.plan-overview')).toBe(true);
  });
});

describe('Home: general expert block (punt 5)', () => {
  const d = () => new JSDOM(read('index.html')).window.document;
  const names = ['Sofie', 'Joren', 'Amina'];

  it('asks "Vraag het aan een expert" and no longer talks about Sofie only', () => {
    const block = d().querySelector('section.home-advice');
    expect(flat(block.querySelector('#home-advice-title').textContent)).toBe('Vraag het aan een expert');
    expect(flat(block.querySelector('h2 ~ p, div > p').textContent)).not.toMatch(/Sofie/);
  });

  it('shows the three advisors with photo, alt text, first name and role', () => {
    const items = [...d().querySelectorAll('section.home-advice ul.home-experts > li')];
    expect(items).toHaveLength(3);
    items.forEach((li, i) => {
      const a = data.advisors.find((x) => x.name === names[i]);
      const img = li.querySelector('img');
      expect(img.getAttribute('src')).toBe(`assets/images/photos/advisor-${names[i].toLowerCase()}.jpg`);
      expect(img.getAttribute('alt')).toBe(a.image.alt);
      expect(li.textContent).toContain(a.name);
      expect(li.textContent).toContain(a.role);
    });
  });

  it('has no separate large photo outside the list, and keeps the button to the store', () => {
    const block = d().querySelector('section.home-advice');
    expect(block.querySelectorAll('img')).toHaveLength(3);
    expect(block.querySelectorAll('ul.home-experts img')).toHaveLength(3);
    expect(flat(block.querySelector('a[href="winkel.html"]').textContent)).toBe('Praat met mijn winkel');
  });
});
