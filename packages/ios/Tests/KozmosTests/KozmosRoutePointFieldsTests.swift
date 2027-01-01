import SwiftUI
import XCTest
@testable import Kozmos

/// A route whose points are places (decision 345), held to the figures, the
/// words and the rules of `recipes/route-points.ts`, and what its parts took
/// with it: a list's groups, a setup panel with no Continue, and two ways in
/// one row. What a finger and a keyboard do to it is the interaction host's.
final class KozmosRoutePointFieldsTests: XCTestCase {
    private static let door = KozmosRoutePoint(id: "door", value: "Door 6", description: "Ground floor")
    private static let coffee = KozmosRoutePoint(id: "coffee", value: "Coffee", description: "Ground floor")
    private static let library = KozmosRoutePoint(id: "library", value: "Library", description: "Level 2")
    private static let hall = KozmosRoutePoint(id: "hall", value: "Dining Hall", description: "Level 2")

    // MARK: Words

    func testAPointsWordsAreTheRecipes() {
        XCTAssertEqual((0..<3).map { KozmosRoutePointWords.label($0, 3) }, ["From", "Stop", "To"], "one stop has no number")
        XCTAssertEqual((0..<4).map { KozmosRoutePointWords.label($0, 4) }, ["From", "Stop 1", "Stop 2", "To"])
        let none = KozmosRoutePoint(id: "a", value: "")
        XCTAssertEqual((0..<3).map { KozmosRoutePointWords.placeholder(none, $0, 3) },
                       ["Search for a starting point", "Search for a stop", "Search for a destination"])
        XCTAssertEqual(KozmosRoutePointWords.placeholder(KozmosRoutePoint(id: "a", value: "", placeholder: "Where from?"), 0, 2), "Where from?")

        XCTAssertEqual(KozmosRoutePointWords.line(Self.door, "From"), "From · Ground floor")
        XCTAssertEqual(KozmosRoutePointWords.line(KozmosRoutePoint(id: "a", value: "", description: "Ground floor"), "From"), "From",
                       "a place that is not chosen is nowhere")
        XCTAssertEqual(KozmosRoutePointWords.said(Self.door, "From", "Search"), "From, Door 6, Ground floor")
        XCTAssertEqual(KozmosRoutePointWords.said(none, "To", "Search for a destination"), "To, Search for a destination")

        XCTAssertEqual(KozmosRoutePointWords.remove(Self.coffee), "Remove Coffee")
        XCTAssertEqual(KozmosRoutePointWords.remove(KozmosRoutePoint(id: "a", value: "", label: "Halt")), "Remove Halt")
        XCTAssertEqual(KozmosRoutePointWords.remove(none), "Remove stop")
        XCTAssertEqual([KozmosRoutePointWords.move(Self.coffee), KozmosRoutePointWords.move(none)], ["Move Coffee", "Move point"])
        XCTAssertEqual(KozmosRoutePointWords.moved(Self.coffee, 2, 4), "Coffee moved to 2 of 4")
    }

    // MARK: Rules

    /// Nothing typed and nothing moved to, Return chooses nothing.
    func testThePlaceReturnWouldChoose() {
        let places = [
            KozmosListboxOption(value: "a", label: "A", disabled: true), KozmosListboxOption(value: "b", label: "B"),
            KozmosListboxOption(value: "c", label: "C"),
        ]
        XCTAssertNil(KozmosRoutePlaces.active(places, movedTo: nil, query: ""))
        XCTAssertNil(KozmosRoutePlaces.active(places, movedTo: nil, query: "  "))
        XCTAssertEqual(KozmosRoutePlaces.active(places, movedTo: nil, query: "x"), "b", "the first that can be chosen")
        XCTAssertEqual(KozmosRoutePlaces.active(places, movedTo: "c", query: ""), "c")
        XCTAssertNil(KozmosRoutePlaces.active(places, movedTo: "a", query: ""), "it cannot be chosen")
        XCTAssertNil(KozmosRoutePlaces.active(places, movedTo: "gone", query: ""))
        XCTAssertEqual(KozmosRoutePlaces.next(places, from: nil, back: false), "b")
        XCTAssertEqual(KozmosRoutePlaces.next(places, from: nil, back: true), "c")
        XCTAssertEqual(KozmosRoutePlaces.next(places, from: "c", back: false), "b", "past the end, to the first")
        XCTAssertEqual(KozmosRoutePlaces.next(places, from: "b", back: true), "c")
        XCTAssertNil(KozmosRoutePlaces.next([places[0]], from: nil, back: false))
    }

    /// Four from where the finger came down it is a move; past the middle of a
    /// row, the point takes its place, and what it passed makes its room.
    func testAPointIsCarriedPastTheMiddleOfARow() {
        let drag = KozmosRouteDrag(id: "coffee", from: 1, heights: [56, 56, 100, 56], start: 10)
        XCTAssertFalse(drag.moved(to: 13.9).isLifted)
        XCTAssertTrue(drag.moved(to: 14).isLifted)
        XCTAssertTrue(drag.moved(to: 30).moved(to: 10).isLifted, "a move that comes back is a move")

        // Its foot is 120, and the middle of the next, from 128, is 178.
        XCTAssertEqual(drag.moved(to: 10 + 58).to, 1)
        let past = drag.moved(to: 10 + 59)
        XCTAssertEqual(past.to, 2)
        XCTAssertEqual((0..<4).map { past.offset(at: $0) }, [0, 59, -64, 0])
        // Its top is 64, and the middle of the first 28.
        XCTAssertEqual(drag.moved(to: 10 - 36).to, 1)
        let over = drag.moved(to: 10 - 37)
        XCTAssertEqual(over.to, 0)
        XCTAssertEqual((0..<4).map { over.offset(at: $0) }, [64, -37, 0, 0])

        // No further than the list's ends, from 0 to 292.
        XCTAssertEqual([drag.moved(to: -500).by, drag.moved(to: 900).by], [-64, 172])
        XCTAssertEqual([drag.moved(to: -500).to, drag.moved(to: 900).to], [0, 3])
    }

    /// React's `orderByGroup`: what is in no group first, then each group
    /// together, in the order they first appear; the arrows go as it is drawn.
    func testOptionsAreListedByTheirGroup() {
        func option(_ name: String, _ group: String? = nil) -> KozmosListboxOption { KozmosListboxOption(value: name, label: name, group: group) }
        let options = [option("a", "Way"), option("b"), option("c", "Near"), option("d", " Way "), option("e", "  ")]
        XCTAssertEqual(KozmosListboxOption.byGroup(options).map(\.value), ["b", "e", "a", "d", "c"])
        XCTAssertEqual(KozmosListboxOption.byGroup([options[2], options[0]], all: options).map(\.value), ["a", "c"], "filtered, the groups keep their order")
        XCTAssertEqual(KozmosListboxOption.rows(options).map(\.id), ["b", "e", "group:Way", "a", "d", "group:Near", "c"])
        XCTAssertEqual(KozmosListboxOption.rows([options[1]]).map(\.id), ["b"])

        let combobox = KozmosCombobox(value: .constant(""), inputValue: .constant(""), options: options)
        XCTAssertEqual(combobox.filteredOptions.map(\.value), ["b", "e", "a", "d", "c"])
        let full = KozmosMultiSelect(selectedValues: .constant(["b"]), options: options, maxSelected: 1)
        XCTAssertEqual(full.listedOptions.map(\.group), [nil, "  ", "Way", " Way ", "Near"], "an option past the limit keeps its group")
        XCTAssertEqual(full.listedOptions.map(\.disabled), [false, true, true, true, true])
    }

    /// Two ways share the row in a panel under 381 wide, each 136 or more.
    func testTwoWaysShareANarrowPanel() {
        typealias Panel = KozmosRoutePreviewPanel<EmptyView, EmptyView>
        func width(_ count: Int, _ panel: CGFloat, _ text: CGFloat = 1) -> CGFloat { Panel.optionWidth(count, in: panel - 32, textScale: text) }
        XCTAssertEqual(width(2, 353), (353 - 32 - 12) / 2)
        XCTAssertEqual(width(2, 380), (380 - 32 - 12) / 2)
        XCTAssertEqual(width(2, 300), 136)
        XCTAssertEqual([width(2, 381), width(2, 402)], [224, 224])
        XCTAssertEqual([width(1, 353), width(3, 353), width(3, 402)], [224, 224, 224], "one, or more than two, as before")
        XCTAssertEqual(width(3, 260), 228 * 0.78, accuracy: 0.01)
        XCTAssertEqual(width(2, 353, 2), 224, "twice the text needs the whole card")
    }

    #if os(iOS)
    // MARK: Sizes

    private func fields(_ points: [KozmosRoutePoint], editing: String? = nil, query: String = "", options: [KozmosListboxOption] = [],
                        moves: Bool = true, stepped: String? = nil, drag: KozmosRouteDrag? = nil) -> KozmosRoutePointFields {
        KozmosRoutePointFields(
            points: points,
            places: KozmosRoutePlaceEditing(
                editingPointId: editing, query: query, options: options, statusText: nil, pointLabel: KozmosRoutePointWords.label,
                cancelEditLabel: "Cancel", movePointLabel: KozmosRoutePointWords.move, moveUpLabel: "Move up", moveDownLabel: "Move down",
                movedPointLabel: KozmosRoutePointWords.moved, onEditPoint: { _ in }, onSelectPlace: { _, _ in }, onCancelEdit: { _ in },
                onMovePoint: moves ? { _, _ in } : nil
            ),
            swapLabel: "Swap route points", addPointLabel: "Add a stop", removePointLabel: KozmosRoutePointWords.remove,
            onPointChange: { _, _ in }, onSwap: {}, onAddPoint: {}, onRemovePoint: { _ in }, stepped: stepped, drag: drag
        )
    }

    /// What is drawn of a token's colour inside `region` of the group, which
    /// stands at 20, 20 and is 320 wide.
    private struct Drawn {
        let pixels: RenderedPixels
        let scheme: ColorScheme

        @MainActor func box(_ color: Color, _ region: CGRect, _ what: String, line: UInt = #line) throws -> CGRect {
            let wanted = DrawnPixels.matches(try DrawnPixels.resolved(color, in: scheme))
            let found = pixels.boundingBox(in: region.offsetBy(dx: 20, dy: 20)) { wanted($0, $1, $2, 255) }
            return try XCTUnwrap(found, "no \(what)", line: line).offsetBy(dx: -20, dy: -20)
        }
    }

    @MainActor private func draw<V: View>(_ view: V, height: CGFloat, scheme: ColorScheme = .light, direction: LayoutDirection = .leftToRight) async throws -> Drawn {
        let page = ZStack(alignment: .top) {
            KozmosColors.primitivesColorsBackground0
            view.frame(width: 320).padding(.top, 20)
        }
        .environment(\.layoutDirection, direction)
        .environment(\.colorScheme, scheme)
        return Drawn(pixels: try await RenderedPixels.render(page, size: CGSize(width: 360, height: height)), scheme: scheme)
    }

    private func assertBox(_ got: CGRect, _ want: CGRect, _ what: String, line: UInt = #line) {
        for (side, one, other) in [("x", got.minX, want.minX), ("y", got.minY, want.minY), ("width", got.width, want.width), ("height", got.height, want.height)] {
            XCTAssertEqual(one, other, accuracy: 0.7, "\(what)'s \(side): \(got), not \(want)", line: line)
        }
    }

    /// The marks in a column of 24 and the fields from 36, 56 tall and 8 apart;
    /// the start's circle 14, a stop's 12, the end's pin in 20, and a line 2
    /// wide from 16 off one mark's middle to 16 off the next's. In both themes
    /// and both reading directions.
    @MainActor func testTheMarksAndTheFieldsAreTheRecipes() async throws {
        let theme = KozmosColors.primitivesColorsTheme600, grey = KozmosColors.primitivesColorsForeground400
        for (scheme, direction) in [(ColorScheme.light, LayoutDirection.leftToRight), (.dark, .leftToRight), (.light, .rightToLeft)] {
            let drawn = try await draw(fields([Self.door, Self.coffee, Self.hall]), height: 300, scheme: scheme, direction: direction)
            let isTurned = direction == .rightToLeft
            func place(_ box: CGRect) -> CGRect { isTurned ? CGRect(x: 320 - box.maxX, y: box.minY, width: box.width, height: box.height) : box }
            func column(_ y: CGFloat, _ height: CGFloat) -> CGRect { place(CGRect(x: 0, y: y, width: 24, height: height)) }
            let what = "\(scheme), \(direction)"
            assertBox(try drawn.box(theme, column(0, 56), "start"), place(CGRect(x: 5, y: 21, width: 14, height: 14)), "the start, \(what)")
            assertBox(try drawn.box(grey, column(64, 56), "stop"), place(CGRect(x: 6, y: 86, width: 12, height: 12)), "the stop, \(what)")
            let pin = try drawn.box(theme, column(128, 56), "pin")
            XCTAssertEqual(pin.midX, isTurned ? 308 : 12, accuracy: 0.7, what)
            XCTAssertEqual(pin.midY, 156, accuracy: 0.7, what)
            XCTAssertTrue((16...20).contains(pin.height), "the pin is \(pin.height) tall, of 20, \(what)")
            let line = KozmosColors.semanticsBorderSubtle
            assertBox(try drawn.box(line, column(36, 48), "line"), place(CGRect(x: 11, y: 44, width: 2, height: 32)), "the first line, \(what)")
            assertBox(try drawn.box(line, column(100, 48), "line"), place(CGRect(x: 11, y: 108, width: 2, height: 32)), "the second line, \(what)")
            let edge = KozmosColors.semanticsBorderInput
            for (index, top) in [CGFloat(0), 64, 128].enumerated() {
                assertBox(try drawn.box(edge, place(CGRect(x: 30, y: top - 2, width: 292, height: 60)), "field"), place(CGRect(x: 36, y: top, width: 284, height: 56)), "field \(index), \(what)")
            }
            // The dots: two and three, 2.5 each, in a 16 square in the middle of 44, 4 from the field's line.
            let dots = place(CGRect(x: 271 + 14, y: 14, width: 16, height: 28))
            assertBox(try drawn.box(grey, dots, "dots"), place(CGRect(x: 271 + 14 + 4.255, y: 20 + 2.25, width: 7.5, height: 11.5)), "the dots, \(what)")
        }
    }

    /// Two points: the swap beside both, 44 in the pale edge, 12 from them.
    @MainActor func testTheSwapStandsBesideTwoPoints() async throws {
        let drawn = try await draw(fields([Self.door, Self.hall]), height: 220)
        assertBox(try drawn.box(KozmosColors.semanticsBorderSubtle, CGRect(x: 270, y: 0, width: 52, height: 120), "swap"), CGRect(x: 276, y: 38, width: 44, height: 44), "the swap")
        assertBox(try drawn.box(KozmosColors.semanticsBorderInput, CGRect(x: 30, y: -2, width: 240, height: 60), "field"), CGRect(x: 36, y: 0, width: 228, height: 56), "the first field")
    }

    /// A lifted row is on a surface of its own, 8 and 4 past the row, and cuts
    /// the lines there; the one it passed stands in its place.
    @MainActor func testALiftedPointIsOverTheOthers() async throws {
        let four = [Self.door, Self.coffee, Self.library, Self.hall]
        let drag = KozmosRouteDrag(id: "coffee", from: 1, heights: [56, 56, 56, 56], start: 0).moved(to: 50)
        let drawn = try await draw(fields(four, drag: drag), height: 340)
        XCTAssertEqual(drag.to, 2)
        let grey = KozmosColors.primitivesColorsForeground400
        assertBox(try drawn.box(grey, CGRect(x: 0, y: 64 + 50, width: 24, height: 56), "stop"), CGRect(x: 6, y: 64 + 50 + 22, width: 12, height: 12), "the lifted stop")
        assertBox(try drawn.box(grey, CGRect(x: 0, y: 70, width: 24, height: 36), "stop"), CGRect(x: 6, y: 86, width: 12, height: 12), "the passed stop")
        let across = try drawn.box(KozmosColors.semanticsHoverFill, CGRect(x: 262, y: 64 + 50 + 20, width: 56, height: 16), "held dots")
        let down = try drawn.box(KozmosColors.semanticsHoverFill, CGRect(x: 285, y: 64 + 50 + 2, width: 16, height: 52), "held dots")
        XCTAssertEqual([across.minX, across.maxX, down.minY, down.maxY], [271, 315, 64 + 50 + 6, 64 + 50 + 50], "the dots under a finger")
    }

    /// No Continue while there is nothing to go on with.
    @MainActor func testASetupPanelMayHaveNoContinue() async throws {
        func panel(_ onContinue: (() -> Void)?) -> some View {
            KozmosRouteSetupPanel(ready: true, continueLabel: "Show route", onContinue: onContinue, onClose: {}) { Text("Points") }
        }
        for (onContinue, names) in [({} as (() -> Void)?, ["Close route setup", "Show route"]), (nil, ["Close route setup"])] {
            try await inspectAccessibility(panel(onContinue)) { window in
                let buttons = accessibilityElements(window).filter { $0.accessibilityTraits.contains(.button) }.compactMap(\.accessibilityLabel)
                XCTAssertEqual(buttons.sorted(), names)
            }
        }
    }

    // MARK: VoiceOver

    /// The app's side of the group: it does what it is asked.
    private struct Route: View {
        @State var points: [KozmosRoutePoint]
        var refuses = false
        /// A moved point goes to the end, wherever it was asked to go.
        var toTheEnd = false
        var presentation = KozmosRoutePresentation.standalone

        var body: some View {
            KozmosRoutingInputGroup(
                points: points, presentation: presentation,
                onPointChange: { _, _ in }, onEditPoint: { _ in },
                onSwap: { points.reverse() }, onAddPoint: {},
                onRemovePoint: { id in points.removeAll { $0.id == id } },
                onMovePoint: { id, index in
                    guard !refuses, let from = points.firstIndex(where: { $0.id == id }) else { return }
                    let point = points.remove(at: from)
                    points.insert(point, at: toTheEnd ? points.count : index)
                }
            )
        }
    }

    /// Each point is one button that says what it is, where it is and its
    /// place; its X and its dots are buttons, and the marks say nothing. Move
    /// up and Move down are its actions, and its dots'.
    @MainActor func testWhatARoutesPointsSay() async throws {
        try await inspectAccessibility(Route(points: [Self.door, Self.coffee, Self.hall])) { window in
            let elements = accessibilityElements(window)
            XCTAssertEqual(elements.map { $0.accessibilityLabel ?? "?" }, [
                "From, Door 6, Ground floor", "Move Door 6", "Stop, Coffee, Ground floor", "Remove Coffee", "Move Coffee",
                "To, Dining Hall, Level 2", "Move Dining Hall", "Add a stop",
            ])
            XCTAssertTrue(elements.allSatisfy { $0.accessibilityTraits.contains(.button) })
            let actions = elements.map { ($0.accessibilityCustomActions ?? []).map(\.name) }
            XCTAssertEqual(actions, [["Move down"], ["Move down"], ["Move up", "Move down"], [], ["Move up", "Move down"], ["Move up"], ["Move up"], []])
        }
        try await inspectAccessibility(Route(points: [Self.door, Self.hall])) { window in
            let elements = accessibilityElements(window)
            XCTAssertEqual(Set(elements.map { $0.accessibilityLabel ?? "?" }),
                           ["From, Door 6, Ground floor", "To, Dining Hall, Level 2", "Swap route points", "Add a stop"])
            XCTAssertTrue(elements.allSatisfy { ($0.accessibilityCustomActions ?? []).isEmpty }, "two are turned round, not moved")
        }
    }

    @MainActor private func act(_ name: String, on label: String, in window: UIWindow) async throws {
        let element = try accessibilityElement(named: label, in: window)
        let action = try XCTUnwrap((element.accessibilityCustomActions ?? []).first { $0.name == name }, "\(label) has no \(name)")
        if let handler = action.actionHandler { _ = handler(action) } else { _ = (action.target as? NSObject)?.perform(action.selector, with: action) }
        try await Task.sleep(nanoseconds: 200_000_000)
    }

    /// Said once the app has moved the point, and not when it did not.
    @MainActor func testVoiceOverMovesAPointAndHearsWhereItIs() async throws {
        let was = KozmosVoiceOver.say
        defer { KozmosVoiceOver.say = was }
        var said: [String] = []
        KozmosVoiceOver.say = { words, _ in said.append(words) }
        let sent = SentEvents(), four = [Self.door, Self.coffee, Self.library, Self.hall]
        try await inspectAccessibility(Route(points: four).environment(\.kozmosAnalytics, sent.tracker)) { window in
            try await act("Move down", on: "Stop 1, Coffee, Ground floor", in: window)
            XCTAssertEqual(said, ["Coffee moved to 3 of 4"])
            try await act("Move up", on: "Move Dining Hall", in: window)
            XCTAssertEqual(said, ["Coffee moved to 3 of 4", "Dining Hall moved to 3 of 4"])
            _ = try accessibilityElement(named: "To, Coffee, Ground floor", in: window)
        }
        XCTAssertEqual(sent.take(), ["RoutingInputGroup point_moved pointId=coffee", "RoutingInputGroup point_moved pointId=hall"])
        said = []
        try await inspectAccessibility(Route(points: four, refuses: true)) { window in
            try await act("Move down", on: "Stop 1, Coffee, Ground floor", in: window)
            XCTAssertEqual(said, [])
        }
        try await inspectAccessibility(Route(points: four, toTheEnd: true)) { window in
            try await act("Move down", on: "Stop 1, Coffee, Ground floor", in: window)
            _ = try accessibilityElement(named: "To, Coffee, Ground floor", in: window)
            XCTAssertEqual(said, [], "it is not where it was asked to go")
        }
    }

    /// The dots activated give Move up and Move down in the place of the row's
    /// buttons.
    @MainActor func testVoiceOverPressesAPointsDots() async throws {
        try await inspectAccessibility(Route(points: [Self.door, Self.coffee, Self.hall])) { window in
            XCTAssertTrue(try accessibilityElement(named: "Move Coffee", in: window).accessibilityActivate())
            try await Task.sleep(nanoseconds: 200_000_000)
            XCTAssertEqual(accessibilityElements(window).map { $0.accessibilityLabel ?? "?" }, [
                "From, Door 6, Ground floor", "Move Door 6", "Stop, Coffee, Ground floor", "Move up", "Move down",
                "To, Dining Hall, Level 2", "Move Dining Hall", "Add a stop",
            ])
        }
    }

    /// Each says what it did, once, and no button's own click beside it.
    @MainActor func testARoutesPointsTellAnalyticsWhatTheyDid() async throws {
        let sent = try await eventsSent(by: Route(points: [Self.door, Self.coffee, Self.hall]), pressing: ["Add a stop", "Remove Coffee", "Swap route points", "To, Door 6, Ground floor"])
        XCTAssertEqual(sent, [
            ["RoutingInputGroup point_added"], ["RoutingInputGroup point_removed pointId=coffee"], ["RoutingInputGroup points_swapped"], [],
        ])
    }

    /// In a panel that is the card, it draws none of its own; nor do points
    /// typed in where they stand.
    @MainActor func testAHostedGroupDrawsNoCard() async throws {
        let points = [Self.door, Self.hall]
        func heights(_ presentation: KozmosRoutePresentation) -> [CGFloat] {
            let typed = KozmosRoutingInputGroup(points: points, onPointChange: { _, _ in }, presentation: presentation)
            return [AnyView(Route(points: points, presentation: presentation)), AnyView(typed)].map {
                UIHostingController(rootView: $0.frame(width: 360).fixedSize(horizontal: false, vertical: true)).sizeThatFits(in: CGSize(width: 360, height: 1000)).height
            }
        }
        let hosted = heights(.hosted), own = heights(.standalone)
        XCTAssertEqual(hosted[0], 56 + 8 + 56 + 4 + 44, accuracy: 0.5)
        XCTAssertEqual(zip(own, hosted).map { $0 - $1 }, [34, 34], "16 and the line, over and under")
    }
    #endif
}
