/// An L-shaped living room as a scan would give it: loose walls that stop just before the corners, and furniture.
enum ExampleRoom {
    static let walls = [
        ScannedWall(start: Point(x: 0.05, y: 0), end: Point(x: 4.95, y: 0), height: 2.52),
        ScannedWall(start: Point(x: 5, y: 2.46), end: Point(x: 5, y: 0.04), height: 2.5),
        ScannedWall(start: Point(x: 3.04, y: 2.5), end: Point(x: 4.96, y: 2.5), height: 2.5),
        ScannedWall(start: Point(x: 0, y: 3.95), end: Point(x: 0, y: 0.05), height: 2.5),
        ScannedWall(start: Point(x: 3, y: 2.55), end: Point(x: 3, y: 3.95), height: 2.48),
        ScannedWall(start: Point(x: 2.95, y: 4), end: Point(x: 0.04, y: 4), height: 2.5),
    ]

    static let scan = ScannedRoom(
        walls: walls,
        openings: [
            ScannedOpening(kind: .window, middle: Point(x: 1.7, y: 0), width: 1.8, bottom: 0.85, top: 2.15),
            ScannedOpening(kind: .door, middle: Point(x: 0, y: 3.4), width: 0.85, bottom: 0, top: 2.03),
        ],
        objects: [
            ScannedObject(kind: "sofa", form: "lShaped", middle: Point(x: 1.3, y: 0.82), angle: 0, width: 2.4, depth: 1.5, height: 0.82, bottom: 0),
            ScannedObject(kind: "table", form: "coffee", middle: Point(x: 1.6, y: 2.2), angle: 2, width: 1.0, depth: 0.6, height: 0.38, bottom: 0),
            ScannedObject(kind: "storage", middle: Point(x: 1.5, y: 3.78), angle: 180, width: 1.5, depth: 0.42, height: 0.5, bottom: 0),
            ScannedObject(kind: "television", middle: Point(x: 1.5, y: 3.85), angle: 180, width: 1.2, depth: 0.08, height: 0.7, bottom: 0.55),
            ScannedObject(kind: "table", middle: Point(x: 4.0, y: 1.3), angle: 90, width: 1.4, depth: 0.8, height: 0.75, bottom: 0),
            ScannedObject(kind: "chair", middle: Point(x: 3.5, y: 1.0), angle: -90, width: 0.45, depth: 0.5, height: 0.86, bottom: 0),
            ScannedObject(kind: "chair", middle: Point(x: 4.5, y: 1.5), angle: 90, width: 0.45, depth: 0.5, height: 0.86, bottom: 0),
        ]
    )
}
