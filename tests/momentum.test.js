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

describe('rubberBand', () => {
  it('stretches less and less past the edge, and never more than its limit', async () => {
    const { rubberBand } = await load();
    expect(rubberBand(0)).toBe(0);
    expect(rubberBand(5)).toBeGreaterThan(1);
    expect(rubberBand(5)).toBeLessThan(5);
    expect(rubberBand(20) - rubberBand(15)).toBeLessThan(rubberBand(10) - rubberBand(5));
    expect(rubberBand(1000)).toBeLessThan(12);
    expect(rubberBand(-5)).toBeCloseTo(-rubberBand(5));
  });
  it('pulls past the limit, first gives that back when you turn around', async () => {
    const { pullPastEdge } = await load();
    const past = pullPastEdge({ tilt: 88, stretch: 0 }, 6);
    expect(past).toEqual({ tilt: 90, stretch: 4 });
    expect(pullPastEdge(past, -3)).toEqual({ tilt: 90, stretch: 1 });
    expect(pullPastEdge(past, -10)).toEqual({ tilt: 84, stretch: 0 });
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
