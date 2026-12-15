// Klusplanner screen (US-03.2): four steps, one question at a time.
import { validateDimensions, buildPlan, getStepQuestions } from './planner-logic.js';

const TOTAL_STEPS = 4;
const UNIT_TEXT = { liter: 'liter verf', pak: 'pakken laminaat', bevestiging: 'bevestigingen', m2: 'm² tegels' };

export function initPlanner({ document, data, search = '' }) {
  const main = document.getElementById('inhoud');
  const requested = new URLSearchParams(search).get('project');
  const known = (id) => data.projects.some((p) => p.id === id);
  const state = {
    step: 1,
    project: known(requested) ? requested : '',
    width: '',
    height: '',
    answer3: '',
    answer4: '',
    note: '',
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

  function stepContent() {
    const alert = el('div', { className: 'form-alert', role: 'alert' });
    const nav = el('div', { className: 'planner-nav' });
    let title;
    let body;
    let validate = () => '';

    if (state.step === 1) {
      title = 'Welk project wil je doen?';
      const select = el('select', { id: 'project' });
      select.append(el('option', { value: '' }, 'Kies een project'));
      data.projects.forEach((p) => select.append(el('option', { value: p.id, selected: p.id === state.project }, p.name)));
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
        showSummary();
      });
      showSummary();
      body = [el('div', { className: 'field' }, el('label', { htmlFor: 'project' }, 'Mijn project'), select), summary];
      validate = () => (state.project ? '' : 'Kies eerst een project om te starten.');
    } else if (state.step === 2) {
      title = 'Hoe groot is je ruimte?';
      body = [
        el('p', {}, 'Meet de breedte en de lengte op en vul ze in centimeter (cm) in, tussen 200 en 800 cm.'),
        field('breedte', 'Breedte in cm', state.width, (v) => (state.width = v)),
        field('lengte', 'Lengte in cm', state.height, (v) => (state.height = v)),
        el('p', {}, el('a', { href: 'winkel.html' }, 'Een adviseur helpt me')),
      ];
      validate = () => Object.values(validateDimensions(state.width, state.height).errors).join(' ');
    } else if (state.step === 3) {
      const q = getStepQuestions(state.project).step3;
      title = q.title;
      body = [radios('antwoord3', { ...q, title: 'Kies wat past' }, state.answer3, (v) => (state.answer3 = v))];
      validate = () => (state.answer3 ? '' : 'Kies een antwoord om verder te gaan.');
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
            go(state.step + 1);
          }
        })
      );
    }
    return { title, body, alert, nav };
  }

  function go(step) {
    state.step = step;
    render();
  }

  function render() {
    const { title, body, alert, nav } = stepContent();
    const heading = el('h2', { tabIndex: -1 }, title);
    const status = el('p', { className: 'planner-status', role: 'status' });
    if (state.notFound && state.step === 1) status.textContent = 'Dat project vinden we niet. Kies hieronder een project uit de lijst.';
    root.replaceChildren(
      el('p', { className: 'progress' }, `Stap ${state.step} van ${TOTAL_STEPS}`),
      heading,
      status,
      ...body,
      alert,
      nav
    );
    if (state.step > 1) heading.focus();
  }

  render();
}

// Start by ourselves only in a real browser page.
if (typeof document !== 'undefined' && typeof fetch === 'function' && document.getElementById('inhoud')) {
  fetch('data/mockdata.json')
    .then((response) => response.json())
    .then((data) => initPlanner({ document, data, search: window.location.search }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'De klusplanner kan nu niet laden. Probeer het later opnieuw of vraag een adviseur.' })
      );
    });
}
