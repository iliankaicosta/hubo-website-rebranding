import Foundation

/// A small picture from the camera during the scan, and where the camera was. World axes as ARKit has them: x and z lie on
/// the plan (z is its y), y is up. The camera looks along its own -z.
struct ScannedPicture {
    var place: SIMD3<Double>
    var right: SIMD3<Double>
    var up: SIMD3<Double>
    var back: SIMD3<Double>
    /// In pixels of this small picture.
    var focal: Double
    var middle: SIMD2<Double>
    var width: Int
    var height: Int
    /// Red, green, blue for every pixel, row by row.
    var pixels: [UInt8]

    /// The colour at a spot in the room; nil when it is not in the picture.
    func color(at spot: SIMD3<Double>) -> SIMD3<Double>? {
        let to = spot - place
        let deep = -(to * back).sum()
        guard deep > 0.2, deep < 6 else { return nil }
        let (u, v) = (middle.x + focal * (to * right).sum() / deep, middle.y - focal * (to * up).sum() / deep)
        guard u >= 1, v >= 1, u < Double(width - 1), v < Double(height - 1) else { return nil }
        let start = (Int(v) * width + Int(u)) * 3
        guard pixels.indices.contains(start + 2) else { return nil }
        return SIMD3(Double(pixels[start]), Double(pixels[start + 1]), Double(pixels[start + 2]))
    }
}

extension ScannedObject {
    private var across: SIMD3<Double> { SIMD3(cos(angle * .pi / 180), 0, sin(angle * .pi / 180)) }
    private var deep: SIMD3<Double> { SIMD3(-sin(angle * .pi / 180), 0, cos(angle * .pi / 180)) }
    fileprivate var centre: SIMD3<Double> { SIMD3(middle.x, bottom + height / 2, middle.y) }

    /// How far along a ray it hits this block, in lengths of the ray; nil when it misses.
    func hit(from place: SIMD3<Double>, along ray: SIMD3<Double>) -> Double? {
        var (near, far) = (0.0, Double.infinity)
        for (axis, half) in [(across, width / 2), (SIMD3(0, 1, 0), height / 2), (deep, depth / 2)] {
            let (from, speed) = (((place - centre) * axis).sum(), (ray * axis).sum())
            if abs(speed) < 1e-9 {
                if abs(from) > half { return nil }
                continue
            }
            let ends = [(-half - from) / speed, (half - from) / speed].sorted()
            (near, far) = (max(near, ends[0]), min(far, ends[1]))
        }
        return near <= far ? near : nil
    }

    /// Spots on its sides and top, away from the edges, each with the direction that side faces.
    fileprivate var surface: [(spot: SIMD3<Double>, faces: SIMD3<Double>)] {
        let up = SIMD3<Double>(0, 1, 0)
        let top = (up, height / 2, across, width / 2, deep, depth / 2)
        let sides = [
            (deep, depth / 2, across, width / 2, up, height / 2), (-deep, depth / 2, across, width / 2, up, height / 2),
            (across, width / 2, deep, depth / 2, up, height / 2), (-across, width / 2, deep, depth / 2, up, height / 2),
        ]
        // You look under a table and through a chair; of a bed the top says most.
        let faces = ["table", "bed", "mattress"].contains(kind) ? [top] : sides + [top]
        let reach = kind == "chair" ? 0.4 : 0.75
        let steps = stride(from: -1.0, through: 1.0, by: 0.25).map { $0 * reach }
        return faces.flatMap { face, out, a, halfA, b, halfB in
            steps.flatMap { i in steps.map { j in (centre + face * out + a * (i * halfA) + b * (j * halfB), face) } }
        }
    }
}

extension ScannedRoom {
    /// Gives every piece the colour the camera saw. floor: the height of the floor in the coordinates of the camera.
    mutating func color(from pictures: [ScannedPicture], floor: Double) {
        let level = pictures.map { var picture = $0; picture.place.y -= floor; return picture }
        for i in objects.indices { objects[i].color = ObjectColor.hex(of: objects[i], among: objects, in: level) }
    }
}

/// The colour of a piece of furniture. Apple does not tell it, but the camera saw the piece from a few sides.
enum ObjectColor {
    /// The colour that most of its visible surface has, as "#rrggbb"; nil when it was hardly in the picture.
    static func hex(of object: ScannedObject, among all: [ScannedObject], in pictures: [ScannedPicture]) -> String? {
        let others = all.filter { $0.middle != object.middle || $0.bottom != object.bottom || $0.kind != object.kind }
        let surface = object.surface
        var seen: [SIMD3<Double>] = []
        for picture in best(of: pictures, for: object) {
            for (spot, faces) in surface {
                let ray = spot - picture.place
                let length = (ray * ray).sum().squareRoot()
                // Seen from the outside and not too flat, with nothing in between.
                guard length > 0.2, -(ray * faces).sum() / length > 0.25, let color = picture.color(at: spot) else { continue }
                if others.contains(where: { other in other.hit(from: picture.place, along: ray).map { $0 < 0.98 } ?? false }) { continue }
                seen.append(color)
            }
        }
        return main(of: seen)
    }

    /// A few dozen pictures say enough and keep it quick: those with the middle of the piece in view, spread over the scan.
    private static func best(of pictures: [ScannedPicture], for object: ScannedObject) -> [ScannedPicture] {
        let inView = pictures.filter { $0.color(at: object.centre) != nil }
        let some = inView.isEmpty ? pictures : inView
        let every = max(1, Int((Double(some.count) / 24).rounded(.up)))
        return stride(from: 0, to: some.count, by: every).map { some[$0] }
    }

    /// Handles, reflections and what lies on it are other colours: take the largest group that looks alike.
    private static func main(of colors: [SIMD3<Double>]) -> String? {
        guard colors.count >= 20 else { return nil }
        let size = 24.0
        let groups = Dictionary(grouping: colors) { SIMD3<Int>(Int($0.x / size), Int($0.y / size), Int($0.z / size)) }
        func near(_ a: SIMD3<Int>, _ b: SIMD3<Int>) -> Bool { abs(a.x - b.x) <= 1 && abs(a.y - b.y) <= 1 && abs(a.z - b.z) <= 1 }
        let counts = groups.keys.map { key in (key, groups.reduce(0) { near(key, $1.key) ? $0 + $1.value.count : $0 }) }
        guard let best = counts.max(by: { ($0.1, groups[$0.0]!.count) < ($1.1, groups[$1.0]!.count) }) else { return nil }
        let alike = groups.filter { near(best.0, $0.key) }.values.flatMap { $0 }
        guard Double(alike.count) >= 0.2 * Double(colors.count) else { return nil }
        let mean = alike.reduce(SIMD3<Double>.zero, +) / Double(alike.count)
        return String(format: "#%02x%02x%02x", Int(mean.x.rounded()), Int(mean.y.rounded()), Int(mean.z.rounded()))
    }
}
