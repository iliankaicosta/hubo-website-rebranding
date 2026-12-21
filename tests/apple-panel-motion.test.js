// Apple-design round 2 (21 Dec 2026): panels grow from their button and close along the same path.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(htmlOf('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const $ = (w, sel) => w.document.querySelector(sel);
const ruleFor = (selector) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, s]) => s.split(',').some((x) => x.trim() === selector)).map(([, , b]) => b).join(';');

describe('panels grow from their button', () => {
  for (const selector of ['.store-panel', '.js .profile-menu.is-ready .profile-panel', '.advisor-popup']) {
    it(`${selector} fades and scales with blur, about 200 ms, and keeps its place while closing`, () => {
      const body = ruleFor(selector);
      expect(body).toMatch(/transition:[^;]*opacity \.2s/);
      expect(body).toMatch(/transition:[^;]*display \.2s allow-discrete/);
      expect(body).toMatch(/transform-origin:/);
    });
  }
  it('the store and profile panels keep their position when closed, so closing does not jump', () => {
    expect(ruleFor('.store-panel')).toMatch(/position:\s*absolute/);
    expect(ruleFor('.store-panel')).toMatch(/opacity:\s*0/);
  });
  it('has a starting style for the open state of each panel', () => {
    const starting = css.match(/@starting-style\s*\{[^]*?\n\}/g)?.join('\n') ?? '';
    for (const part of ['.store-panel.is-open', '.profile-panel.is-open', '.advisor-popup']) expect(starting, part).toContain(part);
    // The menu's starting style must come after its open rule, or the open rule wins and nothing animates.
    expect(css.lastIndexOf('@starting-style { .js .menu.is-open')).toBeGreaterThan(css.lastIndexOf('.js .menu.is-open { opacity: 1'));
    expect(starting).toMatch(/blur\(/);
    expect(starting).toMatch(/scale\(/);
  });
  it('with reduced motion only a short fade remains', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.store-panel[^}]*transition:\s*opacity \.1s/);
  });
  it('lets the phone menu grow from the menu button', () => {
    const phone = css.slice(css.indexOf('@media (max-width: 63.99em)'));
    expect(phone).toMatch(/\.js \.menu[^{]*\{[^}]*transform-origin:\s*top left/);
    expect(phone).toMatch(/\.js \.menu[^{]*\{[^}]*pointer-events:\s*none/);
  });
});

describe('the advisor pop-up closes along the same path', () => {
  async function open() {
    const search = '?project=muur-schilderen';
    const w = new JSDOM(htmlOf('klusplanner.html'), { url: 'http://localhost/klusplanner.html' + search }).window;
    (await load('planner.js')).initPlanner({ document: w.document, data, search });
    $(w, 'button.advisor-fab').click();
    return w;
  }
  it('leaves a non-interactive copy behind that is removed after the animation', async () => {
    const w = await open();
    $(w, '.advisor-popup .advisor-close').click();
    expect($(w, 'div.advisor-popup')).toBeNull();
    const ghost = $(w, '.advisor-popup-leaving');
    expect(ghost).not.toBeNull();
    expect(ghost.hasAttribute('inert')).toBe(true);
    expect(ghost.getAttribute('aria-hidden')).toBe('true');
    await new Promise((r) => setTimeout(r, 400));
    expect($(w, '.advisor-popup-leaving')).toBeNull();
  });
  it('can be reopened straight away', async () => {
    const w = await open();
    $(w, '.advisor-popup .advisor-close').click();
    $(w, 'button.advisor-fab').click();
    expect($(w, 'div.advisor-popup')).not.toBeNull();
  });
});

describe('growFrom', () => {
  it('sets the transform origin to the middle of the button', async () => {
    const { growFrom } = await load('grow-from.js');
    const w = new JSDOM('<body><button id="b"></button><div id="p"></div></body>').window;
    const b = w.document.getElementById('b'); const p = w.document.getElementById('p');
    b.getBoundingClientRect = () => ({ left: 300, top: 0, width: 48, height: 48 });
    p.getBoundingClientRect = () => ({ left: 100, top: 60, width: 250, height: 200 });
    growFrom(p, b);
    expect(p.style.transformOrigin).toBe('224px -36px');
  });
  it('leaves the origin alone when nothing is measured', async () => {
    const { growFrom } = await load('grow-from.js');
    const w = new JSDOM('<body><button id="b"></button><div id="p"></div></body>').window;
    growFrom(w.document.getElementById('p'), w.document.getElementById('b'));
    expect(w.document.getElementById('p').style.transformOrigin).toBe('');
  });
});

describe('the profile panel does not flash while a page loads', () => {
  it('has no transition until it was opened once, also with reduced motion', () => {
    expect(ruleFor('.js .profile-menu.is-ready .profile-panel:not(.has-opened)')).toMatch(/transition:\s*none !important/);
  });
  it('gets its transition on the first opening and keeps it for closing', async () => {
    const w = new JSDOM(htmlOf('index.html'), { url: 'http://localhost/' }).window;
    const { initProfileMenu } = await load('profile-menu.js');
    initProfileMenu(w.document, w.localStorage, data);
    const panel = $(w, '.profile-panel');
    expect(panel.classList.contains('has-opened')).toBe(false);
    $(w, '.profile-toggle').click();
    expect(panel.classList.contains('has-opened')).toBe(true);
    $(w, '.profile-toggle').click();
    expect(panel.classList.contains('has-opened')).toBe(true);
  });
});
