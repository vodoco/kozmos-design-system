import SwiftUI
import XCTest

@testable import Kozmos

/// KozmosCalendar keeps React's Calendar rules where the system calendar
/// can: the Gregorian calendar in the given locale, which picks the first
/// day of the week; and a tap chooses a day only when the calendar is
/// neither read-only nor disabled.
final class KozmosCalendarTests: XCTestCase {
    private func day(_ day: Int, month: Int = 5) -> Date {
        DateComponents(calendar: Calendar(identifier: .gregorian), year: 2026, month: month, day: day, hour: 12).date!
    }

    func testDefaults() {
        let calendar = KozmosCalendar(selection: .constant(day(25)))
        XCTAssertNil(calendar.minimumDate)
        XCTAssertNil(calendar.maximumDate)
        XCTAssertNil(calendar.locale)
        XCTAssertFalse(calendar.disabled)
        XCTAssertFalse(calendar.readOnly)
    }

    /// React's stories: en-US starts on Sunday, de-DE on Monday, ar-EG on
    /// Saturday, in the Gregorian calendar whatever the locale's own.
    func testTheLocalePicksTheFirstDayOfTheWeek() {
        XCTAssertEqual(KozmosCalendar.gregorian(in: Locale(identifier: "en-US")).firstWeekday, 1)
        XCTAssertEqual(KozmosCalendar.gregorian(in: Locale(identifier: "de-DE")).firstWeekday, 2)
        XCTAssertEqual(KozmosCalendar.gregorian(in: Locale(identifier: "ar-EG")).firstWeekday, 7)
        XCTAssertEqual(KozmosCalendar.gregorian(in: Locale(identifier: "th-TH")).identifier, .gregorian)
    }

    func testATapChoosesOnlyWhenNeitherReadOnlyNorDisabled() {
        XCTAssertTrue(KozmosCalendar.takesChoice(readOnly: false, disabled: false))
        XCTAssertFalse(KozmosCalendar.takesChoice(readOnly: true, disabled: false))
        XCTAssertFalse(KozmosCalendar.takesChoice(readOnly: false, disabled: true))
    }

    func testAChoiceReachesTheHost() {
        var stored = day(25)
        let calendar = KozmosCalendar(selection: Binding(get: { stored }, set: { stored = $0 }))
        calendar.choice.wrappedValue = day(27)
        XCTAssertEqual(stored, day(27))
    }
}
