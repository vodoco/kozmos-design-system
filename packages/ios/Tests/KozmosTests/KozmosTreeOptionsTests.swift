import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-467: an app can hold which rows of a tree are open, set its indent, give
/// a row an icon of its own, and draw a Tag beside its name and buttons at its
/// end, as React's tree lets it.
final class KozmosTreeOptionsTests: XCTestCase {
    private static let nodes = [
        KozmosTreeNode(id: "west", value: "West Wing", children: [
            .section("POI", id: "poi", children: [
                KozmosTreeNode(id: "cafe", value: "Cafe", children: [KozmosTreeNode(id: "bar", value: "Bar")]),
                KozmosTreeNode(id: "lobby", value: "Lobby"),
            ]),
        ]),
        KozmosTreeNode(id: "east", value: "East Wing", children: [KozmosTreeNode(id: "hall", value: "Hall")]),
        KozmosTreeNode(id: "roof", value: "Roof"),
    ]

    private func rows(_ open: Set<String>) -> [KozmosTree.Row] { KozmosTree.visibleRows(Self.nodes) { open.contains($0.node.id) } }
    private func row(_ id: String, _ open: Set<String> = ["west", "cafe", "east"]) throws -> KozmosTree.Row { try XCTUnwrap(rows(open).first { $0.node.id == id }) }

    // MARK: - Open rows

    /// A press asks the app and changes nothing itself: neither the rows drawn
    /// nor, in a tree of several, what is selected under the row.
    func testAPressAsksTheAppWhichRowsAreOpen() throws {
        var asked: [Set<String>] = [], selected: [Set<String>] = []
        func tree(_ mode: KozmosTreeSelectionMode, checkable: Bool = false) -> KozmosTree {
            KozmosTree(nodes: Self.nodes, selectionMode: mode, selection: Binding(get: { ["cafe"] }, set: { selected.append($0) }), checkable: checkable,
                       expandedIds: Binding(get: { ["west"] }, set: { asked.append($0) }))
        }
        tree(.single).activate(try row("east"), rows: rows(["west"]), modifiers: [])
        tree(.single).activate(try row("west"), rows: rows(["west"]), modifiers: [])
        XCTAssertEqual(asked, [["west", "east"], []])
        XCTAssertEqual(selected, [["east"], ["west"]])
        asked = []; selected = []
        tree(.multiple).toggleOpen(try row("west"))
        XCTAssertEqual(asked, [[]])
        XCTAssertEqual(selected, [], "its rows left the selection before the app closed it")
        tree(.multiple, checkable: true).activate(try row("west"), rows: rows(["west"]), modifiers: [])
        XCTAssertEqual(asked, [[]], "a checkable row's press opens nothing")
    }

    func testWhatIsUnderAClosedParentLeavesTheSelection() {
        func kept(_ closed: Set<String>, _ selection: Set<String>) -> Set<String> { KozmosTreeSelection.hiding(closed: closed, in: Self.nodes, from: selection) }
        let all: Set<String> = ["west", "cafe", "bar", "lobby", "hall", "roof", "elsewhere"]
        XCTAssertEqual(kept(["west"], all), ["west", "hall", "roof", "elsewhere"], "past a section, and all the way down")
        XCTAssertEqual(kept(["cafe", "east"], all), ["west", "cafe", "lobby", "roof", "elsewhere"])
        XCTAssertEqual(kept([], all), all)
        XCTAssertEqual(kept(["roof", "unknown"], all), all)
    }

    #if os(iOS)
    private final class Model: ObservableObject {
        @Published var open: Set<String> = ["west", "cafe"]
        @Published var selection: Set<String> = ["bar", "roof"]
    }

    private struct Held: View {
        @ObservedObject var model: Model
        let mode: KozmosTreeSelectionMode
        let checkable: Bool
        var body: some View {
            KozmosTree(nodes: KozmosTreeOptionsTests.nodes, selectionMode: mode, selection: $model.selection, checkable: checkable, expandedIds: $model.open)
        }
    }

    /// The tree draws the rows the app says are open, and when the app closes a
    /// parent its rows leave the selection of a tree of several; one of a single
    /// row, or of checks, keeps them.
    @MainActor func testTheTreeDrawsWhatTheAppHolds() async throws {
        for (mode, checkable, left) in [(KozmosTreeSelectionMode.multiple, false, Set(["roof"])), (.single, false, ["bar", "roof"]), (.multiple, true, ["bar", "roof"])] {
            let model = Model()
            let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
            window.rootViewController = UIHostingController(rootView: Held(model: model, mode: mode, checkable: checkable))
            window.isHidden = false
            defer { window.isHidden = true }
            func drawn() async throws -> [String] {
                try await Task.sleep(nanoseconds: 300_000_000)
                window.layoutIfNeeded()
                return DrawnTexts.read(layersOf: window).map(\.words)
            }
            let open = try await drawn()
            XCTAssertEqual(open, ["West Wing", "POI", "Cafe", "Bar", "Lobby", "East Wing", "Roof"])
            XCTAssertEqual(model.selection, ["bar", "roof"])
            model.open = ["east", "cafe"]
            let shut = try await drawn()
            XCTAssertEqual(shut, ["West Wing", "East Wing", "Hall", "Roof"])
            XCTAssertEqual(model.selection, left, "\(mode), checkable \(checkable)")
        }
    }

    /// Each level stands in by it, a section's heading as its rows do.
    @MainActor func testEachLevelStandsInByTheIndent() throws {
        func starts(_ tree: KozmosTree) -> [String: CGFloat] {
            Dictionary(DrawnTexts.read(tree).map { ($0.words, $0.x) }) { first, _ in first }
        }
        let open = Binding.constant(Set(["west", "cafe"]))
        let plain = starts(KozmosTree(nodes: Self.nodes, expandedIds: open)), narrow = starts(KozmosTree(nodes: Self.nodes, expandedIds: open, indent: 8))
        for (name, depth) in [("West Wing", 0.0), ("POI", 1), ("Cafe", 1), ("Lobby", 1), ("Bar", 2)] {
            let was = try XCTUnwrap(plain[name], name), now = try XCTUnwrap(narrow[name], name)
            XCTAssertEqual(was - now, 12 * depth, accuracy: 0.5, name)
        }
    }

    // MARK: - VoiceOver

    /// Each action is a stop of its own after the row, and neither is pressed
    /// for the other; hidden, it is still there; and the row is heard as it was.
    @MainActor func testEachActionIsAStopOfItsOwn() async throws {
        for (visibility, selected) in [(KozmosTreeActionsVisibility.always, false), (.auto, false), (.auto, true)] {
            var pressed: [String] = []
            let actions = AnyView(Group {
                KozmosIconButton(iconName: "lock-01") { pressed.append("lock") }.accessibilityLabel("Lock")
                KozmosIconButton(iconName: "trash-01") { pressed.append("delete") }.accessibilityLabel("Delete")
            })
            let row = KozmosTreeDividedRow(node: KozmosTreeNode(value: "West Wing", children: Self.nodes, icon: "building-01"), depth: 0, isParent: true, open: true, density: .default,
                                           bleed: 0, divided: false, selected: selected, disclosurePosition: .end, actions: actions, actionsVisibility: visibility) { pressed.append("row") }
            try await inspectAccessibility(row.frame(width: 320)) { window in
                let found = accessibilityElements(window)
                XCTAssertEqual(found.map { $0.accessibilityLabel ?? "" }, ["West Wing", "Lock", "Delete"], "\(visibility): \(describeAccessibility(window))")
                XCTAssertEqual(found.first?.accessibilityValue, "Expanded")
                XCTAssertEqual(found.first?.accessibilityTraits.contains(.selected), selected)
                for element in found {
                    XCTAssertTrue(element.accessibilityActivate())
                    try await Task.sleep(nanoseconds: 100_000_000)
                }
                XCTAssertEqual(pressed, ["row", "lock", "delete"], "\(visibility), selected \(selected)")
            }
        }
    }

    // MARK: - Drawing

    /// The app's own drawing stands where a note does, after the name or under
    /// it; a node's own note wins, and nil draws none.
    @MainActor func testTheAppsOwnNoteStandsWhereANoteDoes() throws {
        let nodes = [KozmosTreeNode(id: "a", value: "Atrium"), KozmosTreeNode(id: "b", value: "Bridge", meta: "Its own"), KozmosTreeNode(id: "c", value: "Court")]
        for placement in [KozmosTreeMetaPlacement.inline, .below] {
            let texts = DrawnTexts.read(KozmosTree(nodes: nodes, metaPlacement: placement, renderMeta: { $0.id == "c" ? nil : AnyView(Text("Draft")) }))
            XCTAssertEqual(texts.map(\.words).sorted(), ["Atrium", "Bridge", "Court", "Draft", "Its own"], "\(placement)")
            let name = try XCTUnwrap(texts.first { $0.words == "Atrium" }), note = try XCTUnwrap(texts.first { $0.words == "Draft" }), own = try XCTUnwrap(texts.first { $0.words == "Its own" })
            XCTAssertEqual(note.size, own.size, "words with no look of their own take the note's")
            if placement == .inline {
                XCTAssertGreaterThan(note.x, 300)
                XCTAssertEqual(try XCTUnwrap(note.baselines.first), try XCTUnwrap(name.baselines.first), accuracy: 2)
            } else {
                XCTAssertEqual(note.x, name.x, accuracy: 0.5)
                XCTAssertGreaterThan(try XCTUnwrap(note.baselines.first), try XCTUnwrap(name.baselines.first) + 12)
            }
        }
    }
    #endif

    @MainActor private func draw(_ node: KozmosTreeNode = KozmosTreeNode(value: "West"), parent: Bool = false, selected: Bool = false, focused: Bool = false,
                                 at position: KozmosTreeDisclosurePosition = .start, _ actions: AnyView? = nil, _ visibility: KozmosTreeActionsVisibility = .always,
                                 _ scheme: ColorScheme = .light, _ direction: LayoutDirection = .leftToRight) throws -> DrawnPixels {
        try DrawnPixels.draw(
            KozmosTreeDividedRow(node: node, depth: 0, isParent: parent, open: false, density: .default, bleed: 0, divided: false, selected: selected, focused: focused,
                                 disclosurePosition: position, actions: actions, actionsVisibility: visibility) {}
                .frame(width: 320).background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme).environment(\.layoutDirection, direction), scale: 2)
    }

    private func isRed(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { r > 200 && g < 90 && b < 90 }
    private func reds(_ drawn: DrawnPixels) -> [CGRect] {
        var found: [CGRect] = [], x: CGFloat = 0
        while x < drawn.size.width, let next = drawn.boundingBox(in: CGRect(x: x, y: 0, width: drawn.size.width - x, height: drawn.size.height), where: isRed) {
            // One block at a time: to the first column with none of it.
            var end = next.minX
            while end < drawn.size.width, isRed(drawn.pixel(at: CGPoint(x: end, y: next.midY)).r, drawn.pixel(at: CGPoint(x: end, y: next.midY)).g, drawn.pixel(at: CGPoint(x: end, y: next.midY)).b, 255) { end += 0.5 }
            if let one = drawn.boundingBox(in: CGRect(x: next.minX, y: 0, width: end - next.minX, height: drawn.size.height), where: isRed) { found.append(one) }
            x = end + 0.5
        }
        return found
    }
    private func block(_ width: CGFloat, _ height: CGFloat = 28) -> some View { Color(red: 1, green: 0, blue: 0).frame(width: width, height: height) }

    /// What is drawn 28 stands 8 from the row's end and 16 from the next, each
    /// in 44 of the row; a wider one has 8 at each side; the row is no taller;
    /// and a chevron at the end is after them all.
    @MainActor func testActionsStandAtTheRowsEnd() throws {
        let plain = try draw()
        XCTAssertEqual(plain.size.height, 44)
        let two = try draw(nil ?? KozmosTreeNode(value: "West"), AnyView(Group { block(28); block(28) }))
        XCTAssertEqual(two.size.height, 44, "the row is taller")
        XCTAssertEqual(reds(two), [CGRect(x: 240, y: 8, width: 28, height: 28), CGRect(x: 284, y: 8, width: 28, height: 28)])
        let wide = try draw(KozmosTreeNode(value: "West"), AnyView(Group { block(28); block(80, 32) }))
        XCTAssertEqual(wide.size.height, 44)
        XCTAssertEqual(reds(wide), [CGRect(x: 188, y: 8, width: 28, height: 28), CGRect(x: 232, y: 6, width: 80, height: 32)])
        XCTAssertEqual(reds(try draw(KozmosTreeNode(value: "West"), AnyView(block(44, 44)))), [CGRect(x: 276, y: 0, width: 44, height: 44)])
        // The chevron keeps its place, 16 from 296, and the action is 8 before it.
        let parent = KozmosTreeNode(value: "West", children: Self.nodes)
        let end = try draw(parent, parent: true, at: .end, AnyView(block(28))), bare = try draw(parent, parent: true, at: .end)
        XCTAssertEqual(reds(end), [CGRect(x: 260, y: 8, width: 28, height: 28)])
        for region in [CGRect(x: 292, y: 0, width: 28, height: 44), CGRect(x: 0, y: 0, width: 200, height: 44)] {
            XCTAssertEqual(end.cropped(to: region).largestDifference(from: bare.cropped(to: region)), 0, "\(region)")
        }
        let mirrored = try draw(KozmosTreeNode(value: "West"), AnyView(block(28)), .always, .light, .rightToLeft)
        XCTAssertEqual(reds(mirrored), [CGRect(x: 8, y: 8, width: 28, height: 28)])
    }

    /// The pill of a selected row and the keyboard's ring are round its actions
    /// too, as they are round a row with none.
    @MainActor func testThePillAndTheRingAreRoundThem() throws {
        for scheme in [ColorScheme.light, .dark] {
            for (selected, focused) in [(true, false), (false, true)] {
                let plain = try draw(selected: selected, focused: focused, nil, .always, scheme)
                let clear = try draw(selected: selected, focused: focused, AnyView(Color.clear.frame(width: 28, height: 28)), .always, scheme)
                XCTAssertEqual(clear.largestDifference(from: plain), 0, "\(scheme), selected \(selected), focused \(focused)")
            }
        }
    }

    /// `.auto` draws them on the row that is selected or has the keyboard, and
    /// keeps their room on every other.
    @MainActor func testAutoShowsThemOnTheRowInUse() throws {
        let long = KozmosTreeNode(value: "The long gallery of the west wing, second floor", meta: "Draft")
        for (selected, focused) in [(false, false), (true, false), (false, true)] {
            let drawn = try draw(long, selected: selected, focused: focused, AnyView(block(28)), .auto), always = try draw(long, selected: selected, focused: focused, AnyView(block(28)))
            XCTAssertEqual(reds(always).count, 1)
            XCTAssertEqual(reds(drawn).count, selected || focused ? 1 : 0, "selected \(selected), focused \(focused)")
            let before = CGRect(x: 0, y: 0, width: 276, height: 44)
            XCTAssertEqual(drawn.cropped(to: before).largestDifference(from: always.cropped(to: before)), 0, "the row moved")
        }
    }

    /// A node's own icon at 16 in the muted grey, where its folder or file was;
    /// an empty name draws none, and the name begins there.
    @MainActor func testARowsOwnIcon() throws {
        XCTAssertNil(KozmosTreeNode(value: "West").icon)
        XCTAssertNil(KozmosTreeNode(value: "West", count: 2).icon)
        for scheme in [ColorScheme.light, .dark] {
            func drawn(_ icon: String?) throws -> DrawnPixels { try draw(KozmosTreeNode(value: "West", icon: icon), nil, .always, scheme) }
            let plain = try drawn(nil), own = try drawn("building-01"), none = try drawn("")
            let mark = try DrawnPixels.draw(KozmosPartMark("building-01", size: 16).foregroundColor(KozmosFieldLook.muted(disabled: false)).background(KozmosColors.primitivesColorsBackground0)
                .environment(\.colorScheme, scheme), scale: 2)
            let place = CGRect(x: 32, y: 14, width: 16, height: 16), after = CGRect(x: 52, y: 0, width: 268, height: 44)
            XCTAssertLessThanOrEqual(try XCTUnwrap(own.cropped(to: place).largestDifference(from: mark)), 3, "\(scheme)")
            XCTAssertEqual(own.cropped(to: after).largestDifference(from: plain.cropped(to: after)), 0, "\(scheme): the name moved")
            let shifted = CGRect(x: 28, y: 0, width: 200, height: 44)
            XCTAssertEqual(none.cropped(to: shifted).largestDifference(from: plain.cropped(to: shifted.offsetBy(dx: 24, dy: 0))), 0, "\(scheme): the name does not begin where the icon was")
        }
    }
}
