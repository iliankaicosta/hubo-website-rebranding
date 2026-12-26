// Feedback 22 dec: the klusplanner on a phone. Points: 3 and 8 (Volgende stays in reach, Terug does not),
// 4 (every step starts at the top) and 9 (the same header as on the other pages, no adviser in it).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');

async function planner(search = '?project=muur-schilderen') {
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}`, pretendToBeVisual: true }).window;
  const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
  initPlanner({ document: w.document, data, search });
  return w;
}
const $ = (w, s) => w.document.querySelector(s);
const button = (w, name) => [...w.document.querySelectorAll('main button')].find((b) => b.textContent.trim() === name);

// Rules with the media query around them.
function rules(source, media = '') {
  const out = [];
  let i = 0;
  while (i < source.length) {
    const open = source.indexOf('{', i);
    if (open < 0) break;
    const head = source.slice(i, open).trim();
    let depth = 1;
    let j = open + 1;
    while (j < source.length && depth) { depth += source[j] === '{' ? 1 : source[j] === '}' ? -1 : 0; j += 1; }
    const body = source.slice(open + 1, j - 1);
    if (head.startsWith('@')) out.push(...rules(body, `${media} ${head}`.trim()));
    else out.push({ media, selector: head, body });
    i = j;
  }
  return out;
}
const all = rules(css);
const PHONE = '@media (max-width: 899px)';
const phone = (part) => all.filter((r) => r.media === PHONE && r.selector.includes(part)).map((r) => r.body).join(';');

describe('header on a phone (9)', () => {
  it('the small floating header is for wide screens only, so a phone gets the header of the other pages', () => {
    const own = all.filter((r) => /\.planner-app:has\(\.planner\) \.site-header\.site-header( |$)/.test(r.selector) && /display|grid|height|padding/.test(r.body));
    expect(own.length).toBeGreaterThan(0);
    own.forEach((r) => expect(r.media, r.selector).toBe('@media (min-width: 900px)'));
  });
  it('a wide screen keeps its own adviser button and does not get a second one', () => {
    const hidden = all.find((r) => r.media === '@media (min-width: 900px)' && r.selector.includes('.advisor-ask'));
    expect(hidden?.selector).toBe('.planner-app .planner .planner-advisor .advisor-ask'); // stronger than the button style of the planner
    expect(hidden.body).toMatch(/display: none/);
  });
  it('the adviser is not in the header; a button under the advice opens the same tips', async () => {
    expect(phone('.advisor-fab')).toMatch(/display: none/);
    const w = await planner();
    const ask = $(w, '.planner-advisor button.advisor-ask');
    expect(ask.textContent).toMatch(/^Vraag /);
    ask.click();
    expect($(w, '.advisor-popup[role="dialog"]')).not.toBeNull();
    expect(ask.getAttribute('aria-expanded')).toBe('true');
    [...w.document.querySelectorAll('.advisor-popup button')].find((b) => b.textContent === 'Sluiten').click();
    expect($(w, '.advisor-popup')).toBeNull();
    expect(w.document.activeElement).toBe(ask);
  });
});

describe('the next step (3, 4, 8)', () => {
  it('Volgende, and at the end "Bekijk mijn klusplan", is pinned to the bottom of the screen', () => {
    const pinned = all.filter((r) => r.media === PHONE && /\.btn-primary/.test(r.selector) && /position: fixed/.test(r.body));
    expect(pinned).toHaveLength(1);
    expect(pinned[0].selector).toMatch(/\.planner-nav \.btn-primary/);
    expect(pinned[0].selector).toMatch(/\.plan-result \+ \.btn-primary/);
    expect(pinned[0].body).toMatch(/bottom: var\(--dock-gap\)/);
  });
  it('there is no white bar behind it, only the round button (Ilian, 26 Dec)', () => {
    expect(all.some((r) => /\.planner-nav::before/.test(r.selector))).toBe(false);
  });
  it('the price stands in the same round shape, under the button', () => {
    const z = (body) => Number(body.match(/z-index: (\d+)/)[1]);
    const price = all.find((r) => r.media === PHONE && /\.planner-price$/.test(r.selector) && /fixed/.test(r.body));
    const button = all.find((r) => r.media === PHONE && /\.plan-result \+ \.btn-primary/.test(r.selector) && /fixed/.test(r.body));
    expect(price.body).toMatch(/background: var\(--color-white\)/);
    expect(price.body).toMatch(/right: var\(--dock-gap\)/);
    expect(price.body).toMatch(/border-radius: var\(--dock-radius\)/);
    expect(z(price.body)).toBeLessThan(z(button.body));
  });
  it('Terug is not pinned', () => {
    expect(all.some((r) => /btn-secondary/.test(r.selector) && /position: (fixed|sticky)/.test(r.body))).toBe(false);
  });
  it('every step starts at the top of the page', async () => {
    const w = await planner();
    const page = w.document.documentElement;
    page.scrollTop = 700;
    button(w, 'Volgende').click();
    expect(page.scrollTop).toBe(0);
    page.scrollTop = 500;
    button(w, 'Terug').click();
    expect(page.scrollTop).toBe(0);
  });
  it('the focus goes to the new title without scrolling to it', async () => {
    const w = await planner();
    const calls = [];
    const focus = w.HTMLElement.prototype.focus;
    w.HTMLElement.prototype.focus = function (options) { calls.push([this.tagName, options]); focus.call(this, options); };
    button(w, 'Volgende').click();
    expect(calls).toContainEqual(['H2', { preventScroll: true }]);
  });
  it('an error stands right above the pinned button and goes away as soon as you change something', async () => {
    expect(phone('.form-alert')).toMatch(/position: fixed/);
    const w = await planner();
    button(w, 'Volgende').click();
    const field = $(w, '#breedte');
    field.value = '';
    field.dispatchEvent(new w.Event('input', { bubbles: true }));
    button(w, 'Volgende').click();
    expect($(w, '.form-alert').textContent).not.toBe('');
    field.value = '3';
    field.dispatchEvent(new w.Event('input', { bubbles: true }));
    expect($(w, '.form-alert').textContent).toBe('');
  });
  it('the error also goes away when you correct the size with the tape or the scan', async () => {
    for (const correct of [
      (w) => { const s = $(w, '#breedte-schuif'); s.value = '425'; s.dispatchEvent(new w.Event('input')); },
      (w) => {
        for (const [type, x] of [['pointerdown', 200], ['pointermove', 100]]) {
          const e = new w.Event(type, { bubbles: true });
          Object.assign(e, { clientX: x, pointerId: 1, button: 0, isPrimary: true });
          $(w, '.size-tape').dispatchEvent(e);
        }
      },
    ]) {
      const w = await planner();
      button(w, 'Volgende').click();
      const field = $(w, '#breedte');
      field.value = '';
      field.dispatchEvent(new w.Event('input', { bubbles: true }));
      button(w, 'Volgende').click();
      expect($(w, '.form-alert').textContent).not.toBe('');
      correct(w);
      expect(field.value).not.toBe('');
      expect($(w, '.form-alert').textContent).toBe('');
    }
    expect(read('js/planner.js')).toMatch(/fillSizes[\s\S]*?new win\.Event\('input', \{ bubbles: true \}\)/);
  });
  it('also starts at the top when the planner starts again for another profile', async () => {
    const w = await planner();
    w.document.documentElement.scrollTop = 600;
    const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
    initPlanner({ document: w.document, data, search: '' });
    expect(w.document.documentElement.scrollTop).toBe(0);
  });
  it('a control you reach with Tab does not end up behind the room or the bar', () => {
    const body = phone('.planner-main :is(a, button, input, select)');
    expect(body).toMatch(/scroll-margin-block: calc\(var\(--planner-header\) \+ var\(--room-small\) \+ 12px\) calc\(var\(--next-bar\) \+ 12px\)/);
  });
  it('the button under the advice also tells that there is new advice', async () => {
    const w = await planner();
    $(w, '#niveau-0').click();
    const ask = $(w, '.advisor-ask');
    expect(ask.hasAttribute('data-new')).toBe(true);
    expect(ask.textContent).toMatch(/, nieuw advies$/);
  });
});
