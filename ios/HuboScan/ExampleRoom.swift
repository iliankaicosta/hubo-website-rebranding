/// An L-shaped room as a scan would give it: loose walls that stop just before the corners.
enum ExampleRoom {
    static let walls = [
        ScannedWall(start: Point(x: 0.05, y: 0), end: Point(x: 4.95, y: 0), height: 2.52),
        ScannedWall(start: Point(x: 5, y: 2.46), end: Point(x: 5, y: 0.04), height: 2.5),
        ScannedWall(start: Point(x: 3.04, y: 2.5), end: Point(x: 4.96, y: 2.5), height: 2.5),
        ScannedWall(start: Point(x: 0, y: 3.95), end: Point(x: 0, y: 0.05), height: 2.5),
        ScannedWall(start: Point(x: 3, y: 2.55), end: Point(x: 3, y: 3.95), height: 2.48),
        ScannedWall(start: Point(x: 2.95, y: 4), end: Point(x: 0.04, y: 4), height: 2.5),
    ]
}
