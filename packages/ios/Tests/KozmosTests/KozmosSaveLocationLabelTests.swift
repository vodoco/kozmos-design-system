#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// A saved place's four words are the product's, as React's `saveLabel`,
/// `removeLabel`, `routeLabel` and `editNoteLabel` are (GAP-540), and English
/// until it passes its own.
final class KozmosSaveLocationLabelTests: XCTestCase {
    @MainActor func testTheCardSaysAProductsOwnWords() async throws {
        let words = try await said(KozmosSaveLocationCard(
            title: "Mein Auto", description: "Ebene 2", isSaved: false, saveLabel: "Ort sichern", removeLabel: "Ort entfernen",
            routeLabel: "Hinführen", editNoteLabel: "Notiz bearbeiten", onSaveToggle: {}, onRouteToLocation: {}, onEditNote: {}))
        XCTAssertTrue(words.contains("Ort sichern"), "\(words)")
        XCTAssertFalse(words.contains("Ort entfernen"), "\(words)")
        let saved = try await said(KozmosSaveLocationCard(
            title: "Mein Auto", description: "Ebene 2", isSaved: true, saveLabel: "Ort sichern", removeLabel: "Ort entfernen",
            routeLabel: "Hinführen", editNoteLabel: "Notiz bearbeiten", onSaveToggle: {}, onRouteToLocation: {}, onEditNote: {}))
        for word in ["Ort entfernen", "Hinführen", "Notiz bearbeiten"] { XCTAssertTrue(saved.contains(word), "\(word): \(saved)") }
        XCTAssertFalse(saved.contains("Ort sichern"), "\(saved)")
    }

    @MainActor func testTheCardKeepsTheEnglishWhenLeftOut() async throws {
        let words = try await said(KozmosSaveLocationCard(onSaveToggle: {}))
        XCTAssertTrue(words.contains("Save Location"), "\(words)")
        let saved = try await said(KozmosSaveLocationCard(isSaved: true, onSaveToggle: {}, onRouteToLocation: {}, onEditNote: {}))
        for word in ["Remove Location", "Guide Me", "Edit location note"] { XCTAssertTrue(saved.contains(word), "\(word): \(saved)") }
    }

    @MainActor private func said(_ card: some View) async throws -> [String] {
        var words: [String] = []
        try await inspectAccessibility(card, size: CGSize(width: 390, height: 400)) { window in
            words = accessibilityElements(window).compactMap(\.accessibilityLabel)
        }
        return words
    }
}
#endif
