import ARKit
import RoomPlan
import simd
import SwiftUI

/// Apple's own scan screen, with a button to finish and one to stop.
struct ScanView: View {
    let camera: ScanCamera
    let done: (Result<ScannedRoom, Error>) -> Void
    let cancel: () -> Void
    @State private var finishing = false

    var body: some View {
        RoomCapture(camera: camera, finishing: finishing, done: done)
            .ignoresSafeArea()
            .overlay(alignment: .top) {
                HStack {
                    Button("Stop", action: cancel).buttonStyle(.bordered)
                    Spacer()
                    Button("Klaar") { finishing = true }.buttonStyle(.borderedProminent).disabled(finishing)
                }
                .padding()
            }
            .overlay { if finishing { ProgressView("Maten berekenen…").padding(24).background(.regularMaterial, in: .rect(cornerRadius: 16)) } }
            .onAppear { UIApplication.shared.isIdleTimerDisabled = true }
            .onDisappear { UIApplication.shared.isIdleTimerDisabled = false }
    }
}

private struct RoomCapture: UIViewRepresentable {
    let camera: ScanCamera
    let finishing: Bool
    let done: (Result<ScannedRoom, Error>) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(camera: camera, done: done) }

    func makeUIView(context: Context) -> RoomCaptureView {
        // Our own camera session, so we can also read the raw surface the LiDAR measures (RoomMesh).
        let session = context.coordinator.session
        session.run(RoomMesh.configuration)
        let view = RoomCaptureView(frame: .zero, arSession: session)
        view.delegate = context.coordinator
        view.captureSession.run(configuration: RoomCaptureSession.Configuration())
        context.coordinator.pictures.start(session)
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak coordinator = context.coordinator] in
            guard let coordinator, !coordinator.stopped, coordinator.done != nil else { return }
            RoomMesh.keepOn(coordinator.session)
        }
        return view
    }

    func updateUIView(_ view: RoomCaptureView, context: Context) {
        guard finishing, !context.coordinator.stopped else { return }
        context.coordinator.stopped = true
        context.coordinator.pictures.stop()
        context.coordinator.patches = RoomMesh.patches(in: context.coordinator.session)
        // The camera goes on: a second scan can follow in the same coordinates.
        view.captureSession.stop(pauseARSession: false)
    }

    static func dismantleUIView(_ view: RoomCaptureView, coordinator: Coordinator) {
        coordinator.done = nil
        coordinator.pictures.stop()
        view.delegate = nil
        if !coordinator.stopped { view.captureSession.stop() }
    }

    /// RoomCaptureViewDelegate asks for NSCoding; nothing is ever stored.
    @objc(HuboScanCoordinator)
    final class Coordinator: NSObject, RoomCaptureViewDelegate {
        var done: ((Result<ScannedRoom, Error>) -> Void)?
        var stopped = false
        let camera: ScanCamera
        let session: ARSession
        var patches: [ScannedPatch] = []
        let pictures: ScanPictures

        @MainActor init(camera: ScanCamera, done: @escaping (Result<ScannedRoom, Error>) -> Void) {
            (self.camera, session, self.done, pictures) = (camera, camera.session, done, ScanPictures())
        }
        required init?(coder: NSCoder) { nil }
        func encode(with coder: NSCoder) {}

        func captureView(shouldPresent roomDataForProcessing: CapturedRoomData, error: Error?) -> Bool {
            if let error { finish(.failure(error)) }
            return error == nil
        }

        func captureView(didPresent processedResult: CapturedRoom, error: Error?) {
            if let error { return finish(.failure(error)) }
            let floor = ScannedRoom.floorLevel(of: processedResult)
            DispatchQueue.main.async {
                self.camera.floor = floor
                let (room, pictures) = (ScannedRoom(processedResult, patches: self.patches), self.pictures.taken)
                // Looking for the colours takes a moment: not on the main thread, or the spinner stands still.
                DispatchQueue.global(qos: .userInitiated).async {
                    var colored = room
                    colored.color(from: pictures, floor: floor)
                    self.finish(.success(colored))
                }
            }
        }

        private func finish(_ result: Result<ScannedRoom, Error>) {
            DispatchQueue.main.async {
                self.done?(result)
                self.done = nil
            }
        }
    }
}

// Seen from above, x goes right and z goes down. Everything the scan finds stands along its own x axis.
private extension simd_float4x4 {
    func spot(_ x: Float = 0, _ y: Float = 0, _ z: Float = 0) -> Point {
        let place = self * SIMD4<Float>(x, y, z, 1)
        return Point(x: Double(place.x), y: Double(place.z))
    }

    /// How upright it stands: 1 for a normal wall, less for a slope.
    var upright: Double { Double(columns.1.y) }
    var middleHeight: Double { Double(columns.3.y) }
    var angle: Double { atan2(Double(columns.0.z), Double(columns.0.x)) * 180 / .pi }
}

extension ScannedRoom {
    private static func foot(_ wall: CapturedRoom.Surface) -> Double {
        wall.transform.middleHeight - Double(wall.dimensions.y) / 2 * wall.transform.upright
    }
    static func floorLevel(of room: CapturedRoom) -> Double { HuboScan.floorLevel(feet: room.walls.map(foot)) }

    init(_ room: CapturedRoom, patches: [ScannedPatch]) {
        let floor = Self.floorLevel(of: room)
        // The walls of an extra floor above are not the outline of the room.
        let walls = room.walls.filter { Self.foot($0) < floor + 1.2 }
        // Without the mesh the slopes that Apple found as a leaning wall still tell something about the roof.
        let seen = patches.isEmpty ? walls.flatMap(\.slope) : patches
        func opening(_ kind: ScannedOpening.Kind) -> (CapturedRoom.Surface) -> ScannedOpening {
            { surface in
                let (middle, half) = (surface.transform.middleHeight - floor, Double(surface.dimensions.y) / 2)
                return ScannedOpening(kind: kind, middle: surface.transform.spot(), width: Double(surface.dimensions.x), bottom: middle - half, top: middle + half)
            }
        }
        self.init(
            walls: walls.map(ScannedWall.init),
            openings: room.doors.map(opening(.door)) + room.windows.map(opening(.window)) + room.openings.map(opening(.opening)),
            objects: room.objects.map { ScannedObject($0, floor: floor) },
            patches: seen.map { var patch = $0; patch.height -= floor; return patch },
            floor: room.floors.max { $0.dimensions.x * $0.dimensions.y < $1.dimensions.x * $1.dimensions.y }?.corners(near: walls) ?? []
        )
    }
}

private extension ScannedWall {
    init(_ surface: CapturedRoom.Surface) {
        let half = surface.dimensions.x / 2
        // A leaning wall stands where it meets the floor, not where its middle hangs.
        let foot = surface.leans ? -surface.dimensions.y / 2 : 0
        self.init(start: surface.transform.spot(-half, foot), end: surface.transform.spot(half, foot), height: Double(surface.dimensions.y) * (surface.leans ? surface.transform.upright : 1))
    }
}

private extension CapturedRoom.Surface {
    var leans: Bool { transform.upright < cos(10 * .pi / 180) }

    /// A leaning wall as patches of a roof.
    var slope: [ScannedPatch] {
        guard leans else { return [] }
        let up = -sqrt(max(0, 1 - transform.upright * transform.upright))
        return stride(from: -dimensions.x / 2, through: dimensions.x / 2, by: 0.07).flatMap { x in
            stride(from: -dimensions.y / 2, through: dimensions.y / 2, by: 0.07).map { y in
                ScannedPatch(middle: transform.spot(x, y), height: transform.middleHeight + Double(y) * transform.upright, up: up)
            }
        }
    }

    /// The corners of a floor. Apple does not say whether they are places in the room or on the surface itself, so
    /// take the reading that lies closest to the walls.
    func corners(near walls: [CapturedRoom.Surface]) -> [Point] {
        let readings = [polygonCorners.map { transform.spot($0.x, $0.y, $0.z) }, polygonCorners.map { Point(x: Double($0.x), y: Double($0.z)) }]
        let ends = walls.map(ScannedWall.init).flatMap { [$0.start, $0.end] }
        let distance = { (corners: [Point]) in ends.reduce(0) { sum, end in sum + (corners.map { $0.distance(to: end) }.min() ?? .infinity) } }
        return distance(readings[0]) <= distance(readings[1]) ? readings[0] : readings[1]
    }
}

private extension ScannedObject {
    init(_ object: CapturedRoom.Object, floor: Double) {
        let size = object.dimensions
        self.init(
            kind: Self.name(of: object.category), form: Self.form(of: object), middle: object.transform.spot(), angle: object.transform.angle,
            width: Double(size.x), depth: Double(size.z), height: Double(size.y), bottom: object.transform.middleHeight - Double(size.y) / 2 - floor
        )
    }

    /// The names the website knows (src/js/room-scanned.js); something new becomes a plain block there.
    static func name(of category: CapturedRoom.Object.Category) -> String {
        switch category {
        case .storage: "storage"
        case .refrigerator: "refrigerator"
        case .stove: "stove"
        case .bed: "bed"
        case .sink: "sink"
        case .washerDryer: "washerDryer"
        case .toilet: "toilet"
        case .bathtub: "bathtub"
        case .oven: "oven"
        case .dishwasher: "dishwasher"
        case .table: "table"
        case .sofa: "sofa"
        case .chair: "chair"
        case .fireplace: "fireplace"
        case .television: "television"
        case .stairs: "stairs"
        @unknown default: "other"
        }
    }

    /// What Apple saw of the form: an L-shaped sofa, a round table, an office chair, open shelves.
    static func form(of object: CapturedRoom.Object) -> String {
        for attribute in object.attributes {
            switch attribute {
            case let sofa as SofaType where sofa != .unidentified && sofa != .rectangular: return sofa.rawValue
            case let table as TableType where table == .coffee: return table.rawValue
            case let shape as TableShapeType where shape == .circularElliptic: return shape.rawValue
            case let chair as ChairType where chair == .stool || chair == .swivel: return chair.rawValue
            case let storage as StorageType where storage == .shelf: return storage.rawValue
            default: continue
            }
        }
        return ""
    }
}
