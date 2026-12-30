#if os(iOS)
import Darwin
import SwiftUI
import UIKit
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
        let old = try XCTUnwrap(setAutomation(1))
        defer { _ = setAutomation(old) }
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 400))
        window.rootViewController = UIHostingController(rootView: card)
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        try await Task.sleep(nanoseconds: 350_000_000)
        return elements(in: window).compactMap(\.accessibilityLabel)
    }

    @MainActor private func elements(in node: NSObject) -> [NSObject] {
        if node.accessibilityElementsHidden { return [] }
        if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
        if node.isAccessibilityElement { return [node] }
        let children: [NSObject]
        if let items = node.accessibilityElements as? [NSObject], !items.isEmpty { children = items }
        else if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
            children = (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }
        } else if let view = node as? UIView { children = view.subviews }
        else { children = [] }
        return children.flatMap { elements(in: $0) }
    }

    // Activate the simulator accessibility tree, as the other hosted AX tests do.
    // This test-only hook is never linked into the library.
    private static let accessibility = dlopen("/usr/lib/libAccessibility.dylib", RTLD_NOW)
    private func setAutomation(_ on: Int32) -> Int32? {
        typealias Get = @convention(c) () -> Int32
        typealias Set = @convention(c) (Int32) -> Void
        guard let library = Self.accessibility,
              let get = dlsym(library, "_AXSAutomationEnabled"),
              let set = dlsym(library, "_AXSSetAutomationEnabled") else { return nil }
        let old = unsafeBitCast(get, to: Get.self)()
        unsafeBitCast(set, to: Set.self)(on)
        return old
    }
}
#endif
