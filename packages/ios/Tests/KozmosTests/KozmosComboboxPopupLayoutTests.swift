import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-417: a list in the page under its field, or over the page, as React's
/// `popupLayout`. As Compose's `KozmosComboboxPopupLayoutTest`. Real presses
/// and a real keyboard are the interaction host's.
final class KozmosComboboxPopupLayoutTests: XCTestCase {
    private let screen = CGRect(x: 0, y: 40, width: 390, height: 760)

    func testTheListIsUnderItsFieldAndOverItWhereThereIsMoreRoom() {
        func frame(_ y: CGFloat, tall: CGFloat, width: CGFloat = 300, x: CGFloat = 20) -> CGRect {
            KozmosFieldPopupPlace(field: CGRect(x: x, y: y, width: width, height: 44), visible: screen).frame { min($0, tall) }
        }
        XCTAssertEqual(frame(100, tall: 200), CGRect(x: 20, y: 150, width: 300, height: 200), "6 under it, and as wide")
        XCTAssertEqual(frame(700, tall: 200), CGRect(x: 20, y: 494, width: 300, height: 200), "over it, 6 from it")
        XCTAssertEqual(frame(300, tall: 900).maxY, 792, "8 clear of what is seen, at the most")
        XCTAssertEqual(frame(600, tall: 900).minY, 48)
        XCTAssertEqual(frame(560, tall: 180).minY, 610, "under it while it fits there")
        XCTAssertEqual(frame(100, tall: 50, x: 85).minX, 82, "8 clear of its sides")
        XCTAssertEqual(frame(100, tall: 50, width: 390, x: 0), CGRect(x: 0, y: 150, width: 390, height: 50), "a field of the whole width keeps its list on it")
    }

    #if os(iOS)
    private final class App: ObservableObject {
        @Published var value = ""
        @Published var query = ""
        @Published var open = false
        @Published var shown = true
        var opened: [Bool] = []
    }

    /// A field with a page under it, or over it.
    private struct Page: View {
        @ObservedObject var app: App
        var layout: KozmosComboboxPopupLayout?
        var atTheEnd = false
        var options = ["Lobby", "Gate 12", "Security"]
        var helperText: String?

        var body: some View {
            VStack(alignment: .leading, spacing: 20) {
                if atTheEnd { Spacer() }
                if app.shown {
                    if let layout {
                        KozmosCombobox(value: $app.value, inputValue: $app.query, options: listed, label: "From", helperText: helperText,
                                       expanded: open, popupLayout: layout)
                    } else {
                        KozmosCombobox(value: $app.value, inputValue: $app.query, options: listed, label: "From", helperText: helperText, expanded: open)
                    }
                }
                Button("Next") {}
                if !atTheEnd { Spacer() }
            }
            .padding(20)
        }

        private var listed: [KozmosListboxOption] { options.map { .init(value: $0.lowercased(), label: $0) } }
        private var open: Binding<Bool> { Binding(get: { app.open }, set: { app.open = $0; app.opened.append($0) }) }
    }

    @MainActor private func frame(_ name: String, in window: UIWindow) throws -> CGRect {
        try accessibilityElement(named: name, in: window).accessibilityFrame
    }

    @MainActor private func names(_ window: UIWindow) -> [String] { accessibilityElements(window).compactMap(\.accessibilityLabel) }
    private func settle() async throws { try await Task.sleep(nanoseconds: 250_000_000) }

    @MainActor private func views<V: UIView>(_ type: V.Type, in view: UIView) -> [V] {
        (view as? V).map { [$0] } ?? view.subviews.flatMap { views(type, in: $0) }
    }

    /// The field, from its input to its last button, 44 tall.
    @MainActor private func field(in window: UIWindow) throws -> CGRect {
        let anchor = try XCTUnwrap(views(KozmosFieldPopupAnchorView.self, in: window).first, "no list over the page")
        return anchor.convert(anchor.bounds, to: window)
    }

    /// The list's box: this host makes no elements of what a list scrolls.
    @MainActor private func box(in window: UIWindow) throws -> CGRect {
        let popup = try XCTUnwrap(views(KozmosFieldPopupView.self, in: window).first, "no list over the page")
        let rows = try XCTUnwrap(views(UIScrollView.self, in: popup).first, "no rows")
        return rows.convert(rows.bounds, to: window)
    }

    /// GAP-598: an arrow goes on from the row the last was on, round the ends.
    func testAnArrowGoesOnFromTheRowTheLastWasOn() {
        let rows = ["lobby", "gate", "action:map"]
        XCTAssertEqual(KozmosCombobox.row(after: nil, in: rows, back: false), "lobby")
        XCTAssertEqual(KozmosCombobox.row(after: nil, in: rows, back: true), "action:map")
        XCTAssertEqual(KozmosCombobox.row(after: "gate", in: rows, back: false), "action:map")
        XCTAssertEqual(KozmosCombobox.row(after: "gate", in: rows, back: true), "lobby")
        XCTAssertEqual(KozmosCombobox.row(after: "action:map", in: rows, back: false), "lobby")
        XCTAssertEqual(KozmosCombobox.row(after: "lobby", in: rows, back: true), "action:map")
        XCTAssertEqual(KozmosCombobox.row(after: "filtered out", in: rows, back: false), "lobby")
        XCTAssertNil(KozmosCombobox.row(after: nil, in: [], back: true))
    }

    /// The row a list is on before an arrow moves it, as React's
    /// `firstAutomaticKey`: the choice, or the next where that is disabled,
    /// else the first that can be chosen, and never a command.
    func testAListStartsOnTheChoiceElseOnItsFirstOption() {
        func start(_ chosen: String?, off: Set<String> = []) -> String? {
            KozmosCombobox.firstRow(of: ["lobby", "gate", "security"].map { .init(value: $0, label: $0, disabled: off.contains($0)) }, from: chosen)
        }
        XCTAssertEqual(start(nil), "lobby")
        XCTAssertEqual(start(nil, off: ["lobby"]), "gate")
        XCTAssertEqual(start("gate"), "gate")
        XCTAssertEqual(start("gate", off: ["gate"]), "security")
        XCTAssertEqual(start("security", off: ["security"]), "lobby", "round to the first")
        XCTAssertEqual(start("elsewhere"), "lobby")
        XCTAssertNil(start("gate", off: ["lobby", "gate", "security"]))
        XCTAssertNil(KozmosCombobox.firstRow(of: [], from: nil), "commands alone: none is on")
    }

    /// A field's arrows mark a command as they mark an option.
    func testTheActiveRowMayBeACommand() {
        let map = KozmosPickerAction(id: "map", label: "Choose on the map") {}, off = KozmosPickerAction(id: "off", label: "Off", disabled: true) {}
        let list = KozmosListbox(options: [], actions: [map, off], activeValue: "action:map")
        XCTAssertTrue(list.marks(map))
        XCTAssertFalse(list.marks(off))
        XCTAssertFalse(KozmosListbox(options: [], actions: [off], activeValue: "action:off").marks(off))
        XCTAssertFalse(KozmosListbox(options: [], disabled: true, actions: [map], activeValue: "action:map").marks(map))
    }

    @MainActor func testOverlaidItIsUnderItsFieldAndMovesNothing() async throws {
        let app = App()
        try await inspectAccessibility(Page(app: app, layout: .overlay)) { window in
            let next = try frame("Next", in: window)
            app.open = true
            try await settle()
            XCTAssertEqual(try frame("Next", in: window), next, "the page is where it was")
            let field = try self.field(in: window), box = try self.box(in: window)
            XCTAssertEqual(field.size, CGSize(width: 350, height: 44))
            XCTAssertEqual(box, CGRect(x: field.minX, y: field.maxY + 6, width: 350, height: 3 * 44 + 2 * 2 + 2 * 12), "under it, as wide, and its rows' height")
            let list = try XCTUnwrap(views(KozmosFieldPopupView.self, in: window).first)
            XCTAssertNotNil(list.hitTest(CGPoint(x: box.midX, y: box.midY), with: nil))
            XCTAssertNil(list.hitTest(CGPoint(x: field.midX, y: field.midY), with: nil), "the rest of the page is the page's")
            XCTAssertNil(list.hitTest(CGPoint(x: 200, y: 700), with: nil))
            app.open = false
            try await settle()
            XCTAssertEqual(names(window), ["Open options", "Next"])
            XCTAssertEqual(views(KozmosFieldPopupView.self, in: window).count, 0, "nothing is left over the page")
        }
    }

    /// The default, which an old call is.
    @MainActor func testInlineItIsInThePage() async throws {
        for layout in [nil, .inline] as [KozmosComboboxPopupLayout?] {
            let app = App()
            try await inspectAccessibility(Page(app: app, layout: layout)) { window in
                let next = try frame("Next", in: window)
                app.open = true
                try await settle()
                XCTAssertGreaterThan(try frame("Next", in: window).minY, next.minY + 100, "\(String(describing: layout)) moves the page down")
                XCTAssertEqual(views(KozmosFieldPopupView.self, in: window).count, 0)
            }
        }
    }

    @MainActor func testWithNoRoomUnderItsFieldItIsOverIt() async throws {
        let app = App()
        app.open = true
        try await inspectAccessibility(Page(app: app, layout: .overlay, atTheEnd: true)) { window in
            let field = try self.field(in: window)
            XCTAssertEqual(field.minY - (try box(in: window)).maxY, 6, accuracy: 0.5)
        }
    }

    /// It opens as the field takes the focus, which it leaves it, and closes
    /// as the focus goes.
    @MainActor func testItIsOpenWhileTheFieldHasTheFocus() async throws {
        let app = App()
        try await inspectAccessibility(Page(app: app, layout: .overlay)) { window in
            let field = try XCTUnwrap(views(UITextField.self, in: window).first)
            XCTAssertTrue(field.becomeFirstResponder())
            try await settle()
            XCTAssertEqual(app.opened, [true])
            XCTAssertNoThrow(try box(in: window))
            XCTAssertTrue(field.isFirstResponder, "the list takes no focus")
            app.open = false
            try await settle()
            XCTAssertTrue(field.isFirstResponder, "nor does its closing")
            app.open = true
            try await settle()
            XCTAssertTrue(field.resignFirstResponder())
            try await settle()
            XCTAssertEqual(app.opened, [true, false])
        }
    }

    @MainActor func testAPressOutsideClosesItAndOneOnTheFieldIsTheFields() async throws {
        let app = App()
        app.open = true
        try await inspectAccessibility(Page(app: app, layout: .overlay)) { window in
            let list = try XCTUnwrap(views(KozmosFieldPopupView.self, in: window).first)
            let field = try self.field(in: window), row = try box(in: window)
            list.pressed(at: CGPoint(x: field.midX, y: field.midY))
            list.pressed(at: CGPoint(x: field.maxX - 22, y: field.midY))
            list.pressed(at: CGPoint(x: row.midX, y: row.midY))
            XCTAssertEqual(app.opened, [])
            list.pressed(at: CGPoint(x: 200, y: 700))
            XCTAssertEqual(app.opened, [false])
        }
    }

    /// VoiceOver goes in from the field's button alone, and out by its escape
    /// gesture. Typing keeps it in the field.
    @MainActor func testVoiceOverGoesInFromTheFieldsButtonAlone() async throws {
        let was = KozmosVoiceOver.explores
        KozmosVoiceOver.explores = { true }
        defer { KozmosVoiceOver.explores = was }
        let app = App()
        try await inspectAccessibility(Page(app: app, layout: .overlay)) { window in
            app.open = true
            try await settle()
            XCTAssertEqual(views(KozmosFieldPopupView.self, in: window).first?.accessibilityViewIsModal, false, "opened by the app, or by typing")
            app.open = false
            try await settle()
            XCTAssertTrue(try accessibilityElement(named: "Open options", in: window).accessibilityActivate())
            try await settle()
            let list = try XCTUnwrap(views(KozmosFieldPopupView.self, in: window).first)
            XCTAssertTrue(list.accessibilityViewIsModal, "only its rows are heard")
            XCTAssertTrue(list.accessibilityPerformEscape())
            try await settle()
            XCTAssertFalse(app.open)
        }
    }

    /// As on the web, the field's own line says it, and no empty box is drawn.
    @MainActor func testWordsTheFieldSaysAlreadyOpenNothing() async throws {
        let app = App()
        app.open = true
        try await inspectAccessibility(Page(app: app, layout: .overlay, options: [], helperText: "No results found")) { window in
            XCTAssertEqual(views(KozmosFieldPopupView.self, in: window).count, 0)
        }
        try await inspectAccessibility(Page(app: app, layout: .overlay, options: [], helperText: "Any place")) { window in
            XCTAssertTrue(names(window).contains("No results found"))
            XCTAssertEqual(views(KozmosFieldPopupView.self, in: window).count, 1)
        }
    }

    /// Drawn outside the page, it is the page's still: its direction, its
    /// theme and its text size; and it goes with its field.
    @MainActor func testItIsThePagesAndGoesWithItsField() async throws {
        struct List: View {
            let read: (LayoutDirection, ColorScheme, DynamicTypeSize) -> Void
            @Environment(\.layoutDirection) var direction
            @Environment(\.colorScheme) var scheme
            @Environment(\.dynamicTypeSize) var size
            var body: some View { Color.red.frame(height: 80).onAppear { read(direction, scheme, size) } }
        }
        struct Field: View {
            @ObservedObject var app: App
            let read: (LayoutDirection, ColorScheme, DynamicTypeSize) -> Void
            var body: some View {
                VStack {
                    if app.shown {
                        Color.gray.frame(height: 44).modifier(KozmosFieldPopup(isPresented: true, isEntered: false, onDismiss: {}) { List(read: read) })
                    }
                }
                .padding(20)
            }
        }
        let app = App()
        var read: [String] = []
        let field = Field(app: app) { read.append("\($0) \($1) \($2)") }
            .environment(\.layoutDirection, .rightToLeft).environment(\.colorScheme, .dark).environment(\.dynamicTypeSize, .accessibility3)
        try await inspectAccessibility(field) { window in
            XCTAssertEqual(read, ["rightToLeft dark accessibility3"])
            XCTAssertEqual(views(KozmosFieldPopupView.self, in: window).count, 1)
            app.shown = false
            try await settle()
            XCTAssertEqual(views(KozmosFieldPopupView.self, in: window).count, 0)
        }
    }
    #endif
}
