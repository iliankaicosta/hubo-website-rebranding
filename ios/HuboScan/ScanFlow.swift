import RoomPlan
import SwiftUI

/// From "Scan mijn kamer" on the website to the sizes of the room, and back.
struct ScanFlow: View {
    enum Screen {
        case start
        case scanning
        case adding(ScannedRoom)
        case result(ScannedRoom, RoomShape?, isExample: Bool)
    }

    let finish: (RoomShape?) -> Void
    @StateObject private var camera = ScanCamera()
    @State private var screen = Screen.start
    @State private var problem: String?
    @State private var notice: String?

    var body: some View {
        // In a stack, so the camera only stops when the whole flow closes and not at every next screen.
        ZStack { current }.onDisappear(perform: camera.stop)
    }

    @ViewBuilder private var current: some View {
        switch screen {
        case .start:
            StartView(problem: problem, scan: scan, showExample: { screen = .result(ExampleRoom.scan, RoomShape(ExampleRoom.scan), isExample: true) }, close: { finish(nil) })
        case .scanning:
            ScanView(camera: camera) { result in
                switch result {
                case .success(let scan): screen = .result(scan, RoomShape(scan), isExample: false)
                case .failure(let error):
                    camera.stop()
                    problem = "De scan is gestopt: \(error.localizedDescription)"
                    screen = .start
                }
            } cancel: {
                camera.stop()
                screen = .start
            }
        case .adding(let scan):
            ExtraScanView(camera: camera) { patches in
                let floor = camera.floor ?? 0
                let extra = ScannedRoom(walls: [], patches: patches.map { var patch = $0; patch.height -= floor; return patch })
                let both = scan.merged(with: extra)
                screen = .result(both, RoomShape(both), isExample: false)
            } cancel: {
                screen = .result(scan, RoomShape(scan), isExample: false)
            } lost: {
                notice = "De tweede scan is gestopt omdat je de app even verliet. Je eerste scan is er nog."
                screen = .result(scan, RoomShape(scan), isExample: false)
            }
        case .result(let scan, let room, let isExample):
            ResultView(scan: scan, room: room, isExample: isExample, notice: notice, use: { room in
                var room = room
                if !isExample { room.raw = ScanArchive.keep(scan) }
                finish(room)
            }, extend: !isExample && camera.knowsThePlace ? { screen = .adding(scan) } : nil, again: RoomCaptureSession.isSupported ? self.scan : nil, close: { finish(nil) })
        }
    }

    private func scan() {
        problem = nil
        notice = nil
        camera.startOver()
        screen = .scanning
    }
}

struct StartView: View {
    let problem: String?
    let scan: () -> Void
    let showExample: () -> Void
    let close: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            Button("Terug", action: close)
            Spacer()
            Text("Scan je kamer").font(.largeTitle.bold()).foregroundStyle(Color.huboBlue)
            Text("Loop rustig langs alle muren en richt je iPhone op de hoeken, van vloer tot plafond. Film ook je meubels. Daarna zie je de vorm en de maten.")
            Text("Schuin dak of een extra verdiep? Scan eerst de kamer zelf. Daarna kun je het dak en het verdiep er in een tweede scan bij doen.")
            if let problem { Text(problem).foregroundStyle(Color.huboRed) }
            if !RoomCaptureSession.isSupported {
                Text("Dit toestel heeft geen LiDAR-scanner. Je kunt wel het voorbeeld gebruiken.").foregroundStyle(Color.huboRed)
            }
            Spacer()
            VStack(spacing: 12) {
                Button(action: scan) { Text("Start de scan").frame(maxWidth: .infinity) }
                    .buttonStyle(.borderedProminent)
                    .disabled(!RoomCaptureSession.isSupported)
                Button(action: showExample) { Text("Bekijk een voorbeeld").frame(maxWidth: .infinity) }
                    .buttonStyle(.bordered)
            }
            .controlSize(.large)
        }
        .padding(24)
    }
}
