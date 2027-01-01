#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-424: what React's FieldWrapper takes and iPhone's did not, an action
/// by the label, a named group, a count and a mixed value, on it and on
/// FormField, the same part by its other name. As Compose's
/// `KozmosFieldWrapperOptionsTest`.
final class KozmosFieldWrapperOptionsTests: XCTestCase {
    /// A page 328 wide, its field at the top.
    @MainActor private func page(_ field: some View) -> some View {
        field.frame(width: 328).frame(maxHeight: .infinity, alignment: .top)
    }

    /// `view`'s elements by name, in VoiceOver's order, and their frames.
    @MainActor private func heard(_ view: some View) async throws -> [(name: String, frame: CGRect)] {
        var found: [(name: String, frame: CGRect)] = []
        try await inspectAccessibility(page(view), size: CGSize(width: 328, height: 600)) { window in
            found = accessibilityElements(window).compactMap { element in
                let name = element.accessibilityLabel ?? (element as? UITextField)?.placeholder
                return name.map { ($0, element.accessibilityFrame) }
            }
        }
        return found
    }

    /// The names of the containers and the elements, in VoiceOver's order.
    @MainActor private func names(_ view: some View) async throws -> [String] {
        var found: [String] = []
        try await inspectAccessibility(page(view), size: CGSize(width: 328, height: 600)) { window in
            found = accessibilityNodes(window).compactMap(\.accessibilityLabel).filter { !$0.isEmpty }
        }
        return found
    }

    @MainActor private func frame(of name: String, in view: some View) async throws -> CGRect {
        let all = try await heard(view)
        return try XCTUnwrap(all.first { $0.name == name }?.frame, "no \(name) in \(all.map(\.name))")
    }

    private var control: some View { Color.clear.frame(height: 44) }

    @MainActor func testAnActionStandsAtTheLabelsEndInTheOptionalTextsPlace() async throws {
        let field = KozmosFieldWrapper(label: "Hours", optionalText: "Optional", required: true) { control }
            .labelAction { Button("Copy") {} }
        let all = try await heard(field)
        XCTAssertEqual(all.map(\.name), ["Hours", "Copy"], "the optional text gives way to it")
        let label = try XCTUnwrap(all.first).frame, action = try XCTUnwrap(all.last).frame
        XCTAssertEqual(action.maxX, 328, accuracy: 0.5, "at the field's end")
        XCTAssertEqual(action.midY, label.midY, accuracy: 1, "on the label's line")
    }

    /// The words of a link or a button in it are the optional text's: 12 on
    /// 20, in its grey, light and dark.
    @MainActor func testAnActionsWordsAreTheOptionalTexts() async throws {
        let texts = DrawnTexts.read(KozmosFieldWrapper(label: "Hours") { control }.labelAction { Text("Copy") }, width: 328)
        let words = try XCTUnwrap(texts.first { $0.words == "Copy" }, "\(texts)")
        XCTAssertEqual(words.size, 12, accuracy: 0.05)
        XCTAssertEqual(words.weight, 400)
        for scheme in [ColorScheme.light, .dark] {
            let grey = try rgb(KozmosColors.primitivesColorsForeground400, scheme)
            let drawn = try await RenderedPixels.render(
                page(KozmosFieldWrapper(label: "Hours") { control }.labelAction { Text("Copy") })
                    .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme),
                size: CGSize(width: 328, height: 120))
            let found = drawn.count(in: CGRect(x: 280, y: 0, width: 48, height: 20)) { near($0, $1, $2, grey, 6) }
            XCTAssertGreaterThan(found, 5, "in the optional text's grey, \(scheme)")
        }
    }

    /// Out of sight, a label leaves its action where it was, as the web's
    /// does, and is still read, before it (GAP-493).
    @MainActor func testAnActionStaysWhereTheLabelIsHidden() async throws {
        for label in ["Hours", nil] {
            let all = try await heard(KozmosFieldWrapper(label: label, required: true, hideLabel: true) { control }.labelAction { Button("Copy") {} })
            XCTAssertEqual(all.map(\.name), [label, "Copy"].compactMap { $0 })
            XCTAssertEqual(try XCTUnwrap(all.last).frame.maxX, 328, accuracy: 0.5)
        }
    }

    /// The words are React's `error` as a string, which is an error by itself
    /// (GAP-581): the label and the words are red, as with `error` set.
    @MainActor func testAnErrorsWordsAloneAreAnError() async throws {
        func reds(_ field: some View) async throws -> [Int] {
            let red = try rgb(KozmosColors.semanticsEmotionDangerText, .light)
            let drawn = try await RenderedPixels.render(
                page(field).background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, .light),
                size: CGSize(width: 328, height: 120))
            return [CGRect(x: 0, y: 0, width: 328, height: 20), CGRect(x: 0, y: 76, width: 328, height: 24)]
                .map { drawn.count(in: $0) { near($0, $1, $2, red, 6) } }
        }
        let asked = try await reds(KozmosFieldWrapper(label: "Email", error: true, errorMessage: "Not an address") { control })
        XCTAssertGreaterThan(try XCTUnwrap(asked.min()), 10, "the label and the words, \(asked)")
        let words = try await reds(KozmosFieldWrapper(label: "Email", errorMessage: "Not an address") { control })
        XCTAssertEqual(words, asked)
        for none in [nil, ""] {
            let rest = try await reds(KozmosFieldWrapper(label: "Email", helperText: "For the receipt", errorMessage: none) { control })
            XCTAssertEqual(rest, [0, 0], "no words, no error")
        }
    }

    /// React's `gap-3`: it kept 36 from words at its line's end.
    @MainActor func testALongLabelKeeps12FromWhatIsAtItsLinesEnd() async throws {
        // Broken at any letter, so its lines are as long as they may be but for one.
        let long = String(repeating: "i", count: 200)
        let action = try await heard(KozmosFieldWrapper(label: long) { control }.labelAction { Text("Copy") })
        let optional = try await heard(KozmosFieldWrapper(label: long, optionalText: "Optional") { control })
        for all in [action, optional] {
            XCTAssertEqual(all.count, 2)
            let words = try XCTUnwrap(all.first).frame, end = try XCTUnwrap(all.last).frame
            XCTAssertGreaterThan(words.height, 36, "over two lines")
            XCTAssertEqual(end.minX - words.maxX, 14, accuracy: 3, "\(words), \(end)")
            XCTAssertEqual(end.maxX, 328, accuracy: 0.5)
        }
    }

    /// A label that breaks over lines has the mark after its last word, as the
    /// web's; on one line it is what it was.
    @MainActor func testTheRequiredMarkIsAfterTheLastWord() async throws {
        let danger = try DrawnPixels.draw(Rectangle().fill(KozmosColors.semanticsEmotionDangerText).frame(width: 4, height: 4)).pixel(at: CGPoint(x: 2, y: 2))
        func drawn(_ label: some View, _ width: CGFloat) async throws -> RenderedPixels {
            try await RenderedPixels.render(label.frame(width: width, alignment: .leading).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .background(KozmosColors.primitivesColorsBackground0), size: CGSize(width: 240, height: 70))
        }
        func ends(_ text: String, _ width: CGFloat) async throws -> (mark: CGRect, words: CGRect) {
            let label = try await drawn(KozmosFieldLabel(text: text, required: true, color: KozmosInk.default), width)
            let mark = try XCTUnwrap(label.boundingBox(in: CGRect(x: 0, y: 0, width: 240, height: 70)) { r, g, b in
                abs(Int(r) - Int(danger.r)) <= 40 && abs(Int(g) - Int(danger.g)) <= 40 && abs(Int(b) - Int(danger.b)) <= 40
            }, text)
            let line = CGRect(x: 0, y: mark.minY > 20 ? 20 : 0, width: mark.minX - 0.5, height: 20)
            return (mark, try XCTUnwrap(label.boundingBox(in: line) { r, _, _ in r < 120 }, text))
        }
        let one = try await ends("Level", 200)
        for text in ["The floor the room is on", "Building\nLevel"] {
            let broken = try await ends(text, 130)
            XCTAssertGreaterThan(broken.mark.minY, 20, "on the second line: \(text)")
            XCTAssertEqual(broken.mark.minX - broken.words.maxX, one.mark.minX - one.words.maxX, accuracy: 1, text)
        }
        let row = HStack(alignment: .firstTextBaseline, spacing: 2) {
            Text("Level").kozmosFont(.small, weight: .semibold).foregroundColor(KozmosInk.default)
            KozmosFieldLabel.mark()
        }
        let before = try await drawn(row, 200), now = try await drawn(KozmosFieldLabel(text: "Level", required: true, color: KozmosInk.default), 200)
        XCTAssertEqual(now.differingPixels(from: before, tolerance: 0), 0, "one line is as it was")
    }

    /// Two lines of label, and its action on the first one's baseline still.
    @MainActor func testABrokenRequiredLabelKeepsItsActionOnItsFirstLine() async throws {
        func top(_ required: Bool) async throws -> CGFloat {
            let field = KozmosFieldWrapper(label: "The floor the room you are booking is on", required: required) { Color.clear.frame(height: 10) }
                .labelAction { Text("Why?") }
            let drawn = try await RenderedPixels.render(field.frame(maxHeight: .infinity, alignment: .top).background(KozmosColors.primitivesColorsBackground0),
                                                        size: CGSize(width: 200, height: 100))
            return try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 165, y: 0, width: 35, height: 60)) { r, _, _ in r < 200 }).minY
        }
        let plain = try await top(false), marked = try await top(true)
        XCTAssertEqual(marked, plain, accuracy: 0.5)
        XCTAssertLessThan(plain, 20)
    }

    @MainActor func testAGroupIsNamedOnceByItsLabel() async throws {
        @ViewBuilder func days() -> some View {
            KozmosCheckbox(checked: .constant(false), label: "Monday")
            KozmosCheckbox(checked: .constant(true), label: "Tuesday")
        }
        for hidden in [false, true] {
            let all = try await names(KozmosFieldWrapper(label: "Days", hideLabel: hidden, group: true) { VStack { days() } })
            XCTAssertEqual(all.filter { $0 == "Days" }.count, 1, "hidden \(hidden): \(all)")
            XCTAssertEqual(all.first, "Days", "the group's, ahead of what is in it: \(all)")
            XCTAssertTrue(all.contains("Monday") && all.contains("Tuesday"), "\(all)")
        }
        // The one that is named holds both, and is no stop of its own.
        try await inspectAccessibility(page(KozmosFieldWrapper(label: "Days", group: true) { VStack { days() } })) { window in
            let group = try XCTUnwrap(accessibilityNodes(window).first { $0.accessibilityLabel == "Days" })
            XCTAssertFalse(group.isAccessibilityElement)
            XCTAssertEqual(accessibilityElements(group).compactMap(\.accessibilityLabel), ["Monday", "Tuesday"])
        }
        let drawn = DrawnTexts.read(KozmosFieldWrapper(label: "Days", group: true) { control })
        XCTAssertEqual(drawn.map(\.words), ["Days"], "its label is still drawn")
        // Not asked, no group: the label is text of its own.
        try await inspectAccessibility(page(KozmosFieldWrapper(label: "Days") { VStack { days() } })) { window in
            XCTAssertTrue(try accessibilityElement(named: "Days", in: window).isAccessibilityElement)
        }
    }

    @MainActor func testACountIsAheadOfTheMessageOnItsLineOrAlone() {
        func lines(_ field: KozmosFieldWrapper<EmptyView>) -> [String] { DrawnTexts.read(field).map(\.words) }
        XCTAssertEqual(lines(KozmosFieldWrapper(errorMessage: "Too short.", count: "28/512") {}), ["28/512 · Too short."])
        XCTAssertEqual(lines(KozmosFieldWrapper(helperText: "Say why.", count: "28/512") {}), ["28/512 · Say why."])
        XCTAssertEqual(lines(KozmosFieldWrapper(count: "28/512") {}), ["28/512"])
        XCTAssertEqual(lines(KozmosFormField(count: "28/512") {}), ["28/512"])
    }

    @MainActor func testAMixedFieldSaysSoOnceAfterItsControlAndDrawsNothing() async throws {
        func field(mixed: Bool, _ label: String = KozmosMixedValue.label, group: Bool = false) -> some View {
            KozmosFieldWrapper(label: "Season", helperText: "Ask first.", group: group, mixed: mixed, mixedLabel: label) {
                KozmosCheckbox(checked: .constant(false), label: "Winter")
            }
        }
        let plain = try await heard(field(mixed: false)), mixed = try await heard(field(mixed: true))
        XCTAssertEqual(plain.map(\.name), ["Season", "Winter", "Ask first."])
        XCTAssertEqual(mixed.map(\.name), ["Season", "Winter", "Multiple values", "Ask first."])
        XCTAssertEqual(plain.last?.frame, mixed.last?.frame, "the message is where it was")
        XCTAssertEqual(DrawnTexts.read(field(mixed: true)).map(\.words), ["Season", "Winter", "Ask first."], "nothing more is drawn")
        let group = try await names(field(mixed: true, "Several", group: true))
        XCTAssertEqual(group, ["Season", "Winter", "Several", "Ask first."])
        let alone = try await heard(KozmosFieldWrapper(label: "Season", mixed: true) {
            KozmosCheckbox(checked: .constant(false), label: "Winter")
            KozmosCheckbox(checked: .constant(false), label: "Summer")
        })
        XCTAssertEqual(alone.map(\.name), ["Season", "Winter", "Summer", "Multiple values"], "once for two controls, and with no message")
        let silent = try await heard(field(mixed: true, ""))
        XCTAssertEqual(silent.map(\.name), ["Season", "Winter", "Ask first."], "with no words it says none")
    }

    @MainActor func testTheResetIsUnderAFieldThatIsNoLongerMixed() async throws {
        var resets = 0
        func field(mixed: Bool, words: String = KozmosMixedValue.resetLabel) -> some View {
            KozmosFieldWrapper(label: "Season", helperText: "Ask first.", mixed: mixed, onResetMixed: { resets += 1 }, resetMixedLabel: words) {
                KozmosCheckbox(checked: .constant(false), label: "Winter")
            }
        }
        let mixed = try await heard(field(mixed: true))
        XCTAssertFalse(mixed.map(\.name).contains("Reset to multiple values"), "none while mixed")
        let disabled = try await heard(field(mixed: false).disabled(true))
        XCTAssertFalse(disabled.map(\.name).contains("Reset to multiple values"), "none while disabled")
        try await inspectAccessibility(page(field(mixed: false, words: "Put them back"))) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["Season", "Winter", "Put them back", "Ask first."])
            let reset = try accessibilityElement(named: "Put them back", in: window)
            XCTAssertTrue(reset.accessibilityTraits.contains(.button))
            XCTAssertTrue(reset.accessibilityActivate())
            try await Task.sleep(nanoseconds: 100_000_000)
        }
        XCTAssertEqual(resets, 1)
    }

    /// A word shorter than 44 has the rest of it at both sides, so it is the
    /// same place right to left.
    @MainActor func testAShortResetTakesAPressAsMuchAtEachSide() {
        let target = KozmosMixedResetTarget()
        XCTAssertEqual(target.path(in: CGRect(x: 0, y: 0, width: 30, height: 20)).boundingRect, CGRect(x: -7, y: -4, width: 44, height: 44))
        XCTAssertEqual(target.path(in: CGRect(x: 0, y: 0, width: 150, height: 20)).boundingRect, CGRect(x: 0, y: -4, width: 150, height: 44))
        guard #available(iOS 17.0, *) else { return }
        XCTAssertEqual(target.layoutDirectionBehavior, .fixed)
    }

    /// What each call drew before these came: a label, a description, the
    /// optional text and the message at the places they had.
    @MainActor func testACallWithNoneOfTheseIsAsItWas() async throws {
        let field = KozmosFieldWrapper(label: "Name", description: "As the sign says it", optionalText: "Optional", helperText: "Up to 40") { control }
        let drawn = DrawnTexts.read(field, width: 328)
        XCTAssertEqual(drawn.map(\.words), ["Name", "Optional", "As the sign says it", "Up to 40"])
        let label = drawn[0].baselines[0]
        XCTAssertEqual(drawn[1].baselines[0], label, accuracy: 0.5, "on the label's baseline")
        XCTAssertEqual(drawn[2].baselines[0] - label, 26, accuracy: 0.7, "6 under the label's line")
        XCTAssertEqual(drawn[3].baselines[0] - drawn[2].baselines[0], 20 + 6 + 44 + 6, accuracy: 0.5, "6 over and 6 under a control of 44")
        XCTAssertEqual(drawn[2].x, 0, accuracy: 0.5)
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
