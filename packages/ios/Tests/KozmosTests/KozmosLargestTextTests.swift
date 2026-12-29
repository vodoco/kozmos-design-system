#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// At the reader's largest text size every word is drawn. A part in a
/// scrolling page has all the height it wants, so what is cut there is cut by
/// the part itself: a line limit, or a width that no word fits in.
final class KozmosLargestTextTests: XCTestCase {
    /// The words a part draws in a page 402 wide, with the hyphens of words
    /// broken over two lines taken out again.
    @MainActor private func words<V: View>(_ view: V, height: CGFloat = 4_000) -> String {
        DrawnTexts.read(ScrollView { view.padding(8) }, width: 402, height: height, at: .accessibility5)
            .map(\.words).joined(separator: " | ")
    }

    private func joined(_ text: String) -> String {
        text.replacingOccurrences(of: "-", with: "").filter { !$0.isWhitespace }.lowercased()
    }

    @MainActor private func assertWhole<V: View>(
        _ expected: [String], _ view: V, height: CGFloat = 4_000, _ message: String, line: UInt = #line
    ) {
        let drawn = words(view, height: height)
        XCTAssertFalse(drawn.contains("…"), "\(message) is cut: \(drawn)", line: line)
        for text in expected {
            XCTAssertTrue(joined(drawn).contains(joined(text)), "\(message): \"\(text)\" is not whole in \(drawn)", line: line)
        }
    }

    /// The panel the map's information button opens, in a sheet that scrolls:
    /// its title, its introduction and its questions wrap.
    @MainActor func testAMapsInformationIsWhole() {
        let title = "About this map", introduction = "Explore the venue and find your way between its levels."
        let panel = KozmosMapInfoPanel(content: .init(title: title, introduction: introduction, faqs: [
            .init(id: "a", question: "How do I change floors?", answer: "Open the floor selector and choose a level."),
            .init(id: "b", question: "Which entrances are step free?", answer: "The north and the east entrance."),
        ]), minimumHeight: 240, expandedFAQ: .constant("a"), onClose: {})
        for height in [874, 4_000] as [CGFloat] {
            assertWhole([title, introduction, "Frequently asked questions", "How do I change floors?",
                         "Open the floor selector and choose a level.", "Which entrances are step free?"], panel, height: height, "MapInfoPanel")
        }
    }

    @MainActor func testRowsThatAreOneLineAtEverydaySizesAreWhole() {
        let option = KozmosListboxOption(value: "a", label: "Main entrance, north side", description: "Terminal 2, Level 1, beside the lifts")
        assertWhole([option.label, "Terminal 2, Level 1, beside the lifts"],
                    KozmosListbox(options: [option], selectedValues: .constant(["a"])).frame(height: 700), "Listbox")
        assertWhole(["Main entrance, north side"], KozmosSelectField(value: "Main entrance, north side", placeholder: "Choose", label: "From"), "Select")
        assertWhole(["Accessible toilets and changing places"],
                    KozmosNavigationItem(label: "Accessible toilets and changing places") { KozmosIcon("home-line") }, "NavigationItem")
        assertWhole(["Accessible navigation", "Announcements"], HStack(alignment: .top) {
            KozmosNavigationItem(label: "Accessible navigation", placement: .rail, content: .iconLabel) { KozmosIcon("home-line", size: .lg) }.frame(width: 96)
            KozmosNavigationItem(label: "Announcements", placement: .rail, content: .iconLabel) { KozmosIcon("search-md", size: .lg) }.frame(width: 96)
        }, "NavigationItem, rail")
        assertWhole(["Home", "Search", "Settings"],
                    KozmosBottomNavigation(selection: .constant(0), items: [("home-line", "Home"), ("search-md", "Search"), ("settings-01", "Settings")]), "BottomNavigation")
        assertWhole(["Live gate changes, queue times and offers in one place"],
                    KozmosClientAppBanner(appName: "Northfield Airport", actionLabel: "Open", description: "Live gate changes, queue times and offers in one place", onAction: {}, onDismiss: {}), "ClientAppBanner")
        assertWhole(["Accessible toilets", "128"], KozmosCategoryField(label: "Accessible toilets", count: 128, onClear: {}) { KozmosIcon("home-line") }, "CategoryField")
    }

    /// Two dates do not fit beside each other: each takes the row.
    @MainActor func testBothDatesOfARangeAreWhole() throws {
        let day = { (day: Int) in DateComponents(calendar: Calendar(identifier: .gregorian), timeZone: TimeZone(identifier: "UTC"), year: 2026, month: 12, day: day, hour: 12).date! }
        let picker = KozmosDateRangePicker(startDate: .constant(day(21)), endDate: .constant(day(25)), label: "Travel window", locale: Locale(identifier: "en_US"))
            .environment(\.timeZone, TimeZone(identifier: "UTC")!)
        assertWhole(["21", "25", "2026"], picker, "DateRangePicker")
    }

    /// Words in a popover that asks for its own height.
    @MainActor func testAPopoversWordsAreWhole() {
        let popover = KozmosPopover<EmptyView>(isPresented: .constant(true), title: "Opening hours",
                                               description: "Monday to Friday, 09:00 to 18:00, and at weekends by appointment.")
        assertWhole(["Opening hours", "Monday to Friday, 09:00 to 18:00, and at weekends by appointment."], popover.popoverBody, "Popover")
    }

    /// A card, an alert and an empty state in exactly the room they ask for,
    /// as in a list's cell measured first.
    @MainActor func testCardsAndAlertsInTheRoomTheyAskForAreWhole() {
        func inItsOwnRoom<V: View>(_ view: V, _ name: String, _ expected: [String]) {
            for size in [DynamicTypeSize.large, .xxxLarge, .accessibility2, .accessibility5] {
                let host = UIHostingController(rootView: view.frame(width: 317, alignment: .leading).dynamicTypeSize(size))
                if #available(iOS 16.4, *) { host.safeAreaRegions = [] }
                let height = host.sizeThatFits(in: CGSize(width: 317, height: 10_000)).height
                let texts = DrawnTexts.read(view.frame(width: 317, height: height, alignment: .topLeading), width: 317, height: height, at: size)
                let drawn = texts.map(\.words).joined(separator: " | ")
                XCTAssertFalse(drawn.contains("…"), "\(name) at \(size): \(drawn)")
                for text in expected { XCTAssertTrue(joined(drawn).contains(joined(text)), "\(name) at \(size): \(drawn)") }
            }
        }
        inItsOwnRoom(KozmosAlert(variant: .destructive) {
            KozmosAlertIcon()
            KozmosAlertContent { KozmosAlertTitle("Could not publish"); KozmosAlertDescription("Try again in a moment.") }
        }, "Alert", ["Could not publish", "Try again in a moment."])
        inItsOwnRoom(KozmosCard {
            KozmosCardHeader { KozmosCardTitle("Three places on Level 2", size: .sm); KozmosCardDescription("Two of them open at nine, one is closed.") }
        }, "Card", ["Three places on Level 2", "Two of them open at nine, one is closed."])
    }
}
#endif
