import ARKit

/// Small pictures of the room, taken while you scan, to find the colour of each piece of furniture (ObjectColor).
/// They stay in memory until the scan is done and never leave the iPhone.
@MainActor final class ScanPictures {
    private(set) var taken: [ScannedPicture] = []
    private weak var session: ARSession?
    private var timer: Timer?
    private static let width = 160
    private static let most = 300

    func start(_ session: ARSession) {
        self.session = session
        taken = []
        timer = Timer.scheduledTimer(withTimeInterval: 0.35, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated { self?.take() }
        }
    }

    func stop() {
        timer?.invalidate()
        timer = nil
    }

    private func take() {
        // A fast moving or lost camera gives a blurred picture or a wrong place.
        guard let frame = session?.currentFrame, case .normal = frame.camera.trackingState else { return }
        let place = frame.camera.transform
        let (position, back) = (Self.axis(place.columns.3), Self.axis(place.columns.2))
        if let last = taken.last {
            let moved = simd_length(position - last.place)
            if moved < 0.15, (back * last.back).sum() > 0.98 { return }
        }
        guard let picture = Self.small(frame.capturedImage, camera: frame.camera, position: position, back: back) else { return }
        taken.append(picture)
        // A long scan: keep every second one, so all of the room stays in it.
        if taken.count > Self.most { taken = taken.enumerated().filter { $0.offset % 2 == 0 }.map(\.element) }
    }

    private static func axis(_ v: SIMD4<Float>) -> SIMD3<Double> { SIMD3(Double(v.x), Double(v.y), Double(v.z)) }

    /// The camera gives brightness and two colour differences apart (YCbCr, full range); this reads one pixel in every block.
    private static func small(_ image: CVPixelBuffer, camera: ARCamera, position: SIMD3<Double>, back: SIMD3<Double>) -> ScannedPicture? {
        guard CVPixelBufferGetPixelFormatType(image) == kCVPixelFormatType_420YpCbCr8BiPlanarFullRange,
              CVPixelBufferLockBaseAddress(image, .readOnly) == kCVReturnSuccess else { return nil }
        defer { CVPixelBufferUnlockBaseAddress(image, .readOnly) }
        guard let light = CVPixelBufferGetBaseAddressOfPlane(image, 0)?.assumingMemoryBound(to: UInt8.self),
              let tint = CVPixelBufferGetBaseAddressOfPlane(image, 1)?.assumingMemoryBound(to: UInt8.self) else { return nil }
        let step = CVPixelBufferGetWidth(image) / width
        guard step > 0 else { return nil }
        let height = CVPixelBufferGetHeight(image) / step
        let (lightRow, tintRow) = (CVPixelBufferGetBytesPerRowOfPlane(image, 0), CVPixelBufferGetBytesPerRowOfPlane(image, 1))
        var pixels: [UInt8] = []
        pixels.reserveCapacity(width * height * 3)
        for v in 0..<height {
            for u in 0..<width {
                let (x, y) = (u * step + step / 2, v * step + step / 2)
                let l = Double(light[y * lightRow + x])
                let spot = (y / 2) * tintRow + (x / 2) * 2
                let (cb, cr) = (Double(tint[spot]) - 128, Double(tint[spot + 1]) - 128)
                for value in [l + 1.402 * cr, l - 0.344136 * cb - 0.714136 * cr, l + 1.772 * cb] { pixels.append(UInt8(max(0, min(255, value)))) }
            }
        }
        let (lens, scale) = (camera.intrinsics, 1 / Double(step))
        return ScannedPicture(
            place: position, right: axis(camera.transform.columns.0), up: axis(camera.transform.columns.1), back: back,
            focal: Double(lens.columns.0.x) * scale, middle: SIMD2(Double(lens.columns.2.x) * scale, Double(lens.columns.2.y) * scale),
            width: width, height: height, pixels: pixels
        )
    }
}
