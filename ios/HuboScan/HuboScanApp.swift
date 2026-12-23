import SwiftUI

@main
struct HuboScanApp: App {
    @State private var scanner = Scanner()
    @State private var barcodes = BarcodeScanner()

    var body: some Scene {
        WindowGroup {
            WebsiteView(scanner: scanner, barcodes: barcodes)
                .ignoresSafeArea(edges: .bottom)
                .background(.white)
                .fullScreenCover(isPresented: $scanner.isOpen) { ScanFlow(finish: scanner.finish) }
                .sheet(isPresented: $barcodes.isOpen, onDismiss: barcodes.closed) { BarcodeSheet(finish: barcodes.finish) }
                .tint(.huboBlue)
                .preferredColorScheme(.light)
        }
    }
}

/// The website asks for a scan and waits here for the room, or for nil when the visitor stops.
@MainActor @Observable
final class Scanner {
    var isOpen = false
    private var answer: ((RoomShape?) -> Void)?

    func scan(_ answer: @escaping (RoomShape?) -> Void) {
        self.answer?(nil)
        self.answer = answer
        isOpen = true
    }

    func finish(_ room: RoomShape?) {
        isOpen = false
        answer?(room)
        answer = nil
    }
}

extension Color {
    // Brandbook: blue #263573 and red #E61F3B.
    static let huboBlue = Color(red: 0x26 / 255, green: 0x35 / 255, blue: 0x73 / 255)
    static let huboRed = Color(red: 0xE6 / 255, green: 0x1F / 255, blue: 0x3B / 255)
}
