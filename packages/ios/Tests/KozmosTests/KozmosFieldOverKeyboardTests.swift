import SwiftUI
import XCTest

@testable import Kozmos

#if os(iOS)
import UIKit

/// GAP-624: the box of a field that is typed in is brought over the keyboard.
/// That it is, on a real screen, is `InteractionTests`' to say.
final class KozmosFieldOverKeyboardTests: XCTestCase {
    /// What it scrolls in goes on for a box to end 8 over the keyboard, or over
    /// its own foot: never back, never past its content's end, and never with
    /// the box's top out of view.
    func testHowFarABoxIsBroughtOverTheKeyboard() {
        for (box, foot, content, far) in [(516...560, 800, 2000, 50), (466...510, 800, 2000, 0), (256...300, 800, 2000, 0), (441...485, 483, 2000, 10),
                                          (516...560, 800, 540, 40), (516...560, 800, 510, 10), (516...560, 800, 400, 0),
                                          (150...700, 800, 2000, 30), (90...700, 800, 2000, 0)] as [(ClosedRange<CGFloat>, CGFloat, CGFloat, CGFloat)] {
            XCTAssertEqual(KozmosOverKeyboard.distance(box: box, keyboard: 518, view: 100...foot, top: 120, offset: 82, content: content), far, "\(box), \(foot), \(content)")
        }
    }

    /// Pages that go sideways are not moved up.
    func testWhatScrollsUpAndDown() {
        let view = CGSize(width: 390, height: 600)
        for (width, height, scrolls) in [(390, 2000, true), (390, 300, true), (1170, 600, false), (1170, 300, false), (1170, 2000, true)] as [(CGFloat, CGFloat, Bool)] {
            XCTAssertEqual(KozmosOverKeyboard.scrolls(CGSize(width: width, height: height), in: view), scrolls, "\(width) by \(height)")
        }
    }

    /// Every field that is typed in has the reach behind all of its box, and
    /// only while it is typed in.
    @MainActor func testEveryFieldsWholeBoxIsBrought() async throws {
        let text = Binding.constant("abc")
        let fields: [(String, CGFloat, AnyView)] = [
            ("Input", 44, AnyView(KozmosInput(text: text, label: "Name", helperText: "Help"))),
            ("PasswordInput", 44, AnyView(KozmosPasswordInput(text: text, label: "Name", helperText: "Help"))),
            ("NumberInput", 44, AnyView(KozmosNumberInput(value: .constant(12), label: "Name", helperText: "Help"))),
            ("Search", 44, AnyView(KozmosSearch(text: text))),
            ("SearchBar", 44, AnyView(KozmosSearchBar(text: text))),
            ("Textarea", 80, AnyView(KozmosTextarea(text: text, label: "Name"))),
            ("Combobox", 44, AnyView(KozmosCombobox(value: text, options: [], label: "Name"))),
            ("MultiSelect", 44, AnyView(KozmosMultiSelect(selectedValues: .constant([]), options: [], label: "Name"))),
            ("ChipInput", 44, AnyView(KozmosChipInput(values: .constant([]), label: "Name", helperText: "Help"))),
            ("OTPInput", 44, AnyView(KozmosOTPInput(length: 6, value: .constant(""), label: "Name", helperText: "Help"))),
            ("AIInputBar", 44, AnyView(KozmosAIInputBar(text: text, onSubmit: { _ in }))),
            ("WashedField", 40, AnyView(KozmosWashedField(text: text, placeholder: "Where from?"))),
            ("WashedField of lines", 80, AnyView(KozmosWashedField(text: text, placeholder: "What happened?", multiline: true))),
            ("WayfindingInputRow", 40, AnyView(KozmosWayfindingInputRow(originValue: text, destinationValue: text, onSwap: {}))),
            ("ColorPicker", 44, AnyView(KozmosColorPicker(value: .constant("#135BEC"), label: "Name", showPickerPanel: false))),
        ]
        for (name, height, field) in fields {
            let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 600))
            window.rootViewController = UIHostingController(rootView: field.padding(16))
            window.makeKeyAndVisible()
            defer { window.isHidden = true }
            var typed: UIView?
            for _ in 0..<40 where typed == nil {
                typed = views(in: window).first { $0 is UITextField || $0 is UITextView }
                try await Task.sleep(nanoseconds: 25_000_000)
            }
            let input = try XCTUnwrap(typed, "\(name): no field")
            XCTAssertEqual(boxes(in: window).count, 0, "\(name), at rest")
            XCTAssertTrue(input.becomeFirstResponder(), name)
            for _ in 0..<40 where boxes(in: window).isEmpty { try await Task.sleep(nanoseconds: 25_000_000) }
            XCTAssertEqual(boxes(in: window).count, 1, "\(name), typed in")
            guard let box = boxes(in: window).first else { continue }
            let frame = box.convert(box.bounds, to: window), words = input.convert(input.bounds, to: window)
            XCTAssertGreaterThanOrEqual(frame.height, height, "\(name): \(frame)")
            XCTAssertTrue(frame.insetBy(dx: -1, dy: -1).contains(words), "\(name): \(words) in \(frame)")
            input.resignFirstResponder()
            for _ in 0..<40 where !boxes(in: window).isEmpty { try await Task.sleep(nanoseconds: 25_000_000) }
            XCTAssertEqual(boxes(in: window).count, 0, "\(name), left")
        }
    }

    @MainActor private func views(in view: UIView) -> [UIView] {
        [view] + view.subviews.flatMap { views(in: $0) }
    }

    @MainActor private func boxes(in window: UIWindow) -> [UIView] {
        views(in: window).filter { $0 is KozmosOverKeyboard.Box }
    }
}
#endif
