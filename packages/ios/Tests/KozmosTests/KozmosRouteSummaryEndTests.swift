#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// A route's estimate and its End (decision 314): End is drawn only when it is
/// asked for and the route is active, and then in the middle of the card's
/// height, as far from its top and its foot as from its side. Read from what
/// is drawn, inside the card's 1 line, as the web's test reads it.
final class KozmosRouteSummaryEndTests: XCTestCase {
    @MainActor private func card(_ view: some View) -> some View {
        view.padding(16).frame(maxHeight: .infinity, alignment: .top)
    }

    /// The danger fill, not the page's own red.
    private func isDanger(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r > 150 && r < 245 && g > 10 && g < 110 && b < 110 }

    /// End's box: the largest shape in the danger fill. The page's red, softened
    /// along the card's round corners, passes for it a pixel at a time.
    private func end(_ drawn: KozmosCornerButtonTests.Drawn) -> CGRect? {
        drawn.pixels.shapes(in: drawn.inner.insetBy(dx: 2, dy: 2), where: isDanger)
            .filter { $0.width > 30 && $0.height > 30 }.max { $0.width * $0.height < $1.width * $1.height }
    }

    @MainActor private func marked(_ end: @escaping () -> Void = {}) -> some View {
        KozmosRouteSummary(etaText: "4 min", distanceText: "280 m", onEndRoute: end) { Color.blue }
    }

    @MainActor func testEndHasTheSameGapOverItUnderItAndBesideIt() async throws {
        for (name, view, start) in [
            ("words alone", AnyView(KozmosRouteSummary(etaText: "4 min", distanceText: "280 m", onEndRoute: {})), CGFloat(16)),
            ("with its symbol", AnyView(marked()), CGFloat(12 + 32 + 12)),
        ] {
            for rightToLeft in [false, true] {
                let drawn = try await KozmosCornerButtonTests.draw(card(view), rightToLeft: rightToLeft)
                let what = name + (rightToLeft ? ", right to left" : "")
                let end = try XCTUnwrap(end(drawn), what)
                XCTAssertEqual(end.width, 48, accuracy: 0.5, what)
                XCTAssertEqual(end.height, 48, accuracy: 0.5, what)
                XCTAssertEqual(end.minY - drawn.inner.minY, 8, accuracy: 0.5, "over End, \(what)")
                XCTAssertEqual(drawn.inner.maxY - end.maxY, 8, accuracy: 0.5, "under End, \(what)")
                XCTAssertEqual(drawn.end(end), 8, accuracy: 0.5, "beside End, \(what)")
                XCTAssertEqual(drawn.inner.height, 64, accuracy: 0.5, "the card inside its line, \(what)")
                let corner = KozmosCornerButtonTests.radius(
                    drawn.pixels, corner: CGPoint(x: rightToLeft ? end.minX : end.maxX, y: end.minY), dx: rightToLeft ? 1 : -1, dy: 1, until: isDanger)
                XCTAssertEqual(corner, 16, accuracy: 1.5, "End's corner, \(what)")
                if !rightToLeft {
                    let words = try KozmosCornerButtonTests.title(card(view), "4 min")
                    XCTAssertEqual(words.x - drawn.inner.minX, start, accuracy: 1, "the words start, \(what)")
                }
            }
        }
    }

    /// Beside End the symbol's 24 starts 16 in, where words alone start, in the
    /// middle of the card's height (decision 315).
    @MainActor func testTheSymbolStartsWhereWordsAloneDo() async throws {
        let drawn = try await KozmosCornerButtonTests.draw(card(marked()))
        let symbol = try XCTUnwrap(drawn.pixels.boundingBox(in: drawn.inner.insetBy(dx: 2, dy: 2)) { r, g, b in b > 200 && r < 90 && g < 160 })
        XCTAssertEqual(symbol.width, 24, accuracy: 0.5)
        XCTAssertEqual(drawn.start(symbol), 16, accuracy: 0.5)
        XCTAssertEqual(symbol.midY, drawn.inner.midY, accuracy: 0.5)
    }

    /// Larger words make the card taller; End keeps its size and stays in the
    /// middle.
    @MainActor func testLargerWordsKeepEndInTheMiddle() async throws {
        let drawn = try await KozmosCornerButtonTests.draw(card(marked()), at: .accessibility3)
        let end = try XCTUnwrap(end(drawn))
        XCTAssertGreaterThan(drawn.inner.height, 90)
        XCTAssertEqual(end.height, 48, accuracy: 0.5)
        XCTAssertEqual(end.midY, drawn.inner.midY, accuracy: 0.5)
        XCTAssertEqual(drawn.end(end), 8, accuracy: 0.5)
    }

    /// With no `onEndRoute`, or in a preview, there is no End and the card is
    /// as tall as it was, 82.
    @MainActor func testWithNoEndTheCardKeepsItsHeight() async throws {
        for (name, view) in [
            ("no handler", AnyView(KozmosRouteSummary(etaText: "4 min", distanceText: "280 m"))),
            ("no handler, with its symbol", AnyView(KozmosRouteSummary(etaText: "4 min", distanceText: "280 m") { Color.blue })),
            ("a preview", AnyView(KozmosRouteSummary(etaText: "4 min", distanceText: "280 m", state: .preview, onEndRoute: {}))),
        ] {
            let drawn = try await KozmosCornerButtonTests.draw(card(view))
            XCTAssertNil(end(drawn), name)
            XCTAssertEqual(drawn.inner.height + 2, 82, accuracy: 0.5, name)
        }
    }

    /// Every way to write the estimate is one init's, now that End is a
    /// choice: a closure that draws is the transport mode's.
    @MainActor func testAClosureThatDrawsIsTheTransportModes() {
        let plain = KozmosRouteSummary(etaText: "4 min", distanceText: "280 m")
        let marked = KozmosRouteSummary(etaText: "4 min", distanceText: "280 m") { Color.blue }
        let both = KozmosRouteSummary(etaText: "4 min", distanceText: "280 m", onEndRoute: {}) { Color.blue }
        XCTAssertTrue(type(of: plain) == KozmosRouteSummary<EmptyView>.self)
        XCTAssertTrue(type(of: marked) == KozmosRouteSummary<Color>.self)
        XCTAssertTrue(type(of: both) == KozmosRouteSummary<Color>.self)
    }

    /// A closure after the words that does something is still End's, as it was
    /// when End was required. One with nothing in it is an empty icon slot:
    /// no End, and beside an End asked for the words start the row, 16 in.
    @MainActor func testAClosureThatActsIsEndsAndAnEmptyOneIsNothing() async throws {
        var ended = 0
        let acts = KozmosRouteSummary(etaText: "4 min", distanceText: "280 m") { ended += 1 }
        let drawn = try await KozmosCornerButtonTests.draw(card(acts))
        XCTAssertNotNil(end(drawn))
        XCTAssertEqual(ended, 0)
        let empty = KozmosRouteSummary(etaText: "4 min", distanceText: "280 m") {}
        let without = try await KozmosCornerButtonTests.draw(card(empty))
        XCTAssertNil(end(without))
        let asked = KozmosRouteSummary(etaText: "4 min", distanceText: "280 m", onEndRoute: {}, transportModeIcon: {})
        let words = try KozmosCornerButtonTests.title(card(asked), "4 min")
        XCTAssertEqual(words.x, 16 + 1 + 16, accuracy: 0.5, "the row starts where a symbol would")
    }
}
#endif
