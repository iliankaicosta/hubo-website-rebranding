// Page "Inspiratie en uitleg" (US-02.2): one card per example job, with a large photo.
// The 3D room is heavy, so it only loads in a window after a click.
import { createRoomPanel } from './panel.js';
import { attachWebglRoom } from './room-attach.js';
import { keepOnly } from './room-lifecycle.js';
import { openDialog } from './dialog.js';
import { showPage } from './show-page.js';
import { PHOTO_ROOMS } from './photo-rooms.js';
import { scannedSizes } from './room-shape.js';
import { formatMeters, secondSizeName } from './planner-logic.js';

// Per job what the 3D room (alt), the plain room without WebGL (plainAlt) and the photo show; the room itself is in photo-rooms.js.
const EXAMPLES = {
  'muur-schilderen': { plainAlt: 'Kamer met pas geschilderde blauwe muren', alt: 'Blauwe woonkamer met een gestreepte zetel, een erker en openslaande deuren', photoAlt: 'Woonkamer met blauw geschilderde muren' },
  'laminaat-leggen': { plainAlt: 'Kamer met een nieuwe laminaatvloer', alt: 'Woonkamer met een lichte laminaatvloer, een donkere zetel en een zithoek erachter', photoAlt: 'Woonkamer met een lichte houten vloer' },
  'badkamer-betegelen': { plainAlt: 'Ruimte met pas betegelde lichte wanden', alt: 'Wit betegelde badkamer met een brede spiegel, een wastafel en een bad', photoAlt: 'Badkamer met witte tegels' },
  'rek-ophangen': { plainAlt: 'Kamer met een vrije muur voor een wandrek', alt: 'Lichte muur met een zwart wandrek, een plant, een glazen pot en een kom', photoAlt: 'Houten wandrek met een plant en een glazen pot' },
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
    const { alt, plainAlt } = EXAMPLES[project.id];
    const photo = PHOTO_ROOMS[project.id];
    const size = scannedSizes(photo.room, secondSizeName(project.id)).map(formatMeters);
    const panel = createRoomPanel(document, { final: true, descriptionId: `room-description-${project.id}` });
    panel.setPhoto(photo);
    panel.setRoom(photo.room);
    panel.update(...size, project.id);
    // The room holds buttons, so this is a labelled group, not one image.
    const image = el('div', { className: 'inspire-image' }, panel.element);
    image.setAttribute('role', 'group');
    image.setAttribute('aria-label', plainAlt);
    image.setAttribute('data-repeat', ''); // tapping the zoom buttons quickly is meant
    const title = el('h2', { id: `kamer-${project.id}`, tabIndex: -1 }, project.name);
    const note = el('p', { className: 'inspire-room-note' }, project.id === 'rek-ophangen' ? 'Het rek van de foto, nagebouwd in 3D. De maten zijn geschat. Tik op het rek en sleep het waar je wilt.' : 'De kamer van de foto, nagebouwd in 3D. De maten zijn geschat. Tik op een meubel en sleep het waar je wilt.');
    note.hidden = true; // only when the room of the photo really shows
    const onShown = () => {
      note.hidden = false;
      image.setAttribute('aria-label', alt);
    };
    const start = el('a', { className: 'btn-primary' }, 'Start deze klus');
    start.setAttribute('href', `klusplanner.html?project=${project.id}`);
    const dialog = el('dialog', { className: 'inspire-room' }, title, image, note, start);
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
    attachWebglRoom(document.defaultView, search, panel, null, { onShown, ...(roomLoader && { load: roomLoader }) });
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
