import Foundation

/// A spot on the floor plan in meters, seen from above.
struct Point: Equatable {
    var x: Double
    var y: Double

    func distance(to other: Point) -> Double { hypot(x - other.x, y - other.y) }
    func middle(to other: Point) -> Point { Point(x: (x + other.x) / 2, y: (y + other.y) / 2) }
}

/// One wall as the scan found it: loose, in any order and direction, often a bit short of the corner.
struct ScannedWall: Equatable {
    var start: Point
    var end: Point
    var height: Double

    var length: Double { start.distance(to: end) }
    var reversed: ScannedWall { ScannedWall(start: end, end: start, height: height) }
}

/// The closed outline of a room, made from loose walls.
struct RoomShape {
    enum Kind { case rectangle, lShape, other }
    struct Side { var start: Point; var end: Point; var length: Double { start.distance(to: end) } }

    /// In order around the room; the longest side lies flat and the plan starts at 0, 0.
    let corners: [Point]
    let height: Double
    /// True when a corner closes a wide gap: a short wall may be missing.
    let hasDoubt: Bool

    /// Walls further apart than this do not meet in a corner.
    private static let reach = 0.6
    /// A normal corner of a scan leaves less open than this.
    private static let doubt = 0.2
    /// Below this angle two walls count as one straight wall.
    private static let straight = 8.0 * .pi / 180

    /// Nil when the walls do not close: then the scan is not finished.
    init?(walls: [ScannedWall]) {
        guard let loop = Self.loop(walls) else { return nil }
        let corners = Self.withoutStraightCorners(loop.indices.map { Self.corner(loop[($0 + loop.count - 1) % loop.count], loop[$0]) })
        guard corners.count >= 3 else { return nil }
        self.corners = Self.level(corners)
        hasDoubt = loop.indices.contains { loop[$0].end.distance(to: loop[($0 + 1) % loop.count].start) > Self.doubt }
        // The middle value: one badly seen wall does not change the height.
        height = loop.map(\.height).sorted()[loop.count / 2]
    }

    var sides: [Side] { corners.indices.map { Side(start: corners[$0], end: corners[($0 + 1) % corners.count]) } }

    var size: (width: Double, height: Double) { (corners.map(\.x).max() ?? 0, corners.map(\.y).max() ?? 0) }

    var area: Double { abs(sides.reduce(0) { $0 + $1.start.x * $1.end.y - $1.end.x * $1.start.y }) / 2 }

    /// What "Scan mijn kamer" on the website needs (src/js/panel.js, scannedSizes).
    var forWebsite: [String: Any] {
        ["width": size.width, "length": size.height, "wall": sides.map(\.length).max() ?? 0, "height": height, "area": area, "rectangle": kind == .rectangle]
    }

    var kind: Kind {
        let turns = corners.indices.map { i in
            Self.turn(corners[(i + corners.count - 1) % corners.count], corners[i], corners[(i + 1) % corners.count])
        }
        guard turns.allSatisfy({ abs(abs($0) - .pi / 2) < Self.straight }) else { return .other }
        // Right angles only: 4 corners close as a rectangle, and 6 always make an L.
        return corners.count == 4 ? .rectangle : corners.count == 6 ? .lShape : .other
    }

    /// Follows the walls from end to end, from the longest one, until it is back where it began.
    private static func loop(_ walls: [ScannedWall]) -> [ScannedWall]? {
        var left = walls.filter { $0.length > 0.05 }.sorted { $0.length > $1.length }
        guard left.count >= 3 else { return nil }
        var chain = [left.removeFirst()]
        while true {
            let end = chain[chain.count - 1].end
            let next = left.indices
                .flatMap { i in [(i, left[i]), (i, left[i].reversed)] }
                .min { end.distance(to: $0.1.start) < end.distance(to: $1.1.start) }
            let home = chain.count >= 3 ? end.distance(to: chain[0].start) : .infinity
            let gap = next.map { end.distance(to: $0.1.start) } ?? .infinity
            if home <= min(gap, reach) { return chain }
            guard let next, gap <= reach else { return nil }
            left.remove(at: next.0)
            chain.append(next.1)
        }
    }

    /// Where the lines of two walls cross; walls in line meet halfway.
    private static func corner(_ a: ScannedWall, _ b: ScannedWall) -> Point {
        let middle = a.end.middle(to: b.start)
        let (ax, ay) = (a.end.x - a.start.x, a.end.y - a.start.y)
        let (bx, by) = (b.end.x - b.start.x, b.end.y - b.start.y)
        let cross = ax * by - ay * bx
        guard abs(cross) > sin(straight) * a.length * b.length else { return middle }
        let t = ((b.start.x - a.start.x) * by - (b.start.y - a.start.y) * bx) / cross
        let point = Point(x: a.start.x + t * ax, y: a.start.y + t * ay)
        return point.distance(to: middle) <= reach * 2 ? point : middle
    }

    private static func turn(_ a: Point, _ b: Point, _ c: Point) -> Double {
        let (ux, uy, vx, vy) = (b.x - a.x, b.y - a.y, c.x - b.x, c.y - b.y)
        return atan2(ux * vy - uy * vx, ux * vx + uy * vy)
    }

    private static func withoutStraightCorners(_ corners: [Point]) -> [Point] {
        corners.indices.filter { i in
            abs(turn(corners[(i + corners.count - 1) % corners.count], corners[i], corners[(i + 1) % corners.count])) > straight
        }.map { corners[$0] }
    }

    /// Turns the plan until its longest side lies flat, and moves it to 0, 0. Never mirrors it.
    private static func level(_ corners: [Point]) -> [Point] {
        let sides = corners.indices.map { (corners[$0], corners[($0 + 1) % corners.count]) }
        guard let (a, b) = sides.max(by: { $0.0.distance(to: $0.1) < $1.0.distance(to: $1.1) }) else { return corners }
        let angle = -atan2(b.y - a.y, b.x - a.x)
        let turned = corners.map { Point(x: $0.x * cos(angle) - $0.y * sin(angle), y: $0.x * sin(angle) + $0.y * cos(angle)) }
        let (left, top) = (turned.map(\.x).min() ?? 0, turned.map(\.y).min() ?? 0)
        return turned.map { Point(x: $0.x - left, y: $0.y - top) }
    }
}

func metersText(_ meters: Double) -> String { String(format: "%.2f m", meters).replacingOccurrences(of: ".", with: ",") }
func areaText(_ area: Double) -> String { String(format: "%.1f m²", area).replacingOccurrences(of: ".", with: ",") }
