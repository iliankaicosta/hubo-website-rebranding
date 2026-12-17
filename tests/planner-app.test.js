// US-03.13: the klusplanner page as a full-screen app (room, panel with the step, rail with the steps).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js', f));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');

async function planner({ search = '?project=muur-schilderen', app = true } = {}) {
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  w.document.body.classList.toggle('planner-app', app);
  const { initPlanner } = await load('planner.js');
  initPlanner({ document: w.document, data, search });
  return w;
}

const $ = (w, selector) => w.document.querySelector(selector);
const click = (w, text) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === text).click();
const rail = (w, step) => $(w, `.planner-rail button[data-step="${step}"]`);
function type(w, id, value) {
  const input = $(w, `#${id}`);
  input.value = value;
  input.dispatchEvent(new w.Event('input'));
}
function answer3(w) {
  const radio = $(w, 'input[name="antwoord3"]');
  radio.checked = true;
  radio.dispatchEvent(new w.Event('change'));
  return radio.value;
}
async function atStep(step) {
  const w = await planner();
  if (step >= 2) click(w, 'Volgende');
  if (step >= 3) click(w, 'Volgende');
  if (step >= 4) {
    answer3(w);
    click(w, 'Volgende');
  }
  return w;
}

describe('TC-03.13.a: the room is in view in every step', () => {
  it.each([1, 2, 3, 4])('shows the 3D room on the stage in step %i', async (step) => {
    const w = await atStep(step);
    expect($(w, '.planner .planner-stage figure.room-panel .room-world')).not.toBeNull();
  });

  it('keeps the same room when going to other steps', async () => {
    const w = await planner();
    const room = $(w, '.planner-stage figure.room-panel');
    expect(room).not.toBeNull();
    click(w, 'Volgende');
    click(w, 'Volgende');
    expect($(w, '.planner-stage figure.room-panel')).toBe(room);
  });

  it('shows an example room of 4 by 3 meter before any size is given', async () => {
    const w = await planner();
    expect($(w, '.planner-stage .room-size')?.textContent).toBe('4,00 × 3,00 m');
    expect(rail(w, 3)?.disabled).toBe(true);
  });

  it('offers the scan button only in the sizes step', async () => {
    const w = await planner();
    const scan = () => $(w, '.planner-stage .room-panel .room-scan');
    expect(scan()).not.toBeNull();
    expect(scan().closest('[hidden]')).not.toBeNull();
    click(w, 'Volgende');
    expect(scan().closest('[hidden]')).toBeNull();
    click(w, 'Volgende');
    expect(scan().closest('[hidden]')).not.toBeNull();
  });

  it('shows the question, the buttons and the adviser in the panel next to the room', async () => {
    const w = await planner();
    for (const part of ['.planner-main h2', '.planner-main select#project', '.planner-main .planner-nav', '.planner-advisor']) {
      expect($(w, `.planner-panel ${part}`), part).not.toBeNull();
    }
  });
});

describe('TC-03.13.b: the step rail', () => {
  it('shows four steps with short names', async () => {
    const w = await planner();
    const buttons = [...w.document.querySelectorAll('nav.planner-rail[aria-label="Stappen"] button[data-step]')];
    expect(buttons.map((b) => b.dataset.step)).toEqual(['1', '2', '3', '4']);
    expect(buttons[0].textContent).toContain('Klus');
    expect(buttons[1].textContent).toContain('Maten');
    for (const b of buttons.slice(2)) {
      expect(b.textContent.trim()).not.toBe('');
      expect(b.textContent.trim().length).toBeLessThanOrEqual(25);
    }
  });

  it('marks only the current step', async () => {
    const w = await atStep(2);
    const current = [...w.document.querySelectorAll('.planner-rail [aria-current="step"]')];
    expect(current.map((b) => b.dataset.step)).toEqual(['2']);
  });

  it('keeps step 3 closed in step 1 without sizes', async () => {
    const w = await planner();
    expect(rail(w, 2)?.disabled).toBe(false);
    expect(rail(w, 3)?.disabled).toBe(true);
    expect(rail(w, 4)?.disabled).toBe(true);
  });

  it('opens step 3 as soon as valid sizes are typed, and closes it for invalid ones', async () => {
    const w = await atStep(2);
    expect(rail(w, 3)).not.toBeNull();
    type(w, 'breedte', 'abc');
    expect(rail(w, 3).disabled).toBe(true);
    type(w, 'breedte', '5,50');
    expect(rail(w, 3).disabled).toBe(false);
  });

  it('goes to a reachable step when it is clicked', async () => {
    const w = await planner();
    expect(rail(w, 2)).not.toBeNull();
    rail(w, 2).click();
    expect(w.location.hash).toBe('#stap-2');
    expect($(w, '.planner-panel #breedte')).not.toBeNull();
  });
});

describe('TC-03.13.c: the total price', () => {
  const total = (width, height) =>
    load('planner-logic.js').then((m) => `€ ${m.buildMaterials('muur-schilderen', width, height, data).total.toFixed(2).replace('.', ',')}`);

  it('is hidden as long as no job is chosen', async () => {
    const w = await planner({ search: '' });
    expect($(w, '.planner-stage .planner-price')?.hidden).toBe(true);
  });

  it('is hidden as long as no sizes are given', async () => {
    const w = await planner();
    expect($(w, '.planner-stage .planner-price')?.hidden).toBe(true);
  });

  it('shows the total of the material list, marked as example price', async () => {
    const w = await atStep(2);
    const price = $(w, '.planner-stage .planner-price');
    expect(price?.hidden).toBe(false);
    expect(price.textContent).toContain(await total(400, 300));
    expect(price.textContent.toLowerCase()).toContain('voorbeeldprijs');
  });

  it('changes while a size is typed', async () => {
    const before = await total(400, 300);
    const after = await total(2000, 300);
    expect(after).not.toBe(before);
    const w = await atStep(2);
    type(w, 'breedte', '20');
    expect($(w, '.planner-price')?.textContent).toContain(after);
  });

  it('disappears while a size is invalid', async () => {
    const w = await atStep(2);
    type(w, 'breedte', 'abc');
    expect($(w, '.planner-price')?.hidden).toBe(true);
  });
});

describe('TC-03.13.d: top view and 3D', () => {
  const view = (w, id) => $(w, `.planner-view button[data-view="${id}"]`);

  it('starts in 3D', async () => {
    const w = await planner();
    expect(view(w, '3d')?.getAttribute('aria-pressed')).toBe('true');
    expect(view(w, '2d')?.getAttribute('aria-pressed')).toBe('false');
    expect($(w, '.room-panel[data-top]')).toBeNull();
  });

  it('shows the room from above after the top view button, and in 3D again after the 3D button', async () => {
    const w = await planner();
    expect(view(w, '2d')).not.toBeNull();
    view(w, '2d').click();
    expect($(w, '.room-panel').hasAttribute('data-top')).toBe(true);
    expect(view(w, '2d').getAttribute('aria-pressed')).toBe('true');
    expect(view(w, '3d').getAttribute('aria-pressed')).toBe('false');
    view(w, '3d').click();
    expect($(w, '.room-panel').hasAttribute('data-top')).toBe(false);
    expect(view(w, '3d').getAttribute('aria-pressed')).toBe('true');
  });
});

describe('TC-03.13.e: saving', () => {
  it('keeps the job and the answers as a draft', async () => {
    const w = await atStep(3);
    const { loadDraft } = await load('plan-store.js');
    const chosen = answer3(w);
    expect(loadDraft(w.localStorage)?.answer3).toBe('');
    expect($(w, 'button.planner-save')?.textContent.trim()).toBe('Opslaan');
    $(w, 'button.planner-save').click();
    expect(loadDraft(w.localStorage)).toMatchObject({ project: 'muur-schilderen', width: 400, height: 300, answer3: chosen });
  });

  it('confirms that the work is saved', async () => {
    const w = await atStep(3);
    expect($(w, '.planner-saved[role="status"]')).not.toBeNull();
    $(w, 'button.planner-save').click();
    expect($(w, '.planner-saved[role="status"]').textContent).toContain('Bewaard');
  });

  it('asks to choose a job first when there is none', async () => {
    const w = await planner({ search: '' });
    expect($(w, 'button.planner-save')).not.toBeNull();
    $(w, 'button.planner-save').click();
    const message = $(w, '.planner-saved[role="status"]').textContent;
    expect(message).toMatch(/eerst/i);
    expect(message).toMatch(/klus/i);
    expect(message).not.toContain('Bewaard');
  });
});

describe('TC-03.13.f: only the klusplanner page changes', () => {
  const appParts = '.planner-stage, .planner-panel, .planner-rail, .planner-price, .planner-view, .planner-save';

  it('leaves the planner in the home hero as it was, even on a page with the app class', async () => {
    const w = new JSDOM(read('index.html'), { url: 'http://localhost/' }).window;
    w.document.body.classList.add('planner-app');
    const container = w.document.body.appendChild(w.document.createElement('div'));
    const { initPlanner } = await load('planner.js');
    initPlanner({ document: w.document, data, search: '?project=muur-schilderen', container });
    expect(container.querySelector('.planner .planner-columns')).not.toBeNull();
    expect(container.querySelector(appParts)).toBeNull();
  });

  it('builds none of the app screen on a page without the app class', async () => {
    const w = await planner({ app: false });
    expect($(w, '.planner .planner-columns')).not.toBeNull();
    expect($(w, appParts)).toBeNull();
    expect($(w, '.room-panel')).toBeNull();
  });
});

describe('the klusplanner page', () => {
  const page = new JSDOM(read('klusplanner.html')).window.document;

  it('is marked as the planner app', () => {
    expect(page.body.classList.contains('planner-app')).toBe(true);
  });

  it('keeps the logo to the home page and the profile switch in the header', () => {
    expect(page.querySelector('header a.logo-link[href="./"] img[alt="HUBO"]')).not.toBeNull();
    expect(page.querySelector('header .profile-menu')).not.toBeNull();
  });

  it('fills the screen with a grid', () => {
    const rule = css.match(/(?:^|})\s*\.planner-app \.planner\s*{([^}]*)}/)?.[1] ?? '';
    expect(rule).toMatch(/position:\s*fixed/);
    expect(rule).toMatch(/display:\s*grid/);
  });

  it('has its own layout for phones and tablets', () => {
    const blocks = css.split('@media (max-width: 899px)').slice(1);
    expect(blocks.some((b) => b.split('@media')[0].includes('.planner-app .planner'))).toBe(true);
  });
});
