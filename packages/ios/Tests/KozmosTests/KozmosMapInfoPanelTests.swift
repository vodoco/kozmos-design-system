import SwiftUI
import XCTest
import SnapshotTesting
@testable import Kozmos

final class KozmosMapInfoPanelTests: XCTestCase {
    func testSafeDestinations() {
        for href in ["https://example.com", "http://example.com", "mailto:support@example.com", "tel:+4412345678"] {
            XCTAssertNotNil(KozmosMapInfoEntry(id: "x", label: "Link", href: href).destination, href)
        }
        for href in ["javascript:bad()", "data:text/html,bad", "/relative", "https://user:secret@example.com", "mailto:", "tel:"] {
            XCTAssertNil(KozmosMapInfoEntry(id: "x", label: "Link", href: href).destination, href)
        }
    }
    /// At the map's end on every screen but an upright phone, as on the web.
    func testItIsAtTheMapsEndOnEveryScreenButAnUprightPhone() {
        for width in [CGFloat(1194), 1024, 951, 874, 834, 669, 667, 600] { XCTAssertTrue(KozmosMapInfoLayout.isWide(width: width), "\(width)") }
        for width in [CGFloat(599), 440, 402, 390, 320] { XCTAssertFalse(KozmosMapInfoLayout.isWide(width: width), "\(width)") }
        XCTAssertEqual(KozmosMapInfoLayout.panelWidth, 384)
    }
    #if os(iOS)
    @MainActor func testInformationPanelRendering() {
        let content = KozmosMapInfoContent(title: "About this map", introduction: "Explore Terminal 2 and find the places and services you need.", faqs: [.init(id: "floors", question: "How do I change floors?", answer: "Open the floor selector and choose a level.")], credits: [.init(id: "owner", label: "Indoor map data © Example venue")], links: [.init(id: "support", label: "Contact support", href: "mailto:support@example.com")], versions: [.init(id: "demo", label: "Example content", value: "Not a live SDK")])
        let panel = GeometryReader { geometry in ScrollView { KozmosMapInfoPanel(content: content, minimumHeight: geometry.size.height, onClose: {}) } }
        assertSnapshot(of: UIHostingController(rootView: panel), as: .image(on: .iPhone13))
    }
    @MainActor func testContentCanGrowAtAccessibilitySizesWithoutClippingFooter() {
        let content = KozmosMapInfoContent(title: "Information", introduction: String(repeating: "An introduction. ", count: 15), credits: [.init(id: "owner", label: "Indoor map data")], versions: [.init(id: "sdk", label: "SDK version", value: "10.11.0")])
        let host = UIHostingController(rootView: KozmosMapInfoPanel(content: content, onClose: {}).fixedSize(horizontal: false, vertical: true).environment(\.dynamicTypeSize, .accessibility3))
        let size = host.sizeThatFits(in: CGSize(width: 390, height: 10000))
        XCTAssertGreaterThan(size.height, 844)
        XCTAssertLessThanOrEqual(size.width, 390)
    }

    // MARK: Over the map

    private static let sides = UIEdgeInsets(top: 0, left: 62, bottom: 21, right: 62)
    private static let content = KozmosMapInfoContent(title: "About this map", introduction: "Find a place, and see the way there.",
                                                      credits: [.init(id: "map", label: "Map data")])

    private final class Window: UIWindow { override var safeAreaInsets: UIEdgeInsets { .zero } }
    private struct Places: PreferenceKey {
        static var defaultValue: [String: CGRect] = [:]
        static func reduce(value: inout [String: CGRect], nextValue: () -> [String: CGRect]) { value.merge(nextValue()) { $1 } }
    }
    private struct Mark: View {
        let id: String
        var body: some View { GeometryReader { Color.clear.preference(key: Places.self, value: [id: $0.frame(in: .global)]) } }
    }

    @MainActor private func show<V: View>(_ view: V, size: CGSize, safeArea: UIEdgeInsets = .zero) async throws -> UIWindow {
        let window = Window(frame: CGRect(origin: .zero, size: size))
        let controller = UIHostingController(rootView: view)
        controller.additionalSafeAreaInsets = safeArea
        window.rootViewController = controller
        window.makeKeyAndVisible()
        try await Task.sleep(nanoseconds: 400_000_000)
        return window
    }

    /// 384 from the map's end on a phone on its side and on a tablet, from the
    /// screen's edge, what it holds inside the device's; the map keeps its size.
    @MainActor func testItStandsOverTheMapWhichKeepsItsSize() async throws {
        for (size, safeArea) in [(CGSize(width: 844, height: 390), Self.sides), (CGSize(width: 834, height: 1194), .zero), (CGSize(width: 1194, height: 834), .zero)] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                var maps: [CGRect] = []
                for open in [false, true] {
                    var places: [String: CGRect] = [:]
                    let window = try await show(
                        KozmosMapInfo(isOpen: .constant(open), content: Self.content) {
                            Color(red: 1, green: 0, blue: 0).ignoresSafeArea().background(Mark(id: "map"))
                        }
                        .environment(\.layoutDirection, direction).environment(\.colorScheme, .light)
                        .onPreferenceChange(Places.self) { places = $0 }, size: size, safeArea: safeArea)
                    defer { window.isHidden = true }
                    let state = "\(size), \(direction), open \(open)"
                    maps.append(try XCTUnwrap(places["map"], state))
                    XCTAssertNil(window.rootViewController?.presentedViewController, "\(state): over the whole screen")
                    let pixels = try RenderedPixels(UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) },
                                                    pointWidth: size.width)
                    // A row near the foot, clear of the words and the button.
                    let row = CGRect(x: 0, y: size.height - 30, width: size.width, height: 1)
                    let map = try XCTUnwrap(pixels.boundingBox(in: row) { r, g, b in r > 200 && g < 60 && b < 60 }, state)
                    let pane = open ? CGFloat(384) : 0
                    XCTAssertEqual(map.minX, direction == .leftToRight ? 0 : pane, accuracy: 1, state)
                    XCTAssertEqual(map.maxX, direction == .leftToRight ? size.width - pane : size.width, accuracy: 1, state)
                    guard open else { continue }
                    let words = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: map.minX == 0 ? map.maxX + 2 : 0, y: 0, width: pane - 2, height: size.height)) { r, g, b in r < 120 && g < 120 && b < 120 }, state)
                    XCTAssertGreaterThanOrEqual(direction == .leftToRight ? size.width - words.maxX : words.minX, safeArea.right + 16, "\(state): under the device's edge, \(words)")
                    XCTAssertEqual(direction == .leftToRight ? words.minX - map.maxX : map.minX - words.maxX, 24, accuracy: 3, "\(state): \(words)")
                }
                XCTAssertEqual(maps[0], maps[1], "\(size), \(direction): the map is resized")
            }
        }
    }

    /// An upright phone has it over the whole screen still.
    @MainActor func testOnAnUprightPhoneItIsTheWholeScreen() async throws {
        let window = try await show(KozmosMapInfo(isOpen: .constant(true), content: Self.content) { Color.red }, size: CGSize(width: 390, height: 844))
        defer { window.isHidden = true }
        try await Task.sleep(nanoseconds: 600_000_000)
        XCTAssertNotNil(window.rootViewController?.presentedViewController)
        window.rootViewController?.dismiss(animated: false)
    }

    // MARK: Its button in the shell's corner (GAP-557)

    /// Last in the shell's top end corner, 16 under what stands there or alone
    /// in it, and in its place, unseen and unread, while it is open. Nothing
    /// round it moves for that.
    @MainActor func testInTheShellItsButtonStandsInTheShellsCorner() async throws {
        for (size, direction) in [(CGSize(width: 390, height: 844), LayoutDirection.leftToRight), (CGSize(width: 834, height: 1194), .leftToRight), (CGSize(width: 834, height: 1194), .rightToLeft)] {
            for withExit in [false, true] {
                var last: CGRect?
                for open in [false, true] where !open || size.width >= 600 {
                    var asked: [Bool] = []
                    let info = KozmosMapInfo(isOpen: Binding(get: { open }, set: { asked.append($0) }), content: Self.content, triggerPlacement: .shell) {
                        KozmosAdaptiveMapShell(
                            controlsTopEnd: { if withExit { KozmosButton("Exit") {} } },
                            map: { Color.red }, mapStatusContent: { EmptyView() },
                            controls: { KozmosButton("Column") {} }, panel: { Text("Details") })
                    }
                    try await inspectAccessibility(info.environment(\.layoutDirection, direction), size: size) { window in
                        let state = "\(size), \(direction), exit \(withExit), open \(open)"
                        let all = self.accessibilityElements(window)
                        func box(_ label: String) -> CGRect? { all.first { $0.accessibilityLabel == label }?.accessibilityFrame }
                        let column = try XCTUnwrap(box("Column"), "\(state): \(all.compactMap(\.accessibilityLabel))")
                        XCTAssertEqual(last ?? column, column, "\(state): the column moved")
                        last = column
                        guard !open else { return XCTAssertNil(box("Information"), "\(state): read while the information is open") }
                        let button = try XCTUnwrap(box("Information"), "\(state): \(all.compactMap(\.accessibilityLabel))")
                        XCTAssertEqual(direction == .leftToRight ? size.width - button.maxX : button.minX, 16, accuracy: 1, state)
                        XCTAssertEqual(column.minY - button.maxY, 16, accuracy: 1, "\(state): the column is not under it")
                        if withExit {
                            XCTAssertEqual(button.minY - (try XCTUnwrap(box("Exit"), state)).maxY, 16, accuracy: 1, state)
                        }
                        XCTAssertTrue(try XCTUnwrap(all.first { $0.accessibilityLabel == "Information" }).accessibilityActivate())
                        XCTAssertEqual(asked, [true], state)
                    }
                }
            }
        }
    }

    /// A map that is no shell draws no button for `.shell`, and one left over
    /// the map is still there by default.
    @MainActor func testTheButtonIsDrawnWhereItIsAskedFor() async throws {
        for (placement, drawn) in [(KozmosMapInfoTriggerPlacement.overlay, true), (.shell, false)] {
            try await inspectAccessibility(KozmosMapInfo(isOpen: .constant(false), content: Self.content, triggerPlacement: placement) { Color.red }) { window in
                XCTAssertEqual(self.accessibilityElements(window).contains { $0.accessibilityLabel == "Information" }, drawn, "\(placement)")
            }
        }
    }
    #endif
}
