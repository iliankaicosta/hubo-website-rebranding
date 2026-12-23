// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "RoomShape",
    targets: [
        .target(name: "RoomShape"),
        .testTarget(name: "RoomShapeTests", dependencies: ["RoomShape"]),
    ]
)
