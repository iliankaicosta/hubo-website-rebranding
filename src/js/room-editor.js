// "Klopt je kamer?": the step after a scan (feedback Ilian, 24 Dec). The bare room in 3D on top, under it the sizes of
// the part you choose. The same screen opens later with "Pas je kamer aan". The rules are in room-edit.js.
import { createDraft } from './room-draft.js';
import * as edit from './room-edit.js';
import { createTape } from './size-tape.js';

const CORNER_STEP = 0.05;
const WALL_NEW = [['door', 'Deur'], ['window', 'Raam'], ['opening', 'Doorgang']];
const OPENINGS = { door: 'Deur', window: 'Raam', opening: 'Doorgang' };
// tape: how the small tape counts: in centimeters, or in whole degrees.
const meters = { unit: 'm', step: 0.05, tape: { min: 0, max: 2000, per: 100 }, show: (v) => v.toFixed(2).replace('.', ',') };
const degrees = { unit: '°', step: 1, tape: { min: 0, max: 360, per: 1, coarse: 1 }, show: (v) => String(Math.round(v * 10) / 10).replace('.', ',') };
const LISTS = { opening: 'openings', skylight: 'skylights', loft: 'lofts' };
let editors = 0;

export function openRoomEditor(document, { room: first, doubt = false, guessed = [], share = null, onDone, onClose = () => {} }) {
  editors += 1;
  const from = document.activeElement;
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const button = (text, onClick, className = 'btn-secondary') => {
    const node = el('button', { type: 'button', className, textContent: text });
    node.addEventListener('click', onClick);
    return node;
  };
  const labelled = (node, label) => {
    node.setAttribute('aria-label', label);
    return node;
  };

  let room = first;
  let unseen = guessed;
  let selected = guessed.length ? `wall-${guessed[0]}` : 'height';
  const history = [];
  let dragging = null; // the room before this drag
  let laidOut = ''; // the part and buttons that are shown now

  const title = el('h2', { id: `room-editor-${editors}`, tabIndex: -1, textContent: 'Klopt je kamer?' });
  const status = el('p', { className: 'editor-status' });
  status.setAttribute('role', 'status');
  const choose = el('select', { id: `room-part-${editors}` });
  const fields = el('div', { className: 'editor-fields' });
  const undo = button('Maak ongedaan', () => {
    ({ room, unseen, selected } = history.pop());
    refresh();
  }, 'editor-undo');

  // Takes a changed room, or says why it stays as it was. part: what to choose next. pull: one pull on a tape is one
  // step back, however many sizes it passes.
  function apply(changed, part = selected, walls = unseen, pull = null) {
    if (!changed) {
      status.textContent = 'Die maat past niet: de muren zouden elkaar kruisen, of het wordt te klein of te groot.';
      return refresh({ keepStatus: true });
    }
    if (!pull || history.at(-1)?.pull !== pull) history.push({ room, unseen, selected, pull });
    [room, selected, unseen] = [changed, part, walls];
    return refresh();
  }

  const draft = createDraft(document, {
    onSelect(part) {
      selected = part;
      refresh();
    },
    onDrag(corner, spot) {
      dragging ??= { room, unseen, selected };
      const moved = edit.moveCorner(room, corner, spot);
      if (!moved) return;
      room = moved;
      refresh();
    },
    onDrop() {
      if (dragging && dragging.room !== room) history.push(dragging);
      dragging = null;
      refresh();
    },
  });

  function parts() {
    const slopes = edit.slopesOf(room);
    const names = (key, name) => (room[key] ?? []).map((item, i) => [`${name}-${i}`, i]);
    return [
      ['Kamer', [['height', 'Hele kamer']]],
      ['Muren', room.corners.map((_, i) => [`wall-${i}`, `Muur ${i + 1}${unseen.includes(i) ? ' (niet gezien)' : ''}`])],
      ['Hoeken', room.corners.map((_, i) => [`corner-${i}`, `Hoek ${i + 1}`])],
      ['Dak', slopes.flatMap(({ seen }, n) => (seen ? [[`slope-${n}`, `Dakvlak ${n + 1}`]] : []))],
      ['Dakramen', names('skylights', 'skylight').map(([id, i]) => [id, `Dakraam ${i + 1}`])],
      ['Verdiep', names('lofts', 'loft').map(([id, i]) => [id, `Verdiep ${i + 1}`])],
      ['Deuren en ramen', names('openings', 'opening').map(([id, i]) => [id, `${OPENINGS[room.openings[i].kind]} in muur ${room.openings[i].wall + 1}`])],
    ].filter(([, list]) => list.length);
  }

  let rows = 0;
  const unitOf = ({ unit }) => {
    const node = el('span', { className: 'editor-unit' }, unit);
    node.setAttribute('aria-hidden', 'true');
    return node;
  };
  let shown = []; // puts the sizes of now in the fields
  // One size: its name, a small tape to pull and the number itself.
  // value() reads the size as it is now, so the same field and tape go on working after a change.
  function row(label, value, change, kind = meters) {
    rows += 1;
    const id = `room-size-${editors}-${rows}`;
    const input = el('input', { id, type: 'text', inputMode: 'decimal', autocomplete: 'off' });
    const { per, ...range } = kind.tape;
    // The pull that is going on. Every size on the way starts from the room before it: a window that had to make way for
    // a moment comes back when you pull back.
    let pull = null;
    const tape = createTape(document, {
      ...range, small: true,
      onPick(to) {
        const [now, from] = [room, pull?.room ?? room];
        room = from;
        const changed = kind.show(to / per) === kind.show(value()) ? from : change(to / per);
        room = now;
        apply(changed, selected, unseen, pull);
        if (pull && changed === from) { // back where it began: no step to undo
          history.pop();
          refresh();
        }
        return Boolean(changed);
      },
    });
    tape.element.addEventListener('pointerdown', () => { pull = { room }; }, { capture: true });
    const show = () => {
      input.value = kind.show(value());
      // While you pull, the tape itself says where it is.
      if (kind.show(tape.value() / per) !== input.value) tape.show(value() * per);
    };
    show();
    shown.push(show);
    const set = (to) => apply(change(to));
    input.addEventListener('change', () => {
      const typed = Number(input.value.trim().replace(',', '.'));
      if (input.value.trim() === '' || !Number.isFinite(typed)) {
        status.textContent = 'Vul een getal in, bijvoorbeeld 2,50.';
        return refresh({ keepStatus: true });
      }
      if (kind.show(typed) !== kind.show(value())) set(typed);
      else show();
      return undefined;
    });
    input.addEventListener('keydown', (event) => {
      const sign = { ArrowUp: 1, ArrowDown: -1 }[event.key];
      if (!sign) return;
      event.preventDefault();
      set(value() + sign * kind.step);
    });
    return el('div', { className: 'editor-row' }, el('label', { htmlFor: id }, label, el('span', { className: 'visually-hidden' }, ` in ${kind === degrees ? 'graden' : 'meter'}`)), tape.element, el('div', { className: 'editor-size' }, input, unitOf(kind)));
  }
  const actions = (...buttons) => el('div', { className: 'editor-actions' }, ...buttons);
  const add = (what, onClick) => labelled(button(`+ ${what}`, onClick), `${what} toevoegen`);
  const last = (key) => (room[key] ?? []).length;

  function controls() {
    const [kind, number] = selected.split('-');
    const i = Number(number);
    if (kind === 'height') {
      return [
        row(room.roof ? 'Hoogste punt' : 'Hoogte', () => room.height, (v) => edit.setHeight(room, v)),
        row('Breedte', () => room.width, (v) => edit.setFloor(room, 0, v)),
        row('Diepte', () => room.length, (v) => edit.setFloor(room, 1, v)),
        actions(add('Verdiep', () => apply(edit.addItem(room, 'lofts'), `loft-${last('lofts')}`))),
      ];
    }
    if (kind === 'wall') {
      return [
        row('Breedte', () => edit.wallLengths(room)[i], (v) => edit.setWall(room, i, v)),
        row('Hoogte', () => edit.wallHeight(room, i), (v) => edit.setWallHeight(room, i, v)),
        actions(
          add('Hoek', () => apply(edit.addCorner(room, i), `corner-${(i + 1) % (room.corners.length + 1)}`, unseen.flatMap((w) => (w === i ? [w, w + 1] : [w > i ? w + 1 : w])))),
          ...WALL_NEW.map(([what, text]) => add(text, () => apply(edit.addItem(room, 'openings', i, what), `opening-${last('openings')}`))),
          add('Schuin dak', () => apply(edit.addSlope(room, i), `slope-${edit.slopesOf(room).length}`)),
        ),
      ];
    }
    if (kind === 'corner') {
      const move = (text, dx, dz) => {
        const node = labelled(button(text, () => apply(edit.moveCorner(room, i, [room.corners[i][0] + dx * CORNER_STEP, room.corners[i][1] + dz * CORNER_STEP])), 'editor-step'), `Hoek naar ${{ '←': 'links', '→': 'rechts', '↑': 'achter', '↓': 'voor' }[text]}`);
        return node;
      };
      const remove = button('Hoek weghalen', () => apply(edit.removeCorner(room, i), 'height', unseen.filter((w) => w !== i).map((w) => (w > i ? w - 1 : w))));
      remove.disabled = room.corners.length <= 3;
      return [
        row('Hoek', () => edit.anglesOf(room)[i], (v) => edit.setAngle(room, i, v), degrees),
        el('div', { className: 'editor-row' }, el('span', { className: 'editor-label' }, 'Verschuif 5 cm'), move('←', -1, 0), move('→', 1, 0), move('↑', 0, -1), move('↓', 0, 1)),
        el('p', { className: 'editor-hint' }, 'Je kunt een hoek ook slepen in de tekening. Dat gaat het best van boven.'),
        actions(remove),
      ];
    }
    if (kind === 'slope') {
      const slope = edit.slopeOf(room, i);
      const remove = button('Dakvlak weghalen', () => apply(edit.removeSlope(room, i), 'height'));
      return [
        ...(slope.level ? [] : [
          row('Breedte', () => edit.slopeSize(room, i).width, (v) => edit.setSlopeWidth(room, i, v)),
          row('Hoogte langs het dak', () => edit.slopeSize(room, i).long, (v) => edit.setSlopeLong(room, i, v)),
          row('Helling', () => edit.slopeOf(room, i).degrees, (v) => edit.setSlope(room, i, v), degrees),
        ]),
        row(slope.level ? 'Hoogte' : 'Onderkant vanaf de vloer', () => edit.slopeOf(room, i).low, (v) => edit.setLow(room, i, v)),
        actions(
          ...(slope.level ? [] : [add('Knik', () => apply(edit.addBend(room, i)))]),
          add('Dakraam', () => apply(edit.addItem(room, 'skylights', i), `skylight-${last('skylights')}`)),
          remove,
        ),
      ];
    }
    const key = LISTS[kind];
    const item = () => room[key][i];
    const set = (change) => (v) => edit.setItem(room, key, i, change(v, item()));
    const edge = (k) => Math.min(...room.corners.map((c) => c[k]));
    const sizes = {
      opening: () => [
        row('Breedte', () => item().width, set((v) => ({ width: v }))),
        row('Hoogte', () => item().top - item().bottom, set((v, { bottom }) => ({ top: bottom + v }))),
        row('Vanaf de vloer', () => item().bottom, set((v, { bottom, top }) => ({ bottom: v, top: top + v - bottom }))),
        row('Vanaf de hoek', () => item().at - item().width / 2, set((v, { width }) => ({ at: v + width / 2 }))),
      ],
      skylight: () => [
        row('Breedte', () => item().width, set((v) => ({ width: v }))),
        row('Hoogte', () => item().long, set((v) => ({ long: v }))),
        row('Midden vanaf links', () => item().x - edge(0), set((v) => ({ x: edge(0) + v }))),
        row('Midden vanaf achter', () => item().z - edge(1), set((v) => ({ z: edge(1) + v }))),
      ],
      loft: () => [
        row('Hoogte', () => item().height, set((v) => ({ height: v }))),
        row('Breedte', () => item().width, set((v) => ({ width: v }))),
        row('Diepte', () => item().depth, set((v) => ({ depth: v }))),
        row('Vanaf links', () => item().x - edge(0), set((v) => ({ x: edge(0) + v }))),
        row('Vanaf achter', () => item().z - edge(1), set((v) => ({ z: edge(1) + v }))),
      ],
    }[kind]();
    const hint = kind === 'loft' ? [el('p', { className: 'editor-hint' }, 'Loopt het verdiep verder dan de muur eronder? Maak het dan groter: de muren en het dak boven groeien mee.')] : [];
    return [...sizes, ...hint, actions(button('Weghalen', () => apply(edit.removeItem(room, key, i), 'height')))];
  }

  function refresh({ keepStatus = false } = {}) {
    const focused = document.activeElement;
    const inside = fields.contains(focused);
    if (!keepStatus) status.textContent = '';
    const groups = parts();
    if (!groups.some(([, list]) => list.some(([id]) => id === selected))) selected = 'height';
    choose.replaceChildren(...groups.map(([name, list]) => {
      const group = el('optgroup', { label: name }, ...list.map(([value, text]) => el('option', { value }, text)));
      return group;
    }));
    choose.value = selected;
    // The same part with the same buttons: only the sizes change. A new button would swallow a tap that is under way.
    const [kind, number] = selected.split('-');
    const layout = [selected, Boolean(room.roof), room.corners.length, kind === 'slope' && edit.slopeOf(room, Number(number)).level].join('|');
    if (layout === laidOut) shown.forEach((show) => show());
    else {
      shown = [];
      fields.replaceChildren(...controls(), el('p', { className: 'editor-hint' }, 'Trek aan het wieltje. Hou het vast om preciezer te gaan.'));
      laidOut = layout;
    }
    undo.disabled = !history.length || Boolean(dragging);
    draft.show(room, selected, unseen);
    // The focused button is gone with its part: the keyboard goes on at the list of parts.
    if (inside && !focused.isConnected) choose.focus({ preventScroll: true });
  }
  choose.addEventListener('change', () => {
    selected = choose.value;
    refresh();
  });

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    observer?.disconnect();
    if (dialog.open) dialog.close?.();
    dialog.remove();
    from?.focus?.({ preventScroll: true });
  }
  const leave = () => {
    close();
    onClose();
  };
  const ask = el('div', { className: 'editor-ask', hidden: true },
    el('p', {}, 'Je aanpassingen zijn nog niet bewaard. Toch sluiten?'),
    button('Verder aanpassen', () => goOn(), 'btn-primary'),
    button('Gooi weg', leave));
  ask.setAttribute('role', 'alertdialog');
  ask.setAttribute('aria-label', 'Aanpassingen weggooien?');
  const stop = () => {
    if (!history.length) return leave();
    ask.hidden = false;
    for (const part of behind()) part.setAttribute('inert', '');
    return ask.querySelector('button').focus();
  };
  // While it asks, only the two answers can be used.
  const behind = () => [...dialog.children].filter((part) => part !== ask);
  function goOn() {
    ask.hidden = true;
    for (const part of behind()) part.removeAttribute('inert');
    title.focus({ preventScroll: true });
  }

  const note = el('p', { className: 'editor-note' }, doubt
    ? 'De muren sloten niet overal op elkaar aan. We hebben ze voor je dichtgetekend. Kijk ze na en pas aan wat niet klopt.'
    : 'Tik een muur, hoek of dakvlak aan en verbeter de maat. Klopt alles? Kies dan Klaar.');
  const dialog = el('dialog', { className: 'room-editor' },
    el('div', { className: 'editor-stage' },
      el('div', { className: 'editor-head' }, title, labelled(button('×', stop, 'editor-close'), 'Sluiten')),
      draft.element,
      el('div', { className: 'editor-views' }, button('3D', () => draft.inside(), 'editor-view'), button('Van boven', () => draft.fromAbove(), 'editor-view'))),
    el('div', { className: 'editor-panel' },
      note,
      el('label', { htmlFor: choose.id, className: 'editor-label' }, 'Wat wil je aanpassen?'),
      el('span', { className: 'select-wrap' }, choose),
      fields,
      ...(share ? [el('div', { className: 'editor-share' }, el('p', { className: 'editor-hint' }, 'Klopt de scan niet? Deel dan wat je iPhone echt gemeten heeft.'), actions(button('Deel de ruwe scan', async () => {
        const shared = await share().catch(() => false);
        status.textContent = shared ? '' : 'Deze scan staat niet meer op je iPhone. Scan de kamer opnieuw om hem te delen.';
      })))] : []),
      status),
    el('div', { className: 'editor-foot' }, undo, button('Klaar', () => {
      close();
      onDone(room);
    }, 'btn-primary')),
    ask);
  dialog.setAttribute('aria-labelledby', title.id);
  // Escape asks first when there is something to lose.
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    if (ask.hidden) stop();
    else goOn();
  });
  const show = () => (dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', ''));
  // A browser may close it anyway on a second Escape: then it comes back with the question.
  dialog.addEventListener('close', () => {
    if (closed) return;
    if (history.length) show();
    stop();
  });
  document.body.append(dialog);
  show();
  const Observer = document.defaultView.ResizeObserver;
  const observer = Observer ? new Observer(() => draft.redraw()) : null;
  observer?.observe(draft.element);
  refresh();
  title.focus({ preventScroll: true });
  return close;
}
