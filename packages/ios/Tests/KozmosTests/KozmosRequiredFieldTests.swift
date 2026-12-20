import SwiftUI
import XCTest

@testable import Kozmos

/// Decision 265 (GAP-469): every form control takes `required`. VoiceOver
/// says "Required", `requiredLabel`, after the control's name, first of its
/// states, as React's `aria-required` is said; a control that draws its own
/// label draws FieldWrapper's mark after it, seen and never heard.
final class KozmosRequiredFieldTests: XCTestCase {
    func testRequiredIsSaidFirstOfTheStates() {
        XCTAssertEqual(
            KozmosFieldState.hint(readOnly: true, readOnlyLabel: "Salt okunur", inError: true, errorMessage: "Çok uzun",
                                  leading: ["3/10"], required: true, requiredLabel: "Zorunlu"),
            "Zorunlu. 3/10. Salt okunur. Çok uzun"
        )
        XCTAssertEqual(KozmosFieldState.hint(readOnly: false, readOnlyLabel: "", inError: false, errorMessage: nil,
                                             required: true),
                       "Required")
        XCTAssertEqual(KozmosFieldState.hint(readOnly: false, readOnlyLabel: "", inError: false, errorMessage: nil), "")
    }

    /// The words each text field computes for its hint. That VoiceOver is
    /// given them on the field is checked in the interaction host's
    /// `testEachRequiredTextFieldSaysRequiredOnTheField`.
    func testEachTextFieldsComputedHintBeginsRequired() {
        XCTAssertEqual(KozmosInput(text: .constant(""), label: "Name", required: true).fieldHint, "Required")
        XCTAssertEqual(KozmosInput(text: .constant(""), label: "Name", readOnly: true, required: true,
                                   requiredLabel: "Zorunlu").fieldHint, "Zorunlu. Read only")
        XCTAssertEqual(KozmosPasswordInput(text: .constant(""), required: true).fieldHint, "Required")
        XCTAssertEqual(KozmosNumberInput(value: .constant(1), required: true).fieldHint, "Required")
        XCTAssertEqual(KozmosSearch(text: .constant(""), required: true).fieldHint, "Required")
        XCTAssertEqual(KozmosSearchBar(text: .constant(""), required: true).fieldHint, "Required")
        XCTAssertEqual(KozmosTextarea(text: .constant(""), required: true).fieldHint, "Required")
        XCTAssertEqual(KozmosCombobox(options: [], required: true).fieldHint, "Required")
        XCTAssertEqual(KozmosMultiSelect(options: [], required: true).fieldHint, "Required")
        XCTAssertEqual(KozmosChipInput(values: .constant([]), helperText: "Comma separated", required: true).fieldHint,
                       "Required. Comma separated")
    }
}

#if os(iOS)
  import UIKit

  /// Read through the accessibility tree VoiceOver walks, on the simulator:
  /// every control but the SwiftUI text fields, whose hints this process
  /// cannot read; InteractionTests'
  /// `testEachRequiredTextFieldSaysRequiredOnTheField` reads theirs.
  final class KozmosRequiredFieldHostedTests: XCTestCase {
    private final class TestWindow: UIWindow {
      override var safeAreaInsets: UIEdgeInsets { .zero }
    }

    /// Every control, required, with `count` elements that should say it.
    @MainActor private func controls(required: Bool) -> [(String, Int, AnyView)] {
      let options = [KozmosListboxOption(value: "a", label: "Alpha")]
      let day = Date(timeIntervalSince1970: 1_800_000_000)
      var all: [(String, Int, AnyView)] = []
      all.append(("Checkbox", 1, AnyView(KozmosCheckbox(checked: .constant(false), label: "Accept terms", required: required))))
      all.append(("Switch", 1, AnyView(KozmosSwitch(checked: .constant(false), label: "Notify me", required: required))))
      all.append(("RadioGroup", 2, AnyView(KozmosRadioGroup(required: required) {
        KozmosRadioGroupItem(value: "a", label: "Alpha", selection: .constant("a"))
        KozmosRadioGroupItem(value: "b", label: "Beta", selection: .constant("a"))
      })))
      all.append(("RadioGroupItem", 1, AnyView(KozmosRadioGroupItem(value: "a", label: "Alpha",
                                                                     selection: .constant(""), required: required))))
      all.append(("ChipInput", 1, AnyView(KozmosChipInput(values: .constant([]), label: "Tags", required: required))))
      all.append(("Select", 1, AnyView(KozmosSelect(value: nil, placeholder: "Pick one", label: "Level", required: required) {
        Text("One")
      })))
      all.append(("DatePicker", 1, AnyView(KozmosDatePicker(selection: .constant(day), label: "Opening day", required: required))))
      all.append(("DateRangePicker", 2, AnyView(KozmosDateRangePicker(startDate: .constant(day), endDate: .constant(day),
                                                                       label: "Stay", required: required))))
      all.append(("TimePicker", 1, AnyView(KozmosTimePicker(selection: .constant(day), label: "Opens at", required: required))))
      all.append(("ColorPicker", 1, AnyView(KozmosColorPicker(value: .constant("#135BEC"), label: "Brand", required: required))))
      return all
    }

    @MainActor func testEachRequiredControlIsSaidRequiredAndItsMarkIsNotSaid() async throws {
      let old = try XCTUnwrap(setAutomation(1))
      defer { _ = setAutomation(old) }
      for required in [true, false] {
        for (name, count, view) in controls(required: required) {
          let window = try await show { view }
          var saying: [NSObject] = []
          var everything: [NSObject] = []
          let deadline = Date().addingTimeInterval(required ? 5 : 0.5)
          repeat {
            everything = elements(in: window) + textFields(in: window).filter { !$0.accessibilityElementsHidden }
            saying = everything.filter { ($0.accessibilityHint ?? "").hasPrefix("Required") }
            if saying.count >= count, required { break }
            try await Task.sleep(nanoseconds: 50_000_000)
          } while Date() <= deadline
          let said = everything.map { "\($0.accessibilityLabel ?? "-")|\($0.accessibilityHint ?? "-")" }
          window.isHidden = true
          XCTAssertEqual(Set(saying.map { ObjectIdentifier($0) }).count, required ? count : 0,
                         "\(name), required \(required): \(said)")
          XCTAssertFalse(everything.contains { ($0.accessibilityLabel ?? "").contains("*") }, "\(name) says its mark: \(said)")
        }
      }
    }

    @MainActor private func show<Content: View>(@ViewBuilder _ content: () -> Content) async throws -> UIWindow {
      let window = TestWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 500))
      window.rootViewController = UIHostingController(rootView: content().padding(16).environment(\.colorScheme, .light))
      window.makeKeyAndVisible()
      try await Task.sleep(nanoseconds: 350_000_000)
      return window
    }

    @MainActor private func textFields(in view: UIView) -> [UIView] {
      if view is UITextField || view is UITextView { return [view] }
      return view.subviews.flatMap { textFields(in: $0) }
    }

    @MainActor private func elements(in node: NSObject) -> [NSObject] {
      if node.accessibilityElementsHidden { return [] }
      if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
      if node.isAccessibilityElement { return [node] }
      let children: [NSObject]
      if let items = node.accessibilityElements as? [NSObject], !items.isEmpty {
        children = items
      } else if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
        children = (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }
      } else if let view = node as? UIView {
        children = view.subviews
      } else {
        children = []
      }
      return children.flatMap { elements(in: $0) }
    }

    private static let accessibility = dlopen("/usr/lib/libAccessibility.dylib", RTLD_NOW)
    private func setAutomation(_ on: Int32) -> Int32? {
      typealias Get = @convention(c) () -> Int32
      typealias Set = @convention(c) (Int32) -> Void
      guard let library = Self.accessibility,
        let get = dlsym(library, "_AXSAutomationEnabled"),
        let set = dlsym(library, "_AXSSetAutomationEnabled")
      else { return nil }
      let old = unsafeBitCast(get, to: Get.self)()
      unsafeBitCast(set, to: Set.self)(on)
      return old
    }
  }
#endif
