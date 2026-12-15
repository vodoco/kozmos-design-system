// Snapshots render on a simulator, so they only build for iOS: on the host
// this file compiles to nothing and KozmosCalendarTests' rules still run.
// Recorded as KozmosButtonImageSnapshotTests' are, on the device
// scripts/check-ios-poi.mjs pins.
#if os(iOS)
import SnapshotTesting
import SwiftUI
import XCTest

@testable import Kozmos

/// React's Calendar stories that the system calendar can draw: 25 May 2026
/// chosen, bounds, disabled and read-only, German, Arabic right to left,
/// dark, and the largest text. May 2026 is drawn whatever today is, so the
/// references never move with the date.
final class KozmosCalendarSnapshotTests: XCTestCase {
    private func day(_ day: Int, month: Int = 5) -> Date {
        DateComponents(calendar: Calendar(identifier: .gregorian), year: 2026, month: month, day: day, hour: 12).date!
    }

    @MainActor private func assertRendered(
        _ view: some View,
        named name: String,
        dark: Bool = false,
        file: StaticString = #file,
        testName: String = #function,
        line: UInt = #line
    ) {
        assertSnapshot(
            of: UIHostingController(rootView: view.padding(12)),
            as: .image(on: .iPhone13, traits: UITraitCollection(userInterfaceStyle: dark ? .dark : .light)),
            named: name,
            file: file,
            testName: testName,
            line: line
        )
    }

    @MainActor func testOneMonth() {
        assertRendered(KozmosCalendar(selection: .constant(day(25)), locale: Locale(identifier: "en-US")), named: "default")
        assertRendered(KozmosCalendar(selection: .constant(day(25)), locale: Locale(identifier: "en-US")), named: "dark", dark: true)
        assertRendered(
            KozmosCalendar(
                selection: .constant(day(25)), minimumDate: day(18), maximumDate: day(12, month: 6),
                locale: Locale(identifier: "en-US")
            ),
            named: "bounds"
        )
    }

    @MainActor func testDisabledAndReadOnly() {
        assertRendered(KozmosCalendar(selection: .constant(day(25)), locale: Locale(identifier: "en-US"), disabled: true), named: "disabled")
        assertRendered(KozmosCalendar(selection: .constant(day(25)), locale: Locale(identifier: "en-US"), readOnly: true), named: "read-only")
    }

    @MainActor func testLocalesAndText() {
        assertRendered(KozmosCalendar(selection: .constant(day(25)), locale: Locale(identifier: "de-DE")), named: "de-DE")
        assertRendered(
            KozmosCalendar(selection: .constant(day(25)), locale: Locale(identifier: "ar-EG"))
                .environment(\.layoutDirection, .rightToLeft),
            named: "ar-EG-rtl"
        )
        assertRendered(
            KozmosCalendar(selection: .constant(day(25)), locale: Locale(identifier: "en-US"))
                .environment(\.dynamicTypeSize, .accessibility3),
            named: "largest-text"
        )
    }
}
#endif
