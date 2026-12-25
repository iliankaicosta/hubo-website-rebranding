import SwiftUI

struct ResultView: View {
    let scan: ScannedRoom
    let room: RoomShape?
    let isExample: Bool
    let notice: String?
    let use: (RoomShape) -> Void
    /// A second scan of the roof or the extra floor; nil when the camera no longer knows its place.
    let extend: (() -> Void)?
    let again: (() -> Void)?
    let close: () -> Void
    /// What to do after "yes": both throw this scan away, so one wrong tap is never enough (feedback Ilian, 24 Dec).
    @State private var leaving: Leaving?
    private enum Leaving { case again, close }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                if isExample { Text("Voorbeeld, niet gemeten").font(.subheadline).foregroundStyle(.secondary) }
                if let notice { Text(notice).foregroundStyle(Color.huboRed) }
                if let room { measured(room) } else { unfinished }
                if !isExample { ShareLink("Deel de ruwe scan", item: ScanFile(scan: scan), preview: SharePreview("Ruwe scan van je kamer")) }
                Divider().padding(.top, 24)
                VStack(alignment: .leading, spacing: 20) {
                    if let again { Button("Scan helemaal opnieuw") { if isExample { again() } else { leaving = .again } } }
                    Button("Terug zonder deze maten") { if isExample { close() } else { leaving = .close } }
                }
                .padding(.bottom, 24)
            }
            .padding(24)
        }
        // The two ways forward stay in view, far from the buttons that throw the scan away.
        .safeAreaInset(edge: .bottom) {
            VStack(spacing: 12) {
                if let room {
                    Button { use(room) } label: { Text("Gebruik deze maten").frame(maxWidth: .infinity) }.buttonStyle(.borderedProminent)
                    if let extend { Button(action: extend) { Text("Scan dak of verdiep erbij").frame(maxWidth: .infinity) }.buttonStyle(.bordered) }
                } else if let again {
                    Button(action: again) { Text("Scan opnieuw").frame(maxWidth: .infinity) }.buttonStyle(.borderedProminent)
                }
            }
            .controlSize(.large)
            .padding(.horizontal, 24)
            .padding(.vertical, 12)
            .background(.bar)
        }
        .alert("Deze scan weggooien?", isPresented: Binding { leaving != nil } set: { if !$0 { leaving = nil } }, presenting: leaving) { choice in
            Button("Bewaar de scan", role: .cancel) {}
            Button("Gooi weg", role: .destructive) { if choice == .again { again?() } else { close() } }
        } message: { _ in
            Text("Je kunt de kamer ook met de hand aanpassen: kies dan Gebruik deze maten.")
        }
    }

    @ViewBuilder private func measured(_ room: RoomShape) -> some View {
        Text(title(room)).font(.largeTitle.bold()).foregroundStyle(Color.huboBlue)
        if room.hasDoubt { Text("De muren sloten niet overal aan. We hebben ze voor je dichtgetekend\(room.guessed.isEmpty ? "" : " (de stippellijn)"). Opnieuw scannen hoeft niet: je past ze hierna met de hand aan.").foregroundStyle(Color.huboRed) }
        PlanView(lines: room.sides.map { ($0.start, $0.end) }, fill: true, dashed: room.guessed)
        Text("Hierna zie je je kamer in 3D en kun je elke maat, hoek en helling verbeteren.")
        VStack(spacing: 0) {
            row("Vloer", areaText(room.area))
            row(room.roof.isEmpty ? "Hoogte" : "Hoogste punt", metersText(room.height))
            if !room.roof.isEmpty { row("Dakvlakken", "\(room.roof.count)") }
            if let loft = room.loft { row("Extra verdiep op", metersText(loft.height)) }
            if let upstairs = room.upstairs { row("Loopt door voorbij de muur", metersText(min(upstairs.width, upstairs.length))) }
            row("Meubels en toestellen", "\(room.objects.count)")
            row("Deuren en ramen", "\(room.openings.count)")
            if !room.skylights.isEmpty { row("Dakramen", "\(room.skylights.count)") }
            ForEach(room.sides.indices, id: \.self) { row("Muur \($0 + 1)", metersText(room.sides[$0].length)) }
        }
        ShareLink("Deel de maten", item: summary(room))
    }

    @ViewBuilder private var unfinished: some View {
        Text("Nog niet rond").font(.largeTitle.bold()).foregroundStyle(Color.huboBlue)
        Text("Er zijn nog te weinig muren gezien om een kamer te tekenen. Scan opnieuw en loop langs elke hoek. Dit is wat er gevonden is:")
        PlanView(lines: scan.walls.map { ($0.start, $0.end) }, fill: false)
    }

    private func row(_ name: String, _ value: String) -> some View {
        VStack(spacing: 0) {
            HStack {
                Text(name)
                Spacer()
                Text(value).bold().monospacedDigit()
            }
            .padding(.vertical, 12)
            Divider()
        }
        .accessibilityElement(children: .combine)
    }

    private func title(_ room: RoomShape) -> String {
        switch room.kind {
        case .rectangle: "Rechthoekige kamer"
        case .lShape: "L-vormige kamer"
        case .other: "Kamer met \(room.corners.count) hoeken"
        }
    }

    private func summary(_ room: RoomShape) -> String {
        ([title(room), "Vloer: \(areaText(room.area))", "Hoogte: \(metersText(room.height))"]
            + room.sides.enumerated().map { "Muur \($0.offset + 1): \(metersText($0.element.length))" }).joined(separator: "\n")
    }
}

/// The whole scan as a file, to find out why a room came out wrong. It only leaves the phone when you share it.
struct ScanFile: Transferable {
    let scan: ScannedRoom

    static var transferRepresentation: some TransferRepresentation {
        DataRepresentation(exportedContentType: .json) { try JSONEncoder().encode($0.scan) }
            .suggestedFileName("kamerscan.json")
    }
}

/// The floor plan from above, with a number on every wall.
struct PlanView: View {
    let lines: [(Point, Point)]
    let fill: Bool
    var dashed: [Int] = []

    var body: some View {
        Canvas { context, size in
            let points = lines.flatMap { [$0.0, $0.1] }
            guard let left = points.map(\.x).min(), let right = points.map(\.x).max(),
                  let top = points.map(\.y).min(), let bottom = points.map(\.y).max() else { return }
            let margin = 32.0
            let scale = min((size.width - 2 * margin) / max(right - left, 0.1), (size.height - 2 * margin) / max(bottom - top, 0.1))
            let place = { (p: Point) in
                CGPoint(x: size.width / 2 + (p.x - (left + right) / 2) * scale, y: size.height / 2 + (p.y - (top + bottom) / 2) * scale)
            }
            if fill {
                var floor = Path()
                floor.addLines(lines.map { place($0.0) })
                floor.closeSubpath()
                context.fill(floor, with: .color(.huboBlue.opacity(0.1)))
            }
            for (index, line) in lines.enumerated() {
                var wall = Path()
                wall.move(to: place(line.0))
                wall.addLine(to: place(line.1))
                context.stroke(wall, with: .color(dashed.contains(index) ? .huboRed : .huboBlue), style: StrokeStyle(lineWidth: 5, lineCap: .round, dash: dashed.contains(index) ? [2, 10] : []))
            }
            guard fill else { return }
            for (index, line) in lines.enumerated() {
                let middle = place(line.0.middle(to: line.1))
                context.fill(Path(ellipseIn: CGRect(x: middle.x - 13, y: middle.y - 13, width: 26, height: 26)), with: .color(.huboBlue))
                context.draw(Text("\(index + 1)").font(.footnote.bold()).foregroundStyle(.white), at: middle)
            }
        }
        .frame(height: 300)
        .accessibilityLabel("Plattegrond met \(lines.count) muren")
    }
}
