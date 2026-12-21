// Page "Inspiratie en uitleg" (US-02.2): one card per example job, with the finished room as illustration.
import { createRoomPanel } from './panel.js';
import { attachWebglRoom } from './room-attach.js';

// Example room per job: width and height of the wall or width and length of the floor, in meters.
const EXAMPLES = {
  'muur-schilderen': { size: ['5', '3'], alt: 'Kamer met een pas geschilderde blauwe muur', photoAlt: 'Woonkamer met blauw geschilderde muren' },
  'laminaat-leggen': { size: ['5', '4'], alt: 'Kamer met een nieuwe laminaatvloer', photoAlt: 'Woonkamer met een lichte houten vloer' },
  'badkamer-betegelen': { size: ['4', '2,6'], alt: 'Ruimte met een pas betegelde lichte wand', photoAlt: 'Badkamer met witte tegels' },
  'rek-ophangen': { size: ['5', '3'], alt: 'Kamer met een vrije muur voor een wandrek', photoAlt: 'Houten wandrek met een plant en een glazen pot' },
};

export async function initInspiratiePage({ document, data, search = '', roomLoader }) {
  const root = document.getElementById('inhoud').querySelector('.inspire-content');

  const rooms = [];

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }

  function illustration(project) {
    const { size, alt } = EXAMPLES[project.id];
    const panel = createRoomPanel(document, { final: true, descriptionId: `room-description-${project.id}` });
    panel.update(...size, project.id);
    // Every card has its own realistic room (no furniture part, and the rooms do not clean each other up).
    const start = () => attachWebglRoom(document.defaultView, search, panel, null, { exclusive: false, pageScroll: true, ...(roomLoader ? { load: roomLoader } : {}) });
    const image = el('div', { className: 'inspire-image' }, panel.element);
    rooms.push({ image, start });
    // The room holds buttons, so this is a labelled group, not one image.
    image.setAttribute('role', 'group');
    image.setAttribute('aria-label', alt);
    return image;
  }

  function visuals(project) {
    const photo = el('img', { className: 'inspire-photo', alt: EXAMPLES[project.id].photoAlt });
    photo.setAttribute('loading', 'lazy');
    photo.setAttribute('src', `assets/images/photos/klaar-${project.id}.jpg`);
    // The photo does the same as "Start deze klus"; the button below stays the keyboard stop.
    const link = el('a', { className: 'photo-link', tabIndex: -1 }, photo);
    link.setAttribute('aria-hidden', 'true');
    link.setAttribute('href', `klusplanner.html?project=${project.id}`);
    return el('div', { className: 'inspire-visuals' }, link, illustration(project));
  }

  function card(project) {
    const item = el(
      'li',
      { className: 'inspire-card' },
      visuals(project),
      el('h2', {}, project.name),
      el('p', {}, project.description),
      el('p', { className: 'inspire-meta' }, `${project.estimatedTime} · ${project.level}`),
      el(
        'details',
        { className: 'inspire-steps' },
        el('summary', {}, `Bekijk de ${project.steps.length} stappen`),
        el('ol', {}, ...project.steps.map((step) => el('li', {}, step.title)))
      ),
      el('a', { className: 'btn-secondary', href: `klusplanner.html?project=${project.id}` }, 'Start deze klus')
    );
    item.dataset.project = project.id;
    return item;
  }

  root.replaceChildren(el('ul', { className: 'inspire-grid' }, ...data.projects.map(card)));
  // The room panels are in the page now. A room starts when its card comes into view (four at once is heavy on a phone).
  const win = document.defaultView;
  if (typeof win.IntersectionObserver === 'function') {
    const observer = new win.IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        rooms.find((r) => r.image === entry.target)?.start();
      }
    }, { rootMargin: '200px' });
    rooms.forEach((r) => observer.observe(r.image));
  } else {
    rooms.forEach((r) => r.start());
  }
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="inspiratie"]')) {
  fetch('data/mockdata.json')
    .then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    })
    .then((data) => initInspiratiePage({ document, data }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'De klussen kunnen nu niet laden. Probeer het later opnieuw.' })
      );
    });
}
