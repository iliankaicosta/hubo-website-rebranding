// Ronde 4, story 1, behaviour B: paint roller and the Vlak / Met textuur switch (US-03.10).
//
// Conventions (the build must follow these):
// - Only for muur-schilderen, inside figure.room-panel > .room-stage:
//   div.room-paint[aria-hidden="true"] with exactly five .paint-lane (left to right) and one .paint-roller;
//   the roller contains .roller-drum, .roller-stem (steel) and .roller-handle (black).
// - The switch is .paint-switch inside figure.room-panel (outside .room-paint and outside the aria-hidden caption):
//   two button[type="button"] "Vlak" and "Met textuur" with aria-pressed.
// - figure.room-panel[data-style="textuur"|"vlak"], default "textuur".
// - For other jobs .room-paint and .paint-switch are not in the document.
// - Size changes never detach or replace .room-paint (re-inserting a node restarts its CSS animation).
// - Animations: literal 6s, infinite, with easing. Every lane has its own @keyframes that goes from
//   clip-path inset(0 0 100% 0) to inset(0 0 0 0), one lane after the other. The roller @keyframes use
//   translate(X%, ...) with X = 0, 100, 200, 300, 400 (the roller is one lane wide).
// - Texture is a gradient in background(-image) on .paint-lane itself, only under data-style="textuur".
// - Tokens in :root: --color-product-paint (lanes), --color-product-steel (stem); the handle uses --color-black.
// - Below 56.25em (900px) the drawing comes before .planner-main visually (for example .planner-side
//   display: contents and .room-panel order: -1); from 56.25em it stays in the right column, above the advisor.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));

async function open(project = 'muur-schilderen') {
  const search = '?project=' + project;
  const dom = new JSDOM(htmlOf('klusplanner.html'), { url: 'http://localhost/klusplanner.html' + search });
  const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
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
  const w = new JSDOM(htmlOf('index.html'), { url: 'http://localhost/' }).window;
  const { initHeroPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/hero-planner.js'));
  initHeroPlanner({ document: w.document, data });
  $(w, 'form.hero-planner textarea').value = 'ik wil mijn slaapkamermuur schilderen';
  $(w, 'form.hero-planner').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  next(w);
  return w;
}

function get(w, sel) {
  const node = $(w, sel);
  expect(node, sel).not.toBeNull();
  return node;
}
const paint = (w) => get(w, 'figure.room-panel .room-stage .room-paint');
const lanes = (w) => {
  const found = [...paint(w).querySelectorAll('.paint-lane')];
  expect(found.length, 'number of .paint-lane').toBe(5);
  return found;
};
const roller = (w) => get(w, '.room-paint .paint-roller');
const choice = (w, name) => {
  const b = [...get(w, 'figure.room-panel .paint-switch').querySelectorAll('button')].find((x) => flat(x.textContent) === name);
  expect(b, `button "${name}" in .paint-switch`).toBeTruthy();
  return b;
};

// --- A tiny CSS reader: enough to resolve which declarations apply to an element in the rendered page. ---
function blocks(css) {
  const out = [];
  let i = 0;
  while (i < css.length) {
    const openAt = css.indexOf('{', i);
    if (openAt < 0) break;
    let depth = 1;
    let j = openAt + 1;
    for (; j < css.length && depth; j += 1) depth += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0;
    out.push({ head: css.slice(i, openAt).trim(), body: css.slice(openAt + 1, j - 1) });
    i = j;
  }
  return out;
}
const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const top = blocks(css);
const keyframes = new Map(
  top
    .filter((b) => b.head.startsWith('@keyframes'))
    .map((b) => [b.head.replace('@keyframes', '').trim(), blocks(b.body)])
);

function mediaApplies(head, { desktop, reduce }) {
  if (/prefers-reduced-motion:\s*reduce/.test(head)) return reduce;
  if (/prefers-reduced-motion:\s*no-preference/.test(head)) return !reduce;
  const min = /min-width:\s*([\d.]+)(em|px)/.exec(head);
  if (min) return (desktop ? 1280 : 390) >= Number(min[1]) * (min[2] === 'em' ? 16 : 1);
  return false;
}
function specificity(selector) {
  const count = (re) => (selector.match(re) ?? []).length;
  return count(/#[\w-]+/g) * 10000 + count(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) * 100 + count(/(^|[\s>+~])[a-z][\w-]*/g);
}
function styleOf(el, env = {}) {
  const found = [];
  const walk = (list) => {
    for (const b of list) {
      if (b.head.startsWith('@media')) {
        if (mediaApplies(b.head, env)) walk(blocks(b.body));
      } else if (!b.head.startsWith('@')) {
        const matching = b.head.split(',').filter((s) => {
          try { return el.matches(s.trim()); } catch { return false; }
        });
        if (!matching.length) continue;
        const spec = Math.max(...matching.map((s) => specificity(s.trim())));
        for (const decl of b.body.split(';')) {
          const at = decl.indexOf(':');
          if (at < 0) continue;
          const raw = decl.slice(at + 1).trim();
          found.push({ prop: decl.slice(0, at).trim(), value: raw.replace(/\s*!important$/, ''), rank: (/!important$/.test(raw) ? 1e6 : 0) + spec });
        }
      }
    }
  };
  walk(top);
  found.sort((a, b) => a.rank - b.rank); // stable: source order breaks ties
  return Object.fromEntries(found.map((d) => [d.prop, d.value]));
}
const animationText = (style) =>
  ['animation', 'animation-name', 'animation-duration', 'animation-iteration-count', 'animation-timing-function']
    .map((p) => style[p] ?? '')
    .join(' ');
function keyframesFor(el) {
  const words = animationText(styleOf(el)).split(/[\s,]+/);
  const name = words.find((word) => keyframes.has(word));
  expect(name, `@keyframes used by .${el.className}`).toBeTruthy();
  return { name, frames: keyframes.get(name) };
}
const percents = (head) => head.split(',').map((k) => (k.trim() === 'from' ? 0 : k.trim() === 'to' ? 100 : parseFloat(k)));

describe.each([
  ['klusplanner.html', () => step2()],
  ['home hero', homeStep2],
])('paint animation on %s (TC-03.10.a)', (_name, start) => {
  it('a wall painting job shows a paint layer with five lanes and one roller', async () => {
    const w = await start();
    expect(lanes(w)).toHaveLength(5);
    expect(paint(w).querySelectorAll('.paint-roller')).toHaveLength(1);
  });

  it('a wall painting job shows the switch with Vlak and Met textuur', async () => {
    const w = await start();
    choice(w, 'Vlak');
    choice(w, 'Met textuur');
  });
});

describe('the animation belongs to the job (TC-03.10.a)', () => {
  it('the roller has a drum, a stem and a handle', async () => {
    const w = await step2();
    for (const part of ['.roller-drum', '.roller-stem', '.roller-handle']) expect(roller(w).querySelector(part), part).not.toBeNull();
  });

  it.each(['laminaat-leggen', 'badkamer-betegelen', 'rek-ophangen'])('changing the job to %s takes the roller and the switch away', async (project) => {
    const w = await step2();
    roller(w);
    choice(w, 'Vlak');
    btn(w, 'Terug').click();
    const select = get(w, '#project');
    select.value = project;
    select.dispatchEvent(new w.Event('change', { bubbles: true }));
    next(w);
    get(w, 'figure.room-panel');
    expect($(w, '.room-paint')).toBeNull();
    expect($(w, '.paint-roller')).toBeNull();
    expect($(w, '.paint-switch')).toBeNull();
  });
});

describe('the roller animation', () => {
  it('every lane runs a 6 second loop', async () => {
    const w = await step2();
    for (const lane of lanes(w)) {
      const text = animationText(styleOf(lane));
      expect(text).toMatch(/(^|\s)6s\b/);
      expect(text).toMatch(/\binfinite\b/);
    }
  });

  it('the roller runs a 6 second loop', async () => {
    const w = await step2();
    const text = animationText(styleOf(roller(w)));
    expect(text).toMatch(/(^|\s)6s\b/);
    expect(text).toMatch(/\binfinite\b/);
  });

  it('every lane is painted from top to bottom', async () => {
    const w = await step2();
    for (const lane of lanes(w)) {
      const { frames } = keyframesFor(lane);
      const at = (re) => frames.filter((f) => re.test(f.body)).flatMap((f) => percents(f.head));
      const empty = at(/clip-path:\s*inset\(0(px)? 0(px)? 100% 0(px)?\)/);
      const full = at(/clip-path:\s*inset\(0(px)?( 0(px)?)*\)/);
      expect(empty.length).toBeGreaterThan(0);
      expect(full.length).toBeGreaterThan(0);
      expect(Math.min(...empty)).toBeLessThan(Math.min(...full));
    }
  });

  it('the lanes are finished one after the other, from left to right', async () => {
    const w = await step2();
    const done = lanes(w).map((lane) =>
      Math.min(...keyframesFor(lane).frames.filter((f) => /clip-path:\s*inset\(0(px)?( 0(px)?)*\)/.test(f.body)).flatMap((f) => percents(f.head)))
    );
    expect(done.every(Number.isFinite)).toBe(true);
    for (let i = 1; i < 5; i += 1) expect(done[i]).toBeGreaterThan(done[i - 1]);
  });

  it('the roller moves over all five lanes, each time one lane to the right', async () => {
    const w = await step2();
    const steps = keyframesFor(roller(w)).frames
      .flatMap((f) => {
        const x = /translate(?:X)?\(\s*(-?[\d.]+)/.exec(f.body);
        return x ? percents(f.head).map((p) => [p, Number(x[1])]) : [];
      })
      .sort((a, b) => a[0] - b[0])
      .map(([, x]) => x)
      // The loop may end by jumping back to the first lane.
      .filter((x, i, all) => i === 0 || x !== all[i - 1]);
    expect(steps.slice(0, 5)).toEqual([0, 100, 200, 300, 400]);
  });

  it('the movement has easing instead of a constant speed', async () => {
    const w = await step2();
    const el = roller(w);
    const all = animationText(styleOf(el)) + keyframesFor(el).frames.map((f) => f.body).join(' ');
    expect(all).toMatch(/cubic-bezier\(|\bease(-in-out)?\b/);
  });
});

describe('switch Vlak / Met textuur (TC-03.10.c)', () => {
  const state = (w) => [
    get(w, 'figure.room-panel').getAttribute('data-style'),
    choice(w, 'Vlak').getAttribute('aria-pressed'),
    choice(w, 'Met textuur').getAttribute('aria-pressed'),
  ];

  it('the choices are real buttons in a named group', async () => {
    const w = await step2();
    for (const name of ['Vlak', 'Met textuur']) expect(choice(w, name).getAttribute('type')).toBe('button');
    const group = get(w, '.paint-switch');
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label') || group.getAttribute('aria-labelledby')).toBeTruthy();
    expect(group.closest('[aria-hidden="true"]')).toBeNull();
  });

  it('starts with texture', async () => {
    const w = await step2();
    expect(state(w)).toEqual(['textuur', 'false', 'true']);
  });

  it('clicking Vlak switches to flat', async () => {
    const w = await step2();
    choice(w, 'Vlak').click();
    expect(state(w)).toEqual(['vlak', 'true', 'false']);
  });

  it('clicking Met textuur switches back', async () => {
    const w = await step2();
    choice(w, 'Vlak').click();
    choice(w, 'Met textuur').click();
    expect(state(w)).toEqual(['textuur', 'false', 'true']);
  });

  it('with texture the paint has a texture', async () => {
    const w = await step2();
    for (const lane of lanes(w)) {
      const s = styleOf(lane);
      expect(`${s.background ?? ''} ${s['background-image'] ?? ''}`).toMatch(/gradient\(/);
    }
  });

  it('on Vlak the paint has no texture', async () => {
    const w = await step2();
    choice(w, 'Vlak').click();
    for (const lane of lanes(w)) {
      const s = styleOf(lane);
      expect(`${s.background ?? ''} ${s['background-image'] ?? ''}`).not.toMatch(/gradient\(|url\(/);
    }
  });

  it('the choice stays when the sizes change', async () => {
    const w = await step2();
    choice(w, 'Vlak').click();
    fire(w, 'breedte', '5,00');
    fire(w, 'hoogte-schuif', '250');
    expect(state(w)).toEqual(['vlak', 'true', 'false']);
  });

  it('the choice stays after going to the next step and back', async () => {
    const w = await step2();
    choice(w, 'Vlak').click();
    next(w);
    btn(w, 'Terug').click();
    expect(state(w)).toEqual(['vlak', 'true', 'false']);
  });
});

describe('changing sizes does not restart the paint', () => {
  it.each([
    ['typing a width', [['breedte', '5,00']]],
    ['moving the height slider', [['hoogte-schuif', '250']]],
    ['an invalid width followed by a valid one', [['breedte', ''], ['breedte', '6,00']]],
  ])('%s keeps the same paint layer in place', async (_case, inputs) => {
    const w = await step2();
    const layer = paint(w);
    const moving = [layer, roller(w), ...lanes(w)];
    const observer = new w.MutationObserver(() => {});
    observer.observe(w.document.body, { childList: true, subtree: true });
    for (const [id, value] of inputs) fire(w, id, value);
    const removed = observer.takeRecords().flatMap((r) => [...r.removedNodes]);
    observer.disconnect();
    expect(removed.some((node) => moving.some((m) => node === m || node.contains(m))), 'paint was detached').toBe(false);
    expect(paint(w)).toBe(layer);
    expect(roller(w)).toBe(moving[1]);
  });
});

describe('reduced motion (TC-03.10.b, TC-03.3.c)', () => {
  const env = { reduce: true };

  it('no animation runs on the lanes or the roller', async () => {
    const w = await step2();
    for (const el of [...lanes(w), roller(w)]) expect(styleOf(el, env).animation).toBe('none');
  });

  it('the wall is shown completely painted', async () => {
    const w = await step2();
    for (const lane of lanes(w)) {
      const s = styleOf(lane, env);
      expect(s['clip-path'] ?? 'none').toMatch(/^(none|inset\(0(px)?( 0(px)?)*\))$/);
      expect(s.display).not.toBe('none');
      expect(s.opacity ?? '1').toBe('1');
    }
  });

  it('the roller is not shown', async () => {
    const w = await step2();
    expect(styleOf(roller(w), env).display).toBe('none');
  });
});

describe('decoration and tokens', () => {
  it('the paint layer with the roller is hidden from screen readers', async () => {
    const w = await step2();
    expect(paint(w).getAttribute('aria-hidden')).toBe('true');
    expect(paint(w).querySelectorAll('a, button, input, [tabindex]')).toHaveLength(0);
  });

  it('the text explanation of the wall stays available for screen readers', async () => {
    const w = await step2();
    paint(w);
    const text = get(w, '.room-description');
    expect(text.closest('[aria-hidden="true"]')).toBeNull();
    expect(flat(text.textContent)).toBe('Je muur is 4,00 m breed en 3,00 m hoog. Dat is 12,0 m².');
  });

  const rootBlock = top.find((b) => b.head === ':root')?.body ?? '';

  it('the paint color is a product color token in :root', async () => {
    expect(rootBlock).toMatch(/--color-product-paint\s*:/);
    const w = await step2();
    for (const lane of lanes(w)) {
      const s = styleOf(lane);
      expect(`${s.background ?? ''} ${s['background-color'] ?? ''}`).toContain('var(--color-product-paint');
    }
  });

  it('the stem of the roller is steel, from a token in :root', async () => {
    expect(rootBlock).toMatch(/--color-product-steel\s*:/);
    const w = await step2();
    const s = styleOf(get(w, '.roller-stem'));
    expect(`${s.background ?? ''} ${s['background-color'] ?? ''}`).toContain('var(--color-product-steel');
  });

  it('the handle of the roller is black', async () => {
    const w = await step2();
    const s = styleOf(get(w, '.roller-handle'));
    expect(`${s.background ?? ''} ${s['background-color'] ?? ''}`).toContain('var(--color-black)');
  });
});

describe('the drawing while sliding on a phone', () => {
  const order = (style) => Number(style.order ?? 0);
  // With display: contents the children of the side column become items of .planner-columns themselves.
  const visualOrder = (w, sel, env) => {
    const side = styleOf(get(w, '.planner-side'), env);
    return side.display === 'contents' ? order(styleOf(get(w, sel), env)) : order(side);
  };

  it('stands above the size fields below 900px, and on desktop stays right, above the advisor', async () => {
    const w = await step2();
    const main = get(w, '.planner-main');
    const phone = {};
    expect(styleOf(get(w, '.planner-columns'), phone)['flex-direction']).toBe('column');
    expect(visualOrder(w, 'figure.room-panel', phone), 'drawing before .planner-main on a phone').toBeLessThan(order(styleOf(main, phone)));
    expect(visualOrder(w, 'aside.planner-advisor', phone), 'advisor stays below on a phone').toBeGreaterThanOrEqual(order(styleOf(main, phone)));

    const desktop = { desktop: true };
    const side = styleOf(get(w, '.planner-side'), desktop);
    expect(styleOf(get(w, '.planner-columns'), desktop)['flex-direction']).toBe('row');
    expect(side.display).toBe('flex');
    expect(side['flex-direction']).toBe('column');
    expect(order(side)).toBeGreaterThanOrEqual(order(styleOf(main, desktop)));
    expect(order(styleOf(get(w, 'figure.room-panel'), desktop))).toBeLessThanOrEqual(order(styleOf(get(w, 'aside.planner-advisor'), desktop)));

    btn(w, 'Terug').click();
    expect(visualOrder(w, 'aside.planner-advisor', phone), 'advisor stays below the question in step 1').toBeGreaterThanOrEqual(order(styleOf(get(w, '.planner-main'), phone)));
  });
});

// The painted wall has the proportions of the real wall.
// Changed: US-03.12. The paint lives in the back face of the 3D room, so the fitted size is that of the wall itself.
// Conventions (the build must follow these):
// - .room-paint fills the back face; .paint-wall fills it, the lanes and the roller stay inside its coordinates.
// - panel.js fits that face inside .room-stage and sets --wall-width and --wall-height in px, inline on .room-world.
// - The stage is measured with clientWidth/clientHeight (or getBoundingClientRect), on every valid size change and
//   whenever window.ResizeObserver reports a new stage size. No container query units.
describe('the painted wall has the proportions of the entered sizes', () => {
  async function setup(stage = { width: 400, height: 300 }) {
    const size = { ...stage };
    const observers = [];
    const dom = new JSDOM(htmlOf('klusplanner.html'), { url: 'http://localhost/klusplanner.html?project=muur-schilderen' });
    const w = dom.window;
    const proto = w.HTMLElement.prototype;
    const isStage = (el) => el.classList.contains('room-stage');
    Object.defineProperty(proto, 'clientWidth', { configurable: true, get() { return isStage(this) ? size.width : 0; } });
    Object.defineProperty(proto, 'clientHeight', { configurable: true, get() { return isStage(this) ? size.height : 0; } });
    const rect = w.Element.prototype.getBoundingClientRect;
    w.Element.prototype.getBoundingClientRect = function () {
      return isStage(this) ? { x: 0, y: 0, top: 0, left: 0, right: size.width, bottom: size.height, ...size } : rect.call(this);
    };
    w.ResizeObserver = class {
      constructor(callback) { this.callback = callback; this.targets = new Set(); observers.push(this); }
      observe(target) { this.targets.add(target); }
      unobserve(target) { this.targets.delete(target); }
      disconnect() { this.targets.clear(); }
    };
    const resize = (next) => {
      Object.assign(size, next);
      for (const o of observers) {
        if (o.targets.size) o.callback([...o.targets].map((target) => ({ target, contentRect: { ...size } })), o);
      }
    };
    const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
    initPlanner({ document: w.document, data, search: '?project=muur-schilderen' });
    next(w);
    resize({}); // a real ResizeObserver reports once after the first layout
    // Changed: US-03.12 (was --paint-width / --paint-height on .room-paint or an ancestor).
    const px = (prop) => {
      const value = get(w, '.room-world').style.getPropertyValue(prop).trim();
      expect(value, prop).toMatch(/^[\d.]+px$/);
      return parseFloat(value);
    };
    const wall = () => ({ width: px('--wall-width'), height: px('--wall-height') });
    const enter = (width, height) => {
      fire(w, 'breedte', width);
      fire(w, 'hoogte', height);
    };
    return { w, size, resize, wall, enter };
  }

  function expectFits(box, stage, ratio) {
    expect(box.width / box.height / ratio, 'width : height').toBeCloseTo(1, 1);
    expect(box.width).toBeGreaterThan(0);
    expect(box.height).toBeGreaterThan(0);
    expect(box.width, 'no overflow in width').toBeLessThanOrEqual(stage.width);
    // Changed: US-03.12. In 3D the wall shares the stage with floor and side walls: no minimum fill, no handle margin.
    expect(box.height, 'no overflow in height').toBeLessThanOrEqual(stage.height);
  }

  it.each([
    ['4,00', '3,00', 4 / 3],
    ['2,00', '4,00', 0.5],
    ['8,00', '0,50', 16],
    ['0,50', '8,00', 1 / 16],
    ['20,00', '0,50', 40],
    ['0,50', '20,00', 1 / 40],
  ])('a wall of %s by %s m is drawn in that proportion, inside the panel', async (width, height, ratio) => {
    const t = await setup();
    t.enter(width, height);
    expectFits(t.wall(), t.size, ratio);
  });

  it('making the wall wider from 4,00 to 5,00 m changes the painted wall right away', async () => {
    const t = await setup();
    t.enter('4,00', '3,00');
    const before = t.wall();
    fire(t.w, 'breedte', '5,00');
    const after = t.wall();
    expect(after.width / after.height).toBeGreaterThan(before.width / before.height);
    expectFits(after, t.size, 5 / 3);
  });

  it.each(['', 'abc'])('an invalid width "%s" keeps the last valid painted wall', async (invalid) => {
    const t = await setup();
    t.enter('5,00', '2,50');
    const valid = t.wall();
    fire(t.w, 'breedte', invalid);
    expect(t.wall()).toEqual(valid);
    expectFits(t.wall(), t.size, 2);
  });

  it('the painted wall is fitted again when the panel changes size', async () => {
    const t = await setup();
    t.enter('8,00', '2,00');
    t.resize({ width: 280, height: 260 });
    expectFits(t.wall(), t.size, 4);
  });

  it('the painted wall changes shape without remounting the animation', async () => {
    const t = await setup();
    t.enter('4,00', '3,00');
    const layer = paint(t.w);
    const moving = [layer, roller(t.w), ...lanes(t.w)];
    const observer = new t.w.MutationObserver(() => {});
    observer.observe(t.w.document.body, { childList: true, subtree: true });
    t.enter('2,00', '4,00');
    const removed = observer.takeRecords().flatMap((r) => [...r.removedNodes]);
    observer.disconnect();
    expectFits(t.wall(), t.size, 0.5);
    expect(removed.some((node) => moving.some((m) => node === m || node.contains(m))), 'paint was detached').toBe(false);
    expect(paint(t.w)).toBe(layer);
  });

  it('the stylesheet gives the paint layer the fitted width and height', async () => {
    const w = await step2();
    const s = styleOf(paint(w));
    // Changed: US-03.12. The paint layer fills the back face, which has the fitted size.
    const fills = (value, prop) => value === '100%' || (value ?? '').includes(`var(--wall-${prop}`);
    const inset = /^0(px)?$/.test(s.inset ?? '');
    expect(fills(s.width, 'width') || (inset && (s.width ?? 'auto') === 'auto'), 'width').toBe(true);
    expect(fills(s.height, 'height') || (inset && (s.height ?? 'auto') === 'auto'), 'height').toBe(true);
  });

  it('wall surface, lanes and roller are sized relative to that paint layer', async () => {
    const w = await step2();
    expect(styleOf(get(w, '.room-paint > .paint-wall')).inset).toMatch(/^0(px)?$/);
    for (const lane of lanes(w)) {
      expect(lane.parentElement.matches('.paint-wall')).toBe(true);
      expect(styleOf(lane).width).toMatch(/%$/);
    }
    expect(roller(w).parentElement).toBe(paint(w));
    expect(styleOf(roller(w)).width).toMatch(/%$/);
    expect(styleOf(roller(w)).height).toBe('100%');
  });

  it('the stylesheet does not use container query units', () => {
    expect(css).not.toMatch(/[\d.](cqw|cqh|cqi|cqb|cqmin|cqmax)\b|container-type/);
  });
});
