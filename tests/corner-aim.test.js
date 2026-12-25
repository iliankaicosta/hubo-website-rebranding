// Trial (feedback Ilian, 25 Dec): a rough floor plan without LiDAR. You stand in the middle and aim at every corner.
import { describe, it, expect } from 'vitest';
import { ARM, aimOf, directionOf, floorSpot, phoneHeight, planOf, planWithWall } from '../src/js/corner-aim.js';

const rad = Math.PI / 180;
// How you hold the phone to aim at a spot on the floor. x goes right and z towards you, as in room-shape.js.
export function heldAt([x, z], height, turned = 0) {
  const flat = Math.hypot(x, z) - ARM; // the phone is an arm away from the point you turn around
  const down = Math.atan2(height, flat);
  return { alpha: (Math.atan2(-x, -z) / rad + turned + 720) % 360, beta: 90 - down / rad, gamma: 0 };
}
const near = (a, b, digits = 6) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], digits));
const RECTANGLE = [[-2, -1.5], [2, -1.5], [2, 1.5], [-2, 1.5]];
const spots = (corners, height = 1.4, turned = 0) => corners.map((c) => floorSpot(directionOf(heldAt(c, height, turned)), height));

describe('where the camera looks', () => {
  it('upright it looks straight ahead, flat on the table it looks down', () => {
    near(directionOf({ alpha: 0, beta: 90, gamma: 0 }), [0, 1, 0]);
    near(directionOf({ alpha: 90, beta: 90, gamma: 0 }), [-1, 0, 0]);
    near(directionOf({ alpha: 30, beta: 0, gamma: 0 }), [0, 0, -1]);
  });
  it('a phone on its side sees the same', () => {
    near(directionOf({ alpha: 0, beta: 0, gamma: 90 }), [-1, 0, 0]);
  });
});

describe('the spot on the floor', () => {
  it('follows from how low you aim and how high you hold the phone', () => {
    near(floorSpot(directionOf({ alpha: 0, beta: 45, gamma: 0 }), 1.4), [0, -1.4 - ARM]);
    spots(RECTANGLE).forEach((spot, i) => near(spot, RECTANGLE[i]));
  });
  it('is not there when you aim level, up, or too far to say', () => {
    for (const beta of [88, 90, 120]) expect(floorSpot(directionOf({ alpha: 0, beta, gamma: 0 }), 1.4)).toBeNull();
  });
  it('someone tall holds the phone higher', () => {
    expect(phoneHeight(175)).toBeCloseTo(1.44, 1);
    expect(phoneHeight(190)).toBeGreaterThan(phoneHeight(160));
  });
});

describe('a tap', () => {
  const at = (t, beta) => ({ t, direction: directionOf({ alpha: 0, beta, gamma: 0 }) });
  it('uses the moment just before it, because the tap itself moves the phone', () => {
    near(aimOf([at(0, 20), at(700, 60), at(800, 60), at(980, 70)], 1000), directionOf({ alpha: 0, beta: 60, gamma: 0 }));
  });
  it('uses the last value when there is nothing else, and nothing without a sensor', () => {
    near(aimOf([at(990, 50)], 1000), directionOf({ alpha: 0, beta: 50, gamma: 0 }));
    expect(aimOf([], 1000)).toBeNull();
  });
});

describe('the floor plan', () => {
  it('gives the walls and the surface, whichever way the phone thinks north is', () => {
    for (const turned of [0, 33, 200]) {
      const plan = planOf(spots(RECTANGLE, 1.4, turned));
      near(plan.walls, [4, 3, 4, 3]);
      expect(plan.area).toBeCloseTo(12);
    }
  });
  it('makes almost square corners square', () => {
    const plan = planOf([[-2.1, -1.4], [2, -1.6], [2.1, 1.5], [-1.9, 1.4]]);
    expect(plan.walls[0]).toBeCloseTo(plan.walls[2]);
    expect(plan.walls[1]).toBeCloseTo(plan.walls[3]);
    expect(plan.corners[0][1]).toBeCloseTo(plan.corners[1][1]);
    expect(plan.raw).toHaveLength(4);
  });
  it('an L stays an L', () => {
    const L = [[-2, -2], [2, -2], [2, 0], [0.5, 0], [0.5, 2], [-2, 2]];
    near(planOf(spots(L, 1.4, 70)).walls, [4, 2, 1.5, 2, 2.5, 4]);
  });
  it('keeps a wall that really is oblique', () => {
    const cut = [[-2, -2], [1, -2], [2, -1], [2, 2], [-2, 2]];
    near(planOf(spots(cut)).walls, [3, Math.SQRT2, 3, 4, 4]);
  });
  it('works turning left too, and forgets the first corner when you aim at it again', () => {
    near(planOf(spots([...RECTANGLE].reverse())).walls, [4, 3, 4, 3]);
    near(planOf([...spots(RECTANGLE), [-1.9, -1.45]]).walls, [4, 3, 4, 3]);
  });
  it('a double tap on one corner counts once', () => {
    near(planOf([RECTANGLE[0], RECTANGLE[1], [2.01, -1.5], RECTANGLE[2], RECTANGLE[2], RECTANGLE[3]]).walls, [4, 3, 4, 3], 1);
    expect(planOf([RECTANGLE[0], RECTANGLE[0], RECTANGLE[0], RECTANGLE[1]])).toBeNull();
  });
  it('tells when the last corner was taken for the first one', () => {
    expect(planOf(RECTANGLE).closed).toBe(false);
    expect(planOf([...RECTANGLE, [-1.9, -1.45]]).closed).toBe(true);
  });
  it('there is no plan with fewer than three corners, and it says when walls cross', () => {
    expect(planOf(RECTANGLE.slice(0, 2))).toBeNull();
    expect(planOf(RECTANGLE).crossed).toBe(false);
    expect(planOf([RECTANGLE[0], RECTANGLE[2], RECTANGLE[1], RECTANGLE[3]]).crossed).toBe(true);
  });
  it('one real size makes all the others better', () => {
    const plan = planWithWall(planOf(spots(RECTANGLE).map(([x, z]) => [x * 0.9, z * 0.9])), 1, 3);
    near(plan.walls, [4, 3, 4, 3]);
    expect(plan.area).toBeCloseTo(12);
  });
});
