// The room on each photo of "Inspiratie en uitleg", rebuilt for "Bekijk in 3D" (feedback Ilian, 27 Dec).
// Only data, estimated by eye from the photo; room-photo.js draws it. Everything in meters.
// room: as in room-shape.js (corners from the back left corner, wall i runs from corner i to the next).
//   look on an opening: french (glass double door), sash (window with a cross bar), ajar (a door that stands open).
// look: colours of the walls, ceiling and floor. floor: planks (tones, plank: width, long: length, away: they run from front to back) or tiles; light: the lamp; tile: size of a tile.
// pieces: on the floor { x, z, rot } from the back left corner (its back at -d/2, rot in degrees), or on a wall
//   { wall, at (its middle, along the wall), lift (its bottom) }. behind: hides together with this wall.
// view: the first look. yaw and tilt in degrees, zoom, and the spot it turns around [x, height, z].
const rect = (w, l) => [[0, 0], [w, 0], [w, l], [0, l]];

export const PHOTO_ROOMS = {
  // Blue living room: two French doors, a bay window with a chess table, a striped sofa.
  'muur-schilderen': {
    room: {
      id: 'foto-muur', width: 5.9, length: 4.8, wall: 5.2, height: 2.8,
      corners: [[0, 0], [5.2, 0], [5.2, 0.9], [5.9, 1.5], [5.9, 3.3], [5.2, 3.9], [5.2, 4.8], [0, 4.8]],
      openings: [
        { kind: 'window', look: 'french', wall: 0, at: 0.95, width: 1.25, bottom: 0.02, top: 2.25 },
        { kind: 'window', look: 'french', wall: 0, at: 3.1, width: 1.15, bottom: 0.02, top: 2.25 },
        { kind: 'window', look: 'sash', wall: 2, at: 0.46, width: 0.66, bottom: 0.75, top: 2.2 },
        { kind: 'window', look: 'sash', wall: 3, at: 0.9, width: 1.5, bottom: 0.75, top: 2.2 },
        { kind: 'window', look: 'sash', wall: 4, at: 0.46, width: 0.66, bottom: 0.75, top: 2.2 },
      ],
    },
    look: { wall: '#437f8f', ceiling: '#efe7da', crown: '#d9b98a', outside: 'garden', floor: { tones: ['#c98544', '#bd7838', '#b06c30'], grain: '#8a5122', plank: 0.09, long: 1.3 } },
    lamp: { what: 'bronze', x: 2.7, z: 2.3 },
    pieces: [
      { what: 'rug', x: 2.3, z: 2.55, w: 3.1, d: 2.3, h: 0.01 },
      { what: 'camelback', x: 2.15, z: 0.72, w: 2.3, d: 0.9, h: 1.0 },
      { what: 'turnedtable', x: 2.55, z: 1.95, w: 1.3, d: 0.55, h: 0.48 },
      { what: 'wingchair', x: 4.0, z: 3.35, rot: 222, w: 0.85, d: 0.85, h: 1.1 },
      { what: 'floorlamp', x: 4.0, z: 0.32, w: 0.42, d: 0.42, h: 1.6 },
      { what: 'glasscase', x: 4.72, z: 0.21, w: 0.8, d: 0.36, h: 1.7, behind: 0 },
      { what: 'chesstable', x: 5.3, z: 2.4, w: 0.7, d: 1.05, h: 0.78 },
      { what: 'splatchair', x: 5.3, z: 1.6, rot: 0, w: 0.44, d: 0.46, h: 1.05 },
      { what: 'splatchair', x: 5.3, z: 3.2, rot: 180, w: 0.44, d: 0.46, h: 1.05 },
      { what: 'goldframe', wall: 0, at: 2.02, lift: 1.98, w: 0.36, d: 0.03, h: 0.42 },
      { what: 'goldframe', wall: 0, at: 2.02, lift: 1.12, w: 0.42, d: 0.03, h: 0.76 },
    ],
    view: { yaw: 40, tilt: 9, zoom: 1.75, spot: [3.1, 1.2, 2.0] },
  },
  // Taupe living room with grey oak laminate, open to a second sitting room behind it.
  'laminaat-leggen': {
    room: {
      id: 'foto-laminaat', width: 4.8, length: 7.05, wall: 3.9, height: 2.6,
      corners: [[0, 0], [3.9, 0], [3.9, 2.9], [3.3, 2.9], [3.3, 3.05], [4.8, 3.05], [4.8, 7.05], [0, 7.05], [0, 3.05], [0.9, 3.05], [0.9, 2.9], [0, 2.9]],
      openings: [
        { kind: 'window', look: 'blind', wall: 0, at: 1.75, width: 2.4, bottom: 0.7, top: 2.2 },
        { kind: 'door', look: 'ajar', wall: 5, at: 0.62, width: 0.85, bottom: 0, top: 2.1 },
      ],
    },
    look: { wall: '#b5a895', ceiling: '#f4f2ee', outside: 'white', floor: { tones: ['#b8a893', '#ae9d88', '#a4927d'], grain: '#8d7b68', plank: 0.19, long: 2.2, away: true } },
    lamp: { what: 'branch', x: 1.9, z: 1.5 },
    // The wide passage: the wall above it and its white frame.
    passage: { wall: 4, from: 0.9, to: 3.3, back: 2.9, front: 3.05, top: 2.15 },
    pieces: [
      { what: 'sofa', x: 4.3, z: 5.7, rot: 270, w: 2.6, d: 0.96, h: 0.85 },
      { what: 'crosstable', x: 2.75, z: 5.5, rot: 90, w: 1.5, d: 0.85, h: 0.42 },
      { what: 'photoframe', wall: 4, at: 0.6, lift: 1.3, w: 0.32, d: 0.03, h: 0.56 },
      { what: 'thermostat', wall: 4, at: 1.05, lift: 1.42, w: 0.09, d: 0.02, h: 0.09 },
      { what: 'photostrip', wall: 5, at: 1.4, lift: 1.2, w: 0.28, d: 0.03, h: 0.85 },
      { what: 'poster', wall: 5, at: 2.1, lift: 1.42, w: 0.58, d: 0.02, h: 0.62 },
      { what: 'poster', wall: 5, at: 2.82, lift: 1.42, w: 0.58, d: 0.02, h: 0.62 },
      { what: 'poster', wall: 5, at: 3.54, lift: 1.42, w: 0.58, d: 0.02, h: 0.62 },
      { what: 'curtain', wall: 0, at: 3.35, lift: 0.02, w: 0.65, d: 0.14, h: 2.4 },
      { what: 'plainrug', x: 1.95, z: 1.55, w: 2.3, d: 1.7, h: 0.01 },
      { what: 'beigesofa', x: 3.42, z: 1.5, rot: 270, w: 1.9, d: 0.88, h: 0.85 },
      { what: 'patternchair', x: 0.95, z: 0.95, rot: 40, w: 0.8, d: 0.8, h: 0.85 },
      { what: 'glasstable', x: 1.95, z: 1.6, w: 0.85, d: 0.6, h: 0.42 },
    ],
    view: { yaw: 42, tilt: 9, zoom: 1.9, spot: [3.0, 1.1, 4.3] },
  },
  // White tiled bathroom: a wide mirror above mirrored cabinets, a tall pier and the bath behind it.
  'badkamer-betegelen': {
    room: {
      id: 'foto-badkamer', width: 3.2, length: 2.6, wall: 3.2, height: 2.4, corners: rect(3.2, 2.6),
      openings: [{ kind: 'door', wall: 2, at: 2.4, width: 0.85, bottom: 0, top: 2.05 }],
    },
    look: { ceiling: '#fbfbfa', outside: 'white', light: '#fff6ea', tile: 0.2, bands: [1.2, 2.18], floor: { tiles: 0.2 } },
    lamp: { what: 'spots', at: [[1.2, 0.9], [2.8, 0.9], [1.2, 1.9]] },
    pieces: [
      { what: 'ledge', x: 0.49, z: 0.12, w: 0.98, d: 0.24, h: 1.02, behind: 0 },
      { what: 'toilet', x: 0.45, z: 0.53, w: 0.38, d: 0.56, h: 0.42 },
      { what: 'tiledwall', x: 1.04, z: 0.31, w: 0.12, d: 0.62, h: 1.22, behind: 0 },
      { what: 'vanity', x: 1.72, z: 0.28, w: 1.24, d: 0.56, h: 0.86, behind: 0 },
      { what: 'tiledwall', x: 2.4, z: 0.34, w: 0.12, d: 0.68, h: 2.4, behind: 0 },
      { what: 'bathtub', x: 2.83, z: 0.9, rot: 270, w: 1.8, d: 0.74, h: 0.58 },
      { what: 'mirror', wall: 0, at: 1.17, lift: 1.22, w: 2.32, d: 0.02, h: 0.94 },
      { what: 'towelrail', wall: 3, at: 0.9, lift: 1.4, w: 0.6, d: 0.08, h: 0.03 },
    ],
    view: { yaw: 36, tilt: 12, zoom: 1.45, spot: [1.8, 1.1, 0.9] },
  },
  // The photo only shows a wall with the rack, so the rest of the room stays plain.
  'rek-ophangen': {
    room: {
      id: 'foto-rek', width: 2.6, length: 2, wall: 2.6, height: 2.4, corners: rect(2.6, 2),
      openings: [{ kind: 'window', look: 'sash', wall: 3, at: 0.85, width: 1.0, bottom: 0.9, top: 2.05 }],
    },
    look: { light: '#fff1de', wall: '#f3f2ec', ceiling: '#fbfaf7', outside: 'white', floor: { tones: ['#cbb08c', '#c2a680', '#b89b74'], grain: '#9a7a52', plank: 0.16, long: 1.6 } },
    lamp: null,
    pieces: [{ what: 'framerack', wall: 0, at: 1.3, lift: 1.12, w: 1.0, d: 0.2, h: 0.54 }],
    view: { yaw: 20, tilt: 3, zoom: 2.5, spot: [1.3, 1.36, 0.1] },
  },
};
