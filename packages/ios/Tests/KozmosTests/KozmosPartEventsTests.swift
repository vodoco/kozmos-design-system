#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-648: what each part tells analytics of its own acts, React's names and
/// properties letter for letter, once for one act, and nothing for a value
/// the app changes itself. As Compose's `KozmosAnalyticsEventsTest`. What
/// opens in a popover, a system menu or a list that scrolls, which this
/// host's walk does not reach, is the interaction host's: `InteractionTests`,
/// "GAP-648".
final class KozmosPartEventsTests: XCTestCase {
    /// What the app holds, for a part to change and a test to change behind it.
    private final class App<Value>: ObservableObject {
        @Published var value: Value
        init(_ value: Value) { self.value = value }
    }

    private struct Host<Value, Part: View>: View {
        @ObservedObject var app: App<Value>
        @ViewBuilder let part: (Binding<Value>) -> Part
        var body: some View { part($app.value).frame(maxHeight: .infinity, alignment: .top) }
    }

    private final class Page {
        let window: UIWindow
        let sent: SentEvents
        private let test: XCTestCase
        init(_ window: UIWindow, _ sent: SentEvents, _ test: XCTestCase) { self.window = window; self.sent = sent; self.test = test }

        /// What a press of the element named sends; nil where it takes none.
        @MainActor func press(_ name: String) async throws -> [String]? {
            _ = sent.take()
            guard let element = test.accessibilityElements(window).first(where: { $0.accessibilityLabel == name }),
                  element.accessibilityActivate() else { return nil }
            return try await settled()
        }

        @MainActor func settled() async throws -> [String] {
            try await Task.sleep(nanoseconds: 150_000_000)
            return sent.take()
        }
    }

    @MainActor private func host<V: View>(_ view: V, _ body: @MainActor (Page) async throws -> Void) async throws {
        let sent = SentEvents()
        try await inspectAccessibility(
            view.environment(\.kozmosAnalytics, sent.tracker).environment(\._accessibilityReduceMotion, true)
        ) { window in try await body(Page(window, sent, self)) }
    }

    private let gates = ["g1": "Gate 1", "g2": "Gate 2"].sorted { $0.key < $1.key }.map { KozmosListboxOption(value: $0.key, label: $0.value) }

    // MARK: The fields

    @MainActor func testAComboboxSendsItsClearingAndNotAQuerys() async throws {
        let app = App("g1")
        try await host(Host(app: app) { KozmosCombobox(value: $0, options: self.gates, label: "Gate") }) { page in
            let cleared = try await page.press("Clear selection")
            XCTAssertEqual(cleared, ["Combobox selection_cleared"])
            XCTAssertEqual(app.value, "")
            app.value = "g2"
            let own = try await page.settled()
            XCTAssertEqual(own, [], "the app's own choice")
        }
        let query = App("ga")
        try await host(Host(app: query) { KozmosCombobox(value: .constant("g1"), inputValue: $0, options: self.gates, label: "Gate", mixed: true) }) { page in
            let cleared = try await page.press("Clear selection")
            XCTAssertEqual(cleared, [], "mixed, only a query goes")
            XCTAssertEqual(query.value, "")
        }
    }

    @MainActor func testAMultiSelectSendsAChipsRemovalAndItsClearing() async throws {
        let app = App(["g1", "g2"])
        try await host(Host(app: app) { KozmosMultiSelect(selectedValues: $0, options: self.gates, label: "Gates") }) { page in
            let removed = try await page.press("Remove Gate 1")
            XCTAssertEqual(removed, ["MultiSelect option_removed value=g1"])
            XCTAssertEqual(app.value, ["g2"])
            app.value = ["g1", "g2"]
            let own = try await page.settled()
            XCTAssertEqual(own, [], "the app's own choice")
            let cleared = try await page.press("Clear selected options")
            XCTAssertEqual(cleared, ["MultiSelect selection_cleared"])
            XCTAssertEqual(app.value, [])
        }
    }

    @MainActor func testAFileUploadSendsHowManyFilesAndNoName() async throws {
        let files = ["ground.pdf", "first.pdf"].map { URL(fileURLWithPath: "/plans/\($0)") }
        /// The system's picker opens in no test host: its answer is given to who asked for it.
        @MainActor func pick(_ page: Page) async throws -> [String] {
            let pressed = try await page.press("Tap to upload file")
            XCTAssertNotNil(pressed, "nothing to press")
            let root = page.window.rootViewController
            // The system loads its picker the first time: seconds, on a busy machine.
            let latest = Date().addingTimeInterval(20)
            while !(root?.presentedViewController is UIDocumentPickerViewController), Date() < latest { try await Task.sleep(nanoseconds: 50_000_000) }
            let picker = try XCTUnwrap(root?.presentedViewController as? UIDocumentPickerViewController, "no picker asked for")
            try XCTUnwrap(picker.delegate).documentPicker?(picker, didPickDocumentsAt: files)
            return try await page.settled()
        }
        try await host(KozmosFileUpload(multiple: true).frame(maxHeight: .infinity, alignment: .top)) { page in
            let chosen = try await pick(page)
            XCTAssertEqual(chosen, ["FileUpload files_selected count=2"], "a file's name stays the app's")
            let removed = try await page.press("Remove file: first.pdf")
            XCTAssertEqual(removed, ["FileUpload file_removed"])
        }
        try await host(KozmosFileUpload(maxFiles: 1, multiple: true).frame(maxHeight: .infinity, alignment: .top)) { page in
            let refused = try await pick(page)
            XCTAssertEqual(refused, [], "files refused are none chosen")
        }
    }

    // MARK: A day

    private static let utc = TimeZone(identifier: "UTC")!
    private static func day(_ day: Int, month: Int = 5) -> Date {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = utc
        return calendar.date(from: DateComponents(year: 2026, month: month, day: day, hour: 12))!
    }

    @MainActor func testACalendarSendsItsDayOrItsRange() async throws {
        let english = Locale(identifier: "en-US")
        let app = App(Self.day(25))
        try await host(Host(app: app) {
            KozmosCalendar(selection: $0, maximumDate: Self.day(28), locale: english, today: Self.day(20))
        }.environment(\.timeZone, Self.utc)) { page in
            for time in ["once", "again, as the web's"] {
                let chosen = try await page.press("Thursday, May 14, 2026")
                XCTAssertEqual(chosen, ["Calendar date_selected value=2026-05-14"], time)
            }
            app.value = Self.day(2)
            let own = try await page.settled()
            XCTAssertEqual(own, [], "the app's own day")
            let closed = try await page.press("Friday, May 29, 2026")
            XCTAssertEqual(closed ?? [], [], "past the last day")
        }
        let range = App(KozmosDateRangeValue())
        try await host(Host(app: range) {
            KozmosCalendar(range: $0, locale: english, defaultMonth: Self.day(1), today: Self.day(20))
        }.environment(\.timeZone, Self.utc)) { page in
            let first = try await page.press("Thursday, May 21, 2026")
            XCTAssertEqual(first, ["Calendar date_range_changed start=2026-05-21"])
            let both = try await page.press("Sunday, May 17, 2026")
            XCTAssertEqual(both, ["Calendar date_range_changed end=2026-05-21 start=2026-05-17"], "in order")
        }
        try await host(KozmosCalendar(selection: .constant(Self.day(25)), locale: english, readOnly: true, today: Self.day(20))
            .environment(\.timeZone, Self.utc)) { page in
            let none = try await page.press("Thursday, May 14, 2026")
            XCTAssertEqual(none ?? [], [], "read only")
        }
    }

    /// The day is the reader's, wherever UTC is by then, in Latin digits.
    @MainActor func testADayIsSentAsItIsReadHere() async throws {
        let app = App(Self.day(25))
        try await host(Host(app: app) { KozmosCalendar(selection: $0, locale: Locale(identifier: "ar-EG"), today: Self.day(20)) }
            .environment(\.timeZone, TimeZone(identifier: "Pacific/Kiritimati")!)) { page in
            let days = accessibilityElements(page.window).filter { $0.accessibilityTraits.contains(.selected) }
            XCTAssertEqual(days.count, 1)
            XCTAssertTrue(try XCTUnwrap(days.first).accessibilityActivate())
            let sent = try await page.settled()
            XCTAssertEqual(sent, ["Calendar date_selected value=2026-05-26"])
        }
    }

    // MARK: The small parts

    @MainActor func testAPlaceInTheBarSendsItsWords() async throws {
        let app = App(0)
        try await host(Host(app: app) { KozmosBottomNavigation(selection: $0, items: [("map-01", "Map"), ("star-01", "Saved")]) }) { page in
            for time in ["once", "again, as the web's"] {
                let pressed = try await page.press("Saved")
                XCTAssertEqual(pressed, ["BottomNavigation bottom_nav_item_clicked label=Saved"], time)
            }
            app.value = 0
            let own = try await page.settled()
            XCTAssertEqual(own, [], "the app's own move")
        }
    }

    @MainActor func testARatingSendsWhatItBecomes() async throws {
        let app = App(0)
        try await host(Host(app: app) { KozmosRating(value: $0) }) { page in
            let four = KozmosRating.defaultItemLabel(4, 5, .stars)
            let rated = try await page.press(four)
            XCTAssertEqual(rated, ["Rating rating_changed max=5 value=4 variant=stars"])
            let cleared = try await page.press(four)
            XCTAssertEqual(cleared, ["Rating rating_changed max=5 value=0 variant=stars"], "again, it clears")
            app.value = 3
            let own = try await page.settled()
            XCTAssertEqual(own, [], "the app's own")
        }
        try await host(Host(app: App(0)) { KozmosRating(value: $0, variant: .thumbs) }) { page in
            let up = try await page.press(KozmosRating.defaultItemLabel(2, 2, .thumbs))
            XCTAssertEqual(up, ["Rating rating_changed max=2 value=2 variant=thumbs"])
        }
    }

    @MainActor func testASegmentSendsItsValueWhenItIsChosen() async throws {
        let at = App(0)
        try await host(Host(app: at) { KozmosSegmentedControl(selection: $0, items: ["Walk", "Drive"]) }) { page in
            let drive = try await page.press("Drive")
            XCTAssertEqual(drive, ["SegmentedControl segmented_control_toggled value=Drive"])
            let again = try await page.press("Drive")
            XCTAssertEqual(again, [], "the one it has")
            at.value = 0
            let own = try await page.settled()
            XCTAssertEqual(own, [], "the app's own")
        }
        let items = [KozmosSegmentedControlItem(value: "lift", label: "By lift"), KozmosSegmentedControlItem(value: "ramp", label: "By ramp", disabled: true)]
        try await host(Host(app: App(String?.none)) { KozmosSegmentedControl(value: $0, items: items) }) { page in
            let lift = try await page.press("By lift")
            XCTAssertEqual(lift, ["SegmentedControl segmented_control_toggled value=lift"], "its value, not its words")
            let ramp = try await page.press("By ramp")
            XCTAssertEqual(ramp ?? [], [], "disabled")
        }
        try await host(Host(app: App(0)) { KozmosSegmentedControl(selection: $0, items: ["Walk", "Drive"], mixed: true) }) { page in
            let walk = try await page.press("Walk")
            XCTAssertEqual(walk, ["SegmentedControl segmented_control_toggled value=Walk"], "mixed, it has none yet")
        }
    }

    @MainActor func testATagSendsThatItIsRemoved() async throws {
        var order: [String] = []
        let sent = SentEvents()
        try await inspectAccessibility(KozmosTag("Food", onRemove: { order = sent.take() + ["run"] }).environment(\.kozmosAnalytics, sent.tracker)) { window in
            XCTAssertTrue(try accessibilityElement(named: "Remove", in: window).accessibilityActivate())
        }
        XCTAssertEqual(order, ["Tag tag_removed label=Food", "run"])
    }

    @MainActor func testAnAnnouncementIsSentOnceEachTimeItIsMade() async throws {
        let app = App((message: "Turn left", active: true, page: 0))
        let sent = SentEvents()
        let view = Host(app: app) { value in
            VStack {
                KozmosNavigationAnnouncer(message: value.wrappedValue.message, isActive: value.wrappedValue.active)
                Text("\(value.wrappedValue.page)")
            }
        }
        try await inspectAccessibility(view.environment(\.kozmosAnalytics, sent.tracker)) { window in
            let page = Page(window, sent, self)
            let left = ["A11y navigation_announced message=Turn left"]
            var now = try await page.settled()
            XCTAssertEqual(now, left)
            app.value.page = 1
            now = try await page.settled()
            XCTAssertEqual(now, [], "drawn again")
            app.value.message = "Turn right"
            now = try await page.settled()
            XCTAssertEqual(now, ["A11y navigation_announced message=Turn right"])
            app.value.active = false
            now = try await page.settled()
            app.value.message = ""
            now += try await page.settled()
            XCTAssertEqual(now, [], "none while it says none")
            app.value = ("Turn right", true, 1)
            now = try await page.settled()
            XCTAssertEqual(now, ["A11y navigation_announced message=Turn right"], "active again, it is said again")
        }
    }

    /// None of its words, and none for its going, the visitor's or its own.
    @MainActor func testAToastIsSentOnceEachTimeItAppears() async throws {
        let app = App((shown: false, title: "Saved"))
        let sent = SentEvents()
        let view = Host(app: app) { value in
            KozmosToast(isPresented: value.shown, title: value.wrappedValue.title, autoDismissAfter: nil)
        }
        let event = ["Toast toast_shown"]
        try await inspectAccessibility(view.environment(\.kozmosAnalytics, sent.tracker)) { window in
            let page = Page(window, sent, self)
            var now = try await page.settled()
            XCTAssertEqual(now, [], "none is shown yet")
            app.value.shown = true
            now = try await page.settled()
            XCTAssertEqual(now, event)
            app.value.title = "Saved to Favourites"
            now = try await page.settled()
            XCTAssertEqual(now, [], "other words in it are not another toast")
            app.value.shown = false
            now = try await page.settled()
            XCTAssertEqual(now, [], "gone")
            app.value.shown = true
            now = try await page.settled()
            XCTAssertEqual(now, event, "shown again, it is another")
        }
    }

    /// A page left and come back to with its toast still on it shows no other,
    /// and one that a page opens with is sent as any.
    @MainActor func testAToastOnAPageComeBackToIsNotSentAgain() async throws {
        let sent = SentEvents()
        var opened = 0
        let page = KozmosToast(isPresented: .constant(true), title: "Saved", autoDismissAfter: nil).onAppear { opened += 1 }
        let pages = UINavigationController(rootViewController: UIHostingController(rootView: page.environment(\.kozmosAnalytics, sent.tracker)))
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
        window.rootViewController = pages
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        try await Task.sleep(nanoseconds: 300_000_000)
        XCTAssertEqual(sent.take(), ["Toast toast_shown"])
        pages.pushViewController(UIViewController(), animated: false)
        try await Task.sleep(nanoseconds: 300_000_000)
        pages.popViewController(animated: false)
        try await Task.sleep(nanoseconds: 300_000_000)
        XCTAssertEqual(opened, 2, "the page was not left and come back to")
        XCTAssertEqual(sent.take(), [])
    }

    // MARK: The menus

    /// React's checkbox, radio and submenu rows are not items, and send none.
    @MainActor func testAMenusItemIsSentAsTheMenusItIsIn() async throws {
        let copy = KozmosMenuContent(items: [KozmosMenuItem(text: "Copy"), KozmosMenuItem(text: "Paste", disabled: true)])
        var chosen: [String] = []
        try await host(VStack { KozmosMenu(title: "Edit", content: copy) { chosen.append($0.text) }.rows }) { page in
            let pressed = try await page.press("Copy")
            XCTAssertEqual(pressed, ["Menu menu_item_selected"])
            XCTAssertEqual(chosen, ["Copy"])
            let off = try await page.press("Paste")
            XCTAssertEqual(off ?? [], [], "disabled")
        }
        try await host(VStack { KozmosContextMenuModifier(content: copy) { _ in }.rows }) { page in
            let pressed = try await page.press("Copy")
            XCTAssertEqual(pressed, ["ContextMenu menu_item_selected"])
        }
        for type in [KozmosMenuContentType.checkbox, .radio] {
            let content = KozmosMenuContent(items: [KozmosMenuItem(text: "Labels")], contentType: type)
            try await host(VStack { KozmosMenu(title: "Show", content: content).rows }) { page in
                let pressed = try await page.press("Labels")
                XCTAssertEqual(pressed, [], "\(type)")
            }
        }
        let nested = KozmosMenuContent(items: [KozmosMenuItem(text: "Plain")], contentType: .submenu)
        try await host(VStack { KozmosMenu(title: "Show", content: nested).rows }) { page in
            let pressed = try await page.press("Plain")
            XCTAssertEqual(pressed, ["Menu menu_item_selected"])
        }
    }

    /// An item is the menu's and the button's, in that order, before what it does.
    @MainActor func testASplitButtonSendsItsPressAndItsMenusItem() async throws {
        let sent = SentEvents()
        var ran: [[String]] = []
        let items: [KozmosSplitButtonMenuItem] = [
            .action("Save a copy") { ran.append(sent.take()) }, .action("Export", disabled: true) { ran.append(sent.take()) },
        ]
        let button = KozmosSplitButton(label: "Save", mainAction: { ran.append(sent.take()) }, items: items)
        try await inspectAccessibility(VStack { button; button.menuRows }.environment(\.kozmosAnalytics, sent.tracker)) { window in
            for name in ["Save", "Export", "Save a copy"] {
                _ = try accessibilityElement(named: name, in: window).accessibilityActivate()
                try await Task.sleep(nanoseconds: 100_000_000)
            }
        }
        XCTAssertEqual(ran, [
            ["SplitButton split_button_main_clicked"],
            ["Menu menu_item_selected", "SplitButton split_button_menu_item_clicked label=Save a copy"],
        ])
        XCTAssertEqual(sent.take(), [], "one act, one time")
        let off = try await eventsSent(by: KozmosSplitButton(label: "Save", mainAction: {}, items: items).disabled(true), pressing: ["Save"])
        XCTAssertEqual(off[0] ?? [], [], "off")
    }
}
#endif
