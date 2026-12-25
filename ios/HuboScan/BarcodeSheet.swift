import AVFoundation
import SwiftUI
import VisionKit

/// The website asks for a barcode and waits here for its number, or for nil when the visitor closes the camera.
@MainActor @Observable
final class BarcodeScanner {
    struct Problem: Error { let text: String }
    typealias Answer = (Result<String?, Problem>) -> Void

    var isOpen = false
    private var answer: Answer?
    private var turn = 0

    func scan(_ answer: @escaping Answer) {
        finish(.success(nil))
        turn += 1
        let turn = turn
        guard DataScannerViewController.isSupported else {
            return answer(.failure(Problem(text: "Dit toestel kan geen barcodes scannen.")))
        }
        self.answer = answer
        Task {
            let allowed = await AVCaptureDevice.requestAccess(for: .video)
            guard turn == self.turn else { return } // a newer question took over
            guard allowed else {
                return finish(.failure(Problem(text: "Geef HUBO toegang tot de camera bij Instellingen > Apps > HUBO.")))
            }
            isOpen = true
        }
    }

    /// The sheet is gone. Not when a next scan already opened it again.
    func closed() {
        if !isOpen { finish(.success(nil)) }
    }

    func finish(_ result: Result<String?, Problem>) {
        isOpen = false
        let answer = answer
        self.answer = nil
        answer?(result)
    }
}

struct BarcodeSheet: View {
    let finish: (Result<String?, BarcodeScanner.Problem>) -> Void

    var body: some View {
        BarcodeCamera(found: finish)
            .ignoresSafeArea()
            .overlay(alignment: .top) {
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Richt op de zwarte streepjes").font(.headline)
                        Text("Ze staan meestal op de achterkant of onderkant. Scannen gaat vanzelf.").font(.subheadline)
                    }
                    Spacer()
                    Button("Annuleer") { finish(.success(nil)) }
                }
                .padding(16)
                .background(.white)
            }
    }
}

/// Apple's own barcode reader. It works without internet.
private struct BarcodeCamera: UIViewControllerRepresentable {
    let found: (Result<String?, BarcodeScanner.Problem>) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(found: found) }

    func makeUIViewController(context: Context) -> DataScannerViewController {
        let camera = DataScannerViewController(
            recognizedDataTypes: [.barcode(symbologies: [.ean13, .ean8])],
            qualityLevel: .balanced,
            recognizesMultipleItems: false,
            isGuidanceEnabled: false,
            isHighlightingEnabled: true
        )
        camera.delegate = context.coordinator
        return camera
    }

    func updateUIViewController(_ camera: DataScannerViewController, context: Context) {
        guard !camera.isScanning else { return }
        do { try camera.startScanning() } catch { context.coordinator.fail() }
    }

    static func dismantleUIViewController(_ camera: DataScannerViewController, coordinator: Coordinator) {
        camera.stopScanning()
    }

    @MainActor
    final class Coordinator: NSObject, DataScannerViewControllerDelegate {
        private var found: ((Result<String?, BarcodeScanner.Problem>) -> Void)?
        init(found: @escaping (Result<String?, BarcodeScanner.Problem>) -> Void) { self.found = found }

        /// After this turn of the screen: closing the sheet while it is being drawn is not allowed.
        func fail() {
            Task {
                found?(.failure(.init(text: "Scannen met de camera lukt niet.")))
                found = nil
            }
        }

        func dataScanner(_ camera: DataScannerViewController, becameUnavailableWithError error: DataScannerViewController.ScanningUnavailable) { fail() }

        func dataScanner(_ camera: DataScannerViewController, didAdd items: [RecognizedItem], allItems: [RecognizedItem]) {
            for case .barcode(let barcode) in items {
                guard let code = barcode.payloadStringValue, let found else { continue }
                self.found = nil
                UINotificationFeedbackGenerator().notificationOccurred(.success)
                return found(.success(code))
            }
        }
    }
}
