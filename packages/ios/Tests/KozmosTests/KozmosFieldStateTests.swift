import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-235: UIKit has no read-only trait, so a read-only field was said as
/// an editable one; GAP-236: a field's error was a text of its own after it,
/// heard only by moving past the field. Each field says "Read only" as its
/// hint, and its error's words on the field itself whatever the reader's
/// "Speak Hints" setting (GAP-394: they were in the hint).
final class KozmosFieldStateTests: XCTestCase {
    func testTheHintSaysReadOnlyThenTheError() {
        XCTAssertEqual(KozmosFieldState.hint(readOnly: true, readOnlyLabel: "Read only", inError: true, errorMessage: "Enter a value."),
                       "Read only. Enter a value.")
        XCTAssertEqual(KozmosFieldState.hint(readOnly: false, readOnlyLabel: "Read only", inError: false, errorMessage: "Enter a value."), "")
        XCTAssertEqual(KozmosFieldState.hint(readOnly: true, readOnlyLabel: "Schreibgeschützt", inError: false, errorMessage: nil), "Schreibgeschützt")
    }

    func testOTPInputSaysItsDigitCountThenReadOnlyThenItsError() {
        let otp = KozmosOTPInput(value: .constant("12"), readOnly: true, error: true, errorMessage: "Wrong code.")
        XCTAssertEqual(otp.accessibilityHint, "6 digits. Read only")
        XCTAssertEqual(otp.fieldError, "Wrong code.")
        XCTAssertEqual(KozmosOTPInput(value: .constant("")).accessibilityHint, "6 digits")
        XCTAssertNil(KozmosOTPInput(value: .constant("")).fieldError)
    }

    /// GAP-375: Textarea, Search, Slider and SegmentedControl are in error as
    /// React's `error` is, a flag or words; with words, VoiceOver hears them
    /// on the part (on each option of a SegmentedControl).
    func testTheFourPartsInErrorSayTheirWordsOnThePart() {
        let words = "Choose a level."
        let parts: [(String, (Bool, String?) -> (inError: Bool, said: String?))] = [
            ("Textarea", { let p = KozmosTextarea(text: .constant(""), error: $0, errorMessage: $1); return (p.inError, p.fieldError) }),
            ("Search", { let p = KozmosSearch(text: .constant(""), error: $0, errorMessage: $1); return (p.inError, p.fieldError) }),
            ("Slider", { let p = KozmosSlider(value: .constant(0.5), error: $0, errorMessage: $1); return (p.inError, p.fieldError) }),
            ("SegmentedControl", {
                let p = KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], error: $0, errorMessage: $1)
                return (p.inError, p.optionError)
            }),
        ]
        for (name, part) in parts {
            XCTAssertEqual(part(false, nil).inError, false, "\(name) is in error at rest")
            XCTAssertNil(part(false, nil).said, "\(name) says something at rest")
            XCTAssertEqual(part(true, nil).inError, true, "\(name): the flag does not put it in error")
            XCTAssertNil(part(true, nil).said, "\(name): the flag alone says something")
            XCTAssertEqual(part(false, words).inError, true, "\(name): words do not put it in error")
            XCTAssertEqual(part(false, words).said, words, "\(name) does not say its words")
            XCTAssertEqual(part(false, "").inError, false, "\(name): empty words put it in error")
        }
    }

    /// GAP-375: in error, each part is edged in danger 600 and its range, its
    /// lines and its chosen option's words take the error, as React's do.
    @MainActor func testTheFourPartsInErrorTakeTheDangerEdge() throws {
        let danger = KozmosColors.primitivesColorsEmotionalDanger600
        try assertSameColour(KozmosTextarea(text: .constant(""), error: true).edgeColor, danger, "Textarea's edge in error")
        try assertSameColour(KozmosTextarea(text: .constant("")).edgeColor, KozmosColors.semanticsBorderInput, "Textarea's edge at rest")
        try assertSameColour(KozmosSearch(text: .constant(""), errorMessage: "No match.").edgeColor, danger, "Search's edge in error")
        try assertSameColour(KozmosSearch(text: .constant("")).edgeColor, KozmosColors.semanticsBorderInput, "Search's edge at rest")
        let wrong = KozmosSliderLook(disabled: false, inError: true), rest = KozmosSliderLook(disabled: false, inError: false)
        try assertSameColour(wrong.range, danger, "Slider's range in error")
        try assertSameColour(wrong.trackLine, danger, "Slider's track's line in error")
        try assertSameColour(wrong.thumbLine, danger, "Slider's thumb's ring in error")
        try assertSameColour(rest.range, KozmosColors.primitivesColorsTheme600, "Slider's range at rest")
        try assertSameColour(rest.trackLine, KozmosColors.semanticsBorderInput, "Slider's track's line at rest")
        let segmented = KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], error: true)
        try assertSameColour(segmented.edgeColor, danger, "SegmentedControl's edge in error")
        XCTAssertEqual(segmented.edgeWidth, 2)
        try assertSameColour(segmented.selectedForeground, KozmosColors.semanticsEmotionDangerText, "SegmentedControl's chosen words in error")
        let resting = KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"])
        try assertSameColour(resting.edgeColor, KozmosColors.primitivesColorsBackground200, "SegmentedControl's edge at rest")
        XCTAssertEqual(resting.edgeWidth, 1)
        try assertSameColour(resting.selectedForeground, KozmosColors.primitivesColorsForeground0, "SegmentedControl's chosen words at rest")
    }

    /// GAP-377: Select's words are said on its trigger, and are not its hint
    /// (GAP-394); the flag alone keeps the edge and says nothing.
    func testSelectSaysItsWordsOnItsTrigger() {
        let worded = KozmosSelect(value: nil, placeholder: "Choose a floor", errorMessage: "Choose a floor.") { EmptyView() }
        XCTAssertEqual(worded.shownMessage, "Choose a floor.")
        XCTAssertEqual(worded.triggerHint, "")
        let flagged = KozmosSelect(value: nil, placeholder: "Choose a floor", error: true) { EmptyView() }
        XCTAssertNil(flagged.shownMessage)
        XCTAssertEqual(flagged.triggerHint, "")
    }

    /// GAP-376: FileUpload's status, its message and its names, as React's:
    /// a refused pick, then the product's words, then its helper text; the
    /// drop area named its browse words and its label.
    @MainActor func testFileUploadsStatusMessageAndNames() throws {
        let helped = KozmosFileUpload(helperText: "PNG or SVG.", status: .warning)
        XCTAssertEqual(helped.resolvedStatus, .warning)
        XCTAssertEqual(helped.message, "PNG or SVG.")
        try assertSameColour(helped.statusEdge, KozmosColors.primitivesColorsEmotionalAlert800, "warning's edge")
        XCTAssertEqual(helped.triggerHint, "PNG or SVG.")
        XCTAssertEqual(helped.dropzoneTriggerHint, "PNG or SVG.")
        // The drop area's second line is inside the button, whose name hides
        // it: said first, as it is drawn (GAP-579).
        let limited = KozmosFileUpload(maxSizeLabel: KozmosFileUpload.defaultMaxSizeLabel, maxSize: 2_097_152, helperText: "PNG or SVG.")
        XCTAssertEqual(limited.dropzoneTriggerHint, "Max 2.0 MB. PNG or SVG.")
        XCTAssertEqual(KozmosFileUpload().dropzoneTriggerHint, "")
        let success = KozmosFileUpload(status: .success)
        try assertSameColour(success.statusEdge, KozmosColors.primitivesColorsEmotionalSuccess800, "success's edge")
        let worded = KozmosFileUpload(helperText: "PNG or SVG.", status: .success, errorMessage: "Upload a logo.")
        XCTAssertEqual(worded.resolvedStatus, .error)
        XCTAssertEqual(worded.message, "Upload a logo.")
        XCTAssertEqual(worded.errorWords, "Upload a logo.")
        XCTAssertEqual(worded.triggerHint, "", "the error is in the hint, where hints off loses it (GAP-394)")
        try assertSameColour(worded.statusEdge, KozmosColors.primitivesColorsEmotionalDanger600, "error's edge")
        XCTAssertEqual(KozmosFileUpload(error: true).resolvedStatus, .error)
        XCTAssertNil(KozmosFileUpload().statusEdge)
        XCTAssertEqual(KozmosFileUpload().resolvedStatus, .default)
        let refused = KozmosFileUpload(holding: [], refusal: "Select up to 3 files.", errorMessage: "Upload a logo.")
        XCTAssertEqual(refused.resolvedStatus, .error)
        XCTAssertEqual(refused.message, "Select up to 3 files.", "a refused pick is not said first")
        XCTAssertEqual(KozmosFileUpload(browseLabel: "Add logo", label: "Client logo").triggerName, "Add logo: Client logo")
        XCTAssertEqual(KozmosFileUpload(browseLabel: "Add logo").triggerName, "Add logo")
    }

    /// GAP-375: each part is one view whatever its words. SegmentedControl's
    /// body chose between the track alone and a stack with a label or a
    /// message, so an error's words drew every option anew and VoiceOver
    /// lost the option it was on. A body that is `_ConditionalContent` at
    /// its top is two views; the field frame and a stack are one.
    func testEachPartIsOneViewWhateverItsWords() {
        let bodies: [(String, String, String)] = [
            ("SegmentedControl", String(reflecting: KozmosSegmentedControl.Body.self), "SwiftUI.VStack<"),
            ("Textarea", String(reflecting: KozmosTextarea.Body.self), "Kozmos.KozmosFieldFrame<"),
            ("Search", String(reflecting: KozmosSearch.Body.self), "Kozmos.KozmosFieldFrame<"),
            ("Slider", String(reflecting: KozmosSlider.Body.self), "Kozmos.KozmosFieldFrame<"),
            ("FieldFrame", String(reflecting: KozmosFieldFrame<EmptyView>.Body.self), "SwiftUI.VStack<"),
            // The name Textarea and Search take from their label: one
            // modifier, labelled or not, so the field is the same view as a
            // label comes or goes (review of N3).
            ("FieldName", String(reflecting: KozmosFieldName.Body.self), "SwiftUI.ModifiedContent<"),
        ]
        for (part, body, one) in bodies {
            XCTAssertFalse(body.hasPrefix("SwiftUI._ConditionalContent<"), "\(part) is two views by its words: \(body.prefix(160))")
            XCTAssertTrue(body.hasPrefix(one), "\(part)'s body is \(body.prefix(160))")
        }
    }
}

// No hosted test reads the hint off a SwiftUI text field: the accessibility
// tree the hosted tests walk (KozmosMixedPickerTests' `elements(in:)`)
// reaches no TextField or SecureField element, and the UIKit text field
// under it carries no SwiftUI hint (tried 18 Nov on the pinned simulator:
// an empty tree, and a nil hint, for all five fields). VoiceOver's reading
// is to be heard on a device.
