import Foundation

/// A small piece of what the LiDAR saw, in the coordinates of the scan. `up` is 1 for a floor or a table top,
/// -1 for a flat ceiling and in between for a slope.
struct ScannedPatch: Equatable, Codable {
    var middle: Point
    var height: Double
    var up: Double

    /// One patch for every 5 cm: the mesh of a room has far more triangles than a roof needs.
    static func thinned(_ patches: [ScannedPatch]) -> [ScannedPatch] {
        struct Spot: Hashable { let x, y, height: Int; let down: Bool }
        var found: [Spot: (sum: ScannedPatch, count: Double)] = [:]
        let step = { (value: Double) in Int((value / 0.05).rounded(.down)) }
        for patch in patches {
            let spot = Spot(x: step(patch.middle.x), y: step(patch.middle.y), height: step(patch.height), down: patch.up < 0)
            var entry = found[spot] ?? (ScannedPatch(middle: Point(x: 0, y: 0), height: 0, up: 0), 0)
            entry.sum.middle.x += patch.middle.x
            entry.sum.middle.y += patch.middle.y
            entry.sum.height += patch.height
            entry.sum.up += patch.up
            entry.count += 1
            found[spot] = entry
        }
        return found.values.map { sum, n in
            ScannedPatch(middle: Point(x: sum.middle.x / n, y: sum.middle.y / n), height: sum.height / n, up: sum.up / n)
        }.sorted { ($0.middle.x, $0.middle.y, $0.height) < ($1.middle.x, $1.middle.y, $1.height) }
    }
}

/// One side of a roof: its height above the floor at every spot of the plan.
struct RoofPlane: Equatable {
    var a: Double
    var b: Double
    var c: Double

    func height(_ x: Double, _ y: Double) -> Double { a * x + b * y + c }
    init(a: Double, b: Double, c: Double) { (self.a, self.b, self.c) = (a, b, c) }

    var isFlat: Bool { hypot(a, b) < 0.06 }

    /// The plane closest to these spots (least squares); nil when they lie on one line.
    init?(through spots: [Roof.Spot]) {
        guard spots.count >= 3 else { return nil }
        let n = Double(spots.count)
        let (mx, my, mh) = (spots.reduce(0) { $0 + $1.x } / n, spots.reduce(0) { $0 + $1.y } / n, spots.reduce(0) { $0 + $1.height } / n)
        var (xx, xy, yy, xh, yh) = (0.0, 0.0, 0.0, 0.0, 0.0)
        for s in spots {
            let (x, y, h) = (s.x - mx, s.y - my, s.height - mh)
            xx += x * x; xy += x * y; yy += y * y; xh += x * h; yh += y * h
        }
        let det = xx * yy - xy * xy
        guard det > 1e-4 * (xx + yy) * (xx + yy), det > 1e-9 else { return nil }
        a = (xh * yy - yh * xy) / det
        b = (yh * xx - xh * xy) / det
        c = mh - a * mx - b * my
    }
}

/// An extra floor inside the room: a rectangle on the plan, at the height of its boards.
struct Loft: Equatable {
    var x: Double
    var y: Double
    var width: Double
    var length: Double
    var height: Double
}

/// Finds the sides of a sloping roof and an extra floor in the patches of a scan, on the finished floor plan.
/// The roof is the lowest of its planes at every spot. That fits a pointed roof, a lean-to and a slope that ends in
/// a flat ceiling; a dormer, which rises above the slope, is left out.
struct Roof {
    struct Spot { var x: Double; var y: Double; var height: Double }
    private struct Cell: Hashable { var x: Int; var y: Int }

    private(set) var planes: [RoofPlane] = []
    private(set) var loft: Loft?
    private(set) var top = 0.0

    private static let cell = 0.1
    /// A spot this far off counts as not fitting; more does not matter, so furniture and beams weigh little.
    private static let reach = 0.3
    /// A new side has to improve at least this much: about 0.5 m² that did not fit before.
    private static let gain = 0.5 * 0.5 / (cell * cell) * reach
    private static let mostSides = 6

    init(_ patches: [ScannedPatch], corners: [Point]) {
        let inside = patches.filter { Self.contains($0.middle, corners) }
        let key = { (p: Point) in Cell(x: Int((p.x / Self.cell).rounded(.down)), y: Int((p.y / Self.cell).rounded(.down))) }
        // Looking straight up, the highest surface that faces down is the roof.
        var highest: [Cell: ScannedPatch] = [:]
        var boards: [Cell: Double] = [:]
        for patch in inside {
            let cell = key(patch.middle)
            if patch.up < -0.15, patch.height > 0.3, patch.height > highest[cell]?.height ?? 0 { highest[cell] = patch }
            if patch.up > 0.9, patch.height > boards[cell] ?? 0 { boards[cell] = patch.height }
        }
        // Boards with nothing seen above them: what we saw there is their underside, not the roof.
        for (cell, height) in boards where highest[cell].map({ $0.height < height }) == true { highest[cell] = nil }
        let area = abs(corners.indices.reduce(0.0) { (sum: Double, i: Int) -> Double in
            let (a, b) = (corners[i], corners[(i + 1) % corners.count])
            return sum + a.x * b.y - b.x * a.y
        }) / 2
        let cells = highest.keys.sorted { ($0.x, $0.y) < ($1.x, $1.y) }
        guard Double(cells.count) * Self.cell * Self.cell > area * 0.35 else { return }
        let spots = cells.map { cell in let p = highest[cell]!; return Spot(x: p.middle.x, y: p.middle.y, height: p.height) }

        let found = Self.sides(spots, near: Self.neighbourhoods(cells, spots))
        guard let first = found.first else { return }
        let envelope = { (x: Double, y: Double) in found.map { $0.height(x, y) }.min() ?? 0 }
        let flat = found.count == 1 && first.isFlat
        // Under a flat ceiling a lowered part looks the same from below: there only boards seen from above count.
        loft = Self.loft(flat ? inside.filter { $0.up > 0 } : inside, under: envelope, corners: corners)
        // One flat ceiling is an ordinary room.
        if flat { return }
        planes = found
        top = Self.highest(found, corners)
    }

    /// The planes to try: through the spots within 30 cm, for a few hundred places spread over the room.
    private static func neighbourhoods(_ cells: [Cell], _ spots: [Spot]) -> [RoofPlane] {
        let index = Dictionary(uniqueKeysWithValues: zip(cells, spots))
        let step = max(1, cells.count / 200)
        return stride(from: 0, to: cells.count, by: step).compactMap { i in
            var near: [Spot] = []
            for dx in -3...3 { for dy in -3...3 { if let spot = index[Cell(x: cells[i].x + dx, y: cells[i].y + dy)] { near.append(spot) } } }
            guard near.count >= 20, let plane = RoofPlane(through: near) else { return nil }
            let off = near.reduce(0) { $0 + abs($1.height - plane.height($1.x, $1.y)) } / Double(near.count)
            return off < 0.06 && hypot(plane.a, plane.b) < 6 ? plane : nil
        }
    }

    /// The highest point of the roof: at a corner, where a ridge meets a wall, or where three sides meet.
    private static func highest(_ planes: [RoofPlane], _ corners: [Point]) -> Double {
        var points = corners
        for i in planes.indices {
            for j in planes.indices where j > i {
                let ridge = RoofPlane(a: planes[i].a - planes[j].a, b: planes[i].b - planes[j].b, c: planes[i].c - planes[j].c)
                for k in corners.indices {
                    let (p, q) = (corners[k], corners[(k + 1) % corners.count])
                    let (hp, hq) = (ridge.height(p.x, p.y), ridge.height(q.x, q.y))
                    if hp * hq < 0 { points.append(Point(x: p.x + (q.x - p.x) * hp / (hp - hq), y: p.y + (q.y - p.y) * hp / (hp - hq))) }
                }
                for k in planes.indices where k > j {
                    let other = RoofPlane(a: planes[i].a - planes[k].a, b: planes[i].b - planes[k].b, c: planes[i].c - planes[k].c)
                    let cross = ridge.a * other.b - ridge.b * other.a
                    guard abs(cross) > 1e-6 else { continue }
                    let meet = Point(x: (ridge.b * other.c - other.b * ridge.c) / cross, y: (other.a * ridge.c - ridge.a * other.c) / cross)
                    if contains(meet, corners) { points.append(meet) }
                }
            }
        }
        return points.map { p in planes.map { $0.height(p.x, p.y) }.min() ?? 0 }.max() ?? 0
    }

    /// A slope has to be wide or high enough: a boxed-in beam along the ceiling is no side of a roof.
    private static func isSide(_ plane: RoofPlane, of planes: [RoofPlane], _ spots: [Spot]) -> Bool {
        let own = spots.filter { spot in
            let height = plane.height(spot.x, spot.y)
            return abs(height - spot.height) < 0.06 && planes.allSatisfy { $0.height(spot.x, spot.y) >= height - 1e-9 }
        }
        guard Double(own.count) * cell * cell > 0.8 else { return false }
        if plane.isFlat { return true }
        let steep = hypot(plane.a, plane.b)
        let along = own.map { ($0.x * plane.a + $0.y * plane.b) / steep }.sorted()
        let reach = along[along.count - 1 - along.count / 20] - along[along.count / 20]
        return reach > 0.6 || reach * steep > 0.7
    }

    /// Adds one side at a time, each time the one that explains most of what was seen.
    private static func sides(_ spots: [Spot], near candidates: [RoofPlane]) -> [RoofPlane] {
        var chosen: [RoofPlane] = []
        var candidates = candidates
        var heights = [Double](repeating: .infinity, count: spots.count)
        // What does not fit yet, with this plane added. A plain loop: it runs hundreds of times on a phone.
        func loss(with plane: RoofPlane?) -> Double {
            var (sum, i) = (0.0, 0)
            while i < spots.count {
                let spot = spots[i]
                var height = heights[i]
                if let plane { height = min(height, plane.a * spot.x + plane.b * spot.y + plane.c) }
                sum += min(abs(spot.height - height), reach)
                i += 1
            }
            return sum
        }
        var best = loss(with: nil)
        while chosen.count < mostSides {
            var pick: (plane: RoofPlane, loss: Double)?
            for plane in candidates {
                let now = loss(with: plane)
                if now < pick?.loss ?? .infinity { pick = (plane, now) }
            }
            guard let pick, best - pick.loss > gain else { break }
            let next = refined(chosen + [pick.plane], spots)
            guard chosen.isEmpty || isSide(next[next.count - 1], of: next, spots) else {
                candidates.removeAll { abs($0.a - pick.plane.a) + abs($0.b - pick.plane.b) < 0.3 && abs($0.c - pick.plane.c) < 1 }
                continue
            }
            chosen = next
            heights = spots.map { spot in chosen.map { $0.height(spot.x, spot.y) }.min()! }
            best = loss(with: nil)
        }
        return chosen
    }

    /// Lays every side exactly through the spots where it is the lowest one.
    private static func refined(_ planes: [RoofPlane], _ spots: [Spot]) -> [RoofPlane] {
        var planes = planes
        for _ in 0..<4 {
            var own = [[Spot]](repeating: [], count: planes.count)
            for spot in spots {
                let heights = planes.map { $0.height(spot.x, spot.y) }
                let lowest = heights.indices.min { heights[$0] < heights[$1] }!
                if abs(heights[lowest] - spot.height) < 0.12 { own[lowest].append(spot) }
            }
            for i in planes.indices where own[i].count >= 20 { planes[i] = RoofPlane(through: own[i]) ?? planes[i] }
        }
        return planes
    }

    /// Flat boards well under the roof and well above your head: at least 1.5 m², and deeper than a cabinet.
    private static func loft(_ patches: [ScannedPatch], under roof: (Double, Double) -> Double, corners: [Point]) -> Loft? {
        let flat = patches.filter { abs($0.up) > 0.9 && $0.height > 1.5 && roof($0.middle.x, $0.middle.y) - $0.height > 0.5 }
        for seen in [flat.filter { $0.up > 0 }, flat.filter { $0.up < 0 }] {
            func at(_ height: Double) -> [ScannedPatch] { seen.filter { abs($0.height - height) < 0.08 } }
            func cells(_ found: [ScannedPatch]) -> Int { Set(found.map { Cell(x: Int(($0.middle.x / cell).rounded(.down)), y: Int(($0.middle.y / cell).rounded(.down))) }).count }
            let heights = Set(seen.map { ($0.height / 0.05).rounded() * 0.05 }).sorted()
            let levels = heights.map { (height: $0, size: cells(at($0))) }
            guard let level = levels.max(by: { $0.size < $1.size }), level.size > 0 else { continue }
            let found = at(level.height)
            let (xs, ys) = (found.map(\.middle.x).sorted(), found.map(\.middle.y).sorted())
            // A few loose patches at the edge do not count.
            let (low, high) = (found.count * 2 / 100, found.count - 1 - found.count * 2 / 100)
            let walls = (x: (corners.map(\.x).min()!, corners.map(\.x).max()!), y: (corners.map(\.y).min()!, corners.map(\.y).max()!))
            let (left, right) = (edge(xs[low] - cell / 2, walls.x.0), edge(xs[high] + cell / 2, walls.x.1))
            let (back, front) = (edge(ys[low] - cell / 2, walls.y.0), edge(ys[high] + cell / 2, walls.y.1))
            let (width, length) = (right - left, front - back)
            let size = Double(level.size) * cell * cell
            guard size > 1.5, min(width, length) > 0.9, size > width * length * 0.5 else { continue }
            return Loft(x: left, y: back, width: width, length: length, height: found.reduce(0) { $0 + $1.height } / Double(found.count))
        }
        return nil
    }

    /// Boards that end just before a wall reach that wall.
    private static func edge(_ seen: Double, _ wall: Double) -> Double { abs(seen - wall) < 0.3 ? wall : seen }

    private static func contains(_ p: Point, _ corners: [Point]) -> Bool {
        var inside = false
        for i in corners.indices {
            let (a, b) = (corners[i], corners[(i + 1) % corners.count])
            if (a.y > p.y) != (b.y > p.y), p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x { inside.toggle() }
        }
        return inside
    }
}
