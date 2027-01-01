// Changed: feedback demo T2 twee decimalen - sizes show two decimals (4,00), slider step 5 cm; assertions kept.
// Changed: feedback demo T2 meters - typed sizes, field values and units are now meters with a comma (cm -> m, '400' -> '4,0'); assertions kept.
// US-03.9 deel 3: voortgangsbalk, "Jouw stappen", adviseur met ballon, laatste scherm en reviewpunten.
//
// Conventions (the build must follow these):
// - <ol class="progress-bar"> with 3 <li> (Beschrijf, Plan, Haal op, each with its digit). The current
//   li has aria-current="step"; earlier ones have class is-done. It is the ONLY aria-current="step".
// - <section class="your-steps"> with heading "Jouw stappen" and <ol> of 4 <li>: Klus, Ruimte, title of
//   question 3, title of question 4 (Changed: feedback demo T2: short labels step3.label / step4.label). Done: is-done,
//   .step-number "✓", one <button class="step-button" aria-label="Wijzig <label>"> with .step-label and .step-value.
//   Current: is-current + .visually-hidden "nu bezig". Future: is-todo + .visually-hidden "nog te doen", no button.
//   <p class="step-count">Stap N van 4</p> lives in this section.
// - <aside class="planner-advisor"> with <img> (alt/src from data.advisors) and <p class="advisor-bubble">.
// - Step 4: <a class="btn-primary" href="klusplan.html">Bekijk mijn klusplan</a> and a link to winkel.html.
// - planner-logic.js exports MIN_CM and MAX_CM.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const html = readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const logicPath = resolve(root, 'src/js/planner-logic.js');

async function open(search = '', hash = '') {
  const dom = new JSDOM(html, { url: 'http://localhost/klusplanner.html' + search + hash });
  const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
  initPlanner({ document: dom.window.document, data, search });
  return dom.window;
}
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const btn = (w, name) => $$(w, 'button').find((b) => flat(b.textContent).toLowerCase() === name.toLowerCase());
const next = (w) => btn(w, 'Volgende').click();
function setValue(w, id, value) {
  const el = w.document.getElementById(id);
  el.value = value;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
}
function pick(w, index = 0) {
  const r = $$(w, 'main input[type="radio"]')[index];
  r.checked = true;
  r.dispatchEvent(new w.Event('change', { bubbles: true }));
}
// Walks to a step with valid answers (300 x 400, first radio each time).
async function toStep(project, step) {
  const w = await open('?project=' + project);
  // Fixed on purpose (not copied from the code): walls and shelves measure a height, a floor a length.
  const second = project === 'laminaat-leggen' ? 'lengte' : 'hoogte';
  if (step >= 2) next(w);
  if (step >= 3) {
    setValue(w, 'breedte', '3,0');
    setValue(w, second, '4,0');
    next(w);
  }
  if (step >= 4) {
    pick(w);
    next(w);
    pick(w);
  }
  return w;
}
const questions = async (project) => (await import(/* @vite-ignore */ logicPath)).getStepQuestions(project);
const progressItems = (w) => $$(w, 'ol.progress-bar > li');
const stepItems = (w) => $$(w, '.your-steps ol > li');
const bubble = (w) => flat($(w, '.planner-advisor .advisor-bubble')?.textContent);

describe('US-03.9 voortgangsbalk (A)', () => {
  it('shows a progress bar with Beschrijf, Plan and Haal op with digits 1, 2, 3', async () => {
    const w = await open('?project=muur-schilderen');
    const items = progressItems(w);
    expect(items.length).toBe(3);
    ['Beschrijf', 'Plan', 'Haal op'].forEach((name, i) => {
      expect(flat(items[i].textContent)).toContain(name);
      expect(flat(items[i].textContent)).toContain(String(i + 1));
    });
  });

  it.each([
    [1, 0],
    [2, 1],
    [3, 1],
    [4, 2],
  ])('on step %i the item %i is the current one, exactly one aria-current="step" in the planner', async (step, index) => {
    const w = await toStep('muur-schilderen', step);
    const items = progressItems(w);
    expect(items[index].getAttribute('aria-current')).toBe('step');
    expect($$(w, '.planner [aria-current="step"]').length).toBe(1);
    items.forEach((li, i) => expect(li.classList.contains('is-done'), `li ${i}`).toBe(i < index));
  });

  it('keeps the text "Stap N van 4" (Changed: feedback demo T2 - now inside Jouw stappen)', async () => {
    const w = await toStep('muur-schilderen', 3);
    expect(flat($(w, 'section.your-steps').textContent)).toMatch(/Stap 3 van 4/);
  });
});

describe('US-03.9 Jouw stappen (B) - compact version (feedback demo T2)', () => {
  const stepsText = (w) => flat($(w, 'section.your-steps')?.textContent);
  const hiddenText = (li) => flat([...li.querySelectorAll('.visually-hidden')].map((e) => e.textContent).join(' '));
  const visibleText = (li) => {
    const clone = li.cloneNode(true);
    clone.querySelectorAll('.visually-hidden').forEach((e) => e.remove());
    return flat(clone.textContent);
  };
  const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8');

  it('Changed: feedback demo T2 - lists 4 items with short labels: Klus, Ruimte, label of step 3 and label of step 4', async () => {
    const w = await toStep('laminaat-leggen', 2);
    expect(flat($(w, 'section.your-steps h2')?.textContent)).toBe('Jouw stappen');
    const q = await questions('laminaat-leggen');
    const items = stepItems(w);
    expect(items.length).toBe(4);
    ['Klus', 'Ruimte', q.step3.label, q.step4.label].forEach((label, i) => {
      expect(flat(items[i].querySelector('.step-label')?.textContent)).toBe(label);
      // The long question is no longer the label.
      if (i >= 2) expect(flat(items[i].textContent)).not.toContain(i === 2 ? q.step3.title : q.step4.title);
    });
  });

  it.each(['muur-schilderen', 'laminaat-leggen', 'rek-ophangen', 'badkamer-betegelen'])(
    'getStepQuestions(%s) gives a short unique label (1 word, max 14 characters) for step 3 and step 4',
    async (project) => {
      const q = await questions(project);
      for (const key of ['step3', 'step4']) {
        expect(typeof q[key].label, key).toBe('string');
        expect(q[key].label.trim()).toBe(q[key].label);
        expect(q[key].label.length).toBeGreaterThan(0);
        expect(q[key].label.length).toBeLessThanOrEqual(14);
        expect(q[key].label).not.toMatch(/\s/);
      }
      expect(q.step3.label).not.toBe(q.step4.label);
      expect(['Klus', 'Ruimte']).not.toContain(q.step3.label);
      expect(['Klus', 'Ruimte']).not.toContain(q.step4.label);
    }
  );

  it.each([1, 2, 3, 4])('step %i shows "Stap N van 4" inside Jouw stappen, in a p.step-count', async (step) => {
    const w = await toStep('muur-schilderen', step);
    expect(flat($(w, 'section.your-steps .step-count')?.textContent)).toBe(`Stap ${step} van 4`);
  });

  it('"Stap N van 4" appears exactly once on the page, not as a separate line at the top of the planner', async () => {
    const w = await toStep('muur-schilderen', 3);
    expect(flat(w.document.body.textContent).match(/Stap \d van 4/g)).toEqual(['Stap 3 van 4']);
    expect($(w, '.planner p.progress')).toBeNull();
  });

  it('the 4 steps sit in one row: the CSS of ".your-steps ol" uses grid or flex with several columns', () => {
    const rule = [...css.matchAll(/(^|\})\s*([^{}]*\.your-steps\s+ol[^{}]*)\{([^}]*)\}/g)].map((m) => m[3]).join(' ');
    const grid = /display:\s*grid/.test(rule) && /grid-template-columns:[^;]*(repeat\(\s*(4|2|auto-fit|auto-fill)|\d+fr[^;]*\d+fr|\s1fr\s+1fr)/.test(rule);
    const flex = /display:\s*flex/.test(rule) && !/flex-direction:\s*column/.test(rule);
    expect(grid || flex, rule).toBe(true);
  });

  it('every item has a numbered bubble (1-4) and a label; no long "nog te doen" or "nu bezig" text is visible', async () => {
    const w = await toStep('muur-schilderen', 2);
    stepItems(w).forEach((li, i) => {
      const bubbleEl = li.querySelector('.step-number');
      expect(bubbleEl, `li ${i}`).not.toBeNull();
      if (i >= 1) expect(flat(bubbleEl.textContent)).toBe(String(i + 1));
      expect(li.querySelector('.step-label')).not.toBeNull();
      expect(visibleText(li)).not.toMatch(/nog te doen|nu bezig/i);
    });
    expect(flat(stepItems(w)[0].querySelector('.step-number').textContent)).toBe('✓');
  });

  it('on step 3: Klus and Ruimte are is-done with ✓ and a .step-value, step 3 is-current "nu bezig", step 4 is-todo "nog te doen" (hidden text only)', async () => {
    const w = await toStep('muur-schilderen', 3);
    const items = stepItems(w);
    expect(items[0].classList.contains('is-done')).toBe(true);
    expect(flat(items[0].querySelector('.step-number').textContent)).toBe('✓');
    expect(flat(items[0].querySelector('.step-value').textContent)).toBe('Muur schilderen');
    expect(items[1].classList.contains('is-done')).toBe(true);
    expect(flat(items[1].querySelector('.step-value').textContent)).toBe('3,00 × 4,00 m');
    expect(items[2].classList.contains('is-current')).toBe(true);
    expect(flat(items[2].querySelector('.step-number').textContent)).toBe('3');
    expect(hiddenText(items[2])).toContain('nu bezig');
    expect(items[2].querySelector('.step-value')).toBeNull();
    expect(items[3].classList.contains('is-todo')).toBe(true);
    expect(hiddenText(items[3])).toContain('nog te doen');
    expect(items[3].querySelector('.step-value')).toBeNull();
    [2, 3].forEach((i) => expect(items[i].querySelector('button')).toBeNull());
    expect(items[0].classList.contains('is-current')).toBe(false);
    expect(items[3].classList.contains('is-done')).toBe(false);
  });

  it('the done value has no check mark text and no "wijzig" text next to it', async () => {
    const w = await toStep('muur-schilderen', 3);
    const items = stepItems(w);
    [0, 1].forEach((i) => {
      expect(flat(items[i].querySelector('.step-value').textContent)).not.toMatch(/✓|wijzig/i);
      expect(visibleText(items[i])).not.toMatch(/wijzig/i);
    });
  });

  it('there is no visible "nog te doen" or "nu bezig" text anywhere in Jouw stappen', async () => {
    for (const step of [1, 2, 3, 4]) {
      const w = await toStep('muur-schilderen', step);
      stepItems(w).forEach((li) => expect(visibleText(li)).not.toMatch(/nog te doen|nu bezig/i));
    }
  });

  it('a done step is one button (type=button, class step-button) named "Wijzig <label>" showing label and value', async () => {
    const w = await toStep('muur-schilderen', 3);
    const items = stepItems(w);
    [[0, 'Klus', 'Muur schilderen'], [1, 'Ruimte', '3,00 × 4,00 m']].forEach(([i, label, value]) => {
      const buttons = items[i].querySelectorAll('button');
      expect(buttons.length).toBe(1);
      const b = buttons[0];
      expect(b.getAttribute('type')).toBe('button');
      expect(b.classList.contains('step-button')).toBe(true);
      // Changed: review compact step row - the value is part of the accessible name (WCAG 2.5.3, screen readers).
      expect(b.getAttribute('aria-label')).toBe(`Wijzig ${label}: ${value}`);
      expect(flat(b.textContent)).toContain(label);
      expect(flat(b.textContent)).toContain(value);
      expect(b.querySelector('.step-value')).not.toBeNull();
    });
    expect($$(w, '.your-steps a, .your-steps .btn-link').length).toBe(0);
  });

  it('TC-03.9.d: Changed: feedback demo T2 - the Ruimte button on step 3 goes to step 2 (#stap-2) and keeps the sizes', async () => {
    const w = await toStep('muur-schilderen', 3);
    stepItems(w)[1].querySelector('button.step-button').click();
    expect(w.location.hash).toBe('#stap-2');
    expect(stepsText(w)).toContain('Stap 2 van 4');
    expect(w.document.getElementById('breedte').value).toBe('3,0');
    expect(w.document.getElementById('hoogte').value).toBe('4,0');
  });

  it('Changed: feedback demo T2 - the Klus button goes to step 1 and keeps the chosen project', async () => {
    const w = await toStep('muur-schilderen', 3);
    stepItems(w)[0].querySelector('button.step-button').click();
    expect(w.location.hash).toBe('#stap-1');
    expect($(w, 'select#project').value).toBe('muur-schilderen');
  });

  it('on step 4 the answer of question 3 is shown as done value and step 4 is current', async () => {
    const w = await toStep('muur-schilderen', 4);
    const q = await questions('muur-schilderen');
    const items = stepItems(w);
    expect(items[2].classList.contains('is-done')).toBe(true);
    expect(flat(items[2].querySelector('.step-value').textContent)).toBe(q.step3.options[0]);
    expect(items[3].classList.contains('is-current')).toBe(true);
    expect(hiddenText(items[3])).toContain('nu bezig');
  });

  it('a step that is not validly answered is not done (step 1 without a project): current, no button', async () => {
    const w = await open();
    const items = stepItems(w);
    expect(items[0].classList.contains('is-current')).toBe(true);
    expect(items[0].classList.contains('is-done')).toBe(false);
    expect(flat(items[0].querySelector('.step-number').textContent)).toBe('1');
    expect(items[0].querySelector('button')).toBeNull();
    [1, 2, 3].forEach((i) => expect(items[i].classList.contains('is-todo')).toBe(true));
  });

  it('still exactly one aria-current="step" in the planner (the progress bar)', async () => {
    for (const step of [1, 2, 3, 4]) {
      const w = await toStep('muur-schilderen', step);
      expect($$(w, '.planner [aria-current="step"]').length).toBe(1);
      expect($$(w, '.your-steps [aria-current]').length).toBe(0);
    }
  });
});

describe('US-03.9 adviseur met ballon (C)', () => {
  const advisorOf = (projectId) => {
    const id = data.projects.find((p) => p.id === projectId).advisorId;
    return data.advisors.find((a) => a.id === id);
  };

  it.each(['muur-schilderen', 'laminaat-leggen', 'badkamer-betegelen', 'rek-ophangen'])(
    'shows the advisor of %s with image from the data and a bubble with the name',
    async (project) => {
      const w = await open('?project=' + project);
      const advisor = advisorOf(project);
      const img = $(w, 'aside.planner-advisor img');
      expect(img.getAttribute('src')).toBe(advisor.image.src);
      expect(img.getAttribute('alt')).toBe(advisor.image.alt);
      expect(bubble(w)).toContain(advisor.name);
    }
  );

  it('without a chosen klus the general advisor Sofie shows up', async () => {
    const w = await open();
    expect(bubble(w)).toContain('Sofie');
    expect($(w, 'aside.planner-advisor img').getAttribute('src')).toBe(data.advisors.find((a) => a.id === 'a1').image.src);
  });

  it('the advisor changes when another klus is chosen in step 1', async () => {
    const w = await open('?project=muur-schilderen');
    const select = $(w, 'select#project');
    select.value = 'laminaat-leggen';
    select.dispatchEvent(new w.Event('change', { bubbles: true }));
    expect(bubble(w)).toContain('Joren');
    expect($(w, 'aside.planner-advisor img').getAttribute('alt')).toBe(advisorOf('laminaat-leggen').image.alt);
  });

  it('the bubble says something different on every step', async () => {
    const seen = new Set();
    for (const step of [1, 2, 3, 4]) {
      const w = await toStep('muur-schilderen', step);
      if (step === 1) expect(bubble(w)).toContain('Sofie'); // Changed 1 Jan: after that she just speaks, in the first person
      seen.add(bubble(w));
    }
    expect(seen.size).toBe(4);
  });
});

describe('US-03.9 laatste scherm (D)', () => {
  it('step 4 has a primary link "Bekijk mijn klusplan" to klusplan.html', async () => {
    const w = await toStep('muur-schilderen', 4);
    const link = $$(w, 'a').find((a) => flat(a.textContent) === 'Bekijk mijn klusplan');
    expect(link).toBeTruthy();
    expect(link.getAttribute('href')).toBe('klusplan.html');
    expect(link.classList.contains('btn-primary')).toBe(true);
  });

  it('step 4 has "Liever hulp? Praat met een adviseur" to winkel.html', async () => {
    const w = await toStep('muur-schilderen', 4);
    const link = $$(w, 'a').find((a) => flat(a.textContent) === 'Liever hulp? Praat met een adviseur');
    expect(link?.getAttribute('href')).toBe('winkel.html?klus=muur-schilderen');
  });

  it.each([1, 2, 3])('step %i has "Een adviseur helpt me" to winkel.html', async (step) => {
    const w = await toStep('muur-schilderen', step);
    const link = $$(w, 'main a').find((a) => flat(a.textContent) === 'Een adviseur helpt me');
    expect(link?.getAttribute('href')).toBe('winkel.html?klus=muur-schilderen');
  });

  it('the klusplan placeholder page exists with h1, announcement and link back to the planner', () => {
    const file = resolve(root, 'src/klusplan.html');
    expect(existsSync(file)).toBe(true);
    const doc = new JSDOM(readFileSync(file, 'utf8')).window.document;
    expect(flat(doc.querySelector('main h1').textContent)).toBe('Mijn klusplan');
    expect(flat(doc.querySelector('main').textContent)).toMatch(/volgende ronde/i);
    expect(doc.querySelector('main a[href="klusplanner.html"]')).not.toBeNull();
  });

  it('the klusplan page has the same header and footer as the planner page', () => {
    const file = resolve(root, 'src/klusplan.html');
    expect(existsSync(file)).toBe(true);
    const plan = new JSDOM(readFileSync(file, 'utf8')).window.document;
    const planner = new JSDOM(html).window.document;
    expect(plan.querySelector('header.site-header')).not.toBeNull();
    expect(plan.querySelector('header.site-header .profile-menu')).not.toBeNull();
    expect(plan.querySelector('footer.site-footer')).not.toBeNull();
    expect(flat(plan.querySelector('footer.site-footer').textContent)).toBe(flat(planner.querySelector('footer.site-footer').textContent));
  });
});

describe('US-03.9 reviewpunten (E)', () => {
  it('step 1 has select#project', async () => {
    const w = await open();
    expect($(w, 'select#project')).not.toBeNull();
  });

  it('step 2 has input#breedte and input#hoogte with label "Hoogte in m" for muur-schilderen', async () => {
    const w = await toStep('muur-schilderen', 2);
    expect($(w, 'input#breedte')).not.toBeNull();
    expect($(w, 'input#hoogte')).not.toBeNull();
    expect($(w, 'input#lengte')).toBeNull();
    expect(flat($(w, 'label[for="hoogte"]').textContent)).toBe('Hoogte in m');
  });

  it('step 2 has input#breedte and input#lengte for laminaat-leggen', async () => {
    const w = await toStep('laminaat-leggen', 2);
    expect($(w, 'input#breedte')).not.toBeNull();
    expect($(w, 'input#lengte')).not.toBeNull();
  });

  it.each(['muur-schilderen', 'laminaat-leggen', 'rek-ophangen', 'badkamer-betegelen'])(
    'steps 3 and 4 of %s have exactly the radios of getStepQuestions, a legend with the real question and no text fields',
    async (project) => {
      const q = await questions(project);
      for (const [step, key] of [[3, 'step3'], [4, 'step4']]) {
        const w = await toStep(project, step);
        const radios = $$(w, 'main input[type="radio"]');
        expect(radios.map((r) => r.value)).toEqual([...q[key].options, 'Iets anders']); // US-03.19: own answer as last option
        expect(radios.length).toBeGreaterThanOrEqual(2);
        // Only the hidden own-answer field of US-03.19 is a text field.
        expect($$(w, `main input:not([type="radio"]):not(#antwoord${step}-anders), main select, main textarea`).length).toBe(0);
        const legend = radios[0].closest('fieldset').querySelector('legend');
        expect(flat(legend.textContent)).toBe(q[key].title);
        expect(flat(legend.textContent)).not.toMatch(/Kies wat past/);
      }
    }
  );

  it('planner-logic exports MIN_CM and MAX_CM and step 2 names those limits', async () => {
    const logic = await import(/* @vite-ignore */ logicPath);
    expect(typeof logic.MIN_CM).toBe('number');
    expect(typeof logic.MAX_CM).toBe('number');
    const w = await toStep('muur-schilderen', 2);
    const t = flat($(w, '.planner').textContent);
    // Changed: feedback demo T2 meters - the limits are shown in meters ("2 en 8 m"), not in cm.
    // Changed: feedback demo T2 grens - limits are 0,5 and 20 m (MIN_CM 50, MAX_CM 2000).
    expect(logic.MIN_CM).toBe(50);
    expect(logic.MAX_CM).toBe(2000);
    expect(t).toContain('tussen 0,5 en 20 m');
  });

  it('the result says the unit once: "3 liter verf", never "(liter)"', async () => {
    const w = await toStep('muur-schilderen', 4);
    const result = flat($(w, '#plan-result').textContent);
    expect(result).toContain('3 liter verf');
    expect(result.match(/liter/g).length).toBe(1);
  });

  it.each(['muur-schilderen', 'laminaat-leggen', 'rek-ophangen', 'badkamer-betegelen'])('the result of %s has no unit in brackets', async (project) => {
    const w = await toStep(project, 4);
    expect(flat($(w, '#plan-result').textContent)).not.toMatch(/\((liter|pak|bevestiging|m2|m²)\)/i);
  });

  it('the intro of klusplanner.html and the text of step 2 do not ask "hoe groot is je ruimte?"', async () => {
    const doc = new JSDOM(html).window.document;
    expect(flat(doc.querySelector('.planner-intro').textContent)).not.toMatch(/hoe groot is je ruimte/i);
    const w = await toStep('muur-schilderen', 2);
    $$(w, '.planner p').forEach((p) => expect(flat(p.textContent)).not.toMatch(/hoe groot is je ruimte/i));
  });
});

describe('review compact step row: narrow screens and clarity', () => {
  const stylesheet = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rulesFor = (selectorPart) =>
    [...stylesheet.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].filter((m) => m[1].includes(selectorPart)).map((m) => m[2]).join(' ');

  it('label and value may wrap: no nowrap and no ellipsis on .step-label and .step-value', () => {
    for (const part of ['.step-label', '.step-value']) {
      const body = rulesFor(part);
      expect(body, part).not.toMatch(/white-space\s*:\s*nowrap/);
      expect(body, part).not.toMatch(/text-overflow\s*:\s*ellipsis/);
    }
  });

  // Changed: feedback demo T2 horizontaal - the 2 x 2 grid on narrow screens is gone: no media query makes .your-steps ol 2 columns.
  it('on narrow screens the step row stays one row of 4: no max-width media query turns it into 2 columns', () => {
    const narrow = [...stylesheet.matchAll(/@media\s*\(max-width:\s*([\d.]+)(em|px)\)\s*\{([\s\S]*?\})\s*\}/g)];
    const hit = narrow.find((m) => /\.your-steps\s+ol[^{}]*\{[^}]*repeat\(\s*2\s*,/.test(m[3]));
    expect(hit, 'a max-width media query still makes .your-steps ol 2 columns').toBeFalsy();
    expect(rulesFor('.your-steps ol')).toMatch(/repeat\(\s*4\s*,/);
  });

  it('a step still to do has no background, so the current step stands out', () => {
    const todo = [...stylesheet.matchAll(/([^{}@]*\.is-todo\s*)\{([^{}]*)\}/g)].filter((m) => !/\.step-number/.test(m[1])).map((m) => m[2]).join(' ');
    expect(todo).not.toMatch(/background/);
  });

  it('a done step shows that it can be clicked (hover or underline style on .step-button)', () => {
    expect(stylesheet).toMatch(/\.step-button:hover|\.step-button[^{}]*\{[^}]*text-decoration\s*:\s*underline/);
  });

  it.each(['muur-schilderen', 'laminaat-leggen', 'rek-ophangen', 'badkamer-betegelen'])(
    '%s has clear short labels (not the vague "Tegelen" or "Belasting")',
    async (project) => {
      const q = await questions(project);
      for (const label of [q.step3.label, q.step4.label]) expect(['Tegelen', 'Belasting']).not.toContain(label);
    }
  );
});

describe('feedback demo T2: hierarchy of the two progress indicators', () => {
  it.each([1, 2, 3, 4])('step %i: the big progress bar comes first, "Jouw stappen" directly under it, both above the question', async (step) => {
    const w = await toStep('muur-schilderen', step);
    const top = $(w, '.planner > .planner-top');
    expect(top, 'no .planner-top').not.toBeNull();
    const kids = [...top.children].map((c) => c.tagName + (c.className ? '.' + c.className.split(' ')[0] : ''));
    expect(kids).toEqual(['OL.progress-bar', 'SECTION.your-steps']);
    // Both are before the question (h2) and the advisor in document order.
    const order = [...w.document.querySelectorAll('.planner h2, .planner-advisor, .planner-top')];
    const topIndex = order.indexOf(top);
    const questionIndex = order.findIndex((n) => n.matches('h2[tabindex="-1"]'));
    const advisorIndex = order.findIndex((n) => n.matches('.planner-advisor'));
    expect(topIndex).toBeLessThan(questionIndex);
    expect(topIndex).toBeLessThan(advisorIndex);
  });

  it('"Jouw stappen" is no longer inside the side column and the columns come after the top block', async () => {
    const w = await toStep('muur-schilderen', 2);
    expect($(w, '.planner-side .your-steps')).toBeNull();
    const kids = [...$(w, '.planner').children].map((c) => c.classList[0]);
    expect(kids).toEqual(['planner-top', 'planner-columns']);
    expect([...$(w, '.planner-columns').children].map((c) => c.className)).toEqual(['planner-main', 'planner-side']);
  });

  it('the big bar is named as the journey, so it reads as the top level', async () => {
    const w = await toStep('muur-schilderen', 1);
    expect($(w, 'ol.progress-bar').getAttribute('aria-label')).toMatch(/traject/i);
  });

  it('the progress bar is not inside the question column any more (still exactly one aria-current="step")', async () => {
    const w = await toStep('muur-schilderen', 3);
    expect($(w, '.planner-main ol.progress-bar')).toBeNull();
    expect($$(w, '.planner [aria-current="step"]').length).toBe(1);
  });
});

