// Snapshots render on a simulator, so they only build for iOS: on the host
// this file compiles to nothing and KozmosCalendarTests' rules still run.
// Recorded as KozmosButtonImageSnapshotTests' are, on the device
// scripts/check-ios-poi.mjs pins.
#if os(iOS)
import SnapshotTesting
import SwiftUI
import XCTest

@testable import Kozmos

/// Kozmos's own calendar (decision 258), the cases Compose's
/// KozmosCalendarPaparazziTest draws: one month light and dark; bounds, a
/// closed day and today; a range over two months side by side, and stacked
/// where they do not fit; disabled; read only; German; Arabic right to left.
/// Then the pickers open: the date's and the range's panels, the date's at
/// the largest text in the room its popover has there, and TimePicker's
/// list, light, dark, in a 12-hour clock, right to left and at the largest
/// text. May 2026 is drawn, and 22 May is today, whatever the day is, so the
/// references never move with the date.
final class KozmosCalendarSnapshotTests: XCTestCase {
    private func day(_ day: Int, month: Int = 5) -> Date {
        DateComponents(calendar: Calendar(identifier: .gregorian), year: 2026, month: month, day: day, hour: 12).date!
    }

    private var today: Date { day(22) }
    private let english = Locale(identifier: "en-US")

    @MainActor private func assertRendered(
        _ view: some View,
        named name: String,
        dark: Bool = false,
        width: CGFloat? = nil,
        file: StaticString = #file,
        testName: String = #function,
        line: UInt = #line
    ) {
        let traits = UITraitCollection(userInterfaceStyle: dark ? .dark : .light)
        let controller = UIHostingController(rootView: view.padding(12).background(KozmosColors.semanticsSurface0))
        if let width {
            assertSnapshot(
                of: controller, as: .image(size: CGSize(width: width, height: 760), traits: traits),
                named: name, file: file, testName: testName, line: line
            )
        } else {
            assertSnapshot(
                of: controller, as: .image(on: .iPhone13, traits: traits),
                named: name, file: file, testName: testName, line: line
            )
        }
    }

    private func calendar(
        locale: Locale? = nil, disabled: Bool = false, readOnly: Bool = false,
        minimumDate: Date? = nil, maximumDate: Date? = nil, closed: ((Date) -> Bool)? = nil
    ) -> KozmosCalendar {
        KozmosCalendar(
            selection: .constant(day(25)), minimumDate: minimumDate, maximumDate: maximumDate,
            locale: locale ?? english, disabled: disabled, readOnly: readOnly,
            isDateUnavailable: closed, today: today
        )
    }

    @MainActor func testOneMonth() {
        assertRendered(calendar(), named: "default")
        assertRendered(calendar(), named: "dark", dark: true)
        assertRendered(
            calendar(minimumDate: day(10), maximumDate: day(12, month: 6), closed: {
                Calendar(identifier: .gregorian).component(.day, from: $0) == 16
            }),
            named: "bounds-closed-today"
        )
    }

    /// Two months side by side where there is room (React's 620), stacked
    /// on a phone.
    @MainActor func testARangeOverTwoMonths() {
        let range = KozmosCalendar(
            range: .constant(KozmosDateRangeValue(start: day(27), end: day(3, month: 6))),
            locale: english, months: 2, today: today
        )
        assertRendered(range, named: "two-months", width: 700)
        assertRendered(range, named: "stacked")
    }

    @MainActor func testDisabledAndReadOnly() {
        assertRendered(calendar(disabled: true), named: "disabled")
        assertRendered(calendar(readOnly: true), named: "read-only")
    }

    @MainActor func testLocalesAndText() {
        assertRendered(calendar(locale: Locale(identifier: "de-DE")), named: "de-DE")
        assertRendered(
            calendar(locale: Locale(identifier: "ar-EG")).environment(\.layoutDirection, .rightToLeft),
            named: "ar-EG-rtl"
        )
    }

    /// The pickers' panels as their popovers hold them, the keyboard's focus
    /// on the day that takes it, as the calendar opens. At the largest text
    /// the date's is drawn in the room UIKit gave its popover below the field
    /// on the pinned iPhone, 382 by 629 (InteractionTests'
    /// testAtTheLargestTextTheOpenCalendarScrollsToEveryDay): the panel
    /// scrolls down, and the month sideways, from its first day.
    @MainActor func testThePickersOpen() {
        assertRendered(
            KozmosTemporalPanel(name: "Visit date", onEscape: {}) {
                KozmosCalendar(selection: .constant(self.day(25)), locale: self.english, today: self.today, autoFocus: true)
            },
            named: "date-picker"
        )
        assertRendered(
            KozmosTemporalPanel(name: "Stay", onEscape: {}) {
                KozmosCalendar(
                    range: .constant(KozmosDateRangeValue(start: self.day(21))), locale: self.english, today: self.today, autoFocus: true
                )
            },
            named: "date-range-picker"
        )
        assertRendered(
            KozmosTemporalPanel(name: "Visit date", onEscape: {}) {
                KozmosCalendar(selection: .constant(self.day(25)), locale: self.english, today: self.today, autoFocus: true)
            }
            .frame(width: 382, height: 629)
            .environment(\.dynamicTypeSize, .accessibility5),
            // The 382 panel and the 12 round it, wider than the iPhone 13's 390.
            named: "date-picker-largest-text", width: 406
        )
    }

    private func timeList(locale: Locale, hourCycle: KozmosTimePickerHourCycle? = nil) -> some View {
        KozmosTimeList(
            options: KozmosTimeOption.list(step: nil, first: nil, last: nil, locale: locale, hourCycle: hourCycle),
            selected: 21 * 60 + 30, name: "Opens at", choose: { _ in }, close: {}
        )
        .frame(width: 280)
    }

    /// TimePicker's list, open at 21:30, the chosen time in view.
    @MainActor func testTheTimeListOpen() {
        let british = Locale(identifier: "en-GB")
        assertRendered(timeList(locale: british), named: "light")
        assertRendered(timeList(locale: british), named: "dark", dark: true)
        assertRendered(timeList(locale: british, hourCycle: .h12), named: "h12")
        assertRendered(
            timeList(locale: Locale(identifier: "ar-EG")).environment(\.layoutDirection, .rightToLeft),
            named: "rtl"
        )
        assertRendered(timeList(locale: english).environment(\.dynamicTypeSize, .accessibility5), named: "largest-text")
    }
}
#endif
