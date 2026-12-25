import Foundation

/// A window in a slope of the roof, by its middle on the plan. Its length runs up along the slope.
struct Skylight: Equatable {
    var x: Double
    var y: Double
    var width: Double
    var length: Double
}

/// Apple rarely names a window in a slope, and the LiDAR looks through its glass. What it does see is the frame: a hole
/// in the slope with sides that go up through the roof (feedback Ilian, 25 Dec).
extension Roof {
    private struct Spot2: Hashable { var across: Int; var up: Int }
    /// A window lying flat on its slope: `across` runs level, `up` along the slope.
    private struct Frame {
        var across: ClosedRange<Double>
        var up: ClosedRange<Double>
        var hasTop: Bool
    }

    private static let grid = 0.05
    /// This far beyond the roof is the side of a frame; further away is outside.
    private static let frameDepth = 0.1...0.6
    private static let sizes = 0.4...1.6
    /// A frame is at least this deep.
    private static let deep = 0.15

    static func skylights(_ patches: [ScannedPatch], in sides: [RoofSide], corners: [Point]) -> [Skylight] {
        sides.indices.flatMap { side in
            sides[side].planes.indices.flatMap { skylights(patches, on: (side, $0), in: sides, corners: corners) }
        }
    }

    private static func skylights(_ patches: [ScannedPatch], on part: (side: Int, plane: Int), in sides: [RoofSide], corners: [Point]) -> [Skylight] {
        let plane = sides[part.side].planes[part.plane]
        let steep = hypot(plane.a, plane.b)
        guard steep > 0.2 else { return [] }
        let normal = hypot(steep, 1)
        let (ux, uy) = (plane.a / steep, plane.b / steep)
        var roof: Set<Spot2> = []
        var beyond: [Spot2: [(across: Double, up: Double, depth: Double)]] = [:]
        for patch in patches {
            let (x, y) = (patch.middle.x, patch.middle.y)
            let depth = (patch.height - plane.height(x, y)) / normal
            guard depth > -grid, depth < frameDepth.upperBound else { continue }
            // The spot on the slope right under it.
            let foot = Point(x: x + plane.a * depth / normal, y: y + plane.b * depth / normal)
            let at = seen(sides, foot.x, foot.y)
            guard at.side == part.side, at.plane == part.plane, contains(foot, corners) else { continue }
            let (across, up) = (foot.y * ux - foot.x * uy, (foot.x * ux + foot.y * uy) * normal)
            let spot = Spot2(across: Int((across / grid).rounded(.down)), up: Int((up / grid).rounded(.down)))
            if depth < grid { roof.insert(spot) } else if frameDepth.contains(depth) { beyond[spot, default: []].append((across, up, depth)) }
        }
        var frames = groups(dense(beyond.mapValues(\.count))).flatMap { parted($0, by: roof) }.compactMap { frame($0.flatMap { beyond[$0]! }, roof) }
        // Windows next to each other are the same length: the one with a top tells where the other one ends.
        for i in frames.indices where !frames[i].hasTop {
            guard let other = frames.first(where: { $0.hasTop && abs($0.up.lowerBound - frames[i].up.lowerBound) < 0.15 }) else { continue }
            frames[i].up = frames[i].up.lowerBound...frames[i].up.lowerBound + (other.up.upperBound - other.up.lowerBound)
        }
        return frames.map { frame in
            let (across, up) = ((frame.across.lowerBound + frame.across.upperBound) / 2, (frame.up.lowerBound + frame.up.upperBound) / 2 / normal)
            return Skylight(x: up * ux - across * uy, y: up * uy + across * ux, width: frame.across.upperBound - frame.across.lowerBound, length: frame.up.upperBound - frame.up.lowerBound)
        }
    }

    /// Spots that lie within 15 cm of each other belong together.
    private static func groups(_ spots: Set<Spot2>) -> [[Spot2]] {
        var left = spots
        var found: [[Spot2]] = []
        for start in spots.sorted(by: { ($0.up, $0.across) < ($1.up, $1.across) }) where left.remove(start) != nil {
            var (group, next) = ([start], 0)
            while next < group.count {
                let spot = group[next]
                next += 1
                for across in -3...3 { for up in -3...3 {
                    if let near = left.remove(Spot2(across: spot.across + across, up: spot.up + up)) { group.append(near) }
                } }
            }
            found.append(group)
        }
        return found
    }

    /// Two windows with a narrow strip of roof between them are two.
    private static func parted(_ group: [Spot2], by roof: Set<Spot2>) -> [[Spot2]] {
        let (columns, rows) = (group.map(\.across), group.map(\.up))
        let (left, right, low, high) = (columns.min()!, columns.max()!, rows.min()!, rows.max()!)
        // With room for a window on both sides.
        let least = Int(sizes.lowerBound / grid)
        let strips = (left...right).filter { column in
            column - left >= least && right - column >= least && Double((low...high).filter { roof.contains(Spot2(across: column, up: $0)) }.count) > Double(high - low + 1) * 0.5
        }
        return Dictionary(grouping: group) { spot in strips.filter { $0 < spot.across }.count }.sorted { $0.key < $1.key }.map(\.value)
    }

    /// A few loose measurements would join two windows, or make one wider.
    private static func dense(_ counts: [Spot2: Int]) -> Set<Spot2> {
        Set(counts.keys.filter { spot in
            var near = 0
            for across in -1...1 { for up in -1...1 { near += counts[Spot2(across: spot.across + across, up: spot.up + up)] ?? 0 } }
            return near >= 5
        })
    }

    /// The window around these patches; nil when they are something else.
    private static func frame(_ patches: [(across: Double, up: Double, depth: Double)], _ roof: Set<Spot2>) -> Frame? {
        guard patches.count >= 30 else { return nil }
        let depths = patches.map(\.depth).sorted()
        guard depths[depths.count * 9 / 10] > deep else { return nil }
        let ends = { (values: [Double]) in (values.min()!, values.max()!) }
        var (left, right) = ends(patches.map(\.across))
        var (low, high) = ends(patches.map(\.up))
        // How much of a side was seen, from one end to the other.
        func share(_ along: [Double], _ from: Double, _ to: Double) -> Double {
            Double(Set(along.map { Int(($0 / 0.1).rounded(.down)) }).count) * 0.1 / max(0.1, to - from)
        }
        let near = 0.12
        let isLeft = share(patches.filter { $0.across < left + near }.map(\.up), low, high) > 0.5
        let isRight = share(patches.filter { $0.across > right - near }.map(\.up), low, high) > 0.5
        let isLow = share(patches.filter { $0.up < low + near }.map(\.across), left, right) > 0.5
        let isHigh = share(patches.filter { $0.up > high - near }.map(\.across), left, right) > 0.5
        // A corner of the frame at least: one edge alone may be a ledge.
        guard (isLeft || isRight) && (isLow || isHigh) else { return nil }

        // A side that was not seen lies where the roof goes on.
        func isRoof(across: ClosedRange<Double>, up: ClosedRange<Double>, share: Double) -> Bool {
            let cells = { (range: ClosedRange<Double>) in Int((range.lowerBound / grid).rounded())...max(Int((range.lowerBound / grid).rounded()), Int((range.upperBound / grid).rounded()) - 1) }
            let (columns, rows) = (cells(across), cells(up))
            let own = columns.reduce(0) { sum, c in sum + rows.filter { roof.contains(Spot2(across: c, up: $0)) }.count }
            return Double(own) > Double(columns.count * rows.count) * share
        }
        func grown(_ edge: Double, _ way: Double, most: Int, _ strip: (ClosedRange<Double>) -> Bool) -> Double {
            for step in 0..<most {
                let from = edge + way * Double(step) * grid
                if strip(min(from, from + way * grid)...max(from, from + way * grid)) { return from }
            }
            return edge
        }
        var hasTop = isHigh
        if !isHigh {
            let seen = high
            high = grown(high, 1, most: 16) { isRoof(across: left...right, up: $0, share: 0.5) }
            // Roof right above what was seen: that is where it ends. Further up the frame may have been missed.
            hasTop = isRoof(across: left...right, up: high...high + grid, share: 0.5) && high - seen < 0.12
        }
        if !isLow { low = grown(low, -1, most: 16) { isRoof(across: left...right, up: $0, share: 0.5) } }
        if !isLeft { left = grown(left, -1, most: 5) { isRoof(across: $0, up: low...high, share: 0.5) } }
        if !isRight { right = grown(right, 1, most: 5) { isRoof(across: $0, up: low...high, share: 0.5) } }
        guard sizes.contains(right - left), sizes.contains(high - low) else { return nil }
        // Behind the glass there is no roof.
        let inset = 0.1
        guard !isRoof(across: left + inset...right - inset, up: low + inset...high - inset, share: 0.25) else { return nil }
        return Frame(across: left...right, up: low...high, hasTop: hasTop)
    }
}
