// Klusplanner screen (US-03.2): four steps, one question at a time.
import { matchProjects } from './match-projects.js';
import { validateDimensions, buildPlan, getStepQuestions } from './planner-logic.js';

const TOTAL_STEPS = 4;
const UNIT_TEXT = { liter: 'liter verf', pak: 'pakken laminaat', bevestiging: 'bevestigingen', m2: 'm² tegels' };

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

  function radios(name, step, selected, onPick) {
    const legend = el('legend', {}, step.title);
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
    if (step === 2) return Object.values(validateDimensions(state.width, state.height).errors).join(' ');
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
          el('img', { src: p.image.src, alt: p.image.alt }),
          el('p', {}, p.description),
          el('p', { className: 'meta' }, `Niveau: ${p.level}. Geschatte tijd: ${p.estimatedTime}.`)
        );
      };
      select.addEventListener('change', () => {
        state.project = select.value;
        state.preselected = false;
        showSummary();
      });
      showSummary();
      const help = el('a', { href: 'winkel.html' }, 'Een adviseur helpt me');
      const helpLine = el('p', {}, ...(recognised ? ['Klopt niet? '] : []), help);
      body = [el('div', { className: 'field' }, el('label', { htmlFor: 'project' }, 'Mijn project'), select), summary, helpLine];
      if (recognised && state.project === recognised.id) {
        const others = match.projects.filter((p) => p !== recognised).map((p) => p.name);
        const hint = el('p', { className: 'match-hint' }, `Dit bedoel je denk ik: ${recognised.name}.`);
        if (match.room) hint.append(` Ruimte: ${ROOM_NAMES[match.room] ?? match.room}.`);
        if (others.length) hint.append(` Of misschien: ${others.join(', ')}.`);
        body.unshift(hint);
      }
    } else if (state.step === 2) {
      title = 'Hoe groot is je ruimte?';
      body = [
        el('p', {}, 'Meet de breedte en de lengte op en vul ze in centimeter (cm) in, tussen 200 en 800 cm.'),
        field('breedte', 'Breedte in cm', state.width, (v) => (state.width = v)),
        field('lengte', 'Lengte in cm', state.height, (v) => (state.height = v)),
        el('p', {}, el('a', { href: 'winkel.html' }, 'Een adviseur helpt me')),
      ];
    } else if (state.step === 3) {
      const q = getStepQuestions(state.project).step3;
      title = q.title;
      body = [radios('antwoord3', { ...q, title: 'Kies wat past' }, state.answer3, (v) => (state.answer3 = v))];
    } else {
      const q = getStepQuestions(state.project).step4;
      title = q.title;
      const plan = buildPlan(state.project, state.width, state.height, data);
      const unit = plan.unit === 'm2' ? 'm²' : plan.unit;
      body = [
        radios('antwoord4', { ...q, title: 'Kies wat past' }, state.answer4, (v) => (state.answer4 = v)),
        el(
          'div',
          { id: 'plan-result', className: 'plan-result' },
          el('h3', {}, 'Dit heb je nodig'),
          el('p', {}, `Voor ${plan.areaM2.toFixed(1).replace('.', ',')} m²: ${plan.quantity} ${UNIT_TEXT[plan.unit]} (${unit})`)
        ),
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
    root.replaceChildren(
      el('p', { className: 'progress' }, `Stap ${state.step} van ${TOTAL_STEPS}`),
      ...(klus ? [el('div', { className: 'klus-card' }, el('p', { className: 'klus-card-label' }, 'Jouw klus'), el('p', {}, klus))] : []),
      heading,
      status,
      ...body,
      alert,
      nav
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
