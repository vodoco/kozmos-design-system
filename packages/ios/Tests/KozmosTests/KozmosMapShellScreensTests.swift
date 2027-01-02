#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// Where the sheet, the turn and the logo stand on each screen (decisions 336,
/// 337 and 349), held to the one table the web, iPhone and Android share:
/// `scripts/component-looks/screens.json`. Each row is a laid-out shell with
/// each thing read where it is, whatever the width class says.
final class KozmosMapShellScreensTests: XCTestCase {
    private struct Table: Decodable {
        struct Across: Decodable { let start: CGFloat, width: CGFloat }
        struct Row: Decodable {
            let name: String, width: CGFloat, height: CGFloat, screen: String, sheet: Across, turn: Across, logo: CGFloat
        }
        let screens: [Row]
    }

    private static func rows() throws -> [Table.Row] {
        let file = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
            .appendingPathComponent("../../../../scripts/component-looks/screens.json")
        return try JSONDecoder().decode(Table.self, from: Data(contentsOf: file)).screens
    }

    @MainActor func testTheSheetTheTurnAndTheLogoStandWhereTheTableSays() async throws {
        let rows = try Self.rows()
        XCTAssertGreaterThanOrEqual(rows.count, 19)
        for row in rows {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                for sizeClass in [UserInterfaceSizeClass.compact, .regular] {
                    let read = try await host(CGSize(width: row.width, height: row.height), direction: direction, sizeClass: sizeClass)
                    let state = "\(row.name), \(Int(row.width)) by \(Int(row.height)), \(direction), \(sizeClass)"
                    func expect(_ frame: CGRect?, _ place: Table.Across, _ what: String) {
                        guard let frame else { return XCTFail("\(state): no \(what)") }
                        let start = direction == .leftToRight ? frame.minX : row.width - frame.maxX
                        XCTAssertEqual(start, place.start, accuracy: 0.5, "\(state): where the \(what) starts")
                        XCTAssertEqual(frame.width, place.width, accuracy: 0.5, "\(state): how wide the \(what) is")
                    }
                    let layout = try XCTUnwrap(read.layout, state)
                    XCTAssertEqual(layout.screen.rawValue, row.screen, state)
                    XCTAssertEqual(layout.presentation, .bottom, state)
                    expect(layout.panelBounds, row.sheet, "sheet the app is told of")
                    expect(read.frames["sheet"], row.sheet, "sheet")
                    expect(read.frames["turn"], row.turn, "turn")
                    expect(read.frames["logo"].map { CGRect(x: $0.midX, y: 0, width: 0, height: 0) }, .init(start: row.logo, width: 0), "logo's middle")
                }
            }
        }
    }

    // MARK: - Fixtures

    private final class Read {
        var frames: [String: CGRect] = [:]
        var layout: KozmosAdaptiveMapLayout?
    }

    private struct Placed: PreferenceKey {
        static var defaultValue: [String: CGRect] = [:]
        static func reduce(value: inout [String: CGRect], nextValue: () -> [String: CGRect]) { value.merge(nextValue()) { $1 } }
    }

    private struct Mark: View {
        let id: String
        var body: some View {
            GeometryReader { Color.clear.preference(key: Placed.self, value: [id: $0.frame(in: .global)]) }
        }
    }

    private final class Window: UIWindow { override var safeAreaInsets: UIEdgeInsets { .zero } }

    @MainActor private func host(_ size: CGSize, direction: LayoutDirection, sizeClass: UserInterfaceSizeClass) async throws -> Read {
        let read = Read()
        let shell = KozmosAdaptiveMapShell(
            panelDetents: [.content], attribution: AnyView(Color.clear.frame(width: 98, height: 34).background(Mark(id: "logo"))),
            onLayoutChange: { read.layout = $0 },
            controlsBottomStart: { Color.clear.frame(width: 48, height: 48) }, controlsBottomEnd: { Color.clear.frame(width: 48, height: 48) },
            map: { Color.clear }, mapStatusContent: { EmptyView() }, controls: { EmptyView() },
            topBar: {
                KozmosManoeuvreCard(type: .left, instruction: "Turn left", isExpanded: false, onToggle: {}, itinerary: { EmptyView() })
                    .background(Mark(id: "turn"))
            },
            panel: { Color.clear.frame(height: 120).background(Mark(id: "sheet")) })
            .environment(\.horizontalSizeClass, sizeClass).environment(\.layoutDirection, direction)
            .onPreferenceChange(Placed.self) { read.frames = $0 }
        let window = Window(frame: CGRect(origin: .zero, size: size))
        window.rootViewController = UIHostingController(rootView: shell)
        window.makeKeyAndVisible()
        try await Task.sleep(nanoseconds: 250_000_000)
        window.isHidden = true
        return read
    }
}
#endif
