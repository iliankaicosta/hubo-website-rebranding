// Ronde 4, story 1, behaviour A: live room drawing next to the size fields (US-03.3, US-03.10, US-03.11).
// The paint roller and the Vlak / Met textuur switch are NOT covered here.
//
// Conventions (the build must follow these):
// - src/js/panel.js exports createRoomPanel. planner.js shows the panel in step 2, inside .planner-side,
//   before aside.planner-advisor. There is one figure.room-panel.
// - Inside the figure:
//   svg.room-drawing[role="img"][data-surface="muur"|"vloer"], aria-labelledby -> the id of .room-description;
//   rect[data-room-surface] with numeric width/height attributes in the ratio width : second size
//   (no rect, or the last valid one, while the input is invalid);
//   .room-area: visible area, one decimal with a comma ("12,0 m²", same format as step 4);
//   .room-description: text for screen readers, e.g. "Je muur is 4,00 m breed en 3,00 m hoog. Dat is 12,0 m²."
//   (floor: "Je vloer is 4,00 m breed en 3,00 m lang. ...").
// - planner-logic.js exports sizeLimitsText() -> "tussen 0,5 en 20 m", built from MIN_CM and MAX_CM.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const plannerPath = resolve(root, 'src/js/planner.js');
const logicPath = resolve(root, 'src/js/planner-logic.js');

async function open(project = 'muur-schilderen') {
  const search = '?project=' + project;
  const dom = new JSDOM(htmlOf('klusplanner.html'), { url: 'http://localhost/klusplanner.html' + search });
  const { initPlanner } = await import(/* @vite-ignore */ plannerPath);
  initPlanner({ document: dom.window.document, data, search });
  return dom.window;
}
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const btn = (w, name) => $$(w, 'button').find((b) => flat(b.textContent).toLowerCase() === name.toLowerCase());
const next = (w) => btn(w, 'Volgende').click();
function fire(w, id, value) {
  const el = w.document.getElementById(id);
  el.value = value;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
}
async function step2(project) {
  const w = await open(project);
  next(w);
  return w;
}
async function homeStep2() {
  const dom = new JSDOM(htmlOf('index.html'), { url: 'http://localhost/' });
  const w = dom.window;
  const { initHeroPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/hero-planner.js'));
  initHeroPlanner({ document: w.document, data });
  $(w, 'form.hero-planner textarea').value = 'ik wil mijn slaapkamermuur schilderen';
  $(w, 'form.hero-planner').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  next(w);
  return w;
}

const panel = (w) => {
  const figure = $(w, '.planner-side figure.room-panel');
  expect(figure, 'figure.room-panel in .planner-side').not.toBeNull();
  return figure;
};
const ratio = (w) => {
  const rect = panel(w).querySelector('svg.room-drawing rect[data-room-surface]');
  expect(rect, 'rect[data-room-surface] in svg.room-drawing').not.toBeNull();
  return Number(rect.getAttribute('width')) / Number(rect.getAttribute('height'));
};
const area = (w) => flat(panel(w).querySelector('.room-area')?.textContent);
const description = (w) => flat(panel(w).querySelector('.room-description')?.textContent);

describe.each([
  ['klusplanner.html', () => step2()],
  ['home hero', homeStep2],
])('live room drawing on %s', (_name, start) => {
  it('stands in the right column, above the advisor', async () => {
    const w = await start();
    expect($$(w, 'figure.room-panel').length).toBe(1);
    const advisor = $(w, '.planner-side aside.planner-advisor');
    expect(panel(w).compareDocumentPosition(advisor) & w.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('starts as a room of 4,00 by 3,00 m with 12,0 m²', async () => {
    const w = await start();
    expect(ratio(w)).toBeCloseTo(4 / 3, 2);
    expect(area(w)).toContain('12,0 m²');
  });

  it('becomes wider and shows more m² when the width slider goes from 4,00 to 5,00 m', async () => {
    const w = await start();
    fire(w, 'breedte-schuif', '500');
    expect(ratio(w)).toBeCloseTo(5 / 3, 2);
    expect(area(w)).toContain('15,0 m²');
  });
});

describe('the drawing follows the input (TC-03.3.a, TC-03.11.a)', () => {
  it('typing 5,00 as width changes the drawing and the m²', async () => {
    const w = await step2();
    fire(w, 'breedte', '5,00');
    expect(ratio(w)).toBeCloseTo(5 / 3, 2);
    expect(area(w)).toContain('15,0 m²');
  });

  it.each([
    ['typing', 'hoogte', '2,50'],
    ['sliding', 'hoogte-schuif', '250'],
  ])('%s the height changes the drawing and the m²', async (_how, id, value) => {
    const w = await step2();
    fire(w, id, value);
    expect(ratio(w)).toBeCloseTo(4 / 2.5, 2);
    expect(area(w)).toContain('10,0 m²');
  });

  it('a size above the slider range is drawn with its real proportions', async () => {
    const w = await step2();
    fire(w, 'breedte', '12');
    expect(ratio(w)).toBeCloseTo(4, 2);
    expect(area(w)).toContain('36,0 m²');
  });

  it('typing keeps the focus in the same text field', async () => {
    const w = await step2();
    const field = $(w, '#breedte');
    field.focus();
    fire(w, 'breedte', '5,00');
    expect(area(w)).toContain('15,0 m²');
    expect(field.isConnected).toBe(true);
    expect(w.document.activeElement).toBe(field);
  });

  it('sliding keeps the focus on the same slider', async () => {
    const w = await step2();
    const slider = $(w, '#breedte-schuif');
    slider.focus();
    fire(w, 'breedte-schuif', '500');
    expect(area(w)).toContain('15,0 m²');
    expect(slider.isConnected).toBe(true);
    expect(w.document.activeElement).toBe(slider);
  });

  it('coming back to step 2 shows the drawing of the sizes that were kept', async () => {
    const w = await step2();
    fire(w, 'breedte', '6,00');
    next(w);
    btn(w, 'Terug').click();
    expect(ratio(w)).toBeCloseTo(2, 2);
    expect(area(w)).toContain('18,0 m²');
  });

  it.each([
    ['muur-schilderen', 'muur'],
    ['badkamer-betegelen', 'muur'],
    ['rek-ophangen', 'muur'],
    ['laminaat-leggen', 'vloer'],
  ])('%s draws a %s', async (project, surface) => {
    const w = await step2(project);
    expect(panel(w).querySelector('svg.room-drawing')?.getAttribute('data-surface')).toBe(surface);
  });

  it('the drawing comes from the new module panel.js', async () => {
    const mod = await import(/* @vite-ignore */ resolve(root, 'src/js/panel.js'));
    expect(mod.createRoomPanel).toBeTypeOf('function');
  });
});

describe('text for screen readers (TC-03.3.b)', () => {
  it('the drawing is an image that is named by the description', async () => {
    const w = await step2();
    const svg = panel(w).querySelector('svg.room-drawing');
    expect(svg?.getAttribute('role')).toBe('img');
    const text = panel(w).querySelector('.room-description');
    expect(text?.id).toBeTruthy();
    expect(svg.getAttribute('aria-labelledby')).toBe(text.id);
  });

  it('a wall job names width, height and m²', async () => {
    const w = await step2();
    expect(description(w)).toMatch(/muur/i);
    expect(description(w)).toContain('4,00 m breed');
    expect(description(w)).toContain('3,00 m hoog');
    expect(description(w)).toContain('12,0 m²');
  });

  it('a floor job names width, length and m²', async () => {
    const w = await step2('laminaat-leggen');
    expect(description(w)).toMatch(/vloer/i);
    expect(description(w)).toContain('4,00 m breed');
    expect(description(w)).toContain('3,00 m lang');
    expect(description(w)).toContain('12,0 m²');
    expect(description(w)).not.toContain('hoog');
  });

  it('the description changes along with the sizes, with a comma and two decimals', async () => {
    const w = await step2();
    fire(w, 'breedte', '5.5');
    fire(w, 'hoogte', '2,45');
    expect(description(w)).toContain('5,50 m breed');
    expect(description(w)).toContain('2,45 m hoog');
  });
});

describe('invalid or empty input', () => {
  it.each(['', '   ', 'abc', '450', '0,49', '20,01', '5,'])('width %j does not put NaN or a broken size in the panel', async (bad) => {
    const w = await step2();
    panel(w);
    expect(() => fire(w, 'breedte', bad)).not.toThrow();
    const figure = panel(w);
    expect(figure.outerHTML).not.toMatch(/NaN|Infinity|undefined|\bnull\b/);
    const rect = figure.querySelector('rect[data-room-surface]');
    // Either the last valid drawing stays, or there is no surface at all.
    if (rect) expect(Number(rect.getAttribute('width')) / Number(rect.getAttribute('height'))).toBeCloseTo(4 / 3, 2);
    expect(description(w)).not.toBe('');
    expect(description(w)).not.toMatch(/(^|\D)0,00 m/);
  });

  it('after an invalid value, a valid one draws again', async () => {
    const w = await step2();
    fire(w, 'hoogte', '');
    fire(w, 'hoogte', '2,00');
    expect(ratio(w)).toBeCloseTo(2, 2);
    expect(area(w)).toContain('8,0 m²');
  });
});

describe('review point (a): the limits text comes from MIN_CM and MAX_CM', () => {
  afterEach(() => {
    vi.doUnmock(logicPath);
    vi.resetModules();
  });

  it('sizeLimitsText gives "tussen 0,5 en 20 m"', async () => {
    const { sizeLimitsText } = await import(/* @vite-ignore */ logicPath);
    expect(sizeLimitsText?.()).toBe('tussen 0,5 en 20 m');
  });

  it.each([
    ['an empty size', ''],
    ['a size out of range', '5'],
  ])('the error for %s follows other limits when the constants change', async (_case, value) => {
    const source = readFileSync(logicPath, 'utf8')
      .replace(/MIN_CM = 50;/, 'MIN_CM = 70;')
      .replace(/MAX_CM = 2000;/, 'MAX_CM = 1500;');
    const url = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
    const { validateDimensions } = await import(/* @vite-ignore */ url);
    expect(validateDimensions(value, 300, 'muur-schilderen').errors.width).toContain('tussen 0,7 en 15 m');
  });

  it('the explanation in step 2 uses sizeLimitsText', async () => {
    vi.resetModules();
    vi.doMock(logicPath, async (original) => ({ ...(await original()), sizeLimitsText: () => 'tussen X en Y m' }));
    const w = await step2();
    expect(flat($(w, 'main').textContent)).toContain('Vul ze in meter (m) in, tussen X en Y m.');
  });
});

describe('review point (b): keys on the slider leave a size above the slider range alone', () => {
  // jsdom has no native keyboard handling for range inputs, so we play the browser:
  // if the page does not cancel the key, the slider moves and fires "input".
  function press(w, id, key) {
    const slider = w.document.getElementById(id);
    const event = new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    if (!slider.dispatchEvent(event)) return;
    const moves = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -75, PageUp: 75, Home: -Infinity, End: Infinity };
    if (!(key in moves)) return;
    const before = Number(slider.value);
    const after = Math.min(Number(slider.max), Math.max(Number(slider.min), before + moves[key]));
    if (after !== before) fire(w, id, String(after));
  }

  it.each(['ArrowLeft', 'ArrowDown', 'PageDown', 'Home'])('%s does not change a typed width of 12 m', async (key) => {
    const w = await step2();
    fire(w, 'breedte', '12');
    press(w, 'breedte-schuif', key);
    expect($(w, '#breedte').value).toBe('12');
    expect($(w, '#breedte-schuif').getAttribute('aria-valuetext')).toBe('12,00 meter');
  });

  it('the same holds for the second size', async () => {
    const w = await step2();
    fire(w, 'hoogte', '8,01');
    press(w, 'hoogte-schuif', 'ArrowLeft');
    expect($(w, '#hoogte').value).toBe('8,01');
  });

  it('at exactly 8,00 m (inside the range) ArrowLeft still goes to 7,95', async () => {
    const w = await step2();
    fire(w, 'breedte', '8');
    press(w, 'breedte-schuif', 'ArrowLeft');
    expect($(w, '#breedte').value).toBe('7,95');
  });

  it('Tab is never blocked, also above the range (no keyboard trap)', async () => {
    const w = await step2();
    fire(w, 'breedte', '12');
    const event = new w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    expect($(w, '#breedte-schuif').dispatchEvent(event)).toBe(true);
  });
});

describe('review point (c): an emptied field', () => {
  it('the slider does not read the old value aloud, also not after going back and returning', async () => {
    const w = await step2();
    fire(w, 'breedte', '');
    expect($(w, '#breedte-schuif').getAttribute('aria-valuetext')).toBe('ongeldige waarde');
    btn(w, 'Terug').click();
    next(w);
    expect($(w, '#breedte').value).toBe('');
    expect($(w, '#breedte-schuif').getAttribute('aria-valuetext')).toBe('ongeldige waarde');
  });
});

describe('review point (d): changes are announced', () => {
  // A live region only announces changes if it was already on the page before the change.
  const choose = (w, level) => {
    const radio = $(w, `input[name="niveau"][value="${level}"]`);
    radio.checked = true;
    radio.dispatchEvent(new w.Event('change', { bubbles: true }));
  };

  it('the level note appears inside a polite live region that was already there', async () => {
    const w = await open('badkamer-betegelen');
    const before = $$(w, '[aria-live="polite"]');
    choose(w, 'Beginner');
    const region = $(w, '.level-note').closest('[aria-live="polite"]');
    expect(region, 'live region around .level-note').not.toBeNull();
    expect(before).toContain(region);
  });

  it('a new sentence in the advisor bubble appears inside a polite live region that was already there', async () => {
    const w = await open();
    const before = $$(w, '[aria-live="polite"]');
    choose(w, 'Gevorderd');
    const bubble = $(w, '.advisor-bubble');
    expect(flat(bubble.textContent)).toContain('Ik hou het kort');
    const region = bubble.closest('[aria-live="polite"]');
    expect(region, 'live region around .advisor-bubble').not.toBeNull();
    expect(before).toContain(region);
  });
});

describe('review point (e): the hashchange listener', () => {
  it('starting the planner again in the same page leaves one hashchange listener', async () => {
    const dom = new JSDOM(htmlOf('klusplanner.html'), { url: 'http://localhost/klusplanner.html' });
    const w = dom.window;
    const active = new Set();
    const { addEventListener: add, removeEventListener: remove } = w;
    w.addEventListener = function (type, fn, options) {
      if (type === 'hashchange') {
        active.add(fn);
        options?.signal?.addEventListener('abort', () => active.delete(fn));
      }
      return add.call(this, type, fn, options);
    };
    w.removeEventListener = function (type, fn, options) {
      if (type === 'hashchange') active.delete(fn);
      return remove.call(this, type, fn, options);
    };
    const { initPlanner } = await import(/* @vite-ignore */ plannerPath);
    initPlanner({ document: w.document, data });
    expect(active.size).toBe(1);
    initPlanner({ document: w.document, data });
    initPlanner({ document: w.document, data });
    expect(active.size).toBe(1);
  });
});
