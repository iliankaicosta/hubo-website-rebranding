// What the iPhone app answers after a scan (RoomShape.forWebsite in ios/), used by several tests.
// 5 x 4 m, with a corner of 2 x 1,5 m left out in the front on the right: 17 m2.
export const L_SCAN = {
  width: 5, length: 4, wall: 5, height: 2.5, area: 17, rectangle: false,
  corners: [[0, 0], [5, 0], [5, 2.5], [3, 2.5], [3, 4], [0, 4]],
  openings: [
    { kind: 'window', x: 2, y: 0.05, width: 1.4, bottom: 0.9, top: 2.1 },
    { kind: 'door', x: 0, y: 3, width: 0.9, bottom: 0, top: 2.05 },
  ],
  objects: [],
};
