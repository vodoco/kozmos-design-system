#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-224: "No results found" is said to VoiceOver as typing leaves nothing,
/// once and after what is being said, as the web's status and Compose's live
/// region say it. It was drawn, and VoiceOver, in the field, heard nothing.
final class KozmosFieldSaysTests: XCTestCase {
    private static let options = [KozmosListboxOption(value: "cafe", label: "Cafe"), KozmosListboxOption(value: "bar", label: "Bar")]

    private struct Combobox: View {
        var says: String?
        @State private var typed = ""
        var body: some View {
            KozmosCombobox(value: .constant(""), inputValue: $typed, options: KozmosFieldSaysTests.options, label: "Place", helperText: says)
        }
    }

    private struct MultiSelect: View {
        @State private var chosen: [String] = []
        @State private var typed = ""
        var body: some View { KozmosMultiSelect(selectedValues: $chosen, searchValue: $typed, options: KozmosFieldSaysTests.options, label: "Places") }
    }

    private struct Location: View {
        var status: KozmosRouteLocationStatus = .idle
        @State private var typed = ""
        var body: some View {
            KozmosRouteLocationField(label: "From", location: nil, query: typed, options: KozmosFieldSaysTests.options, status: status,
                                     filterMode: .local, onQueryChange: { typed = $0 }, onSelect: { _ in }, onClear: {})
        }
    }

    @MainActor func testAListThatTypingEmptiesIsSaidOnce() async throws {
        let fields: [(String, AnyView, String)] = [("Combobox", AnyView(Combobox()), "No results found"),
                                                   ("MultiSelect", AnyView(MultiSelect()), "No results found"),
                                                   ("RouteLocationField", AnyView(Location()), "No locations found")]
        for (name, field, words) in fields {
            try await heard(field) { type in
                try await type("ca", [], "\(name): Cafe is there")
                try await type("cax", [words], "\(name): as typing leaves nothing, after what is being said")
                try await type("caxy", [words], "\(name): still nothing is no news")
                try await type("ba", [words], "\(name): Bar is there")
                try await type("bax", [words, words], "\(name): nothing again")
            }
        }
    }

    /// The same words under the field already: said by nothing, as on the web.
    /// A place search with no answer shows them there, and its app says how the
    /// request went.
    @MainActor func testWordsUnderTheFieldAlreadyAreNotSaid() async throws {
        for (name, field) in [("Combobox", AnyView(Combobox(says: "No results found"))), ("RouteLocationField", AnyView(Location(status: .empty)))] {
            try await heard(field) { type in try await type("cax", [], name) }
        }
    }

    /// VoiceOver is taken to a list opened by its button, and reads the words
    /// there: said too, they are heard twice.
    @MainActor func testAListVoiceOverIsTakenToIsNotSaidToo() async throws {
        let explores = KozmosVoiceOver.explores
        KozmosVoiceOver.explores = { true }
        defer { KozmosVoiceOver.explores = explores }
        try await heard(AnyView(KozmosCombobox(value: .constant(""), inputValue: .constant(""), options: [], label: "Place", popupLayout: .overlay))) { type in
            try await type(nil, [], "opened by its button")
        }
    }

    private typealias Typing = @MainActor (_ text: String?, _ said: [String], _ message: String) async throws -> Void

    /// Runs `check` on the field in a window, with a way to type, or with no
    /// text to press the field's button, and to say what has been said by then.
    @MainActor private func heard(_ field: AnyView, _ check: (Typing) async throws -> Void) async throws {
        var said: [String] = []
        let was = KozmosVoiceOver.say
        KozmosVoiceOver.say = { words, queued in said.append(queued ? words : "at once: \(words)") }
        defer { KozmosVoiceOver.say = was }
        try await inspectAccessibility(field.padding(16).frame(maxHeight: .infinity, alignment: .top)) { window in
            try await check { text, expected, message in
                if let text {
                    let input = try XCTUnwrap(self.textField(in: window), "no text field")
                    input.becomeFirstResponder()
                    input.selectedTextRange = input.textRange(from: input.beginningOfDocument, to: input.endOfDocument)
                    input.insertText(text)
                    for target in input.allTargets {
                        for action in input.actions(forTarget: target, forControlEvent: .editingChanged) ?? [] {
                            _ = (target as NSObject).perform(NSSelectorFromString(action), with: input)
                        }
                    }
                    NotificationCenter.default.post(name: UITextField.textDidChangeNotification, object: input)
                } else {
                    XCTAssertTrue(try self.accessibilityElement(named: "Open options", in: window).accessibilityActivate(), message)
                }
                for _ in 0..<50 where said.count < expected.count { try await Task.sleep(nanoseconds: 100_000_000) }
                // And nothing more than that.
                try await Task.sleep(nanoseconds: 200_000_000)
                XCTAssertEqual(said, expected, "\(message); drawn: \(DrawnTexts.read(layersOf: window).map(\.words))")
            }
        }
    }

    @MainActor private func textField(in view: UIView) -> UITextField? {
        (view as? UITextField) ?? view.subviews.lazy.compactMap { self.textField(in: $0) }.first
    }
}
#endif
