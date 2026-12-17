// Ronde 5, story 3 (rest of US-03.10): planks for laminate, tiles for the bathroom wall.
//
// Conventions (the build must follow these):
// - laminaat-leggen: div.room-planks[aria-hidden="true"], child of the floor face, with >= 5 .plank-row of >= 2 .plank.
// - badkamer-betegelen: div.room-tiles[aria-hidden="true"], child of the back face, with >= 5 .tile-row of >= 4 .tile.
// - Every row is animated by CSS: literal 6s, infinite, with easing. Rows start one after the other, either with their
//   own @keyframes (longer hidden plateau in the block that holds 0%) or with a literal animation-delay in seconds.
// - The top of the floor face is the back of the room.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));

async function step2(project) {
  const search = '?project=' + project;
  const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html' + search }).window;
  (await load('planner.js')).initPlanner({ document: w.document, data, search });
  next(w);
  return w;
}
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const btn = (w, name) => $$(w, 'button').find((b) => b.textContent.trim() === name);
const next = (w) => btn(w, 'Volgende').click();
function get(w, sel) {
  const node = $(w, sel);
  expect(node, sel).not.toBeNull();
  return node;
}
function fire(w, id, value) {
  const el = w.document.getElementById(id);
  el.value = value;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
}
function changeJob(w, project) {
  btn(w, 'Terug').click();
  const select = get(w, '#project');
  select.value = project;
  select.dispatchEvent(new w.Event('change', { bubbles: true }));
  next(w);
}

// --- The same tiny CSS reader as in planner-paint.test.js. ---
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
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const top = blocks(css);
const keyframes = new Map(
  top.filter((b) => b.head.startsWith('@keyframes')).map((b) => [b.head.replace('@keyframes', '').trim(), blocks(b.body)])
);
function mediaApplies(head, { reduce }) {
  if (/prefers-reduced-motion:\s*reduce/.test(head)) return reduce;
  if (/prefers-reduced-motion:\s*no-preference/.test(head)) return !reduce;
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
  found.sort((a, b) => a.rank - b.rank);
  return Object.fromEntries(found.map((d) => [d.prop, d.value]));
}
const animationText = (style) =>
  ['animation', 'animation-name', 'animation-duration', 'animation-iteration-count', 'animation-timing-function']
    .map((p) => style[p] ?? '')
    .join(' ');
function keyframesFor(el) {
  const name = animationText(styleOf(el)).split(/[\s,]+/).find((word) => keyframes.has(word));
  expect(name, `@keyframes used by .${el.className}`).toBeTruthy();
  return keyframes.get(name);
}
const percents = (head) => head.split(',').map((k) => (k.trim() === 'from' ? 0 : k.trim() === 'to' ? 100 : parseFloat(k)));
function startOf(row) {
  const style = styleOf(row);
  const times = [...(style.animation ?? '').matchAll(/(?:^|\s)(-?[\d.]+)(ms|s)\b/g)];
  const raw = style['animation-delay'] ?? (times[1] ? times[1][1] + times[1][2] : '0s');
  const delay = parseFloat(raw) / (/ms$/.test(raw) ? 1000 : 1);
  const first = keyframesFor(row).find((f) => percents(f.head).includes(0));
  expect(first, 'keyframe at 0%').toBeTruthy();
  return delay + (6 * Math.max(...percents(first.head))) / 100;
}
function expectShownStill(el, env = {}) {
  const s = styleOf(el, env);
  expect(s.animation ?? 'none', el.className).toBe('none');
  expect(s['clip-path'] ?? 'none', el.className).toMatch(/^(none|inset\(0(px)?( 0(px)?)*\))$/);
  expect(s.opacity ?? '1', el.className).toBe('1');
  expect(s.display, el.className).not.toBe('none');
  expect(s.visibility, el.className).not.toBe('hidden');
}

const jobs = [
  { project: 'laminaat-leggen', tc: 'TC-03.10.d', what: 'planks', face: 'floor', layer: '.room-planks', row: '.plank-row', piece: '.plank', perRow: 2, frontFirst: false, order: 'from back to front' },
  { project: 'badkamer-betegelen', tc: 'TC-03.10.e', what: 'tiles', face: 'back', layer: '.room-tiles', row: '.tile-row', piece: '.tile', perRow: 4, frontFirst: true, order: 'from bottom to top' },
];
const layerOf = (w, job) => get(w, `figure.room-panel .room-face[data-face="${job.face}"] > div${job.layer}`);
const rowsOf = (w, job) => {
  const rows = [...layerOf(w, job).querySelectorAll(job.row)];
  expect(rows.length, job.row).toBeGreaterThanOrEqual(5);
  return rows;
};

describe.each(jobs)('$project', (job) => {
  it(`${job.tc}: shows rows of ${job.what} on the ${job.face}, as decoration, without paint, roller or colour choice`, async () => {
    const w = await step2(job.project);
    for (const row of rowsOf(w, job)) expect(row.querySelectorAll(job.piece).length).toBeGreaterThanOrEqual(job.perRow);
    expect(layerOf(w, job).getAttribute('aria-hidden')).toBe('true');
    expect($$(w, '.room-paint, .paint-roller, .paint-colors')).toEqual([]);
  });

  it('every row runs a 6 second loop with easing', async () => {
    const w = await step2(job.project);
    for (const row of rowsOf(w, job)) {
      const text = animationText(styleOf(row));
      expect(text).toMatch(/(^|\s)6s\b/);
      expect(text).toMatch(/\binfinite\b/);
      expect(text + keyframesFor(row).map((f) => f.body).join(' ')).toMatch(/cubic-bezier\(|\bease(-in|-out|-in-out)?\b/);
    }
  });

  it(`the ${job.what} appear row by row, ${job.order}`, async () => {
    const w = await step2(job.project);
    let rows = rowsOf(w, job);
    if (styleOf(layerOf(w, job))['flex-direction'] === 'column-reverse') rows = rows.reverse();
    // rows is now in visual order, top of the face first.
    if (job.frontFirst) rows = [...rows].reverse();
    const starts = rows.map(startOf);
    for (let i = 1; i < starts.length; i += 1) expect(starts[i], `row ${i + 1} of ${starts.join(', ')}`).toBeGreaterThan(starts[i - 1]);
  });

  it(`TC-03.10.b: with reduced motion nothing moves and all ${job.what} are visible`, async () => {
    const w = await step2(job.project);
    const layer = layerOf(w, job);
    rowsOf(w, job);
    for (const el of [layer, ...layer.querySelectorAll('*')]) expectShownStill(el, { reduce: true });
  });

  it('the pause button pauses the rows and plays them again', async () => {
    const w = await step2(job.project);
    const rows = rowsOf(w, job);
    const pause = get(w, '.room-stage button.paint-pause');
    pause.click();
    expect(get(w, 'figure.room-panel').hasAttribute('data-paused')).toBe(true);
    for (const row of rows) expect(styleOf(row)['animation-play-state']).toBe('paused');
    pause.click();
    for (const row of rows) expect(styleOf(row)['animation-play-state'] ?? 'running').toBe('running');
  });

  it(`changing the sizes leaves the ${job.what} in place, so the animation does not restart`, async () => {
    const w = await step2(job.project);
    const layer = layerOf(w, job);
    const moving = [layer, ...layer.querySelectorAll('*')];
    const observer = new w.MutationObserver(() => {});
    observer.observe(w.document.body, { childList: true, subtree: true });
    fire(w, 'breedte', '5,00');
    fire(w, 'breedte', '');
    fire(w, 'breedte', '6,00');
    const removed = observer.takeRecords().flatMap((r) => [...r.removedNodes]);
    observer.disconnect();
    expect(removed.some((node) => moving.some((m) => node === m || node.contains(m))), 'layer was detached').toBe(false);
    expect(layerOf(w, job)).toBe(layer);
  });

  it(`Mijn klusplan shows the finished ${job.what}, without animation or pause button`, async () => {
    const { document } = new JSDOM('<main></main>').window;
    const panel = (await load('panel.js')).createRoomPanel(document, { final: true });
    document.querySelector('main').append(panel.element);
    panel.update('4,00', '3,00', job.project);
    const layer = document.querySelector(`figure.room-panel[data-final] .room-face[data-face="${job.face}"] > ${job.layer}`);
    expect(layer, job.layer).not.toBeNull();
    for (const el of [layer, ...layer.querySelectorAll('*')]) expectShownStill(el);
    expect(document.querySelector('.paint-pause')).toBeNull();
  });

  it(`the colour of the ${job.what} comes from a product token in :root`, async () => {
    const w = await step2(job.project);
    const rootBlock = top.find((b) => b.head === ':root')?.body ?? '';
    for (const piece of rowsOf(w, job).flatMap((row) => [...row.querySelectorAll(job.piece)])) {
      const s = styleOf(piece);
      const token = /var\((--color-product-[\w-]+)/.exec(`${s.background ?? ''} ${s['background-color'] ?? ''}`)?.[1];
      expect(token, 'background uses var(--color-product-*)').toBeTruthy();
      expect(rootBlock).toContain(`${token}:`);
    }
  });
});

describe('TC-03.10.e: grout', () => {
  it('there is a joint between the tiles', async () => {
    const w = await step2('badkamer-betegelen');
    for (const row of rowsOf(w, jobs[1])) {
      const tile = styleOf(row.querySelector('.tile'));
      const joint = [styleOf(row).gap, styleOf(row)['column-gap'], tile.border, tile['box-shadow'], tile.outline, tile.margin]
        .some((v) => v && !/^(0(px)?|none)$/.test(v));
      expect(joint).toBe(true);
    }
  });
});

describe('TC-03.10.a and TC-03.10.f: the animation belongs to the job', () => {
  const layers = { 'muur-schilderen': '.room-paint', 'laminaat-leggen': '.room-planks', 'badkamer-betegelen': '.room-tiles', 'rek-ophangen': null };
  it.each([
    ['laminaat-leggen', 'badkamer-betegelen'],
    ['badkamer-betegelen', 'laminaat-leggen'],
    ['laminaat-leggen', 'muur-schilderen'],
    ['muur-schilderen', 'laminaat-leggen'],
    ['badkamer-betegelen', 'muur-schilderen'],
    ['muur-schilderen', 'badkamer-betegelen'],
    ['laminaat-leggen', 'rek-ophangen'],
  ])('from %s to %s only the new animation is left', async (from, to) => {
    const w = await step2(from);
    const present = () => $$(w, '.room-paint, .room-planks, .room-tiles').map((el) => ['.room-paint', '.room-planks', '.room-tiles'].find((s) => el.matches(s)));
    expect(present()).toEqual([layers[from]]);
    changeJob(w, to);
    expect(present()).toEqual(layers[to] ? [layers[to]] : []);
    expect($$(w, '.paint-pause')).toHaveLength(layers[to] ? 1 : 0);
    expect($$(w, '.paint-colors')).toHaveLength(to === 'muur-schilderen' ? 1 : 0);
    if (to !== 'muur-schilderen') expect($(w, '.paint-roller')).toBeNull();
  });
});
