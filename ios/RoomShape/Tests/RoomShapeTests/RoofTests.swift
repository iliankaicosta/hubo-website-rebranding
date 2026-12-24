import Foundation
import Testing
@testable import RoomShape

// Feedback Ilian, 24 Dec: a room under a pointed roof, straight on one side, with an extra floor in the ridge.

private struct Noise {
    var state: UInt64 = 7
    mutating func next(_ size: Double) -> Double {
        state = state &* 6364136223846793005 &+ 1442695040888963407
        return (Double(state >> 40) / Double(1 << 24) * 2 - 1) * size
    }
}

private func turned(_ x: Double, _ y: Double, _ degrees: Double) -> Point {
    let r = degrees * .pi / 180
    return Point(x: x * cos(r) - y * sin(r) + 3, y: x * sin(r) + y * cos(r) - 7)
}

private func walls(_ corners: [(Double, Double)], degrees: Double, height: Double = 2.4) -> [ScannedWall] {
    corners.indices.map { i in
        let (a, b) = (corners[i], corners[(i + 1) % corners.count])
        return ScannedWall(start: turned(a.0, a.1, degrees), end: turned(b.0, b.1, degrees), height: height)
    }
}

/// A surface as the LiDAR mesh gives it: small patches, a bit wrong everywhere.
private func patches(x: ClosedRange<Double>, y: ClosedRange<Double>, up: Double, degrees: Double = 0, noise: Double = 0.015, height: (Double, Double) -> Double?) -> [ScannedPatch] {
    var random = Noise()
    return stride(from: x.lowerBound + 0.03, to: x.upperBound, by: 0.06).flatMap { px in
        stride(from: y.lowerBound + 0.03, to: y.upperBound, by: 0.06).compactMap { py in
            height(px, py).map { ScannedPatch(middle: turned(px, py, degrees), height: $0 + random.next(noise), up: up) }
        }
    }
}

private let floorPlan = [(0.0, 0.0), (5.0, 0.0), (5.0, 4.0), (0.0, 4.0)]
/// The ridge runs at x = 3, 4 m high; 1 m high on the left, 3 m on the right.
private func pointedRoof(_ x: Double, _ y: Double) -> Double { min(x + 1, 5.5 - x / 2) }
private func attic(degrees: Double = 0, loft: Bool = true, noise: Double = 0.015) -> ScannedRoom {
    var found = patches(x: 0...5, y: 0...4, up: -0.8, degrees: degrees, noise: noise) { x, y in loft && y < 1.5 && x < 0.9 ? nil : pointedRoof(x, y) }
    found += patches(x: 0...5, y: 0...4, up: 1, degrees: degrees, noise: noise) { x, y in loft && y < 1.5 ? nil : 0 }
    if loft {
        found += patches(x: 1.2...5, y: 0...1.5, up: 1, degrees: degrees, noise: noise) { _, _ in 2.2 }
        found += patches(x: 1.2...5, y: 0...1.5, up: -1, degrees: degrees, noise: noise) { _, _ in 2.0 }
    }
    return ScannedRoom(walls: walls(floorPlan, degrees: degrees), patches: found)
}

private func height(_ roof: [RoofSide], _ x: Double, _ y: Double) -> Double { roof.map { $0.height(x, y) }.min() ?? .nan }

@Test(arguments: [0.0, 37, 90, 200]) func aPointedRoofIsMeasured(degrees: Double) throws {
    let room = try #require(RoomShape(attic(degrees: degrees)))
    #expect(room.roof.count == 2)
    for (x, y) in [(0.2, 2.0), (1.5, 3.0), (3.0, 1.0), (4.0, 2.0), (4.9, 3.8)] {
        #expect(abs(height(room.roof, x, y) - pointedRoof(x, y)) < 0.05)
    }
    #expect(abs(room.height - 4) < 0.06)
}

@Test func theExtraFloorIsFound() throws {
    let room = try #require(RoomShape(attic()))
    let loft = try #require(room.loft)
    #expect(abs(loft.height - 2.2) < 0.05)
    #expect(abs(loft.y) < 0.01 && abs(loft.length - 1.5) < 0.15)
    #expect(abs(loft.x + loft.width - 5) < 0.01)
    #expect(try #require(RoomShape(attic(loft: false))).loft == nil)
}

@Test func anExtraFloorSeenOnlyFromBelowCounts() throws {
    var scan = attic()
    // Nobody climbed up: no top of the boards, and no roof above them.
    scan.patches.removeAll { $0.middle.y + 7 < 1.5 && $0.height > 2.1 }
    let room = try #require(RoomShape(scan))
    #expect(abs(try #require(room.loft).height - 2.0) < 0.05)
    #expect(abs(height(room.roof, 3, 3) - 4) < 0.06)
}

@Test func aRoofThatStartsHalfwayKeepsItsFlatPart() throws {
    let shape = { (x: Double, _: Double) in min(1.2 + x, 2.5) }
    let room = try #require(RoomShape(ScannedRoom(walls: walls(floorPlan, degrees: 0), patches: patches(x: 0...5, y: 0...4, up: -0.8, height: shape))))
    #expect(room.roof.count == 2)
    #expect(abs(height(room.roof, 0.5, 2) - 1.7) < 0.05 && abs(height(room.roof, 4, 2) - 2.5) < 0.05)
}

@Test func beamsAndACabinetDoNotChangeTheRoof() throws {
    let found = patches(x: 0...5, y: 0...4, up: -0.8) { x, y in x.truncatingRemainder(dividingBy: 0.9) < 0.12 ? pointedRoof(x, y) - 0.15 : pointedRoof(x, y) }
        + patches(x: 4.4...5, y: 1...3.4, up: 1) { _, _ in 2.1 }
    let room = try #require(RoomShape(ScannedRoom(walls: walls(floorPlan, degrees: 0), patches: found)))
    #expect(room.roof.count == 2)
    #expect(room.loft == nil)
    #expect(abs(height(room.roof, 1.5, 2) - 2.5) < 0.08)
}

@Test func anOrdinaryRoomStaysExactlyAsItWas() throws {
    let flat = patches(x: 0...5, y: 0...4, up: -1) { _, _ in 2.52 }
    let room = try #require(RoomShape(ScannedRoom(walls: walls(floorPlan, degrees: 0), patches: flat)))
    #expect(room.roof.isEmpty && room.loft == nil)
    #expect(room.height == 2.4)
    #expect(room.forWebsite["roof"] == nil)
    // Only a corner of the ceiling was seen: too little to trust.
    let corner = patches(x: 0...1, y: 0...1, up: -0.8, height: pointedRoof)
    #expect(try #require(RoomShape(ScannedRoom(walls: walls(floorPlan, degrees: 0), patches: corner))).roof.isEmpty)
}

@Test func wallsThatDoNotCloseUseTheFloorAppleFound() throws {
    // Under a roof down to the floor there is no wall to find on that side.
    var scan = attic()
    scan.walls.removeLast()
    #expect(try #require(RoomShape(scan)).hasDoubt)
    scan.floor = floorPlan.map { turned($0.0, $0.1, 0) }
    let room = try #require(RoomShape(scan))
    #expect(abs(room.area - 20) < 0.01)
    #expect(room.hasDoubt)
    #expect(room.roof.count == 2)
}

@Test func theWebsiteGetsTheRoof() throws {
    let answer = try #require(RoomShape(attic())).forWebsite
    let roof = try #require(answer["roof"] as? [[Double]])
    #expect(roof.count == 2 && roof.allSatisfy { $0.count == 3 })
    let loft = try #require((answer["lofts"] as? [[String: Double]])?.first)
    #expect(Set(loft.keys) == ["x", "y", "width", "length", "height"])
    #expect(JSONSerialization.isValidJSONObject(answer))
}

@Test func thinningKeepsTheSurfaces() throws {
    var scan = attic()
    let before = scan.patches.count
    scan.patches = ScannedPatch.thinned(scan.patches + scan.patches)
    #expect(scan.patches.count <= before)
    #expect(try #require(RoomShape(scan)).roof.count == 2)
}

@Test func aScanCanBeSavedAndReadAgain() throws {
    let scan = attic()
    let copy = try JSONDecoder().decode(ScannedRoom.self, from: JSONEncoder().encode(scan))
    #expect(copy == scan)
}

@Test(arguments: [(0.6, 1.0), (0.6, 2.0), (0.2, 0.3), (0.1, 0.3), (0.3, 0.3), (0.4, 0.3), (0.2, 0.6)]) func aLoweredStripInAFlatCeilingIsNoRoofAndNoFloor(drop: Double, wide: Double) throws {
    let flat = patches(x: 0...5, y: 0...4, up: -1) { _, y in y < wide ? 2.5 - drop : 2.5 }
    let room = try #require(RoomShape(ScannedRoom(walls: walls(floorPlan, degrees: 0), patches: flat)))
    #expect(room.roof.isEmpty && room.loft == nil)
    #expect(room.height == 2.4)
}

@Test func theHighestPointIsTheRidgeItself() throws {
    let room = try #require(RoomShape(attic(noise: 0)))
    #expect(abs(room.height - 4) < 0.001)
}

@Test func theFloorIsTheLowestOneWithWalls() {
    #expect(floorLevel(feet: [-1.4, -1.38, -1.42, -1.41, 0.8, 0.81, 0.79, 0.8, 0.82]) == -1.4)
    #expect(floorLevel(feet: [-1.4, -1.38, -1.42]) == -1.4)
    #expect(floorLevel(feet: [-3, -1.4, -1.38, -1.42]) == -1.4) // one wall that is far off does not count
    #expect(floorLevel(feet: []) == 0)
}

// Feedback Ilian, 24 Dec, after the scan of his own room: a roof that gets less steep halfway, a stair to the
// extra floor, a mattress under the slope, walls that do not meet and a second scan.

/// Steep from the ridge at x = 1 down to 1.1 m, then nearly level to the wall.
private func bentRoof(_ x: Double, _ y: Double) -> Double { min(3.3 + x, max(5.4 - 1.1 * x, 2.7 - 0.42 * x)) }

@Test(arguments: [0.0, 115]) func aRoofThatGetsLessSteepHalfwayKeepsItsBend(degrees: Double) throws {
    let found = patches(x: 0...5, y: 0...4, up: -0.7, degrees: degrees) { bentRoof($0, $1) }
    let room = try #require(RoomShape(ScannedRoom(walls: walls(floorPlan, degrees: degrees), patches: found)))
    #expect(room.roof.count == 2)
    #expect(room.roof.map(\.planes.count).sorted() == [1, 2])
    for x in [0.3, 1.5, 3.0, 3.9, 4.2, 4.9] { #expect(abs(height(room.roof, x, 2) - bentRoof(x, 2)) < 0.05) }
    let sent = try #require(room.forWebsite["roof"] as? [Any])
    #expect(sent.contains { ($0 as? [[Double]])?.count == 2 } && sent.contains { ($0 as? [Double])?.count == 3 })
}

/// Boards of 1.4 m deep from wall to wall, seen from below, with a beam that runs on into the room; the top was only seen at the edge.
private func boards(_ more: [ScannedPatch] = []) -> ScannedRoom {
    var found = patches(x: 0...5, y: 0...4, up: -0.7) { x, y in bentRoof(x, y) }
    found += patches(x: 0...1.4, y: 0...4, up: -1) { _, _ in 2.3 }
    found += patches(x: 1.4...2.4, y: 1.8...2.1, up: -1) { _, _ in 2.3 }
    found += patches(x: 0.9...1.4, y: 0...2.5, up: 1) { _, _ in 2.55 }
    return ScannedRoom(walls: walls(floorPlan, degrees: 0), patches: found + more)
}

@Test func aBeamDoesNotMakeTheExtraFloorLarger() throws {
    let loft = try #require(RoomShape(boards())?.loft)
    #expect(abs(loft.width - 1.4) < 0.12 && abs(loft.length - 4) < 0.01)
    #expect(abs(loft.height - 2.55) < 0.05)
}

@Test func anExtraFloorMayBeWiderThanTheRoomBelow() throws {
    let wide = boards(patches(x: -1...0, y: 0...4, up: -1) { _, _ in 2.3 } + patches(x: -1...0, y: 0...4, up: -0.7) { x, _ in 3.3 + x })
    let loft = try #require(RoomShape(wide)?.loft)
    // Half a metre under the roof the boards stop to count as a floor: that is at x = -0.5.
    #expect(abs(loft.x + 0.5) < 0.12 && abs(loft.width - 1.9) < 0.15)
}

@Test func aSteepStairToTheExtraFloorIsFound() throws {
    // From the edge of the boards at x = 1.4 down to x = 2.6, 55 cm wide, a step every 30 cm.
    let steps = stride(from: 0.3, to: 2.4, by: 0.3).flatMap { h in
        let x = 1.4 + 1.2 * (1 - h / 2.55)
        return patches(x: (x - 0.08)...(x + 0.08), y: 0.1...0.65, up: 1, noise: 0.01) { _, _ in h }
            + patches(x: (x - 0.08)...(x + 0.08), y: 0.1...0.65, up: -0.6, noise: 0.03) { _, _ in h - 0.04 }
    }
    let sides = patches(x: 1.4...2.6, y: 0.1...0.65, up: -0.5, noise: 0.03) { x, _ in 2.55 * (1 - (x - 1.4) / 1.2) - 0.03 }
    let room = try #require(RoomShape(boards(steps + sides)))
    let stair = try #require(room.objects.first { $0.kind == "stairs" })
    #expect(abs(stair.middle.x - 2.0) < 0.12 && abs(stair.middle.y - 0.38) < 0.12)
    #expect(abs(stair.width - 0.55) < 0.15 && abs(stair.depth - 1.2) < 0.2 && abs(stair.height - 2.55) < 0.05)
    // Its back (the top) is against the boards, its front points into the room (to the right on the plan).
    #expect(abs(stair.angle + 90) < 0.1)
    #expect(try #require(RoomShape(boards())).objects.isEmpty)
}

@Test func aMattressOnTheFloorIsFound() throws {
    let mattress = patches(x: 2.8...4.9, y: 0.1...1.6, up: 1, noise: 0.04) { _, _ in 0.35 }
    let room = try #require(RoomShape(boards(mattress)))
    let bed = try #require(room.objects.first { $0.kind == "mattress" })
    #expect(abs(bed.middle.x - 3.85) < 0.1 && abs(bed.middle.y - 0.85) < 0.1)
    #expect(abs(bed.width - 1.5) < 0.12 && abs(bed.depth - 2.1) < 0.12 && abs(bed.height - 0.35) < 0.05)
    // Apple already found a bed there: then that one stays.
    var known = boards(mattress)
    known.objects = [ScannedObject(kind: "bed", middle: turned(3.8, 0.8, 0), angle: 90, width: 1.5, depth: 2.1, height: 0.5, bottom: 0)]
    #expect(try #require(RoomShape(known)).objects.map(\.kind) == ["bed"])
    // A low table or a bench is no mattress.
    #expect(try #require(RoomShape(boards(patches(x: 3...4.2, y: 1...1.6, up: 1) { _, _ in 0.4 }))).objects.isEmpty)
}

@Test func wallsThatDoNotMeetStillGiveARoomToCorrect() throws {
    var open = walls(floorPlan, degrees: 20)
    open[2] = ScannedWall(start: turned(3.6, 4, 20), end: turned(1.2, 4, 20), height: 2.4) // 1.4 m short of the corner
    let room = try #require(RoomShape(walls: open))
    #expect(room.hasDoubt)
    #expect(abs(room.area - 20) < 1.5)
    #expect(room.forWebsite["doubt"] as? Bool == true)
    #expect((room.forWebsite["guessed"] as? [Int] ?? []).allSatisfy { $0 < room.corners.count })
    // Only two walls: the rectangle around them.
    let two = try #require(RoomShape(walls: Array(walls(floorPlan, degrees: 20).prefix(2))))
    #expect(two.hasDoubt && abs(two.area - 20) < 0.1)
    #expect(RoomShape(walls: Array(walls(floorPlan, degrees: 20).prefix(1))) == nil)
}

@Test func aSecondScanCompletesTheFirst() throws {
    let whole = attic()
    let split = { (upstairs: Bool) in whole.patches.filter { ($0.height > 2.1) == upstairs } }
    let sofa = ScannedObject(kind: "sofa", middle: turned(4, 3, 0), angle: 0, width: 2, depth: 0.9, height: 0.8, bottom: 0)
    var again = sofa
    again.middle.x += 0.1
    let chair = ScannedObject(kind: "chair", middle: turned(3, 0.7, 0), angle: 0, width: 0.5, depth: 0.5, height: 0.9, bottom: 2.2)
    let first = ScannedRoom(walls: whole.walls, objects: [sofa], patches: split(false))
    let second = ScannedRoom(walls: [], objects: [again, chair], patches: split(true))
    let both = first.merged(with: second)
    #expect(both.objects == [sofa, chair])
    #expect(both.walls == first.walls)
    let room = try #require(RoomShape(both))
    #expect(room.roof.count == 2 && room.loft != nil)
    // A wall the first scan missed comes from the second; one it already had does not come twice.
    var missing = first
    missing.walls.remove(at: 1)
    #expect(missing.merged(with: ScannedRoom(walls: whole.walls)).walls.count == 4)
}

@Test func aWallTheScanNeverSawIsMarked() throws {
    // The right wall is missing: the plan is closed there, and only that wall is marked.
    var open = walls(floorPlan, degrees: 20)
    open.remove(at: 1)
    let room = try #require(RoomShape(walls: open))
    #expect(room.hasDoubt && abs(room.area - 20) < 0.1)
    let guessed = try #require(room.forWebsite["guessed"] as? [Int])
    #expect(guessed.count == 1)
    #expect(abs(room.sides[guessed[0]].length - 4) < 0.01)
    #expect(RoomShape(walls: walls(floorPlan, degrees: 20))?.forWebsite["guessed"] == nil)
}

@Test func looseWallsNeverGiveAPlanThatCrossesItself() throws {
    var random = Noise()
    for _ in 0..<200 {
        let loose = (0..<5).map { _ in
            let start = Point(x: random.next(4), y: random.next(4))
            return ScannedWall(start: start, end: Point(x: start.x + random.next(3), y: start.y + random.next(3)), height: 2.4)
        }
        guard let room = RoomShape(walls: loose) else { continue }
        let sides = room.sides
        let turn = { (a: Point, b: Point, c: Point) in (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) }
        for i in sides.indices {
            for k in sides.indices where k > i {
                let (a, b, c, d) = (sides[i].start, sides[i].end, sides[k].start, sides[k].end)
                #expect(!(turn(a, b, c) * turn(a, b, d) < -1e-9 && turn(c, d, a) * turn(c, d, b) < -1e-9))
            }
        }
    }
}

@Test func aPlanThatWasNotMeasuredIsNeverShownAsCertain() throws {
    // The walls meet, but cross each other like an hourglass: the rectangle around them is a guess.
    let points = [(0.0, 0.0), (5.0, 0.0), (0.0, 4.0), (5.0, 4.0)]
    #expect(try #require(RoomShape(walls: walls(points, degrees: 0))).hasDoubt)
}

/// Feedback Ilian, 24 Dec: upstairs the space runs on past the wall with the door. Only its roof was seen from below.
private func upstairs(roofFits: Bool = true) -> ScannedRoom {
    var scan = attic()
    scan.patches += patches(x: 1.4...4.8, y: 4...5.5, up: -0.8) { x, y in roofFits ? pointedRoof(x, y) : 2.6 }
    return scan
}
@Test func theUpperFloorRunsOnPastTheWallBelow() throws {
    // The extra floor of this attic lies in the back; the roof goes on in front.
    let room = try #require(RoomShape(upstairs()))
    #expect(abs(room.height - 4) < 0.06 && room.corners.count == 4)
    let beyond = try #require(room.upstairs)
    #expect(abs(beyond.y - 4) < 0.01 && abs(beyond.length - 1.5) < 0.15)
    #expect(beyond.x < 1.6 && beyond.x + beyond.width > 4.6)
    #expect(beyond.height == room.loft?.height)
    #expect((room.forWebsite["lofts"] as? [[String: Double]])?.count == 2)
}
@Test func somethingElseOutsideTheRoomIsNoUpperFloor() throws {
    #expect(try #require(RoomShape(attic())).upstairs == nil)
    #expect(try #require(RoomShape(upstairs(roofFits: false))).upstairs == nil)
}
