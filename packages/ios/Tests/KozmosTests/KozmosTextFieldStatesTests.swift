import SwiftUI
import XCTest

@testable import Kozmos

/// The text fields' states React's take: Search's read only (GAP-448),
/// SearchBar's read only, disabled and clear's name (GAP-449), and
/// Textarea's read only and disabled (GAP-461). Read only, a field shows
/// its words as KozmosReadOnlyValue (decision 222), offers no clear and says
/// "Read only"; disabled, a Textarea is drawn at half, as React's
/// `disabled:opacity-50`.
final class KozmosTextFieldStatesTests: XCTestCase {
    func testAReadOnlySearchShowsItsQueryWithNoClearAndSaysSo() {
        let search = KozmosSearch(text: .constant("Gate 12"), label: "Destination", clearable: true, readOnly: true)
        XCTAssertTrue(search.drawsReadOnly)
        XCTAssertFalse(search.showsClear, "a read-only search offers a clear")
        XCTAssertEqual(search.fieldHint, "Read only")
        let editable = KozmosSearch(text: .constant("Gate 12"), label: "Destination", clearable: true)
        XCTAssertFalse(editable.drawsReadOnly)
        XCTAssertTrue(editable.showsClear)
        XCTAssertEqual(editable.fieldHint, "")
    }

    func testAReadOnlySearchBarSaysSoAndItsClearTakesNoTap() {
        let bar = KozmosSearchBar(text: .constant("Gate 12"), onClear: {}, readOnly: true, readOnlyLabel: "Salt okunur")
        XCTAssertTrue(bar.drawsReadOnly)
        XCTAssertFalse(bar.clearTakesTap)
        XCTAssertEqual(bar.fieldHint, "Salt okunur")
        let editable = KozmosSearchBar(text: .constant("Gate 12"), onClear: {})
        XCTAssertTrue(editable.clearTakesTap)
        XCTAssertEqual(editable.fieldHint, "")
    }

    func testAReadOnlyTextareaShowsItsWordsAndSaysSo() {
        let note = KozmosTextarea(text: .constant("The lift is out."), label: "Note", readOnly: true)
        XCTAssertTrue(note.drawsReadOnly)
        XCTAssertEqual(note.fieldHint, "Read only")
        XCTAssertEqual(KozmosTextarea(text: .constant("x"), label: "Note").fieldHint, "")
    }

    /// Read only, its words start at the top of the box, as React's
    /// textarea's do, however tall `rows` makes it.
    @MainActor func testAReadOnlyTextareaShowsItsWordsAtTheTop() throws {
        func drawn(rows: Int?) throws -> DrawnPixels {
            try DrawnPixels.draw(KozmosTextarea(text: .constant("The lift is out."), label: "Note", readOnly: true,
                                                rows: rows).frame(width: 300))
        }
        let short = try drawn(rows: nil)
        let tall = try drawn(rows: 5)
        XCTAssertGreaterThan(tall.size.height, short.size.height + 30, "rows: 5 is not taller")
        // The label, and the box down past its words, above where the
        // shorter box rounds.
        let top = CGRect(x: 0, y: 0, width: 300, height: 70)
        let difference = try XCTUnwrap(short.cropped(to: top).largestDifference(from: tall.cropped(to: top)))
        XCTAssertLessThanOrEqual(difference, 8, "the words are not at the top of the box")
    }

    /// The box, its edge and its words, at half under a caller's
    /// `.disabled(true)`; the label as it is.
    @MainActor func testADisabledTextareaIsDrawnAtHalf() throws {
        let note = KozmosTextarea(text: .constant("The lift is out."), label: "Note").frame(width: 300)
        let enabled = try DrawnPixels.draw(note)
        let disabled = try DrawnPixels.draw(note.disabled(true))
        XCTAssertEqual(enabled.width, disabled.width)
        XCTAssertEqual(enabled.height, disabled.height)
        // The edge, down the box's start side, under the label: the first
        // pixel's column, inside the box, which its stroke covers whole.
        let edge = enabled.pixel(at: CGPoint(x: 0.25, y: 65))
        let faded = disabled.pixel(at: CGPoint(x: 0.25, y: 65))
        XCTAssertGreaterThan(edge.a, 240, "the edge is not drawn whole")
        XCTAssertEqual(Double(faded.a), Double(edge.a) / 2, accuracy: 16, "the disabled edge is not at half")
        // The label, above the box, is drawn as it is.
        let label = CGRect(x: 0, y: 0, width: 60, height: 18)
        let ink = try XCTUnwrap(enabled.darkest(in: label), "no label drawn")
        XCTAssertEqual(disabled.darkest(in: label)?.r, ink.r, "the disabled label is not drawn as it is")
    }
}

#if os(iOS)
  import UIKit

  /// Read through the accessibility tree VoiceOver walks, on the simulator.
  final class KozmosSearchBarStatesHostedTests: XCTestCase {
    @MainActor private func clear(_ bar: some View, named name: String = "Clear search") async throws -> NSObject {
      var found: NSObject?
      try await inspectAccessibility(bar) { window in
        found = accessibilityElements(window).first { $0.accessibilityLabel == name }
      }
      return try XCTUnwrap(found, "no clear named \(name)")
    }

    @MainActor func testTheClearTakesNoTapWhileTheBarIsDisabledOrReadOnly() async throws {
      let shown = try await clear(KozmosSearchBar(text: .constant("Gate 12"), onClear: {}))
      XCTAssertFalse(shown.accessibilityTraits.contains(.notEnabled), "an editable bar's clear is disabled")
      let disabled = try await clear(KozmosSearchBar(text: .constant("Gate 12"), onClear: {}).disabled(true))
      XCTAssertTrue(disabled.accessibilityTraits.contains(.notEnabled), "a disabled bar's clear takes a tap")
      let readOnly = try await clear(KozmosSearchBar(text: .constant("Gate 12"), onClear: {}, readOnly: true))
      XCTAssertTrue(readOnly.accessibilityTraits.contains(.notEnabled), "a read-only bar's clear takes a tap")
    }

    @MainActor func testTheClearIsNamedInTheProductsWords() async throws {
      _ = try await clear(KozmosSearchBar(text: .constant("Gate 12"), onClear: {}, clearLabel: "Suche leeren"),
                          named: "Suche leeren")
    }
  }
#endif
