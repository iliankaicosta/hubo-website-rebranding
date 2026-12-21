// Apple-design round 3 (21 Dec 2026): the 3D room keeps rolling after you let go.
import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';

const load = () => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/momentum.js'));

describe('releaseVelocity', () => {
  it('reads the speed (px per second) from the last pointer moves', async () => {
    const { releaseVelocity } = await load();
    const samples = [{ t: 0, x: 0, y: 0 }, { t: 50, x: 25, y: 5 }, { t: 100, x: 50, y: 10 }];
    expect(releaseVelocity(samples, 100)).toEqual({ vx: 500, vy: 100 });
  });
  it('ignores moves older than 100 ms', async () => {
    const { releaseVelocity } = await load();
    const samples = [{ t: 0, x: 0, y: 0 }, { t: 40, x: 400, y: 0 }, { t: 400, x: 410, y: 0 }, { t: 450, x: 411, y: 0 }];
    const v = releaseVelocity(samples, 450);
    expect(v.vx).toBeLessThan(100);
  });
  it('is zero when the finger rested before letting go', async () => {
    const { releaseVelocity } = await load();
    expect(releaseVelocity([{ t: 0, x: 0, y: 0 }, { t: 50, x: 100, y: 0 }], 400)).toEqual({ vx: 0, vy: 0 });
  });
  it('is zero without enough samples', async () => {
    const { releaseVelocity } = await load();
    expect(releaseVelocity([], 10)).toEqual({ vx: 0, vy: 0 });
    expect(releaseVelocity([{ t: 0, x: 1, y: 1 }], 10)).toEqual({ vx: 0, vy: 0 });
  });
});

describe('rolling out', () => {
  it('projects the distance with the Apple formula (v / 1000) * d / (1 - d)', async () => {
    const { projectedDistance, FRICTION } = await load();
    expect(FRICTION).toBe(0.998);
    expect(projectedDistance(1000)).toBeCloseTo((1000 / 1000) * (0.998 / 0.002), 6);
  });
  it('rolls about the projected distance in total', async () => {
    const { stepMomentum, projectedDistance } = await load();
    let v = { vx: 1000, vy: 0 };
    let x = 0;
    for (let i = 0; i < 2000 && !v.done; i++) {
      const s = stepMomentum(v, 16);
      x += s.dx;
      v = s;
    }
    expect(x).toBeGreaterThan(projectedDistance(1000) * 0.95);
    expect(x).toBeLessThan(projectedDistance(1000) * 1.02);
  });
  it('slows down every step and stops when it is slow enough', async () => {
    const { stepMomentum } = await load();
    const a = stepMomentum({ vx: 400, vy: 0 }, 16);
    expect(a.vx).toBeLessThan(400);
    expect(a.done).toBe(false);
    expect(stepMomentum({ vx: 2, vy: 1 }, 16).done).toBe(true);
  });
});

describe('softTilt', () => {
  it('passes small moves through far from the limit', async () => {
    const { softTilt } = await load();
    expect(softTilt(0, 5)).toBe(5);
    expect(softTilt(0, -5)).toBe(-5);
  });
  it('slows down near the limit and never goes past it', async () => {
    const { softTilt } = await load();
    const near = softTilt(85, 5);
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(5);
    expect(85 + softTilt(89.9, 5)).toBeLessThanOrEqual(90);
    expect(-85 + softTilt(-89.9, -5)).toBeGreaterThanOrEqual(-90);
  });
  it('lets you move away from the limit freely', async () => {
    const { softTilt } = await load();
    expect(softTilt(88, -4)).toBe(-4);
  });
});

describe('createCoaster', () => {
  function fakeFrames() {
    let queue = [];
    let now = 0;
    return {
      requestFrame: (fn) => { queue.push(fn); return queue.length; },
      cancelFrame: () => { queue = []; },
      tick: (ms = 16) => { now += ms; const run = queue; queue = []; run.forEach((fn) => fn(now)); },
      pending: () => queue.length,
      start: () => now,
    };
  }
  it('keeps moving after release, then stops', async () => {
    const { createCoaster } = await load();
    const f = fakeFrames();
    const moves = [];
    let ended = 0;
    const c = createCoaster({ ...f, now: f.start, onMove: (dx, dy) => moves.push([dx, dy]), onEnd: () => { ended++; } });
    c.start({ vx: 800, vy: 0 });
    for (let i = 0; i < 1000 && f.pending(); i++) f.tick();
    expect(moves.length).toBeGreaterThan(10);
    expect(moves.every(([dx]) => dx > 0)).toBe(true);
    expect(ended).toBe(1);
    expect(f.pending()).toBe(0);
  });
  it('stops at once when you grab it', async () => {
    const { createCoaster } = await load();
    const f = fakeFrames();
    let moved = 0;
    const c = createCoaster({ ...f, now: f.start, onMove: () => { moved++; } });
    c.start({ vx: 800, vy: 0 });
    f.tick();
    c.stop();
    const before = moved;
    f.tick();
    expect(moved).toBe(before);
    expect(c.rolling()).toBe(false);
  });
  it('does not roll with reduced motion', async () => {
    const { createCoaster } = await load();
    const f = fakeFrames();
    const c = createCoaster({ ...f, now: f.start, reduced: () => true, onMove: () => { throw new Error('moved'); } });
    c.start({ vx: 800, vy: 0 });
    expect(c.rolling()).toBe(false);
    expect(f.pending()).toBe(0);
  });
  it('does not roll for a slow release', async () => {
    const { createCoaster } = await load();
    const f = fakeFrames();
    const c = createCoaster({ ...f, now: f.start, onMove: () => {} });
    c.start({ vx: 5, vy: 0 });
    expect(c.rolling()).toBe(false);
  });
});
