import { describe, it, expect } from 'vitest';
import { tiltFromPoint, pointInRect, splitWords } from '../src/js/effects.js';

const rect = { left: 100, top: 100, width: 200, height: 100 };

describe('tiltFromPoint', () => {
  it('is flat in the centre', () => {
    const t = tiltFromPoint(rect, 200, 150, 10);
    expect(Math.abs(t.rx)).toBe(0);
    expect(Math.abs(t.ry)).toBe(0);
  });
  it('tilts towards the cursor, never past the maximum', () => {
    const t = tiltFromPoint(rect, 300, 100, 10);
    expect(t.ry).toBe(10);
    expect(t.rx).toBe(10);
    const far = tiltFromPoint(rect, 9999, -9999, 10);
    expect(Math.abs(far.rx)).toBeLessThanOrEqual(10);
    expect(Math.abs(far.ry)).toBeLessThanOrEqual(10);
  });
});

describe('pointInRect', () => {
  it('gives the position as percentages inside the element', () => {
    expect(pointInRect(rect, 200, 150)).toEqual({ x: 50, y: 50 });
    expect(pointInRect(rect, 100, 100)).toEqual({ x: 0, y: 0 });
  });
});

describe('splitWords', () => {
  it('wraps every word so it can slide in one by one', () => {
    const html = splitWords('Doe het zelf');
    expect(html.match(/class="word"/g)).toHaveLength(3);
    expect(html).toContain('--i:2');
  });
  it('escapes html', () => {
    expect(splitWords('<b>')).not.toContain('<b>');
  });
});
