// Feedback Ilian, 25 Dec: what stands together comes together, so nobody walks up and down the store for nothing.
import { describe, it, expect } from 'vitest';
import { walkingOrder, stopsOf } from '../src/js/store-route.js';
import { steps } from '../src/js/store-map.js';
import { dragMeans, pointAlong, headingAlong, lengthAlong, metres, wayView, shelfView, storeView, followView, between, project } from '../src/js/store-camera.js';
import { shelfSide, sideOnArrival, walk, wayRound } from '../src/js/store-map.js';

const line = (aisle, shelf, id = `${aisle}${shelf}`) => ({ id, aisle, shelf });
const ids = (lines) => lines.map(({ id }) => id);
const tour = (lines) => [null, ...lines, null].slice(1).reduce((sum, to, i) => sum + steps([null, ...lines][i], to), 0);
const permutations = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => permutations(list.toSpliced(i, 1)).map((rest) => [x, ...rest])));

describe('the walking order', () => {
  it('takes what you pass first: into the aisle from the entrance', () => {
    expect(ids(walkingOrder([line('3', 'B1'), line('3', 'C4'), line('3', 'B2'), line('3', 'C2')]))).toEqual(['3C4', '3C2', '3B2', '3B1']);
  });
  it('goes up one aisle and comes back through the next, never back for one product', () => {
    const list = [line('3', 'A1'), line('8', 'A2'), line('3', 'F1'), line('8', 'F4'), line('5', 'A3')];
    expect(ids(walkingOrder(list))).toEqual(['3F1', '3A1', '5A3', '8A2', '8F4']);
  });
  it('keeps an aisle together, begins at the lowest one and leaves the list it gets alone', () => {
    const list = [line('9', 'B2'), line('2', 'A3'), line('9', 'A1'), line('5', 'A1'), line('10', 'F4')];
    const before = structuredClone(list);
    const order = walkingOrder(list).map(({ aisle }) => aisle);
    expect(order).toEqual(['2', '5', '9', '9', '10']);
    expect(list).toEqual(before);
  });
  it('is never longer than any other order that keeps the aisles together', () => {
    const list = [line('2', 'F1'), line('4', 'B3'), line('4', 'E1'), line('7', 'A2'), line('9', 'D1'), line('9', 'F3')];
    const together = (order) => stopsOf(order).length === new Set(order.map(({ aisle }) => aisle)).size;
    const best = Math.min(...permutations(list).filter(together).map(tour));
    expect(tour(walkingOrder(list))).toBeCloseTo(best);
  });
  it('is quick with every aisle in use, and puts an unknown place last', () => {
    const all = Array.from({ length: 10 }, (_, i) => [line(String(i + 1), 'A1'), line(String(i + 1), 'F2')]).flat();
    const start = performance.now();
    expect(walkingOrder([line('99', 'A1'), ...all]).at(-1).id).toBe('99A1');
    expect(performance.now() - start).toBeLessThan(500);
    expect(walkingOrder([])).toEqual([]);
  });
  it('groups the route per aisle', () => {
    expect(stopsOf([line('3', 'C1'), line('3', 'B1'), line('5', 'A1')]).map(({ aisle, lines }) => [aisle, ids(lines)])).toEqual([['3', ['3C1', '3B1']], ['5', ['5A1']]]);
  });
});

describe('left or right in the aisle', () => {
  it('odd numbers stand left and even ones right, seen from the entrance', () => {
    expect(['A1', 'A2', 'F5', 'B10'].map(shelfSide)).toEqual([-1, 1, -1, 1]);
  });
  it('turns around when you come from the back', () => {
    expect(sideOnArrival(null, line('3', 'C1'))).toBe('linkerkant');
    expect(sideOnArrival(null, line('3', 'C2'))).toBe('rechterkant');
    expect(sideOnArrival(line('3', 'A1'), line('5', 'B1'))).toBe('rechterkant'); // round the back, then towards the entrance
    expect(sideOnArrival(line('3', 'A1'), line('3', 'A1'))).toBeNull();
    expect(sideOnArrival(null, line('99', 'A1'))).toBeNull();
  });
});

describe('round the back or along the front', () => {
  it('says so between two aisles, because left and right depend on it', () => {
    expect(wayRound(line('3', 'A1'), line('5', 'B1'))).toBe('Loop achteraan om.');
    expect(wayRound(line('3', 'F4'), line('5', 'F1'))).toBe('Loop vooraan om.');
  });
  it('says nothing from the entrance, within an aisle or to an unknown one', () => {
    for (const [from, to] of [[null, line('5', 'B1')], [line('3', 'A1'), line('3', 'F1')], [line('3', 'A1'), line('99', 'A1')]]) expect(wayRound(from, to)).toBeNull();
  });
});

describe('a finger on the picture', () => {
  it('turns it only when it goes sideways; up and down is for the page', () => {
    expect(dragMeans(3, 4)).toBeNull(); // not clear yet
    expect(dragMeans(-12, 4)).toBe('turn');
    expect(dragMeans(2, 12)).toBe('scroll');
  });
});

describe('the camera in the 3D store', () => {
  const path = metres(walk(null, line('3', 'B1')));
  const seen = (view, p, aspect = 1.1) => project(view, p, aspect);
  it('follows the way from begin to end', () => {
    for (const [t, at] of [[0, path[0]], [1, path.at(-1)], [2, path.at(-1)]]) {
      expect(pointAlong(path, t).x).toBeCloseTo(at.x);
      expect(pointAlong(path, t).z).toBeCloseTo(at.z);
    }
    expect(lengthAlong(path)).toBeGreaterThan(20);
    expect(headingAlong(path, 1)).toBeCloseTo(0); // into the store
  });
  it.each([0.6, 1.1, 1.8])('shows you and the product together (picture %s wide)', (aspect) => {
    const view = wayView(path, aspect);
    for (const p of path) {
      const { x, y, ahead } = seen(view, { ...p, y: 0 }, aspect);
      expect(ahead).toBeGreaterThan(0);
      expect(Math.abs(x)).toBeLessThan(0.95);
      expect(Math.abs(y)).toBeLessThan(0.95);
    }
  });
  it('fills the picture, with room for the photo above a product far away', () => {
    const far = metres(walk(null, line('5', 'A5')));
    const heights = far.map((p) => project(wayView(far, 1.16), p, 1.16).y);
    expect(Math.max(...heights)).toBeLessThan(0.42);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(1.05);
  });
  it('comes closer for a product next to you', () => {
    const near = wayView(metres(walk(line('3', 'C4'), line('3', 'C2'))), 1.1);
    expect(near.distance).toBeLessThan(wayView(path, 1.1).distance / 2);
  });
  it('shows the whole store', () => {
    const view = storeView(1.1);
    for (const [x, z] of [[1, 2], [32, 2], [1, 48], [32, 48]]) {
      const at = seen(view, { x, y: 0, z });
      expect(Math.max(Math.abs(at.x), Math.abs(at.y))).toBeLessThan(1);
    }
  });
  it('stands in front of the shelf with the product in the middle', () => {
    for (const shelf of ['B1', 'B2']) {
      const [goal] = metres(walk(null, line('3', shelf))).slice(-1);
      const at = seen(shelfView(goal, shelfSide(shelf)), { x: goal.x + shelfSide(shelf), y: 1, z: goal.z });
      expect(Math.abs(at.x)).toBeLessThan(0.3);
      expect(Math.abs(at.y)).toBeLessThan(0.4);
    }
  });
  it('walks behind you and turns with you', () => {
    const view = followView(path, 0.5);
    expect([view.x, view.yaw, view.distance].every(Number.isFinite)).toBe(true);
  });
  it('turns the short way round from one view to the other', () => {
    const a = { x: 0, y: 0, z: 0, yaw: 3, pitch: 1, distance: 5 };
    const b = { ...a, x: 2, yaw: -3 };
    expect(between(a, b, 0.5).x).toBe(1);
    expect(Math.abs(between(a, b, 0.5).yaw)).toBeGreaterThan(3);
    expect(between(a, b, 0)).toMatchObject(a);
  });
  it('stays where it is on a way without a length', () => {
    const still = metres(walk(line('3', 'B1'), line('3', 'B1')));
    for (const view of [wayView(still, 1), followView(still, 0.5)]) expect(Object.values(view).every(Number.isFinite)).toBe(true);
  });
});
