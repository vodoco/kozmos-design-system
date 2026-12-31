#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-420, GAP-421 and GAP-463: a date's, a time's and a range's
/// description; and a range's fields without their labels, and with an end
/// that is empty. As Compose's `KozmosPickerDescriptionTest` and
/// `KozmosDateRangePickerOptionsTest`.
final class KozmosPickerOptionsTests: XCTestCase {
    private static func day(_ day: Int, hour: Int = 9) -> Date {
        Calendar(identifier: .gregorian).date(from: DateComponents(year: 2026, month: 5, day: day, hour: hour))!
    }
    private static let us = Locale(identifier: "en_US")
    private var stay: KozmosDateRangeValue { KozmosDateRangeValue(start: Self.day(25), end: Self.day(29)) }

    @MainActor private func heard(_ view: some View) async throws -> [(name: String, value: String, frame: CGRect)] {
        var found: [(name: String, value: String, frame: CGRect)] = []
        let page = view.frame(width: 328).frame(maxHeight: .infinity, alignment: .top)
        try await inspectAccessibility(page, size: CGSize(width: 328, height: 600)) { window in
            let top = accessibilityElements(window).compactMap { element in
                element.accessibilityLabel.map { ($0, element.accessibilityValue ?? "", element.accessibilityFrame) }
            }
            // From the page's own top, wherever the window's safe area puts it.
            let safe = window.safeAreaInsets.top
            found = top.map { ($0.0, $0.1, $0.2.offsetBy(dx: 0, dy: -safe)) }
        }
        return found
    }

    /// Between the label and the field, 6 from each, in the message's grey
    /// whatever the status, and read before the field.
    @MainActor func testADescriptionIsBetweenTheLabelAndTheField() async throws {
        let words = "As the site keeps it."
        func fields(_ status: KozmosInputStatus, _ description: String?) -> [(String, AnyView)] {
            [("Date", AnyView(KozmosDatePicker(selection: .constant(Self.day(25)), label: "Date", status: status, description: description))),
             ("Time", AnyView(KozmosTimePicker(selection: .constant(Self.day(25)), label: "Time", status: status, description: description))),
             ("Start date", AnyView(KozmosDateRangePicker(startDate: .constant(Self.day(25)), endDate: .constant(Self.day(29)), label: "Stay",
                                                         status: status, description: description)))]
        }
        for ((name, without), (_, with)) in zip(fields(.default, nil), fields(.default, words)) {
            let before = try await heard(without), after = try await heard(with)
            XCTAssertFalse(before.contains { $0.name == words })
            let at = try XCTUnwrap(after.firstIndex { $0.name == words }, "\(name): \(after.map(\.name))")
            let field = try XCTUnwrap(after.firstIndex { $0.name == name })
            XCTAssertLessThan(at, field, "\(name): read before it")
            let was = try XCTUnwrap(before.first { $0.name == name }).frame
            XCTAssertEqual(after[field].frame.minY - was.minY, 26, accuracy: 0.7, "\(name): a line of 20, and 6 more")
            XCTAssertEqual(after[field].frame.height, was.height, accuracy: 0.5)
        }
        for scheme in [ColorScheme.light, .dark] {
            let grey = try rgb(KozmosColors.primitivesColorsForeground400, scheme)
            for (name, view) in fields(.error, words) {
                let drawn = try await RenderedPixels.render(
                    view.frame(width: 328).frame(maxHeight: .infinity, alignment: .top)
                        .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme),
                    size: CGSize(width: 328, height: 160))
                // The label's line is above it; what is grey here is it.
                XCTAssertGreaterThan(drawn.count(in: CGRect(x: 0, y: 24, width: 200, height: 22)) { near($0, $1, $2, grey, 6) }, 20,
                                     "\(name): grey in an error, \(scheme)")
            }
        }
    }

    /// One field tall under its label, and each field still named.
    @MainActor func testFieldsWithoutTheirLabelsAreOneLineUnderTheRanges() async throws {
        let shown = try await heard(KozmosDateRangePicker(value: .constant(stay), label: "Stay"))
        let hidden = try await heard(KozmosDateRangePicker(value: .constant(stay), label: "Stay", hideFieldLabels: true))
        for name in ["Start date", "End date"] {
            let was = try XCTUnwrap(shown.first { $0.name == name }), field = try XCTUnwrap(hidden.first { $0.name == name })
            XCTAssertEqual(was.frame.minY - field.frame.minY, 26, accuracy: 0.7, "\(name): its label's line gone")
            XCTAssertEqual(field.value, was.value)
            XCTAssertTrue(field.value.contains("2026"), field.value)
        }
        let drawn = DrawnTexts.read(KozmosDateRangePicker(value: .constant(stay), label: "Stay", locale: Self.us, hideFieldLabels: true), width: 328)
        XCTAssertEqual(drawn.map(\.words), ["Stay", "May 25, 2026", "May 29, 2026"])
    }

    /// Else it is two blank boxes; and VoiceOver hears the name once.
    @MainActor func testAnEmptyFieldWithoutItsLabelDrawsItAsItsHint() async throws {
        func range(_ hidden: Bool, readOnly: Bool = false) -> some View {
            KozmosDateRangePicker(value: .constant(KozmosDateRangeValue()), label: "Stay", readOnly: readOnly, hideFieldLabels: hidden)
        }
        for readOnly in [false, true] {
            XCTAssertEqual(DrawnTexts.read(range(true, readOnly: readOnly), width: 328).map(\.words), ["Stay", "Start date", "End date"])
            let said = try await heard(range(true, readOnly: readOnly))
            for name in ["Start date", "End date"] {
                XCTAssertEqual(said.filter { $0.name == name }.map(\.value), [""], "read only \(readOnly): said once")
            }
        }
        for scheme in [ColorScheme.light, .dark] {
            let grey = try rgb(KozmosColors.primitivesColorsForeground400, scheme)
            func count(_ hidden: Bool, _ y: CGFloat) async throws -> Int {
                let drawn = try await RenderedPixels.render(
                    range(hidden).frame(width: 328).frame(maxHeight: .infinity, alignment: .top)
                        .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme),
                    size: CGSize(width: 328, height: 160))
                return drawn.count(in: CGRect(x: 36, y: y, width: 110, height: 24)) { near($0, $1, $2, grey, 6) }
            }
            let hint = try await count(true, 36), none = try await count(false, 62)
            XCTAssertGreaterThan(hint, 20, "in the hint's grey, \(scheme)")
            XCTAssertEqual(none, 0, "under its label it is empty, \(scheme)")
        }
    }

    /// The start alone, until the second day is chosen; `startDate` and
    /// `endDate` hold a range of one day till then, as they did.
    @MainActor func testARangeHeldAsOneValueMayHaveAnEmptyEnd() async throws {
        var held = KozmosDateRangeValue(end: Self.day(29))
        let one = KozmosDateRangePicker(value: Binding(get: { held }, set: { held = $0 }), label: "Stay", locale: Self.us)
        let said = try await heard(one)
        XCTAssertEqual(said.filter { $0.name == "Start date" }.map(\.value), [""])
        XCTAssertEqual(said.filter { $0.name == "End date" }.map(\.value), ["May 29, 2026"])
        one.write(KozmosDateRangeValue(start: Self.day(12)))
        XCTAssertEqual(held, KozmosDateRangeValue(start: Self.day(12)))
        XCTAssertEqual(one.held, held)
        one.write(KozmosDateRangeValue(start: Self.day(12), end: Self.day(14)))
        XCTAssertEqual(held, KozmosDateRangeValue(start: Self.day(12), end: Self.day(14)))

        var start = Self.day(25), end = Self.day(29)
        let two = KozmosDateRangePicker(startDate: Binding(get: { start }, set: { start = $0 }), endDate: Binding(get: { end }, set: { end = $0 }))
        XCTAssertEqual(two.held, stay)
        two.write(KozmosDateRangeValue(start: Self.day(12)))
        XCTAssertEqual([start, end], [Self.day(12), Self.day(12)])
    }

    /// The summary writes an empty end by its field's label, as Compose's.
    @MainActor func testTheSummaryOfARangeWithAnEmptyEnd() {
        let half = KozmosDateRangePicker(value: .constant(KozmosDateRangeValue(start: Self.day(25))), locale: Self.us)
        XCTAssertEqual(half.summary, "May 25, 2026 \u{2013} End date")
        XCTAssertEqual(KozmosDateRangePicker(value: .constant(KozmosDateRangeValue())).summary, "Start date \u{2013} End date")
    }

    private func near(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ colour: (UInt8, UInt8, UInt8), _ tolerance: Int) -> Bool {
        abs(Int(r) - Int(colour.0)) <= tolerance && abs(Int(g) - Int(colour.1)) <= tolerance && abs(Int(b) - Int(colour.2)) <= tolerance
    }

    @MainActor private func rgb(_ colour: Color, _ scheme: ColorScheme) throws -> (UInt8, UInt8, UInt8) {
        let drawn = try DrawnPixels.draw(Rectangle().fill(colour).frame(width: 4, height: 4).environment(\.colorScheme, scheme))
        let pixel = drawn.pixel(at: CGPoint(x: 2, y: 2))
        return (pixel.r, pixel.g, pixel.b)
    }
}
#endif
