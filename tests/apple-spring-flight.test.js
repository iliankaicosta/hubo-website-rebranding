// Apple-design round 5: a tool flies to the tray on a critically damped spring (no overshoot); the counter counts along.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];

describe('springKeyframes', () => {
  it('starts at the offset, ends at rest and never overshoots', async () => {
    const { springKeyframes } = await load('spring.js');
    const frames = springKeyframes({ dx: -300, dy: 120 });
    expect(frames.length).toBeGreaterThan(12);
    expect(frames[0].transform).toContain('translate(-300px, 120px)');
    expect(frames.at(-1).transform).toBe('none');
    const xs = frames.map((f) => (f.transform === 'none' ? 0 : parseFloat(f.transform.match(/translate\((-?[\d.]+)px/)[1])));
    for (let i = 1; i < xs.length; i++) {
      expect(xs[i]).toBeGreaterThanOrEqual(xs[i - 1] - 1e-9); // moves monotonically towards 0
      expect(xs[i]).toBeLessThanOrEqual(0);                    // never past it
    }
  });
  it('settles within about half a second', async () => {
    const { SPRING_MS } = await load('spring.js');
    expect(SPRING_MS).toBeGreaterThan(300);
    expect(SPRING_MS).toBeLessThanOrEqual(600);
  });
});

describe('the tray counter while a tool flies in', () => {
  async function open() {
    const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
    const { savePlan } = await load('plan-store.js');
    savePlan(w.localStorage, { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Beginner' });
    w.localStorage.setItem('hubo-kar:gast', JSON.stringify({ ids: ['tool:verfroller'], total: 0 }));
    await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage, stores });
    w.HTMLElement.prototype.scrollIntoView = () => {};
    return w;
  }
  it('keeps the old count until the tile lands, then shows the new one with a small pulse', async () => {
    const w = await open();
    const count = () => flat($(w, '.plan-tray-head .plan-tray-count').textContent);
    const before = count();
    const runs = [];
    let land;
    w.HTMLElement.prototype.animate = function animate(frames, options) {
      const finished = new Promise((r) => { if (this.classList.contains('plan-tool-ghost')) land = r; else r(); });
      runs.push({ node: this, frames, options });
      return { finished };
    };
    $$(w, 'li.tool-item').find((li) => flat(li.textContent).includes('Hoekkwast')).querySelector('button.tool-cart').click();
    expect(count()).toBe(before);
    expect(runs[0].options.easing).toBe('linear');
    land();
    await new Promise((r) => setTimeout(r, 10));
    expect(count()).not.toBe(before);
    expect(runs.some((r) => r.node.matches('.plan-tray-count'))).toBe(true);
  });
  it('shows the new count at once when the browser cannot animate', async () => {
    const w = await open();
    const before = flat($(w, '.plan-tray-count').textContent);
    $$(w, 'li.tool-item').find((li) => flat(li.textContent).includes('Hoekkwast')).querySelector('button.tool-cart').click();
    expect(flat($(w, '.plan-tray-count').textContent)).not.toBe(before);
  });
});
