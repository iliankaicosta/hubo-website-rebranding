// Changed: feedback demo T2 twee decimalen - sizes show two decimals (4,00), slider step 5 cm; assertions kept.
// Feedback demo T2: sizes in meters with a comma, cleaner size rows. Internally everything stays cm.
// Conventions (the build must follow these):
// - planner-logic.js exports parseMeters(text) -> cm (rounded to whole cm) or null, accepts comma and dot,
//   and formatMeters(cm) -> '5,5' (1 decimal, comma).
// - Step 2: each size is <div class="size-row"> (no own border) with DOM order: label, text field, slider.
//   Header line (.size-head?) not tested; inside the row: <output class="size-readout" for="<id> <id>-schuif" aria-hidden="true">'4,0 m'</output>
//   and <span class="unit">m</span> next to the text field. Text fields have inputmode="decimal".
// - Typed values are not rounded to 10 cm: 5,45 is valid (545 cm). The slider shows the nearest step,
//   aria-valuetext shows the real value ('5,45 meter'); invalid/empty gives aria-valuetext 'ongeldige waarde'.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const html = readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const logic = () => import(/* @vite-ignore */ resolve(root, 'src/js/planner-logic.js'));

async function open(search) {
  const dom = new JSDOM(html, { url: 'http://localhost/klusplanner.html' + search });
  const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
  initPlanner({ document: dom.window.document, data, search });
  return dom.window;
}
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const btn = (w, name) => $$(w, 'button').find((b) => flat(b.textContent).toLowerCase() === name.toLowerCase());
const next = (w) => btn(w, 'Volgende').click();
const fire = (w, id, value) => {
  const el = w.document.getElementById(id);
  el.value = value;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
};
async function step2(project = 'muur-schilderen') {
  const w = await open('?project=' + project);
  next(w);
  return w;
}
const stepValue = (w) => flat($$(w, '.your-steps ol > li')[1].querySelector('.step-value').textContent);

// A product can have cm in its name ("Verfroller 18 cm"); your own sizes are in meters.
function ownWords(w) {
  const main = $(w, 'main').cloneNode(true);
  main.querySelectorAll('.needs-list').forEach((list) => list.remove());
  return main.textContent;
}

describe('parseMeters and formatMeters', () => {
  it.each([
    ['5,5', 550], ['5.5', 550], ['5', 500], ['5,45', 545], ['2,0', 200], ['8', 800], [' 4,0 ', 400], ['3,46', 346],
    // Changed: feedback demo T2 grens
    ['0,5', 50], ['20', 2000], ['12', 1200], ['1,9', 190], ['8,1', 810], ['19,99', 1999],
  ])('parseMeters(%j) gives %i cm', async (text, cm) => {
    const { parseMeters } = await logic();
    expect(parseMeters(text)).toBe(cm);
  });

  // Changed: reviewer feedback - more than two decimals (like 3,456 or 1,995) are refused, so rounding at the limits is predictable.
  it.each(['', 'abc', '450', '0,49', '20,01', '5,5,5', '-3', '5 m', '3,456', '1,995', '2,005'])('parseMeters(%j) gives null', async (text) => {
    const { parseMeters } = await logic();
    expect(parseMeters(text)).toBeNull();
  });

  it.each([[550, '5,50'], [400, '4,00'], [345, '3,45'], [200, '2,00'], [800, '8,00'], [260, '2,60']])('formatMeters(%i) gives %s', async (cm, text) => {
    const { formatMeters } = await logic();
    expect(formatMeters(cm)).toBe(text);
  });
});

describe('stap 2 in meters (feedback demo T2)', () => {
  it.each([
    ['muur-schilderen', 'hoogte', 'Hoogte', 'hoogte'],
    ['laminaat-leggen', 'lengte', 'Lengte', 'lengte'],
  ])('%s: labels and explanation speak meters', async (project, id, Cap, word) => {
    const w = await step2(project);
    expect(flat($(w, 'label[for="breedte"]').textContent)).toBe('Breedte in m');
    expect(flat($(w, `label[for="${id}"]`).textContent)).toBe(`${Cap} in m`);
    expect(flat($(w, 'main').textContent)).toContain(`Meet de breedte en de ${word} op. Vul ze in meter (m) in, tussen 0,5 en 20 m.`); // Changed: feedback demo T2 grens
  });

  it('the text fields have inputmode="decimal" and start at 4,00 and 3,00', async () => {
    const w = await step2();
    for (const id of ['breedte', 'hoogte']) expect($(w, `#${id}`).getAttribute('inputmode')).toBe('decimal');
    expect($(w, '#breedte').value).toBe('4,00');
    expect($(w, '#hoogte').value).toBe('3,00');
  });

  it.each([['5,5', 550], ['5.5', 550], ['5', 500]])('typing %s is valid and ends up as the right size', async (typed, cm) => {
    const w = await step2();
    fire(w, 'breedte', typed);
    expect($(w, '#breedte-schuif').value).toBe(String(cm));
    next(w);
    expect(flat($(w, 'section.your-steps .step-count').textContent)).toBe('Stap 3 van 4');
    expect(stepValue(w).startsWith(`${(cm / 100).toFixed(2).replace('.', ',')} ×`)).toBe(true);
  });

  // Changed: feedback demo T2 grens - '1,9' and '8,1' are valid now; '0,49' and '20,01' are not.
  it.each(['450', 'abc', '0,49', '20,01', '0'])('typing %s shows the error with "tussen 0,5 en 20 m" and stays on step 2', async (bad) => {
    const w = await step2();
    fire(w, 'breedte', bad);
    next(w);
    expect(flat($(w, 'section.your-steps .step-count').textContent)).toBe('Stap 2 van 4');
    expect(flat($(w, '[role="alert"]').textContent)).toContain('tussen 0,5 en 20 m');
  });

  it('typing 5,45 keeps the typed text, moves the slider to 550 and reads the real value aloud', async () => {
    const w = await step2();
    fire(w, 'breedte', '5,45');
    expect($(w, '#breedte').value).toBe('5,45');
    // Changed: feedback demo T2 twee decimalen - slider step is 5 cm, so 5,45 lands on 545.
    expect($(w, '#breedte-schuif').value).toBe('545');
    expect($(w, '#breedte-schuif').getAttribute('aria-valuetext')).toBe('5,45 meter');
    next(w);
    expect(stepValue(w).startsWith('5,45 ×')).toBe(true);
  });

  it('an invalid or empty field gives the slider aria-valuetext "ongeldige waarde" and leaves it in place', async () => {
    const w = await step2();
    for (const bad of ['', 'abc', '450']) {
      fire(w, 'breedte', bad);
      expect($(w, '#breedte-schuif').getAttribute('aria-valuetext'), bad).toBe('ongeldige waarde');
      expect($(w, '#breedte-schuif').value, bad).toBe('400');
    }
    fire(w, 'breedte', '5,5');
    expect($(w, '#breedte-schuif').getAttribute('aria-valuetext')).toBe('5,50 meter');
  });

  it('Jouw stappen shows 4,00 × 3,00 m after step 2 and the result shows m² with a comma', async () => {
    const w = await step2();
    next(w);
    expect(stepValue(w)).toBe('4,00 × 3,00 m');
    $(w, 'input[type="radio"]').click();
    next(w);
    expect($(w, '#plan-result').textContent).toContain('12,0 m²');
    expect(flat(ownWords(w))).not.toMatch(/\bcm\b/);
  });

  it('nowhere in step 2 does the visible text still say cm', async () => {
    const w = await step2();
    expect(flat($(w, 'main').textContent)).not.toMatch(/\bcm\b|centimeter/i);
  });
});

// Changed: feedback demo T2 grens - sizes between 0,5 and 20 m can be typed.
describe('grenzen van het typen (feedback demo T2)', () => {
  it.each(['1,9', '8,1', '12', '19,99', '0,5', '20'])('typing %s is valid and moves on to step 3', async (ok) => {
    const w = await step2();
    fire(w, 'breedte', ok);
    next(w);
    expect(flat($(w, 'section.your-steps .step-count').textContent)).toBe('Stap 3 van 4');
  });

  it('a room of 15 x 12 m gives a number result without cm', async () => {
    const w = await step2();
    fire(w, 'breedte', '15');
    fire(w, 'hoogte', '12');
    next(w);
    expect(stepValue(w)).toBe('15,00 × 12,00 m');
    $(w, 'input[type="radio"]').click();
    next(w);
    const result = flat($(w, '#plan-result').textContent);
    expect(result).toContain('180,0 m²');
    expect(result).not.toMatch(/NaN/);
    expect(result).toMatch(/\d+ (liter|pakken|bevestigingen|m²)/);
    expect(flat(ownWords(w))).not.toMatch(/\bcm\b|NaN/);
  });
});

describe('schonere maatrij (feedback demo T2)', () => {
  // Changed: feedback demo T2 een getal - DOM order is label, text field, unit, then slider.
  it.each([['muur-schilderen', 'hoogte'], ['laminaat-leggen', 'lengte']])('%s has two div.size-row, each with label, text field and slider in that order', async (project, sec) => {
    const w = await step2(project);
    const rows = $$(w, 'div.size-row');
    expect(rows.length).toBe(2);
    [['breedte', 'Breedte in m', 'Breedte schuifje'], [sec, null, null]].forEach(([id], i) => {
      const row = rows[i];
      const labels = [...row.querySelectorAll('label')];
      const text = row.querySelector(`input#${id}`);
      const slider = row.querySelector(`input#${id}-schuif`);
      expect(text, id).not.toBeNull();
      expect(slider, id).not.toBeNull();
      expect(labels[0].htmlFor).toBe(id);
      const follows = (a, b) => !!(a.compareDocumentPosition(b) & w.Node.DOCUMENT_POSITION_FOLLOWING);
      expect(follows(labels[0], text)).toBe(true);
      // Changed: feedback demo T2 een getal - DOM order equals the visual order (label, field, unit, slider).
      const unit = row.querySelector('span.unit');
      expect(follows(text, slider)).toBe(true);
      expect(follows(text, unit)).toBe(true);
      expect(follows(unit, slider)).toBe(true);
    });
  });

  it('the first label of a row is the visible one ("Breedte in m"), before "Breedte schuifje"', async () => {
    const w = await step2();
    const labels = $$(w, 'div.size-row')[0].querySelectorAll('label');
    expect(flat(labels[0].textContent)).toBe('Breedte in m');
    expect(flat(labels[1].textContent)).toBe('Breedte schuifje');
  });

  // Changed: feedback demo T2 een getal - there is no size-readout any more (one number only).
  it('there is no output.size-readout: the value is shown once, in the text field', async () => {
    const w = await step2();
    expect($$(w, '.size-readout').length).toBe(0);
    expect($$(w, 'main output').length).toBe(0);
    fire(w, 'breedte-schuif', '550');
    expect($(w, '#breedte').value).toBe('5,50');
    expect($$(w, '.size-readout').length).toBe(0);
  });

  it('each text field is followed by a visible span.unit "m"', async () => {
    const w = await step2();
    $$(w, 'div.size-row').forEach((row) => {
      const unit = row.querySelector('span.unit');
      expect(unit).not.toBeNull();
      expect(flat(unit.textContent)).toBe('m');
      expect(unit.hasAttribute('hidden')).toBe(false);
    });
  });

  it('the row carries no border of its own (no inline border and no .field box)', async () => {
    const w = await step2();
    $$(w, 'div.size-row').forEach((row) => {
      expect(row.style.border).toBe('');
      expect(row.classList.contains('field')).toBe(false);
    });
  });
});
