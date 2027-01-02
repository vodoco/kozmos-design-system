#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// A place's card, a route's setup and its summary at the top of the map
/// shell's panel (decision 316), and the shell itself, held to `places.json`:
/// what `KozmosPlacesTableTests` names as drawn here.
final class KozmosPlacesInPanelTests: XCTestCase {
    private static let phone = CGSize(width: 390, height: 800), tablet = CGSize(width: 1000, height: 700)

    /// A view in a window with no safe area, and what it draws: SwiftUI gives
    /// what is in its scroll view no place that a test can ask for.
    @MainActor private final class Hosted {
        let window: UIWindow
        let host: UIViewController
        let size: CGSize
        let scheme: ColorScheme
        private let words: () -> [DrawnText]
        init(_ view: some View, size: CGSize, direction: LayoutDirection = .leftToRight, scheme: ColorScheme = .light, textSize: DynamicTypeSize = .large) {
            self.size = size
            self.scheme = scheme
            let whole = view.frame(width: size.width, height: size.height).ignoresSafeArea()
                .environment(\.horizontalSizeClass, size.width > 600 ? .regular : .compact).environment(\.layoutDirection, direction)
                .environment(\.colorScheme, scheme).dynamicTypeSize(textSize)
            words = { DrawnTexts.read(whole, width: size.width, height: size.height, at: textSize, settle: 0.6) }
            window = UIWindow(frame: CGRect(origin: .zero, size: size))
            let host = UIHostingController(rootView: whole)
            if #available(iOS 16.4, *) { host.safeAreaRegions = [] }
            self.host = host
            window.rootViewController = host
            window.isHidden = false
            host.view.layoutIfNeeded()
        }
        func settle(_ seconds: Double = 0.7) async throws { try await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000)); host.view.layoutIfNeeded() }
        func close() { window.isHidden = true; window.rootViewController = nil }

        func text(_ said: String) throws -> DrawnText {
            let all = words()
            return try XCTUnwrap(all.first { $0.words.hasPrefix(said) }, "\"\(said)\" is not drawn: \(all)")
        }
        /// The middle of a text's first line.
        func middle(_ text: DrawnText) -> CGFloat {
            let font = UIFont.systemFont(ofSize: text.size)
            return text.baselines[0] - (font.ascender + font.descender) / 2
        }

        func picture() -> UIImage { image() }
        private func image() -> UIImage {
            let format = UIGraphicsImageRendererFormat()
            format.scale = 2
            return UIGraphicsImageRenderer(bounds: window.bounds, format: format).image { window.layer.render(in: $0.cgContext) }
        }
        /// The buttons at the top of the panel, from its start to its end: each
        /// shape there of a target's size, whatever it encloses.
        func buttons(on panel: CGRect, within tall: CGFloat = 80) throws -> [CGRect] {
            let ground = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            let top = CGRect(x: panel.minX + 2, y: panel.minY + 2, width: panel.width - 4, height: min(tall, panel.height - 20))
            let shapes = try RenderedPixels(image(), pointWidth: size.width).shapes(in: top) { r, g, b in !DrawnPixels.matches(ground, tolerance: 24)(r, g, b, 255) }
                .filter { $0.width > 40 && $0.height > 40 && $0.width < panel.width / 2 }
            return shapes.filter { shape in !shapes.contains { $0 != shape && $0.contains(shape) } }.sorted { $0.minX < $1.minX }
        }

        func pixels() throws -> DrawnPixels { try DrawnPixels(XCTUnwrap(image().cgImage), scale: 2) }
        /// The panel over a green map: down a column clear of its corners and
        /// across a row in its middle.
        func panel(through x: CGFloat = 60) throws -> CGRect {
            let drawn = try pixels()
            let isPanel: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, _ in !(Int(g) > Int(r) + 60 && Int(g) > Int(b) + 60) }
            let down = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: x, y: 0, width: 1, height: size.height), where: isPanel), "no panel")
            let across = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: down.minY + 40, width: size.width, height: 1), where: isPanel))
            return CGRect(x: across.minX, y: down.minY, width: across.width, height: down.height)
        }
    }

    private static let map = Color(.sRGB, red: 0, green: 0.8, blue: 0, opacity: 1)

    @MainActor private static func shell(_ detent: KozmosMapPanelDetent = .content, detents: [KozmosMapPanelDetent] = [.content, .large], attribution: AnyView? = nil,
                                         topBar: AnyView? = nil, beside: Bool = false, @ViewBuilder panel: @escaping () -> some View) -> some View {
        KozmosAdaptiveMapShell(panelDetent: .constant(detent), panelDetents: detents, attribution: attribution, panelPresentation: beside ? .side : .auto,
                               map: { map }, mapStatusContent: { EmptyView() }, controls: { EmptyView() }, topBar: { topBar }, panel: panel)
    }

    private static func place(_ quick: [KozmosPOIAction] = [.favourite, .bookmark], name: String = "Harbour Coffee") -> KozmosPOIPresentation {
        .init(id: "coffee", name: name, floorId: "1", floorLabel: "Level 1", buildingLabel: "Main Mall", actions: quick + [.navigate])
    }
    @MainActor private static func card(_ quick: [KozmosPOIAction] = [.favourite, .bookmark], name: String = "Harbour Coffee") -> KozmosPOIDetailPanel {
        KozmosPOIDetailPanel(poi: place(quick, name: name), actionLabels: [.navigate: "Go", .favourite: "Favourite", .bookmark: "Save"], onAction: { _, _ in }, onClose: {}, presentation: .sheet)
    }
    @MainActor private static func setup() -> some View {
        KozmosPanelScrollView {
            KozmosRouteSetupPanel(ready: true, title: "Plan a route", closeLabel: "Close", onContinue: {}, onClose: {}) { Text("From here") }.padding(.horizontal, 16)
        }
    }
    @MainActor private static func summary(end: String = "End") -> some View {
        KozmosPanelScrollView {
            KozmosRouteSummary(destination: "Harbour Coffee", durationText: "3 min", distanceText: "210 m", endLabel: end, onEndRoute: {}) { EmptyView() } .padding(.horizontal, 16)
        }
    }

    private func row(_ part: String, _ state: String) throws -> KozmosLooksTableTestCase.Row { try XCTUnwrap(KozmosPlacesTableTests.table()[part]?[state], "\(part) / \(state)") }
    private func measure(_ name: String, _ part: String, _ state: String) throws -> CGFloat { try XCTUnwrap(row(part, state).measures?[name], "\(part) / \(state) says no \(name)") }

    /// The one button of a part, or the last of its row, as far from the
    /// panel's top as from its side, beside the grip, and the words level.
    @MainActor func testAPartsButtonStandsInItsPanelsCorner() async throws {
        let parts: [(String, String, Bool, AnyView)] = [
            ("POIDetailPanel quick action", "Harbour Coffee", true, AnyView(Self.card())), ("RouteSetupPanel close", "Plan a route", true, AnyView(Self.setup())),
            ("RouteSummary End", "Harbour Coffee", true, AnyView(Self.summary())),
        ]
        for (part, title, level, view) in parts {
            for (state, size) in [("in a sheet", Self.phone), ("in a side panel", Self.tablet)] {
                for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                    for scheme in [ColorScheme.light, .dark] {
                        let name = "\(part), \(state), \(direction), \(scheme)"
                        let drawn = Hosted(Self.shell(beside: size == Self.tablet) { view }, size: size, direction: direction, scheme: scheme)
                        defer { drawn.close() }
                        try await drawn.settle()
                        let panel = try drawn.panel(through: size == Self.phone || direction == .leftToRight ? 60 : size.width - 60), words = try drawn.text(title)
                        let all = try drawn.buttons(on: panel)
                        let at = try XCTUnwrap(direction == .leftToRight ? all.last : all.first, "\(name): no button")
                        XCTAssertEqual(all.count, part.hasPrefix("POI") ? 3 : 1, "\(name): \(all)")
                        // A side panel's own line is over its contents' edge.
                        XCTAssertEqual(at.minY - panel.minY, try measure("top", part, state), accuracy: 0.6, name)
                        XCTAssertEqual(direction == .leftToRight ? panel.maxX - at.maxX : at.minX - panel.minX, try measure("end", part, state), accuracy: 0.6, name)
                        XCTAssertEqual(at.height, try XCTUnwrap(row(part, state).height?.points), accuracy: 0.6, name)
                        if let width = try row(part, state).width?.points { XCTAssertEqual(at.width, width, accuracy: 0.6, name) }
                        if direction == .leftToRight { XCTAssertEqual(words.x - panel.minX, 17, accuracy: 1.6, "\(name): the words") }
                        if level { XCTAssertEqual(drawn.middle(words), at.midY, accuracy: 1, "\(name): the title is level with it") }
                    }
                }
            }
        }
    }

    /// A route's setup and a place's card close with the same cross.
    @MainActor func testARoutesSetupClosesWithAPlacesCross() async throws {
        var crosses: [CGSize] = []
        for view in [AnyView(Self.card([])), AnyView(Self.setup())] {
            let drawn = Hosted(Self.shell { view }, size: Self.phone)
            defer { drawn.close() }
            try await drawn.settle()
            let close = try XCTUnwrap(drawn.buttons(on: drawn.panel(through: 60)).last)
            crosses.append(try XCTUnwrap(drawn.pixels().boundingBox(in: close.insetBy(dx: 6, dy: 6)) { r, g, b, _ in Int(r) + Int(g) + Int(b) < 200 }, "no cross").size)
        }
        XCTAssertEqual(crosses[0].width, crosses[1].width, accuracy: 0.6)
        XCTAssertEqual(crosses[0].height, crosses[1].height, accuracy: 0.6)
    }

    /// Too narrow for its buttons and the grip's 44, the row of them is under
    /// the grip, 20 down and 16 in, and the words are level with them.
    @MainActor func testInANarrowSheetTheButtonsStandUnderTheGrip() async throws {
        for (quick, least) in [([KozmosPOIAction.favourite, .bookmark], CGFloat(352)), ([.bookmark], 252), ([], 152)] {
            for (width, under) in [(least - 1, true), (least, false)] {
                let name = "\(quick.count + 1) buttons at \(width)"
                let drawn = Hosted(Self.shell(.medium, detents: [.medium, .large]) { Self.card(quick) }, size: CGSize(width: width, height: 800))
                defer { drawn.close() }
                try await drawn.settle()
                let panel = try drawn.panel(through: 40), all = try drawn.buttons(on: panel)
                XCTAssertEqual(all.count, quick.count + 1, "\(name): \(all)")
                guard let close = all.last, let first = all.first else { continue }
                XCTAssertEqual(close.minY - panel.minY, under ? 20 : 8, accuracy: 0.6, name)
                XCTAssertEqual(width - close.maxX, under ? 16 : 8, accuracy: 0.6, name)
                XCTAssertEqual(drawn.middle(try drawn.text("Har")), close.midY, accuracy: 1, "\(name): the name comes down with them")
                if !under { XCTAssertGreaterThanOrEqual(first.minX - width / 2, 22, "\(name): clear of the grip's 44") }
            }
        }
    }

    /// At twice the text size and the largest, in both directions: the grip is
    /// clear, and a button is level with its title.
    @MainActor func testLargeTextKeepsTheCornerClear() async throws {
        for (part, title, view) in [("a place", "Har", AnyView(Self.card())), ("route setup", "Plan", AnyView(Self.setup())), ("route summary", "Har", AnyView(Self.summary()))] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                for textSize in [DynamicTypeSize.accessibility2, .accessibility5] {
                    let name = "\(part), \(direction), \(textSize)"
                    let drawn = Hosted(Self.shell(.large) { view }, size: Self.phone, direction: direction, textSize: textSize)
                    defer { drawn.close() }
                    try await drawn.settle()
                    let panel = try drawn.panel(through: 100), all = try drawn.buttons(on: panel, within: 150)
                    let at = try XCTUnwrap(direction == .leftToRight ? all.last : all.first, "\(name): no button")
                    let grip = CGRect(x: 195 - 22, y: panel.minY, width: 44, height: 16)
                    for button in all { XCTAssertFalse(button.intersects(grip), "\(name): \(button) on the grip") }
                    let side = direction == .leftToRight ? 390 - at.maxX : at.minX, down = at.minY - panel.minY
                    // Beside a first line taller than itself a button comes down
                    // to it, as in any card's corner (decision 313).
                    XCTAssertTrue(abs(side - 8) < 0.7 && down > 7.4 || abs(side - 16) < 0.7 && down > 19.4, "\(name): \(down) down and \(side) in")
                    XCTAssertEqual(drawn.middle(try drawn.text(title)), at.midY, accuracy: 1.5, "\(name): level with its title")
                    let shown = XCTAttachment(image: drawn.picture())
                    shown.name = name
                    shown.lifetime = .keepAlways
                    add(shown)
                }
            }
        }
    }

    /// Under a row of the product's own, or a panel header, the part is not at
    /// the panel's top, and its button keeps to the contents.
    @MainActor func testUnderAnotherRowTheButtonKeepsToTheContents() async throws {
        let under = VStack(spacing: 0) {
            Color.gray.frame(height: 40).padding(.horizontal, 100)
            Self.card().environment(\.kozmosPanelInsetTop, 0).environment(\.kozmosPanelClearanceTop, 0)
        }
        let row = Hosted(Self.shell { under }, size: Self.phone)
        defer { row.close() }
        try await row.settle()
        let panel = try row.panel(), close = try XCTUnwrap(row.buttons(on: panel, within: 124).last)
        XCTAssertEqual(390 - close.maxX, 16, accuracy: 0.6)
        XCTAssertEqual(close.minY - panel.minY, 16 + 40 + 16, accuracy: 0.6)
    }

    /// The sheet is as tall as what it holds from its first frame, and when
    /// what it holds changes; and the camera is told that height at once. It
    /// heard of a sheet half the map's height, then of one over nearly all of
    /// it, and then of this one.
    @MainActor func testASheetIsAsTallAsItsPlaceFromItsFirstFrame() async throws {
        final class Chosen: ObservableObject { @Published var name: String?; init(_ name: String?) { self.name = name } }
        final class Told { var bottoms: [CGFloat] = [] }
        struct Page: View {
            @ObservedObject var chosen: Chosen
            let told: Told
            var body: some View {
                KozmosAdaptiveMapShell(panelDetent: .constant(.content), panelDetents: [.content, .large], onCollisionInsetsChange: { told.bottoms.append($0.bottom) },
                                       map: { KozmosPlacesInPanelTests.map }, mapStatusContent: { EmptyView() }, controls: { EmptyView() }, topBar: { EmptyView() }) {
                    if let name = chosen.name { KozmosPlacesInPanelTests.card(name: name) } else { Color.white.frame(height: 200) }
                }
            }
        }
        for first in ["Harbour Coffee", nil] {
            let chosen = Chosen(first), told = Told()
            let drawn = Hosted(Page(chosen: chosen, told: told), size: Self.phone)
            defer { drawn.close() }
            if first == nil {
                try await drawn.settle()
                XCTAssertEqual(told.bottoms.count, 1, "\(told.bottoms)")
                told.bottoms = []
                chosen.name = "Harbour Coffee"
                // The change is one turn of the main loop away.
                await Task.yield()
                drawn.host.view.setNeedsLayout()
                drawn.host.view.layoutIfNeeded()
            }
            let opened = try drawn.panel()
            try await drawn.settle()
            let settled = try drawn.panel()
            XCTAssertEqual(opened.minY, settled.minY, accuracy: 0.6, first == nil ? "a place chosen" : "opened with a place")
            XCTAssertEqual(told.bottoms.count, 1, "\(first ?? "a place chosen"): the camera was told \(told.bottoms)")
            let blue = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme500, in: .light)
            let go = try XCTUnwrap(drawn.pixels().boundingBox(in: settled, where: DrawnPixels.matches(blue)), "no Go")
            XCTAssertEqual(800 - go.maxY, 16 + (try measure("taller", "AdaptiveMapShell sheet", "with a place")), accuracy: 0.6, "under its last row")
        }
    }

    /// A sheet fitted to a route preview is as tall as the preview from its
    /// first frame, and the camera is told once. The preview took all it was
    /// offered, so the sheet covered the map.
    @MainActor func testASheetIsAsTallAsItsRoutePreviewFromItsFirstFrame() async throws {
        final class Told { var bottoms: [CGFloat] = [] }
        let told = Told()
        let options = [
            KozmosRouteOptionPresentation(id: "quickest", label: "Quickest", durationSeconds: 240, durationLabel: "4 min",
                                          distanceMetres: 150, distanceLabel: "150 m", preference: .quickest, selected: true),
        ]
        let page = KozmosAdaptiveMapShell(panelDetent: .constant(.content), panelDetents: [.content, .large], onCollisionInsetsChange: { told.bottoms.append($0.bottom) },
                                          map: { Self.map }, mapStatusContent: { EmptyView() }, controls: { EmptyView() }, topBar: { EmptyView() }) {
            KozmosRoutePreviewPanel(destinationName: "Harbour Coffee", options: options, status: .ready, backLabel: "Back", continueLabel: "Start",
                                    onOptionSelect: { _ in }, onBack: {}, onContinue: { _ in })
        }
        let drawn = Hosted(page, size: Self.phone)
        defer { drawn.close() }
        let opened = try drawn.panel()
        try await drawn.settle()
        let settled = try drawn.panel()
        XCTAssertEqual(opened.minY, settled.minY, accuracy: 0.6)
        XCTAssertGreaterThan(settled.minY, Self.phone.height / 3, "the sheet covers the map")
        XCTAssertEqual(told.bottoms.count, 1, "the camera was told \(told.bottoms)")
    }

    /// The open column of levels: 48 each, 4 apart and 4 in, its lowest level
    /// over the tile it grew from.
    @MainActor func testALevelColumnIsTheTables() async throws {
        let floors = [KozmosFloorPresentation(id: "2", label: "Level 2", shortLabel: "2"), .init(id: "1", label: "Level 1", shortLabel: "1", disabled: true), .init(id: "0", label: "Level 0", shortLabel: "0")]
        let part = "FloorSelector column level"
        for scheme in [ColorScheme.light, .dark] {
            let selector = KozmosFloorSelector(floors: floors, selectedFloor: .constant("2"), variant: .collapsible, expanded: true)
            let drawn = Hosted(selector.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing).padding(40).background(Self.map), size: CGSize(width: 300, height: 400), scheme: scheme)
            defer { drawn.close() }
            try await drawn.settle()
            let pixels = try drawn.pixels()
            let box = CGRect(x: 300 - 40 - 48 - 4, y: 400 - 40 - 4 * 4 - 3 * 48 + 4, width: 56, height: 4 * 4 + 3 * 48)
            func colour(_ role: String) throws -> (UInt8, UInt8, UInt8, UInt8) -> Bool { DrawnPixels.matches(try DrawnPixels.resolved(XCTUnwrap(KozmosLooksTableTestCase.roles[role]), in: scheme), tolerance: 4) }
            func at(_ x: CGFloat, _ y: CGFloat) -> (r: UInt8, g: UInt8, b: UInt8, a: UInt8) { pixels.pixel(at: CGPoint(x: box.minX + x, y: box.minY + y)) }
            func isDrawn(_ role: String, _ x: CGFloat, _ y: CGFloat) throws -> Bool { let p = at(x, y); return try colour(role)(p.r, p.g, p.b, 255) }
            for (index, state) in ["chosen", "disabled", "rest"].enumerated() {
                let row = try row(part, state), top = try measure("inset", part, "rest") + CGFloat(index) * (48 + (try measure("apart", part, "rest"))), name = "\(state), \(scheme)"
                XCTAssertEqual(row.height?.points, 48)
                let level = CGRect(x: box.minX, y: box.minY + top - 2, width: 56, height: 52)
                if let role = row.edge?.role ?? row.fill {
                    let drawn = try XCTUnwrap(pixels.boundingBox(in: level, where: colour(role)), "\(name): no \(role)")
                    XCTAssertEqual(drawn, CGRect(x: box.minX + 4, y: box.minY + top, width: 48, height: 48), name)
                    XCTAssertFalse(try isDrawn(role, 4 + 2, top + 2), "\(name): a square corner")
                }
                if row.edge != nil { XCTAssertTrue(try isDrawn("primitives-colors-background-0", 4 + 2, top + 24), "\(name): its line is wider than 1") }
                let words = try XCTUnwrap(pixels.boundingBox(in: level.insetBy(dx: 14, dy: 14), where: colour(XCTUnwrap(row.words))), "\(name): no words in \(row.words ?? "")")
                XCTAssertEqual(words.midY, box.minY + top + 24, accuracy: 1, name)
            }
            XCTAssertTrue(try isDrawn("primitives-colors-background-0", 28, 2) && !isDrawn("primitives-colors-background-0", 28, -2), "\(scheme): the column's top")
        }
    }

    @MainActor func testTheShellIsTheTables() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let logo = AnyView(Color.white.frame(width: 98, height: 34))
            let tall = Hosted(Self.shell(.large, attribution: logo) { Color.white }, size: Self.phone, direction: direction)
            defer { tall.close() }
            try await tall.settle()
            // The logo is at the start or in the middle, never at the end.
            let sheet = try tall.panel(through: direction == .leftToRight ? 370 : 20)
            XCTAssertEqual(sheet.minY - 34, try measure("overLogo", "AdaptiveMapShell sheet", "at its tallest"), accuracy: 0.6, "\(direction)")
            XCTAssertEqual(sheet.minX, try measure("start", "AdaptiveMapShell sheet", "rest"), accuracy: 0.6)
            XCTAssertEqual(390 - sheet.maxX, try measure("end", "AdaptiveMapShell sheet", "rest"), accuracy: 0.6)

            let bar = Hosted(Self.shell(topBar: AnyView(Color.white.frame(height: 60))) { Color.white.frame(height: 100) }, size: Self.phone, direction: direction)
            defer { bar.close() }
            try await bar.settle()
            let top = try XCTUnwrap(bar.pixels().boundingBox(in: CGRect(x: 0, y: 40, width: 390, height: 1)) { r, _, b, _ in r > 200 && b > 200 })
            XCTAssertEqual(top.minX, try measure("start", "AdaptiveMapShell top bar", "rest"), accuracy: 0.6)
            XCTAssertEqual(390 - top.maxX, try measure("end", "AdaptiveMapShell top bar", "rest"), accuracy: 0.6)

            let side = Hosted(Self.shell(beside: true) { Color.white.frame(height: 200) }, size: Self.tablet, direction: direction)
            defer { side.close() }
            try await side.settle()
            let panel = try side.panel(through: direction == .leftToRight ? 60 : 940)
            XCTAssertEqual(direction == .leftToRight ? panel.minX : 1000 - panel.maxX, try measure("start", "AdaptiveMapShell side panel", "rest"), accuracy: 0.6)
            XCTAssertEqual(panel.minY, try measure("top", "AdaptiveMapShell side panel", "rest"), accuracy: 0.6)
            for (drawn, box, state) in [(tall, sheet, "AdaptiveMapShell sheet"), (side, panel, "AdaptiveMapShell side panel")] {
                guard case .points(let corner)? = try row(state, "rest").corner else { return XCTFail("\(state) says no corner") }
                let pixels = try drawn.pixels()
                var gone: CGFloat = 0
                while gone < 20, pixels.pixel(at: CGPoint(x: box.minX + gone + 0.25, y: box.minY + gone + 0.25)).b < 150 { gone += 0.5 }
                XCTAssertEqual(gone / 0.293, corner, accuracy: 3, "\(state): its corner")
            }
        }
    }
}
#endif
