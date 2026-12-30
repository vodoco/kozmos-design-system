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

    /// The box is the disabled fill under a caller's `.disabled(true)`, its
    /// edge whole (decision 301); the label as it is.
    @MainActor func testADisabledTextareaIsGreyAndKeepsItsEdge() throws {
        let note = KozmosTextarea(text: .constant("The lift is out."), label: "Note").frame(width: 300)
        let enabled = try DrawnPixels.draw(note)
        let disabled = try DrawnPixels.draw(note.disabled(true))
        XCTAssertEqual(enabled.width, disabled.width)
        XCTAssertEqual(enabled.height, disabled.height)
        // The edge, down the box's start side, under the label: the first
        // pixel's column, inside the box, which its stroke covers whole.
        let edge = enabled.pixel(at: CGPoint(x: 0.25, y: 65)), kept = disabled.pixel(at: CGPoint(x: 0.25, y: 65))
        XCTAssertGreaterThan(edge.a, 240, "the edge is not drawn whole")
        XCTAssertTrue(DrawnPixels.matches(edge, tolerance: 2)(kept.r, kept.g, kept.b, kept.a), "the disabled edge is \(kept), not \(edge)")
        let grey = try DrawnPixels.resolved(KozmosColors.semanticsDisabledFill, in: .light)
        let fill = disabled.pixel(at: CGPoint(x: 4, y: 65))
        XCTAssertTrue(DrawnPixels.matches(grey, tolerance: 3)(fill.r, fill.g, fill.b, fill.a), "the disabled box is \(fill), not \(grey)")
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

  /// Textarea hosted on the simulator, where its ScrollView and TextEditor
  /// are drawn, as ImageRenderer draws neither.
  final class KozmosTextareaHostedTests: XCTestCase {
    private static let longWords: String = Array(repeating: "The lift on level 2 is out of order.", count: 12)
      .joined(separator: " ")

    @MainActor private func scrollers(in view: UIView) -> [UIScrollView] {
      var found: [UIScrollView] = []
      if let scroller = view as? UIScrollView, !(view is UITextView) { found.append(scroller) }
      for child in view.subviews { found.append(contentsOf: scrollers(in: child)) }
      return found
    }

    /// Read only, long words scroll inside the box, as an editable one's
    /// do: laid out whole in a scroller the box's height, never cut to it
    /// with "…".
    @MainActor func testALongReadOnlyTextareaScrollsInItsBoxAndIsNeverCut() async throws {
      let note = KozmosTextarea(text: .constant(Self.longWords), label: "Note", readOnly: true).frame(width: 300)
      let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
      window.rootViewController = UIHostingController(rootView: note)
      window.makeKeyAndVisible()
      defer { window.isHidden = true }
      try await Task.sleep(nanoseconds: 300_000_000)
      let scroller = try XCTUnwrap(scrollers(in: window).first, "the read-only words are in no scroller")
      XCTAssertEqual(scroller.bounds.height, KozmosTextarea.minimumHeight, accuracy: 2, "the scroller is not the box")
      XCTAssertGreaterThan(scroller.contentSize.height, scroller.bounds.height * 2,
                           "the words are cut to the box: \(scroller.contentSize)")
    }

    /// Read only, its words start at the top of the box, as React's
    /// textarea's do, however tall `rows` makes it. Hosted: they are in a
    /// ScrollView, which ImageRenderer does not draw.
    @MainActor func testAReadOnlyTextareaShowsItsWordsAtTheTop() async throws {
      func words(rows: Int?) async throws -> CGRect {
        let note = KozmosTextarea(text: .constant("The lift is out."), readOnly: true, rows: rows)
          .frame(maxHeight: .infinity, alignment: .top)
        let drawn = try await RenderedPixels.render(note, size: CGSize(width: 300, height: 160))
        return try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 7, y: 7, width: 280, height: 140)) {
          (r: UInt8, g: UInt8, b: UInt8) -> Bool in r < 170 && g < 170 && b < 170
        }, "no words drawn")
      }
      let short = try await words(rows: nil)
      let tall = try await words(rows: 5)
      XCTAssertEqual(tall.minY, short.minY, accuracy: 0.5, "the words are not at the top of the box")
      XCTAssertGreaterThan(short.minY, 9, "the words start \(short.minY) down: the box's edge, not its words")
      XCTAssertLessThan(short.minY, 20, "the words start \(short.minY) down")
    }

    /// The placeholder and the read-only words are written where the
    /// TextEditor writes its own, 9 across and 12 down: the same "W" starts
    /// at the same point in each.
    @MainActor func testThePlaceholderAndTheReadOnlyWordsSitWhereTheTypedWordsDo() async throws {
      func ink(_ note: KozmosTextarea) async throws -> CGRect {
        let drawn = try await RenderedPixels.render(note.environment(\.dynamicTypeSize, .large),
                                                    size: CGSize(width: 300, height: 80))
        // Inside the box's edge and its rounded corners; any ink, the
        // placeholder's grey too.
        let inside = CGRect(x: 7, y: 7, width: 120, height: 60)
        return try XCTUnwrap(drawn.boundingBox(in: inside) { (r: UInt8, g: UInt8, b: UInt8) -> Bool in
          min(r, g, b) < 200
        }, "no words drawn")
      }
      let typed = try await ink(KozmosTextarea(text: .constant("W")))
      let readOnly = try await ink(KozmosTextarea(text: .constant("W"), readOnly: true))
      let placeholder = try await ink(KozmosTextarea(text: .constant(""), placeholder: "W"))
      XCTAssertGreaterThan(typed.minX, 8, "the typed words start \(typed.minX): the box's edge, not its words")
      for (name, words) in [("read only", readOnly), ("placeholder", placeholder)] {
        XCTAssertEqual(words.minX, typed.minX, accuracy: 0.5, "the \(name) starts \(words.minX), the typed \(typed.minX)")
        XCTAssertEqual(words.minY, typed.minY, accuracy: 0.75, "the \(name) tops \(words.minY), the typed \(typed.minY)")
      }
    }

    /// The box grows with Dynamic Type, as the body type its words are in
    /// does, is React's 80 and 118 at the default size, and is never less
    /// than 80.
    @MainActor func testTheBoxGrowsWithDynamicTypeAndIsReactsAtTheDefault() {
      func height(rows: Int?, _ size: DynamicTypeSize) -> CGFloat {
        let note = KozmosTextarea(text: .constant(""), rows: rows).environment(\.dynamicTypeSize, size)
        return UIHostingController(rootView: note).sizeThatFits(in: CGSize(width: 300, height: 2000)).height
      }
      XCTAssertEqual(height(rows: nil, .large), 80, accuracy: 0.5)
      XCTAssertEqual(height(rows: 3, .large), 80, accuracy: 0.5)
      XCTAssertEqual(height(rows: 5, .large), 118, accuracy: 0.5)
      XCTAssertEqual(height(rows: nil, .xSmall), 80, accuracy: 0.5, "the empty box is less than 80 at a small size")
      XCTAssertGreaterThan(height(rows: nil, .accessibility3), 80 + 40, "the empty box keeps 80 at accessibility 3")
      XCTAssertGreaterThan(height(rows: 5, .accessibility3), 118 + 60, "five rows keep 118 at accessibility 3")
    }
  }
#endif
