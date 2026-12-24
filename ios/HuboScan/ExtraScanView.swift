import ARKit
import Combine
import RealityKit
import SwiftUI

/// The second scan, for the roof and an extra floor. Apple's room scanner loses the way there: it only knows upright
/// walls. This one shows the raw surface the LiDAR measures, so you see at once what was caught (feedback Ilian, 24 Dec).
struct ExtraScanView: View {
    @ObservedObject var camera: ScanCamera
    let done: ([ScannedPatch]) -> Void
    let cancel: () -> Void
    /// The app was away, so the camera no longer knows its place.
    let lost: () -> Void
    @State private var isLost = false
    private let clock = Timer.publish(every: 0.5, on: .main, in: .common).autoconnect()

    var body: some View {
        MeshCapture(session: camera.session)
            .ignoresSafeArea()
            .overlay(alignment: .top) {
                HStack {
                    Button("Stop", action: cancel).buttonStyle(.bordered)
                    Spacer()
                    Button("Klaar") { done(RoomMesh.patches(in: camera.session)) }.buttonStyle(.borderedProminent).disabled(isLost)
                }
                .padding()
            }
            .overlay(alignment: .bottom) {
                Text(isLost ? "Even je plaats zoeken. Richt rustig op een stuk van de kamer dat je al scande." : "Richt op het dak, het verdiep, het dakraam en de trap. Wat gekleurd is, is gemeten.")
                    .multilineTextAlignment(.center)
                    .padding(16)
                    .frame(maxWidth: .infinity)
                    .background(.regularMaterial, in: .rect(cornerRadius: 16))
                    .padding()
            }
            .onReceive(clock) { _ in
                if case .normal = camera.session.currentFrame?.camera.trackingState { isLost = false } else { isLost = true }
            }
            .onChange(of: camera.knowsThePlace) { if !camera.knowsThePlace { lost() } }
            .onAppear { UIApplication.shared.isIdleTimerDisabled = true }
            .onDisappear { UIApplication.shared.isIdleTimerDisabled = false }
    }
}

private struct MeshCapture: UIViewRepresentable {
    let session: ARSession

    #if targetEnvironment(simulator)
    func makeUIView(context: Context) -> UIView { UIView() }
    func updateUIView(_ view: UIView, context: Context) {}
    #else
    func makeUIView(context: Context) -> ARView {
        let view = ARView(frame: .zero, cameraMode: .ar, automaticallyConfigureSession: false)
        view.session = session
        view.debugOptions = [.showSceneUnderstanding]
        // Without any reset option the camera goes on from the first scan and keeps what it measured.
        session.run(RoomMesh.configuration)
        return view
    }
    func updateUIView(_ view: ARView, context: Context) {}
    /// The view stops its own camera when it goes; ours has to go on.
    static func dismantleUIView(_ view: ARView, coordinator: ()) { view.session = ARSession() }
    #endif
}
