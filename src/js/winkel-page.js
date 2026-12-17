// Page "Winkels en advies" (US-04.1): store choice, advisors, a concept appointment and professionals nearby.
import { findProfile, getStoredProfileId } from './profile.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const HOURS = ['10:00', '11:30', '14:00', '16:30'];
const NO_SHARE = 'Nee, alleen de afspraak';
const SHARE = 'Ja, deel mijn plan';

// The next three days on which the stores are open (all are closed on Sunday and on these holidays).
const isHoliday = (date) => (date.getMonth() === 11 && date.getDate() === 25) || (date.getMonth() === 0 && date.getDate() === 1);
function nextDays() {
  const format = new Intl.DateTimeFormat('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' });
  const days = [];
  const date = new Date();
  while (days.length < 3) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0 && !isHoliday(date)) days.push(format.format(date));
  }
  return days;
}

// One profile listener per document, also when the page is started again.
const listeners = new WeakMap();

export async function initWinkelPage({ document, data, storage }) {
  const main = document.getElementById('inhoud');
  const root = main.querySelector('.winkel-content');

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }

  function svg(tag, attrs, ...children) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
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

  function map(store) {
    return svg(
      'svg',
      { viewBox: '0 0 320 180', role: 'img', 'aria-label': `Getekende kaart van de buurt met ${store.name}, ${store.address}` },
      svg('rect', { class: 'map-land', width: 320, height: 180 }),
      svg('rect', { class: 'map-park', x: 200, y: 18, width: 96, height: 52, rx: 8 }),
      svg('path', { class: 'map-road', d: 'M0 100H320M110 0V180M240 100V180M0 36H110' }),
      svg('path', { class: 'map-pin', d: 'M160 98C142 74 136 64 136 54a24 24 0 0 1 48 0c0 10-6 20-24 44z' }),
      svg('circle', { class: 'map-pin-dot', cx: 160, cy: 54, r: 9 })
    );
  }

  function storeSection(selectedId) {
    const card = el('div', { className: 'store-card' });
    const figure = el('div', { className: 'store-map' });
    const show = (store) => {
      card.replaceChildren(el('h3', {}, store.name), el('p', {}, store.address), el('p', {}, store.openingHours));
      figure.replaceChildren(map(store));
    };
    const options = data.stores.map((store) => {
      const input = el('input', { type: 'radio', name: 'winkel', value: store.id, checked: store.id === selectedId });
      input.addEventListener('change', () => show(store));
      return el('label', { className: 'choice' }, input, el('span', {}, store.name));
    });
    show(data.stores.find((s) => s.id === selectedId));
    return el(
      'section',
      { className: 'winkel-section winkel-store' },
      el('h2', {}, 'Mijn winkel'),
      el('div', { className: 'store-columns' },
        el('div', {}, el('fieldset', {}, el('legend', {}, 'Kies jouw winkel'), ...options), card),
        figure)
    );
  }

  function openAppointment(advisor, opener) {
    const store = data.stores.find((s) => s.id === advisor.storeId);
    const days = nextDays();
    const answers = { dag: days[0], uur: HOURS[0], delen: NO_SHARE };
    const set = (key) => (value) => { answers[key] = value; };
    const dialog = el('div', { className: 'appointment' });
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'appointment-title');
    const overlay = el('div', { className: 'appointment-overlay' }, dialog);
    const background = [...document.body.children].filter((node) => !node.inert);

    function close() {
      overlay.remove();
      document.removeEventListener('keydown', onKeydown);
      background.forEach((node) => { node.inert = false; });
      document.body.classList.remove('has-appointment');
      opener.focus();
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
        el('p', {}, store.name),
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
      show('Je afspraak staat klaar (concept)',
        el('p', {}, `${answers.dag} om ${answers.uur}, met ${advisor.name} in ${store.name}.`),
        el('p', {}, answers.delen === SHARE ? 'Je klusplan is gedeeld.' : 'Je klusplan is niet gedeeld.'),
        el('p', {}, 'Dit is een demo: er wordt geen echte afspraak gemaakt.'),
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
    moment();
  }

  function advisorCard(advisor, recommended) {
    const open = button('btn-primary', 'Maak een afspraak', () => openAppointment(advisor, open));
    const card = el(
      'article',
      { className: `advisor-card${recommended ? ' is-recommended' : ''}` },
      ...(recommended ? [el('p', { className: 'advisor-badge' }, 'Aanbevolen voor jouw klus')] : []),
      el('img', { src: advisor.image.src, alt: advisor.image.alt }),
      el('h3', {}, advisor.name),
      el('p', {}, advisor.expertise),
      open
    );
    card.dataset.advisor = advisor.id;
    return card;
  }

  function professionals() {
    return el(
      'section',
      { className: 'winkel-section winkel-pros' },
      el('h2', {}, 'Lukt het zelf niet? Vakmensen in de buurt'),
      el('p', {}, 'Dit zijn voorbeelden voor de demo: de namen en afstanden zijn verzonnen.'),
      el('ul', { className: 'pro-list' }, ...data.professionals.map((pro) => el(
        'li', {},
        el('strong', {}, pro.name),
        el('span', {}, pro.specialty),
        el('span', { className: 'pro-distance' }, `${String(pro.distanceKm).replace('.', ',')} km`)
      )))
    );
  }

  function render() {
    const id = findProfile(data, getStoredProfileId(storage))?.advisorId;
    const advisors = [...data.advisors].sort((a, b) => (b.id === id) - (a.id === id));
    const recommended = advisors.find((a) => a.id === id);
    root.replaceChildren(
      storeSection(recommended?.storeId ?? data.stores[0].id),
      el('section', { className: 'winkel-section winkel-advisors' },
        el('h2', {}, 'Jouw adviseurs'),
        el('div', { className: 'advisor-grid' }, ...advisors.map((a) => advisorCard(a, a.id === id)))),
      professionals()
    );
  }

  render();
  listeners.get(document)?.abort();
  const listener = new document.defaultView.AbortController();
  listeners.set(document, listener);
  // The header buttons store the profile in their own handler first.
  document.addEventListener('click', (event) => {
    if (event.target.closest?.('header button[data-profile]')) render();
  }, { signal: listener.signal });
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="winkel"]')) {
  let storage = { getItem: () => null };
  try { storage = window.localStorage; } catch { /* storage blocked: no recommendation */ }
  fetch('data/mockdata.json')
    .then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    })
    .then((data) => initWinkelPage({ document, data, storage }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'De winkels en adviseurs kunnen nu niet laden. Probeer het later opnieuw.' })
      );
    });
}
