// Klusplanner screen (US-03.2): four steps, one question at a time.
import { matchProjects } from './match-projects.js';
import { keepScanned, loadFurniture, saveFurniture } from './furniture-store.js';
import { scannedSizes } from './room-shape.js';
import { PHOTO_ROOMS } from './photo-rooms.js';
import { shareScan } from './room-scan.js';
import { editableRoom, finishRoom } from './room-edit.js';
import { openRoomEditor } from './room-editor.js';
import { createRoomPanel } from './panel.js';
import { attachWebglRoom } from './room-attach.js';
import { createAppScreen } from './planner-app.js';
import { createTape } from './size-tape.js';
import { foldRoom } from './room-fold.js';
import { loadPlan, loadDraft, clearDraft, dropDraft, findWork, loadWorks, removeWork, titleOf, workId } from './plan-store.js';
import { suggestName } from './room-name.js';
import { askProjectName } from './name-project.js';
import { belongsIn } from './room-furniture.js';
import { saveNewDraft, saveNewPlan } from './project-state.js';
import { findProfile, getStoredProfileId } from './profile.js';
import { isPaintColor } from './paint-colors.js';
import { tipIcon } from './tip-icons.js';
import { closeOnOutsideClick, showScrim } from './dismiss-outside.js';
import { growFrom } from './grow-from.js';
import { advisorTips, advisorTipCards, levelPlan, buildMaterials, validateDimensions, sizeLimitsText, buildPlan, getStepQuestions, secondSizeName, wallText, parseMeters, formatMeters, SLIDER_MIN_CM, SLIDER_MAX_CM, patternOf } from './planner-logic.js';
import { showPage } from './show-page.js';
import { productPhoto } from './product-photo.js';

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

export { attachWebglRoom, LOAD_TIMEOUT_MS } from './room-attach.js';
const OTHER_OPTION = 'Iets anders';
const ALERT_ID = 'step-alert';
const UNIT_TEXT = { liter: 'liter verf', pak: 'pakken laminaat', bevestiging: 'bevestigingen', m2: 'm² tegels', kg: 'kg betonlook' };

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
    ownSizes: false, // you typed or scanned them; until then the room of the photo shows as an example
    room: null, // the shape from a real scan
    id: '', // a scan is a project of its own, with a name (feedback Ilian, 25 Dec)
    title: '',
    preselected: Boolean(recognised) && !known(requested), // suggestion only, not yet confirmed by the visitor
    notFound: Boolean(requested) && !known(requested),
  };

  const workHere = () => state.id || state.project;
  // Answers to resume: the visitor's own work first, then the example job of the active profile.
  function resumable(id) {
    const own = findWork(win.localStorage, id);
    if (own) return own;
    const example = findProfile(data, getStoredProfileId(win.localStorage))?.projects.find((p) => p.projectId === id);
    const answers = example?.draft ?? example?.plan;
    return answers ? { project: id, answer3: '', answer4: '', level: '', ...answers } : null;
  }

  // "Wijzig mijn antwoorden" (?wijzig) and "Hervat" (?hervat=<project>) start from saved answers.
  let saved = null;
  try {
    if (params.has('wijzig')) saved = loadPlan(win.localStorage);
    else if (params.has('hervat')) saved = resumable(params.get('hervat'));
  } catch { /* storage blocked: a fresh planner */ }
  if (saved) {
    const { project, answer3, answer4, level } = saved;
    Object.assign(state, { project, answer3, answer4, level, color: saved.color ?? '', room: saved.room ?? null, id: saved.id ?? '', title: saved.title ?? '' }, { width: formatMeters(saved.width), height: formatMeters(saved.height), sizesStarted: true, ownSizes: true });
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

  // One size row: label with text field and unit, and a tape measure to pull; the slider under it is for the keyboard.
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
      tape.show(cm); // the tape keeps every centimeter
    };
    const tape = createTape(document, { min: SLIDER_MIN_CM, max: SLIDER_MAX_CM, onPick: (cm) => pick(cm) });
    const pick = (cm) => {
      input.value = formatMeters(cm);
      input.dispatchEvent(new win.Event('input', { bubbles: true })); // as if you typed it, so an error goes away too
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
    slider.addEventListener('input', () => pick(Number(slider.value)));
    return el(
      'div',
      { className: 'size-row' },
      el('div', { className: 'size-head' }, el('label', { htmlFor: id }, labelText), el('div', { className: 'size-type' }, input, el('span', { className: 'unit' }, 'm'))),
      el('div', { className: 'size-control' }, el('label', { htmlFor: slider.id, className: 'visually-hidden' }, sliderLabel), slider, tape.element)
    );
  }

  const euro = (amount) => `€ ${amount.toFixed(2).replace('.', ',')}`;
  // The material with these answers instead of the ones so far.
  const materialWith = (answers = {}) => buildMaterials(state.project, parseMeters(state.width), parseMeters(state.height), data, state.level, state.room, { ...state, ...answers });

  // costs(option): what the material costs with that option.
  function radios(name, step, selected, onPick, costs) {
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
      const cost = el('span', { className: 'choice-cost', id: `${id}-prijs` }, euro(costs(option)));
      radio.setAttribute('aria-describedby', cost.id);
      set.append(el('div', { className: 'choice' }, radio, el('label', { htmlFor: id }, option), cost));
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

  // What you need, as it follows from your answers (feedback Ilian, 1 Jan). What the answers changed is marked.
  function needsList() {
    const box = el('div', { id: 'plan-result', className: 'plan-result' });
    const list = el('ul', { className: 'needs-list' });
    const size = el('p');
    const total = el('p', { className: 'needs-total' });
    const why = el('p', { className: 'needs-why' });
    for (const part of [why, total]) part.setAttribute('aria-live', 'polite');
    box.append(el('h3', {}, 'Dit heb je nodig'), size, why, list, total);
    const show = () => {
      const plan = buildPlan(state.project, parseMeters(state.width), parseMeters(state.height), data, state.room, state);
      const wall = wallText(state.project, state);
      size.textContent = `Voor ${wall ? '1 muur van ' : ''}${plan.areaM2.toFixed(1).replace('.', ',')} m²${wall.includes('vloer') ? ' en de vloer' : ''}: ${plan.quantity} ${UNIT_TEXT[plan.unit]}`;
      const basic = materialWith({ answer3: '', answer4: '' }).lines;
      const now = materialWith();
      list.replaceChildren(...now.lines.map((line) => {
        const changed = basic.find((other) => other.id === line.id)?.quantity !== line.quantity;
        return el('li', { className: changed ? 'is-yours' : '' }, productPhoto(document, line.id), el('span', {}, `${line.quantity} × ${line.name}`), el('span', { className: 'needs-cost' }, euro(line.lineTotal)));
      }));
      why.textContent = now.reasons.join(' ');
      why.hidden = !now.reasons.length;
      total.textContent = `Samen ${euro(now.total)}`;
    };
    show();
    return { box, show };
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

  // "Winkels en advies" shows the expert of this job first; without a known job it recommends nobody.
  const helpHref = () => `winkel.html?klus=${data.projects.some((p) => p.id === state.project) ? state.project : ''}`;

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
      'Met de juiste maten weet ik precies hoeveel je nodig hebt.',
      'Ik heb nog twee vragen. Dan is je lijstje klaar.',
      'Ik heb je lijstje klaargezet. Bekijk je klusplan.',
    ][state.step - 1];
  }

  // Image and bubble stay the same elements, so the live region exists before its text changes.
  const advisorImage = el('img');
  const advisorBubble = el('p', { className: 'advisor-bubble' });
  advisorBubble.setAttribute('aria-live', 'polite');
  // Phones have no floating adviser button: there this button opens the same tips (feedback 22 dec).
  const ask = button('', () => (popup ? closePopup() : openPopup(ask)), 'btn-secondary advisor-ask');
  const askLabel = el('span');
  const askNote = el('span', { className: 'visually-hidden' });
  ask.append(askLabel, askNote);
  const advisorBox = el('aside', { className: 'planner-advisor' }, advisorImage, advisorBubble, ask);
  function showAdvisor() {
    const advisor = advisorFor(state.project);
    Object.assign(advisorImage, { src: advisor.image.src, alt: advisor.image.alt });
    const text = bubbleText(advisor.name);
    if (advisorBubble.textContent !== text) advisorBubble.textContent = text;
    Object.assign(fabImage, { src: advisor.image.src });
    fabLabel.textContent = `Vraag ${advisor.name}`;
    askLabel.textContent = fabLabel.textContent;
    syncAdvice();
  }

  // The advisor button with its pop-up (US-02.11): advice that follows the visitor's choices.
  const fabImage = el('img', { alt: '' });
  const fabLabel = el('span', { className: 'advisor-fab-label' });
  const fabNote = el('span', { className: 'visually-hidden' });
  const fab = el('button', { type: 'button', className: 'advisor-fab' }, fabImage, fabLabel, fabNote);
  const setExpanded = (open) => [fab, ask].forEach((b) => b.setAttribute('aria-expanded', String(open)));
  [fab, ask].forEach((b) => b.setAttribute('aria-haspopup', 'dialog'));
  setExpanded(false);
  let popup = null;
  let opener = fab; // the button that opened the tips gets the focus back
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
    popup.querySelector('a.btn-secondary').href = helpHref();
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
    for (const [b, note] of [[fab, fabNote], [ask, askNote]]) {
      b.toggleAttribute('data-new', isNew);
      note.textContent = isNew ? ', nieuw advies' : '';
    }
  }

  let stopDismiss = () => {};
  function closePopup(moveFocus = true) {
    if (!popup) return;
    stopDismiss();
    // A copy fades out along the opening path; it cannot be reached by mouse, keyboard or screen reader.
    const ghost = popup.cloneNode(true);
    ghost.className = 'advisor-popup-leaving';
    ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    ghost.removeAttribute('aria-labelledby');
    ghost.setAttribute('inert', '');
    ghost.setAttribute('aria-hidden', 'true');
    popup.replaceWith(ghost);
    setTimeout(() => ghost.remove(), 300);
    popup = null;
    setExpanded(false);
    if (moveFocus) opener.focus();
  }

  function openPopup(from = fab) {
    opener = from;
    const titleId = 'advisor-popup-title';
    const title = el('h2', { id: titleId, className: 'advisor-popup-title', tabIndex: -1 });
    const close = button('Sluiten', () => closePopup(), 'advisor-close');
    popup = el(
      'div',
      { className: 'advisor-popup' },
      el('div', { className: 'advisor-popup-head' }, el('img', { alt: '' }), title),
      el('p', { className: 'advisor-popup-text' }),
      el('ul', { className: 'advisor-tips' }),
      el('a', { href: 'winkel.html', className: 'btn-secondary btn-solid' }, 'Laat je helpen in de winkel'),
      close
    );
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-labelledby', titleId);
    fillPopup();
    const removeScrim = showScrim(document);
    document.body.append(popup);
    growFrom(popup, opener);
    const stopOutside = closeOnOutsideClick({ panel: popup, opener, onClose: () => closePopup(false) });
    stopDismiss = () => { stopOutside(); removeScrim(); };
    setExpanded(true);
    lastSeen = signature();
    syncAdvice();
    title.focus();
  }
  fab.addEventListener('click', () => (popup ? closePopup() : openPopup()));

  const roomsInUse = () => [loadDraft(win.localStorage), loadPlan(win.localStorage), ...loadWorks(win.localStorage)].map((work) => work?.room?.id).filter(Boolean);
  // A scan fills in the size fields as if the visitor had typed them. A real scan also brings the shape of the
  // room and its furniture; they take the place of the scan before.
  function useRoom(width, second, room, pieces) {
    try {
      if (room) keepScanned(win.localStorage, pieces, roomsInUse());
    } catch { /* storage blocked: the room gets its shape, without the furniture */ }
    state.room = room;
    state.ownSizes = true;
    showExample();
    roomPanel.setRoom(room, { fresh: true });
    fillSizes(width, second);
  }
  function useScan(width, second, room, pieces, found) {
    if (!room) {
      // Only sizes: another job than the scanned room you were in, which stays as it is.
      if (state.id) Object.assign(state, { id: newId(), title: '' });
      useRoom(width, second, room, pieces);
      if (state.step === 1) toLevels();
      return;
    }
    const before = state.room && { id: state.id, title: state.title, room: state.room };
    startProject(room, pieces);
    useRoom(width, second, room, pieces);
    keepRoom(); // at once: also when the app stops during the next step the scan is kept
    editRoom(found, () => nameProject(before)); // first a look at the bare room (feedback Ilian, 24 Dec)
  }
  const newId = () => `k${Date.now().toString(36)}${(edits += 1)}`;
  // Work that did not exist before this visit: a scan may take its place.
  const startedHere = new Set();
  function saveDraftHere() {
    if (!findWork(win.localStorage, workHere())) startedHere.add(workHere());
    return saveNewDraft(win.localStorage, { ...answers(), step: state.step }, resumable(workHere()));
  }
  // Every scan is a project of its own (feedback Ilian, 25 Dec). The job you were filling in goes on in it.
  function startProject(room, pieces) {
    let works = [];
    try {
      if (!state.room && startedHere.has(workHere())) dropDraft(win.localStorage, workHere());
      works = loadWorks(win.localStorage);
    } catch { /* storage blocked: the project lasts until the page closes */ }
    state.id = newId();
    state.title = suggestName(pieces, room, works.map((work) => work.title));
  }
  // Keeps the work, and then lets go of furniture that no kept room needs any more.
  function keepRoom() {
    keepDraft();
    try { keepScanned(win.localStorage, [], [...roomsInUse(), state.room?.id]); } catch { /* storage blocked */ }
  }
  const tell = (text) => { roomPanel.tools.querySelector('.room-status').textContent = text; };
  // before: the project whose room was scanned again.
  function nameProject(before) {
    const isKept = () => loadWorks(win.localStorage).some((work) => workId(work) === state.id);
    askProjectName(document, {
      name: state.title,
      replaces: before && (before.title || 'de vorige kamer'),
      onName(name) {
        state.title = titleOf(name) || state.title;
        keepRoom();
      },
      onReplace() {
        try {
          const kept = loadFurniture(win.localStorage);
          // Your own pieces go along to the new room; the 3D room finds a spot for them.
          saveFurniture(win.localStorage, kept.map((piece) => (piece.room === before.room.id ? { ...piece, room: state.room.id } : piece)));
          removeWork(win.localStorage, before.id ? state.id : state.project);
        } catch { /* storage blocked */ }
        if (before.id) state.id = before.id;
        state.title = before.title || state.title;
        keepRoom();
        roomPanel.setRoom(state.room, { fresh: true });
        showRoom();
      },
      onClose() {
        try { if (isKept()) tell(`${state.title} staat bij Mijn projecten.`); } catch { /* storage blocked: nothing to tell */ }
        if (state.step === 1) toLevels();
        else roomEdit.focus({ preventScroll: true });
      },
    });
  }
  // After a scan on step 1 the next question is your level (feedback Ilian, 1 Jan).
  function toLevels() {
    const title = root.querySelector('.level-title');
    title.focus({ preventScroll: true });
    title.scrollIntoView?.({ block: 'center', behavior: win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  // The bare room in 3D, to correct sizes, corners and slopes. What comes back takes the place of the scan.
  // then: what comes after it, also when you change nothing.
  function editRoom(found = {}, then = () => {}) {
    const second = secondSizeName(state.project);
    const own = scannedSizes(state.room, second);
    const size = { width: parseMeters(state.width) ?? own[0], second: parseMeters(state.height) ?? own[1], isFloor: second !== 'hoogte' };
    const before = editableRoom(state.room, size) ?? editableRoom(state.room, { width: state.room.width * 100, second: state.room.length * 100, isFloor: true });
    if (!before) {
      tell('Deze kamer kunnen we niet laten aanpassen. Scan ze opnieuw of vul je maten in.');
      then();
      return;
    }
    openRoomEditor(document, {
      room: before,
      share: shareScan(win, before),
      ...found,
      onClose: then,
      onDone(corrected) {
        if (corrected !== before) correct(corrected);
        then();
      },
    });
    function correct(corrected) {
      let kept = [];
      try { kept = loadFurniture(win.localStorage); } catch { /* storage blocked: no furniture to move */ }
      const here = (piece) => belongsIn(piece, state.room.id);
      const { room, pieces: moved } = finishRoom(corrected, kept.filter(here), `s${Date.now()}-${(edits += 1)}`, before);
      const isOf = (piece) => piece.scan === room.id || piece.room === room.id;
      const pieces = moved.filter(isOf);
      // Pieces from before projects had their own furniture stand in every room; the ones of the room as it was stay
      // too, as long as saved work uses them.
      const own = new Map(moved.filter((piece) => !isOf(piece)).map((piece) => [piece.uid, piece]));
      try { saveFurniture(win.localStorage, kept.map((piece) => own.get(piece.uid) ?? piece)); } catch { /* storage blocked */ }
      const [width, other] = scannedSizes(room, second).map(formatMeters);
      useRoom(width, other, room, pieces);
      keepRoom();
      if (state.step !== 2) roomEdit.focus({ preventScroll: true });
    }
  }
  function fillSizes(width, second) {
    if (state.step !== 2) {
      Object.assign(state, { width, height: second, sizesStarted: true, preselected: false });
      render();
      return;
    }
    const values = { breedte: width, [secondSizeName(state.project)]: second };
    for (const [id, value] of Object.entries(values)) {
      const input = root.querySelector(`#${id}`);
      input.value = value;
      input.dispatchEvent(new win.Event('input', { bubbles: true }));
    }
  }

  let edits = 0;
  const roomEdit = button('Pas je kamer aan', () => editRoom(), 'btn-secondary room-edit');
  roomEdit.hidden = true;
  let scanFromCard = false;
  const roomPanel = createRoomPanel(document, {
    toolLayer: true,
    color: state.color || undefined,
    onColor: (id) => {
      state.color = id;
      syncAdvice();
    },
    onScanned: useScan,
    onScanning: (busy) => {
      if (busy) scanFromCard = document.activeElement === exampleScan;
      exampleScan.disabled = busy;
      // A button that is switched off loses the focus: give it back, unless you went on to something else.
      if (!busy && scanFromCard && document.activeElement === document.body) exampleScan.focus({ preventScroll: true });
    },
  });
  roomPanel.tools.append(roomEdit);
  // One fixed place for the furniture of the WebGL room in the right-hand panel: render() moves this same
  // element along, so what is in it survives every step (feedback 20 dec: never over the room).
  const furnitureSlot = Object.assign(document.createElement('div'), { className: 'planner-furniture', hidden: true });
  attachWebglRoom(win, search, roomPanel, furnitureSlot);
  const app = !container && document.body.classList.contains('planner-app')
    ? createAppScreen(document, { room: roomPanel, state: () => state, data, check, allowedStep, go, save: saveNow })
    : null;
  if (app) {
    document.documentElement.scrollTop = 0; // also after a profile switch
    win.history.scrollRestoration = 'manual'; // Back and forward also start a step at the top
    main.append(app.rail);
  }
  const syncFinish = () => {
    roomPanel.setPattern(patternOf(state.answer4));
    roomPanel.setFinish(state.answer4);
  };
  // Until you have sizes of your own the room of the photo shows as an example (feedback Ilian, 28 Dec). It is never
  // part of the answers. The card with it asks to scan your own room.
  const exampleRoom = () => (app && state.step <= 2 && !state.ownSizes && !state.room && PHOTO_ROOMS[state.project]) || null;
  const exampleScan = button('Scan mijn kamer', () => roomPanel.element.querySelector('.room-scan').click(), 'btn-secondary btn-solid example-scan');
  const exampleCard = el('section', { className: 'example-room' },
    el('strong', {}, 'Je kijkt nu in een voorbeeldkamer'),
    el('p', {}, 'Tik op een meubel en sleep het waar je wilt.'),
    // A phone scans by itself; a computer has no scanner and points to the app (the stylesheet shows one of the two).
    el('div', { className: 'example-here' }, el('p', {}, 'Scan je eigen kamer en werk verder in jouw ruimte. Of ga verder en vul je maten zelf in.'), exampleScan),
    el('div', { className: 'example-away' },
      el('p', {}, 'Wil je je eigen kamer zien? Open de HUBO-app op je gsm, kies deze klus en tik op "Scan mijn kamer". Of ga hier verder en vul je maten zelf in.'),
      el('p', { className: 'example-note' }, 'Scannen werkt het best met een gsm met LiDAR. Dat is een sensor die afstanden meet, zoals in een iPhone Pro.')));
  exampleCard.setAttribute('aria-label', 'Voorbeeldkamer');
  function showExample() {
    const photo = exampleRoom();
    roomPanel.setPhoto(photo, { painted: Boolean(state.color) });
    const focused = exampleCard.contains(document.activeElement);
    exampleCard.hidden = !photo;
    if (photo) root.querySelector('.planner-status')?.after(exampleCard);
    else exampleCard.remove();
    app?.update();
    if (!photo && focused) roomPanel.element.querySelector('.room-scan:not([hidden])')?.focus({ preventScroll: true });
  }
  function showRoom() {
    syncFinish();
    showExample();
    roomPanel.setRoom(state.room);
    roomEdit.hidden = !state.room;
    const example = app && !state.sizesStarted;
    roomPanel.update(example ? EXAMPLE_ROOM.width : state.width, example ? EXAMPLE_ROOM.height : state.height, state.project || (app ? EXAMPLE_ROOM.project : ''));
  }

  // The "Opslaan" button of the app screen; returns the message for the visitor.
  function saveNow() {
    if (!state.project || state.preselected) return 'Kies eerst een klus, dan kunnen we je werk bewaren.';
    if (!state.sizesStarted || check(2)) return 'Vul eerst je maten in, dan kunnen we je werk bewaren.';
    return saveDraftHere() ? `${state.title ? `${state.title} is bewaard` : 'Bewaard'} bij Mijn projecten` : 'Bewaren lukt niet in deze browser.';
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
    const { id, title, project, answer3, answer4, level, color, room } = state;
    return { ...(id && { id }), ...(title && { title }), project, width: parseMeters(state.width), height: parseMeters(state.height), answer3, answer4, level, ...(color && { color }), ...(room && { room }) };
  }

  function keepDraft() {
    if ((state.step < 2 && !state.room) || check(2)) return; // a scan is kept from step 1 on
    try {
      saveDraftHere();
    } catch {
      /* storage blocked: the planner works without a draft */
    }
  }

  function saveAnswers() {
    try {
      saveNewPlan(win.localStorage, answers(), resumable(workHere()));
      const draft = loadDraft(win.localStorage);
      if (draft && workId(draft) === workHere()) clearDraft(win.localStorage);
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
    // The error is on screen until the visitor changes something.
    const clearAlert = () => (alert.textContent = '');

    if (state.step === 1) {
      title = pickProject ? 'Welk project wil je doen?' : data.projects.find((p) => p.id === state.project).name;
      if (recognised) helpPrefix = ['Klopt niet? '];
      const select = el('select', { id: 'project' });
      select.append(el('option', { value: '' }, 'Kies een project'));
      (recognised ? match.projects : data.projects).forEach((p) => select.append(el('option', { value: p.id, selected: p.id === state.project }, p.name)));
      const summary = el('div', { className: 'project-summary' });
      summary.setAttribute('aria-live', 'polite');
      // One row of three choices (feedback 22 dec): each level shows its own time and number of products.
      const levels = LEVELS.map((level, i) => {
        const id = `niveau-${i}`;
        const facts = el('span', { id: `${id}-info`, className: 'level-facts' });
        const radio = el('input', { type: 'radio', id, name: 'niveau', value: level, checked: level === state.level });
        radio.setAttribute('aria-describedby', facts.id);
        radio.addEventListener('change', () => {
          state.level = level;
          showSummary();
          showAdvisor();
          app?.update();
        });
        const li = el('li', { className: 'choice' }, radio, el('label', { htmlFor: id }, el('strong', {}, level)), facts);
        li.dataset.level = level;
        return { level, li, facts };
      });
      const showLevels = (id) => {
        const sized = state.sizesStarted && parseMeters(state.width) && parseMeters(state.height);
        const [w, h] = sized ? [parseMeters(state.width), parseMeters(state.height)] : [400, 250];
        // The bar shows the time of each level against the longest level.
        const longest = id && Math.max(...LEVELS.map((level) => levelPlan(id, level).minutes));
        for (const { level, li, facts } of levels) {
          li.classList.toggle('is-current', level === state.level);
          facts.replaceChildren();
          if (!id) continue;
          const { time, minutes } = levelPlan(id, level);
          const bar = el('span', { className: 'level-bar' });
          bar.style.setProperty('--bar', `${Math.round((minutes / longest) * 100)}%`);
          facts.append(el('span', { className: 'level-time' }, time), bar, el('span', {}, `${buildMaterials(id, w, h, data, level, state.room, state).lines.length} producten`));
        }
      };
      const showSummary = () => {
        summary.replaceChildren();
        const p = data.projects.find((x) => x.id === state.project);
        showLevels(p?.id);
        if (!p) return;
        if (state.level) summary.append(el('p', { className: 'level-note-text' }, levelPlan(p.id, state.level).note));
        summary.append(el('p', {}, p.description));
        if (state.level && LEVELS.indexOf(state.level) < LEVELS.indexOf(p.level)) {
          summary.append(el('p', { className: 'level-note' }, `Deze klus is ${p.level}. Een adviseur helpt je graag extra.`));
        }
      };
      select.addEventListener('change', () => {
        // The answers belong to the job they were given for.
        if (select.value !== state.project) Object.assign(state, { answer3: '', answer4: '' });
        const measures = state.project && secondSizeName(state.project);
        state.project = select.value;
        // From a wall to a floor (or back): the scan knows those sizes too.
        if (state.room && state.project && secondSizeName(state.project) !== measures) {
          [state.width, state.height] = scannedSizes(state.room, secondSizeName(state.project)).map(formatMeters);
        }
        state.preselected = false;
        showSummary();
        showAdvisor();
        if (app) {
          showRoom();
          app.update();
        }
      });
      showSummary();
      const levelSet = el('fieldset', {}, el('legend', { className: 'level-title', tabIndex: -1 }, 'Wat is jouw niveau?'), el('ul', { className: 'level-compare' }, ...levels.map(({ li }) => li)));
      const field = el('div', { className: 'field', hidden: !pickProject }, el('label', { htmlFor: 'project' }, 'Mijn project'), el('span', { className: 'select-wrap' }, select));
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
          state.ownSizes = true;
          syncAdvice();
          showRoom();
          app?.update();
        }),
        sizeField(second, `${secondName} in m`, `${secondName} schuifje`, state.height, (v) => {
          state.height = v;
          state.ownSizes = true;
          syncAdvice();
          showRoom();
          app?.update();
        }),
      ];
    } else if (state.step === 3) {
      const q = getStepQuestions(state.project).step3;
      title = q.title;
      const needs = needsList();
      body = [
        radios('antwoord3', q, state.answer3, (v) => {
          state.answer3 = v;
          needs.show();
        }, (answer3) => materialWith({ answer3 }).total),
        needs.box,
      ];
    } else {
      const q = getStepQuestions(state.project).step4;
      title = q.title;
      const needs = needsList();
      body = [
        radios('antwoord4', q, state.answer4, (v) => {
          state.answer4 = v;
          syncFinish();
          needs.show();
        }, (answer4) => materialWith({ answer4 }).total),
        needs.box,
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
    const help = el('p', { className: 'planner-help' }, ...helpPrefix, el('a', { href: helpHref() }, helpText));
    return { title, body, alert, nav, help, clearAlert };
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
    if (state.step > 2) state.ownSizes = true; // you went on with these sizes
    const { title, body, alert, nav, help, clearAlert } = stepContent();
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
        heading,
        status,
        ...(exampleRoom() ? [exampleCard] : []),
        ...body,
        alert,
        nav,
        ...(app ? [furnitureSlot] : []),
        help
      ),
      el('div', { className: 'planner-side' }, ...(app ? [app.stage] : state.step === 2 ? [roomPanel.element] : []), advisorBox))
    );
    const questions = root.querySelector('.planner-main');
    for (const type of ['input', 'change']) questions.addEventListener(type, clearAlert);
    syncAdvice();
    app?.update();
    if (!moveFocus) return;
    // A new step starts at the top; moving the focus must not scroll the title under the pinned room (feedback 22 dec).
    document.documentElement.scrollTop = 0;
    heading.focus({ preventScroll: true });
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
  if (app) foldRoom({ win, stage: app.stage, room: roomPanel.element.querySelector('.room-stage'), signal: listener.signal });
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
      else {
        // The work goes on under this profile, with the furniture of this profile (setStoredProfileId took the scans along).
        keepDraft();
        roomPanel.setRoom(state.room, { fresh: true });
        showRoom();
      }
      return;
    }
    let draft = null;
    try { draft = loadDraft(win.localStorage); } catch { /* storage blocked: start fresh */ }
    const query = resumeQuery(draft && workId(draft), search);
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
    })
    .finally(() => showPage(document));
}
