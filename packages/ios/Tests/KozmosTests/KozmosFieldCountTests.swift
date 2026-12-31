import SwiftUI
import XCTest

@testable import Kozmos

/// `count` (GAP-432, GAP-461), as React's `resolveCharacterCount` and
/// FieldWrapper draw it: "n/limit" on the message line, before the message
/// and " · ", or alone; over the limit, or under a minimum once something is
/// typed, the field is in error with the count's message, unless the caller
/// says why itself. React counts by code point, so 👍 is one.
final class KozmosFieldCountTests: XCTestCase {
    func testTheCountReadsAsReactsRecipe() {
        let count = KozmosCharacterCount(limit: 10)
        XCTAssertEqual(count.resolve(""), KozmosResolvedCharacterCount(text: "0/10", message: nil))
        XCTAssertEqual(count.resolve("👍👍").text, "2/10")
        XCTAssertEqual(KozmosCharacterCount(limit: 3).resolve("abcd").message, "Maximum character limit exceeded")
        let minimum = KozmosCharacterCount(limit: 10, minimum: 5)
        XCTAssertNil(minimum.resolve("").message, "an empty field is unanswered, not wrong")
        XCTAssertEqual(minimum.resolve("ab").message, "Please enter at least 5 characters.")
        XCTAssertNil(minimum.resolve("abcde").message)
        let turkish = KozmosCharacterCount(limit: 3, label: { "\($0) / \($1) karakter" }, overLimit: "Çok uzun")
        XCTAssertEqual(turkish.resolve("abcd"), KozmosResolvedCharacterCount(text: "4 / 3 karakter", message: "Çok uzun"))
    }

    func testInputDrawsTheCountBeforeItsMessageAndSaysIt() {
        let over = KozmosInput(text: .constant("abcd"), label: "Code", count: KozmosCharacterCount(limit: 3))
        XCTAssertEqual(over.messageLine, "4/3 · Maximum character limit exceeded")
        XCTAssertEqual(over.effectiveStatus, .error)
        XCTAssertEqual(over.fieldHint, "4/3")
        XCTAssertEqual(over.fieldError, "Maximum character limit exceeded")
        let helped = KozmosInput(text: .constant("ab"), label: "Code", helperText: "Letters only",
                                 count: KozmosCharacterCount(limit: 3))
        XCTAssertEqual(helped.messageLine, "2/3 · Letters only")
        XCTAssertEqual(helped.effectiveStatus, .default)
        XCTAssertEqual(helped.fieldHint, "2/3")
        XCTAssertNil(helped.fieldError)
        let own = KozmosInput(text: .constant("abcd"), label: "Code", errorMessage: "Taken",
                              count: KozmosCharacterCount(limit: 3))
        XCTAssertEqual(own.messageLine, "4/3 · Taken", "the caller's own words win")
        let flagged = KozmosInput(text: .constant("abcd"), label: "Code", error: true, count: KozmosCharacterCount(limit: 3))
        XCTAssertEqual(flagged.messageLine, "4/3", "a flag keeps the count's message out, as React's `true`")
        XCTAssertEqual(KozmosInput(text: .constant("ab"), label: "Code").messageLine, nil)
    }

    func testTextareaIsAsTallAsReactsAndCountsItsWords() {
        // `min-h-20`; `rows` lines of 20, `py-2` and the 1 edge.
        XCTAssertEqual(KozmosTextarea.height(rows: nil), 80)
        XCTAssertEqual(KozmosTextarea.height(rows: 2), 80)
        XCTAssertEqual(KozmosTextarea.height(rows: 5), 118)
        let over = KozmosTextarea(text: .constant("abcd"), label: "Note", count: KozmosCharacterCount(limit: 3))
        XCTAssertTrue(over.inError)
        XCTAssertEqual(over.messageLine, "4/3 · Maximum character limit exceeded")
        XCTAssertEqual(over.fieldHint, "4/3")
        XCTAssertEqual(over.fieldError, "Maximum character limit exceeded")
        let fine = KozmosTextarea(text: .constant("ab"), label: "Note", count: KozmosCharacterCount(limit: 3))
        XCTAssertFalse(fine.inError)
        XCTAssertEqual(fine.messageLine, "2/3")
    }
}

#if os(iOS)
  import UIKit

  /// GAP-485: the visibility toggle asks for the other state whether the
  /// caller holds `visible` or not, through `onVisibleChange`; held, the
  /// field shows what the caller sets, not what the toggle asked for.
  final class KozmosPasswordToggleHostedTests: XCTestCase {
    private final class Asked: ObservableObject {
      @Published var visible: Bool?
      var asked: [Bool] = []
    }

    private struct Held: View {
      @ObservedObject var state: Asked
      var body: some View {
        KozmosPasswordInput(text: .constant("hunter2"), label: "Password", visible: state.visible,
                            onVisibleChange: { (next: Bool) in state.asked.append(next) })
      }
    }

    @MainActor private func toggle(in window: UIWindow, named name: String) -> NSObject? {
      accessibilityElements(window).first { $0.accessibilityLabel == name }
    }

    @MainActor private func secure(in view: UIView) -> Bool? {
      if let field = view as? UITextField { return field.isSecureTextEntry }
      for child in view.subviews { if let found = secure(in: child) { return found } }
      return nil
    }

    @MainActor func testTheToggleAsksForTheOtherStateWhileVisibleIsHeld() async throws {
      let state = Asked()
      state.visible = false
      try await inspectAccessibility(Held(state: state).padding(16), size: CGSize(width: 390, height: 300)) { window in
        let show = try XCTUnwrap(toggle(in: window, named: "Show password"), "no Show password toggle")
        XCTAssertTrue(show.accessibilityActivate())
        try await Task.sleep(nanoseconds: 200_000_000)
        XCTAssertEqual(state.asked, [true], "the held toggle asked for nothing")
        XCTAssertEqual(secure(in: window), true, "held hidden, the field showed the password")
        state.visible = true
        try await Task.sleep(nanoseconds: 300_000_000)
        XCTAssertEqual(secure(in: window), false, "the caller's visible is not drawn")
        let hide = try XCTUnwrap(toggle(in: window, named: "Hide password"), "no Hide password toggle")
        XCTAssertTrue(hide.accessibilityActivate())
        try await Task.sleep(nanoseconds: 200_000_000)
        XCTAssertEqual(state.asked, [true, false])
        // Not held: the field toggles itself, and still reports it.
        state.visible = nil
        try await Task.sleep(nanoseconds: 300_000_000)
        XCTAssertEqual(secure(in: window), true)
        let own = try XCTUnwrap(toggle(in: window, named: "Show password"))
        XCTAssertTrue(own.accessibilityActivate())
        try await Task.sleep(nanoseconds: 300_000_000)
        XCTAssertEqual(state.asked, [true, false, true])
        XCTAssertEqual(secure(in: window), false, "the field's own toggle did not show the password")
      }
    }
  }
#endif
