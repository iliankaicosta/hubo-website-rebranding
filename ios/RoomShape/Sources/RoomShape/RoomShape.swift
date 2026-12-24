import Foundation

/// A spot on the floor plan in meters, seen from above.
struct Point: Equatable, Codable {
    var x: Double
    var y: Double

    func distance(to other: Point) -> Double { hypot(x - other.x, y - other.y) }
    func middle(to other: Point) -> Point { Point(x: (x + other.x) / 2, y: (y + other.y) / 2) }
}

/// One wall as the scan found it: loose, in any order and direction, often a bit short of the corner.
struct ScannedWall: Equatable, Codable {
    var start: Point
    var end: Point
    var height: Double

    var length: Double { start.distance(to: end) }
    var reversed: ScannedWall { ScannedWall(start: end, end: start, height: height) }
}

/// A door, window or passage, by its middle on the plan and its height above the floor.
struct ScannedOpening: Equatable, Codable {
    enum Kind: String, Codable { case door, window, opening }
    var kind: Kind
    var middle: Point
    var width: Double
    var bottom: Double
    var top: Double
}

/// A piece of furniture or an appliance. `kind` and `form` are Apple's own names (src/js/room-scanned.js).
struct ScannedObject: Equatable, Codable {
    var kind: String
    var form = ""
    var middle: Point
    /// The direction of its width on the plan, in degrees.
    var angle: Double
    var width: Double
    var depth: Double
    var height: Double
    var bottom: Double
}

/// Everything one scan found, in the coordinates of the scan.
struct ScannedRoom: Equatable, Codable {
    var walls: [ScannedWall]
    var openings: [ScannedOpening] = []
    var objects: [ScannedObject] = []
    /// Everything the LiDAR touched, heights above the floor. Empty when only the walls are known.
    var patches: [ScannedPatch] = []
    /// The corners of the floor as Apple sees it, for when the walls do not close.
    var floor: [Point] = []
}

/// The closed outline of a room, made from loose walls.
struct RoomShape {
    enum Kind { case rectangle, lShape, other }
    struct Side { var start: Point; var end: Point; var length: Double { start.distance(to: end) } }

    /// In order around the room, always the same way round; the longest side is the first one, flat at the top.
    /// The plan starts at 0, 0.
    let corners: [Point]
    /// The doors, windows and furniture, on the same plan.
    let openings: [ScannedOpening]
    let objects: [ScannedObject]
    let height: Double
    /// The sides of a sloping roof; empty under a flat ceiling. The lowest side counts.
    let roof: [RoofPlane]
    let loft: Loft?
    /// True when a corner closes a wide gap: a short wall may be missing.
    let hasDoubt: Bool

    /// Walls further apart than this do not meet in a corner.
    private static let reach = 0.6
    /// A normal corner of a scan leaves less open than this.
    private static let doubt = 0.2
    /// Below this angle two walls count as one straight wall.
    private static let straight = 8.0 * .pi / 180

    /// Nil when the walls do not close: then the scan is not finished.
    init?(walls: [ScannedWall]) { self.init(ScannedRoom(walls: walls)) }

    init?(_ scan: ScannedRoom) {
        let closed = Self.loop(scan.walls)
        guard let loop = closed ?? Self.loop(Self.walls(around: scan.floor, height: Self.middle(scan.walls.map(\.height)))) else { return nil }
        let corners = Self.withoutStraightCorners(loop.indices.map { Self.corner(loop[($0 + loop.count - 1) % loop.count], loop[$0]) })
        guard corners.count >= 3 else { return nil }
        let level = Level(corners)
        self.corners = level.corners
        openings = scan.openings.map { var opening = $0; opening.middle = level.place($0.middle); return opening }
        objects = scan.objects.map { var object = $0; object.middle = level.place($0.middle); object.angle += level.angle * 180 / .pi; return object }
        hasDoubt = closed == nil || loop.indices.contains { loop[$0].end.distance(to: loop[($0 + 1) % loop.count].start) > Self.doubt }
        // The middle value: one badly seen wall does not change the height.
        let wallHeight = Self.middle(loop.map(\.height))
        let above = Roof(scan.patches.map { var patch = $0; patch.middle = level.place($0.middle); return patch }, corners: level.corners)
        roof = above.planes
        loft = above.loft
        height = above.planes.isEmpty ? wallHeight : above.top
    }

    private static func middle(_ values: [Double]) -> Double { values.isEmpty ? 0 : values.sorted()[values.count / 2] }

    private static func walls(around floor: [Point], height: Double) -> [ScannedWall] {
        floor.indices.map { ScannedWall(start: floor[$0], end: floor[($0 + 1) % floor.count], height: height) }
    }

    var sides: [Side] { corners.indices.map { Side(start: corners[$0], end: corners[($0 + 1) % corners.count]) } }

    var size: (width: Double, height: Double) { (corners.map(\.x).max() ?? 0, corners.map(\.y).max() ?? 0) }

    var area: Double { abs(sides.reduce(0) { $0 + $1.start.x * $1.end.y - $1.end.x * $1.start.y }) / 2 }

    /// What "Scan mijn kamer" on the website needs (src/js/panel.js, scannedSizes).
    var forWebsite: [String: Any] {
        var answer = plainRoom
        if !roof.isEmpty { answer["roof"] = roof.map { [$0.a, $0.b, $0.c] } }
        if let loft { answer["lofts"] = [["x": loft.x, "y": loft.y, "width": loft.width, "length": loft.length, "height": loft.height]] }
        return answer
    }

    private var plainRoom: [String: Any] {
        [
            "width": size.width, "length": size.height, "wall": sides.map(\.length).max() ?? 0, "height": height, "area": area, "rectangle": kind == .rectangle,
            "corners": corners.map { [$0.x, $0.y] },
            "openings": openings.map { ["kind": $0.kind.rawValue, "x": $0.middle.x, "y": $0.middle.y, "width": $0.width, "bottom": $0.bottom, "top": $0.top] as [String: Any] },
            // The website turns around the vertical, seen from above to the left; the plan has y down, so the other way.
            "objects": objects.map { ["kind": $0.kind, "form": $0.form, "x": $0.middle.x, "y": $0.middle.y, "turn": -$0.angle, "width": $0.width, "depth": $0.depth, "height": $0.height, "bottom": $0.bottom] as [String: Any] },
        ]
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

    /// Turns the plan until its longest side lies flat at the top, and moves it to 0, 0. Never mirrors it.
    private struct Level {
        private(set) var corners: [Point] = []
        private(set) var angle = 0.0
        private var shift = Point(x: 0, y: 0)

        init(_ found: [Point]) {
            // The same way round for every scan: with the room on the right hand of each wall (y points down).
            let twiceArea = found.indices.reduce(0) { sum, i in
                let (a, b) = (found[i], found[(i + 1) % found.count])
                return sum + a.x * b.y - b.x * a.y
            }
            let ordered = twiceArea < 0 ? found.reversed() : found
            let length = { (i: Int) in ordered[i].distance(to: ordered[(i + 1) % ordered.count]) }
            let first = ordered.indices.max { length($0) < length($1) } ?? 0
            corners = Array(ordered[first...] + ordered[..<first])
            angle = -atan2(corners[1].y - corners[0].y, corners[1].x - corners[0].x)
            let turned = corners.map(place)
            shift = Point(x: -(turned.map(\.x).min() ?? 0), y: -(turned.map(\.y).min() ?? 0))
            corners = corners.map(place)
        }

        func place(_ p: Point) -> Point {
            Point(x: p.x * cos(angle) - p.y * sin(angle) + shift.x, y: p.x * sin(angle) + p.y * cos(angle) + shift.y)
        }
    }
}

func metersText(_ meters: Double) -> String { String(format: "%.2f m", meters).replacingOccurrences(of: ".", with: ",") }
func areaText(_ area: Double) -> String { String(format: "%.1f m²", area).replacingOccurrences(of: ".", with: ",") }

/// The height of the floor: where most walls begin, on the lowest level that has walls. `feet` are the undersides of all walls.
func floorLevel(feet: [Double]) -> Double {
    let sorted = feet.sorted()
    // The lowest height where a second wall begins too; an extra floor starts well above it.
    let lowest = zip(sorted, sorted.dropFirst()).first { $1 - $0 < 0.3 }?.0 ?? sorted.first ?? 0
    let level = sorted.filter { $0 >= lowest && $0 < lowest + 1.2 }
    return level.isEmpty ? 0 : level[level.count / 2]
}
