import RoomPlan
import simd
import SwiftUI

/// Apple's own scan screen, with a button to finish and one to stop.
struct ScanView: View {
    let done: (Result<[ScannedWall], Error>) -> Void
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
    let done: (Result<[ScannedWall], Error>) -> Void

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
        var done: ((Result<[ScannedWall], Error>) -> Void)?
        var stopped = false

        init(done: @escaping (Result<[ScannedWall], Error>) -> Void) { self.done = done }
        required init?(coder: NSCoder) { nil }
        func encode(with coder: NSCoder) {}

        func captureView(shouldPresent roomDataForProcessing: CapturedRoomData, error: Error?) -> Bool {
            if let error { finish(.failure(error)) }
            return error == nil
        }

        func captureView(didPresent processedResult: CapturedRoom, error: Error?) {
            if let error { finish(.failure(error)) } else { finish(.success(processedResult.walls.map(ScannedWall.init))) }
        }

        private func finish(_ result: Result<[ScannedWall], Error>) {
            DispatchQueue.main.async {
                self.done?(result)
                self.done = nil
            }
        }
    }
}

extension ScannedWall {
    /// A wall runs along its own x axis. Seen from above, x goes right and z goes down.
    init(_ surface: CapturedRoom.Surface) {
        let half = surface.dimensions.x / 2
        func spot(_ x: Float) -> Point {
            let place = surface.transform * SIMD4<Float>(x, 0, 0, 1)
            return Point(x: Double(place.x), y: Double(place.z))
        }
        self.init(start: spot(-half), end: spot(half), height: Double(surface.dimensions.y))
    }
}
