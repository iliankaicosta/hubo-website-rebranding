// Trial page (feedback Ilian, 25 Dec): aim the camera at every corner of your room and get a rough floor plan, also on
// a phone without LiDAR. The reckoning is in corner-aim.js. Nothing is saved or sent.
import { aimOf, directionOf, floorSpot, phoneHeight, planOf, planWithWall } from './corner-aim.js';
import { showPage } from './show-page.js';

const SVG = 'http://www.w3.org/2000/svg';
const NO_SENSOR = 'Dit toestel heeft geen bewegingssensor. Open deze pagina op je gsm.';
// An L-shaped room as someone would aim at it, a little beside the corners.
const EXAMPLE = [[-2.1, -1.9], [2, -2.05], [2.1, 0.45], [0.55, 0.6], [0.45, 2.1], [-1.95, 2]];
const comma = (n, digits) => n.toFixed(digits).replace('.', ',');

export function initCornerTrial({ document, mediaDevices, clock = () => performance.now(), patience = 2500 }) {
  const window = document.defaultView;
  const root = document.querySelector('.corner-trial');
  let body = 175; // cm
  let spots = [];
  let samples = []; // where the camera looked in the last second
  let stop = () => {};

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const button = (text, className, onClick) => {
    const node = el('button', { type: 'button', className, textContent: text });
    node.addEventListener('click', onClick);
    return node;
  };
  const status = (text = '') => {
    const node = el('p', { className: 'corner-status', textContent: text });
    node.setAttribute('role', 'status');
    node.tabIndex = -1;
    return node;
  };

  // From above. closed: the finished room; otherwise only the walls so far, with you in the middle.
  function drawing({ corners, raw = [] }, closed) {
    const seen = [...corners, ...raw, ...(closed ? [] : [[0, 0]])];
    const [left, top] = [0, 1].map((k) => Math.min(...seen.map((spot) => spot[k])));
    const size = Math.max(1, ...[0, 1].map((k) => Math.max(...seen.map((spot) => spot[k])) - [left, top][k]));
    const wide = [0, 1].map((k) => Math.max(...seen.map((spot) => spot[k])) - [left, top][k]);
    const scale = 240 / size;
    const place = ([x, z]) => [40 + (x - left) * scale, 30 + (z - top) * scale];
    const points = (list) => list.map((spot) => place(spot).map((v) => v.toFixed(1)).join(',')).join(' ');
    const node = (tag, attributes, text = '') => {
      const shape = document.createElementNS(SVG, tag);
      Object.entries(attributes).forEach(([name, value]) => shape.setAttribute(name, value));
      shape.textContent = text;
      return shape;
    };
    const svg = node('svg', { viewBox: `0 0 ${(80 + wide[0] * scale).toFixed(0)} ${(60 + wide[1] * scale).toFixed(0)}`, role: 'img', 'aria-label': closed ? 'Plattegrond van je kamer' : 'De hoeken tot nu toe' });
    if (raw.length) svg.append(node('polygon', { class: 'plan-raw', points: points(raw) }));
    svg.append(node(closed ? 'polygon' : 'polyline', { class: closed ? 'plan-room' : 'plan-walls', points: points(corners) }));
    if (!closed) {
      const [cx, cy] = place([0, 0]);
      svg.append(node('circle', { class: 'plan-you', cx, cy, r: 6 }));
    }
    corners.forEach((corner, i) => {
      const [cx, cy] = place(corner);
      if (!closed) return svg.append(node('circle', { class: 'plan-corner', cx, cy, r: 7 }));
      const [bx, by] = place(corners[(i + 1) % corners.length]);
      const [x, y] = [(cx + bx) / 2, (cy + by) / 2];
      svg.append(node('circle', { class: 'plan-number', cx: x, cy: y, r: 13 }), node('text', { x, y: y + 6, 'text-anchor': 'middle' }, String(i + 1)));
    });
    return svg;
  }

  function intro(message) {
    stop();
    const size = el('input', { type: 'number', id: 'corner-body', inputMode: 'numeric', min: 1, max: 230, step: 'any', value: body });
    const readBody = () => {
      const given = Number(size.value) || 175;
      body = Math.max(100, Math.min(230, given < 3 ? given * 100 : given)); // 1.80 is in meters
      size.value = body;
    };
    size.addEventListener('change', readBody);
    const note = status(message);
    const label = el('label', { textContent: 'Hoe groot ben je, in cm?' });
    label.htmlFor = 'corner-body';
    root.replaceChildren(
      el('p', {}, 'Je krijgt een ruwe plattegrond, ook zonder LiDAR. Alles blijft op je toestel.'),
      el('ol', {},
        el('li', {}, 'Ga in het midden van je kamer staan. Draai straks alleen rond, stap niet opzij.'),
        el('li', {}, 'Hou je gsm op schouderhoogte voor je en richt het kruisje op een hoek onderaan, op de vloer.'),
        el('li', {}, 'Tik op "Zet hoek" en draai naar de volgende hoek, tot je rond bent.')),
      el('div', { className: 'corner-body' }, label, size, el('p', {}, 'Zo weten we hoe hoog je de gsm houdt.')),
      button('Start de proef', 'btn-primary', () => { readBody(); start(); }),
      button('Toon een voorbeeld', 'btn-secondary', () => {
        stop();
        spots = EXAMPLE;
        result(planOf(spots), true);
      }),
      note);
    if (message) note.focus();
  }

  async function start() {
    spots = [];
    samples = [];
    stop();
    const Orientation = window.DeviceOrientationEvent;
    if (!Orientation) return intro(NO_SENSOR);
    let stream = null;
    let timer = 0;
    let stopped = false;
    const far = el('p', { className: 'corner-far' });
    const onTurn = (event) => {
      if (event.beta === null || event.alpha === null) return;
      window.clearTimeout(timer);
      const now = clock();
      samples = [...samples.filter(({ t }) => t > now - 1000), { t: now, direction: directionOf(event) }];
      const spot = floorSpot(samples.at(-1).direction, phoneHeight(body));
      far.textContent = spot ? `± ${comma(Math.hypot(...spot), 1)} m` : 'Richt lager';
    };
    stop = () => {
      stopped = true;
      window.clearTimeout(timer);
      window.removeEventListener('deviceorientation', onTurn);
      stream?.getTracks().forEach((track) => track.stop());
      stop = () => {};
    };
    try {
      // An iPhone only asks this at the tap itself, so before the camera.
      const allowed = (await Orientation.requestPermission?.()) ?? 'granted';
      if (stopped) return;
      if (allowed !== 'granted') return intro('Zonder de bewegingssensor weten we niet waar je kijkt. Sluit de pagina, open ze opnieuw en kies "Sta toe".');
      const opened = await mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (stopped) return opened.getTracks().forEach((track) => track.stop());
      stream = opened;
      window.addEventListener('deviceorientation', onTurn);
      timer = window.setTimeout(() => intro(NO_SENSOR), patience);
      const video = el('video', { muted: true });
      video.setAttribute('playsinline', '');
      video.srcObject = stream;
      aiming(video, far);
      await video.play();
    } catch (error) {
      if (stopped) return;
      intro(error.name === 'NotAllowedError' ? 'Je gaf geen toestemming voor de camera. Kies "Sta toe" en probeer opnieuw.' : 'De camera start niet. Probeer het op je gsm, in Safari of Chrome.');
    }
  }

  function aiming(video, far) {
    const count = el('p', { className: 'corner-count' });
    const message = status();
    const plan = el('div', { className: 'corner-plan is-small' });
    const update = (text = '') => {
      count.textContent = `Hoek ${spots.length + 1}`;
      message.textContent = text;
      ready.disabled = spots.length < 3;
      undo.disabled = !spots.length;
      plan.replaceChildren(...(spots.length ? [drawing({ corners: spots }, false)] : []));
    };
    const set = button('Zet hoek', 'btn-primary', () => {
      const direction = aimOf(samples, clock());
      const spot = direction && floorSpot(direction, phoneHeight(body));
      if (!spot) return update('Richt op de vloer, daar waar twee muren samenkomen.');
      spots = [...spots, spot];
      update(`Hoek ${spots.length} staat erop.${spots.length > 2 ? ' Ben je rond? Tik op Klaar.' : ''}`);
    });
    const undo = button('Vorige weg', 'btn-secondary', () => {
      spots = spots.slice(0, -1);
      update();
    });
    const ready = button('Klaar', 'btn-secondary', () => {
      stop();
      result(planOf(spots));
    });
    const cross = el('span', { className: 'corner-cross' });
    cross.setAttribute('aria-hidden', 'true');
    root.replaceChildren(
      el('div', { className: 'corner-view' }, video, cross, count, far),
      set,
      el('div', { className: 'corner-buttons' }, undo, ready),
      message,
      plan);
    update();
    set.focus({ preventScroll: true });
    root.scrollIntoView?.({ block: 'start' });
  }

  function result(first, isExample = false) {
    if (!first) return intro('Dat waren te weinig hoeken. Richt op minstens drie verschillende hoeken.');
    let plan = first;
    let real = null; // the wall you measured yourself
    const title = el('h2', { tabIndex: -1, textContent: 'Jouw ruwe plattegrond' });
    const picture = el('div', { className: 'corner-plan' });
    const list = el('ul', { className: 'corner-walls' });
    const area = el('p', { className: 'corner-area' });
    const message = status(plan.crossed ? 'Je muren kruisen elkaar. Richt de hoeken op volgorde, de ene na de andere, en probeer opnieuw.' : plan.closed ? 'Je laatste hoek lag vlak bij hoek 1, dus we tellen ze als dezelfde.' : '');
    const show = () => {
      picture.replaceChildren(drawing(plan, true));
      list.replaceChildren(...plan.walls.map((long, i) => el('li', {}, `Muur ${i + 1} `, el('strong', {}, `± ${comma(long, 2)} m`))));
      area.textContent = `Vloer: ongeveer ${comma(plan.area, 1)} m²`;
    };
    show();

    const wall = el('select', { id: 'corner-wall' }, ...plan.walls.map((_, i) => el('option', { value: String(i), textContent: `Muur ${i + 1}` })));
    const size = el('input', { type: 'text', id: 'corner-size', inputMode: 'decimal', placeholder: '3,45' });
    const labelled = (text, field) => {
      const label = el('label', { textContent: text });
      label.htmlFor = field.id;
      return el('div', {}, label, field);
    };
    const share = button('Deel de meting', 'btn-primary', async () => {
      const round = (n) => Math.round(n * 100) / 100;
      const text = JSON.stringify({ body, spots: spots.map((spot) => spot.map(round)), walls: first.walls.map(round), ...(real ? { real } : {}) });
      try {
        if (window.navigator.share) return await window.navigator.share({ title: 'Hoekenproef', text });
        await window.navigator.clipboard.writeText(text);
        message.textContent = 'De meting is gekopieerd.';
      } catch (error) {
        if (error.name !== 'AbortError') message.textContent = 'Delen lukt niet. Maak een schermafbeelding.';
      }
    });
    root.replaceChildren(
      title,
      ...(isExample ? [el('p', { className: 'corner-example' }, 'Een voorbeeld: niet jouw kamer.')] : []),
      picture,
      el('p', { className: 'corner-legend' }, 'Volle lijn: rechtgezet. Stippellijn: zoals je richtte.'),
      message, list, area,
      el('div', { className: 'corner-fix' },
        el('h3', {}, 'Meet één muur na'),
        el('p', {}, 'Dan kloppen de andere muren ook beter.'),
        labelled('Welke muur?', wall),
        labelled('Echte lengte in meter', size),
        button('Reken om', 'btn-secondary', () => {
          const meters = Number(size.value.trim().replace(',', '.'));
          if (!(meters >= 0.1 && meters <= 30)) { message.textContent = 'Vul de lengte in meter in, bijvoorbeeld 3,45.'; return; }
          real = { wall: Number(wall.value) + 1, meters };
          plan = planWithWall(plan, Number(wall.value), meters);
          message.textContent = plan.crossed ? 'Alle muren zijn omgerekend, maar ze kruisen elkaar nog.' : 'Alle muren zijn omgerekend.';
          show();
        })),
      ...(isExample ? [] : [share, el('p', { className: 'corner-share' }, 'Je deelt alleen je lengte, de hoeken en de muren. Geen beeld en geen plaats.')]),
      button('Opnieuw', isExample ? 'btn-primary' : 'btn-secondary', () => {
        intro();
        root.querySelector('.btn-primary').focus();
      }));
    title.focus();
  }

  // Away for a moment: the sensor may start to count from another direction, so the corners no longer fit together.
  document.addEventListener('visibilitychange', () => { if (document.hidden && root.querySelector('.corner-view')) intro('Je was even weg. Begin opnieuw, dan passen de hoeken bij elkaar.'); });
  window.addEventListener('pagehide', () => { if (root.querySelector('.corner-view')) intro(); });
  intro();
}

if (typeof document !== 'undefined' && document.querySelector('main#inhoud[data-page="hoeken-proef"]')) {
  Promise.resolve()
    .then(() => initCornerTrial({ document, mediaDevices: navigator.mediaDevices }))
    .finally(() => showPage(document));
}
