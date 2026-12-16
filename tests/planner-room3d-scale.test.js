// The 3D room keeps one scale while the sliders move, so meters stay meters (feedback Ilian, 2026-12-16).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));

async function room(project = 'muur-schilderen') {
  const search = '?project=' + project;
  const w = new JSDOM(readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8'), { url: 'http://localhost/klusplanner.html' + search }).window;
  const stage = (el, value) => (el.classList.contains('room-stage') ? value : 0);
  Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get() { return stage(this, 400); } });
  Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', { get() { return stage(this, 300); } });
  const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
  initPlanner({ document: w.document, data, search });
  [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Volgende').click();
  const second = project === 'laminaat-leggen' ? 'lengte' : 'hoogte';
  const fire = (id, value) => {
    const input = w.document.getElementById(id);
    input.value = value;
    input.dispatchEvent(new w.Event('input', { bubbles: true }));
  };
  const px = (selector, prop) => parseFloat(w.document.querySelector(selector).style[prop]);
  return {
    px,
    enter(width, other) {
      fire('breedte', width);
      fire(second, other);
    },
    wall: () => ({ width: px('[data-face="back"]', 'width'), height: px('[data-face="back"]', 'height') }),
    floor: () => ({ width: px('[data-face="floor"]', 'width'), depth: px('[data-face="floor"]', 'height') }),
  };
}

describe('the 3D room is drawn to scale', () => {
  it.each(['2,00', '3,50', '5,00', '6,00'])('making the wall %s m wide does not change its drawn height', async (width) => {
    const r = await room();
    r.enter('4,00', '3,00');
    const before = r.wall().height;
    r.enter(width, '3,00');
    expect(r.wall().height).toBeCloseTo(before, 1);
  });

  it.each(['1,50', '2,50', '4,00'])('making the wall %s m high does not change its drawn width', async (height) => {
    const r = await room();
    r.enter('4,00', '3,00');
    const before = r.wall().width;
    r.enter('4,00', height);
    expect(r.wall().width).toBeCloseTo(before, 1);
  });

  it('twice as wide is drawn twice as wide', async () => {
    const r = await room();
    r.enter('2,50', '3,00');
    const narrow = r.wall().width;
    r.enter('5,00', '3,00');
    expect(r.wall().width / narrow).toBeCloseTo(2, 2);
  });

  it.each([['12,00', '3,00'], ['4,00', '8,00']])('a wall of %s by %s m zooms out without distorting', async (width, height) => {
    const r = await room();
    r.enter(width, height);
    const { width: W, height: H } = r.wall();
    expect(W / H).toBeCloseTo(parseFloat(width) / parseFloat(height), 2);
    expect(W).toBeLessThan(400);
    expect(H).toBeLessThan(300);
  });

  it('the depth of the room does not follow the width of the wall', async () => {
    const r = await room();
    r.enter('2,00', '3,00');
    const before = r.floor().depth;
    r.enter('5,00', '3,00');
    expect(r.floor().depth).toBeCloseTo(before, 1);
  });

  it.each(['2,60', '4,00'])('the door stays 2,05 m high in a room of %s m', async (height) => {
    const r = await room();
    r.enter('4,00', height);
    expect(r.px('.room-door', 'height') / r.wall().height).toBeCloseTo(2.05 / parseFloat(height.replace(',', '.')), 2);
  });

  it('the window keeps its size in meters when the room gets higher', async () => {
    const r = await room();
    r.enter('4,00', '2,60');
    const before = r.px('.room-window', 'height');
    r.enter('4,00', '4,00');
    expect(r.px('.room-window', 'height')).toBeCloseTo(before, 1);
  });

  it('a laminate floor keeps its drawn width when the room gets longer', async () => {
    const r = await room('laminaat-leggen');
    r.enter('4,00', '3,00');
    const before = r.floor();
    r.enter('4,00', '4,50');
    expect(r.floor().width).toBeCloseTo(before.width, 1);
    expect(r.floor().depth / before.depth).toBeCloseTo(1.5, 2);
  });
});
