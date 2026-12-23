import RoomPlan
import simd
import SwiftUI

/// Apple's own scan screen, with a button to finish and one to stop.
struct ScanView: View {
    let done: (Result<ScannedRoom, Error>) -> Void
    let cancel: () -> Void
    @State private var finishing = false

    var body: some View {
        RoomCapture(finishing: finishing, done: done)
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
    let finishing: Bool
    let done: (Result<ScannedRoom, Error>) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(done: done) }

    func makeUIView(context: Context) -> RoomCaptureView {
        let view = RoomCaptureView(frame: .zero)
        view.delegate = context.coordinator
        view.captureSession.run(configuration: RoomCaptureSession.Configuration())
        return view
    }

    func updateUIView(_ view: RoomCaptureView, context: Context) {
        guard finishing, !context.coordinator.stopped else { return }
        context.coordinator.stopped = true
        view.captureSession.stop()
    }

    static func dismantleUIView(_ view: RoomCaptureView, coordinator: Coordinator) {
        coordinator.done = nil
        view.delegate = nil
        if !coordinator.stopped { view.captureSession.stop() }
    }

    /// RoomCaptureViewDelegate asks for NSCoding; nothing is ever stored.
    @objc(HuboScanCoordinator)
    final class Coordinator: NSObject, RoomCaptureViewDelegate {
        var done: ((Result<ScannedRoom, Error>) -> Void)?
        var stopped = false

        init(done: @escaping (Result<ScannedRoom, Error>) -> Void) { self.done = done }
        required init?(coder: NSCoder) { nil }
        func encode(with coder: NSCoder) {}

        func captureView(shouldPresent roomDataForProcessing: CapturedRoomData, error: Error?) -> Bool {
            if let error { finish(.failure(error)) }
            return error == nil
        }

        func captureView(didPresent processedResult: CapturedRoom, error: Error?) {
            if let error { finish(.failure(error)) } else { finish(.success(ScannedRoom(processedResult))) }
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
    func spot(_ x: Float = 0) -> Point {
        let place = self * SIMD4<Float>(x, 0, 0, 1)
        return Point(x: Double(place.x), y: Double(place.z))
    }

    var middleHeight: Double { Double(columns.3.y) }
    var angle: Double { atan2(Double(columns.0.z), Double(columns.0.x)) * 180 / .pi }
}

extension ScannedRoom {
    init(_ room: CapturedRoom) {
        // The floor is where most walls begin.
        let feet = room.walls.map { $0.transform.middleHeight - Double($0.dimensions.y) / 2 }.sorted()
        let floor = feet.isEmpty ? 0 : feet[feet.count / 2]
        func opening(_ kind: ScannedOpening.Kind) -> (CapturedRoom.Surface) -> ScannedOpening {
            { surface in
                let (middle, half) = (surface.transform.middleHeight - floor, Double(surface.dimensions.y) / 2)
                return ScannedOpening(kind: kind, middle: surface.transform.spot(), width: Double(surface.dimensions.x), bottom: middle - half, top: middle + half)
            }
        }
        self.init(
            walls: room.walls.map(ScannedWall.init),
            openings: room.doors.map(opening(.door)) + room.windows.map(opening(.window)) + room.openings.map(opening(.opening)),
            objects: room.objects.map { ScannedObject($0, floor: floor) }
        )
    }
}

private extension ScannedWall {
    init(_ surface: CapturedRoom.Surface) {
        let half = surface.dimensions.x / 2
        self.init(start: surface.transform.spot(-half), end: surface.transform.spot(half), height: Double(surface.dimensions.y))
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
