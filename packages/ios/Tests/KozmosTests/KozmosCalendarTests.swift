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

    /// The day the system calendar sets goes through the same path a tap
    /// does: read only or disabled, the host's day is kept.
    func testReadOnlyOrDisabledTheHostsDayIsKept() {
        for (readOnly, disabled) in [(true, false), (false, true), (true, true)] {
            var stored = day(25)
            let calendar = KozmosCalendar(
                selection: Binding(get: { stored }, set: { stored = $0 }), disabled: disabled, readOnly: readOnly)
            calendar.choice.wrappedValue = day(27)
            XCTAssertEqual(stored, day(25), "read only \(readOnly), disabled \(disabled)")
        }
    }

    func testAChoiceReachesTheHost() {
        var stored = day(25)
        let calendar = KozmosCalendar(selection: Binding(get: { stored }, set: { stored = $0 }))
        calendar.choice.wrappedValue = day(27)
        XCTAssertEqual(stored, day(27))
    }

    #if os(macOS)
    /// Read only, a day the system calendar takes is refused and it shows the
    /// host's day again, and it is the same calendar, not one drawn anew:
    /// VoiceOver's place in it and the month shown are kept.
    @MainActor func testReadOnlyRefusesADayWithoutDrawingTheCalendarAnew() async throws {
        var stored = day(25)
        let hosting = NSHostingView(rootView: KozmosCalendar(
            selection: Binding(get: { stored }, set: { stored = $0 }), readOnly: true))
        let window = NSWindow(contentRect: CGRect(x: 0, y: 0, width: 400, height: 400),
                              styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        defer { window.close() }
        func settle() async throws {
            for _ in 0..<4 {
                hosting.layoutSubtreeIfNeeded()
                try await Task.sleep(nanoseconds: 30_000_000)
            }
        }
        try await settle()
        let picker = try XCTUnwrap(datePicker(in: hosting), "no system calendar drawn")
        // As a click on the 27th: the calendar takes the day, then says so.
        picker.dateValue = day(27)
        XCTAssertTrue(picker.sendAction(picker.action, to: picker.target), "the calendar says it changed")
        try await settle()
        XCTAssertEqual(stored, day(25), "read only, the host's day is kept")
        let after = try XCTUnwrap(datePicker(in: hosting))
        XCTAssertTrue(after === picker, "the same calendar, not one drawn anew")
        XCTAssertTrue(Calendar.current.isDate(after.dateValue, inSameDayAs: day(25)), "it shows the host's day again")
    }

    private func datePicker(in view: NSView) -> NSDatePicker? {
        if let picker = view as? NSDatePicker { return picker }
        for child in view.subviews {
            if let found = datePicker(in: child) { return found }
        }
        return nil
    }
    #endif
}
