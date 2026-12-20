// Klusplanner screen (US-03.2): four steps, one question at a time.
import { matchProjects } from './match-projects.js';
import { createRoomPanel } from './panel.js';
import { createAppScreen } from './planner-app.js';
import { savePlan, loadPlan, saveDraft, loadDraft, clearDraft } from './plan-store.js';
import { findProfile, getStoredProfileId } from './profile.js';
import { isPaintColor } from './paint-colors.js';
import { tipIcon } from './tip-icons.js';
import { closeOnOutsideClick, showScrim } from './dismiss-outside.js';
import { wantsWebglRoom } from './room-scene.js';
import { keepOnly } from './room-lifecycle.js';
import { advisorTips, advisorTipCards, levelPlan, buildMaterials, validateDimensions, sizeLimitsText, buildPlan, getStepQuestions, secondSizeName, parseMeters, formatMeters, SLIDER_MIN_CM, SLIDER_MAX_CM } from './planner-logic.js';

const TOTAL_STEPS = 4;

// The address after a profile switch: resume that profile's job, and keep the room choice (?kamer=...).
export function resumeQuery(project, search) {
  const params = new URLSearchParams();
  if (project) params.set('hervat', project);
  const room = new URLSearchParams(search).get('kamer');
  if (room === '3d' || room === 'css') params.set('kamer', room);
  const text = params.toString();
  return text ? `?${text}` : '';
}

// After this long the old room shows after all while the 3D room keeps loading (Ilian, 20 dec).
export const LOAD_TIMEOUT_MS = 10000;

// The realistic room, drawn with three.js: on by default; ?kamer=css keeps the CSS room.
// Without WebGL, with reduced motion or when loading fails, the CSS room simply stays.
// The furniture part goes into panelHost, a fixed place in the right-hand panel.
// load and timeout can be swapped in tests.
export function attachWebglRoom(win, search, roomPanel, panelHost, { load = () => import('./room-webgl.js'), timeout = LOAD_TIMEOUT_MS } = {}) {
  // First clean up the room of the previous start (a profile switch), also when this start shows the CSS room
  // or fails, so there are never two WebGL connections at once.
  keepOnly(null);
  const hasWebgl = () => Boolean(win.WebGLRenderingContext && win.document.createElement('canvas').getContext?.('webgl2'));
  const reducedMotion = Boolean(win.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  if (!wantsWebglRoom({ search, hasWebgl, reducedMotion })) return;
  // Hide the CSS room at once and show a loading state, so the old design never flashes (feedback 20 dec).
  roomPanel.stage.setAttribute('data-view', 'loading');
  roomPanel.stage.setAttribute('aria-busy', 'true');
  // Still loading after the limit: show the old room meanwhile; the 3D room takes over when it arrives.
  const timer = win.setTimeout(() => {
    if (roomPanel.stage.getAttribute('data-view') !== 'loading') return;
    roomPanel.stage.removeAttribute('data-view');
    roomPanel.stage.removeAttribute('aria-busy');
  }, timeout);
  load()
    .then(({ createWebglRoom }) => {
      win.clearTimeout(timer);
      // A page that was replaced meanwhile (a profile switch) gets no room: it would clean up the new one.
      if (!roomPanel.stage.isConnected) return;
      const room = createWebglRoom(roomPanel.stage, { panelHost });
      keepOnly(room); // remembered, so the next start can clean it up
      roomPanel.attachView(room);
      roomPanel.stage.removeAttribute('aria-busy');
    })
    .catch(() => {
      win.clearTimeout(timer);
      // Back to the CSS room: remove what the WebGL room added and give the stage its own label again.
      const { stage } = roomPanel;
      stage.querySelectorAll('.room-webgl, .room-axes, .room-furnish').forEach((node) => node.remove());
      panelHost.replaceChildren();
      panelHost.hidden = true;
      stage.removeAttribute('data-view');
      stage.removeAttribute('aria-busy');
      stage.setAttribute('aria-label', 'Draai de kamer met de pijltoetsen of sleep');
    });
}
const OTHER_OPTION = 'Iets anders';
const HERRINGBONE_OPTION = 'Schuin, in een visgraatpatroon'; // fixed option of the laying pattern question
const ALERT_ID = 'step-alert';
const UNIT_TEXT = { liter: 'liter verf', pak: 'pakken laminaat', bevestiging: 'bevestigingen', m2: 'm² tegels' };

const PHASES = ['Beschrijf', 'Plan', 'Haal op'];
const PHASE_OF_STEP = [0, 1, 1, 2];
const DEFAULT_ADVISOR_ID = 'a1';
// Shown in the app screen until the visitor has a job and sizes of their own.
const EXAMPLE_ROOM = { project: 'muur-schilderen', width: '4,00', height: '3,00' };

const STEP_HASH = /^#stap-([1-4])$/;

// One hashchange listener per window, also when the planner is started again.
const hashListeners = new WeakMap();

export function initPlanner({ document, data, search = '', container }) {
  const main = container ?? document.getElementById('inhoud');
  const win = document.defaultView;
  const params = new URLSearchParams(search);
  const requested = params.get('project');
  const typed = (params.get('klus') ?? '').trim();
  // Without a typed wish or a chosen job, the job of the active demo profile is the starting point.
  const ownStart = !typed && !requested && !params.has('wijzig') && !params.has('hervat');
  let klus = typed;
  if (ownStart) {
    try { klus = findProfile(data, getStoredProfileId(win.localStorage))?.klus ?? ''; } catch { /* storage blocked */ }
  }
  const known = (id) => data.projects.some((p) => p.id === id);
  // Recognition only applies when the visitor typed a wish and did not choose a project already.
  const match = klus && !known(requested) ? matchProjects(klus, data.projects) : null;
  const recognised = match?.best ?? null;
  const state = {
    step: 1,
    project: known(requested) ? requested : (recognised?.id ?? ''),
    width: '',
    height: '',
    answer3: '',
    answer4: '',
    level: '',
    color: isPaintColor(params.get('kleur')) ? params.get('kleur') : '',
    sizesStarted: false,
    preselected: Boolean(recognised) && !known(requested), // suggestion only, not yet confirmed by the visitor
    notFound: Boolean(requested) && !known(requested),
  };

  // Answers to resume: the visitor's own work first, then the example job of the active profile.
  function resumable(id) {
    const own = [loadDraft(win.localStorage), loadPlan(win.localStorage)].find((work) => work?.project === id);
    if (own) return own;
    const example = findProfile(data, getStoredProfileId(win.localStorage))?.projects.find((p) => p.projectId === id);
    const answers = example?.draft ?? example?.plan;
    return answers ? { project: id, answer3: '', answer4: '', level: '', ...answers } : null;
  }

  // "Wijzig mijn antwoorden" (?wijzig) and "Hervat" (?hervat=<project>) start from saved answers.
  let saved = null;
  try {
    if (params.has('wijzig')) saved = loadPlan(win.localStorage);
    else if (known(params.get('hervat'))) saved = resumable(params.get('hervat'));
  } catch { /* storage blocked: a fresh planner */ }
  if (saved) {
    const { project, answer3, answer4, level } = saved;
    Object.assign(state, { project, answer3, answer4, level, color: saved.color ?? '' }, { width: formatMeters(saved.width), height: formatMeters(saved.height), sizesStarted: true });
  }

  // A recognised job of a demo profile needs no project picker; the visitor can still open it.
  let pickProject = !((recognised || (saved && params.has('hervat'))) && findProfile(data, storedProfileId()));
  function storedProfileId() {
    try { return getStoredProfileId(win.localStorage); } catch { return null; }
  }

  const root = document.createElement('div');
  root.className = 'planner';
  main.querySelector('.planner')?.remove();
  main.querySelector('.planner-rail')?.remove();
  document.querySelectorAll('.advisor-fab, .advisor-popup').forEach((node) => node.remove());
  main.append(root);

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }

  const SLIDER_STEP = 5;
  const SLIDER_KEYS = ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'];
  // Typed meters to centimeters for the logic; invalid text stays invalid (never read as centimeters).
  const toCm = (v) => parseMeters(v) ?? (String(v).trim() === '' ? '' : 'ongeldig');
  const meterText = formatMeters;

  // One size row: label with text field and unit on top, slider below.
  function sizeField(id, labelText, sliderLabel, value, onInput) {
    const input = el('input', { id, type: 'text', value, inputMode: 'decimal', autocomplete: 'off' });
    const slider = el('input', { id: `${id}-schuif`, type: 'range', className: 'size-slider', min: String(SLIDER_MIN_CM), max: String(SLIDER_MAX_CM), step: String(SLIDER_STEP) });
    const show = (v) => {
      const cm = parseMeters(v);
      if (cm === null) {
        slider.setAttribute('aria-valuetext', 'ongeldige waarde');
        return;
      }
      // Nearest step, capped at the slider range; the field keeps the real value.
      slider.value = String(Math.min(SLIDER_MAX_CM, Math.max(SLIDER_MIN_CM, Math.round(cm / SLIDER_STEP) * SLIDER_STEP)));
      slider.setAttribute('aria-valuetext', `${meterText(cm)} meter`);
    };
    show(value);
    input.addEventListener('input', () => {
      onInput(input.value);
      show(input.value);
    });
    // Above the slider range the thumb sits at the maximum; a key would silently overwrite the typed size.
    slider.addEventListener('keydown', (event) => {
      if (SLIDER_KEYS.includes(event.key) && parseMeters(input.value) > SLIDER_MAX_CM) event.preventDefault();
    });
    slider.addEventListener('input', () => {
      input.value = formatMeters(Number(slider.value));
      onInput(input.value);
      show(input.value);
    });
    return el(
      'div',
      { className: 'size-row' },
      el('div', { className: 'size-head' }, el('label', { htmlFor: id }, labelText), el('div', { className: 'size-type' }, input, el('span', { className: 'unit' }, 'm'))),
      el('div', { className: 'size-control' }, el('label', { htmlFor: slider.id, className: 'visually-hidden' }, sliderLabel), slider)
    );
  }

  function radios(name, step, selected, onPick) {
    const legend = el('legend', { className: 'visually-hidden' }, step.title);
    const set = el('fieldset', {}, legend);
    // "Iets anders": an own answer in a text field; a saved text that is no fixed option comes back here.
    const ownText = selected && !step.options.includes(selected) ? selected : '';
    const otherId = `${name}-${step.options.length}`;
    const otherRadio = el('input', { type: 'radio', id: otherId, name, value: OTHER_OPTION, checked: Boolean(ownText) });
    const field = el('input', { type: 'text', id: `${name}-anders`, className: 'choice-other-input', value: ownText, autocomplete: 'off' });
    const fieldRow = el('div', { className: 'choice-other-field', hidden: !ownText }, el('label', { htmlFor: field.id }, 'Jouw antwoord'), field);
    step.options.forEach((option, i) => {
      const id = `${name}-${i}`;
      const radio = el('input', { type: 'radio', id, name, value: option, checked: option === selected });
      radio.addEventListener('change', () => {
        fieldRow.hidden = true;
        onPick(option);
        app?.update();
      });
      set.append(el('div', { className: 'choice' }, radio, el('label', { htmlFor: id }, option)));
    });
    otherRadio.addEventListener('change', () => {
      fieldRow.hidden = false;
      onPick(field.value.trim());
      app?.update();
    });
    field.addEventListener('input', () => {
      if (field.value.trim()) {
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');
      }
      onPick(field.value.trim());
      app?.update();
    });
    set.append(el('div', { className: 'choice' }, otherRadio, el('label', { htmlFor: otherId }, OTHER_OPTION)), fieldRow);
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
      `Hoi, ik ben ${name}. ${pickProject ? 'Kies je project en ik' : 'Ik'} help je op weg.`,
      `${name} hier. Met de juiste maten weet ik precies hoeveel je nodig hebt.`,
      `${name} vraagt: nog twee vragen en je lijstje is klaar.`,
      `${name} zegt: je lijstje staat klaar. Bekijk je klusplan.`,
    ][state.step - 1];
  }

  // Image and bubble stay the same elements, so the live region exists before its text changes.
  const advisorImage = el('img');
  const advisorBubble = el('p', { className: 'advisor-bubble' });
  advisorBubble.setAttribute('aria-live', 'polite');
  const advisorBox = el('aside', { className: 'planner-advisor' }, advisorImage, advisorBubble);
  function showAdvisor() {
    const advisor = advisorFor(state.project);
    Object.assign(advisorImage, { src: advisor.image.src, alt: advisor.image.alt });
    const text = bubbleText(advisor.name);
    if (advisorBubble.textContent !== text) advisorBubble.textContent = text;
    Object.assign(fabImage, { src: advisor.image.src });
    fabLabel.textContent = `Vraag ${advisor.name}`;
    syncAdvice();
  }

  // The advisor button with its pop-up (US-02.11): advice that follows the visitor's choices.
  const fabImage = el('img', { alt: '' });
  const fabLabel = el('span', { className: 'advisor-fab-label' });
  const fabNote = el('span', { className: 'visually-hidden' });
  const fab = el('button', { type: 'button', className: 'advisor-fab' }, fabImage, fabLabel, fabNote);
  fab.setAttribute('aria-haspopup', 'dialog');
  fab.setAttribute('aria-expanded', 'false');
  let popup = null;
  let lastSeen = null; // advice as it was when the pop-up was last open

  // The visitor's choices as the advice logic wants them (sizes in cm; until the sizes are filled in, an example room).
  function adviceInput() {
    const sized = state.sizesStarted;
    return { level: state.level, color: state.color, width: (sized && parseMeters(state.width)) || 400, height: (sized && parseMeters(state.height)) || 300 };
  }

  function currentTips() {
    if (!state.project) return ['Kies eerst je klus, dan geef ik tips voor precies die klus.', 'Vertel me ook je niveau, dan pas ik mijn advies aan.'];
    return advisorTips(state.project, adviceInput(), data);
  }
  // With a job: warm cards with an icon and a title; before that: two plain hints.
  function currentTipItems() {
    if (!state.project) return currentTips().map((tip) => el('li', {}, tip));
    return advisorTipCards(state.project, adviceInput(), data).map((card) => {
      const item = el('li', { className: 'advisor-tip' }, tipIcon(document, card.icon), el('div', {}, el('strong', { className: 'advisor-tip-title' }, card.title), el('p', {}, card.text)));
      item.dataset.type = card.type;
      return item;
    });
  }
  const signature = () => `${advisorBubble.textContent}|${currentTips().join('|')}`;

  function fillPopup() {
    const advisor = advisorFor(state.project);
    popup.querySelector('.advisor-popup-title').textContent = `${advisor.name} over jouw klus`;
    Object.assign(popup.querySelector('img'), { src: advisor.image.src });
    popup.querySelector('.advisor-popup-text').textContent = advisorBubble.textContent;
    popup.querySelector('.advisor-tips').replaceChildren(...currentTipItems());
  }

  // Keeps the pop-up current while open; otherwise marks changed advice with the dot.
  function syncAdvice() {
    if (lastSeen === null) return;
    if (popup) {
      fillPopup();
      lastSeen = signature();
    }
    const isNew = signature() !== lastSeen;
    fab.toggleAttribute('data-new', isNew);
    fabNote.textContent = isNew ? ', nieuw advies' : '';
  }

  let stopDismiss = () => {};
  function closePopup(moveFocus = true) {
    if (!popup) return;
    stopDismiss();
    popup.remove();
    popup = null;
    fab.setAttribute('aria-expanded', 'false');
    if (moveFocus) fab.focus();
  }

  function openPopup() {
    const titleId = 'advisor-popup-title';
    const title = el('h2', { id: titleId, className: 'advisor-popup-title', tabIndex: -1 });
    const close = button('Sluiten', () => closePopup(), 'advisor-close');
    popup = el(
      'div',
      { className: 'advisor-popup' },
      el('div', { className: 'advisor-popup-head' }, el('img', { alt: '' }), title),
      el('p', { className: 'advisor-popup-text' }),
      el('ul', { className: 'advisor-tips' }),
      el('a', { href: 'winkel.html', className: 'btn-secondary' }, 'Laat je helpen in de winkel'),
      close
    );
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-labelledby', titleId);
    fillPopup();
    const removeScrim = showScrim(document);
    document.body.append(popup);
    const stopOutside = closeOnOutsideClick({ panel: popup, opener: fab, onClose: () => closePopup(false) });
    stopDismiss = () => { stopOutside(); removeScrim(); };
    fab.setAttribute('aria-expanded', 'true');
    lastSeen = signature();
    syncAdvice();
    title.focus();
  }
  fab.addEventListener('click', () => (popup ? closePopup() : openPopup()));

  // The demo scan fills in the size fields as if the visitor had typed them.
  function fillSizes(width, second) {
    const values = { breedte: width, [secondSizeName(state.project)]: second };
    for (const [id, value] of Object.entries(values)) {
      const input = root.querySelector(`#${id}`);
      input.value = value;
      input.dispatchEvent(new win.Event('input'));
    }
  }

  const roomPanel = createRoomPanel(document, {
    color: state.color || undefined,
    onColor: (id) => {
      state.color = id;
      syncAdvice();
    },
    onScanned: fillSizes,
  });
  // One fixed place for the furniture of the WebGL room in the right-hand panel: render() moves this same
  // element along, so what is in it survives every step (feedback 20 dec: never over the room).
  const furnitureSlot = Object.assign(document.createElement('div'), { className: 'planner-furniture', hidden: true });
  attachWebglRoom(win, search, roomPanel, furnitureSlot);
  const app = !container && document.body.classList.contains('planner-app')
    ? createAppScreen(document, { room: roomPanel, state: () => state, data, check, allowedStep, go, save: saveNow })
    : null;
  if (app) {
    main.append(app.rail);
  }
  const syncPattern = () => roomPanel.setPattern(state.answer4 === HERRINGBONE_OPTION ? 'visgraat' : 'recht');
  function showRoom() {
    syncPattern();
    const example = app && !state.sizesStarted;
    roomPanel.update(example ? EXAMPLE_ROOM.width : state.width, example ? EXAMPLE_ROOM.height : state.height, state.project || (app ? EXAMPLE_ROOM.project : ''));
  }

  // The "Opslaan" button of the app screen; returns the message for the visitor.
  function saveNow() {
    if (!state.project || state.preselected) return 'Kies eerst een klus, dan kunnen we je werk bewaren.';
    if (!state.sizesStarted || check(2)) return 'Vul eerst je maten in, dan kunnen we je werk bewaren.';
    return saveDraft(win.localStorage, { ...answers(), step: state.step }) ? 'Bewaard bij Mijn projecten' : 'Bewaren lukt niet in deze browser.';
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

  function answers() {
    const { project, answer3, answer4, level, color } = state;
    return { project, width: parseMeters(state.width), height: parseMeters(state.height), answer3, answer4, level, ...(color && { color }) };
  }

  function keepDraft() {
    if (state.step < 2 || check(2)) return;
    try {
      saveDraft(win.localStorage, { ...answers(), step: state.step });
    } catch {
      /* storage blocked: the planner works without a draft */
    }
  }

  function saveAnswers() {
    try {
      savePlan(win.localStorage, answers());
      if (loadDraft(win.localStorage)?.project === state.project) clearDraft(win.localStorage);
    } catch {
      /* storage blocked: the klusplan page shows its empty state */
    }
  }

  function planLink() {
    const link = el('a', { href: 'klusplan.html', className: 'btn-primary' }, 'Bekijk mijn klusplan');
    link.addEventListener('click', saveAnswers);
    return link;
  }

  function stepContent() {
    const alert = el('div', { className: 'form-alert', role: 'alert', id: ALERT_ID });
    const nav = el('div', { className: 'planner-nav' });
    let title;
    let body;
    let helpText = 'Een adviseur helpt me';
    let helpPrefix = [];
    const validate = () => check(state.step);

    if (state.step === 1) {
      title = pickProject ? 'Welk project wil je doen?' : data.projects.find((p) => p.id === state.project).name;
      if (recognised) helpPrefix = ['Klopt niet? '];
      const select = el('select', { id: 'project' });
      select.append(el('option', { value: '' }, 'Kies een project'));
      (recognised ? match.projects : data.projects).forEach((p) => select.append(el('option', { value: p.id, selected: p.id === state.project }, p.name)));
      const summary = el('div', { className: 'project-summary' });
      summary.setAttribute('aria-live', 'polite');
      const levelCompare = (id) => {
        const sized = state.sizesStarted && parseMeters(state.width) && parseMeters(state.height);
        const [w, h] = sized ? [parseMeters(state.width), parseMeters(state.height)] : [400, 250];
        const list = el('ul', { className: 'level-compare' });
        // The bar shows the time of each level against the longest level.
        const longest = Math.max(...LEVELS.map((level) => levelPlan(id, level).minutes));
        LEVELS.forEach((level, i) => {
          const { time, note, minutes } = levelPlan(id, level);
          const count = buildMaterials(id, w, h, data, level).lines.length;
          const bar = el('span', { className: 'level-bar' });
          bar.style.setProperty('--bar', `${Math.round((minutes / longest) * 100)}%`);
          const text = el('span', { className: 'level-note-text', hidden: level !== state.level }, note);
          const li = el('li', { className: level === state.level ? 'is-current' : '' }, el('strong', {}, level), el('span', { className: 'level-time' }, time), bar, el('span', {}, `${count} producten`), text);
          li.dataset.level = level;
          li.dataset.step = String(i + 1);
          if (level === state.level) li.setAttribute('aria-current', 'true');
          list.append(li);
        });
        return list;
      };
      const showSummary = () => {
        summary.replaceChildren();
        const p = data.projects.find((x) => x.id === state.project);
        if (!p) return;
        const meta = el('p', { className: 'meta' });
        if (state.level) meta.append('Geschatte tijd voor jou: ', el('strong', {}, levelPlan(p.id, state.level).time), '.');
        else meta.append(`Geschatte tijd: ${p.estimatedTime}.`);
        summary.append(levelCompare(p.id), el('p', {}, p.description), meta);
        if (state.level && LEVELS.indexOf(state.level) < LEVELS.indexOf(p.level)) {
          summary.append(el('p', { className: 'level-note' }, `Deze klus is ${p.level}. Een adviseur helpt je graag extra.`));
        }
      };
      select.addEventListener('change', () => {
        // The saved answers belong to the saved job.
        if (saved && select.value !== state.project) Object.assign(state, { answer3: '', answer4: '' });
        state.project = select.value;
        state.preselected = false;
        showSummary();
        showAdvisor();
        if (app) {
          showRoom();
          app.update();
        }
      });
      showSummary();
      const levelSet = el('fieldset', {}, el('legend', {}, 'Wat is jouw niveau?'));
      LEVELS.forEach((level, i) => {
        const id = `niveau-${i}`;
        const radio = el('input', { type: 'radio', id, name: 'niveau', value: level, checked: level === state.level });
        radio.addEventListener('change', () => {
          state.level = level;
          showSummary();
          showAdvisor();
          app?.update();
        });
        levelSet.append(el('div', { className: 'choice' }, radio, el('label', { htmlFor: id }, level)));
      });
      const field = el('div', { className: 'field', hidden: !pickProject }, el('label', { htmlFor: 'project' }, 'Mijn project'), select);
      body = [field, levelSet, summary];
      if (!pickProject) {
        const other = button('Toch een andere klus?', () => {
          pickProject = true;
          showAdvisor();
          field.hidden = false;
          other.remove();
          select.focus();
        }, 'planner-other');
        body.push(other);
      }
    } else if (state.step === 2) {
      title = 'Hoe groot is je ruimte?';
      const second = secondSizeName(state.project);
      if (!state.sizesStarted) {
        state.sizesStarted = true;
        state.width = '4,00';
        state.height = '3,00';
      }
      const secondName = `${second[0].toUpperCase()}${second.slice(1)}`;
      body = [
        el('p', { className: 'size-intro' }, `Meet de breedte en de ${second} op. Vul ze in meter (m) in, ${sizeLimitsText()}.`),
        sizeField('breedte', 'Breedte in m', 'Breedte schuifje', state.width, (v) => {
          state.width = v;
          syncAdvice();
          showRoom();
          app?.update();
        }),
        sizeField(second, `${secondName} in m`, `${secondName} schuifje`, state.height, (v) => {
          state.height = v;
          syncAdvice();
          showRoom();
          app?.update();
        }),
      ];
    } else if (state.step === 3) {
      const q = getStepQuestions(state.project).step3;
      title = q.title;
      body = [radios('antwoord3', q, state.answer3, (v) => (state.answer3 = v))];
    } else {
      const q = getStepQuestions(state.project).step4;
      title = q.title;
      const plan = buildPlan(state.project, parseMeters(state.width), parseMeters(state.height), data);
      body = [
        radios('antwoord4', q, state.answer4, (v) => {
          state.answer4 = v;
          syncPattern();
        }),
        el(
          'div',
          { id: 'plan-result', className: 'plan-result' },
          el('h3', {}, 'Dit heb je nodig'),
          el('p', {}, `Voor ${plan.areaM2.toFixed(1).replace('.', ',')} m²: ${plan.quantity} ${UNIT_TEXT[plan.unit]}`)
        ),
        planLink(),
      ];
      helpText = 'Liever hulp? Praat met een adviseur';
    }

    if (state.step > 1) nav.append(button('Terug', () => go(state.step - 1), 'btn-secondary'));
    if (state.step < TOTAL_STEPS) {
      nav.append(
        button('Volgende', () => {
          const message = validate();
          if (message) {
            alert.textContent = message;
            const empty = [...alert.ownerDocument.querySelectorAll('.choice-other-input')].find((f) => !f.closest('[hidden]') && !f.value.trim());
            empty?.setAttribute('aria-invalid', 'true');
            empty?.setAttribute('aria-describedby', ALERT_ID);
          } else {
            state.preselected = false;
            go(state.step + 1);
          }
        })
      );
    }
    const help = el('p', { className: 'planner-help' }, ...helpPrefix, el('a', { href: 'winkel.html' }, helpText));
    return { title, body, alert, nav, help };
  }

  function go(step) {
    state.step = step;
    win.location.hash = `#stap-${step}`;
    render(true);
    keepDraft(); // after render: step 2 fills in its default sizes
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
    const { title, body, alert, nav, help } = stepContent();
    const heading = el('h2', { tabIndex: -1 }, title);
    const status = el('p', { className: 'planner-status', role: 'status' });
    if (state.notFound && state.step === 1) status.textContent = 'Dat project vinden we niet. Kies hieronder een project uit de lijst.';
    showAdvisor();
    if (state.step === 2 || app) showRoom();
    if (state.step !== 2) roomPanel.cancelScan();
    root.replaceChildren(
      // Top level: the big journey bar, with the steps of the plan itself right under it.
      el('div', { className: 'planner-top' }, progressBar(), yourSteps()),
      el('div', { className: `planner-columns${app ? ' planner-panel' : ''}${state.step === 2 ? ' is-sizes' : ''}` }, el(
        'div',
        { className: 'planner-main' },
        ...(klus ? [el('div', { className: 'klus-card' }, el('p', { className: 'klus-card-label' }, 'Jouw klus'), el('p', {}, klus))] : []),
        heading,
        status,
        ...body,
        alert,
        nav,
        ...(app ? [furnitureSlot] : []),
        help
      ),
      el('div', { className: 'planner-side' }, ...(app ? [app.stage] : state.step === 2 ? [roomPanel.element] : []), advisorBox))
    );
    syncAdvice();
    app?.update();
    if (moveFocus) heading.focus();
  }

  state.step = stepFromHash(win.location.hash);
  if (win.location.hash && win.location.hash !== '#inhoud' && win.location.hash !== `#stap-${state.step}`) {
    win.history.replaceState(null, '', `#stap-${state.step}`);
  }
  render();
  document.body.append(fab);
  lastSeen = signature();
  hashListeners.get(win)?.abort();
  const listener = new win.AbortController();
  hashListeners.set(win, listener);
  win.addEventListener('hashchange', onHashChange, { signal: listener.signal });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closePopup();
  }, { signal: listener.signal });
  // One pop-up at a time: the colour dialog wins.
  document.addEventListener('click', (event) => {
    if (event.target.closest?.('.paint-more')) closePopup(false);
  }, { capture: true, signal: listener.signal });
  // Another profile brings its own job: back to where that profile left off, otherwise to the start.
  let profileId = storedProfileId();
  const isSwitch = (event) => {
    const id = event.target.closest?.('button[data-profile]')?.dataset.profile;
    return Boolean(id) && id !== profileId;
  };
  // Capture phase: this runs before the profile menu stores the new profile, so the work goes to the old one.
  document.addEventListener('click', (event) => {
    if (profileId && isSwitch(event)) keepDraft();
  }, { capture: true, signal: listener.signal });
  document.addEventListener('click', (event) => {
    if (!isSwitch(event)) return;
    if (!profileId) {
      // First profile of the visit: only an untouched step 1 takes its job.
      profileId = storedProfileId();
      if (ownStart && state.step === 1) initPlanner({ document, data, search, container });
      return;
    }
    let draft = null;
    try { draft = loadDraft(win.localStorage); } catch { /* storage blocked: start fresh */ }
    const query = resumeQuery(draft?.project ?? null, search);
    const hash = `#stap-${draft ? draft.step : 1}`;
    win.history.replaceState(null, '', (container ? win.location.search : win.location.pathname + query) + hash);
    initPlanner({ document, data, search: query, container });
  }, { signal: listener.signal });
}

// Start by ourselves only on the klusplanner page.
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
