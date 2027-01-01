#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// A Combobox or MultiSelect whose typed text the app does not hold keeps its
/// own (GAP-643), and one opened on a choice lists every option (GAP-588), as
/// the web's. The first threw what was typed away, and the second listed the
/// choice alone.
final class KozmosFieldOwnTextTests: XCTestCase {
    private static let places = (1...12).map { KozmosListboxOption(value: "p\($0)", label: "Place \($0)") }
        + [KozmosListboxOption(value: "ramp", label: "Ramp"), KozmosListboxOption(value: "lift", label: "Lift")]

    private struct Host: View {
        @ObservedObject var model: Model
        let holdsText: Bool

        var body: some View {
            VStack {
                if model.multiple {
                    if holdsText {
                        KozmosMultiSelect(selectedValues: $model.values, searchValue: $model.text, options: places)
                    } else {
                        KozmosMultiSelect(selectedValues: $model.values, options: places)
                    }
                } else if holdsText {
                    KozmosCombobox(value: $model.value, inputValue: $model.text, options: model.options, expanded: $model.open)
                } else {
                    KozmosCombobox(value: $model.value, options: model.options, expanded: $model.open)
                }
                Spacer(minLength: 0)
            }
            .padding(16)
        }
    }

    private final class Model: ObservableObject {
        @Published var value: String
        @Published var values: [String] = []
        @Published var text: String
        @Published var open = false
        @Published var options = places
        let multiple: Bool
        init(value: String = "", text: String = "", multiple: Bool = false) { self.value = value; self.text = text; self.multiple = multiple }
    }

    @MainActor func testWhatIsTypedStaysAndFiltersWhereTheAppHoldsNone() async throws {
        for multiple in [false, true] {
            let model = Model(multiple: multiple)
            try await shown(model, holdsText: false) { window in
                try await self.type("ram", in: window)
                XCTAssertEqual(try self.words(in: window), "ram", "multiple: \(multiple)")
                XCTAssertEqual(self.rows(in: window), ["Ramp"], "multiple: \(multiple)")
            }
        }
    }

    @MainActor func testTheFieldShowsTheChoicesNameWhereTheAppHoldsNoText() async throws {
        let model = Model(value: "lift")
        try await shown(model, holdsText: false) { window in
            XCTAssertEqual(try self.words(in: window), "Lift")
            // A new choice of the app's, then a new name for it.
            model.value = "ramp"
            try await self.settle()
            XCTAssertEqual(try self.words(in: window), "Ramp")
            model.options = [KozmosListboxOption(value: "ramp", label: "Ramp, north")]
            try await self.settle()
            XCTAssertEqual(try self.words(in: window), "Ramp, north")
            // Typed words stay as the names change, and a new choice replaces them.
            try await self.type("nor", in: window)
            model.options = Self.places
            try await self.settle()
            XCTAssertEqual(try self.words(in: window), "nor")
            model.value = "lift"
            try await self.settle()
            XCTAssertEqual(try self.words(in: window), "Lift")
        }
    }

    @MainActor func testOpenedOnAChoiceTheListHasEveryOptionUntilTheVisitorTypes() async throws {
        for holdsText in [false, true] {
            let model = Model(value: "p2", text: "Place 2")
            model.options = Array(Self.places.suffix(4)) + [KozmosListboxOption(value: "p2", label: "Place 2")]
            try await shown(model, holdsText: holdsText) { window in
                model.open = true
                try await self.settle()
                XCTAssertEqual(self.rows(in: window), ["Place 11", "Place 12", "Ramp", "Lift", "Place 2"], "holds text: \(holdsText)")
                try await self.type("li", in: window)
                XCTAssertEqual(self.rows(in: window), ["Lift"], "holds text: \(holdsText)")
            }
        }
    }

    /// A text the app holds that is not the choice's name is a search.
    func testOnlyTheChoicesNameIsNoSearch() {
        func isName(_ text: String, _ value: String, _ name: String?, byVisitor: Bool = false, sinceOpen: Bool = false) -> Bool {
            KozmosCombobox.isName(text, of: value, called: name, typedByVisitor: byVisitor, typedSinceOpen: sinceOpen)
        }
        XCTAssertTrue(isName("Lift", "lift", "Lift"))
        XCTAssertFalse(isName("Li", "lift", "Lift"))
        XCTAssertFalse(isName("Lift", "lift", "Lift", sinceOpen: true))
        XCTAssertFalse(isName("Lift", "", nil))
        // A choice never listed: its text is its name unless the visitor wrote it.
        XCTAssertTrue(isName("Gone", "gone", nil))
        XCTAssertFalse(isName("Gone", "gone", nil, byVisitor: true))
    }

    @MainActor func testTheListOpensWithTheChoiceInView() async throws {
        for value in ["p9", "lift"] {
            let model = Model(value: value)
            try await shown(model, holdsText: false) { window in
                model.open = true
                try await self.settle()
                let name = value == "lift" ? "Lift" : "Place 9"
                let list = try XCTUnwrap(self.scroller(in: window)), frame = list.convert(list.bounds, to: nil)
                let row = try XCTUnwrap(DrawnTexts.read(layersOf: window).first { $0.words == name && $0.baselines[0] > frame.minY }, name)
                // A row is 44, its words' line about 5 under its middle, and 12 of the panel past it.
                let middle = row.baselines[0] - 5
                XCTAssertGreaterThanOrEqual(middle - 22, frame.minY + 10.5, "\(name), at \(middle) in \(frame)")
                XCTAssertLessThanOrEqual(middle + 22, frame.maxY - 10.5, "\(name), at \(middle) in \(frame)")
            }
        }
    }

    // MARK: what the tests read

    @MainActor private func shown(_ model: Model, holdsText: Bool, _ check: @escaping @MainActor (UIWindow) async throws -> Void) async throws {
        try await inspectAccessibility(Host(model: model, holdsText: holdsText), check: check)
    }

    @MainActor private func settle() async throws { try await Task.sleep(nanoseconds: 300_000_000) }

    @MainActor private func field(in view: UIView) -> UITextField? {
        (view as? UITextField) ?? view.subviews.lazy.compactMap { self.field(in: $0) }.first
    }

    /// The list's: a text field has one of its own while it is edited.
    @MainActor private func scroller(in view: UIView) -> UIScrollView? {
        if view is UITextField { return nil }
        return (view as? UIScrollView) ?? view.subviews.lazy.compactMap { self.scroller(in: $0) }.first
    }

    @MainActor private func words(in window: UIWindow) throws -> String? { try XCTUnwrap(field(in: window), "no text field").text }

    /// The words drawn in the list, from its top.
    @MainActor private func rows(in window: UIWindow) -> [String] {
        guard let list = scroller(in: window) else { return [] }
        let frame = list.convert(list.bounds, to: nil)
        return DrawnTexts.read(layersOf: window).filter { frame.contains(CGPoint(x: $0.x, y: $0.baselines[0])) }.map(\.words)
    }

    @MainActor private func type(_ text: String, in window: UIWindow) async throws {
        let input = try XCTUnwrap(field(in: window), "no text field")
        input.becomeFirstResponder()
        input.selectedTextRange = input.textRange(from: input.beginningOfDocument, to: input.endOfDocument)
        input.insertText(text)
        for target in input.allTargets {
            for action in input.actions(forTarget: target, forControlEvent: .editingChanged) ?? [] {
                _ = (target as NSObject).perform(NSSelectorFromString(action), with: input)
            }
        }
        NotificationCenter.default.post(name: UITextField.textDidChangeNotification, object: input)
        try await settle()
    }
}
#endif
