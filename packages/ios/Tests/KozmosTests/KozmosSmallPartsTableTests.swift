#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// How the small parts look, held to the one table the web, iPhone and Android
/// share: `scripts/component-looks/small-parts.json`.
///
/// `KozmosLooksTableTestCase` draws each part and reads it. What iPhone cannot
/// follow is named below with why: a new row, or a part that stops drawing one,
/// fails until it is drawn or named.
final class KozmosSmallPartsTableTests: KozmosLooksTableTestCase {
    override class var file: String { "small-parts.json" }
    override class var notDrawn: [String: String] { reasons }
    private static let reasons: [String: String] = {
        var why: [String: String] = [:]
        func name(_ rows: [String], _ reason: String) { for row in rows { why[row] = reason } }

        name(["FloatingActionButton / large"], "SwiftUI draws two sizes, 56 and 48")
        name(["Badge / ghost / height", "Badge / ghost / corner", "Badge / link / height", "Badge / link / corner"],
             "it has no fill to show either: testAQuietBadgeIsAsTallAsAFilledOne has its height")
        let box = ["width", "height", "corner"]
        name(["IconButton / rest", "IconButton / large"].flatMap { row in box.map { "\(row) / \($0)" } },
             "a ghost has nothing behind its icon to show it: testAnIconButtonIsItsRowsSquare has its size")
        name(["IconButton / glass", "IconButton / glass-disabled"],
             "glass is no token's colour: testAnIconButtonIsItsRowsSquare and testAGlassIconButtonsIconIsTheTables read it")
        name(["ChipGroup / rest"], "testAChipGroupWraps reads it: its chips are drawn, not it")
        name(["Skeleton / rest / band", "Skeleton / circle / band"], "it moves: testABandPassesAcrossASkeleton reads it")
        return why
    }()

    @MainActor func testMarksAreTheTables() async throws { try await check(Self.marks) }
    @MainActor func testLinksAreTheTables() async throws { try await check(Self.links) }
    @MainActor func testButtonsAreTheTables() async throws { try await check(Self.buttons) }
    @MainActor func testIconButtonsAreTheTables() async throws { try await check(Self.iconButtons) }
    @MainActor func testChoicesAreTheTables() async throws { try await check(Self.choices) }
    @MainActor func testLoadingPartsAreTheTables() async throws { try await check(Self.loading) }
    @MainActor func testEveryRowIsDrawnOrNamed() throws {
        try accountForEveryRow(Self.marks + Self.links + Self.buttons + Self.iconButtons + Self.choices + Self.loading, atLeast: 55)
    }

    /// The words' size and weight are read above; their lines are read where
    /// they wrap, by `KozmosTextTableTests`, from the text table. So the two
    /// tables say the same.
    @MainActor func testTheTypesAreTheTextTables() throws {
        let text = try KozmosTextTableTests.table()
        let rows = ["Badge": "label", "Badge counter": "counter", "Counter": "number", "Avatar": "initials", "ToggleButton": "label", "SplitButton": "label",
                    "Chip": "label"]
        let small = ["Counter": "number small", "Avatar": "initials small", "Chip": "label small"]
        var read = 0
        for (part, states) in try Self.table() {
            for (state, row) in states {
                guard let type = row.type, case .points(let size) = type.size,
                      let piece = state == "small" ? small[part] ?? rows[part] : rows[part] else { continue }
                let want = try XCTUnwrap(text[part == "Badge counter" ? "Badge" : part]?[piece], "\(part) / \(piece)")
                XCTAssertEqual(size, want.size, "\(part) / \(state): size")
                XCTAssertEqual(type.weight, want.weight, "\(part) / \(state): weight")
                if case .points(let line)? = type.line { XCTAssertEqual(line, want.line, "\(part) / \(state): line") }
                read += 1
            }
        }
        XCTAssertGreaterThan(read, 25, "rows compared")
    }

    /// A row's icon button, by the row's name.
    private static func iconButton(_ state: String, _ mark: String = "bookmark") throws -> KozmosIconButton {
        let words = state.components(separatedBy: "-")
        let variants: [String: KozmosIconButtonVariant] = [
            "rest": .ghost, "disabled": .ghost, "large": .ghost, "default": .default, "secondary": .secondary, "destructive": .destructive,
            "outline": .outline, "glass": .glass,
        ]
        return KozmosIconButton(iconName: mark, variant: try XCTUnwrap(variants[words[0]], state), size: words[0] == "large" ? .lg : .default,
                                isDisabled: words.last == "disabled") {}
    }

    /// Whatever it draws, an icon button takes its row's square; its corner is
    /// read in every variant by `KozmosSmoothCornersTests`.
    @MainActor func testAnIconButtonIsItsRowsSquare() throws {
        let rows = try XCTUnwrap(Self.table()["IconButton"])
        XCTAssertGreaterThan(rows.count, 13)
        for (state, row) in rows {
            let size = UIHostingController(rootView: try Self.iconButton(state)).sizeThatFits(in: CGSize(width: 300, height: 300))
            XCTAssertEqual(size.width, try XCTUnwrap(row.width?.points), state)
            XCTAssertEqual(size.height, try XCTUnwrap(row.height?.points), state)
        }
    }

    /// The icon on glass, by its row's colour and as large as its row's icon
    /// drawn alone.
    @MainActor func testAGlassIconButtonsIconIsTheTables() async throws {
        for state in ["glass", "glass-disabled"] {
            let row = try XCTUnwrap(Self.table()["IconButton"]?[state]), side = try XCTUnwrap(row.markSize)
            for scheme in [ColorScheme.light, .dark] {
                let ink = try XCTUnwrap(Self.roles[XCTUnwrap(row.mark)]), want = try DrawnPixels.resolved(ink, in: scheme)
                let size = CGSize(width: 100, height: 100)
                func icon(_ view: some View) async throws -> CGRect {
                    let drawn = try await RenderedPixels.render(
                        view.frame(width: 100, height: 100).background(KozmosColors.primitivesColorsBackground0).ignoresSafeArea()
                            .environment(\.colorScheme, scheme), size: size)
                    return try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 34, y: 34, width: 32, height: 32)) { r, g, b in
                        abs(Int(r) - Int(want.r)) + abs(Int(g) - Int(want.g)) + abs(Int(b) - Int(want.b)) < 24
                    }, "\(state), \(scheme): no icon in its row's colour")
                }
                let got = try await icon(try Self.iconButton(state))
                let alone = try await icon(KozmosGivenMark("bookmark", size: side).foregroundColor(ink).environment(\.kozmosIconHostInk, ink))
                XCTAssertEqual(got.width, alone.width, accuracy: 0.5, "\(state), \(scheme)")
                XCTAssertEqual(got.height, alone.height, accuracy: 0.5, "\(state), \(scheme)")
            }
        }
    }

    /// A ghost or a link badge has the room of a filled one.
    @MainActor func testAQuietBadgeIsAsTallAsAFilledOne() throws {
        for variant in [KozmosBadge.KozmosBadgeVariant.ghost, .link] {
            let box = UIHostingController(rootView: KozmosBadge("New", variant: variant)).sizeThatFits(in: CGSize(width: 390, height: 200))
            XCTAssertEqual(box.height, 32, accuracy: 0.4, "\(variant)")
        }
    }

    /// Chips that do not fit go on to a new row, 8 apart in a row and 16
    /// between rows at every size, so the smallest, 28 tall, keeps its 44 of
    /// touch too.
    @MainActor func testAChipGroupWraps() throws {
        let row = try XCTUnwrap(Self.table()["ChipGroup"]?["rest"])
        let gap = try XCTUnwrap(row.gap), rows = try XCTUnwrap(row.rows)
        let words = ["Restaurants", "Coffee", "Washrooms", "Lifts", "Parking", "Exits"]
        let sizes: [(KozmosChipSize, CGFloat)] = [(.sm, 28), (.default, 32), (.lg, 36)]
        for (size, height) in sizes {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let group = KozmosChipGroup { ForEach(words, id: \.self) { KozmosChip(text: $0, size: size) {} } }
                    .environment(\.layoutDirection, direction)
                let texts = DrawnTexts.read(group.frame(width: 260, alignment: .leading), width: 260, height: 300)
                XCTAssertEqual(Set(texts.map(\.words)), Set(words), "\(size), \(direction): every chip is in view")
                let lines = Set(texts.compactMap(\.baselines.first)).sorted()
                XCTAssertGreaterThan(lines.count, 1, "\(size), \(direction): rows")
                for (one, next) in zip(lines, lines.dropFirst()) {
                    XCTAssertEqual(next - one, height + rows, accuracy: 0.6, "\(size), \(direction): from one row to the next")
                }
                let wide = UIHostingController(rootView: group).sizeThatFits(in: CGSize(width: 260, height: CGFloat.infinity)).width
                XCTAssertLessThanOrEqual(wide, 260, "\(size), \(direction)")
            }
            // Two in a row, from the end of one to the start of the next.
            let alone = UIHostingController(rootView: KozmosChip(text: "Lifts", size: size) {}).sizeThatFits(in: CGSize(width: 390, height: 100)).width
            let two = UIHostingController(rootView: KozmosChipGroup { KozmosChip(text: "Lifts", size: size) {}; KozmosChip(text: "Lifts", size: size) {} })
                .sizeThatFits(in: CGSize(width: 390, height: 100))
            XCTAssertEqual(two.width - 2 * alone, gap, accuracy: 0.1, "\(size): between two chips")
            XCTAssertEqual(two.height, height, accuracy: 0.1, "\(size): one row is as tall as its chips")
        }
    }

    /// The band over a skeleton: as wide as it, clear at both ends and the
    /// token's colour at its middle, from before the left end to past the
    /// right one, in either reading direction and either appearance.
    @MainActor func testABandPassesAcrossASkeleton() throws {
        for (state, row) in try XCTUnwrap(Self.table()["Skeleton"]) {
            let band = try XCTUnwrap(row.band, state)
            XCTAssertEqual(KozmosSkeletonBand.seconds, band.seconds, "\(state): how long it takes")
            for scheme in [ColorScheme.light, .dark] {
                let ground = try DrawnPixels.resolved(XCTUnwrap(Self.roles[XCTUnwrap(row.fill)]), in: scheme)
                let ink = try DrawnPixels.resolved(XCTUnwrap(Self.roles[band.role]), in: scheme)
                XCTAssertNotEqual(ground.r, ink.r, "\(scheme): the two are seen apart")
                for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                    // How much of the band is over the skeleton at each place.
                    func strengths(_ phase: CGFloat) throws -> [Double] {
                        let drawn = try DrawnPixels.draw(Color.clear.overlay(KozmosSkeletonBand(phase: phase)).frame(width: 200, height: 16)
                            .background(Self.roles[row.fill!]!).environment(\.layoutDirection, direction).environment(\.colorScheme, scheme), scale: 2)
                        return [1, 50, 100, 150, 199].map { x in
                            (Double(drawn.pixel(at: CGPoint(x: x, y: 8)).r) - Double(ground.r)) / (Double(ink.r) - Double(ground.r))
                        }
                    }
                    for (phase, want) in [(0, [0, 0, 0, 0, 0]), (0.25, [1, 0.5, 0, 0, 0]), (0.5, [0, 0.5, 1, 0.5, 0]), (0.75, [0, 0, 0, 0.5, 1]), (1, [0, 0, 0, 0, 0])] as [(CGFloat, [Double])] {
                        let got = try strengths(phase)
                        for (one, other) in zip(got, want) {
                            XCTAssertEqual(one, other, accuracy: 0.12, "\(state), \(scheme), \(direction), \(phase) of the way: \(got)")
                        }
                    }
                }
            }
        }
    }

    /// Each toggle is as tall as a Button of its size, whatever the reader's
    /// text size, and with an icon.
    @MainActor func testAToggleButtonIsAsTallAsAButtonOfItsSize() throws {
        func height(_ view: some View, _ text: DynamicTypeSize) -> CGFloat {
            UIHostingController(rootView: view.dynamicTypeSize(text)).sizeThatFits(in: CGSize(width: 390, height: 900)).height
        }
        let sizes: [(KozmosToggleButton.Size, KozmosButtonSize)] = [(.sm, .sm), (.default, .default), (.lg, .lg)]
        for text in [DynamicTypeSize.large, .accessibility3] {
            for (toggle, button) in sizes {
                let want = height(KozmosButton("Labels", size: button) {}, text)
                for (icon, mixed) in [(nil, false), ("bookmark", false), (nil, true)] as [(String?, Bool)] {
                    let got = height(KozmosToggleButton(isOn: .constant(false), label: "Labels", iconName: icon, size: toggle, mixed: mixed), text)
                    XCTAssertEqual(got, want, accuracy: 0.4, "\(toggle), \(text), icon \(icon ?? "none"), mixed \(mixed)")
                }
            }
        }
    }
}

// MARK: - The parts

extension KozmosSmallPartsTableTests {
    private static let white = "primitives-colors-background-0"
    private static let page = URL(string: "https://example.com")!

    /// How wide a word is in the parts' own type.
    private static func wide(_ word: String, _ size: CGFloat = 14, _ weight: UIFont.Weight = .medium) -> CGFloat {
        (word as NSString).size(withAttributes: [.font: UIFont.systemFont(ofSize: size, weight: weight)]).width
    }

    @MainActor static var marks: [Drawing] {
        var all: [Drawing] = []
        let badges: [(String, KozmosBadge.KozmosBadgeVariant, KozmosBadge.KozmosBadgeSize)] = [
            ("rest", .default, .default), ("small", .default, .sm), ("large", .default, .lg), ("secondary", .secondary, .default),
            ("destructive", .destructive, .default), ("outline", .outline, .default), ("ghost", .ghost, .default), ("link", .link, .default),
        ]
        for (state, variant, size) in badges {
            let quiet = variant == .ghost || variant == .link
            // Its size's rows name no colour.
            all.append(draw("Badge", state, on: quiet ? white : nil, filled: size == .default ? nil : "primitives-colors-theme-500",
                            also: size == .default ? [] : ["components-primary-buttons-themed-button-foreground-content-idle"],
                            said: "New") { KozmosBadge("New", variant: variant, size: size) })
        }
        // The counter, past the words and the 4 after them.
        let counter = CGRect(x: 16 + wide("New") + 2, y: 3, width: 24, height: 26)
        for (state, variant) in [("rest", KozmosBadge.KozmosBadgeVariant.default), ("secondary", .secondary), ("destructive", .destructive), ("outline", .outline)] {
            all.append(draw("Badge counter", state, within: counter, said: "2") { KozmosBadge("New", variant: variant, counter: "2", showCounter: true) })
        }
        for (state, tone, size) in [("rest", KozmosCounterTone.neutral, KozmosCounterSize.default), ("brand", .brand, .default), ("destructive", .destructive, .default),
                                    ("inverse", .inverse, .default), ("small", .neutral, .sm)] {
            all.append(draw("Counter", state, said: "3") { KozmosCounter("3", tone: tone, size: size) })
        }
        for (state, size) in [("rest", KozmosAvatarSize.default), ("small", .sm)] {
            all.append(draw("Avatar", state, said: "AA") { KozmosAvatar(imageURL: nil, fallbackText: "AA", size: size) })
        }
        return all
    }

    @MainActor static var links: [Drawing] {
        var all: [Drawing] = []
        for step in [KozmosTextStep.small, .body] {
            for (state, external) in [("rest", false), ("external", true)] {
                all.append(draw("Link", state, on: white, said: "Level 2", round: step) {
                    KozmosLink("Level 2", destination: page, external: external)
                        .font(step == .small ? KozmosTypography.subheadline : KozmosTypography.body)
                })
            }
        }
        return all
    }

    /// The ghost at rest is laid on the page, which is all its row's fill is.
    @MainActor static var iconButtons: [Drawing] {
        ["rest", "disabled", "large", "large-disabled", "default", "default-disabled", "secondary", "secondary-disabled", "destructive",
         "destructive-disabled", "outline", "outline-disabled"].map { state in
            draw("IconButton", state, height: 90, on: ["rest", "large"].contains(state) ? white : nil,
                 glyph: AnyView(KozmosGivenMark("bookmark", size: state.hasPrefix("large") ? 20 : 16))) {
                try? iconButton(state)
            }
        }
    }

    @MainActor static var buttons: [Drawing] {
        var all: [Drawing] = []
        let toggles: [(String, Bool, Bool, KozmosToggleButton.Variant, KozmosToggleButton.Size)] = [
            ("rest", false, false, .default, .default), ("small", false, false, .default, .sm), ("large", false, false, .default, .lg),
            ("on", true, false, .default, .default), ("outline", false, false, .outline, .default), ("outline-on", true, false, .outline, .default),
            ("mixed", false, true, .default, .default),
        ]
        for (state, on, mixed, variant, size) in toggles {
            let marked = ["rest", "on"].contains(state)
            all.append(draw("ToggleButton", state, height: 90, mark: .leading(24), said: "Level 2",
                            glyph: mixed ? AnyView(KozmosMixedDash(color: KozmosInk.default)) : AnyView(KozmosIcon("bookmark", size: .sm))) {
                KozmosToggleButton(isOn: .constant(on), label: "Level 2", iconName: marked ? "bookmark" : nil, variant: variant, size: size, mixed: mixed)
            })
        }
        // The action half, its sides and the line at its end; then the menu's.
        let line = (wide("Publish") + 32).rounded(.up)
        for (state, off) in [("rest", false), ("disabled", true)] {
            let split = { KozmosSplitButton(label: "Publish", mainAction: {}, menuItems: [("Save draft", {})]).disabled(off) }
            all.append(draw("SplitButton", state, height: 90, within: CGRect(x: -2, y: -2, width: line - 4, height: 48), said: "Publish") { split() })
            all.append(draw("SplitButton menu half", state, within: CGRect(x: line + 1, y: -2, width: 60, height: 48), cornerAtEnd: true,
                            glyph: AnyView(KozmosIcon("chevron-down", size: .sm))) { split() })
            all.append(draw("SplitButton line", state, filled: off ? "semantics-disabled-fill" : "primitives-colors-theme-500") { split() })
        }
        for (state, size) in [("rest", KozmosFloatingActionButtonSize.default), ("small", .sm)] {
            all.append(draw("FloatingActionButton", state, height: 110, glyph: AnyView(KozmosIcon("plus", size: .lg))) { KozmosFloatingActionButton(size: size) {} })
        }
        return all
    }

    @MainActor static var choices: [Drawing] {
        var all: [Drawing] = []
        let chips: [(String, KozmosChipVariant, KozmosChipSize, Bool)] = [
            ("rest", .neutral, .default, false), ("small", .neutral, .sm, false), ("large", .neutral, .lg, false), ("brand", .brand, .default, false),
            ("on", .neutral, .default, true),
        ]
        for (state, variant, size, on) in chips {
            all.append(draw("Chip", state, filled: size == .default ? nil : white, also: size == .default ? [] : ["primitives-colors-foreground-0"], said: "Cafes") {
                KozmosChip(text: "Cafes", variant: variant, size: size, selected: on) {}
            })
        }
        all.append(draw("Chip", "icon", filled: white, mark: .leading(24), said: "Cafes",
                        glyph: AnyView(KozmosIcon("bookmark", size: .sm))) {
            KozmosChip(text: "Cafes", icon: { KozmosIcon("bookmark", size: .sm) }, action: {})
        })
        for (state, size) in [("small", KozmosSegmentedControlSize.sm), ("rest", .default), ("large", .lg)] {
            all.append(draw("SegmentedControl", state, width: 300, height: 100,
                            also: ["primitives-colors-background-0", "primitives-colors-background-100", "primitives-colors-foreground-0", "primitives-colors-foreground-400"],
                            said: "Map") {
                KozmosSegmentedControl(selection: .constant(0), items: ["List", "Map"], size: size)
            })
        }
        // On the track, whose end is past it: no shadow is under it there.
        all.append(draw("SegmentedControl chosen", "rest", width: 300, within: CGRect(x: 2, y: 2, width: 121, height: 48), on: "primitives-colors-background-100",
                        under: [2], said: "List") {
            KozmosSegmentedControl(selection: .constant(0), items: ["List", "Map"])
        })
        return all
    }

    @MainActor static var loading: [Drawing] {
        [
            draw("Progress bar", "rest") { KozmosProgress(value: 0) },
            draw("Progress done", "rest") { KozmosProgress(value: 0.5) },
            draw("Skeleton", "rest") { KozmosSkeleton(shape: .line) },
            draw("Skeleton", "circle") { KozmosSkeleton(shape: .circle) },
            draw("Separator", "rest") { KozmosSeparator() },
            draw("Separator", "vertical", fillAt: 0.5) { KozmosSeparator(orientation: .vertical) },
        ]
    }
}
#endif
