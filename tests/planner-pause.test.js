// Pause button for the paint animation (WCAG 2.2.2): small, in the corner of the drawing.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = (file) => readFileSync(resolve(process.cwd(), 'src', file), 'utf8');
const data = JSON.parse(src('data/mockdata.json'));
const css = src('css/styles.css');

async function step2(project = 'muur-schilderen') {
  const search = '?project=' + project;
  const w = new JSDOM(src('klusplanner.html'), { url: 'http://localhost/klusplanner.html' + search }).window;
  const { initPlanner } = await import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/planner.js'));
  initPlanner({ document: w.document, data, search });
  button(w, 'Volgende').click();
  return w;
}
const button = (w, name) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === name);
const pause = (w) => w.document.querySelector('.room-tools button.paint-pause');
const panel = (w) => w.document.querySelector('figure.room-panel');
const rule = (selector) => {
  const at = css.indexOf(selector + ' {');
  return at < 0 ? '' : css.slice(at, css.indexOf('}', at));
};

describe('pause button for the paint animation', () => {
  it('is a real button with a name, outside the aria-hidden paint layer', async () => {
    const w = await step2();
    expect(pause(w)).not.toBeNull();
    expect(pause(w).type).toBe('button');
    expect(pause(w).getAttribute('aria-label')).toBe('Animatie pauzeren');
    expect(pause(w).closest('[aria-hidden="true"]')).toBeNull();
  });

  it('pauses on the first click and plays again on the second', async () => {
    const w = await step2();
    pause(w).click();
    expect(panel(w).hasAttribute('data-paused')).toBe(true);
    expect(pause(w).getAttribute('aria-label')).toBe('Animatie afspelen');
    pause(w).click();
    expect(panel(w).hasAttribute('data-paused')).toBe(false);
    expect(pause(w).getAttribute('aria-label')).toBe('Animatie pauzeren');
  });

  it('has an icon only, no visible text', async () => {
    const w = await step2();
    expect(pause(w).textContent.trim()).toBe('');
    expect(pause(w).querySelector('svg[aria-hidden="true"]')).not.toBeNull();
  });

  // Changed: US-03.10 (story 3). Laminate and tiles have an animation now; only rek-ophangen has none.
  it('is not shown for a job without animation', async () => {
    const w = await step2('rek-ophangen');
    expect(pause(w)).toBeNull();
  });

  it('stops the wall, the lanes and the roller while paused', () => {
    expect(css).toMatch(/\.room-panel\[data-paused\] \.room-paint \* \{[^}]*animation-play-state:\s*paused/);
  });

  it('sits in the bottom right corner, not over the middle', () => {
    const r = rule('.paint-pause');
    expect(r).toMatch(/position:\s*absolute/);
    expect(r).toMatch(/right:\s*0/);
    expect(r).toMatch(/bottom:\s*0/);
    expect(r).not.toMatch(/(^|[\s;{])(left|top|inset):/);
  });

  it('keeps a 44px touch target with a smaller visible circle', () => {
    expect(rule('.paint-pause')).toMatch(/width:\s*44px/);
    expect(rule('.paint-pause')).toMatch(/height:\s*44px/);
    expect(rule('.paint-pause svg')).toMatch(/width:\s*28px/);
  });

  it('is hidden with reduced motion, because nothing moves then', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^@]*\.paint-pause \{ display: none; \}/);
  });
});
