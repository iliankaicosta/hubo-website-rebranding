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

/// One side of a roof: a single plane, or more when it gets less steep on its way down. Then the highest plane counts.
struct RoofSide: Equatable {
    var planes: [RoofPlane]
    func height(_ x: Double, _ y: Double) -> Double { planes.map { $0.height(x, y) }.max() ?? 0 }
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
/// The roof is the lowest of its sides at every spot. That fits a pointed roof, a lean-to, a slope that ends in a flat
/// ceiling and a slope with a bend; a dormer, which rises above the slope, is left out.
struct Roof {
    struct Spot { var x: Double; var y: Double; var height: Double }
    private struct Cell: Hashable { var x: Int; var y: Int }

    private(set) var planes: [RoofSide] = []
    private(set) var loft: Loft?
    /// Where the space on the extra floor runs on past the walls of the room below, at the same height.
    private(set) var upstairs: Loft?
    /// What Apple does not name but the surface shows: a steep stair to the extra floor and a low mattress.
    private(set) var pieces: [ScannedObject] = []
    private(set) var top = 0.0

    private static let cell = 0.1
    /// A spot this far off counts as not fitting; more does not matter, so furniture and beams weigh little.
    private static let reach = 0.3
    /// A new side has to improve at least this much: about 0.5 m² that did not fit before.
    private static let gain = 0.5 * 0.5 / (cell * cell) * reach
    private static let mostSides = 6

    init(_ patches: [ScannedPatch], corners: [Point], known: [ScannedObject] = []) {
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
        let flat = found.count == 1 && first.planes.allSatisfy(\.isFlat)
        // Under a flat ceiling a lowered part looks the same from below: there only boards seen from above count.
        loft = Self.loft(flat ? inside.filter { $0.up > 0 } : patches, under: envelope, corners: corners)
        pieces = [Self.mattress(inside, known), loft.flatMap { Self.stair(patches, to: $0, under: envelope, corners: corners, known) }].compactMap(\.self)
        // One flat ceiling is an ordinary room.
        if flat { return }
        if let own = loft, let beyond = Self.upstairs(patches, at: own.height, under: envelope, corners: corners) {
            upstairs = beyond
            loft = Self.trimmed(own, beside: beyond)
        }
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
    private static func highest(_ sides: [RoofSide], _ corners: [Point]) -> Double {
        let planes = sides.flatMap(\.planes)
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
        return points.map { seen(sides, $0.x, $0.y).height }.max() ?? 0
    }

    /// Adds one plane at a time, each time the one that explains most of what was seen: as a new side of the roof, or
    /// as the less steep end of a side that is already there.
    private static func sides(_ spots: [Spot], near candidates: [RoofPlane]) -> [RoofSide] {
        var chosen: [RoofSide] = []
        var candidates = candidates
        // Plain loops: they run hundreds of times on a phone.
        func loss(_ plane: RoofPlane, low: [Double], high: [Double]) -> Double {
            var (sum, i) = (0.0, 0)
            while i < spots.count {
                let spot = spots[i]
                sum += min(abs(spot.height - min(high[i], max(low[i], plane.a * spot.x + plane.b * spot.y + plane.c))), reach)
                i += 1
            }
            return sum
        }
        var best = reach * Double(spots.count)
        while chosen.reduce(0, { $0 + $1.planes.count }) < mostSides {
            var pick: (plane: RoofPlane, side: Int?, loss: Double)?
            // nil: a new side next to the others. A number: that side becomes the highest of itself and the new plane.
            for side in [nil] + chosen.indices.map(Optional.some) {
                let others = chosen.indices.filter { $0 != side }
                let high = spots.map { s in others.map { chosen[$0].height(s.x, s.y) }.min() ?? .infinity }
                let low = spots.map { s in side.map { chosen[$0].height(s.x, s.y) } ?? -.infinity }
                for plane in candidates {
                    let now = loss(plane, low: low, high: high)
                    if now < pick?.loss ?? .infinity { pick = (plane, side, now) }
                }
            }
            guard let pick, best - pick.loss > gain else { break }
            var next = chosen
            if let side = pick.side { next[side].planes.append(pick.plane) } else { next.append(RoofSide(planes: [pick.plane])) }
            next = refined(next, spots)
            let added = (side: pick.side ?? next.count - 1, plane: pick.side.map { next[$0].planes.count - 1 } ?? 0)
            guard chosen.isEmpty || isPart(added, of: next, spots) else {
                candidates.removeAll { abs($0.a - pick.plane.a) + abs($0.b - pick.plane.b) < 0.3 && abs($0.c - pick.plane.c) < 1 }
                continue
            }
            chosen = next
            best = spots.reduce(0) { sum, s in sum + min(abs(s.height - (chosen.map { $0.height(s.x, s.y) }.min() ?? 0)), reach) }
        }
        return chosen
    }

    /// The plane you see at this spot: the lowest side, and of that side the highest plane.
    private static func seen(_ sides: [RoofSide], _ x: Double, _ y: Double) -> (side: Int, plane: Int, height: Double) {
        var found = (side: 0, plane: 0, height: Double.infinity)
        for (i, side) in sides.enumerated() {
            var top = (plane: 0, height: -Double.infinity)
            for (k, plane) in side.planes.enumerated() where plane.height(x, y) > top.height { top = (k, plane.height(x, y)) }
            if top.height < found.height { found = (i, top.plane, top.height) }
        }
        return found
    }

    /// Lays every plane exactly through the spots where it is the one you see.
    private static func refined(_ sides: [RoofSide], _ spots: [Spot]) -> [RoofSide] {
        var sides = sides
        for _ in 0..<4 {
            var own = sides.map { [[Spot]](repeating: [], count: $0.planes.count) }
            for spot in spots {
                let at = seen(sides, spot.x, spot.y)
                if abs(at.height - spot.height) < 0.12 { own[at.side][at.plane].append(spot) }
            }
            for i in sides.indices {
                for k in sides[i].planes.indices where own[i][k].count >= 20 { sides[i].planes[k] = RoofPlane(through: own[i][k]) ?? sides[i].planes[k] }
            }
        }
        return sides
    }

    /// A slope has to be wide or high enough: a boxed-in beam along the ceiling is no side of a roof.
    private static func isPart(_ part: (side: Int, plane: Int), of sides: [RoofSide], _ spots: [Spot]) -> Bool {
        let plane = sides[part.side].planes[part.plane]
        let own = spots.filter { spot in
            let at = seen(sides, spot.x, spot.y)
            return at.side == part.side && at.plane == part.plane && abs(at.height - spot.height) < 0.06
        }
        guard Double(own.count) * cell * cell > 0.8 else { return false }
        if plane.isFlat { return true }
        let steep = hypot(plane.a, plane.b)
        let along = own.map { ($0.x * plane.a + $0.y * plane.b) / steep }.sorted()
        let reach = along[along.count - 1 - along.count / 20] - along[along.count / 20]
        return reach > 0.6 || reach * steep > 0.7
    }

    /// A block of cells without its loose ends: a beam or a strip that sticks out does not make it larger.
    private struct Block { var left, right, back, front: Double; var filled: Double; var width: Double { right - left }; var length: Double { front - back } }
    private static func block(_ cells: Set<Cell>) -> Block? {
        /// From the fullest line to both sides, as long as a line is at least half as full.
        func run(_ lines: [Int]) -> ClosedRange<Int>? {
            let count = Dictionary(lines.map { ($0, 1) }, uniquingKeysWith: +)
            guard let full = count.max(by: { ($0.value, $1.key) < ($1.value, $0.key) }) else { return nil }
            let enough = { (line: Int) in Double(count[line] ?? 0) >= Double(full.value) * 0.5 }
            var (low, high) = (full.key, full.key)
            // One line that was badly seen does not end it.
            while enough(low - 1) || enough(low - 2) { low -= 1 }
            while enough(high + 1) || enough(high + 2) { high += 1 }
            return low...high
        }
        guard let columns = run(cells.map(\.x)), let rows = run(cells.filter { columns.contains($0.x) }.map(\.y)) else { return nil }
        let own = cells.filter { columns.contains($0.x) && rows.contains($0.y) }.count
        return Block(left: Double(columns.lowerBound) * cell, right: Double(columns.upperBound + 1) * cell, back: Double(rows.lowerBound) * cell, front: Double(rows.upperBound + 1) * cell, filled: Double(own) / Double(columns.count * rows.count))
    }
    private static func cells(_ patches: [ScannedPatch]) -> Set<Cell> {
        Set(patches.map { Cell(x: Int(($0.middle.x / cell).rounded(.down)), y: Int(($0.middle.y / cell).rounded(.down))) })
    }
    private static func mean(_ patches: [ScannedPatch]) -> Double { patches.reduce(0) { $0 + $1.height } / Double(max(1, patches.count)) }
    /// The level on which most of these patches lie, and those patches.
    private static func fullest(_ patches: [ScannedPatch], within: Double) -> [ScannedPatch] {
        Set(patches.map { ($0.height / 0.05).rounded() * 0.05 }).sorted()
            .map { level in patches.filter { abs($0.height - level) < within } }
            .max { cells($0).count < cells($1).count } ?? []
    }

    /// Flat boards well under the roof and well above your head: at least 1.5 m², and deeper than a cabinet. Under a
    /// roof they may run on past the walls of the room below.
    private static func loft(_ patches: [ScannedPatch], under roof: (Double, Double) -> Double, corners: [Point]) -> Loft? {
        let walls = (x: (corners.map(\.x).min()!, corners.map(\.x).max()!), y: (corners.map(\.y).min()!, corners.map(\.y).max()!))
        let flat = patches.filter {
            abs($0.up) > 0.9 && $0.height > 1.5 && roof($0.middle.x, $0.middle.y) - $0.height > 0.5
                && $0.middle.x > walls.x.0 - 2 && $0.middle.x < walls.x.1 + 2 && $0.middle.y > walls.y.0 - 2 && $0.middle.y < walls.y.1 + 2
        }
        for seen in [flat.filter { $0.up > 0 }, flat.filter { $0.up < 0 }] {
            let found = fullest(seen, within: 0.08)
            guard let block = block(cells(found)) else { continue }
            let (left, right) = (edge(block.left, walls.x.0), edge(block.right, walls.x.1))
            let (back, front) = (edge(block.back, walls.y.0), edge(block.front, walls.y.1))
            let (width, length) = (right - left, front - back)
            guard width * length * block.filled > 1.5, min(width, length) > 0.9, block.filled > 0.5 else { continue }
            let within = { (p: ScannedPatch) in p.middle.x > left && p.middle.x < right && p.middle.y > back && p.middle.y < front }
            let height = mean(found.filter(within))
            // Seen from below: the boards you stand on are a little higher, when a part of them was seen.
            let above = fullest(patches.filter { $0.up > 0.9 && $0.height > height + 0.02 && $0.height < height + 0.4 && within($0) }, within: 0.05)
            return Loft(x: left, y: back, width: width, length: length, height: cells(above).count >= 30 ? mean(above) : height)
        }
        return nil
    }

    /// The roof seen outside the walls, exactly where the roof of the room runs on and well above the boards: there is
    /// more space upstairs. Its boards cannot be seen from below, only the roof over them.
    private static func upstairs(_ patches: [ScannedPatch], at height: Double, under roof: (Double, Double) -> Double, corners: [Point]) -> Loft? {
        let (xs, ys) = (corners.map(\.x), corners.map(\.y))
        let near = 4.0
        let seen = patches.filter { p in
            let (x, y) = (p.middle.x, p.middle.y)
            return p.up < -0.15 && p.height > height + 0.3 && abs(p.height - roof(x, y)) < 0.12
                && x > xs.min()! - near && x < xs.max()! + near && y > ys.min()! - near && y < ys.max()! + near && !contains(p.middle, corners)
        }
        guard let block = block(cells(seen)), block.filled > 0.5 else { return nil }
        // Boards that end just before a wall reach it.
        let snap = { (value: Double, walls: [Double]) in walls.min { abs($0 - value) < abs($1 - value) }.flatMap { abs($0 - value) < 0.3 ? $0 : nil } ?? value }
        let (left, right, back, front) = (snap(block.left, xs), snap(block.right, xs), snap(block.back, ys), snap(block.front, ys))
        guard min(right - left, front - back) > 0.6, (right - left) * (front - back) * block.filled > 1 else { return nil }
        // It has to lie against the room, not somewhere outside.
        let grid = stride(from: 0.05, to: 1, by: 0.1)
        let touches = grid.contains { t in
            let (x, y) = (left + t * (right - left), back + t * (front - back))
            return [Point(x: x, y: back - 0.1), Point(x: x, y: front + 0.1), Point(x: left - 0.1, y: y), Point(x: right + 0.1, y: y)].contains { contains($0, corners) }
        }
        return touches ? Loft(x: left, y: back, width: right - left, length: front - back, height: height) : nil
    }

    /// The boards end where those of the space next to them begin.
    private static func trimmed(_ loft: Loft, beside other: Loft) -> Loft {
        var own = loft
        let across = min(own.x + own.width, other.x + other.width) - max(own.x, other.x)
        let along = min(own.y + own.length, other.y + other.length) - max(own.y, other.y)
        guard across > 0, along > 0 else { return own }
        if along < across {
            if own.y < other.y { own.length -= along } else { own.y += along; own.length -= along }
        } else {
            if own.x < other.x { own.width -= across } else { own.x += across; own.width -= across }
        }
        return own.width > 0.3 && own.length > 0.3 ? own : loft
    }

    /// A mattress on the floor or on slats: flat, low, and the size of a bed.
    private static func mattress(_ patches: [ScannedPatch], _ known: [ScannedObject]) -> ScannedObject? {
        let found = fullest(patches.filter { $0.up > 0.8 && $0.height > 0.12 && $0.height < 0.65 }, within: 0.1)
        guard let block = block(cells(found)), block.filled > 0.6 else { return nil }
        let (wide, long) = (min(block.width, block.length), max(block.width, block.length))
        guard (0.75...2.1).contains(wide), (1.75...2.35).contains(long) else { return nil }
        let middle = Point(x: (block.left + block.right) / 2, y: (block.back + block.front) / 2)
        guard !known.contains(where: { $0.middle.distance(to: middle) < 0.8 && $0.bottom < 0.5 }) else { return nil }
        return ScannedObject(kind: "mattress", middle: middle, angle: block.width > block.length ? 90 : 0, width: wide, depth: long, height: mean(found), bottom: 0)
    }

    /// A steep stair from the edge of the extra floor down to the floor. Apple only knows ordinary stairs, but its steps
    /// and sides lie on one slanting line, filled from top to bottom.
    private static func stair(_ patches: [ScannedPatch], to loft: Loft, under roof: (Double, Double) -> Double, corners: [Point], _ known: [ScannedObject]) -> ScannedObject? {
        guard !known.contains(where: { $0.kind == "stairs" }) else { return nil }
        let top = loft.height
        let free = patches.filter { abs($0.up) > 0.2 && $0.height > 0.2 && $0.height < top - 0.15 && roof($0.middle.x, $0.middle.y) - $0.height > 0.2 && contains($0.middle, corners) }
        // Every edge of the boards: where it begins, the way along it and the way into the room.
        let edges: [(start: Point, along: Point, out: Point, length: Double)] = [
            (Point(x: loft.x + loft.width, y: loft.y), Point(x: 0, y: 1), Point(x: 1, y: 0), loft.length),
            (Point(x: loft.x, y: loft.y), Point(x: 0, y: 1), Point(x: -1, y: 0), loft.length),
            (Point(x: loft.x, y: loft.y + loft.length), Point(x: 1, y: 0), Point(x: 0, y: 1), loft.width),
            (Point(x: loft.x, y: loft.y), Point(x: 1, y: 0), Point(x: 0, y: -1), loft.width),
        ]
        let (bin, wide) = (0.2, 0.5)
        let bins = Int((top - 0.35) / bin)
        var best: (score: Int, edge: Int, along: Double, run: Double, spots: [(along: Double, up: Double)])?
        for (e, edge) in edges.enumerated() {
            let near = free.compactMap { p -> (along: Double, out: Double, height: Double, up: Double)? in
                let (dx, dy) = (p.middle.x - edge.start.x, p.middle.y - edge.start.y)
                let (along, out) = (dx * edge.along.x + dy * edge.along.y, dx * edge.out.x + dy * edge.out.y)
                return out > -0.05 && out < 2.6 && along > 0 && along < edge.length ? (along, out, p.height, p.up) : nil
            }
            for run in stride(from: 0.6, through: 2.5, by: 0.1) {
                // At most 9 cm from the line, measured straight across it.
                let slack = 0.09 * hypot(top, run) / run
                let line = near.filter { abs($0.height - top * (1 - $0.out / run)) < slack }
                for start in stride(from: 0, through: max(0, edge.length - wide), by: 0.1) {
                    let here = line.filter { $0.along >= start && $0.along < start + wide }
                    var (count, steps) = ([Int](repeating: 0, count: bins), [Int](repeating: 0, count: bins))
                    for p in here {
                        let k = Int((p.height - 0.2) / bin)
                        guard count.indices.contains(k) else { continue }
                        count[k] += 1
                        if p.up > 0.6 { steps[k] += 1 }
                    }
                    let filled = count.filter { $0 >= 12 }.count
                    guard filled >= bins - 1, steps.filter({ $0 > 0 }).count >= bins / 2 else { continue }
                    // The emptiest parts tell most: a stair is filled everywhere.
                    let score = count.sorted().prefix(max(1, bins / 2)).reduce(0, +)
                    if score > best?.score ?? 0 { best = (score, e, start, run, line.filter { $0.up > 0.6 && abs($0.along - start - wide / 2) < 0.6 }.map { ($0.along, $0.up) }) }
                }
            }
        }
        guard let best else { return nil }
        // Its width: between the outer ends of the steps.
        let along = best.spots.map(\.along).sorted()
        let ends = along.count >= 10 ? (along[along.count / 20], along[along.count - 1 - along.count / 20]) : (best.along, best.along + wide)
        let (width, middle) = (min(1.2, max(0.4, ends.1 - ends.0 + 0.05)), (ends.0 + ends.1) / 2)
        let edge = edges[best.edge]
        let spot = Point(x: edge.start.x + edge.along.x * middle + edge.out.x * best.run / 2, y: edge.start.y + edge.along.y * middle + edge.out.y * best.run / 2)
        // Its back is at the boards; with angle 0 the front points down on the plan.
        return ScannedObject(kind: "stairs", form: "steep", middle: spot, angle: -atan2(edge.out.x, edge.out.y) * 180 / .pi, width: width, depth: best.run, height: top, bottom: 0)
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
