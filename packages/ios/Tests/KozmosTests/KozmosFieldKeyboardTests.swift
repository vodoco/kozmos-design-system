import SwiftUI
import XCTest

@testable import Kozmos

#if os(iOS)
  import UIKit

  /// GAP-473, GAP-474: React's `type`, `inputMode`, `autoCapitalize`,
  /// `enterKeyHint` and `autoComplete` are SwiftUI's environment, set by the
  /// caller round the part: `.keyboardType`, `.textInputAutocapitalization`,
  /// `.submitLabel` and `.textContentType`. Hosted on the simulator, each
  /// reaches the text field each part draws. Search and SearchBar take
  /// `submitLabel` themselves, search by default, as a browser's search
  /// field's key is; NumberInput draws a number's keyboard of its own.
  final class KozmosFieldKeyboardTests: XCTestCase {
    @MainActor private func field<V: View>(in content: V) async throws -> (UIWindow, UITextField) {
      let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 600))
      window.rootViewController = UIHostingController(rootView: content.padding(16))
      window.makeKeyAndVisible()
      var found: UITextField?
      for _ in 0..<40 {
        found = textFields(in: window).first
        if found != nil { break }
        try await Task.sleep(nanoseconds: 25_000_000)
      }
      try await Task.sleep(nanoseconds: 100_000_000)
      return (window, try XCTUnwrap(found, "no text field"))
    }

    @MainActor private func textFields(in view: UIView) -> [UITextField] {
      if let field = view as? UITextField { return [field] }
      return view.subviews.flatMap { textFields(in: $0) }
    }

    /// The caller's keyboard, round a part.
    private struct Keyboarded<Part: View>: View {
      let part: Part
      var body: some View {
        part
          .keyboardType(.emailAddress)
          .textInputAutocapitalization(.characters)
          .textContentType(.username)
          .submitLabel(.go)
      }
    }

    @MainActor func testTheCallersKeyboardReachesEachField() async throws {
      let options = [KozmosListboxOption(value: "a", label: "Alpha")]
      var parts: [(String, AnyView)] = []
      parts.append(("Input", AnyView(Keyboarded(part: KozmosInput(text: .constant(""), label: "Email")))))
      parts.append(("PasswordInput", AnyView(Keyboarded(part: KozmosPasswordInput(text: .constant(""), label: "PIN")))))
      parts.append(("PasswordInput shown", AnyView(Keyboarded(part: KozmosPasswordInput(text: .constant(""), label: "PIN",
                                                                                         defaultVisible: true)))))
      parts.append(("Combobox", AnyView(Keyboarded(part: KozmosCombobox(options: options, label: "Type")))))
      for (name, view) in parts {
        let (window, field) = try await field(in: view)
        XCTAssertEqual(field.keyboardType, .emailAddress, "\(name) keyboard")
        XCTAssertEqual(field.autocapitalizationType, .allCharacters, "\(name) capitals")
        XCTAssertEqual(field.textContentType, .username, "\(name) autofill")
        XCTAssertEqual(field.returnKeyType, .go, "\(name) return key")
        window.isHidden = true
      }
    }

    @MainActor func testSearchFieldsTakeTheCallersKeyboardAndASearchKey() async throws {
      var parts: [(String, AnyView, UIReturnKeyType)] = []
      parts.append(("Search", AnyView(Keyboarded(part: KozmosSearch(text: .constant(""), label: "Gate"))), .search))
      parts.append(("SearchBar", AnyView(Keyboarded(part: KozmosSearchBar(text: .constant("")))), .search))
      parts.append(("Search go", AnyView(KozmosSearch(text: .constant(""), label: "Gate", submitLabel: .go)), .go))
      parts.append(("SearchBar go", AnyView(KozmosSearchBar(text: .constant(""), submitLabel: .go)), .go))
      for (name, view, key) in parts {
        let (window, field) = try await field(in: view)
        XCTAssertEqual(field.returnKeyType, key, "\(name) return key")
        if !name.hasSuffix("go") {
          XCTAssertEqual(field.keyboardType, .emailAddress, "\(name) keyboard")
          XCTAssertEqual(field.autocapitalizationType, .allCharacters, "\(name) capitals")
          XCTAssertEqual(field.textContentType, .username, "\(name) autofill")
        }
        window.isHidden = true
      }
    }

    @MainActor func testANumberIsTypedOnANumbersKeyboardWithTheCallersKey() async throws {
      let (window, field) = try await field(in: KozmosNumberInput(value: .constant(4), label: "Floors").submitLabel(.next))
      XCTAssertEqual(field.keyboardType, .numbersAndPunctuation)
      XCTAssertEqual(field.returnKeyType, .next)
      window.isHidden = true
    }

    /// GAP-496: the product can ask for a pad, as React's `inputMode`.
    @MainActor func testANumbersKeyboardCanBeChosen() async throws {
      for (asked, drawn) in [(KozmosNumberKeyboard.decimalPad, UIKeyboardType.decimalPad), (.numberPad, .numberPad), (.numbersAndPunctuation, .numbersAndPunctuation)] {
        let (window, field) = try await field(in: KozmosNumberInput(value: .constant(4), label: "Width", keyboardType: asked))
        XCTAssertEqual(field.keyboardType, drawn)
        window.isHidden = true
      }
    }
  }
#endif

/// GAP-496: a decimal pad types its region's separator, and no other.
final class KozmosNumberTypedTests: XCTestCase {
  func testANumberIsReadAsItsRegionTypesIt() {
    XCTAssertEqual(KozmosNumberInput.number("3.5", separator: "."), 3.5)
    XCTAssertEqual(KozmosNumberInput.number("3,5", separator: ","), 3.5, "a comma, where the region writes one")
    XCTAssertEqual(KozmosNumberInput.number("3.5", separator: ","), 3.5, "a point is one everywhere, as it was")
    XCTAssertEqual(KozmosNumberInput.number("-0,25", separator: ","), -0.25)
    XCTAssertEqual(KozmosNumberInput.number("\u{663}\u{66B}\u{665}", separator: "\u{66B}"), 3.5, "Arabic digits and separator")
    XCTAssertNil(KozmosNumberInput.number("3,5", separator: "."), "a comma is no point where the region writes one")
    XCTAssertNil(KozmosNumberInput.number("1,234,5", separator: ","))
    XCTAssertNil(KozmosNumberInput.number("", separator: ","))
    XCTAssertNil(KozmosNumberInput.number("½", separator: ","))
    XCTAssertEqual(KozmosNumberInput.draftValue("3.5", mixed: true, drafting: false), .some(3.5))
  }
}
