// Page "Inspiratie en uitleg" (US-02.2): one card per example job, with a large photo.
// The 3D room is heavy, so it only loads in a window after a click.
import { createRoomPanel } from './panel.js';
import { attachWebglRoom } from './room-attach.js';
import { keepOnly } from './room-lifecycle.js';
import { openDialog } from './dialog.js';
import { showPage } from './show-page.js';

// Example room per job: width and height of the wall or width and length of the floor, in meters.
const EXAMPLES = {
  'muur-schilderen': { size: ['5', '3'], alt: 'Kamer met pas geschilderde blauwe muren', photoAlt: 'Woonkamer met blauw geschilderde muren' },
  'laminaat-leggen': { size: ['5', '4'], alt: 'Kamer met een nieuwe laminaatvloer', photoAlt: 'Woonkamer met een lichte houten vloer' },
  'badkamer-betegelen': { size: ['4', '2,6'], alt: 'Ruimte met pas betegelde lichte wanden', photoAlt: 'Badkamer met witte tegels' },
  'rek-ophangen': { size: ['5', '3'], alt: 'Kamer met een vrije muur voor een wandrek', photoAlt: 'Houten wandrek met een plant en een glazen pot' },
};

export async function initInspiratiePage({ document, data, search = '', roomLoader }) {
  const root = document.getElementById('inhoud').querySelector('.inspire-content');

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }

  function openRoom(project, opener) {
    const { size, alt } = EXAMPLES[project.id];
    const panel = createRoomPanel(document, { final: true, descriptionId: `room-description-${project.id}` });
    panel.update(...size, project.id);
    // The room holds buttons, so this is a labelled group, not one image.
    const image = el('div', { className: 'inspire-image' }, panel.element);
    image.setAttribute('role', 'group');
    image.setAttribute('aria-label', alt);
    image.setAttribute('data-repeat', ''); // tapping the zoom buttons quickly is meant
    const title = el('h2', { id: `kamer-${project.id}`, tabIndex: -1 }, project.name);
    const start = el('a', { className: 'btn-primary' }, 'Start deze klus');
    start.setAttribute('href', `klusplanner.html?project=${project.id}`);
    const dialog = el('dialog', { className: 'inspire-room' }, title, image, start);
    dialog.setAttribute('aria-labelledby', title.id);
    openDialog({
      document,
      dialog,
      focus: title,
      onClose: () => {
        keepOnly(null); // gives the graphics card back
        opener.focus({ preventScroll: true });
      },
    });
    attachWebglRoom(document.defaultView, search, panel, null, roomLoader ? { load: roomLoader } : {});
  }

  function photoLink(project) {
    const photo = el('img', { className: 'inspire-photo', alt: EXAMPLES[project.id].photoAlt });
    for (const [name, value] of [['loading', 'lazy'], ['width', '1000'], ['height', '750'], ['src', `assets/images/photos/klaar-${project.id}.jpg`]]) photo.setAttribute(name, value);
    // The photo does the same as "Start deze klus"; the button below stays the keyboard stop.
    const link = el('a', { className: 'photo-link', tabIndex: -1 }, photo);
    link.setAttribute('aria-hidden', 'true');
    link.setAttribute('href', `klusplanner.html?project=${project.id}`);
    return link;
  }

  function card(project) {
    const roomButton = el('button', { type: 'button', className: 'inspire-room-open' }, 'Bekijk in 3D');
    roomButton.setAttribute('aria-label', `Bekijk in 3D: ${project.name}`);
    roomButton.setAttribute('aria-haspopup', 'dialog');
    roomButton.addEventListener('click', () => openRoom(project, roomButton));
    const item = el(
      'li',
      { className: 'inspire-card' },
      photoLink(project),
      el('h2', {}, project.name),
      el('p', {}, project.description),
      el('p', { className: 'inspire-meta' }, `${project.estimatedTime} · ${project.level}`),
      el(
        'details',
        { className: 'inspire-steps' },
        el('summary', {}, `Bekijk de ${project.steps.length} stappen`),
        el('ol', {}, ...project.steps.map((step) => el('li', {}, step.title)))
      ),
      el('div', { className: 'inspire-actions' }, el('a', { className: 'btn-secondary btn-solid', href: `klusplanner.html?project=${project.id}` }, 'Start deze klus'), roomButton)
    );
    item.dataset.project = project.id;
    return item;
  }

  root.replaceChildren(el('ul', { className: 'inspire-grid' }, ...data.projects.map(card)));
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
    })
    .finally(() => showPage(document));
}
