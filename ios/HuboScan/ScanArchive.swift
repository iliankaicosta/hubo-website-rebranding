import SwiftUI
import UIKit

/// Keeps the last raw scans on this iPhone, so you can still share one while you correct the room (feedback Ilian, 24 Dec).
/// They only leave the phone when you share them.
enum ScanArchive {
    private static let most = 10
    private static let folder = URL.applicationSupportDirectory.appending(path: "Scans", directoryHint: .isDirectory)

    private static func file(_ id: String) -> URL { folder.appending(path: "\(id).json") }

    /// Saves this scan and answers its number; nil when there is no room for it.
    static func keep(_ scan: ScannedRoom) -> String? {
        let id = UUID().uuidString
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            // Not in a backup either: the shape of your home stays on this phone.
            var (own, values) = (folder, URLResourceValues())
            values.isExcludedFromBackup = true
            try own.setResourceValues(values)
            try JSONEncoder().encode(scan).write(to: file(id), options: .atomic)
        } catch { return nil }
        let date = { (url: URL) in (try? url.resourceValues(forKeys: [.creationDateKey]).creationDate) ?? .distantPast }
        let kept = (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: [.creationDateKey])) ?? []
        for old in kept.sorted(by: { date($0) > date($1) }).dropFirst(most) { try? FileManager.default.removeItem(at: old) }
        return id
    }

    /// Opens the share sheet; false when this scan is gone.
    @MainActor static func share(_ id: String, from view: UIView?) -> Bool {
        // The number comes from the website: only a real one may become a file name.
        guard UUID(uuidString: id) != nil, FileManager.default.fileExists(atPath: file(id).path), let view, var top = view.window?.rootViewController else { return false }
        let copy = URL.temporaryDirectory.appending(path: "kamerscan.json")
        try? FileManager.default.removeItem(at: copy)
        guard (try? FileManager.default.copyItem(at: file(id), to: copy)) != nil else { return false }
        while let next = top.presentedViewController { top = next }
        let sheet = UIActivityViewController(activityItems: [copy], applicationActivities: nil)
        sheet.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: copy) }
        // On an iPad the sheet needs a place to point at.
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 80, width: 1, height: 1)
        top.present(sheet, animated: true)
        return true
    }
}
