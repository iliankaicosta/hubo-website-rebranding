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

private func height(_ roof: [RoofPlane], _ x: Double, _ y: Double) -> Double { roof.map { $0.height(x, y) }.min() ?? .nan }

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
    #expect(RoomShape(scan) == nil)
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
