// Changed: feedback demo T2 twee decimalen - sizes show two decimals (4,00), slider step 5 cm; assertions kept.
// Changed: feedback demo T2 meters - typed sizes, field values and units are now meters with a comma (cm -> m, '400' -> '4,0'); assertions kept.
// Feedback demo T2: (A) choose a level in step 1, (B) sliders next to the sizes in step 2.
//
// Conventions (the build must follow these):
// - Step 1: <fieldset> with <legend>"Wat is jouw niveau?"</legend> and 3 radios name="niveau"
//   (labels Beginner, Gemiddeld, Gevorderd). Optional. Summary line:
//   "Niveau van deze klus: <niveau>. Geschatte tijd: <tijd>."
// - p.advisor-bubble in step 1 changes after a level choice (adviser name + level sentence).
// - <p class="level-note"> in step 1 when the chosen level is lower than the level of the job.
// - Step 2: next to each text field an <input type="range" class="size-slider" id="<veld>-schuif">
//   (min MIN_CM, max MAX_CM, step 10), label "Breedte schuifje" / "Hoogte schuifje" / "Lengte schuifje",
//   aria-valuetext "<waarde> cm". Fields start at 400 and 300.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const html = readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
// Changed: feedback demo T2 grens - the slider has its own limits (SLIDER_MIN_CM 50, SLIDER_MAX_CM 800).
const { SLIDER_MIN_CM, SLIDER_MAX_CM } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner-logic.js'));

async function open(search = '') {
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
const bubble = (w) => flat($(w, 'p.advisor-bubble')?.textContent);
const niveauRadios = (w) => $$(w, 'input[type="radio"][name="niveau"]');
const radioFor = (w, label) => niveauRadios(w).find((r) => flat(r.labels?.[0]?.textContent) === label);
function chooseLevel(w, label) {
  const r = radioFor(w, label);
  r.checked = true;
  r.dispatchEvent(new w.Event('change', { bubbles: true }));
  r.dispatchEvent(new w.Event('input', { bubbles: true }));
}
function setValue(w, id, value) {
  const el = w.document.getElementById(id);
  el.value = value;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
}
function drag(w, id, value) {
  const el = w.document.getElementById(id);
  el.value = String(value);
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
}
const second = (project) => (project === 'laminaat-leggen' ? 'lengte' : 'hoogte');
const SECOND_LABEL = { hoogte: 'Hoogte schuifje', lengte: 'Lengte schuifje' };

describe('niveau kiezen in stap 1 (A)', () => {
  it('shows a fieldset "Wat is jouw niveau?" with exactly 3 radios named niveau', async () => {
    const w = await open('?project=muur-schilderen');
    const radios = niveauRadios(w);
    expect(radios.length).toBe(3);
    const set = radios[0].closest('fieldset');
    expect(flat(set.querySelector('legend').textContent)).toBe('Wat is jouw niveau?');
    radios.forEach((r) => expect(set.contains(r)).toBe(true));
    expect($$(w, 'main input[type="radio"]').length).toBe(3);
  });

  it('labels the radios Beginner, Gemiddeld and Gevorderd, each reachable by keyboard', async () => {
    const w = await open('?project=muur-schilderen');
    expect(niveauRadios(w).map((r) => flat(r.labels?.[0]?.textContent))).toEqual(['Beginner', 'Gemiddeld', 'Gevorderd']);
    niveauRadios(w).forEach((r) => {
      expect(r.getAttribute('tabindex')).toBeNull();
      expect(r.disabled).toBe(false);
    });
  });

  it('sits below the project choice', async () => {
    const w = await open('?project=muur-schilderen');
    const select = $(w, 'select#project');
    const set = niveauRadios(w)[0].closest('fieldset');
    expect(select.compareDocumentPosition(set) & w.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('has no level preselected', async () => {
    const w = await open('?project=muur-schilderen');
    expect($(w, 'input[name="niveau"]:checked')).toBeNull();
  });

  it('Volgende also works without a level choice', async () => {
    const w = await open('?project=muur-schilderen');
    next(w);
    expect(flat($(w, 'section.your-steps .step-count').textContent)).toBe('Stap 2 van 4');
  });

  it('the project line now says "Niveau van deze klus: <niveau>. Geschatte tijd: <tijd>."', async () => {
    const w = await open('?project=laminaat-leggen');
    const p = data.projects.find((x) => x.id === 'laminaat-leggen');
    expect(flat($(w, '.project-summary').textContent)).toContain(`Niveau van deze klus: ${p.level}. Geschatte tijd: ${p.estimatedTime}.`);
    expect(flat($(w, '.project-summary').textContent)).not.toMatch(/(^|\s)Niveau: /);
  });

  it('keeps the chosen level when going to step 2 and back', async () => {
    const w = await open('?project=muur-schilderen');
    chooseLevel(w, 'Gevorderd');
    next(w);
    btn(w, 'Terug').click();
    expect(radioFor(w, 'Gevorderd').checked).toBe(true);
    expect(niveauRadios(w).filter((r) => r.checked).length).toBe(1);
  });

  it('keeps the chosen level when going back via "Wijzig Klus" in Jouw stappen', async () => {
    const w = await open('?project=muur-schilderen');
    chooseLevel(w, 'Gemiddeld');
    next(w);
    setValue(w, 'breedte', '3,0');
    setValue(w, 'hoogte', '4,0');
    next(w);
    $$(w, '.your-steps button.step-button')[0].click();
    expect(radioFor(w, 'Gemiddeld').checked).toBe(true);
  });

  it('lets the visitor change the level afterwards', async () => {
    const w = await open('?project=muur-schilderen');
    chooseLevel(w, 'Beginner');
    chooseLevel(w, 'Gevorderd');
    expect(radioFor(w, 'Gevorderd').checked).toBe(true);
    expect(radioFor(w, 'Beginner').checked).toBe(false);
  });

  it('does not show the level in Jouw stappen', async () => {
    const w = await open('?project=muur-schilderen');
    chooseLevel(w, 'Gevorderd');
    next(w);
    expect(flat($(w, 'section.your-steps').textContent)).not.toMatch(/Gevorderd|niveau/i);
  });
});

describe('adviseur-ballon met niveau-zin (A)', () => {
  const advisorName = (project) => {
    const id = data.projects.find((p) => p.id === project).advisorId;
    return data.advisors.find((a) => a.id === id).name;
  };

  it.each([
    ['Beginner', 'stap voor stap'],
    ['Gemiddeld', 'tips'],
    ['Gevorderd', 'kort'],
  ])('after choosing %s the bubble changes, names the adviser and contains "%s"', async (level, word) => {
    const w = await open('?project=muur-schilderen');
    const before = bubble(w);
    chooseLevel(w, level);
    expect(bubble(w)).not.toBe(before);
    expect(bubble(w)).toContain(advisorName('muur-schilderen'));
    expect(bubble(w)).toContain(word);
  });

  it('the three levels give three different bubbles', async () => {
    const seen = new Set();
    for (const level of ['Beginner', 'Gemiddeld', 'Gevorderd']) {
      const w = await open('?project=muur-schilderen');
      chooseLevel(w, level);
      seen.add(bubble(w));
    }
    expect(seen.size).toBe(3);
  });

  it('keeps the level sentence in step 1 when coming back, but not in steps 2 to 4', async () => {
    const w = await open('?project=muur-schilderen');
    chooseLevel(w, 'Beginner');
    const level1 = bubble(w);
    next(w);
    expect(bubble(w)).not.toBe(level1);
    expect(bubble(w)).not.toContain('stap voor stap');
    setValue(w, 'breedte', '3,0');
    setValue(w, 'hoogte', '4,0');
    next(w);
    expect(bubble(w)).not.toContain('stap voor stap');
    $$(w, 'main input[type="radio"]')[0].checked = true;
    $$(w, 'main input[type="radio"]')[0].dispatchEvent(new w.Event('change', { bubbles: true }));
    next(w);
    expect(bubble(w)).not.toContain('stap voor stap');
  });
});

describe('opmerking als het niveau lager is dan de klus (A)', () => {
  const note = (w) => $(w, 'p.level-note');

  it.each([
    ['badkamer-betegelen', 'Beginner', 'Gevorderd'],
    ['badkamer-betegelen', 'Gemiddeld', 'Gevorderd'],
    ['laminaat-leggen', 'Beginner', 'Gemiddeld'],
  ])('%s with level %s shows a note "Deze klus is %s" and that an adviser helps extra', async (project, level, jobLevel) => {
    const w = await open('?project=' + project);
    chooseLevel(w, level);
    expect(note(w)).not.toBeNull();
    const t = flat(note(w).textContent);
    expect(t).toContain(`Deze klus is ${jobLevel}.`);
    expect(t).toContain('Een adviseur helpt je graag extra.');
  });

  it.each([
    ['muur-schilderen', 'Beginner'],
    ['muur-schilderen', 'Gevorderd'],
    ['rek-ophangen', 'Beginner'],
    ['laminaat-leggen', 'Gemiddeld'],
    ['laminaat-leggen', 'Gevorderd'],
    ['badkamer-betegelen', 'Gevorderd'],
  ])('%s with level %s shows no note', async (project, level) => {
    const w = await open('?project=' + project);
    chooseLevel(w, level);
    expect(note(w)).toBeNull();
  });

  it('shows no note before a level is chosen', async () => {
    const w = await open('?project=badkamer-betegelen');
    expect(note(w)).toBeNull();
  });

  it('the note disappears when the visitor chooses a higher level', async () => {
    const w = await open('?project=badkamer-betegelen');
    chooseLevel(w, 'Beginner');
    expect(note(w)).not.toBeNull();
    chooseLevel(w, 'Gevorderd');
    expect(note(w)).toBeNull();
  });

  it('the note follows a change of project', async () => {
    const w = await open('?project=badkamer-betegelen');
    chooseLevel(w, 'Beginner');
    const select = $(w, 'select#project');
    select.value = 'muur-schilderen';
    select.dispatchEvent(new w.Event('change', { bubbles: true }));
    expect(note(w)).toBeNull();
  });
});


// Changed: feedback demo T2 meters - sliders keep cm (200..800, step 10); fields and aria-valuetext speak meters.
describe('schuifjes bij de maten in stap 2 (B)', () => {
  const open2 = async (project = 'muur-schilderen') => {
    const w = await open('?project=' + project);
    next(w);
    return { w, sec: second(project) };
  };

  it.each(['muur-schilderen', 'laminaat-leggen', 'rek-ophangen', 'badkamer-betegelen'])(
    '%s has 2 text fields and 2 sliders (class size-slider, ids <veld>-schuif)',
    async (project) => {
      const { w, sec } = await open2(project);
      expect($$(w, 'main input[type="text"]').length).toBe(2);
      expect($$(w, 'main input[type="range"]').length).toBe(2);
      expect($$(w, 'main input.size-slider').length).toBe(2);
      expect($(w, 'input#breedte-schuif[type="range"]')).not.toBeNull();
      expect($(w, `input#${sec}-schuif[type="range"]`)).not.toBeNull();
      expect($(w, 'input#breedte').type).toBe('text');
      expect($(w, `input#${sec}`).type).toBe('text');
    }
  );

  // Changed: feedback demo T2 grens - slider runs 0,5 to 8 m (50..800), typing up to 20 m.
  it('sliders go from SLIDER_MIN_CM (50) to SLIDER_MAX_CM (800) in steps of 5', async () => {
    const { w, sec } = await open2();
    for (const id of ['breedte-schuif', `${sec}-schuif`]) {
      const s = w.document.getElementById(id);
      expect(Number(s.min), id).toBe(SLIDER_MIN_CM);
      expect(SLIDER_MIN_CM).toBe(50);
      expect(Number(s.max), id).toBe(SLIDER_MAX_CM);
      expect(SLIDER_MAX_CM).toBe(800);
      expect(Number(s.step), id).toBe(5);
    }
  });

  it('every slider has a label: "Breedte schuifje" and "Hoogte schuifje" / "Lengte schuifje"', async () => {
    for (const project of ['muur-schilderen', 'laminaat-leggen']) {
      const { w, sec } = await open2(project);
      expect(flat(w.document.getElementById('breedte-schuif').labels[0]?.textContent)).toBe('Breedte schuifje');
      expect(flat(w.document.getElementById(`${sec}-schuif`).labels[0]?.textContent)).toBe(SECOND_LABEL[sec]);
    }
  });

  it('opens with 4,00 wide and 3,00 for the second size in the fields, 400 and 300 in the sliders', async () => {
    const { w, sec } = await open2();
    expect($(w, '#breedte').value).toBe('4,00');
    expect($(w, `#${sec}`).value).toBe('3,00');
    expect($(w, '#breedte-schuif').value).toBe('400');
    expect($(w, `#${sec}-schuif`).value).toBe('300');
  });

  it('the sliders have aria-valuetext "<waarde in meter met komma> meter"', async () => {
    const { w, sec } = await open2();
    expect($(w, '#breedte-schuif').getAttribute('aria-valuetext')).toBe('4,00 meter');
    expect($(w, `#${sec}-schuif`).getAttribute('aria-valuetext')).toBe('3,00 meter');
    drag(w, 'breedte-schuif', 520);
    expect($(w, '#breedte-schuif').getAttribute('aria-valuetext')).toBe('5,20 meter');
  });

  it('dragging the slider fills the text field in meters with a comma', async () => {
    const { w, sec } = await open2();
    drag(w, 'breedte-schuif', 550);
    drag(w, `${sec}-schuif`, 240);
    expect($(w, '#breedte').value).toBe('5,50');
    expect($(w, `#${sec}`).value).toBe('2,40');
  });

  it('typing a valid number in meters moves the slider', async () => {
    const { w, sec } = await open2();
    setValue(w, 'breedte', '6,2');
    setValue(w, sec, '2,5');
    expect($(w, '#breedte-schuif').value).toBe('620');
    expect($(w, `#${sec}-schuif`).value).toBe('250');
  });

  it('typing an invalid number leaves the slider alone', async () => {
    const { w } = await open2();
    for (const bad of ['abc', '', '50', '450']) {
      setValue(w, 'breedte', bad);
      expect($(w, '#breedte-schuif').value, bad).toBe('400');
    }
  });

  it('Volgende works straight away with the starting values and shows 4,00 × 3,00 m in Jouw stappen', async () => {
    const { w } = await open2();
    next(w);
    expect(flat($(w, 'section.your-steps .step-count').textContent)).toBe('Stap 3 van 4');
    expect(flat($$(w, '.your-steps ol > li')[1].querySelector('.step-value').textContent)).toBe('4,00 × 3,00 m');
  });

  it('the dragged values arrive in Jouw stappen and the next step', async () => {
    const { w, sec } = await open2();
    drag(w, 'breedte-schuif', 500);
    drag(w, `${sec}-schuif`, 260);
    next(w);
    expect(flat($$(w, '.your-steps ol > li')[1].querySelector('.step-value').textContent)).toBe('5,00 × 2,60 m');
  });

  it('an emptied field still shows the error and stays on step 2', async () => {
    const { w } = await open2();
    setValue(w, 'breedte', '');
    next(w);
    expect(flat($(w, 'section.your-steps .step-count').textContent)).toBe('Stap 2 van 4');
    expect(flat($(w, '[role="alert"]').textContent)).toMatch(/breedte/i);
  });

  // Changed: feedback demo T2 grens - '1,5' and '9' are valid now; '0,4' and '25' are outside 0,5 - 20 m.
  it.each(['0,4', '25'])('a typed value %s outside the limits shows the error "tussen 0,5 en 20 m" and stays on step 2', async (bad) => {
    const { w, sec } = await open2();
    setValue(w, sec, bad);
    next(w);
    expect(flat($(w, 'section.your-steps .step-count').textContent)).toBe('Stap 2 van 4');
    expect(flat($(w, '[role="alert"]').textContent)).toContain('tussen 0,5 en 20 m');
  });

  // Changed: feedback demo T2 grens - typing above the slider maximum is valid.
  it('a typed 12,5 is valid: slider on its maximum (800), aria-valuetext "12,50 meter"', async () => {
    const { w } = await open2();
    setValue(w, 'breedte', '12,5');
    expect($(w, '#breedte-schuif').value).toBe('800');
    expect($(w, '#breedte-schuif').getAttribute('aria-valuetext')).toBe('12,50 meter');
    next(w);
    expect(flat($(w, 'section.your-steps .step-count').textContent)).toBe('Stap 3 van 4');
  });

  it('keeps earlier values instead of resetting to 4,00 and 3,00 when coming back to step 2', async () => {
    const { w, sec } = await open2();
    setValue(w, 'breedte', '3,0');
    setValue(w, sec, '3,5');
    next(w);
    btn(w, 'Terug').click();
    expect($(w, '#breedte').value).toBe('3,0');
    expect($(w, `#${sec}`).value).toBe('3,5');
    expect($(w, '#breedte-schuif').value).toBe('300');
    expect($(w, `#${sec}-schuif`).value).toBe('350');
  });

  it('keeps an emptied field empty when the visitor returns (own values win over the defaults)', async () => {
    const { w } = await open2();
    setValue(w, 'breedte', '');
    btn(w, 'Terug').click();
    next(w);
    expect($(w, '#breedte').value).toBe('');
  });
});
