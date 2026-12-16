// Ronde 4: the illustrated 3D room in step 2 (US-03.12).
//
// Conventions (the build must follow these):
// - figure.room-panel > .room-stage > ... .room-world[aria-hidden="true"] with [data-face] floor, back, left, right.
// - The measured face has [data-measured] (floor for laminaat-leggen, back otherwise).
// - Inline on .room-world: --wall-width / --wall-height (px) and --room-yaw (deg, -65..65).
// - figure.room-panel[data-paint] holds the colour id; figure.room-panel[data-scanning] while the demo scan runs.
import { describe, it, expect, vi, afterEach } from 'vitest';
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
const btn = (w, name) => {
  const b = $$(w, 'button').find((x) => (x.getAttribute('aria-label') || flat(x.textContent)) === name);
  expect(b, `button "${name}"`).toBeTruthy();
  return b;
};
const next = (w) => btn(w, 'Volgende').click();
const back = (w) => btn(w, 'Terug').click();
function fire(w, id, value) {
  const el = w.document.getElementById(id);
  el.value = value;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
}
async function step2(options) {
  const w = await open(options);
  next(w);
  return w;
}
async function homeStep2() {
  const w = new JSDOM(htmlOf('index.html'), { url: 'http://localhost/' }).window;
  const { initHeroPlanner } = await load('hero-planner.js');
  initHeroPlanner({ document: w.document, data });
  $(w, 'form.hero-planner textarea').value = 'ik wil mijn slaapkamermuur schilderen';
  $(w, 'form.hero-planner').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  next(w);
  return w;
}
const world = (w) => get(w, 'figure.room-panel .room-stage .room-world');

function expectRoom(w) {
  expect(world(w).getAttribute('aria-hidden')).toBe('true');
  for (const face of ['floor', 'back', 'left', 'right']) {
    expect(world(w).querySelectorAll(`[data-face="${face}"]`), face).toHaveLength(1);
  }
}

describe('the room is shown in 3D', () => {
  it.each(['muur-schilderen', 'laminaat-leggen', 'badkamer-betegelen', 'rek-ophangen'])('%s shows a floor and three walls', async (project) => {
    expectRoom(await step2({ project }));
  });

  it('the home hero shows the same room', async () => {
    expectRoom(await homeStep2());
  });

  it('the description of the room stays available for screen readers', async () => {
    const w = await step2();
    world(w);
    expect(get(w, '.room-description').closest('[aria-hidden="true"]')).toBeNull();
    expect(get(w, 'svg.room-drawing').getAttribute('aria-labelledby')).toBe(get(w, '.room-description').id);
  });

  it.each([
    ['muur-schilderen', 'back'],
    ['badkamer-betegelen', 'back'],
    ['rek-ophangen', 'back'],
    ['laminaat-leggen', 'floor'],
  ])('for %s the %s is the measured surface', async (project, face) => {
    const w = await step2({ project });
    expect([...world(w).querySelectorAll('[data-measured]')].map((f) => f.getAttribute('data-face'))).toEqual([face]);
  });
});

describe('the measured surface follows the sizes (TC-03.12.a)', () => {
  async function setup(project = 'muur-schilderen') {
    const size = { width: 400, height: 300 };
    const observers = [];
    const w = await step2({
      project,
      prepare(win) {
        const isStage = (el) => el.classList.contains('room-stage');
        const proto = win.HTMLElement.prototype;
        Object.defineProperty(proto, 'clientWidth', { configurable: true, get() { return isStage(this) ? size.width : 0; } });
        Object.defineProperty(proto, 'clientHeight', { configurable: true, get() { return isStage(this) ? size.height : 0; } });
        const rect = win.Element.prototype.getBoundingClientRect;
        win.Element.prototype.getBoundingClientRect = function () {
          return isStage(this) ? { x: 0, y: 0, top: 0, left: 0, right: size.width, bottom: size.height, ...size } : rect.call(this);
        };
        win.ResizeObserver = class {
          constructor(callback) { this.callback = callback; this.targets = new Set(); observers.push(this); }
          observe(target) { this.targets.add(target); }
          unobserve(target) { this.targets.delete(target); }
          disconnect() { this.targets.clear(); }
        };
      },
    });
    const resize = (to) => {
      Object.assign(size, to);
      for (const o of observers) {
        if (o.targets.size) o.callback([...o.targets].map((target) => ({ target, contentRect: { ...size } })), o);
      }
    };
    resize({});
    const px = (prop) => {
      const value = world(w).style.getPropertyValue(prop).trim();
      expect(value, prop).toMatch(/^[\d.]+px$/);
      return parseFloat(value);
    };
    return { w, resize, ratio: () => px('--wall-width') / px('--wall-height'), width: () => px('--wall-width') };
  }

  it('the back wall starts in the proportion 4,00 by 3,00', async () => {
    const t = await setup();
    expect(t.ratio()).toBeCloseTo(4 / 3, 2);
  });

  it('typing another width changes the back wall right away', async () => {
    const t = await setup();
    fire(t.w, 'breedte', '6,00');
    expect(t.ratio()).toBeCloseTo(2, 2);
  });

  it('moving the height slider changes the back wall too', async () => {
    const t = await setup();
    fire(t.w, 'hoogte-schuif', '250');
    expect(t.ratio()).toBeCloseTo(4 / 2.5, 2);
  });

  it('for laminate the floor follows width and length', async () => {
    const t = await setup('laminaat-leggen');
    fire(t.w, 'lengte', '5,00');
    expect(t.ratio()).toBeCloseTo(4 / 5, 2);
  });

  it('an invalid width keeps the last valid wall', async () => {
    const t = await setup();
    fire(t.w, 'breedte', '6,00');
    fire(t.w, 'breedte', 'abc');
    expect(t.ratio()).toBeCloseTo(2, 2);
  });

  it('the wall is fitted again when the panel changes size', async () => {
    const t = await setup();
    fire(t.w, 'breedte', '8,00');
    const before = t.width();
    t.resize({ width: 200, height: 150 });
    expect(t.width()).toBeLessThan(before);
    expect(t.width()).toBeLessThanOrEqual(200);
    expect(t.ratio()).toBeCloseTo(8 / 3, 2);
  });
});

describe('the paint in the room', () => {
  it('the paint layer with lanes and roller is on the back wall', async () => {
    const w = await step2();
    const layer = get(w, '.room-world [data-face="back"] .room-paint');
    expect(layer.querySelectorAll('.paint-wall > .paint-lane')).toHaveLength(5);
    expect(layer.querySelectorAll(':scope > .paint-roller')).toHaveLength(1);
  });

  it('changing the sizes leaves the paint on the wall in place', async () => {
    const w = await step2();
    const layer = get(w, '.room-world [data-face="back"] .room-paint');
    const observer = new w.MutationObserver(() => {});
    observer.observe(w.document.body, { childList: true, subtree: true });
    fire(w, 'breedte', '6,00');
    fire(w, 'hoogte', '2,40');
    const removed = observer.takeRecords().flatMap((r) => [...r.removedNodes]);
    observer.disconnect();
    expect(removed.some((node) => node === layer || node.contains(layer))).toBe(false);
  });

  it('the style switch and the pause button keep working, outside the hidden room', async () => {
    const w = await step2();
    world(w);
    const flatChoice = btn(w, 'Vlak');
    const pause = btn(w, 'Animatie pauzeren');
    expect(flatChoice.closest('.room-world')).toBeNull();
    expect(pause.closest('.room-world')).toBeNull();
    flatChoice.click();
    pause.click();
    const figure = get(w, 'figure.room-panel');
    expect(figure.getAttribute('data-style')).toBe('vlak');
    expect(figure.hasAttribute('data-paused')).toBe(true);
  });
});

describe('turning the room (TC-03.12.b)', () => {
  const yaw = (w) => {
    const value = world(w).style.getPropertyValue('--room-yaw').trim();
    expect(value, '--room-yaw').toMatch(/^-?[\d.]+deg$/);
    return parseFloat(value);
  };
  function pointer(w, type, clientX) {
    const event = new w.MouseEvent(type, { bubbles: true, cancelable: true, clientX, button: 0, buttons: type === 'pointerup' ? 0 : 1 });
    Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } });
    get(w, '.room-stage').dispatchEvent(event);
  }
  const drag = (w, dx) => {
    pointer(w, 'pointerdown', 200);
    pointer(w, 'pointermove', 200 + dx);
    pointer(w, 'pointerup', 200 + dx);
  };

  it.each(['Draai naar links', 'Draai naar rechts'])('"%s" is a real button that screen readers can reach', async (name) => {
    const w = await step2();
    const b = btn(w, name);
    expect(b.getAttribute('type')).toBe('button');
    expect(b.closest('[aria-hidden="true"]')).toBeNull();
  });

  it('"Draai naar links" and "Draai naar rechts" turn in opposite directions, in equal steps', async () => {
    const w = await step2();
    const start = yaw(w);
    btn(w, 'Draai naar links').click();
    const left = yaw(w);
    expect(left).not.toBe(start);
    btn(w, 'Draai naar rechts').click();
    expect(yaw(w)).toBeCloseTo(start, 5);
    btn(w, 'Draai naar rechts').click();
    expect(yaw(w) - start).toBeCloseTo(start - left, 5);
  });

  it('the buttons stop at 65 degrees on both sides', async () => {
    const w = await step2();
    for (let i = 0; i < 200; i += 1) btn(w, 'Draai naar links').click();
    const left = yaw(w);
    for (let i = 0; i < 400; i += 1) btn(w, 'Draai naar rechts').click();
    expect([left, yaw(w)].sort((a, b) => a - b)).toEqual([-65, 65]);
  });

  it('dragging left or right turns the room in opposite directions', async () => {
    const one = await step2();
    const start = yaw(one);
    drag(one, 20);
    const other = await step2();
    drag(other, -20);
    expect((yaw(one) - start) * (yaw(other) - start)).toBeLessThan(0);
  });

  it('dragging far stops at 65 degrees on both sides', async () => {
    const w = await step2();
    drag(w, 100000);
    const one = yaw(w);
    drag(w, -200000);
    expect([one, yaw(w)].sort((a, b) => a - b)).toEqual([-65, 65]);
  });

  it('moving the pointer without pressing, or after letting go, does not turn the room', async () => {
    const w = await step2();
    const start = yaw(w);
    pointer(w, 'pointermove', 400);
    expect(yaw(w)).toBe(start);
    drag(w, 20);
    const released = yaw(w);
    pointer(w, 'pointermove', 500);
    expect(yaw(w)).toBe(released);
  });
});

describe('scanning the room (TC-03.12.c, TC-03.12.e)', () => {
  afterEach(() => vi.useRealTimers());

  async function start({ project = 'muur-schilderen', reduce = false } = {}) {
    vi.useFakeTimers();
    const w = await step2({
      project,
      prepare(win) {
        // Route the timers of the page to the fake clock.
        Object.assign(win, {
          setTimeout: (...a) => setTimeout(...a),
          clearTimeout: (id) => clearTimeout(id),
          setInterval: (...a) => setInterval(...a),
          clearInterval: (id) => clearInterval(id),
          requestAnimationFrame: (fn) => setTimeout(() => fn(Date.now()), 16),
          cancelAnimationFrame: (id) => clearTimeout(id),
          matchMedia: (query) => ({
            media: query,
            matches: reduce && /prefers-reduced-motion:\s*reduce/.test(query),
            addEventListener() {},
            removeEventListener() {},
            addListener() {},
            removeListener() {},
          }),
        });
      },
    });
    return w;
  }
  const scan = (w) => btn(w, 'Scan mijn kamer (demo)').click();
  const figure = (w) => get(w, 'figure.room-panel');
  const wait = (ms) => vi.advanceTimersByTimeAsync(ms);
  const sizes = (w, second = 'hoogte') => [$(w, '#breedte').value, $(w, `#${second}`).value];

  it('while scanning the room is marked as scanning and the button is disabled', async () => {
    const w = await start();
    scan(w);
    expect(figure(w).hasAttribute('data-scanning')).toBe(true);
    expect(btn(w, 'Scan mijn kamer (demo)').disabled).toBe(true);
  });

  it('the progress is announced in a status message', async () => {
    const w = await start();
    scan(w);
    await wait(300);
    const messages = $$(w, '[role="status"]').filter((el) => !el.closest('[aria-hidden="true"]')).map((el) => flat(el.textContent));
    expect(messages.join(' ')).toMatch(/scan|muren|maten|loop/i);
  });

  it('the scan is finished within 10 seconds and the button works again', async () => {
    const w = await start();
    scan(w);
    await wait(10000);
    expect(figure(w).hasAttribute('data-scanning')).toBe(false);
    const again = $$(w, 'button').find((b) => /^Scan/.test(flat(b.textContent)));
    expect(again?.disabled).toBe(false);
  });

  it.each([
    ['muur-schilderen', 'hoogte', '2,60', '10,9 m²'],
    ['badkamer-betegelen', 'hoogte', '2,60', '10,9 m²'],
    ['rek-ophangen', 'hoogte', '2,60', '10,9 m²'],
    ['laminaat-leggen', 'lengte', '3,50', '14,7 m²'],
  ])('after the scan %s shows 4,20 by %s in fields, sliders, caption and area', async (project, second, value, area) => {
    const w = await start({ project });
    scan(w);
    await wait(10000);
    expect(sizes(w, second)).toEqual(['4,20', value]);
    expect($(w, '#breedte-schuif').value).toBe('420');
    expect($(w, `#${second}-schuif`).value).toBe(value.replace(',', ''));
    expect(flat($(w, '.room-size').textContent)).toBe(`4,20 × ${value} m`);
    expect(flat($(w, '.room-area').textContent)).toBe(area);
  });

  it('the status says that these are example sizes', async () => {
    const w = await start();
    scan(w);
    await wait(10000);
    expect($$(w, '[role="status"]').map((el) => flat(el.textContent)).join(' ')).toMatch(/voorbeeldmaten/i);
  });

  it('with reduced motion the example sizes are there right away, without scanning', async () => {
    const w = await start({ reduce: true });
    scan(w);
    expect(figure(w).hasAttribute('data-scanning')).toBe(false);
    expect(sizes(w)).toEqual(['4,20', '2,60']);
  });

  it.each([
    ['Terug', back, next],
    ['Volgende', next, back],
  ])('leaving with %s during the scan does not change the sizes later', async (_name, leave, comeBack) => {
    const w = await start();
    scan(w);
    await wait(500);
    leave(w);
    await wait(15000);
    comeBack(w);
    expect(sizes(w)).toEqual(['4,00', '3,00']);
    expect(figure(w).hasAttribute('data-scanning')).toBe(false);
    expect(btn(w, 'Scan mijn kamer (demo)').disabled).toBe(false);
  });
});

const COLORS = ['Nachtblauw', 'Salie', 'Terracotta', 'Oker', 'Poederroze'];
const colorButton = (w, name) => {
  const b = get(w, 'figure.room-panel .paint-colors').querySelector(`button[aria-label="${name}"]`);
  expect(b, `colour button "${name}"`).not.toBeNull();
  return b;
};
const colorState = (w) => [
  get(w, 'figure.room-panel').getAttribute('data-paint'),
  COLORS.filter((name) => colorButton(w, name).getAttribute('aria-pressed') === 'true'),
];

describe('choosing the paint colour', () => {
  it('there are five colour buttons in a group, outside the hidden room', async () => {
    const w = await step2();
    const group = get(w, 'figure.room-panel .paint-colors');
    expect(group.getAttribute('role')).toBe('group');
    expect(group.closest('[aria-hidden="true"]')).toBeNull();
    expect([...group.querySelectorAll('button[type="button"]')].map((b) => b.getAttribute('aria-label'))).toEqual(COLORS);
  });

  it('Nachtblauw is chosen at the start', async () => {
    expect(colorState(await step2())).toEqual(['nachtblauw', ['Nachtblauw']]);
  });

  it.each(COLORS)('choosing %s paints the room in that colour', async (name) => {
    const w = await step2();
    colorButton(w, name).click();
    expect(colorState(w)).toEqual([name.toLowerCase(), [name]]);
  });

  it.each(['laminaat-leggen', 'badkamer-betegelen', 'rek-ophangen'])('%s has no colour choice', async (project) => {
    const w = await step2({ project });
    world(w);
    expect($(w, '.paint-colors')).toBeNull();
  });

  it('the colour stays after Volgende and Terug', async () => {
    const w = await step2();
    colorButton(w, 'Salie').click();
    next(w);
    back(w);
    expect(colorState(w)).toEqual(['salie', ['Salie']]);
  });
});

describe('the colour is saved', () => {
  const plan = { project: 'muur-schilderen', width: 500, height: 260, answer3: 'Een muur met oude verf', answer4: 'Zijdeglans', level: 'Beginner' };
  const memory = () => new JSDOM('', { url: 'http://localhost/' }).window.localStorage;

  it.each([
    ['plan', 'savePlan', 'loadPlan', plan],
    ['draft', 'saveDraft', 'loadDraft', { ...plan, step: 2 }],
  ])('a %s keeps a known colour', async (_what, save, read, value) => {
    const store = await load('plan-store.js');
    const storage = memory();
    store[save](storage, { ...value, color: 'salie' });
    expect(store[read](storage)?.color).toBe('salie');
  });

  it.each([
    ['plan', 'savePlan', 'loadPlan', plan, 'regenboog'],
    ['plan', 'savePlan', 'loadPlan', plan, 42],
    ['draft', 'saveDraft', 'loadDraft', { ...plan, step: 2 }, 'regenboog'],
  ])('a %s with colour %s still loads, without that colour', async (_what, save, read, value, color) => {
    const store = await load('plan-store.js');
    const storage = memory();
    store[save](storage, { ...value, color });
    const loaded = store[read](storage);
    expect(loaded).toEqual(value);
    expect(loaded).not.toHaveProperty('color');
  });

  it('the planner puts the chosen colour in the draft', async () => {
    const w = await step2();
    colorButton(w, 'Oker').click();
    next(w);
    const { loadDraft } = await load('plan-store.js');
    expect(loadDraft(w.localStorage)?.color).toBe('oker');
  });

  it('the planner puts the chosen colour in the klusplan', async () => {
    const w = await step2();
    colorButton(w, 'Terracotta').click();
    next(w);
    const radio = get(w, 'input[name="antwoord3"]');
    radio.checked = true;
    radio.dispatchEvent(new w.Event('change', { bubbles: true }));
    next(w);
    const link = get(w, '.planner a.btn-primary');
    link.addEventListener('click', (event) => event.preventDefault());
    link.click();
    const { loadPlan } = await load('plan-store.js');
    expect(loadPlan(w.localStorage)?.color).toBe('terracotta');
  });

  it.each([
    ['?hervat=muur-schilderen', 'hubo-draft:gast', { ...plan, step: 2, color: 'salie' }],
    ['?wijzig=1', 'hubo-plan:gast', { ...plan, color: 'salie' }],
  ])('%s opens the room in the saved colour', async (search, key, saved) => {
    const w = await open({ search, prepare: (win) => win.localStorage.setItem(key, JSON.stringify(saved)) });
    next(w);
    expect(colorState(w)).toEqual(['salie', ['Salie']]);
  });
});

describe('the end result in Mijn klusplan (TC-03.12.d)', () => {
  async function klusplan(color) {
    const w = new JSDOM(htmlOf('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
    w.localStorage.setItem('hubo-plan:gast', JSON.stringify({ project: 'muur-schilderen', width: 500, height: 260, color }));
    const { initKlusplan } = await load('klusplan.js');
    await initKlusplan({ document: w.document, data, storage: w.localStorage });
    return w;
  }

  it.each(['salie', 'poederroze'])('shows the same 3D room with the wall in %s', async (color) => {
    const w = await klusplan(color);
    expectRoom(w);
    const figure = get(w, 'figure.room-panel[data-final]');
    expect(figure.getAttribute('data-paint')).toBe(color);
    expect(figure.querySelector('.room-world [data-face="back"] .room-paint')).not.toBeNull();
  });

  it('has no scan button, colour buttons or turn buttons', async () => {
    const w = await klusplan('salie');
    const figure = get(w, 'figure.room-panel[data-final]');
    expect(figure.querySelector('.room-world')).not.toBeNull();
    expect(figure.querySelectorAll('button, .paint-colors')).toHaveLength(0);
    expect(flat(w.document.body.textContent)).not.toContain('Scan mijn kamer');
  });
});

describe('the stylesheet', () => {
  const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rootBlock = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';

  it('every paint colour comes from its own token in :root', () => {
    const tokens = COLORS.map((name) => {
      const id = name.toLowerCase();
      const rule = new RegExp(`\\[data-paint=["']?${id}["']?\\][^{]*\\{[^}]*--color-product-paint:\\s*var\\((--[\\w-]+)\\)`).exec(css);
      expect(rule, `--color-product-paint for ${id}`).not.toBeNull();
      expect(rootBlock, rule[1]).toMatch(new RegExp(`${rule[1]}\\s*:`));
      return rule[1];
    });
    expect(new Set(tokens).size).toBe(5);
  });

  it('with reduced motion the scan animation is off', () => {
    const scanRules = (text) => [...text.matchAll(/([^{}]*scan[^{}]*)\{([^{}]*)\}/g)].map((m) => m[2]);
    expect(scanRules(css).some((body) => /animation(-name)?:(?!\s*none)/.test(body)), 'a scan animation exists').toBe(true);
    const reduced = [...css.matchAll(/@media[^{]*prefers-reduced-motion:\s*reduce[^{]*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)].map((m) => m[1]).join('\n');
    expect(scanRules(reduced).some((body) => /animation:\s*none/.test(body)), 'animation: none for the scan under reduced motion').toBe(true);
  });
});
