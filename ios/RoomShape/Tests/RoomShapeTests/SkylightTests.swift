import Foundation
import Testing
@testable import RoomShape

// Feedback Ilian, 25 Dec: two roof windows next to each other in the steep side of the attic. The LiDAR looks through the
// glass, but it does see the frame around it: a hole in the slope with sides that go up through the roof.

private let plan = [(0.0, 0.0), (5.0, 0.0), (5.0, 4.0), (0.0, 4.0)]
private func roof(_ x: Double, _ y: Double) -> Double { min(3 + x, 5.4 - 1.2 * x) }
private let long = hypot(1, 1.2) // along the slope for every meter over the plan

/// A window in the slope: its middle along the room, its lower edge on the plan and its size.
private struct Hole {
    var y: Double
    var low = 3.4
    var width = 0.8
    var length = 1.2
    var depth = 0.35
    var sides = ["bottom", "top", "left", "right"]
    var isShut = false
}

private func place(_ x: Double, _ y: Double, _ degrees: Double) -> Point {
    let r = degrees * .pi / 180
    return Point(x: x * cos(r) - y * sin(r) + 2, y: x * sin(r) + y * cos(r) - 5)
}

private func attic(_ holes: [Hole], degrees: Double = 0) -> ScannedRoom {
    var found: [ScannedPatch] = []
    let add = { (x: Double, y: Double, height: Double, up: Double) in found.append(ScannedPatch(middle: place(x, y, degrees), height: height, up: up)) }
    for x in stride(from: 0.02, to: 5, by: 0.05) {
        for y in stride(from: 0.02, to: 4, by: 0.05) {
            add(x, y, 0, 1)
            let inHole = holes.contains { !$0.isShut && abs(y - $0.y) < $0.width / 2 && x < $0.low && x > $0.low - $0.length / long }
            if !inHole { add(x, y, max(0, roof(x, y)), -0.6) }
        }
    }
    for hole in holes {
        for deep in stride(from: 0.03, to: hole.depth, by: 0.04) {
            // Straight up through the roof: along the normal of the slope.
            let edge = { (up: Double, y: Double) in
                let x = hole.low - up / long
                add(x + deep * 1.2 / long, y, roof(x, y) + deep / long, 0.3)
            }
            for t in stride(from: 0.0, through: 1, by: 0.05) {
                if hole.sides.contains("bottom") { edge(0, hole.y + (t - 0.5) * hole.width) }
                if hole.sides.contains("top") { edge(hole.length, hole.y + (t - 0.5) * hole.width) }
                if hole.sides.contains("left") { edge(t * hole.length, hole.y - hole.width / 2) }
                if hole.sides.contains("right") { edge(t * hole.length, hole.y + hole.width / 2) }
            }
        }
    }
    let walls = plan.indices.map { i in
        let (a, b) = (plan[i], plan[(i + 1) % plan.count])
        return ScannedWall(start: place(a.0, a.1, degrees), end: place(b.0, b.1, degrees), height: 2.4)
    }
    return ScannedRoom(walls: walls, patches: found)
}

private func expect(_ window: Skylight, is hole: Hole, sourceLocation: SourceLocation = #_sourceLocation) {
    #expect(abs(window.width - hole.width) < 0.12, sourceLocation: sourceLocation)
    #expect(abs(window.length - hole.length) < 0.15, sourceLocation: sourceLocation)
    #expect(abs(window.y - hole.y) < 0.1, sourceLocation: sourceLocation)
    #expect(abs(window.x - (hole.low - hole.length / 2 / long)) < 0.1, sourceLocation: sourceLocation)
}

@Test(arguments: [0.0, 63]) func twoRoofWindowsNextToEachOtherAreFound(degrees: Double) throws {
    let holes = [Hole(y: 1), Hole(y: 2.5)]
    let room = try #require(RoomShape(attic(holes, degrees: degrees)))
    let found = room.skylights.sorted { $0.y < $1.y }
    try #require(found.count == 2)
    for (window, hole) in zip(found, holes) { expect(window, is: hole) }
}

@Test func aRoofWindowWithoutATopTakesTheLengthOfTheOneNextToIt() throws {
    let half = Hole(y: 2.5, sides: ["bottom", "right"])
    var scan = attic([Hole(y: 1), half])
    // Above that window nothing was scanned.
    scan.patches.removeAll { $0.middle.y + 5 > 2 && $0.middle.y + 5 < 3 && $0.middle.x - 2 > 1.9 && $0.middle.x - 2 < 2.8 && $0.height > 1 }
    let found = try #require(RoomShape(scan)).skylights.sorted { $0.y < $1.y }
    try #require(found.count == 2)
    expect(found[1], is: half)
}

@Test func aRoofWindowWithoutATopEndsWhereTheRoofGoesOn() throws {
    let hole = Hole(y: 2, sides: ["bottom", "left"])
    let found = try #require(RoomShape(attic([hole]))).skylights
    try #require(found.count == 1)
    expect(found[0], is: hole)
}

@Test(arguments: [
    Hole(y: 2, sides: []), // a part of the roof nobody scanned
    Hole(y: 2, sides: ["bottom"]), // a ledge
    Hole(y: 2, depth: 0.1), // a shallow panel
    Hole(y: 2, width: 0.25, length: 0.3), // a lamp in the roof
    Hole(y: 2, isShut: true), // the roof itself runs on: something above it
]) fileprivate func otherHolesAreNoRoofWindows(hole: Hole) throws {
    #expect(try #require(RoomShape(attic([hole]))).skylights.isEmpty)
}

@Test func aRoofWindowAppleAlreadyFoundCountsOnce() throws {
    let hole = Hole(y: 2)
    var scan = attic([hole])
    let middle = hole.low - hole.length / 2 / long
    scan.openings = [ScannedOpening(kind: .window, middle: place(middle, 2, 0), width: 0.8, bottom: roof(middle, 2) - 0.5, top: roof(middle, 2) + 0.5)]
    let room = try #require(RoomShape(scan))
    #expect(room.openings.count == 1 && room.skylights.isEmpty)
}

@Test func theWebsiteGetsTheRoofWindows() throws {
    let answer = try #require(RoomShape(attic([Hole(y: 2)]))).forWebsite
    let window = try #require((answer["skylights"] as? [[String: Double]])?.first)
    #expect(Set(window.keys) == ["x", "y", "width", "length"])
    #expect(try #require(RoomShape(attic([]))).forWebsite["skylights"] == nil)
}

// Found by the review of 25 Dec.
@Test func aShorterRoofWindowKeepsItsOwnLength() throws {
    let holes = [Hole(y: 1, length: 1.4), Hole(y: 2.5, length: 0.7, sides: ["bottom", "right"])]
    let found = try #require(RoomShape(attic(holes))).skylights.sorted { $0.y < $1.y }
    try #require(found.count == 2)
    for (window, hole) in zip(found, holes) { expect(window, is: hole) }
}

@Test func aWindowInTheWallDoesNotHideTheRoofWindowNextToIt() throws {
    let hole = Hole(y: 0.55)
    var scan = attic([hole])
    scan.openings = [ScannedOpening(kind: .window, middle: place(hole.low - hole.length / 2 / long, 0, 0), width: 0.8, bottom: 0.5, top: 1.2)]
    #expect(try #require(RoomShape(scan)).skylights.count == 1)
}

@Test(arguments: [0.1, 0.15, 0.2]) func twoRoofWindowsCloseTogetherStayTwo(gap: Double) throws {
    let holes = [Hole(y: 1.5), Hole(y: 2.3 + gap)]
    let found = try #require(RoomShape(attic(holes))).skylights.sorted { $0.y < $1.y }
    try #require(found.count == 2)
    for (window, hole) in zip(found, holes) { expect(window, is: hole) }
}
