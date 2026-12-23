import Foundation
import Testing
@testable import RoomShape

/// Walls between corners, in meters. `gap` shortens every wall on both ends, as a scan does.
private func walls(_ corners: [(Double, Double)], gap: Double = 0, height: Double = 2.5) -> [ScannedWall] {
    corners.indices.map { i in
        let a = Point(x: corners[i].0, y: corners[i].1)
        let next = corners[(i + 1) % corners.count]
        let b = Point(x: next.0, y: next.1)
        let length = a.distance(to: b)
        let step = Point(x: (b.x - a.x) / length * gap, y: (b.y - a.y) / length * gap)
        return ScannedWall(start: Point(x: a.x + step.x, y: a.y + step.y), end: Point(x: b.x - step.x, y: b.y - step.y), height: height)
    }
}

private func rotated(_ corners: [(Double, Double)], degrees: Double) -> [(Double, Double)] {
    let r = degrees * .pi / 180
    return corners.map { (x, y) in (x * cos(r) - y * sin(r) + 3, x * sin(r) + y * cos(r) - 7) }
}

private func close(_ a: Double, _ b: Double, within tolerance: Double = 0.001) -> Bool { abs(a - b) <= tolerance }

private let rectangle = [(0.0, 0.0), (5.0, 0.0), (5.0, 4.0), (0.0, 4.0)]
/// 5 x 4 m with a corner of 2 x 1.5 m left out: 17 m².
private let lShape = [(0.0, 0.0), (5.0, 0.0), (5.0, 2.5), (3.0, 2.5), (3.0, 4.0), (0.0, 4.0)]

@Test func aRectangleKeepsItsSizes() throws {
    let room = try #require(RoomShape(walls: walls(rectangle)))
    #expect(room.kind == .rectangle)
    #expect(close(room.area, 20))
    #expect(room.sides.map(\.length).sorted().map { ($0 * 100).rounded() } == [400, 400, 500, 500])
    #expect(close(room.height, 2.5))
}

@Test func anLShapeStaysAnLShape() throws {
    let room = try #require(RoomShape(walls: walls(lShape)))
    #expect(room.kind == .lShape)
    #expect(room.corners.count == 6)
    #expect(close(room.area, 17))
}

@Test func theOrderAndDirectionOfTheWallsDoNotMatter() throws {
    var mixed = walls(lShape)
    mixed[1] = ScannedWall(start: mixed[1].end, end: mixed[1].start, height: 2.5)
    mixed[4] = ScannedWall(start: mixed[4].end, end: mixed[4].start, height: 2.5)
    let order = [3, 0, 5, 1, 4, 2]
    let room = try #require(RoomShape(walls: order.map { mixed[$0] }))
    #expect(room.kind == .lShape)
    #expect(close(room.area, 17))
}

@Test func gapsInTheCornersAreClosedOnTheLinesOfTheWalls() throws {
    let room = try #require(RoomShape(walls: walls(lShape, gap: 0.12)))
    #expect(room.corners.count == 6)
    #expect(close(room.area, 17))
}

@Test func theScanDirectionDoesNotTiltThePlan() throws {
    let room = try #require(RoomShape(walls: walls(rotated(lShape, degrees: 37))))
    #expect(close(room.area, 17))
    #expect(close(room.size.width, 5))
    #expect(close(room.size.height, 4))
    #expect(close(room.corners.map(\.x).min()!, 0))
    #expect(close(room.corners.map(\.y).min()!, 0))
}

@Test func theShapeIsTurnedButNeverMirrored() throws {
    func signedArea(_ p: [Point]) -> Double {
        p.indices.reduce(0) { $0 + p[$1].x * p[($1 + 1) % p.count].y - p[($1 + 1) % p.count].x * p[$1].y }
    }
    // An asymmetric room: the order of long and short sides tells it apart from its mirror image.
    let room = try #require(RoomShape(walls: walls(rotated(lShape, degrees: 200))))
    var lengths = room.sides.map { ($0.length * 10).rounded() / 10 }
    if signedArea(room.corners) < 0 { lengths.reverse() }
    let expected = [5, 2.5, 2, 1.5, 3, 4]
    #expect(expected.indices.contains { shift in lengths == Array(expected[shift...] + expected[..<shift]) })
}

@Test func wallOneIsTheLongestWall() throws {
    let room = try #require(RoomShape(walls: walls(lShape, gap: 0.05)))
    #expect(close(room.sides[0].length, 5))
}

@Test func aSlantedWallIsAllowed() throws {
    let room = try #require(RoomShape(walls: walls([(0, 0), (5, 0), (5, 3), (4, 4), (0, 4)], gap: 0.05)))
    #expect(room.kind == .other)
    #expect(close(room.area, 19.5))
}

@Test func aLooseWallInTheMiddleIsLeftOut() throws {
    let loose = ScannedWall(start: Point(x: 2, y: 1.5), end: Point(x: 2.8, y: 1.5), height: 2.5)
    let room = try #require(RoomShape(walls: walls(rectangle, gap: 0.05) + [loose]))
    #expect(room.corners.count == 4)
    #expect(close(room.area, 20))
}

@Test func aWallScannedInTwoPiecesIsOneSide() throws {
    var pieces = walls(rectangle)
    pieces[0] = ScannedWall(start: Point(x: 0, y: 0), end: Point(x: 2, y: 0.01), height: 2.5)
    pieces.append(ScannedWall(start: Point(x: 2.1, y: 0), end: Point(x: 5, y: 0), height: 2.5))
    let room = try #require(RoomShape(walls: pieces))
    #expect(room.kind == .rectangle)
    #expect(close(room.area, 20, within: 0.1))
}

@Test func aMissedShortWallGivesAWarning() throws {
    // A jump of 0.5 m that the scan did not see: the shape closes, but it is not to be trusted.
    var missed = walls([(0, 0), (5, 0), (5, 4), (2, 4), (2, 3.5), (0, 3.5)])
    missed.remove(at: 3)
    #expect(try #require(RoomShape(walls: missed)).hasDoubt)
    #expect(try #require(RoomShape(walls: walls(lShape, gap: 0.12))).hasDoubt == false)
}

@Test func anUnfinishedScanGivesNoRoom() {
    #expect(RoomShape(walls: []) == nil)
    #expect(RoomShape(walls: Array(walls(rectangle).prefix(3))) == nil)
    #expect(RoomShape(walls: Array(walls(lShape).prefix(4))) == nil)
}

@Test func sizesAreWrittenTheBelgianWay() {
    #expect(metersText(4.256) == "4,26 m")
    #expect(areaText(17) == "17,0 m²")
}

@Test func theWebsiteGetsPlainNumbersInMeters() throws {
    let answer = try #require(RoomShape(walls: walls(rotated(lShape, degrees: 37), gap: 0.05))).forWebsite
    #expect(close(answer["width"] as! Double, 5))
    #expect(close(answer["length"] as! Double, 4))
    #expect(close(answer["wall"] as! Double, 5))
    #expect(close(answer["height"] as! Double, 2.5))
    #expect(close(answer["area"] as! Double, 17))
    #expect(answer["rectangle"] as! Bool == false)
}
