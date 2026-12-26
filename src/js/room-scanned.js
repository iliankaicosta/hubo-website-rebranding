// From the answer of the iPhone app to the room and the furniture of the website (feedback Ilian, 23 Dec).
// The app sends what Apple's RoomPlan recognises: a kind, sometimes a form, a place, a turn and its measures.
import { shapeFromScan, scaledRoom, wallsOf, fromWall, distanceToWall } from './room-shape.js';
import { HEX, footprint, onTheirTops, pieceOf } from './room-furniture.js';

const LOW_TABLE = 0.55;
const KINDS = {
  bed: 'bed', refrigerator: 'koelkast', stove: 'fornuis', oven: 'oven', dishwasher: 'vaatwasser', washerDryer: 'wasmachine',
  sink: 'lavabo', toilet: 'toilet', bathtub: 'bad', television: 'tv', fireplace: 'haard', stairs: 'trap', mattress: 'matras',
  sofa: ({ form }) => (/^lShaped/.test(form) ? 'hoekzetel' : form === 'singleSeat' ? 'fauteuil' : 'zetel'),
  table: ({ form, height }) => (form === 'coffee' || height < LOW_TABLE ? 'salontafel' : form === 'circularElliptic' ? 'rondetafel' : 'eettafel'),
  chair: ({ form }) => ({ stool: 'kruk', swivel: 'bureaustoel' })[form] ?? 'stoel',
  storage: ({ form, height, bottom }) => (bottom > 0.9 ? 'hangkast' : form === 'shelf' ? 'boekenkast' : height > 1.3 ? 'hogekast' : 'onderkast'),
};
const idOf = (object) => {
  const kind = Object.hasOwn(KINDS, object.kind) ? KINDS[object.kind] : 'blok'; // something new: a plain block in its size
  return typeof kind === 'function' ? kind(object) : kind;
};
// Drawn with the back against a wall, so it matters which side is the back.
const HAS_BACK = ['zetel', 'hoekzetel', 'fauteuil', 'bed', 'matras', 'koelkast', 'fornuis', 'oven', 'vaatwasser', 'wasmachine', 'lavabo', 'toilet', 'bad', 'tv', 'haard', 'onderkast', 'hogekast', 'hangkast', 'boekenkast'];
const STRAIGHT = 8; // degrees: a scan is never exactly straight
const mm = (v) => Math.round(v * 1000) / 1000;
const turned = (rot) => ((Math.round(rot) % 360) + 360) % 360;

function straightened(turn) {
  const quarter = Math.round(turn / 90) * 90;
  return turned(Math.abs(turn - quarter) <= STRAIGHT ? quarter : turn);
}

const nearest = (dims, point) => Math.min(...wallsOf(dims).map((wall) => distanceToWall(wall, point)));
const halfway = (a, b) => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });

// With its front close to a wall and its back free, the scan had it the wrong way round.
function backToWall(piece, dims) {
  const [a, b, c, d] = footprint(piece, dims);
  const [back, front] = [nearest(dims, halfway(a, b)), nearest(dims, halfway(c, d))];
  return front < 0.35 && back - front > 0.3 ? { ...piece, rot: turned(piece.rot + 180) } : piece;
}

// A piece that sticks a little through a wall is moved up to that wall.
function besideWalls(piece, dims) {
  let { x, z } = piece;
  for (const wall of wallsOf(dims)) {
    const middle = fromWall(wall, { x, z });
    if (middle.into <= 0 || Math.abs(middle.along) > wall.length / 2) continue;
    const through = Math.min(...footprint({ ...piece, x, z }, dims).map((corner) => fromWall(wall, corner).into));
    if (through >= 0 || through < -0.6) continue;
    x -= through * wall.normal[0];
    z -= through * wall.normal[1];
  }
  return { ...piece, x: mm(x), z: mm(z) };
}

const complete = (o) => o && [o.x, o.y, o.turn, o.width, o.depth, o.height, o.bottom].every(Number.isFinite) && [o.width, o.depth, o.height].every((v) => v > 0.02 && v < 10);

// id: a new name for this scan, so its furniture shows only in this room.
export function roomFromScan(measured, id) {
  const room = shapeFromScan(measured, id);
  if (!room) return { room: null, pieces: [] };
  const dims = scaledRoom(room, { width: room.width * 100, second: room.length * 100, isFloor: true });
  const [xs, zs] = [0, 1].map((i) => room.corners.map((corner) => corner[i]));
  const middle = { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
  const pieces = (measured.objects ?? []).filter(complete).map((object, i) => {
    const kind = idOf(object);
    let { width: w, depth: d, turn } = object;
    // A bed is longer than it is wide and a bath the other way round; the scan may call either side the width.
    if ((['bed', 'matras'].includes(kind) && w > d) || (kind === 'bad' && d > w)) [w, d, turn] = [d, w, turn + 90];
    const { colors } = pieceOf(kind);
    // The colour the camera saw (feedback Ilian, 26 Dec), so a black cupboard is black here too.
    const seen = colors && HEX.test(object.color) ? object.color : null;
    const piece = {
      uid: `${kind}-${id}-${i + 1}`, id: kind, scan: id, ...(colors && { color: seen ?? colors[0].id }), ...(seen && { seen }),
      x: object.x - middle.x, z: object.y - middle.z, rot: straightened(turn), w: mm(w), d: mm(d), h: mm(object.height), lift: mm(Math.max(0, object.bottom < 0.1 ? 0 : object.bottom)),
    };
    return besideWalls(HAS_BACK.includes(kind) ? backToWall(piece, dims) : piece, dims);
  });
  // doubt: the walls did not all meet; guessed: the walls (by number) that were drawn in between.
  const guessed = (Array.isArray(measured.guessed) ? measured.guessed : []).filter((i) => Number.isInteger(i) && i >= 0 && i < room.corners.length);
  return { room, pieces: onTheirTops(pieces, dims), doubt: measured.doubt === true, guessed };
}
