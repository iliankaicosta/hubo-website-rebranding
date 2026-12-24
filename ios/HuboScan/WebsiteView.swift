import SwiftUI
import UniformTypeIdentifiers
import WebKit

/// The whole website (the src folder, copied into the app), so the demo also runs without internet.
struct WebsiteView: UIViewRepresentable {
    static let home = URL(string: "hubo://site/index.html")!
    let scanner: Scanner
    let barcodes: BarcodeScanner

    func makeCoordinator() -> Coordinator { Coordinator(scanner: scanner, barcodes: barcodes) }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(SiteFiles(), forURLScheme: "hubo")
        configuration.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "huboScan")
        configuration.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "huboBarcode")
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        view.allowsBackForwardNavigationGestures = true
        view.load(URLRequest(url: Self.home))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply {
        let scanner: Scanner
        let barcodes: BarcodeScanner

        init(scanner: Scanner, barcodes: BarcodeScanner) {
            self.scanner = scanner
            self.barcodes = barcodes
        }

        /// "Scan mijn kamer" in the planner (src/js/room-scan.js) and "Scan dit product" in the store (src/js/barcode-reader.js).
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
            if message.name == "huboBarcode" {
                return barcodes.scan { result in
                    switch result {
                    case .success(let code): replyHandler(code ?? NSNull(), nil)
                    case .failure(let problem): replyHandler(nil, problem.text)
                    }
                }
            }
            // "Deel de ruwe scan" in the editor (src/js/room-scan.js, shareScan).
            if let id = (message.body as? [String: Any])?["share"] as? String { return replyHandler(ScanArchive.share(id, from: message.webView), nil) }
            scanner.scan { room in replyHandler(room?.forWebsite ?? NSNull(), nil) }
        }

        /// Our own pages stay in the app; a map or a phone number opens outside it.
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = action.request.url, action.targetFrame?.isMainFrame != false, !["hubo", "about", "blob"].contains(url.scheme) else { return decisionHandler(.allow) }
            UIApplication.shared.open(url)
            decisionHandler(.cancel)
        }

        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if action.request.url?.scheme == "hubo" { webView.load(action.request) }
            return nil
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
    }
}

/// Answers hubo://site/... with a file from the src folder in the app.
private final class SiteFiles: NSObject, WKURLSchemeHandler {
    private let folder = Bundle.main.bundleURL.appendingPathComponent("src").standardizedFileURL

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return task.didFailWithError(URLError(.badURL)) }
        let file = folder.appendingPathComponent(url.path == "/" ? "index.html" : url.path).standardizedFileURL
        let data = file.path.hasPrefix(folder.path + "/") ? try? Data(contentsOf: file) : nil
        let headers = ["Content-Type": Self.type(of: file), "Content-Length": String(data?.count ?? 0), "Cache-Control": "no-cache"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: headers)!)
        task.didReceive(data ?? Data())
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    private static func type(of file: URL) -> String {
        switch file.pathExtension {
        case "js": "text/javascript; charset=utf-8"
        case "html": "text/html; charset=utf-8"
        case "css": "text/css; charset=utf-8"
        default: UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        }
    }
}
