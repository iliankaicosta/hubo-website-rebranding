// US-02.6: the home in the new design (approved proposal docs/project/voorstel-design/, screen home).
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js', f));
const { PAINT_COLORS } = await load('paint-colors.js');

const open = (file = 'index.html', search = '') => new JSDOM(read(file), { url: `http://localhost/${file}${search}`, runScripts: 'outside-only' }).window;
const staticPage = () => open().document;
const $ = (w, sel) => w.document.querySelector(sel);
const hrefs = (nodes) => [...nodes].map((a) => a.getAttribute('href'));

async function home() {
  const w = open();
  const { initHomePage } = await load('home-page.js');
  initHomePage({ document: w.document });
  return w;
}
const room = (w) => $(w, '.hero-room figure.room-panel');
const swatch = (w, id) => $(w, `.hero-room .hero-paints button[data-color="${id}"]`);

describe('US-02.6 hero with the room and paint swatches', () => {
  it('the page is marked as the new home and loads the home module', () => {
    const d = staticPage();
    expect(d.body.classList.contains('home-app')).toBe(true);
    expect(d.querySelector('script[type="module"][src="js/home-page.js"]')).not.toBeNull();
  });

  it('shows the 3D room next to the question', async () => {
    const w = await home();
    expect(room(w)?.querySelector('.room-world')).not.toBeNull();
    expect($(w, 'section.hero .hero-room')).not.toBeNull();
  });

  it('offers one named swatch per paint colour', async () => {
    const w = await home();
    const buttons = [...w.document.querySelectorAll('.hero-paints button[data-color]')];
    expect(buttons.map((b) => [b.dataset.color, b.getAttribute('aria-label')])).toEqual(PAINT_COLORS);
  });

  it('TC-02.6.a: clicking the Terracotta swatch makes the wall terracotta', async () => {
    const w = await home();
    swatch(w, 'terracotta').click();
    expect(room(w).getAttribute('data-paint')).toBe('terracotta');
  });

  it('only the chosen swatch is marked as pressed', async () => {
    const w = await home();
    swatch(w, 'terracotta').click();
    swatch(w, 'salie').click();
    const pressed = [...w.document.querySelectorAll('.hero-paints button[aria-pressed="true"]')];
    expect(pressed.map((b) => b.dataset.color)).toEqual(['salie']);
  });
});

describe('US-02.6 "Maak mijn plan" opens the full-screen planner', () => {
  it('TC-02.6.b: a typed job is sent as a normal GET to klusplanner.html', async () => {
    const w = await home();
    const form = $(w, 'section.hero form.hero-planner');
    form.querySelector('textarea').value = 'mijn slaapkamer okergeel schilderen';
    const event = new w.Event('submit', { bubbles: true, cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(form.getAttribute('action')).toBe('klusplanner.html');
    expect(form.method).toBe('get');
    expect(new w.FormData(form).get('klus')).toBe('mijn slaapkamer okergeel schilderen');
  });

  it('TC-02.6.b: with all home scripts running, no planner opens inside the hero', async () => {
    const hero = await load('hero-planner.js').catch(() => ({}));
    const w = open(); // after the await: jsdom fires DOMContentLoaded by itself right after parsing
    let settled = 0;
    w.__import = async (path) => {
      settled += 1;
      return path.includes('hero-planner') ? hero : { initProfileMenu: () => {} };
    };
    w.fetch = async () => ({ ok: true, json: async () => data });
    w.eval(read('js/main.js').replace(/\bimport\(/g, '__import('));
    await vi.waitFor(() => expect(settled).toBeGreaterThan(0));
    await new Promise((done) => setTimeout(done, 50));
    const event = new w.Event('submit', { bubbles: true, cancelable: true });
    $(w, 'form.hero-planner').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect($(w, '.planner')).toBeNull();
  });
});

describe('US-02.6 below the hero, without JavaScript', () => {
  it('shows promises, jobs, colours and Sofie in that order below the hero', () => {
    const d = staticPage();
    const parts = [...d.querySelectorAll('section.hero, .home-usps, .home-jobs, .home-colors, .home-advice')];
    expect(parts.map((e) => ['hero', 'home-usps', 'home-jobs', 'home-colors', 'home-advice'].find((c) => e.classList.contains(c))))
      .toEqual(['hero', 'home-usps', 'home-jobs', 'home-colors', 'home-advice']);
  });

  it('shows three promises with text', () => {
    const items = [...staticPage().querySelectorAll('.home-usps li')];
    expect(items).toHaveLength(3);
    for (const item of items) expect(item.textContent.trim()).not.toBe('');
  });

  it('TC-02.6.c: there are four job tiles, each linking to the planner with that job', () => {
    expect(hrefs(staticPage().querySelectorAll('.home-jobs a')).sort())
      .toEqual(data.projects.map((p) => `klusplanner.html?project=${p.id}`).sort());
  });

  it('has one link per paint colour, to wall painting in that colour', () => {
    expect(hrefs(staticPage().querySelectorAll('.home-colors a')))
      .toEqual(PAINT_COLORS.map(([id]) => `klusplanner.html?project=muur-schilderen&kleur=${id}`));
  });

  it('every colour link names its colour', () => {
    const links = [...staticPage().querySelectorAll('.home-colors a')];
    expect(links).toHaveLength(PAINT_COLORS.length);
    links.forEach((a, i) => expect(a.getAttribute('aria-label') ?? a.textContent).toContain(PAINT_COLORS[i][1]));
  });

  it('shows Sofie with a link to the store', () => {
    const block = staticPage().querySelector('.home-advice');
    expect(block?.querySelector('img[src="assets/images/advisor-sofie.svg"]')).not.toBeNull();
    expect(block.textContent).toContain('Sofie');
    expect(block.querySelector('a[href="winkel.html"]')).not.toBeNull();
  });
});

describe('US-02.6 the chosen colour arrives in the planner', () => {
  async function planner(search) {
    const w = open('klusplanner.html', search);
    const { initPlanner } = await load('planner.js');
    initPlanner({ document: w.document, data, search });
    return w;
  }
  const click = (w, text) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === text).click();
  const oker = '?project=muur-schilderen&kleur=oker';

  it('TC-02.6.d: following Oker in the row opens wall painting with Oker chosen', async () => {
    const link = [...staticPage().querySelectorAll('.home-colors a')].find((a) => a.getAttribute('href').endsWith('kleur=oker'));
    expect(link, 'link for Oker').toBeDefined();
    const w = await planner(new URL(link.getAttribute('href'), 'http://localhost/').search);
    expect($(w, 'select#project').value).toBe('muur-schilderen');
    expect($(w, 'figure.room-panel').getAttribute('data-paint')).toBe('oker');
  });

  it('the colour from the link is kept when the work is saved', async () => {
    const w = await planner(oker);
    click(w, 'Volgende');
    const { loadDraft } = await load('plan-store.js');
    expect(loadDraft(w.localStorage)).toMatchObject({ project: 'muur-schilderen', color: 'oker' });
  });

  it('the colour from the link ends up in the klusplan', async () => {
    const w = await planner(oker);
    click(w, 'Volgende');
    click(w, 'Volgende');
    const radio = $(w, 'input[name="antwoord3"]');
    radio.checked = true;
    radio.dispatchEvent(new w.Event('change'));
    click(w, 'Volgende');
    const link = $(w, 'a[href="klusplan.html"].btn-primary');
    link.addEventListener('click', (e) => e.preventDefault());
    link.click();
    const { loadPlan } = await load('plan-store.js');
    expect(loadPlan(w.localStorage)).toMatchObject({ project: 'muur-schilderen', color: 'oker' });
  });

  it('an unknown colour in the link is ignored', async () => {
    const w = await planner('?project=muur-schilderen&kleur=regenboog');
    expect($(w, 'figure.room-panel').getAttribute('data-paint')).toBe('nachtblauw');
    click(w, 'Volgende');
    const { loadDraft } = await load('plan-store.js');
    expect(loadDraft(w.localStorage).color).toBeUndefined();
  });
});
