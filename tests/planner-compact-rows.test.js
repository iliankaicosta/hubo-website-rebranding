// Feedback demo T2 (round 2): compact size rows in step 2, typing with two decimals, 4 steps in one row on mobile.
// Conventions:
// Changed: feedback demo T2 een getal - no output.size-readout; the typed field sits in the head.
// - div.size-row has exactly two children: div.size-head (label[for=id], div.size-type with input[type=text]#id + span.unit 'm') and
//   div.size-control (visually-hidden slider label, input.size-slider).
// - span.size-hint ('of typ de maat') no longer exists.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const html = readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

async function step2(project = 'muur-schilderen') {
  const dom = new JSDOM(html, { url: 'http://localhost/klusplanner.html?project=' + project });
  const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
  initPlanner({ document: dom.window.document, data, search: '?project=' + project });
  [...dom.window.document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Volgende').click();
  return dom.window;
}
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const fire = (w, id, value) => {
  const el = w.document.getElementById(id);
  el.value = value;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
};
const px = (v) => (/rem$/.test(v) ? parseFloat(v) * 16 : parseFloat(v));

describe('compacte maatrij: twee regels per maat', () => {
  it.each(['muur-schilderen', 'laminaat-leggen'])('%s: each div.size-row has only div.size-head and div.size-control', async (project) => {
    const w = await step2(project);
    const rows = $$(w, 'div.size-row');
    expect(rows.length).toBe(2);
    rows.forEach((row) => {
      expect([...row.children].map((c) => c.tagName + '.' + c.className)).toEqual(['DIV.size-head', 'DIV.size-control']);
    });
  });

  // Changed: feedback demo T2 een getal - size-head holds label and div.size-type (text field + unit); no size-readout.
  it('size-head holds label[for=id] and div.size-type with input[type=text]#id and span.unit "m"; no size-readout', async () => {
    const w = await step2();
    expect($$(w, '.size-readout').length).toBe(0);
    $$(w, 'div.size-row').forEach((row) => {
      const head = row.querySelector(':scope > div.size-head');
      const label = head.querySelector(':scope > label');
      const type = head.querySelector(':scope > div.size-type');
      expect(label).not.toBeNull();
      expect(type).not.toBeNull();
      const field = type.querySelector('input[type="text"]');
      expect(field).not.toBeNull();
      expect(label.htmlFor).toBe(field.id);
      expect([...type.children].map((c) => c.tagName + (c.matches('.unit') ? '.unit' : ''))).toEqual(['INPUT', 'SPAN.unit']);
      expect(type.querySelector('span.unit').textContent.trim()).toBe('m');
    });
  });

  // Changed: feedback demo T2 een getal - size-control holds only the hidden slider label and the slider.
  it('size-control holds, in this order, the hidden slider label and input.size-slider (no text field)', async () => {
    const w = await step2();
    $$(w, 'div.size-row').forEach((row) => {
      const control = row.querySelector(':scope > div.size-control');
      const kids = [...control.children].map((c) => c.tagName + (c.matches('input') ? `[${c.type}]` : '') + (c.matches('.visually-hidden') ? '.visually-hidden' : ''));
      expect(kids).toEqual(['LABEL.visually-hidden', 'INPUT[range]', 'DIV']); // Changed 22 Dec: the tape measure you see
      expect(control.querySelector('input.size-slider')).not.toBeNull();
      expect(control.querySelector('input[type="text"]')).toBeNull();
    });
  });

  it('DOM order equals the visible order: label, text field, unit, slider', async () => {
    const w = await step2();
    $$(w, 'div.size-row').forEach((row) => {
      const seq = [row.querySelector('label'), row.querySelector('input[type="text"]'), row.querySelector('span.unit'), row.querySelector('input.size-slider')];
      for (let i = 0; i < 3; i += 1) expect(!!(seq[i].compareDocumentPosition(seq[i + 1]) & w.Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    });
  });

  it('the hint "of typ de maat" is gone, but the text field keeps its label', async () => {
    const w = await step2();
    expect(w.document.querySelector('.size-hint')).toBeNull();
    expect(w.document.querySelector('main').textContent).not.toMatch(/of typ de maat/);
    expect(w.document.querySelector('label[for="breedte"]')).not.toBeNull();
    expect(w.document.querySelector('label[for="hoogte"]')).not.toBeNull();
  });

  it('the CSS keeps little white space around a size row (gap and bottom margin at most 16px)', () => {
    const body = [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(',').some((s) => s.trim() === '.size-row')).map((m) => m[2]).join(' ');
    const gap = body.match(/(?:^|[\s;])gap\s*:\s*([\d.]+)(px|rem)/);
    const margin = body.match(/margin(?:-bottom)?\s*:\s*(?:0\s+0\s+)?([\d.]+)(px|rem)/);
    // Changed 22 Dec: the row is a card without a gap between the tape and the value.
    if (gap) expect(px(gap[1] + gap[2])).toBeLessThanOrEqual(16);
    expect(margin, '.size-row has no margin-bottom').not.toBeNull();
    expect(px(margin[1] + margin[2])).toBeLessThanOrEqual(16);
  });
});

describe('twee decimalen bij typen', () => {
  it.each(['5', '5,5', '5,45', '5.45'])('typing %s is valid and the field stays as typed', async (typed) => {
    const w = await step2();
    fire(w, 'breedte', typed);
    expect(w.document.getElementById('breedte').value).toBe(typed);
    expect(w.document.getElementById('breedte-schuif').getAttribute('aria-valuetext')).not.toBe('ongeldige waarde');
  });

  it('typed 5,46 puts the slider on the nearest multiple of 5 cm (545) and reads 5,46 meter aloud', async () => {
    const w = await step2();
    fire(w, 'breedte', '5,46');
    expect(w.document.getElementById('breedte-schuif').value).toBe('545');
    expect(w.document.getElementById('breedte-schuif').getAttribute('aria-valuetext')).toBe('5,46 meter');
  });

  it('three decimals are refused', async () => {
    const w = await step2();
    fire(w, 'breedte', '5,456');
    expect(w.document.getElementById('breedte-schuif').getAttribute('aria-valuetext')).toBe('ongeldige waarde');
  });
});

describe('Jouw stappen op mobiel', () => {
  it('has no 2-column media query for .your-steps ol and keeps 4 equal columns on every width', () => {
    expect(css).not.toMatch(/@media\s*\(max-width:\s*30em\)\s*\{[^}]*\.your-steps\s+ol[^}]*repeat\(\s*2/);
    expect(css).toMatch(/\.your-steps\s+ol\s*\{[^}]*repeat\(\s*4\s*,\s*minmax\(0,\s*1fr\)\s*\)/);
  });

  it('on narrow screens .step-label is at least 0.8125rem', () => {
    const base = [...css.matchAll(/(?:^|\})\s*([^{}@]*\.step-label[^{}]*)\{([^{}]*)\}/g)].map((m) => m[2]).join(' ');
    const inherited = css.match(/\.your-steps\s+li\s*\{[^}]*font-size\s*:\s*([\d.]+)rem/);
    const own = base.match(/font-size\s*:\s*([\d.]+)rem/);
    const size = own ? parseFloat(own[1]) : inherited ? parseFloat(inherited[1]) : 0;
    expect(size).toBeGreaterThanOrEqual(0.8125);
    expect(base).toMatch(/font-size\s*:/); // set explicitly on .step-label, not left to inheritance
  });
});
