import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-322: a field that picks one item of a tree. Its closed field is held to
/// Select's to the pixel, so its look is Select's; what is its own is here, the
/// path and the list. Real presses and a real keyboard are the interaction
/// host's.
final class KozmosTreeSelectTests: XCTestCase {
    private static let types: [KozmosTreeNode] = [
        KozmosTreeNode(id: "aviation", value: "Aviation"),
        KozmosTreeNode(id: "healthcare", value: "Healthcare", children: [
            KozmosTreeNode(id: "clinic", value: "Clinic"),
            KozmosTreeNode(id: "hospital", value: "Hospital", isDisabled: true),
        ]),
        KozmosTreeNode(id: "retail", value: "Retail", children: [KozmosTreeNode(id: "mall", value: "Mall")]),
        .section("Places of work", id: "work", children: [KozmosTreeNode(id: "office", value: "Office")]),
    ]
    private static let places: [KozmosTreeNode] = [
        KozmosTreeNode(id: "campus", value: "Northgate Campus", children: [
            KozmosTreeNode(id: "building", value: "Harbour building", children: [
                KozmosTreeNode(id: "level", value: "Level 3", children: [KozmosTreeNode(id: "room", value: "Eye clinic waiting room")]),
            ]),
        ]),
    ]

    // MARK: The path

    func testThePathIsTheNamesDownToTheChoice() {
        func path(_ id: String) -> [String] { KozmosTreePath.nodes(to: id, in: Self.types).map(\.value) }
        XCTAssertEqual(path("clinic"), ["Healthcare", "Clinic"])
        XCTAssertEqual(path("aviation"), ["Aviation"])
        XCTAssertEqual(path("office"), ["Office"], "a section is no part of it")
        for none in ["", "gone", "work"] { XCTAssertEqual(path(none), [], none) }
    }

    /// A path is drawn with what orders it, and said without.
    func testWhatOrdersThePathIsOnlyDrawn() {
        XCTAssertEqual(KozmosTreePath.drawn(["Healthcare", "Clinic"], rightToLeft: true),
                       "\u{200F}\u{2068}Healthcare\u{2069} › \u{2068}Clinic\u{2069}")
    }

    // MARK: Choosing

    private final class App: ObservableObject {
        @Published var value: String
        @Published var open: Bool
        @Published var isEnabled = true
        @Published var readOnly = false
        var set: [String] = []
        init(_ value: String = "", open: Bool = false) { (self.value, self.open) = (value, open) }
    }

    private struct Page: View {
        @ObservedObject var app: App
        var nodes = KozmosTreeSelectTests.types
        var leavesOnly = false
        var held = true
        var width: CGFloat = 350

        var body: some View {
            VStack(alignment: .leading, spacing: 20) {
                KozmosTreeSelect(
                    nodes: nodes, value: Binding(get: { app.value }, set: { app.value = $0; app.set.append($0) }), leavesOnly: leavesOnly,
                    label: "Client type", readOnly: app.readOnly, expanded: held ? $app.open : nil, defaultOpen: !held)
                    .frame(width: width)
                    .disabled(!app.isEnabled)
                Button("Next") {}
                Spacer()
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(20)
        }
    }

    func testAChoiceIsToldOnceAndTheOneItHasIsNone() {
        let app = App("clinic", open: true)
        let field = KozmosTreeSelect(nodes: Self.types, value: Binding(get: { app.value }, set: { app.value = $0; app.set.append($0) }),
                                     expanded: Binding(get: { app.open }, set: { app.open = $0 }))
        field.choose(Self.types[1].children![0])
        XCTAssertEqual(app.set, [], "the choice it has is no change")
        XCTAssertFalse(app.open, "and closes the list")
        app.open = true
        field.choose(Self.types[1])
        XCTAssertEqual(app.set, ["healthcare"])
        XCTAssertFalse(app.open)
    }

    #if os(iOS)
    @MainActor private func views<V: UIView>(_ type: V.Type, in view: UIView) -> [V] {
        (view as? V).map { [$0] } ?? view.subviews.flatMap { views(type, in: $0) }
    }
    private func settle(_ seconds: Double = 0.35) async throws { try await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000)) }

    // MARK: The closed field

    @MainActor private func closed(_ field: some View, _ scheme: ColorScheme) async throws -> RenderedPixels {
        try await RenderedPixels.render(field.padding(20).environment(\.colorScheme, scheme), size: CGSize(width: 390, height: 140))
    }

    /// One name long, as a Select's choice is, it is the field a Select has.
    @MainActor func testTheClosedFieldIsASelects() async throws {
        func tree(_ value: String, error: Bool = false) -> KozmosTreeSelect {
            KozmosTreeSelect(nodes: Self.types, value: .constant(value), label: "Client type", placeholder: "Choose a type", required: true, error: error)
        }
        func select(_ value: String?, error: Bool = false, disabled: Bool = false) -> KozmosSelectField {
            KozmosSelectField(value: value, placeholder: "Choose a type", label: "Client type", disabled: disabled, error: error, required: true)
        }
        for scheme in [ColorScheme.light, .dark] {
            for (name, one, other) in [
                ("chosen", AnyView(tree("aviation")), select("Aviation")),
                ("empty", AnyView(tree("")), select(nil)),
                ("not in the tree", AnyView(tree("gone")), select(nil)),
                ("in error", AnyView(tree("aviation", error: true)), select("Aviation", error: true)),
                ("disabled", AnyView(tree("aviation").disabled(true)), select("Aviation", disabled: true)),
            ] as [(String, AnyView, KozmosSelectField)] {
                let one = try await closed(one, scheme), other = try await closed(other, scheme)
                XCTAssertEqual(one.differingPixels(from: other, tolerance: 0), 0, "\(name), \(scheme)")
            }
        }
    }

    /// An error's words are where a Select's are, and in their colour.
    @MainActor func testAnErrorsWordsAreASelects() async throws {
        let words = "Choose the client's type"
        let one = KozmosTreeSelect(nodes: Self.types, value: .constant("aviation"), label: "Client type", errorMessage: words)
        let other = KozmosSelect(value: "Aviation", placeholder: "", label: "Client type", errorMessage: words) { EmptyView() }
        // A menu draws its label a tenth of a point to the right.
        func texts(_ view: some View) -> [String] { DrawnTexts.read(view).map { "\($0) at \($0.x.rounded()), \($0.baselines)" } }
        XCTAssertEqual(texts(one), texts(other))
        let red = try DrawnPixels.resolved(KozmosColors.semanticsEmotionDangerText, in: .light), region = CGRect(x: 20, y: 95, width: 350, height: 40)
        let isRed: (UInt8, UInt8, UInt8) -> Bool = { DrawnPixels.matches(red)($0, $1, $2, 255) }
        let drawn = try await closed(one, .light), select = try await closed(other, .light)
        XCTAssertGreaterThan(drawn.count(in: region, where: isRed), 100)
        XCTAssertEqual(drawn.boundingBox(in: region, where: isRed), select.boundingBox(in: region, where: isRed))
    }

    /// Decision 310: a read-only field's grey, its words in full ink.
    @MainActor func testReadOnlyIsAReadOnlyFields() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let grey = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground100, in: scheme)
            let ink = try DrawnPixels.resolved(KozmosInk.default, in: scheme)
            let field = try await closed(KozmosTreeSelect(nodes: Self.types, value: .constant("clinic"), readOnly: true), scheme)
            let input = try await closed(KozmosInput(text: .constant("Clinic"), readOnly: true), scheme)
            let inside = CGRect(x: 24, y: 24, width: 300, height: 90)
            let filled = field.boundingBox(in: inside, where: { DrawnPixels.matches(grey)($0, $1, $2, 255) })
            XCTAssertNotNil(filled, "\(scheme): no grey")
            XCTAssertEqual(filled, input.boundingBox(in: inside, where: { DrawnPixels.matches(grey)($0, $1, $2, 255) }), "\(scheme): an input's")
            XCTAssertNotNil(field.boundingBox(in: CGRect(x: 30, y: 24, width: 250, height: 90), where: { DrawnPixels.matches(ink)($0, $1, $2, 255) }), "\(scheme): the words are faint")
        }
    }

    /// What is drawn of a path in a field this wide, from the left.
    @MainActor private func drawn(_ value: String, width: CGFloat, _ direction: LayoutDirection, nodes: [KozmosTreeNode] = places) throws -> DrawnText {
        let field = KozmosTreeSelect(nodes: nodes, value: .constant(value)).frame(width: width).environment(\.layoutDirection, direction)
        let texts = DrawnTexts.read(field)
        XCTAssertEqual(texts.count, 1, "\(texts)")
        return try XCTUnwrap(texts.first)
    }

    /// The names a cut leaves whole, and the one it cuts, asked by name: in
    /// either direction the top of the tree goes first, and never the choice.
    @MainActor func testALongPathIsCutAtTheTopOfTheTree() throws {
        for (width, whole, gone) in [(300, ["Level 3", "Eye clinic waiting room"], "Northgate Campus"), (230, ["Eye clinic waiting room"], "Harbour building")] as [(CGFloat, [String], String)] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let words = try drawn("room", width: width, direction).words
                for name in whole { XCTAssertTrue(words.contains(name), "\(direction) \(width): \(name) is cut in \"\(words)\"") }
                XCTAssertFalse(words.contains(gone), "\(direction) \(width): \(gone) is whole in \"\(words)\"")
                XCTAssertTrue(words.contains("…"), "\(direction) \(width): no mark of a cut in \"\(words)\"")
                let choice = try XCTUnwrap(words.range(of: "Eye clinic waiting room"))
                if direction == .leftToRight {
                    XCTAssertEqual(choice.upperBound, words.endIndex, "the choice ends it: \"\(words)\"")
                    XCTAssertTrue(words.hasPrefix("…"), "cut at the left: \"\(words)\"")
                } else {
                    XCTAssertEqual(choice.lowerBound, words.startIndex, "right to left the choice is at the left: \"\(words)\"")
                    XCTAssertTrue(words.hasSuffix("…"), "right to left it is cut at the right: \"\(words)\"")
                }
            }
        }
    }

    /// The path runs as the app does, and not as its letters do.
    @MainActor func testThePathRunsAsTheAppDoes() throws {
        XCTAssertEqual(try drawn("clinic", width: 350, .leftToRight, nodes: Self.types).words, "Healthcare › Clinic")
        XCTAssertEqual(try drawn("clinic", width: 350, .rightToLeft, nodes: Self.types).words, "Clinic ‹ Healthcare", "from the right, its mark turned")
        let arabic = [KozmosTreeNode(id: "a", value: "الرعاية", children: [KozmosTreeNode(id: "b", value: "عيادة")])]
        // The names' own letters are not read back in one order, so by where each starts.
        let left = try drawn("b", width: 350, .leftToRight, nodes: arabic), alone = try drawn("a", width: 350, .leftToRight, nodes: arabic)
        XCTAssertEqual(left.x, alone.x, accuracy: 1, "left to right the first name is at the left")
    }

    /// It is 16, and 8 clear of the longest path.
    @MainActor func testALongPathNeverMovesTheArrow() async throws {
        func arrow(_ value: String) async throws -> CGRect {
            let field = try await closed(KozmosTreeSelect(nodes: Self.places, value: .constant(value)).frame(width: 240), .light)
            // Its box is 16, from 28 to 12 before the field's end at 315, and nothing is in the 8 before it.
            XCTAssertNil(field.boundingBox(in: CGRect(x: 279.4, y: 50, width: 7.2, height: 40)) { r, _, _ in r < 200 }, value)
            let ink = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: .light)
            return try XCTUnwrap(field.boundingBox(in: CGRect(x: 75 + 240 - 12 - 24, y: 30, width: 30, height: 80), where: { DrawnPixels.matches(ink, tolerance: 40)($0, $1, $2, 255) }))
        }
        let short = try await arrow("campus"), long = try await arrow("room")
        XCTAssertEqual(short, long)
        XCTAssertGreaterThan(long.width, 7)
    }

    // MARK: The list

    /// The list, over the page.
    @MainActor private func list(in window: UIWindow) throws -> UIScrollView {
        let popup = try XCTUnwrap(views(KozmosFieldPopupView.self, in: window).first, "no list over the page")
        return try XCTUnwrap(views(UIScrollView.self, in: popup).first, "no rows")
    }
    @MainActor private func isListed(_ window: UIWindow) -> Bool { !views(KozmosFieldPopupView.self, in: window).isEmpty }

    /// Under its field, 12 round rows of 44, at the choice with its branch open.
    @MainActor func testItOpensOverThePageAtTheChoice() async throws {
        let app = App("clinic")
        try await inspectAccessibility(Page(app: app)) { window in
            let next = try accessibilityElement(named: "Next", in: window).accessibilityFrame
            XCTAssertFalse(isListed(window))
            app.open = true
            try await settle()
            XCTAssertEqual(try accessibilityElement(named: "Next", in: window).accessibilityFrame, next, "the page moved")
            let list = try list(in: window), box = list.convert(list.bounds, to: window)
            // Aviation, Healthcare, Clinic, Hospital, Retail, the section and Office.
            XCTAssertGreaterThan(box.height, 6 * 44 + 24 + 24 - 1)
            XCTAssertEqual(box.width, 350)
            XCTAssertEqual(box.minX, 20)
            app.open = false
            try await settle()
            XCTAssertFalse(isListed(window))
        }
    }

    /// It is as tall as its rows, and is again when a branch opens.
    @MainActor func testTheListIsAsTallAsItsRows() async throws {
        let app = App("aviation", open: true)
        try await inspectAccessibility(Page(app: app, nodes: Array(Self.types.prefix(3)))) { window in
            try await settle()
            XCTAssertEqual(try list(in: window).bounds.height, 3 * 44 + 2 * 12, accuracy: 0.5)
            app.open = false
            app.value = "clinic"
            try await settle()
            app.open = true
            try await settle()
            XCTAssertEqual(try list(in: window).bounds.height, 5 * 44 + 2 * 12, accuracy: 0.5)
        }
    }

    /// A choice far down a long tree is in view as it opens, 12 from the edge.
    @MainActor func testAChoiceFarDownIsInView() async throws {
        let many = (0..<30).map { site in
            KozmosTreeNode(id: "s\(site)", value: "Site \(site)", children: (0..<4).map { KozmosTreeNode(id: "s\(site)b\($0)", value: "Building \($0)") })
        }
        let app = App("s25b3", open: true)
        try await inspectAccessibility(Page(app: app, nodes: many)) { window in
            try await settle(0.6)
            let list = try list(in: window)
            XCTAssertEqual(list.bounds.height, KozmosTreeSelectList.mostHeight, accuracy: 0.5)
            // Twenty-five rows and four of its own are over it.
            let bottom = CGFloat(30 * 44), top = bottom - 44
            XCTAssertLessThanOrEqual(list.contentOffset.y, top - 12 + 0.5, "it is over the top")
            XCTAssertGreaterThanOrEqual(list.contentOffset.y + list.bounds.height, bottom + 12 - 0.5, "it is under the bottom")
        }
    }

    @MainActor func testAShortFieldsListIs256WideFromItsStart() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let app = App("clinic", open: true)
            try await inspectAccessibility(Page(app: app, width: 160).environment(\.layoutDirection, direction)) { window in
                try await settle()
                let list = try list(in: window), box = list.convert(list.bounds, to: window)
                XCTAssertEqual(box.width, 256, "\(direction)")
                XCTAssertEqual(direction == .leftToRight ? box.minX : 390 - box.maxX, 20, "\(direction)")
            }
        }
    }

    /// Held by the field itself or by the app, it is closed while it cannot be
    /// used; the field's own stays closed after.
    @MainActor func testMadeDisabledOrReadOnlyItClosesAndStaysClosed() async throws {
        for lock in [\App.isEnabled, \App.readOnly] as [ReferenceWritableKeyPath<App, Bool>] {
            let app = App("clinic")
            try await inspectAccessibility(Page(app: app, held: false)) { window in
                try await settle()
                XCTAssertTrue(isListed(window), "defaultOpen")
                app[keyPath: lock].toggle()
                try await settle()
                XCTAssertFalse(isListed(window))
                app[keyPath: lock].toggle()
                try await settle()
                XCTAssertFalse(isListed(window), "it opened by itself")
            }
        }
    }

    // MARK: The rows

    private struct Rows: View {
        var value = ""
        var nodes = KozmosTreeSelectTests.types
        var body: some View {
            KozmosTreeSelectList(nodes: nodes, value: value, leavesOnly: false, label: "Client type") { _ in }
                .frame(width: 320).padding(20)
        }
    }

    /// The check is at the end, after the words about the row, and its place is
    /// kept: no word moves as the choice does.
    @MainActor func testTheCheckIsAtTheEndAndMovesNoWords() async throws {
        let nodes = [KozmosTreeNode(id: "a", value: "Aviation", meta: "12 sites"), KozmosTreeNode(id: "b", value: "Retail", meta: "7 sites")]
        let size = CGSize(width: 390, height: 180)
        for (scheme, direction) in [(ColorScheme.light, LayoutDirection.leftToRight), (.dark, .rightToLeft)] {
            let theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: scheme)
            func check(_ value: String) async throws -> CGRect? {
                try await RenderedPixels.render(Rows(value: value, nodes: nodes).environment(\.colorScheme, scheme).environment(\.layoutDirection, direction), size: size)
                    .boundingBox(in: CGRect(origin: .zero, size: size)) { DrawnPixels.matches(theme, tolerance: 30)($0, $1, $2, 255) }
            }
            let first = try await check("a"), second = try await check("b"), none = try await check("")
            let a = try XCTUnwrap(first, "\(scheme): no check"), b = try XCTUnwrap(second)
            XCTAssertNil(none, "\(scheme): a check with no choice")
            XCTAssertEqual(b.midY - a.midY, 44, accuracy: 0.5)
            // The panel 35 in, its row 12 in that, and the check's 16 end 8 from the row's end.
            let middle: CGFloat = 35 + 320 - 12 - 8 - 8
            XCTAssertEqual(direction == .leftToRight ? a.midX : 390 - a.midX, middle, accuracy: 1, "\(direction)")
            XCTAssertEqual(a.width, 11, accuracy: 2)
        }
        func places(_ value: String) -> [CGFloat] { DrawnTexts.read(Rows(value: value, nodes: nodes)).map(\.x) }
        XCTAssertEqual(places("a"), places(""), "the words moved")
        XCTAssertEqual(places("a").count, 2 * 2)
    }

    /// The chosen row is 12 in from the panel, and its corner an option's, 4.
    @MainActor func testTheChosenRowsCornerFitsThePanels() async throws {
        let size = CGSize(width: 390, height: 420), fill = try DrawnPixels.resolved(KozmosColors.semanticsHoverFill, in: .light)
        let isFill: (UInt8, UInt8, UInt8) -> Bool = { DrawnPixels.matches(fill, tolerance: 0)($0, $1, $2, 255) }
        let tree = try await RenderedPixels.render(Rows(value: "aviation"), size: size)
        let list = try await RenderedPixels.render(
            KozmosListbox(options: [KozmosListboxOption(value: "a", label: "Aviation")], selectedValues: .constant(["a"])).frame(width: 320), size: size)
        let inside = CGRect(x: 40, y: 0, width: 310, height: 420)
        let pill = try XCTUnwrap(tree.boundingBox(in: inside, where: isFill), "no fill")
        XCTAssertEqual(pill.minX, 35 + 12, accuracy: 0.34)
        XCTAssertEqual(pill.maxX, 35 + 320 - 12, accuracy: 0.34)
        XCTAssertEqual(pill.height, 44, accuracy: 0.34)
        func corner(_ drawn: RenderedPixels, _ pill: CGRect) throws -> CGFloat {
            try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 40, y: pill.minY + 0.1, width: 310, height: 0.4), where: isFill)).minX - pill.minX
        }
        let option = try XCTUnwrap(list.boundingBox(in: inside, where: isFill), "no option's fill")
        XCTAssertEqual(try corner(tree, pill), try corner(list, option), accuracy: 0.34, "an option's corner")
        XCTAssertLessThan(try corner(tree, pill), 5)
    }

    /// The folder and the file a tree draws are not, and a node's own icon is.
    func testANodesOwnIconAloneIsDrawn() {
        let nodes = [KozmosTreeNode(id: "a", value: "A", children: [KozmosTreeNode(id: "b", value: "B", icon: "building-01")], count: 1300)]
        let rows = KozmosTreeSelectList.withOwnIconsOnly(nodes)
        XCTAssertEqual(rows[0].icon, "")
        XCTAssertEqual(rows[0].children?[0].icon, "building-01")
        XCTAssertEqual(rows[0].countValue, 1300)
        XCTAssertEqual(rows[0].id, "a")
    }

    /// A press on a row, Return and Space: it chooses, and with `leavesOnly`
    /// opens or closes a parent.
    func testWhatAPressChooses() {
        for leavesOnly in [false, true] {
            var chosen: [String] = [], open: Set<String> = ["healthcare"]
            let tree = KozmosTree(nodes: Self.types, selection: .constant(["aviation"]), expandedIds: Binding(get: { open }, set: { open = $0 }))
                .choosing(KozmosTreeChoice(leavesOnly: leavesOnly) { chosen.append($0.id) })
            let rows = KozmosTree.visibleRows(Self.types) { open.contains($0.node.id) }
            func press(_ id: String) { rows.first { $0.node.id == id }.map { tree.activate($0, rows: rows, modifiers: []) } }
            press("clinic")
            XCTAssertEqual(chosen, ["clinic"])
            press("hospital")
            press("work")
            XCTAssertEqual(chosen, ["clinic"], "a disabled row or a section was chosen")
            press("retail")
            XCTAssertEqual(chosen, leavesOnly ? ["clinic"] : ["clinic", "retail"])
            XCTAssertEqual(open, leavesOnly ? ["healthcare", "retail"] : ["healthcare"])
            press("healthcare")
            XCTAssertEqual(chosen.last, leavesOnly ? "clinic" : "healthcare")
            XCTAssertEqual(open, leavesOnly ? ["retail"] : ["healthcare"])
        }
    }

    /// One stop: its press is the choice, and a branch opens by an action.
    @MainActor func testARowIsOneStopAndItsBranchOpensByAnAction() async throws {
        var told: [String] = []
        let row = KozmosTreeDividedRow(node: KozmosTreeNode(id: "h", value: "Healthcare", children: []), depth: 0, isParent: true, open: false, density: .compact,
                                       bleed: 0, divided: false, selected: true, picks: true, onDisclosure: { told.append("open") }) { told.append("choose") }
        try await inspectAccessibility(row) { window in
            XCTAssertEqual(accessibilityElements(window).count, 1, describeAccessibility(window))
            let row = try accessibilityElement(named: "Healthcare", in: window)
            XCTAssertEqual(row.accessibilityValue, "Collapsed")
            XCTAssertTrue(row.accessibilityTraits.contains(.selected))
            XCTAssertTrue(row.accessibilityActivate())
            let expand = try XCTUnwrap(row.accessibilityCustomActions?.first)
            XCTAssertEqual(expand.name, "Expand")
            _ = expand.actionHandler?(expand)
            XCTAssertEqual(told, ["choose", "open"])
        }
    }

    // MARK: VoiceOver

    /// What is wrong is said with the field, as every field's is.
    @MainActor func testVoiceOverHearsWhatIsWrong() async throws {
        let field = KozmosTreeSelect(nodes: Self.types, value: .constant(""), label: "Client type", required: true, errorMessage: "Choose the client's type")
        try await inspectAccessibility(field) { window in
            let said = try accessibilityElement(named: "Client type", in: window)
            XCTAssertEqual(accessibilityError(of: said), "Choose the client's type")
            XCTAssertEqual(said.accessibilityHint, "Required")
        }
    }

    /// One element with the button's own action, named and valued.
    @MainActor func testVoiceOverHearsOneButtonWithThePath() async throws {
        let app = App("clinic")
        try await inspectAccessibility(Page(app: app)) { window in
            XCTAssertEqual(accessibilityElements(window).map(\.accessibilityLabel), ["Client type", "Next"], describeAccessibility(window))
            let field = try accessibilityElement(named: "Client type", in: window)
            XCTAssertEqual(field.accessibilityValue, "Healthcare, Clinic")
            XCTAssertTrue(field.accessibilityTraits.contains(.button))
            XCTAssertTrue(field.accessibilityActivate())
            try await settle()
            XCTAssertTrue(app.open)
            XCTAssertTrue(try XCTUnwrap(views(KozmosFieldPopupView.self, in: window).first).accessibilityViewIsModal, "the page is heard behind it")
            app.value = ""
            app.open = false
            try await settle()
            XCTAssertEqual(try accessibilityElement(named: "Client type", in: window).accessibilityValue, "Select option")
            app.readOnly = true
            app.value = "clinic"
            try await settle()
            let read = try accessibilityElement(named: "Client type", in: window)
            XCTAssertEqual(read.accessibilityValue, "Healthcare, Clinic")
            XCTAssertEqual(read.accessibilityHint, "Read only")
            XCTAssertFalse(read.accessibilityTraits.contains(.button))
            XCTAssertFalse(read.accessibilityTraits.contains(.notEnabled))
        }
    }
    #endif
}
