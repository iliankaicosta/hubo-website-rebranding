import SwiftUI

@main
struct HuboScanApp: App {
    var body: some Scene {
        WindowGroup { ContentView().tint(.huboBlue).preferredColorScheme(.light) }
    }
}

extension Color {
    // Brandbook: blue #263573 and red #E61F3B.
    static let huboBlue = Color(red: 0x26 / 255, green: 0x35 / 255, blue: 0x73 / 255)
    static let huboRed = Color(red: 0xE6 / 255, green: 0x1F / 255, blue: 0x3B / 255)
}
