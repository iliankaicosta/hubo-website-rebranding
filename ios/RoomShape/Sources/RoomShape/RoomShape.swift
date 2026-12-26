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
    /// How far a spot lies from this wall.
    func distance(to p: Point) -> Double {
        let t = max(0, min(1, ((p.x - start.x) * (end.x - start.x) + (p.y - start.y) * (end.y - start.y)) / (length * length)))
        return p.distance(to: Point(x: start.x + t * (end.x - start.x), y: start.y + t * (end.y - start.y)))
    }
    /// The sine of the angle between two walls: 0 when they run the same way.
    func cross(_ other: ScannedWall) -> Double {
        ((end.x - start.x) * (other.end.y - other.start.y) - (end.y - start.y) * (other.end.x - other.start.x)) / max(length * other.length, 1e-9)
    }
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
    /// What the camera saw (ObjectColor), as "#rrggbb".
    var color: String?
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

    /// A second scan of the same room, made in the same coordinates (the camera kept running): what it saw extra is added.
    func merged(with other: ScannedRoom) -> ScannedRoom {
        var both = self
        let known = walls
        both.walls += other.walls.filter { wall in
            let middle = wall.start.middle(to: wall.end)
            return !known.contains { $0.length > 0.05 && $0.distance(to: middle) < 0.4 && abs($0.cross(wall)) < 0.35 }
        }
        both.openings += other.openings.filter { new in !openings.contains { $0.middle.distance(to: new.middle) < 0.5 && $0.bottom < new.top && new.bottom < $0.top } }
        both.objects += other.objects.filter { new in !objects.contains { $0.middle.distance(to: new.middle) < 0.6 && $0.bottom < new.bottom + new.height && new.bottom < $0.bottom + $0.height } }
        both.patches = ScannedPatch.thinned(patches + other.patches)
        if floor.isEmpty { both.floor = other.floor }
        return both
    }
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
    let roof: [RoofSide]
    let loft: Loft?
    /// The part of the extra floor past the walls of this room.
    let upstairs: Loft?
    /// Windows in the roof that only the surface shows; those Apple named are in `openings`.
    let skylights: [Skylight]
    /// The number under which the app keeps the raw scan, to share it later from the website.
    var raw: String?
    /// True when a corner closes a wide gap: a short wall may be missing.
    let hasDoubt: Bool
    /// The sides that only close the plan: the scan saw no wall there.
    let guessed: [Int]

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
        let wallHeights = Self.middle(scan.walls.map(\.height))
        // Walls that do not meet: the floor Apple found, else the walls joined over their gaps, else a rectangle around them.
        // The visitor corrects it in the planner; that beats scanning everything again (feedback Ilian, 24 Dec).
        let plans: [[ScannedWall]?] = [
            closed, Self.loop(Self.walls(around: scan.floor, height: wallHeights)), Self.loop(scan.walls, reach: .infinity),
            Self.loop(Self.walls(around: Self.box(scan.walls), height: wallHeights)),
        ]
        let outlines = plans.compactMap(\.self).lazy.map { loop in
            (loop: loop, corners: Self.withoutStraightCorners(loop.indices.flatMap { Self.corner(loop[($0 + loop.count - 1) % loop.count], loop[$0]) }))
        }
        guard let (loop, corners) = outlines.first(where: { $0.corners.count >= 3 && !Self.crossesItself($0.corners) }) else { return nil }
        let level = Level(corners)
        self.corners = level.corners
        openings = scan.openings.map { var opening = $0; opening.middle = level.place($0.middle); return opening }
        let known = scan.objects.map { var object = $0; object.middle = level.place($0.middle); object.angle += level.angle * 180 / .pi; return object }
        hasDoubt = closed != loop || loop.indices.contains { loop[$0].end.distance(to: loop[($0 + 1) % loop.count].start) > Self.doubt }
        let seen = scan.walls.filter { $0.length > 0.05 }.map { ScannedWall(start: level.place($0.start), end: level.place($0.end), height: $0.height) }
        guessed = !hasDoubt ? [] : level.corners.indices.filter { i in
            let side = ScannedWall(start: level.corners[i], end: level.corners[(i + 1) % level.corners.count], height: 0)
            let middle = side.start.middle(to: side.end)
            return !seen.contains { $0.distance(to: middle) < 0.4 && abs($0.cross(side)) < 0.35 }
        }
        // The middle value: one badly seen wall does not change the height.
        let wallHeight = Self.middle(loop.map(\.height))
        let patches = scan.patches.map { var patch = $0; patch.middle = level.place($0.middle); return patch }
        let above = Roof(patches, corners: level.corners, known: known)
        objects = known + above.pieces
        roof = above.planes
        loft = above.loft
        upstairs = above.upstairs
        // Only a window that Apple found in the slope itself is the same one; a window in the wall below is not.
        let windows = openings.filter { window in
            let slope = above.planes.map { $0.height(window.middle.x, window.middle.y) }.min() ?? 0
            return window.kind == .window && abs((window.bottom + window.top) / 2 - slope) < 0.3
        }
        skylights = Roof.skylights(patches, in: above.planes, corners: level.corners).filter { found in
            !windows.contains { $0.middle.distance(to: Point(x: found.x, y: found.y)) < 0.6 }
        }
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
        if !roof.isEmpty {
            // A side with a bend is a list of planes, of which the highest counts.
            answer["roof"] = roof.map { side in
                let planes = side.planes.map { [$0.a, $0.b, $0.c] }
                return planes.count == 1 ? planes[0] as Any : planes as Any
            }
        }
        if hasDoubt { answer["doubt"] = true }
        if !guessed.isEmpty { answer["guessed"] = guessed }
        let lofts = [loft, upstairs].compactMap(\.self)
        if !lofts.isEmpty { answer["lofts"] = lofts.map { ["x": $0.x, "y": $0.y, "width": $0.width, "length": $0.length, "height": $0.height] } }
        if !skylights.isEmpty { answer["skylights"] = skylights.map { ["x": $0.x, "y": $0.y, "width": $0.width, "length": $0.length] } }
        if let raw { answer["raw"] = raw }
        return answer
    }

    private var plainRoom: [String: Any] {
        [
            "width": size.width, "length": size.height, "wall": sides.map(\.length).max() ?? 0, "height": height, "area": area, "rectangle": kind == .rectangle,
            "corners": corners.map { [$0.x, $0.y] },
            "openings": openings.map { ["kind": $0.kind.rawValue, "x": $0.middle.x, "y": $0.middle.y, "width": $0.width, "bottom": $0.bottom, "top": $0.top] as [String: Any] },
            // The website turns around the vertical, seen from above to the left; the plan has y down, so the other way.
            "objects": objects.map { ["kind": $0.kind, "form": $0.form, "x": $0.middle.x, "y": $0.middle.y, "turn": -$0.angle, "width": $0.width, "depth": $0.depth, "height": $0.height, "bottom": $0.bottom].merging($0.color.map { ["color": $0] } ?? [:]) { $1 } as [String: Any] },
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
    private static func loop(_ walls: [ScannedWall], reach: Double = reach) -> [ScannedWall]? {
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
    private static func corner(_ a: ScannedWall, _ b: ScannedWall) -> [Point] {
        let middle = a.end.middle(to: b.start)
        let gap = a.end.distance(to: b.start)
        let (ax, ay) = (a.end.x - a.start.x, a.end.y - a.start.y)
        let (bx, by) = (b.end.x - b.start.x, b.end.y - b.start.y)
        let cross = ax * by - ay * bx
        guard abs(cross) > sin(straight) * a.length * b.length else { return gap > reach ? [a.end, b.start] : [middle] }
        let t = ((b.start.x - a.start.x) * by - (b.start.y - a.start.y) * bx) / cross
        let point = Point(x: a.start.x + t * ax, y: a.start.y + t * ay)
        if gap <= reach { return [point.distance(to: middle) <= reach * 2 ? point : middle] }
        // Over a wide gap: the walls run on until they meet, or a new wall joins their ends.
        return point.distance(to: middle) <= gap ? [point] : [a.end, b.start]
    }

    private static func crossesItself(_ corners: [Point]) -> Bool {
        let side = { (a: Point, b: Point, c: Point) in (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) }
        let next = { (i: Int) in corners[(i + 1) % corners.count] }
        return corners.indices.contains { i in
            corners.indices.contains { k in
                k > i && side(corners[i], next(i), corners[k]) * side(corners[i], next(i), next(k)) < -1e-9
                    && side(corners[k], next(k), corners[i]) * side(corners[k], next(k), next(i)) < -1e-9
            }
        }
    }

    /// The rectangle around a few walls, along the longest one. Nil-like (empty) when there is only one direction.
    private static func box(_ walls: [ScannedWall]) -> [Point] {
        guard let longest = walls.max(by: { $0.length < $1.length }), longest.length > 0.5 else { return [] }
        let (ux, uy) = ((longest.end.x - longest.start.x) / longest.length, (longest.end.y - longest.start.y) / longest.length)
        let ends = walls.flatMap { [$0.start, $0.end] }
        let (along, across) = (ends.map { $0.x * ux + $0.y * uy }, ends.map { $0.y * ux - $0.x * uy })
        let (l, r, t, b) = (along.min()!, along.max()!, across.min()!, across.max()!)
        guard b - t > 0.5 else { return [] }
        return [(l, t), (r, t), (r, b), (l, b)].map { Point(x: $0.0 * ux - $0.1 * uy, y: $0.0 * uy + $0.1 * ux) }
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
