// Ronde 6, blok E: the personal help stands out (feedback Ilian 2026-12-18, point 4).
//
// Conventions (the build must follow these):
// - planner-logic.js: advisorTips(projectId, { level, color, width, height }, mockdata) -> 2 to 4 Dutch tips
//   (strings of at least 20 characters). Sizes in cm. Always one project tip, one level tip, a colour tip only for a
//   dark paint colour (luminance < 0.35) on muur-schilderen, and a "Grote ruimte" tip from 15 m2. Unknown project throws.
// - planner.js: button.advisor-fab "Vraag <voornaam>" (aria-haspopup="dialog", aria-expanded) in every planner step.
//   It opens div.advisor-popup[role="dialog"] (aria-labelledby a heading "<Naam> over jouw klus"), with the bubble text,
//   ul.advisor-tips (live), a link "Laat je helpen in de winkel" (winkel.html) and a button "Sluiten".
//   Escape and Sluiten close it and give the focus back to the fab. One pop-up at a time (the colour dialog wins).
// - .advisor-fab[data-new] marks advice that changed since the pop-up was last opened.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

async function open({ project = 'muur-schilderen', search = project ? '?project=' + project : '' } = {}) {
  const w = new JSDOM(htmlOf('klusplanner.html'), { url: 'http://localhost/klusplanner.html' + search }).window;
  const { initPlanner } = await load('planner.js');
  initPlanner({ document: w.document, data, search });
  return w;
}
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const get = (w, sel) => {
  const node = $(w, sel);
  expect(node, sel).not.toBeNull();
  return node;
};
const next = (w) => $$(w, 'button').find((b) => flat(b.textContent) === 'Volgende').click();
const fab = (w) => get(w, 'button.advisor-fab');
const popup = (w) => $(w, 'div.advisor-popup');
const tips = (w) => $$(w, 'ul.advisor-tips li').map((li) => flat(li.textContent));
const pickLevel = (w, level) => {
  const radio = $$(w, 'input[name="niveau"]').find((r) => r.value === level);
  radio.checked = true;
  radio.dispatchEvent(new w.Event('change', { bubbles: true }));
};
const typeSize = (w, id, value) => {
  const input = get(w, '#' + id);
  input.value = value;
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
};
const key = (w, k) => w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));

const mockdata = data;
const SIZE = { width: 400, height: 300 };
const base = { level: 'Beginner', color: 'wit', ...SIZE };

describe('advisorTips (pure logic)', () => {
  it('gives 2 to 4 tips of at least 20 characters for every project', async () => {
    const { advisorTips } = await load('planner-logic.js');
    for (const p of data.projects) {
      const result = advisorTips(p.id, base, mockdata);
      expect(result.length).toBeGreaterThanOrEqual(2);
      expect(result.length).toBeLessThanOrEqual(4);
      result.forEach((t) => expect(t.length).toBeGreaterThanOrEqual(20));
    }
  });

  it('includes a tip from the project steps', async () => {
    const { advisorTips } = await load('planner-logic.js');
    const project = data.projects.find((p) => p.id === 'muur-schilderen');
    const result = advisorTips('muur-schilderen', base, mockdata);
    expect(project.steps.some((s) => result.includes(s.tip))).toBe(true);
  });

  it('differs per project', async () => {
    const { advisorTips } = await load('planner-logic.js');
    const a = advisorTips('muur-schilderen', base, mockdata).join('|');
    const b = advisorTips('laminaat-leggen', base, mockdata).join('|');
    expect(a).not.toBe(b);
  });

  it('gives a different text per level', async () => {
    const { advisorTips } = await load('planner-logic.js');
    const texts = ['Beginner', 'Gemiddeld', 'Gevorderd'].map((level) => advisorTips('muur-schilderen', { ...base, level }, mockdata).join('|'));
    expect(new Set(texts).size).toBe(3);
  });

  it('adds a dark-colour tip for a dark paint colour', async () => {
    const { advisorTips } = await load('planner-logic.js');
    const dark = advisorTips('muur-schilderen', { ...base, color: 'nachtblauw' }, mockdata);
    expect(dark.some((t) => /donker/i.test(t))).toBe(true);
  });

  it('gives no dark-colour tip for a light paint colour', async () => {
    const { advisorTips } = await load('planner-logic.js');
    const light = advisorTips('muur-schilderen', { ...base, color: 'wit' }, mockdata);
    expect(light.some((t) => /donker/i.test(t))).toBe(false);
  });

  it('gives no dark-colour tip for another project', async () => {
    const { advisorTips } = await load('planner-logic.js');
    const other = advisorTips('laminaat-leggen', { ...base, color: 'nachtblauw' }, mockdata);
    expect(other.some((t) => /donker/i.test(t))).toBe(false);
  });

  it('adds a "Grote ruimte" tip from 15 m2 and not below', async () => {
    const { advisorTips } = await load('planner-logic.js');
    const big = advisorTips('muur-schilderen', { ...base, width: 500, height: 300 }, mockdata);
    const small = advisorTips('muur-schilderen', { ...base, width: 400, height: 300 }, mockdata);
    expect(big.some((t) => /^Grote ruimte/.test(t))).toBe(true);
    expect(small.some((t) => /^Grote ruimte/.test(t))).toBe(false);
  });

  it('throws for an unknown project', async () => {
    const { advisorTips } = await load('planner-logic.js');
    expect(() => advisorTips('onbekend', base, mockdata)).toThrow();
  });
});

describe('the advisor button in the planner', () => {
  it('shows a button "Vraag Sofie" with the advisor photo for the chosen project', async () => {
    const w = await open();
    const b = fab(w);
    expect(flat(b.getAttribute('aria-label') ?? b.textContent)).toContain('Vraag Sofie');
    expect(b.getAttribute('aria-haspopup')).toBe('dialog');
    expect(b.getAttribute('aria-expanded')).toBe('false');
    const img = get(w, 'button.advisor-fab img');
    expect(img.getAttribute('src')).toBe(get(w, '.planner-advisor img').getAttribute('src'));
  });

  it('shows the advisor of the project (Joren for laminate)', async () => {
    const w = await open({ project: 'laminaat-leggen' });
    expect(flat(fab(w).getAttribute('aria-label') ?? fab(w).textContent)).toContain('Vraag Joren');
  });

  it('is there without a chosen project, with Sofie', async () => {
    const w = await open({ project: '', search: '' });
    expect(flat(fab(w).getAttribute('aria-label') ?? fab(w).textContent)).toContain('Vraag Sofie');
  });

  it('stays visible in the next step', async () => {
    const w = await open();
    pickLevel(w, 'Beginner');
    next(w);
    expect(fab(w)).not.toBeNull();
  });

  it('is not on the klusplan page', () => {
    const html = htmlOf('klusplan.html');
    expect(html).not.toMatch(/advisor-fab/);
    const w = new JSDOM(html).window;
    expect(w.document.querySelector('.advisor-fab')).toBeNull();
  });
});

describe('the advisor pop-up', () => {
  it('is closed at first and opens on click, with a titled dialog', async () => {
    const w = await open();
    expect(popup(w)).toBeNull();
    fab(w).click();
    const p = get(w, 'div.advisor-popup');
    expect(p.getAttribute('role')).toBe('dialog');
    expect(fab(w).getAttribute('aria-expanded')).toBe('true');
    const title = w.document.getElementById(p.getAttribute('aria-labelledby'));
    expect(flat(title.textContent)).toBe('Sofie over jouw klus');
  });

  it('shows the same advisor text as the bubble', async () => {
    const w = await open();
    fab(w).click();
    expect(flat(popup(w).textContent)).toContain(flat(get(w, '.advisor-bubble').textContent));
  });

  it('lists tips for the current choices', async () => {
    const w = await open();
    pickLevel(w, 'Beginner');
    fab(w).click();
    expect(tips(w).length).toBeGreaterThanOrEqual(2);
    expect(tips(w).length).toBeLessThanOrEqual(4);
  });

  it('updates the tips live when the level changes', async () => {
    const w = await open();
    pickLevel(w, 'Beginner');
    fab(w).click();
    const before = tips(w).join('|');
    pickLevel(w, 'Gevorderd');
    expect(tips(w).join('|')).not.toBe(before);
  });

  it('links to the store', async () => {
    const w = await open();
    fab(w).click();
    const link = $$(w, '.advisor-popup a').find((a) => flat(a.textContent) === 'Laat je helpen in de winkel');
    expect(link).toBeDefined();
    expect(link.getAttribute('href')).toBe('winkel.html?klus=muur-schilderen');
  });

  it('closes with "Sluiten" and returns the focus to the button', async () => {
    const w = await open();
    fab(w).click();
    $$(w, '.advisor-popup button').find((b) => flat(b.textContent) === 'Sluiten').click();
    expect(popup(w)).toBeNull();
    expect(fab(w).getAttribute('aria-expanded')).toBe('false');
    expect(w.document.activeElement).toBe(fab(w));
  });

  it('closes with Escape and returns the focus to the button', async () => {
    const w = await open();
    fab(w).click();
    key(w, 'Escape');
    expect(popup(w)).toBeNull();
    expect(w.document.activeElement).toBe(fab(w));
  });

  it('closes when the colour dialog opens (one pop-up at a time)', async () => {
    const w = await open();
    next(w);
    fab(w).click();
    expect(popup(w)).not.toBeNull();
    get(w, 'button.paint-more').click();
    expect(popup(w)).toBeNull();
    expect(get(w, 'div.paint-dialog')).not.toBeNull();
  });
});

describe('the new-advice dot', () => {
  it('shows after a level choice and disappears after opening', async () => {
    const w = await open();
    pickLevel(w, 'Gemiddeld');
    expect(fab(w).hasAttribute('data-new')).toBe(true);
    fab(w).click();
    expect(fab(w).hasAttribute('data-new')).toBe(false);
  });

  it('shows again after a step change', async () => {
    const w = await open();
    pickLevel(w, 'Gemiddeld');
    fab(w).click();
    $$(w, '.advisor-popup button').find((b) => flat(b.textContent) === 'Sluiten').click();
    expect(fab(w).hasAttribute('data-new')).toBe(false);
    next(w);
    expect(fab(w).hasAttribute('data-new')).toBe(true);
  });
});

describe('advisor styles', () => {
  const rule = (sel, scope = css) => [...scope.matchAll(/([^{}]+){([^}]*)}/g)]
    .filter(([, s]) => s.split(',').some((x) => x.trim() === sel)).map(([, , body]) => body).join(';');
  const phone = () => {
    const i = css.indexOf('@media (max-width: 47.99em)');
    let j = css.indexOf('{', i) + 1;
    const start = j;
    for (let d = 1; d > 0; j++) d += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0;
    return css.slice(start, j - 1);
  };

  it('fixes the button in the corner, at least 56px', () => {
    const body = rule('.advisor-fab');
    expect(body).toMatch(/position:\s*fixed/);
    expect(body).toMatch(/bottom:/);
    expect(body).toMatch(/right:/);
    const size = (p) => Number((new RegExp(`(?:min-)?${p}:\\s*(\\d+(?:\\.\\d+)?)(px|rem)`).exec(body) ?? [])[1] ?? 0) * (/rem/.test(body) ? 16 : 1);
    expect(size('width')).toBeGreaterThanOrEqual(56);
    expect(size('height')).toBeGreaterThanOrEqual(56);
  });

  it('turns the pop-up into a bottom sheet on a phone', () => {
    const body = rule('.advisor-popup', phone());
    expect(body).toMatch(/position:\s*fixed/);
    expect(body).toMatch(/bottom: var\(--sheet-gap\)/);
    expect(body).toMatch(/max-height:\s*(\d+)dvh/);
    expect(Number(/max-height:\s*(\d+)dvh/.exec(body)[1])).toBeLessThanOrEqual(80);
    expect(body).toMatch(/overflow-y:\s*auto/);
  });

  it('uses no hard-coded colours or http:// outside :root for the advisor styles', () => {
    const outside = css.replace(/:root\s*{[^}]*}/g, '');
    const adv = [...outside.matchAll(/([^{}]*advisor-(?:fab|popup|tips)[^{}]*){([^}]*)}/g)].map(([, , b]) => b).join(';');
    expect(adv.length).toBeGreaterThan(0);
    expect(adv).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|http:\/\//i);
  });
});
