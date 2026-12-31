import SwiftUI
import XCTest

@testable import Kozmos

/// `maxLength` (GAP-471), as the browser's `maxlength`: a field takes at
/// most that many characters, a keystroke past it is refused, and text
/// pasted past it is cut to the room left, in place, never splitting a
/// character. An edit that shortens the text is always taken.
final class KozmosFieldLimitTests: XCTestCase {
    func testTypingStopsAtTheLimit() {
        XCTAssertEqual(KozmosTextLimit.apply("abcd", to: "abc", limit: 3), "abc")
        XCTAssertEqual(KozmosTextLimit.apply("ab", to: "a", limit: 3), "ab")
        XCTAssertEqual(KozmosTextLimit.apply("abcdef", to: "", limit: nil), "abcdef")
    }

    func testAPasteIsCutToTheRoomLeftWhereItLands() {
        // "ab|c", five at most: two of "XYZW" fit, before the "c".
        XCTAssertEqual(KozmosTextLimit.apply("abXYZWc", to: "abc", limit: 5), "abXYc")
        // A selection replaced: "a[bc]d" with "123456", four at most.
        XCTAssertEqual(KozmosTextLimit.apply("a123456d", to: "abcd", limit: 4), "a12d")
    }

    func testACharacterIsNeverCutInTwo() {
        // 👍 is two UTF-16 units, as the browser counts it: one unit of room
        // takes none of it.
        XCTAssertEqual(KozmosTextLimit.apply("ab👍", to: "ab", limit: 3), "ab")
        XCTAssertEqual(KozmosTextLimit.apply("ab👍", to: "ab", limit: 4), "ab👍")
    }

    func testAValuePastTheLimitCanStillBeEditedDown() {
        XCTAssertEqual(KozmosTextLimit.apply("abcd", to: "abcde", limit: 3), "abcd")
        XCTAssertEqual(KozmosTextLimit.apply("abcdeX", to: "abcde", limit: 3), "abcde")
    }

    /// A mark that joins the character before it is an insertion of its
    /// own: past the limit it is refused and the old text kept, as the
    /// browser does, never the character it joins taken away. Compared by
    /// scalar, as Swift's `==` takes "é" and "e\u{301}" for one.
    func testAJoiningMarkPastTheLimitIsRefusedAndTheOldTextKept() {
        XCTAssertEqual(scalars(KozmosTextLimit.apply("cafe\u{301}", to: "cafe", limit: 4)), scalars("cafe"))
        XCTAssertEqual(scalars(KozmosTextLimit.apply("กกกกก\u{E35}", to: "กกกกก", limit: 5)), scalars("กกกกก"))
        XCTAssertEqual(scalars(KozmosTextLimit.apply("👍\u{1F3FD}", to: "👍", limit: 2)), scalars("👍"))
        // With room, the mark goes in.
        XCTAssertEqual(scalars(KozmosTextLimit.apply("cafe\u{301}", to: "cafe", limit: 5)), scalars("cafe\u{301}"))
    }

    /// A family emoji, eight units, goes in whole or not at all.
    func testAFamilyEmojiGoesInWholeOrNotAtAll() {
        let family = "\u{1F468}\u{200D}\u{1F469}\u{200D}\u{1F467}"
        XCTAssertEqual(scalars(KozmosTextLimit.apply("ab" + family, to: "ab", limit: 5)), scalars("ab"))
        XCTAssertEqual(scalars(KozmosTextLimit.apply("ab" + family, to: "ab", limit: 10)), scalars("ab" + family))
    }

    /// Over the limit, as the product set it, a selection typed over takes
    /// no insertion, as the browser's room for it is none: "[ab]cdef" at 3,
    /// "x" typed, keeps "cdef". Only taking text away is always taken.
    func testOverTheLimitASelectionTypedOverTakesNoInsertion() {
        XCTAssertEqual(KozmosTextLimit.apply("xcdef", to: "abcdef", limit: 3), "cdef")
        XCTAssertEqual(KozmosTextLimit.apply("cdef", to: "abcdef", limit: 3), "cdef")
        XCTAssertEqual(KozmosTextLimit.apply("cdeX", to: "cdef", limit: 4), "cdeX")
    }

    private func scalars(_ text: String) -> [UInt32] { text.unicodeScalars.map { $0.value } }
}

#if os(iOS)
  import UIKit

  /// Hosted on the simulator: the text field each part draws takes at most
  /// `maxLength` characters, typed or pasted, through the keyboard's path,
  /// and shows what it holds.
  final class KozmosFieldLimitHostedTests: XCTestCase {
    private final class Host: ObservableObject {
      @Published var text: String
      init(_ text: String) { self.text = text }
    }

    private struct Hosted<Field: View>: View {
      @ObservedObject var host: Host
      let field: (Binding<String>) -> Field
      var body: some View { field($host.text) }
    }

    @MainActor private func host<V: View>(_ content: V) async -> UIWindow {
      let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
      window.rootViewController = UIHostingController(rootView: content.padding(16))
      window.makeKeyAndVisible()
      await settle()
      return window
    }

    @MainActor private func settle() async {
      for _ in 0..<8 { try? await Task.sleep(nanoseconds: 30_000_000) }
    }

    @MainActor private func inputs(in view: UIView) -> [UIView & UITextInput] {
      if let field = view as? UITextField { return [field] }
      if let area = view as? UITextView { return [area] }
      return view.subviews.flatMap { inputs(in: $0) }
    }

    /// The parts with `maxLength`, each with 3 at most, holding `host`'s text.
    @MainActor private func parts(_ host: Host) -> [(String, AnyView)] {
      var parts: [(String, AnyView)] = []
      parts.append(("Input", AnyView(Hosted(host: host) { KozmosInput(text: $0, label: "Code", maxLength: 3) })))
      parts.append(("PasswordInput", AnyView(Hosted(host: host) {
        KozmosPasswordInput(text: $0, label: "PIN", defaultVisible: true, maxLength: 3)
      })))
      parts.append(("Search", AnyView(Hosted(host: host) { KozmosSearch(text: $0, label: "Gate", maxLength: 3) })))
      parts.append(("SearchBar", AnyView(Hosted(host: host) { KozmosSearchBar(text: $0, maxLength: 3) })))
      parts.append(("Textarea", AnyView(Hosted(host: host) { KozmosTextarea(text: $0, label: "Note", maxLength: 3) })))
      parts.append(("Combobox", AnyView(Hosted(host: host) {
        KozmosCombobox(inputValue: $0, options: [], label: "Type", maxLength: 3)
      })))
      return parts
    }

    @MainActor func testEachFieldTakesAtMostItsLengthTypedOrPasted() async throws {
      for (name, _) in parts(Host("")) {
        let holder = Host("ab")
        let view = try XCTUnwrap(parts(holder).first { $0.0 == name }?.1)
        let window = await host(view)
        defer { window.isHidden = true }
        let field = try XCTUnwrap(inputs(in: window).first, "\(name): no text field")
        XCTAssertTrue(field.becomeFirstResponder(), "\(name) took no focus")
        await settle()
        // Typed: the third character is taken, the fourth refused.
        await type("c", into: field)
        await type("d", into: field)
        XCTAssertEqual(holder.text, "abc", "\(name) held \(holder.text)")
        XCTAssertEqual(text(of: field), "abc", "\(name) shows \(text(of: field))")
        // Pasted over everything: cut to the limit.
        field.selectedTextRange = field.textRange(from: field.beginningOfDocument, to: field.endOfDocument)
        await type("WXYZ", into: field)
        XCTAssertEqual(holder.text, "WXY", "\(name) held \(holder.text) after a paste")
        XCTAssertEqual(text(of: field), "WXY", "\(name) shows \(text(of: field)) after a paste")
        field.resignFirstResponder()
      }
    }

    /// A hidden password is typed into a SecureField, a secure text entry
    /// field, and takes at most its length there too.
    @MainActor func testAHiddenPasswordTakesAtMostItsLengthTypedOrPasted() async throws {
      let holder = Host("")
      let window = await host(Hosted(host: holder) { KozmosPasswordInput(text: $0, label: "PIN", maxLength: 3) })
      defer { window.isHidden = true }
      let field = try XCTUnwrap(inputs(in: window).first as? UITextField, "no text field")
      XCTAssertTrue(field.isSecureTextEntry, "the hidden password is not a secure field")
      XCTAssertTrue(field.becomeFirstResponder(), "the password took no focus")
      await settle()
      for letter in ["a", "b", "c", "d"] { await type(letter, into: field) }
      XCTAssertEqual(holder.text, "abc", "the hidden password held \(holder.text)")
      XCTAssertEqual(field.text, "abc", "the hidden password shows \(field.text ?? "")")
      field.selectedTextRange = field.textRange(from: field.beginningOfDocument, to: field.endOfDocument)
      await type("WXYZ", into: field)
      XCTAssertEqual(holder.text, "WXY", "the hidden password held \(holder.text) after a paste")
      field.resignFirstResponder()
    }

    private final class Number: ObservableObject {
      @Published var value: Double?
      @Published var mixed = true
    }

    private struct Numbered: View {
      @ObservedObject var number: Number
      let limit: Int?
      var body: some View {
        KozmosNumberInput(value: Binding(get: { number.value }, set: { number.value = $0; number.mixed = false }),
                          label: "Width", mixed: number.mixed, maxLength: limit)
      }
    }

    /// NumberInput's: a mixed field, which is text until it is left, takes at
    /// most its length, and a number any, as in the browser.
    @MainActor func testAMixedNumberTakesAtMostItsLengthAndANumberAny() async throws {
      for (limit, mixed, held) in [(3, true, "123"), (3, false, "12345"), (nil, true, "12345")] as [(Int?, Bool, String)] {
        let number = Number()
        number.mixed = mixed
        let window = await host(Numbered(number: number, limit: limit))
        defer { window.isHidden = true }
        let field = try XCTUnwrap(inputs(in: window).first as? UITextField)
        XCTAssertTrue(field.becomeFirstResponder())
        await settle()
        for digit in ["1", "2", "3", "4", "5"] { await type(digit, into: field) }
        let name = "limit \(String(describing: limit)), mixed \(mixed)"
        XCTAssertEqual(field.text, held, name)
        XCTAssertEqual(number.value, Double(held), name)
        XCTAssertTrue(field.isFirstResponder, "\(name): the field lost the focus as it stopped being mixed")
        field.resignFirstResponder()
      }
    }

    /// Types as the keyboard does: the text inserted, then the field's
    /// editing-changed actions called on their targets themselves (a hosted
    /// window's `sendActions` reaches none) and its change notification.
    @MainActor private func type(_ text: String, into field: UIView & UITextInput) async {
      field.insertText(text)
      if let control = field as? UITextField {
        for target in control.allTargets {
          for action in control.actions(forTarget: target, forControlEvent: .editingChanged) ?? [] {
            _ = (target as NSObject).perform(NSSelectorFromString(action), with: control)
          }
        }
        NotificationCenter.default.post(name: UITextField.textDidChangeNotification, object: control)
      } else if let area = field as? UITextView {
        area.delegate?.textViewDidChange?(area)
        NotificationCenter.default.post(name: UITextView.textDidChangeNotification, object: area)
      }
      await settle()
    }

    @MainActor private func text(of field: UIView & UITextInput) -> String {
      (field as? UITextField)?.text ?? (field as? UITextView)?.text ?? ""
    }
  }
#endif
