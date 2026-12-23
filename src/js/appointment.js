// The window to plan a (concept) appointment with an advisor (US-04.1), used by "Winkels en advies" and "Mijn klusplan".
import { closeOnOutsideClick } from './dismiss-outside.js';

const HOURS = ['10:00', '11:30', '14:00', '16:30'];
const NO_SHARE = 'Nee, alleen de afspraak';
const SHARE = 'Ja, deel mijn plan';

// The next three days with appointments: never on Sunday or on these holidays, and only when the store is open at all HOURS.
const DAY_KEYS = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
const isHoliday = (date) => (date.getMonth() === 11 && date.getDate() === 25) || (date.getMonth() === 0 && date.getDate() === 1);
function openAllHours(store, dayIndex) {
  const [from, to] = store?.hours?.[DAY_KEYS[dayIndex]] ?? [];
  return Boolean(from && to) && from <= HOURS[0] && to > HOURS.at(-1);
}
export function appointmentDays(store, today = new Date()) {
  // Without known opening hours (Zaventem, or no list of stores) every weekday and Saturday counts.
  const known = [1, 2, 3, 4, 5, 6].some((index) => openAllHours(store, index));
  const days = [];
  const date = new Date(today);
  while (days.length < 3) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0 && !isHoliday(date) && (!known || openAllHours(store, date.getDay()))) days.push(new Date(date));
  }
  return days;
}

// store: the store the visitor chose; without it (list of stores not loaded) the store of the advisor.
// opener: the button that was pressed; focusBack: what gets the focus when the window closes.
export function openAppointment({ document, data, advisor, store, opener, focusBack = opener }) {
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }
  const button = (className, text, onClick) => {
    const node = el('button', { type: 'button', className }, text);
    node.addEventListener('click', onClick);
    return node;
  };
  const choice = (name, value, checked, onChange) => {
    const input = el('input', { type: 'radio', name, value, checked });
    input.addEventListener('change', () => onChange(value));
    return el('label', { className: 'choice' }, input, el('span', {}, value));
  };

  const place = store ? `HUBO ${store.name}` : data.stores.find((s) => s.id === advisor.storeId).name;
  const format = new Intl.DateTimeFormat('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' });
  const days = appointmentDays(store).map((day) => format.format(day));
  const answers = { dag: days[0], uur: HOURS[0], delen: NO_SHARE };
  const set = (key) => (value) => { answers[key] = value; };
  const dialog = el('div', { className: 'appointment' });
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'appointment-title');
  const overlay = el('div', { className: 'appointment-overlay popup-scrim' }, dialog);
  const background = [...document.body.children].filter((node) => !node.inert);

  function close() {
    stopOutside();
    overlay.remove();
    document.removeEventListener('keydown', onKeydown);
    background.forEach((node) => { node.inert = false; });
    document.body.classList.remove('has-appointment');
    focusBack.focus();
  }

  function show(title, ...content) {
    const heading = el('h2', { id: 'appointment-title', tabIndex: -1 }, title);
    dialog.replaceChildren(heading, ...content);
    heading.focus();
  }

  const fieldset = (legend, name, values) =>
    el('fieldset', {}, el('legend', {}, legend), ...values.map((v) => choice(name, v, v === answers[name], set(name))));
  const actions = (...buttons) => el('div', { className: 'appointment-actions' }, ...buttons);

  function moment() {
    show(`Afspraak met ${advisor.name}`,
      el('p', {}, place),
      fieldset('Kies een dag', 'dag', days),
      fieldset('Kies een uur', 'uur', HOURS),
      actions(button('btn-primary', 'Volgende', consent), button('btn-secondary', 'Annuleren', close)));
  }

  function consent() {
    show(`Wil je je klusplan delen met ${advisor.name}?`,
      el('p', {}, 'Dan kan het advies meteen over jouw klus gaan. Het is alleen voor deze afspraak.'),
      fieldset('Klusplan delen', 'delen', [SHARE, NO_SHARE]),
      actions(button('btn-primary', 'Bevestig afspraak', done), button('btn-secondary', 'Terug', moment)));
  }

  function done() {
    show('Je afspraak staat klaar',
      el('p', {}, `${answers.dag} om ${answers.uur}, met ${advisor.name} in ${place}.`),
      el('p', {}, answers.delen === SHARE ? 'Je klusplan is gedeeld.' : 'Je klusplan is niet gedeeld.'),
      actions(button('btn-primary', 'Sluiten', close)));
  }

  // On the document: a click on the background moves the focus out of the window.
  function onKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') {
      // Keep the focus inside the window; a radio group is one tab stop.
      const stops = [...dialog.querySelectorAll('button, input:checked')];
      const index = stops.indexOf(document.activeElement);
      event.preventDefault();
      const next = index === -1 ? (event.shiftKey ? stops.length - 1 : 0) : (index + (event.shiftKey ? -1 : 1) + stops.length) % stops.length;
      stops[next]?.focus();
    }
  }
  document.addEventListener('keydown', onKeydown);

  background.forEach((node) => { node.inert = true; });
  document.body.classList.add('has-appointment');
  document.body.append(overlay);
  const stopOutside = closeOnOutsideClick({ panel: dialog, opener, onClose: close });
  moment();
}
