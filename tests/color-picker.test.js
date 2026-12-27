// Ronde 6, blok C: a pop-up with many paint colours (feedback Ilian 2026-12-18, point 2).
//
// Conventions (the build must follow these):
// - paint-colors.js keeps PAINT_COLORS and adds PAINT_PALETTE: [{ id, name, code, hex }], at least 24 colours,
//   including the five quick choices (same ids). isPaintColor accepts every palette id; paintHex(id) gives the hex or null.
// - Next to the five buttons in .paint-colors sits button.paint-more "Alle kleuren" (aria-haspopup="dialog", aria-expanded).
//   It opens div.paint-dialog[role="dialog"][aria-modal="true"] (aria-labelledby a heading "Kies je kleur"), with a
//   button "Sluiten" and a scrollable ul.paint-list with one button per colour (name, code, .paint-chip swatch).
// - Choosing applies the colour, calls onColor, closes the dialog and puts the focus back on button.paint-more.
//   Escape, "Sluiten" and a click on .paint-backdrop close it too (and return the focus).
// - A colour that is not a quick choice: figure.room-panel gets data-paint=<id> and inline --color-product-paint: <hex>.
//   A quick choice has no inline style (it uses the tokens in styles.css).
// - The dialog only exists for muur-schilderen and never in the final image.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));

async function open({ project = 'muur-schilderen', search = '?project=' + project, prepare = () => {} } = {}) {
  const w = new JSDOM(htmlOf('klusplanner.html'), { url: 'http://localhost/klusplanner.html' + search }).window;
  prepare(w);
  const { initPlanner } = await load('planner.js');
  initPlanner({ document: w.document, data, search });
  return w;
}
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const get = (w, sel) => {
  const node = $(w, sel);
  expect(node, sel).not.toBeNull();
  return node;
};
const next = (w) => $$(w, 'button').find((b) => flat(b.textContent) === 'Volgende').click();
async function step2(options) {
  const w = await open(options);
  next(w);
  return w;
}

const QUICK = ['nachtblauw', 'salie', 'terracotta', 'oker', 'poederroze'];
const palette = async () => (await load('paint-colors.js')).PAINT_PALETTE;
const extra = async () => (await palette()).filter((c) => !QUICK.includes(c.id))[3];

const more = (w) => get(w, 'figure.room-panel .paint-colors button.paint-more');
const dialog = (w) => get(w, '.paint-dialog');
const isOpen = (w) => {
  const d = $(w, '.paint-dialog');
  return Boolean(d) && !d.hidden && d.getAttribute('aria-hidden') !== 'true';
};
const listButton = (w, color) => {
  const found = $$(w, '.paint-dialog .paint-list button').find((b) => flat(b.textContent).includes(color.code));
  expect(found, `list button for ${color.code}`).toBeTruthy();
  return found;
};
const figure = (w) => get(w, 'figure.room-panel');
const key = (w, name) => w.document.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: name, bubbles: true }));
const quickPressed = (w) => $$(w, 'figure.room-panel .paint-colors button[data-paint]').filter((b) => b.getAttribute('aria-pressed') === 'true');

describe('the colour palette (data)', () => {
  it('has at least 24 colours with a name, a code and a hex value', async () => {
    const list = await palette();
    expect(list.length).toBeGreaterThanOrEqual(24);
    for (const c of list) {
      expect(c.name.trim(), 'name').not.toBe('');
      expect(c.code.trim(), 'code').not.toBe('');
      expect(c.hex).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('gives every colour its own id and its own code', async () => {
    const list = await palette();
    expect(new Set(list.map((c) => c.id)).size).toBe(list.length);
    expect(new Set(list.map((c) => c.code)).size).toBe(list.length);
  });

  it('keeps the five quick choices, in the same order, and includes them in the palette', async () => {
    const { PAINT_COLORS } = await load('paint-colors.js');
    expect(PAINT_COLORS.map(([id]) => id)).toEqual(QUICK);
    const ids = (await palette()).map((c) => c.id);
    for (const id of QUICK) expect(ids).toContain(id);
  });

  it('accepts every palette id as a colour and gives its hex value', async () => {
    const { isPaintColor, paintHex } = await load('paint-colors.js');
    for (const c of await palette()) {
      expect(isPaintColor(c.id), c.id).toBe(true);
      expect(paintHex(c.id)).toBe(c.hex);
    }
    expect(isPaintColor('regenboog')).toBe(false);
    expect(paintHex('regenboog')).toBeNull();
  });
});

describe('opening and closing the colour dialog', () => {
  it('shows an "Alle kleuren" button next to the five colours that announces a dialog', async () => {
    const w = await step2();
    const b = more(w);
    expect(flat(b.textContent)).toBe('Alle kleuren');
    expect(b.getAttribute('aria-haspopup')).toBe('dialog');
    expect(b.getAttribute('aria-expanded')).toBe('false');
    expect(isOpen(w)).toBe(false);
  });

  it('opens a modal dialog with a heading, a close button and a list of at least 24 colours', async () => {
    const w = await step2();
    more(w).click();
    const d = dialog(w);
    expect(d.getAttribute('role')).toBe('dialog');
    expect(d.getAttribute('aria-modal')).toBe('true');
    const heading = w.document.getElementById(d.getAttribute('aria-labelledby'));
    expect(flat(heading?.textContent)).toBe('Kies je kleur');
    expect($$(w, '.paint-dialog button').some((b) => flat(b.textContent) === 'Sluiten')).toBe(true);
    expect(d.querySelectorAll('ul.paint-list button').length).toBeGreaterThanOrEqual(24);
    expect(more(w).getAttribute('aria-expanded')).toBe('true');
  });

  it('shows the name, the code and a swatch of every colour', async () => {
    const w = await step2();
    more(w).click();
    for (const c of await palette()) {
      const b = listButton(w, c);
      expect(flat(b.textContent)).toContain(c.name);
      expect(b.querySelector('.paint-chip'), `swatch of ${c.name}`).not.toBeNull();
    }
  });

  it('marks the current colour in the list as pressed', async () => {
    const w = await step2();
    w.document.getElementById('breedte').dispatchEvent(new w.Event('input', { bubbles: true })); // the example room has its own colour
    more(w).click();
    const pressed = $$(w, '.paint-dialog .paint-list button[aria-pressed="true"]');
    expect(pressed).toHaveLength(1);
    expect(flat(pressed[0].textContent)).toContain('Nachtblauw');
  });

  it('moves the focus into the dialog when it opens', async () => {
    const w = await step2();
    more(w).click();
    expect(dialog(w).contains(w.document.activeElement)).toBe(true);
  });

  it.each([
    ['Escape', (w) => key(w, 'Escape')],
    ['the Sluiten button', (w) => $$(w, '.paint-dialog button').find((b) => flat(b.textContent) === 'Sluiten').click()],
    ['a click on the background', (w) => get(w, '.paint-backdrop').click()],
  ])('closes with %s and gives the focus back to "Alle kleuren"', async (_name, close) => {
    const w = await step2();
    more(w).click();
    close(w);
    expect(isOpen(w)).toBe(false);
    expect(more(w).getAttribute('aria-expanded')).toBe('false');
    expect(w.document.activeElement).toBe(more(w));
  });
});

describe('choosing a colour from the dialog', () => {
  it('paints the room in that colour with the hex value as inline style and closes the dialog', async () => {
    const w = await step2();
    const color = await extra();
    more(w).click();
    listButton(w, color).click();
    expect(figure(w).getAttribute('data-paint')).toBe(color.id);
    expect(figure(w).style.getPropertyValue('--color-product-paint').trim().toLowerCase()).toBe(color.hex.toLowerCase());
    expect(isOpen(w)).toBe(false);
    expect(w.document.activeElement).toBe(more(w));
  });

  it('leaves none of the five quick choices pressed', async () => {
    const w = await step2();
    more(w).click();
    listButton(w, await extra()).click();
    expect(quickPressed(w)).toHaveLength(0);
  });

  it('shows the chosen colour as pressed when the dialog opens again', async () => {
    const w = await step2();
    const color = await extra();
    more(w).click();
    listButton(w, color).click();
    more(w).click();
    expect($$(w, '.paint-dialog .paint-list button[aria-pressed="true"]').map((b) => flat(b.textContent)).join('|')).toContain(color.code);
  });

  it('a quick choice afterwards takes the inline style away again', async () => {
    const w = await step2();
    more(w).click();
    listButton(w, await extra()).click();
    get(w, 'figure.room-panel .paint-colors button[aria-label="Salie"]').click();
    expect(figure(w).getAttribute('data-paint')).toBe('salie');
    expect(figure(w).style.getPropertyValue('--color-product-paint')).toBe('');
    expect(quickPressed(w)).toHaveLength(1);
  });

  it('the colour stays after Volgende and Terug', async () => {
    const w = await step2();
    const color = await extra();
    more(w).click();
    listButton(w, color).click();
    next(w);
    $$(w, 'button').find((b) => flat(b.textContent) === 'Terug').click();
    expect(figure(w).getAttribute('data-paint')).toBe(color.id);
    expect(figure(w).style.getPropertyValue('--color-product-paint').trim().toLowerCase()).toBe(color.hex.toLowerCase());
  });

  it.each(['laminaat-leggen', 'badkamer-betegelen', 'rek-ophangen'])('%s has no colour dialog', async (project) => {
    const w = await step2({ project });
    expect($(w, 'button.paint-more')).toBeNull();
    expect($(w, '.paint-dialog')).toBeNull();
  });
});

describe('the palette colour is saved and shared', () => {
  const plan = { project: 'muur-schilderen', width: 500, height: 260, answer3: 'Een muur met oude verf', answer4: 'Zijdeglans', level: 'Beginner' };
  const memory = () => new JSDOM('', { url: 'http://localhost/' }).window.localStorage;

  it.each([
    ['plan', 'savePlan', 'loadPlan', plan],
    ['draft', 'saveDraft', 'loadDraft', { ...plan, step: 2 }],
  ])('a %s keeps a palette colour', async (_what, save, read, value) => {
    const store = await load('plan-store.js');
    const color = await extra();
    const storage = memory();
    store[save](storage, { ...value, color: color.id });
    expect(store[read](storage)?.color).toBe(color.id);
  });

  it('the planner puts a palette colour in the draft', async () => {
    const w = await step2();
    const color = await extra();
    more(w).click();
    listButton(w, color).click();
    next(w);
    const { loadDraft } = await load('plan-store.js');
    expect(loadDraft(w.localStorage)?.color).toBe(color.id);
  });

  it('?kleur=<palette id> opens the planner in that colour', async () => {
    const color = await extra();
    const w = await step2({ search: `?project=muur-schilderen&kleur=${color.id}` });
    expect(figure(w).getAttribute('data-paint')).toBe(color.id);
    expect(figure(w).style.getPropertyValue('--color-product-paint').trim().toLowerCase()).toBe(color.hex.toLowerCase());
  });

  it('the end result in Mijn klusplan shows the palette colour, without a dialog', async () => {
    const color = await extra();
    const w = new JSDOM(htmlOf('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
    w.localStorage.setItem('hubo-plan:gast', JSON.stringify({ ...plan, color: color.id }));
    const { initKlusplan } = await load('klusplan.js');
    await initKlusplan({ document: w.document, data, storage: w.localStorage });
    const final = get(w, 'figure.room-panel[data-final]');
    expect(final.getAttribute('data-paint')).toBe(color.id);
    expect(final.style.getPropertyValue('--color-product-paint').trim().toLowerCase()).toBe(color.hex.toLowerCase());
    expect($(w, '.paint-dialog')).toBeNull();
    expect($(w, 'button.paint-more')).toBeNull();
  });
});

describe('the stylesheet for the colour dialog', () => {
  const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const outsideRoot = css.replace(/:root\s*\{[^}]*\}/, '');
  const rulesFor = (selector) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, head]) => head.split(',').some((s) => s.trim().includes(selector)));

  it('lets the list scroll', () => {
    const body = rulesFor('.paint-dialog').map(([, , b]) => b).join(';');
    expect(body).toMatch(/overflow(-y)?\s*:\s*(auto|scroll)/);
  });

  it('pins the dialog to the bottom on a phone as a bottom sheet of at most 80% of the screen', () => {
    const phone = /@media[^{]*max-width:\s*47\.99em[^{]*\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g;
    const inPhone = [...css.matchAll(phone)].map(([, body]) => body).join('\n');
    const rule = /\.paint-dialog[^{,]*\{([^}]*)\}/.exec(inPhone)?.[1] ?? '';
    expect(rule).toMatch(/position\s*:\s*fixed/);
    expect(rule).toMatch(/bottom: var\(--sheet-gap\)/);
    const max = /max-height\s*:\s*(\d+)dvh/.exec(rule) ?? /max-height\s*:\s*(\d+)dvh/.exec(rulesFor('.paint-dialog').map(([, , b]) => b).join(';'));
    expect(max, 'max-height in dvh').not.toBeNull();
    expect(Number(max[1])).toBeLessThanOrEqual(80);
  });

  it('gives the colour buttons and the "Alle kleuren" button a comfortable touch size', () => {
    const height = (selector) => rulesFor(selector).map(([, , b]) => /min-height\s*:\s*(\d+)px/.exec(b)?.[1]).filter(Boolean).map(Number);
    expect(Math.max(0, ...height('.paint-list button'))).toBeGreaterThanOrEqual(48);
    expect(Math.max(0, ...height('.paint-more'))).toBeGreaterThanOrEqual(44);
  });

  it('keeps hex colours in :root and does not load anything over http://', () => {
    expect(outsideRoot).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toContain('http://');
  });
});
