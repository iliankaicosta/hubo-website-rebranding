// Changed: feedback demo T2 meters - typed sizes, field values and units are now meters with a comma (cm -> m, '400' -> '4,0'); assertions kept.
// Tests for US-03.2: the planner screen (src/klusplanner.html + src/js/planner.js).
//
// Conventions (the build must follow these):
// - klusplanner.html loads <script type="module" src="js/planner.js"> (besides main.js).
//   Module planner.js exports initPlanner({ document, data, search, storage }):
//   renders into <main id="inhoud"> of the given document, reading the project id from
//   `search` (e.g. "?project=muur-schilderen") and validating it against data.projects.
//   It only auto-starts itself when a real browser `document` exists (so importing it in
//   node does not crash). Rendering is synchronous.
// - The page has: a progress sentence in the text "Stap n van 4"; one <h2 tabindex="-1">
//   as step title (gets focus on each new step); a <button type="button"> "Volgende"
//   and, from step 2 on, "Terug".
// - Step 1 "Project": a <select> with a <label>; options have the project ids as value
//   (at least the 4 projects of the mockdata). Volgende needs a chosen project.
// - Step 2 title "Hoe groot is je ruimte?": two text inputs (type="text", not range/number)
//   with <label>s containing "breedte" and "lengte", in cm. Invalid: step stays,
//   an element with role="alert" explains what is wrong (and names the field).
//   Contains a link "Een adviseur helpt me" to winkel.html.
// - Step 3 and 4: title from getStepQuestions(project), options as radio buttons inside a
//   <fieldset> with <legend>. Step 4 shows the result in an element with id="plan-result"
//   with quantity and unit text: "liter", "pak", "bevestiging" or "m2"/"m²".
// - Unknown ?project=: a message (role="status") that says the project is not found, and
//   the select with all projects stays available.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const html = readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const PROJECTS = ['muur-schilderen', 'laminaat-leggen', 'rek-ophangen', 'badkamer-betegelen'];

async function open(search = '') {
  const dom = new JSDOM(html, { url: 'http://localhost/klusplanner.html' + search });
  const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
  initPlanner({ document: dom.window.document, data, search });
  return dom.window;
}

const $ = (w, sel) => w.document.querySelector(sel);
const text = (w) => w.document.body.textContent.replace(/\s+/g, ' ');
const button = (w, name) =>
  [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim().toLowerCase() === name.toLowerCase());
// Changed: feedback demo T2 - the question heading is the focusable h2 (the step overview above it has its own h2).
const title = (w) => $(w, 'main h2[tabindex="-1"]');
const field = (w, labelPart) => {
  // Changed: US-03.9 deel 3: the second size is called 'Hoogte' for muur-schilderen and rek-ophangen.
  const parts = labelPart === 'lengte' ? ['lengte', 'hoogte'] : [labelPart];
  const label = [...w.document.querySelectorAll('label')].find((l) => parts.some((x) => l.textContent.toLowerCase().includes(x)));
  if (!label) return null;
  return label.control || (label.htmlFor && w.document.getElementById(label.htmlFor));
};
function type(w, labelPart, value) {
  const el = field(w, labelPart);
  el.value = value;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
  el.dispatchEvent(new w.Event('change', { bubbles: true }));
}
function next(w) {
  button(w, 'Volgende').click();
}
function pickFirstRadio(w) {
  const r = $(w, 'main input[type="radio"]');
  if (r) {
    r.checked = true;
    r.dispatchEvent(new w.Event('change', { bubbles: true }));
    r.dispatchEvent(new w.Event('input', { bubbles: true }));
  }
}
function chooseProject(w, id) {
  const sel = $(w, 'main select');
  sel.value = id;
  sel.dispatchEvent(new w.Event('change', { bubbles: true }));
}
async function toStep2(projectId) {
  const w = await open('?project=' + projectId);
  next(w);
  return w;
}
async function toStep3(projectId, width = '3,0', height = '4,0') {
  const w = await toStep2(projectId);
  type(w, 'breedte', width);
  type(w, 'lengte', height);
  next(w);
  return w;
}
async function toStep4(projectId) {
  const w = await toStep3(projectId);
  pickFirstRadio(w);
  next(w);
  return w;
}

describe('US-03.2 page', () => {
  it('klusplanner.html is no placeholder anymore and loads planner.js as module', () => {
    expect(html).not.toMatch(/komt binnenkort/i);
    expect(html).toMatch(/<script[^>]*type="module"[^>]*src="js\/planner\.js"/);
    expect(html).toMatch(/js\/main\.js/);
  });
});

describe('US-03.2 steps and progress', () => {
  it('starts at step 1 of 4 with a project list of the 4 mockdata projects', async () => {
    const w = await open();
    expect(text(w)).toMatch(/stap 1 van 4/i);
    const values = [...w.document.querySelectorAll('main select option')].map((o) => o.value);
    for (const id of PROJECTS) expect(values).toContain(id);
  });

  it('chooses the project from ?project= in the list', async () => {
    const w = await open('?project=laminaat-leggen');
    expect($(w, 'main select').value).toBe('laminaat-leggen');
  });

  it('TC-03.2.a: the second step says "stap 2 van 4"', async () => {
    const w = await toStep2('muur-schilderen');
    expect(text(w)).toMatch(/stap 2 van 4/i);
  });

  it('TC-03.2.a: step 2 asks "Hoe groot is je ruimte?" and sizes in cm', async () => {
    const w = await toStep2('muur-schilderen');
    expect(title(w).textContent).toMatch(/Hoe groot is je ruimte\?/);
    expect(text(w)).toMatch(/meter/);
  });

  // Changed: feedback demo T2 schuifjes - text fields plus sliders.
  it('step 2 uses text fields plus sliders for breedte and lengte', async () => {
    const w = await toStep2('muur-schilderen');
    expect(w.document.querySelectorAll('main input[type="range"]').length).toBe(2);
    for (const part of ['breedte', 'lengte']) {
      const el = field(w, part);
      expect(el, part).not.toBeNull();
      expect(el.tagName).toBe('INPUT');
      expect(el.type).toBe('text');
    }
  });

  it('moves focus to the step title on every new step', async () => {
    const w = await toStep2('muur-schilderen');
    expect(w.document.activeElement).toBe(title(w));
    type(w, 'breedte', '3,0');
    type(w, 'lengte', '4,0');
    next(w);
    expect(w.document.activeElement).toBe(title(w));
  });
});

describe('US-03.2 validation of sizes', () => {
  it('TC-03.2.b: empty sizes keep me on step 2 and show an alert', async () => {
    const w = await toStep2('muur-schilderen');
    // Changed: feedback demo T2 schuifjes - the fields start filled in, so empty them first.
    type(w, 'breedte', '');
    type(w, 'lengte', '');
    next(w);
    expect(text(w)).toMatch(/stap 2 van 4/i);
    expect(title(w).textContent).toMatch(/Hoe groot is je ruimte\?/);
    const alert = $(w, '[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert.textContent.trim()).not.toBe('');
  });

  it('the alert says what is missing (breedte and hoogte for a wall)', async () => {
    const w = await toStep2('muur-schilderen');
    // Changed: feedback demo T2 schuifjes - the fields start filled in, so empty them first.
    type(w, 'breedte', '');
    type(w, 'lengte', '');
    next(w);
    const msg = [...w.document.querySelectorAll('[role="alert"]')].map((a) => a.textContent).join(' ').toLowerCase();
    // Changed: US-03.9 deel 3 (review point 5): the second size of a wall is its height.
    expect(msg).toMatch(/breedte/);
    expect(msg).toMatch(/hoogte/);
  });

  it.each([['abc'], ['0'], ['5000'], ['-300']])('keeps me on step 2 for width "%s"', async (bad) => {
    const w = await toStep2('muur-schilderen');
    type(w, 'breedte', bad);
    type(w, 'lengte', '4,0');
    next(w);
    expect(text(w)).toMatch(/stap 2 van 4/i);
    expect($(w, '[role="alert"]').textContent).toMatch(/0,5 en 20 m/); // Changed: feedback demo T2 grens
  });

  it('removes the alert after a valid correction', async () => {
    const w = await toStep2('muur-schilderen');
    // Changed: feedback demo T2 schuifjes - the fields start filled in, so empty them first.
    type(w, 'breedte', '');
    type(w, 'lengte', '');
    next(w);
    type(w, 'breedte', '3,0');
    type(w, 'lengte', '4,0');
    next(w);
    expect(text(w)).toMatch(/stap 3 van 4/i);
    expect($(w, '[role="alert"]')?.textContent.trim() || '').toBe('');
  });

  it('TC-03.2.c: 300 and 400 go to step 3', async () => {
    const w = await toStep3('muur-schilderen');
    expect(text(w)).toMatch(/stap 3 van 4/i);
  });
});

describe('US-03.2 back and adviser', () => {
  it('Terug from step 3 returns to step 2 and keeps the sizes', async () => {
    const w = await toStep3('muur-schilderen');
    button(w, 'Terug').click();
    expect(text(w)).toMatch(/stap 2 van 4/i);
    expect(field(w, 'breedte').value).toBe('3,0');
    expect(field(w, 'lengte').value).toBe('4,0');
  });

  it('Terug from step 2 returns to step 1', async () => {
    const w = await toStep2('muur-schilderen');
    button(w, 'Terug').click();
    expect(text(w)).toMatch(/stap 1 van 4/i);
  });

  it('step 2 offers "Een adviseur helpt me" as a link to winkel.html', async () => {
    const w = await toStep2('muur-schilderen');
    const link = [...w.document.querySelectorAll('main a')].find((a) => /Een adviseur helpt me/i.test(a.textContent));
    expect(link).toBeDefined();
    expect(link.getAttribute('href')).toMatch(/winkel\.html\?klus=muur-schilderen$/);
  });
});

describe('US-03.2 four projects, own questions and rule', () => {
  it('TC-03.2.d: step 3 and step 4 ask different questions per project', async () => {
    const signatures = [];
    for (const id of PROJECTS) {
      const w3 = await toStep3(id);
      const t3 = title(w3).textContent.trim();
      pickFirstRadio(w3);
      next(w3);
      const t4 = title(w3).textContent.trim();
      signatures.push(t3 + '|' + t4);
      expect(text(w3)).toMatch(/stap 4 van 4/i);
    }
    expect(new Set(signatures).size).toBe(PROJECTS.length);
  });

  it('TC-03.2.e: with 300 x 400 each project shows its own unit in the result', async () => {
    const expected = {
      'muur-schilderen': /liter/i,
      'laminaat-leggen': /pak/i,
      'rek-ophangen': /bevestiging/i,
      'badkamer-betegelen': /m2|m²/i,
    };
    for (const id of PROJECTS) {
      const w = await toStep4(id);
      const result = $(w, '#plan-result');
      expect(result, id).not.toBeNull();
      expect(result.textContent, id).toMatch(expected[id]);
      expect(result.textContent, id).toMatch(/\d/);
    }
  });

  it('TC-03.2.e: switching the project in step 1 changes the rule used', async () => {
    const w = await open('?project=muur-schilderen');
    chooseProject(w, 'laminaat-leggen');
    next(w);
    type(w, 'breedte', '3,0');
    type(w, 'lengte', '4,0');
    next(w);
    pickFirstRadio(w);
    next(w);
    expect($(w, '#plan-result').textContent).toMatch(/pak/i);
    expect($(w, '#plan-result').textContent).not.toMatch(/liter/i);
  });
});

describe('US-03.2 unknown project in the URL', () => {
  it('shows a friendly message and still offers the project list', async () => {
    const w = await open('?project=bestaat-niet');
    const status = $(w, '[role="status"]');
    expect(status).not.toBeNull();
    expect(status.textContent).toMatch(/niet|onbekend/i);
    const values = [...w.document.querySelectorAll('main select option')].map((o) => o.value);
    for (const id of PROJECTS) expect(values).toContain(id);
    expect(text(w)).toMatch(/stap 1 van 4/i);
  });

  it('does not show that message for a known project', async () => {
    const w = await open('?project=muur-schilderen');
    expect($(w, '[role="status"]')?.textContent.trim() || '').toBe('');
  });
});

describe('US-03.2 keyboard and labels', () => {
  const stepsOf = async (id) => [await open('?project=' + id), await toStep2(id), await toStep3(id)];

  it('every input and select has a label with text, on every step', async () => {
    for (const w of await stepsOf('muur-schilderen')) {
      const controls = [...w.document.querySelectorAll('main input:not([type="radio"]), main select')];
      for (const c of controls) {
        const labelled = c.labels && c.labels.length > 0 && c.labels[0].textContent.trim() !== '';
        expect(labelled, c.outerHTML).toBe(true);
      }
    }
  });

  it('radio options sit in a fieldset with a legend', async () => {
    const w = await toStep3('rek-ophangen');
    const radios = w.document.querySelectorAll('main input[type="radio"]');
    expect(radios.length).toBeGreaterThanOrEqual(2);
    radios.forEach((r) => {
      expect(r.closest('fieldset')?.querySelector('legend')?.textContent.trim()).toBeTruthy();
      expect(r.labels[0].textContent.trim()).not.toBe('');
    });
  });

  it('uses only native, keyboard-friendly controls (no positive tabindex, no clickable div)', async () => {
    for (const w of await stepsOf('muur-schilderen')) {
      expect(w.document.querySelectorAll('[tabindex]:not([tabindex="-1"]):not([tabindex="0"])').length).toBe(0);
      expect(w.document.querySelectorAll('div[onclick], span[onclick], [role="button"]:not(button)').length).toBe(0);
      w.document.querySelectorAll('main button').forEach((b) => expect(b.getAttribute('type')).toBe('button'));
    }
  });
});
