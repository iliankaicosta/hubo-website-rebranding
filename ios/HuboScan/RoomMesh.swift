import ARKit

/// Apple's RoomPlan only gives straight, simplified walls and no ceiling. The LiDAR sees more: this reads the raw
/// surface it measured, so RoomShape can find a sloping roof and an extra floor (feedback Ilian, 24 Dec).
enum RoomMesh {
    static var configuration: ARWorldTrackingConfiguration {
        let configuration = ARWorldTrackingConfiguration()
        configuration.planeDetection = [.horizontal, .vertical]
        if ARWorldTrackingConfiguration.supportsSceneReconstruction(.mesh) { configuration.sceneReconstruction = .mesh }
        return configuration
    }

    /// RoomPlan may start the camera again with its own settings; this switches the mesh back on and keeps the rest.
    static func keepOn(_ session: ARSession) {
        guard ARWorldTrackingConfiguration.supportsSceneReconstruction(.mesh),
              let running = session.configuration as? ARWorldTrackingConfiguration, running.sceneReconstruction.isEmpty else { return }
        running.sceneReconstruction = .mesh
        session.run(running)
    }

    /// The surfaces seen so far, in the coordinates of the scan (heights not yet measured from the floor).
    static func patches(in session: ARSession) -> [ScannedPatch] {
        let anchors = session.currentFrame?.anchors.compactMap { $0 as? ARMeshAnchor } ?? []
        return ScannedPatch.thinned(anchors.flatMap(patches))
    }

    private static func patches(of anchor: ARMeshAnchor) -> [ScannedPatch] {
        let (mesh, place) = (anchor.geometry, anchor.transform)
        guard mesh.faces.indexCountPerPrimitive == 3, mesh.faces.bytesPerIndex == 4 else { return [] }
        let indices = mesh.faces.buffer.contents()
        return (0..<mesh.faces.count).map { face in
            var (middle, normal) = (SIMD3<Float>.zero, SIMD3<Float>.zero)
            for corner in 0..<3 {
                let index = Int(indices.load(fromByteOffset: (face * 3 + corner) * 4, as: UInt32.self))
                middle += read(mesh.vertices, index) / 3
                normal += read(mesh.normals, index)
            }
            let spot = place * SIMD4(middle, 1)
            let direction = place * SIMD4(normal, 0)
            let length = max(simd_length(direction), 1e-6)
            return ScannedPatch(middle: Point(x: Double(spot.x), y: Double(spot.z)), height: Double(spot.y), up: Double(direction.y / length))
        }
    }

    private static func read(_ source: ARGeometrySource, _ index: Int) -> SIMD3<Float> {
        let start = source.buffer.contents().advanced(by: source.offset + index * source.stride)
        return SIMD3(start.load(as: Float.self), start.load(fromByteOffset: 4, as: Float.self), start.load(fromByteOffset: 8, as: Float.self))
    }
}
