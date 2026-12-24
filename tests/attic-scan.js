// What the iPhone app answers for an attic room under a pointed roof (RoomShape.forWebsite in ios/).
// 5 x 4 m. The ridge runs from back to front at x = 3 and is 4 m high. On the left the roof comes down to 1 m,
// on the right the wall is straight and 3 m high. In the back, 2,2 m up, there is an extra floor of 5 x 1,5 m.
export const ATTIC_SCAN = {
  width: 5, length: 4, wall: 5, height: 4, area: 20, rectangle: true,
  corners: [[0, 0], [5, 0], [5, 4], [0, 4]],
  roof: [[1, 0, 1], [-0.5, 0, 5.5]],
  lofts: [{ x: 0, y: 0, width: 5, length: 1.5, height: 2.2 }],
  openings: [
    { kind: 'door', x: 5, y: 3, width: 0.9, bottom: 0, top: 2.05 },
    { kind: 'window', x: 1, y: 2.5, width: 0.8, bottom: 1.5, top: 2.5 },
  ],
  objects: [],
};
