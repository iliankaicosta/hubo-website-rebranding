import Foundation
import Testing
@testable import RoomShape

// Feedback Ilian, 26 Dec: a black cupboard has to be black in the 3D room too. The camera sees it from a few sides during the scan.

private typealias Rgb = (Int, Int, Int)
private let black: Rgb = (34, 33, 36), white: Rgb = (225, 222, 215), red: Rgb = (150, 40, 45)
private func object(_ kind: String, x: Double, y: Double, angle: Double = 0, width: Double = 1, depth: Double = 0.6, height: Double = 1.2, bottom: Double = 0) -> ScannedObject {
    ScannedObject(kind: kind, middle: Point(x: x, y: y), angle: angle, width: width, depth: depth, height: height, bottom: bottom)
}

/// A picture as the camera would take it: standing at `from`, looking at `to`, of blocks in a room with white walls.
private func picture(from: (Double, Double, Double), to: (Double, Double, Double), of blocks: [(ScannedObject, Rgb)]) -> ScannedPicture {
    func unit(_ v: [Double]) -> [Double] { let l = sqrt(v.reduce(0) { $0 + $1 * $1 }); return v.map { $0 / l } }
    func cross(_ a: [Double], _ b: [Double]) -> [Double] { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
    // World axes as ARKit has them: x and z on the plan, y up. The camera looks along its own -z.
    let back = unit([from.0 - to.0, from.2 - to.2, from.1 - to.1])
    let right = unit(cross([0, 1, 0], back))
    let up = cross(back, right)
    var shot = ScannedPicture(place: SIMD3(from.0, from.2, from.1), right: SIMD3(right[0], right[1], right[2]), up: SIMD3(up[0], up[1], up[2]), back: SIMD3(back[0], back[1], back[2]),
                              focal: 110, middle: SIMD2(80, 60), width: 160, height: 120, pixels: [])
    for v in 0..<120 {
        for u in 0..<160 {
            let (a, b) = ((Double(u) + 0.5 - 80) / 110, -(Double(v) + 0.5 - 60) / 110)
            let ray = SIMD3(a * right[0] + b * up[0] - back[0], a * right[1] + b * up[1] - back[1], a * right[2] + b * up[2] - back[2])
            let hit = blocks.compactMap { block, colour in block.hit(from: shot.place, along: ray).map { ($0, colour) } }.min { $0.0 < $1.0 }
            let colour = hit?.1 ?? white
            shot.pixels += [UInt8(colour.0), UInt8(colour.1), UInt8(colour.2)]
        }
    }
    return shot
}
private func channels(_ hex: String?) -> [Int] {
    guard let hex, hex.count == 7, let value = Int(hex.dropFirst(), radix: 16) else { return [] }
    return [value >> 16, value >> 8 & 255, value & 255]
}
private func close(_ hex: String?, _ colour: Rgb) -> Bool {
    let seen = channels(hex)
    return seen.count == 3 && zip(seen, [colour.0, colour.1, colour.2]).allSatisfy { abs($0 - $1) < 8 }
}

@Test func aBlackCupboardIsBlack() {
    let cupboard = object("storage", x: 2, y: 0.3, height: 2)
    let shots = [picture(from: (2, 3, 1.5), to: (2, 0, 1), of: [(cupboard, black)]), picture(from: (3.5, 2, 1.5), to: (2, 0, 1), of: [(cupboard, black)])]
    #expect(close(ObjectColor.hex(of: cupboard, among: [cupboard], in: shots), black))
}

@Test func aTurnedOneToo() {
    let cupboard = object("storage", x: 2, y: 1, angle: 35)
    #expect(close(ObjectColor.hex(of: cupboard, among: [cupboard], in: [picture(from: (3, 3, 1.5), to: (2, 1, 0.6), of: [(cupboard, red)])]), red))
}

@Test func whatStandsInFrontDoesNotGiveItsColour() {
    let cupboard = object("storage", x: 2, y: 0.3, height: 1.8)
    let sofa = object("sofa", x: 2, y: 1.4, width: 2, depth: 0.9, height: 0.9)
    let both = [(cupboard, black), (sofa, red)]
    let shots = [picture(from: (2, 3.2, 1.5), to: (2, 0, 0.8), of: both)]
    #expect(close(ObjectColor.hex(of: cupboard, among: [cupboard, sofa], in: shots), black))
    #expect(close(ObjectColor.hex(of: sofa, among: [cupboard, sofa], in: shots), red))
}

@Test func aTableHasTheColourOfItsTopNotOfTheFloorUnderIt() {
    let table = object("table", x: 2, y: 2, width: 1.6, depth: 0.9, height: 0.75)
    let top = object("table", x: 2, y: 2, width: 1.6, depth: 0.9, height: 0.05, bottom: 0.7)
    #expect(close(ObjectColor.hex(of: table, among: [table], in: [picture(from: (2, 4, 1.6), to: (2, 2, 0.7), of: [(top, red)])]), red))
}

@Test func notSeenIsNoColour() {
    let cupboard = object("storage", x: 2, y: 0.3)
    #expect(ObjectColor.hex(of: cupboard, among: [cupboard], in: []) == nil)
    #expect(ObjectColor.hex(of: cupboard, among: [cupboard], in: [picture(from: (2, 2, 1.5), to: (2, 5, 1.5), of: [(cupboard, black)])]) == nil)
}

@Test func theWebsiteGetsTheColour() throws {
    var room = ScannedRoom(walls: [])
    room.objects = [object("storage", x: 2, y: 1)]
    room.objects[0].color = "#222124"
    let kept = try JSONDecoder().decode(ScannedRoom.self, from: JSONEncoder().encode(room))
    #expect(kept.objects[0].color == "#222124")
    // A scan that was saved before has no colours.
    let old = #"{"kind":"bed","form":"","middle":{"x":1,"y":1},"angle":0,"width":1,"depth":2,"height":0.5,"bottom":0}"#
    #expect(try JSONDecoder().decode(ScannedObject.self, from: Data(old.utf8)).color == nil)
}

@Test func aWholeRoomInTheCoordinatesOfTheCamera() {
    let cupboard = object("storage", x: 2, y: 0.3, height: 2)
    let table = object("table", x: 4, y: 0.6, width: 1, depth: 0.8, height: 0.75)
    var shot = picture(from: (3, 3.5, 1.7), to: (3, 0, 0.8), of: [(cupboard, black), (table, red)])
    shot.place.y -= 1.4 // the camera starts counting where the iPhone was, not at the floor
    var room = ScannedRoom(walls: [], objects: [cupboard, table])
    room.color(from: [shot], floor: -1.4)
    #expect(close(room.objects[0].color, black))
    #expect(close(room.objects[1].color, red))
}
