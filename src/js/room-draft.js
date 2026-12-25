// The bare room as a drawing you can turn (feedback Ilian, 24 Dec): only walls, roof, extra floor and openings, each
// part to be chosen with a tap and every corner to be dragged. SVG, so it is sharp, light and also works without WebGL.
import { scaledRoom, wallsOf, wallTop, wallEdge, roofFaces, heightAt, ceilingAt, upstairsOf, roomReach } from './room-shape.js';
import { orientation, hiddenFaces, dragAngles, clampTilt } from './room-scene.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const START = { yaw: -30, tilt: 32 };
const TAP_PX = 6;
// Free edges around the room, in pixels: for the title, the buttons under it and the sizes beside it.
const EDGE = { top: 64, bottom: 72, side: 44 };

export function createDraft(document, { onSelect, onDrag, onDrop, still = null }) {
  const edge = still ? { top: 14, bottom: 14, side: 14 } : EDGE;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('class', 'editor-drawing');
  let angle = { ...START };
  let shown = null; // { room, dims, middle, selected, guessed }
  let held = null; // while a corner is dragged the room does not move or grow under your finger

  const put = (tag, attributes, text) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attributes)) if (value !== undefined && value !== false) node.setAttribute(name, value === true ? '' : value);
    if (text) node.textContent = text;
    svg.append(node);
  };

  // The drawing is as large as its place on the screen, one unit for every pixel, with the room in the middle.
  function sizeOf() {
    if (still) return still;
    const { width, height } = svg.getBoundingClientRect();
    return { width: width || 400, height: height || 400 };
  }
  // How many pixels a meter gets, so the room just fits from where you look.
  function scaleOf(dims) {
    // A floor that runs on past the walls has to fit too.
    const more = roomReach(dims) / (Math.hypot(dims.width, dims.depth) / 2);
    const [W, H, D] = [dims.width * more, dims.height, dims.depth * more];
    const { width, height } = sizeOf();
    const [yaw, tilt] = [angle.yaw, angle.tilt].map((v) => (v * Math.PI) / 180);
    const [across, along] = [Math.abs(Math.cos(yaw)), Math.abs(Math.sin(yaw))];
    const wide = W * across + D * along;
    const high = (W * along + D * across) * Math.abs(Math.sin(tilt)) + H * Math.cos(tilt);
    return Math.max(4, Math.min((width - 2 * edge.side) / wide, (height - edge.top - edge.bottom) / high) * 0.92);
  }

  function look() {
    const { dims, middle } = shown;
    const frame = held ?? { middle, height: dims.height, distance: Math.hypot(dims.width, dims.depth, dims.height) * 3, scale: scaleOf(dims) };
    const { distance } = frame;
    const rotate = orientation(angle.yaw, angle.tilt);
    const shift = { x: middle.x - frame.middle.x, z: middle.z - frame.middle.z };
    // From a spot in the room (its middle at 0, 0) to the drawing.
    const place = ({ x, y = 0, z }) => {
      const [px, py, pz] = rotate([x + shift.x, y - frame.height / 2, z + shift.z]);
      const size = (frame.scale * distance) / (distance - pz);
      return { x: px * size, y: -py * size, depth: pz };
    };
    return { frame, distance, rotate, place };
  }

  function draw() {
    const { dims, room, selected, guessed } = shown;
    const { place, rotate, distance } = look();
    const { width, height } = sizeOf();
    svg.setAttribute('viewBox', `${-width / 2} ${-(height + edge.top - edge.bottom) / 2} ${width} ${height}`);
    svg.replaceChildren();
    const line = (spots) => spots.map((spot) => { const p = place(spot); return `${p.x.toFixed(2)},${p.y.toFixed(2)}`; }).join(' ');
    const hidden = hiddenFaces(rotate, dims, distance);
    const walls = wallsOf(dims);
    const upper = upstairsOf(dims);
    const on = (wall, along, y) => ({ x: wall.x + wall.along[0] * along, y, z: wall.z + wall.along[1] * along });
    const openings = (room.openings ?? []).map((o, i) => {
      const wall = walls[o.wall];
      const [l, r] = [o.at - wall.length / 2 - o.width / 2, o.at - wall.length / 2 + o.width / 2];
      const under = (along, y) => on(wall, along, Math.min(y, heightAt(dims, on(wall, along, 0))));
      return { part: `opening-${i}`, face: wall.id, className: `is-${o.kind}`, spots: [under(l, o.bottom), under(r, o.bottom), under(r, o.top), under(l, o.top)] };
    });
    const skylights = (dims.skylights ?? []).map(({ x, z, width, long }, i) => {
      const face = roofFaces(dims).find(({ id }) => id === ceilingAt(dims, { x, z }));
      if (!face) return null;
      const [a, b, c] = face.plane;
      const steep = Math.hypot(a, b) || 1;
      const [up, side] = [[a / steep, b / steep], [-b / steep, a / steep]];
      const high = long / 2 / Math.hypot(1, steep);
      const spots = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => {
        const [px, pz] = [x + (side[0] * s * width) / 2 + up[0] * t * high, z + (side[1] * s * width) / 2 + up[1] * t * high];
        return { x: px, z: pz, y: a * px + b * pz + c };
      });
      return { part: `skylight-${i}`, face: face.id, className: 'is-window', spots };
    }).filter(Boolean);
    const surfaces = [
      { part: 'floor', face: 'floor', className: 'is-floor', spots: dims.outline.map((p) => ({ ...p, y: 0 })) },
      ...walls.map((wall, i) => ({ part: `wall-${i}`, face: wall.id, className: 'is-wall', guessed: guessed.includes(i), spots: [on(wall, -wall.length / 2, 0), on(wall, wall.length / 2, 0), ...wallEdge(dims, wall).toReversed().map(([t, y]) => on(wall, t, y))] })),
      // Upstairs, past the walls of the room below: these belong to their extra floor.
      ...upper.walls.map((wall) => ({ part: `loft-${wall.loft}`, face: wall.id, className: 'is-wall', spots: [on(wall, -wall.length / 2, wall.floor), on(wall, wall.length / 2, wall.floor), ...wallTop(dims, wall, wall.floor).toReversed().map(([t, y]) => on(wall, t, y))] })),
      ...(dims.roof?.length ? [] : upper.faces.map(({ spots }) => ({ part: 'height', face: 'ceiling', className: 'is-ceiling', spots }))),
      ...[...roofFaces(dims), ...(dims.roof?.length ? upper.faces : [])].map(({ id, spots, level }) => ({ part: Number(id.slice(4)) < shown.planes ? `slope-${id.slice(4)}` : 'height', face: id, className: level ? 'is-ceiling' : 'is-slope', spots })),
      ...(dims.roof?.length ? [] : [{ part: 'height', face: 'ceiling', className: 'is-ceiling', spots: dims.outline.map((p) => ({ ...p, y: dims.height })) }]),
    ].map((s) => ({ ...s, away: hidden.includes(s.face), depth: s.spots.reduce((sum, p) => sum + place(p).depth, 0) / s.spots.length }));
    const show = ({ part, className, spots, away, guessed: unseen }) => put('polygon', {
      points: line(spots), 'data-part': part, 'data-guessed': unseen, 'data-selected': part === selected,
      class: `${className}${away ? ' is-near' : ''}`,
    });
    // From far to near: what you look at, then the extra floor, then only the edges of what you look through.
    const [floor, ...rest] = surfaces;
    show(floor);
    for (const surface of rest.filter(({ away }) => !away).sort((a, b) => a.depth - b.depth)) {
      show(surface);
      for (const hole of [...openings, ...skylights]) if (hole.face === surface.face) show(hole);
    }
    (dims.lofts ?? []).forEach(({ x, z, width, depth, height }, i) => {
      show({ part: `loft-${i}`, className: 'is-loft', spots: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => ({ x: x + (s * width) / 2, y: height, z: z + (t * depth) / 2 })) });
    });
    for (const surface of rest.filter(({ away }) => away)) {
      show({ ...surface });
      for (const hole of [...openings, ...skylights]) if (hole.face === surface.face) show({ ...hole, away: true });
    }
    if (still) return;
    walls.forEach((wall, i) => {
      const { x, y } = place({ ...on(wall, 0, 0), x: wall.x - wall.normal[0] * 0.25, z: wall.z - wall.normal[1] * 0.25 });
      if (wall.length > 0.6 || selected === `wall-${i}`) put('text', { x: x.toFixed(2), y: y.toFixed(2), 'font-size': 15, 'data-part': `wall-${i}`, 'data-selected': selected === `wall-${i}` }, `${wall.length.toFixed(2).replace('.', ',')} m`);
    });
    dims.outline.forEach((spot, i) => {
      const { x, y } = place(spot);
      put('circle', { cx: x.toFixed(2), cy: y.toFixed(2), r: 7, class: 'corner-dot', 'data-selected': selected === `corner-${i}` });
      put('circle', { cx: x.toFixed(2), cy: y.toFixed(2), r: 20, class: 'corner-hit', 'data-part': `corner-${i}` });
    });
  }

  // How far a corner goes over the floor for a finger that moves dx, dy pixels.
  function overFloor(start, dx, dy) {
    const { place } = look();
    const [from, right, down] = [place(start), place({ ...start, x: start.x + 0.01 }), place({ ...start, z: start.z + 0.01 })];
    const [a, b, c, d] = [right.x - from.x, down.x - from.x, right.y - from.y, down.y - from.y].map((v) => v * 100);
    const size = a * d - b * c;
    if (Math.abs(size) < 1) return null; // looking along the floor: a corner cannot be dragged
    return [(d * dx - b * dy) / size, (a * dy - c * dx) / size];
  }

  let pointer = null;
  svg.addEventListener('pointerdown', (event) => {
    if (pointer || still) return;
    const part = event.target.getAttribute?.('data-part');
    const corner = part?.startsWith('corner-') ? Number(part.slice(7)) : null;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, part, corner, moved: false, angle: { ...angle } };
    if (corner !== null) {
      pointer.spot = shown.room.corners[corner];
      pointer.frame = look().frame;
      pointer.over = overFloor.bind(null, shown.dims.outline[corner]);
    }
    svg.setPointerCapture?.(event.pointerId);
  });
  svg.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer?.id) return;
    const [dx, dy] = [event.clientX - pointer.x, event.clientY - pointer.y];
    if (!pointer.moved && Math.hypot(dx, dy) < TAP_PX) return;
    if (!pointer.moved && pointer.corner !== null) {
      // Measured once, before the room changes under it.
      const [ux, uy] = [pointer.over(1, 0), pointer.over(0, 1)];
      pointer.per = ux && uy && [ux, uy];
      held = pointer.frame;
      onSelect(pointer.part);
    }
    pointer.moved = true;
    if (pointer.per) {
      const [ux, uy] = pointer.per;
      return onDrag(pointer.corner, [pointer.spot[0] + ux[0] * dx + uy[0] * dy, pointer.spot[1] + ux[1] * dx + uy[1] * dy]);
    }
    const turn = dragAngles(dx, dy);
    angle = { yaw: pointer.angle.yaw + turn.yaw, tilt: Math.max(0, clampTilt(pointer.angle.tilt + turn.tilt)) };
    draw();
  });
  const release = (event) => {
    if (event.pointerId !== pointer?.id) return;
    const { moved, part, per } = pointer;
    pointer = null;
    held = null;
    if (moved && per) onDrop();
    else if (!moved && event.type === 'pointerup' && part && part !== 'floor') onSelect(part);
    if (shown) draw();
  };
  svg.addEventListener('pointerup', release);
  svg.addEventListener('pointercancel', release);

  // guessed: the walls the scan did not see itself.
  function show(room, selected, guessed = []) {
    const [xs, zs] = [0, 1].map((k) => room.corners.map((c) => c[k]));
    shown = {
      room, selected, guessed,
      planes: (room.roof ?? []).flatMap((side) => (Array.isArray(side[0]) ? side : [side])).length,
      dims: scaledRoom(room, { width: room.width * 100, second: room.length * 100, isFloor: true }),
      middle: { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 },
    };
    svg.setAttribute('aria-label', `Je kamer in 3D: ${room.corners.length} muren, ${room.height.toFixed(2).replace('.', ',')} m hoog. Sleep om te draaien, tik een deel aan om het te kiezen.`);
    draw();
  }
  function turnTo(yaw, tilt) {
    angle = { yaw, tilt };
    draw();
  }
  return { element: svg, show, redraw: () => shown && draw(), fromAbove: () => turnTo(0, 90), inside: () => turnTo(START.yaw, START.tilt) };
}

// A still picture of the room, for the card of a project (feedback Ilian, 25 Dec).
export function roomPicture(document, room, label) {
  const { element, show } = createDraft(document, { still: { width: 400, height: 300 } });
  show(room, null);
  element.setAttribute('class', 'editor-drawing project-room');
  element.setAttribute('aria-label', label);
  return element;
}
