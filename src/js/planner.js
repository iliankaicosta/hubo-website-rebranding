// Klusplanner screen (US-03.2): four steps, one question at a time.
import { matchProjects } from './match-projects.js';
import { validateDimensions, buildPlan, getStepQuestions, secondSizeName, parseMeters, formatMeters, MIN_CM, MAX_CM } from './planner-logic.js';

const TOTAL_STEPS = 4;
const UNIT_TEXT = { liter: 'liter verf', pak: 'pakken laminaat', bevestiging: 'bevestigingen', m2: 'm² tegels' };

const PHASES = ['Beschrijf', 'Plan', 'Haal op'];
const PHASE_OF_STEP = [0, 1, 1, 2];
const DEFAULT_ADVISOR_ID = 'a1';

const STEP_HASH = /^#stap-([1-4])$/;

export function initPlanner({ document, data, search = '', container }) {
  const main = container ?? document.getElementById('inhoud');
  const win = document.defaultView;
  const params = new URLSearchParams(search);
  const requested = params.get('project');
  const klus = (params.get('klus') ?? '').trim();
  const known = (id) => data.projects.some((p) => p.id === id);
  // Recognition only applies when the visitor typed a wish and did not choose a project already.
  const match = klus && !known(requested) ? matchProjects(klus, data.projects) : null;
  const recognised = match?.best ?? null;
  const ROOM_NAMES = { slaapkamer: 'slaapkamer', living: 'living', badkamer: 'badkamer' };
  const state = {
    step: 1,
    project: known(requested) ? requested : (recognised?.id ?? ''),
    width: '',
    height: '',
    answer3: '',
    answer4: '',
    level: '',
    sizesStarted: false,
    preselected: Boolean(recognised) && !known(requested), // suggestion only, not yet confirmed by the visitor
    notFound: Boolean(requested) && !known(requested),
  };

  const root = document.createElement('div');
  root.className = 'planner';
  main.querySelector('.planner')?.remove();
  main.append(root);

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }

  function field(id, labelText, value, onInput, inputMode = 'numeric') {
    const input = el('input', { id, type: 'text', value, inputMode, autocomplete: 'off' });
    input.addEventListener('input', () => onInput(input.value));
    return el('div', { className: 'field' }, el('label', { htmlFor: id }, labelText), input);
  }

  const SLIDER_STEP = 10;
  // Typed meters to centimeters for the logic; invalid text stays invalid (never read as centimeters).
  const toCm = (v) => parseMeters(v) ?? (String(v).trim() === '' ? '' : 'ongeldig');
  // 550 -> "5,5", 545 -> "5,45": show the real value when it is not a multiple of 10 cm.
  const meterText = (cm) => (cm % 10 === 0 ? formatMeters(cm) : (cm / 100).toFixed(2).replace('.', ','));

  // One size row: label and big value on top, slider below, text field with unit under that.
  // The text field comes before the slider in the DOM; CSS puts the slider first.
  function sizeField(id, labelText, sliderLabel, value, onInput) {
    const input = el('input', { id, type: 'text', value, inputMode: 'decimal', autocomplete: 'off' });
    const slider = el('input', { id: `${id}-schuif`, type: 'range', className: 'size-slider', min: String(MIN_CM), max: String(MAX_CM), step: String(SLIDER_STEP) });
    const readout = el('output', { className: 'size-readout' });
    readout.setAttribute('for', `${id} ${slider.id}`);
    readout.setAttribute('aria-hidden', 'true');
    const show = (v) => {
      const cm = parseMeters(v);
      if (cm === null) {
        slider.setAttribute('aria-valuetext', 'ongeldige waarde');
        readout.textContent = '–';
        return;
      }
      slider.value = String(Math.round(cm / SLIDER_STEP) * SLIDER_STEP); // nearest step; the field keeps the real value
      slider.setAttribute('aria-valuetext', `${meterText(cm)} meter`);
      readout.textContent = `${meterText(cm)} m`;
    };
    show(value);
    input.addEventListener('input', () => {
      onInput(input.value);
      show(input.value);
    });
    slider.addEventListener('input', () => {
      input.value = formatMeters(Number(slider.value));
      onInput(input.value);
      show(input.value);
    });
    return el(
      'div',
      { className: 'size-row' },
      el('div', { className: 'size-head' }, el('label', { htmlFor: id }, labelText), readout),
      el('div', { className: 'size-type' }, input, el('span', { className: 'unit' }, 'm'), el('span', { className: 'size-hint' }, 'of typ de maat')),
      el('label', { htmlFor: slider.id, className: 'visually-hidden' }, sliderLabel),
      slider
    );
  }

  function radios(name, step, selected, onPick) {
    const legend = el('legend', { className: 'visually-hidden' }, step.title);
    const set = el('fieldset', {}, legend);
    step.options.forEach((option, i) => {
      const id = `${name}-${i}`;
      const radio = el('input', { type: 'radio', id, name, value: option, checked: option === selected });
      radio.addEventListener('change', () => onPick(option));
      set.append(el('div', { className: 'choice' }, radio, el('label', { htmlFor: id }, option)));
    });
    return set;
  }

  const button = (label, onClick, className = 'btn-primary') => {
    const b = el('button', { type: 'button', className }, label);
    b.addEventListener('click', onClick);
    return b;
  };

  // Returns the error message of a step, or '' when the step is filled in correctly.
  function check(step) {
    if (step === 1) return state.project ? '' : 'Kies eerst een project om te starten.';
    if (step === 2) return Object.values(validateDimensions(toCm(state.width), toCm(state.height), state.project).errors).join(' ');
    if (step === 3) return state.answer3 ? '' : 'Kies een antwoord om verder te gaan.';
    return '';
  }

  // A step is only open when all earlier steps are valid; otherwise the first invalid one.
  function allowedStep(step) {
    for (let s = 1; s < step; s += 1) if (check(s) || (s === 1 && state.preselected)) return s;
    return step;
  }

  function stepFromHash(hash) {
    const match = STEP_HASH.exec(hash);
    return allowedStep(match ? Number(match[1]) : 1);
  }

  function advisorFor(projectId) {
    const advisorId = data.projects.find((p) => p.id === projectId)?.advisorId ?? DEFAULT_ADVISOR_ID;
    return data.advisors.find((a) => a.id === advisorId) ?? data.advisors[0];
  }

  const LEVELS = ['Beginner', 'Gemiddeld', 'Gevorderd'];
  const LEVEL_SENTENCE = {
    Beginner: 'Ik loop met je stap voor stap door de klus.',
    Gemiddeld: 'Ik geef je tips waar het nodig is.',
    Gevorderd: 'Ik hou het kort en laat je zelf je gang gaan.',
  };

  function bubbleText(name) {
    if (state.step === 1 && state.level) return `Hoi, ik ben ${name}. ${LEVEL_SENTENCE[state.level]}`;
    return [
      `Hoi, ik ben ${name}. Kies je project en ik help je op weg.`,
      `${name} hier. Met de juiste maten weet ik precies hoeveel je nodig hebt.`,
      `${name} vraagt: nog twee vragen en je lijstje is klaar.`,
      `${name} zegt: je lijstje staat klaar. Bekijk je klusplan.`,
    ][state.step - 1];
  }

  const advisorBox = el('aside', { className: 'planner-advisor' });
  function showAdvisor() {
    const advisor = advisorFor(state.project);
    advisorBox.replaceChildren(
      el('img', { src: advisor.image.src, alt: advisor.image.alt }),
      el('p', { className: 'advisor-bubble' }, bubbleText(advisor.name))
    );
  }

  function progressBar() {
    const current = PHASE_OF_STEP[state.step - 1];
    const bar = el('ol', { className: 'progress-bar' });
    bar.setAttribute('aria-label', 'Jouw traject: beschrijven, plannen, ophalen');
    PHASES.forEach((name, i) => {
      const li = el('li', { className: i < current ? 'is-done' : '' }, el('span', { className: 'progress-digit' }, String(i + 1)), ` ${name}`);
      if (i === current) li.setAttribute('aria-current', 'step');
      bar.append(li);
    });
    return bar;
  }

  // "Een muur schilderen" reads better as "Muur schilderen" in the compact list.
  const shortName = (name) => name.replace(/^Een /, '').replace(/^./, (c) => c.toUpperCase());

  function yourSteps() {
    const project = data.projects.find((p) => p.id === state.project);
    const questions = project ? getStepQuestions(state.project) : null;
    const items = [
      ['Klus', project && shortName(project.name)],
      ['Ruimte', `${meterText(parseMeters(state.width) ?? 0)} × ${meterText(parseMeters(state.height) ?? 0)} m`],
      [questions?.step3.label ?? 'Vraag 1', state.answer3],
      [questions?.step4.label ?? 'Vraag 2', state.answer4],
    ];
    const list = el('ol');
    items.forEach(([label, value], i) => {
      const step = i + 1;
      const done = step < state.step && !check(step);
      const status = done ? 'is-done' : step === state.step ? 'is-current' : 'is-todo';
      const number = el('span', { className: 'step-number', 'aria-hidden': done ? 'true' : undefined }, done ? '✓' : String(step));
      const labelEl = el('span', { className: 'step-label' }, label);
      const li = el('li', { className: status });
      if (done) {
        const edit = button('', () => go(step), 'step-button');
        edit.setAttribute('aria-label', `Wijzig ${label}: ${value}`);
        edit.append(number, labelEl, el('span', { className: 'step-value' }, value));
        li.append(edit);
      } else {
        li.append(number, labelEl, el('span', { className: 'visually-hidden' }, status === 'is-current' ? 'nu bezig' : 'nog te doen'));
      }
      list.append(li);
    });
    return el('section', { className: 'your-steps' }, el('h2', {}, 'Jouw stappen'), el('p', { className: 'step-count' }, `Stap ${state.step} van ${TOTAL_STEPS}`), list);
  }

  function stepContent() {
    const alert = el('div', { className: 'form-alert', role: 'alert' });
    const nav = el('div', { className: 'planner-nav' });
    let title;
    let body;
    const validate = () => check(state.step);

    if (state.step === 1) {
      title = 'Welk project wil je doen?';
      const select = el('select', { id: 'project' });
      select.append(el('option', { value: '' }, 'Kies een project'));
      (recognised ? match.projects : data.projects).forEach((p) => select.append(el('option', { value: p.id, selected: p.id === state.project }, p.name)));
      const summary = el('div', { className: 'project-summary' });
      const showSummary = () => {
        summary.replaceChildren();
        const p = data.projects.find((x) => x.id === state.project);
        if (!p) return;
        summary.append(
          el('p', {}, p.description),
          el('p', { className: 'meta' }, `Niveau van deze klus: ${p.level}. Geschatte tijd: ${p.estimatedTime}.`)
        );
        if (state.level && LEVELS.indexOf(state.level) < LEVELS.indexOf(p.level)) {
          summary.append(el('p', { className: 'level-note' }, `Deze klus is ${p.level}. Een adviseur helpt je graag extra.`));
        }
      };
      select.addEventListener('change', () => {
        state.project = select.value;
        state.preselected = false;
        showSummary();
        showAdvisor();
      });
      showSummary();
      const help = el('a', { href: 'winkel.html' }, 'Een adviseur helpt me');
      const helpLine = el('p', {}, ...(recognised ? ['Klopt niet? '] : []), help);
      const levelSet = el('fieldset', {}, el('legend', {}, 'Wat is jouw niveau?'));
      LEVELS.forEach((level, i) => {
        const id = `niveau-${i}`;
        const radio = el('input', { type: 'radio', id, name: 'niveau', value: level, checked: level === state.level });
        radio.addEventListener('change', () => {
          state.level = level;
          showSummary();
          showAdvisor();
        });
        levelSet.append(el('div', { className: 'choice' }, radio, el('label', { htmlFor: id }, level)));
      });
      body = [el('div', { className: 'field' }, el('label', { htmlFor: 'project' }, 'Mijn project'), select), levelSet, summary, helpLine];
      if (recognised && state.project === recognised.id) {
        // A small checklist: topic and answer, no running text.
        const row = (term, answer) => el('div', { className: 'match-row' }, el('dt', {}, term), el('dd', {}, answer));
        const hint = el('dl', { className: 'match-hint' }, row('Klus', recognised.name));
        hint.setAttribute('aria-label', 'Dit herken ik uit je tekst');
        if (match.room) hint.append(row('Ruimte', ROOM_NAMES[match.room] ?? match.room));
        body.unshift(hint);
      }
    } else if (state.step === 2) {
      title = 'Hoe groot is je ruimte?';
      const second = secondSizeName(state.project);
      if (!state.sizesStarted) {
        state.sizesStarted = true;
        state.width = '4,0';
        state.height = '3,0';
      }
      const secondName = `${second[0].toUpperCase()}${second.slice(1)}`;
      body = [
        el('p', {}, `Meet de breedte en de ${second} op. Vul ze in meter (m) in, tussen 2 en 8 m.`),
        sizeField('breedte', 'Breedte in m', 'Breedte schuifje', state.width, (v) => (state.width = v)),
        sizeField(second, `${secondName} in m`, `${secondName} schuifje`, state.height, (v) => (state.height = v)),
        el('p', {}, el('a', { href: 'winkel.html' }, 'Een adviseur helpt me')),
      ];
    } else if (state.step === 3) {
      const q = getStepQuestions(state.project).step3;
      title = q.title;
      body = [
        radios('antwoord3', q, state.answer3, (v) => (state.answer3 = v)),
        el('p', {}, el('a', { href: 'winkel.html' }, 'Een adviseur helpt me')),
      ];
    } else {
      const q = getStepQuestions(state.project).step4;
      title = q.title;
      const plan = buildPlan(state.project, parseMeters(state.width), parseMeters(state.height), data);
      body = [
        radios('antwoord4', q, state.answer4, (v) => (state.answer4 = v)),
        el(
          'div',
          { id: 'plan-result', className: 'plan-result' },
          el('h3', {}, 'Dit heb je nodig'),
          el('p', {}, `Voor ${plan.areaM2.toFixed(1).replace('.', ',')} m²: ${plan.quantity} ${UNIT_TEXT[plan.unit]}`)
        ),
        el('a', { href: 'klusplan.html', className: 'btn-primary' }, 'Bekijk mijn klusplan'),
        el('p', {}, el('a', { href: 'winkel.html' }, 'Liever hulp? Praat met een adviseur')),
      ];
    }

    if (state.step > 1) nav.append(button('Terug', () => go(state.step - 1), 'btn-secondary'));
    if (state.step < TOTAL_STEPS) {
      nav.append(
        button('Volgende', () => {
          const message = validate();
          if (message) {
            alert.textContent = message;
          } else {
            state.preselected = false;
            go(state.step + 1);
          }
        })
      );
    }
    return { title, body, alert, nav };
  }

  function go(step) {
    state.step = step;
    win.location.hash = `#stap-${step}`;
    render(true);
  }

  // Back button or typed URL: show the step from the hash and keep the answers.
  function onHashChange() {
    if (win.location.hash === '#inhoud') return; // skip link, not a step
    const step = stepFromHash(win.location.hash);
    if (win.location.hash !== `#stap-${step}`) win.history.replaceState(null, '', `#stap-${step}`);
    if (step === state.step) return;
    state.step = step;
    render(true);
  }

  function render(moveFocus = false) {
    const { title, body, alert, nav } = stepContent();
    const heading = el('h2', { tabIndex: -1 }, title);
    const status = el('p', { className: 'planner-status', role: 'status' });
    if (state.notFound && state.step === 1) status.textContent = 'Dat project vinden we niet. Kies hieronder een project uit de lijst.';
    showAdvisor();
    root.replaceChildren(
      // Top level: the big journey bar, with the steps of the plan itself right under it.
      el('div', { className: 'planner-top' }, progressBar(), yourSteps()),
      el('div', { className: 'planner-columns' }, el(
        'div',
        { className: 'planner-main' },
        ...(klus ? [el('div', { className: 'klus-card' }, el('p', { className: 'klus-card-label' }, 'Jouw klus'), el('p', {}, klus))] : []),
        heading,
        status,
        ...body,
        alert,
        nav
      ),
      el('div', { className: 'planner-side' }, advisorBox))
    );
    if (moveFocus) heading.focus();
  }

  state.step = stepFromHash(win.location.hash);
  if (win.location.hash && win.location.hash !== '#inhoud' && win.location.hash !== `#stap-${state.step}`) {
    win.history.replaceState(null, '', `#stap-${state.step}`);
  }
  render();
  win.addEventListener('hashchange', onHashChange);
}

// Start by ourselves only on the klusplanner page (the home hero imports this file and starts the planner itself).
if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud .planner-intro')) {
  fetch('data/mockdata.json')
    .then((response) => response.json())
    .then((data) => initPlanner({ document, data, search: window.location.search }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'De klusplanner kan nu niet laden. Probeer het later opnieuw of vraag een adviseur.' })
      );
    });
}
