import ARKit
import UIKit

/// The camera session of one visit to the scanner. It keeps running after a scan, so a second scan of the roof or the
/// extra floor gets the same coordinates and fits exactly onto the first (feedback Ilian, 24 Dec).
@MainActor final class ScanCamera: ObservableObject {
    private(set) var session = ARSession()
    /// The height of the floor in the coordinates of the camera, from the first scan.
    var floor: Double?
    /// False once the camera was away: then it no longer knows for sure where the first scan was.
    @Published private(set) var knowsThePlace = false
    private var watcher: NSObjectProtocol?

    init() {
        watcher = NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.knowsThePlace = false }
        }
    }

    deinit { watcher.map(NotificationCenter.default.removeObserver) }

    func startOver() {
        session.pause()
        session = ARSession()
        floor = nil
        knowsThePlace = true
    }

    func stop() {
        session.pause()
        knowsThePlace = false
    }
}
