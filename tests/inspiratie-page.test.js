// Ronde 5, story 5 (US-02.2): the page "Inspiratie en uitleg" with one card per example job.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { initPlanner } from '../src/js/planner.js';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = () => import(/* @vite-ignore */ resolve(src, 'js', 'inspiratie-page.js'));

const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const windowFor = (file = 'inspiratie.html') => new JSDOM(read(file), { url: `http://localhost/${file}` }).window;

async function open() {
  const w = windowFor();
  const { initInspiratiePage } = await load();
  await initInspiratiePage({ document: w.document, data });
  return w;
}
const card = (w, id) => w.document.querySelector(`main .inspire-card[data-project="${id}"]`);
const startLink = (w, id) => [...card(w, id).querySelectorAll('a')].find((a) => flat(a.textContent) === 'Start deze klus');
const ids = data.projects.map((p) => p.id);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('the page inspiratie.html', () => {
  it('has one heading "Inspiratie en uitleg" and no "komt eraan"', () => {
    const w = windowFor();
    expect($$(w, 'h1').map((h) => flat(h.textContent))).toEqual(['Inspiratie en uitleg']);
    expect(w.document.querySelector('main').textContent).not.toMatch(/komt eraan/i);
  });

  it('loads its script as a module for main[data-page="inspiratie"]', () => {
    const w = windowFor();
    expect(w.document.querySelector('main#inhoud[data-page="inspiratie"]')).not.toBeNull();
    expect(w.document.querySelector('script[type="module"][src="js/inspiratie-page.js"]')).not.toBeNull();
  });

  it('the script starts by itself with data/mockdata.json', async () => {
    const w = windowFor();
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => data }));
    vi.stubGlobal('window', w);
    vi.stubGlobal('document', w.document);
    vi.stubGlobal('fetch', fetchMock);
    vi.resetModules();
    await load();
    await vi.waitFor(() => expect($$(w, '.inspire-card')).toHaveLength(ids.length));
    expect(fetchMock).toHaveBeenCalledWith('data/mockdata.json');
  });
});

describe('the cards', () => {
  it('TC-02.2.a: there are 4 cards, one for every job in the mockdata', async () => {
    const w = await open();
    expect($$(w, 'main .inspire-card').map((c) => c.dataset.project)).toEqual(ids);
    expect(ids).toHaveLength(4);
  });

  // Changed 22 Dec (optimalisaties, ronde 3, C5): a large photo per job; the 3D room opens in a window after a click.
  const openRoom = (w, id) => {
    card(w, id).querySelector('.inspire-room-open').click();
    return w.document.querySelector('dialog.inspire-room');
  };

  it('a card has a photo and a button to the 3D room, but no room yet', async () => {
    const w = await open();
    expect($$(w, '.room-panel')).toHaveLength(0);
    for (const id of ids) {
      expect(card(w, id).querySelector('img.inspire-photo').getAttribute('alt'), id).toMatch(/\S/);
      const button = card(w, id).querySelector('button.inspire-room-open');
      expect(flat(button.textContent), id).toBe('Bekijk in 3D');
      expect(button.getAttribute('aria-label'), id).toMatch(/^Bekijk in 3D: /);
      expect(button.getAttribute('aria-haspopup'), id).toBe('dialog');
    }
  });

  it('TC-02.2.a: the window names the job, has a text alternative and starts that job', async () => {
    const w = await open();
    for (const p of data.projects) {
      const dialog = openRoom(w, p.id);
      expect(flat(dialog.querySelector('h2').textContent), p.id).toBe(p.name);
      expect(w.document.getElementById(dialog.getAttribute('aria-labelledby')), p.id).toBe(dialog.querySelector('h2'));
      expect(flat(dialog.querySelector('.inspire-image[role="group"]').getAttribute('aria-label')), p.id).not.toBe('');
      expect(dialog.querySelector('figure.room-panel[data-final]'), p.id).not.toBeNull();
      expect(dialog.querySelector('a.btn-primary').getAttribute('href'), p.id).toBe(`klusplanner.html?project=${p.id}`);
      dialog.querySelector('.dialog-close').click();
    }
  });

  it('closing gives the focus back to the button of that card', async () => {
    const w = await open();
    openRoom(w, 'laminaat-leggen').querySelector('.dialog-close').click();
    expect($$(w, 'dialog')).toHaveLength(0);
    expect(w.document.activeElement).toBe(card(w, 'laminaat-leggen').querySelector('.inspire-room-open'));
  });

  it.each([
    ['muur-schilderen', '.room-paint'],
    ['laminaat-leggen', '.room-planks'],
    ['badkamer-betegelen', '.room-tiles'],
  ])('the room of %s shows the finished %s', async (id, layer) => {
    const w = await open();
    expect(openRoom(w, id).querySelector(`.inspire-image ${layer}`)).not.toBeNull();
  });

  it('every card shows the title, the description, the duration and the level', async () => {
    const w = await open();
    for (const p of data.projects) {
      const c = card(w, p.id);
      expect(flat(c.querySelector('h2')?.textContent), p.id).toBe(p.name);
      for (const part of [p.description, p.estimatedTime, p.level]) expect(flat(c.textContent), p.id).toContain(part);
    }
  });

  it('the page with an open room has no duplicate ids', async () => {
    const w = await open();
    openRoom(w, ids[0]);
    const all = $$(w, '[id]').map((e) => e.id);
    expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([]);
  });
});

describe('the steps on a card', () => {
  it('the steps are folded in at the start, behind a summary', async () => {
    const w = await open();
    for (const id of ids) {
      const details = card(w, id).querySelector('details.inspire-steps');
      expect(details, id).not.toBeNull();
      expect(details.open, id).toBe(false);
      expect(flat(details.querySelector('summary')?.textContent), id).toMatch(/stappen/i);
    }
  });

  it('TC-02.2.c: opening the steps shows the steps of that job from the mockdata', async () => {
    const w = await open();
    for (const p of data.projects) {
      const details = card(w, p.id).querySelector('details.inspire-steps');
      details.querySelector('summary').click();
      expect(details.open, p.id).toBe(true);
      expect([...details.querySelectorAll('li')].map((li) => flat(li.textContent)), p.id).toEqual(
        p.steps.map((s) => expect.stringContaining(s.title))
      );
    }
  });
});

describe('the link "Start deze klus"', () => {
  it('points to the klusplanner with the job of its card', async () => {
    const w = await open();
    for (const id of ids) expect(startLink(w, id)?.getAttribute('href'), id).toBe(`klusplanner.html?project=${id}`);
  });

  it.each(ids)('TC-02.2.b: following it for %s opens the planner with that job, also as Emma', async (id) => {
    const w = await open();
    const { search } = new URL(startLink(w, id).href);
    const planner = windowFor('klusplanner.html');
    planner.localStorage.setItem('hubo-profile', 'emma');
    initPlanner({ document: planner.document, data, search });
    expect(planner.document.querySelector('#project').value).toBe(id);
  });
});

describe('the layout', () => {
  it('puts the cards in columns from 48em', () => {
    const blocks = read('css/styles.css').split(/@media/).filter((b) => /^\s*\(min-width:\s*48em\)/.test(b));
    expect(blocks.some((b) => /\.inspire-grid[^{}]*\{[^}]*grid-template-columns/.test(b))).toBe(true);
  });
});
