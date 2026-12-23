import RoomPlan
import SwiftUI

/// From "Scan mijn kamer" on the website to the sizes of the room, and back.
struct ScanFlow: View {
    enum Screen {
        case start
        case scanning
        case result([ScannedWall], isExample: Bool)
    }

    let finish: (RoomShape?) -> Void
    @State private var screen = Screen.start
    @State private var problem: String?

    var body: some View {
        switch screen {
        case .start:
            StartView(problem: problem, scan: scan, showExample: { screen = .result(ExampleRoom.walls, isExample: true) }, close: { finish(nil) })
        case .scanning:
            ScanView { result in
                switch result {
                case .success(let walls): screen = .result(walls, isExample: false)
                case .failure(let error):
                    problem = "De scan is gestopt: \(error.localizedDescription)"
                    screen = .start
                }
            } cancel: { screen = .start }
        case .result(let walls, let isExample):
            ResultView(walls: walls, isExample: isExample, use: finish, again: RoomCaptureSession.isSupported ? scan : nil, close: { finish(nil) })
        }
    }

    private func scan() {
        problem = nil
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
            Text("Loop rustig langs alle muren en richt je iPhone op de hoeken, van vloer tot plafond. Daarna zie je de vorm en de maten.")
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
