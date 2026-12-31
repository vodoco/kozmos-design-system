#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// A title and the close beside it: the cross is on the middle of the title's
/// first line, at every text size. Both are read from what is drawn.
final class KozmosTitleAndCloseTests: XCTestCase {
    static let size = CGSize(width: 370, height: 700)

    /// Every part with a title and a close in one row. The first text drawn
    /// is what the close stands beside.
    @MainActor private var parts: [(name: String, view: AnyView)] {
        let on = Binding.constant(true)
        let info = KozmosMapInfoContent(title: "About this map", introduction: "Explore the venue.")
        return [
            ("Dialog", AnyView(KozmosDialog(isPresented: on, title: "Save this place?", description: "You can find it later."))),
            ("Dialog, title alone", AnyView(KozmosDialog(isPresented: on, title: "Save this place?"))),
            ("Drawer", AnyView(KozmosDrawer(isPresented: on, side: .right, title: "Filters", description: "Pick what the map shows."))),
            ("Drawer at the bottom", AnyView(KozmosDrawer(isPresented: on, side: .bottom, title: "Filters", description: "Pick what the map shows."))),
            ("Drawer inline", AnyView(KozmosDrawer(isPresented: on, side: .right, placement: .inline, title: "Filters"))),
            ("MapInfoPanel", AnyView(KozmosMapInfoPanel(content: info, onClose: {}).frame(maxHeight: .infinity, alignment: .top))),
            ("TourStep", AnyView(KozmosTourStep(title: "Draw a room", onClose: {})
                .environment(\.kozmosTourMotion, false).frame(maxHeight: .infinity, alignment: .top))),
            ("TourStep under its tour's name", AnyView(KozmosTourStep(title: "Draw a room", tourLabel: "Map editor", onClose: {})
                .environment(\.kozmosTourMotion, false).frame(maxHeight: .infinity, alignment: .top))),
        ]
    }

    /// The middle of a text's first line. The font stands on its line so that
    /// its ascender and descender are as far from the line's two sides.
    private func middle(_ text: DrawnText) -> CGFloat {
        let font = UIFont.systemFont(ofSize: text.size)
        return text.baselines[0] - (font.ascender + font.descender) / 2
    }

    /// The cross: the one square mark at the end of the row, no text's.
    @MainActor private func cross(_ view: some View, at textSize: DynamicTypeSize, near y: CGFloat) async throws -> CGRect? {
        let drawn = try await RenderedPixels.render(
            view.frame(width: Self.size.width, height: Self.size.height)
                .background(Color.white).ignoresSafeArea()
                .environment(\.colorScheme, .light).dynamicTypeSize(textSize), size: Self.size)
        // The scrim beside a dialog's card is as dark, but no mark's shape.
        let region = CGRect(x: 296, y: max(0, y - 30), width: 73, height: 60)
        return drawn.shapes(in: region) { r, g, b in r < 160 && g < 160 && b < 245 }
            // Nor is what shows past the card's own round corner, which ends
            // at the region's.
            .first { abs($0.width - $0.height) < 1 && (6...20).contains($0.width) && $0.maxX < region.maxX - 1 }
    }

    @MainActor func testTheCrossIsOnTheTitlesFirstLine() async throws {
        var wrong: [String] = []
        for textSize in [DynamicTypeSize.xSmall, .large, .accessibility1, .accessibility5] {
            for part in parts {
                let texts = DrawnTexts.read(part.view, width: Self.size.width, height: Self.size.height, at: textSize)
                guard let title = texts.first else { wrong.append("\(part.name), \(textSize): no text"); continue }
                let line = middle(title)
                guard let cross = try await cross(part.view, at: textSize, near: line) else {
                    wrong.append("\(part.name), \(textSize): no cross within 30 of \(title.words)"); continue
                }
                if abs(cross.midY - line) > 1 {
                    wrong.append(String(format: "%@, %@: the cross is %.1f below the middle of \"%@\"",
                                        part.name, "\(textSize)", cross.midY - line, title.words))
                }
            }
        }
        XCTAssertEqual(wrong, [])
    }

    /// Over the title a brand has the close's row to itself: the close keeps
    /// the panel's 16, and starts 8 over the brand's 48, which is in the
    /// words' 24.
    @MainActor func testACloseBesideABrandKeepsThePanelsSixteen() async throws {
        let info = KozmosMapInfoContent(title: "About this map", introduction: "Explore the venue.")
        let view = KozmosMapInfoPanel(content: info, brand: AnyView(Color.red.frame(width: 100, height: 48)), onClose: {})
            .frame(maxHeight: .infinity, alignment: .top)
        let drawn = try await RenderedPixels.render(view.background(Color.white).ignoresSafeArea().environment(\.colorScheme, .light), size: Self.size)
        let brand = try XCTUnwrap(drawn.boundingBox(in: CGRect(origin: .zero, size: Self.size)) { r, g, b in r > 200 && g < 90 && b < 90 }, "no brand drawn")
        XCTAssertEqual(brand.height, 48, accuracy: 0.5)
        let found = try await cross(view, at: .large, near: brand.midY)
        let cross = try XCTUnwrap(found, "no cross beside the brand")
        XCTAssertEqual(cross.midY - brand.minY, 14, accuracy: 0.7, "the close is not 16 from the panel's top")
    }

    /// As the web's (decision 313): the words' first line has its middle 30
    /// inside the dialog's line, with a close or without, and a description
    /// under a title of one line starts 52 inside it, where the close's
    /// target ends.
    @MainActor func testADialogsTitleStandsAsTheWebs() async throws {
        for closes in [true, false] {
            let view = KozmosDialog(isPresented: .constant(true), title: "Save this place?", description: "You can find it later.",
                                    showsCloseButton: closes)
            let texts = DrawnTexts.read(view, width: Self.size.width, height: Self.size.height)
            let title = try XCTUnwrap(texts.first), description = try XCTUnwrap(texts.last)
            XCTAssertEqual(texts.map(\.words), ["Save this place?", "You can find it later."])
            let drawn = try await RenderedPixels.render(view.background(Color.white).ignoresSafeArea().environment(\.colorScheme, .light), size: Self.size)
            // The card's own white, past its title's end.
            let card = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 230, y: 0, width: 4, height: Self.size.height)) { r, g, b in r > 253 && g > 253 && b > 253 })
            XCTAssertEqual(middle(title) - (card.minY), 30, accuracy: 0.7, closes ? "with its close" : "with no close")
            XCTAssertEqual(middle(description) - (card.minY), 52 + 22.75 / 2, accuracy: 0.7, closes ? "with its close" : "with no close")
        }
    }

    /// Under a title alone a drawer's content starts 16 below its line, 58
    /// from the drawer's top as the web's and Android's, with its close or
    /// with none. Beside a close it started under the close's 44, 68 down.
    @MainActor func testADrawersContentStartsUnderItsTitleNotUnderItsClose() async throws {
        for (closes, title, top) in [(true, "Filters", 58.0), (false, "Filters", 58), (true, nil, 68)] as [(Bool, String?, CGFloat)] {
            let content = Color(red: 1, green: 0, blue: 0).frame(height: 40)
            let drawer = title.map {
                KozmosDrawer(isPresented: .constant(true), side: .right, title: $0, showsCloseButton: closes) { content }
            } ?? KozmosDrawer(isPresented: .constant(true), side: .right, label: "Filters", showsCloseButton: closes) { content }
            let drawn = try await RenderedPixels.render(drawer.ignoresSafeArea().environment(\.colorScheme, .light), size: Self.size)
            let red = try XCTUnwrap(drawn.boundingBox(in: CGRect(origin: .zero, size: Self.size)) { r, g, b in r > 200 && g < 60 && b < 60 })
            XCTAssertEqual(red.minY, top, accuracy: 0.6, "\(title ?? "no title"), \(closes ? "with its close" : "with no close")")
        }
    }

    /// At the largest text size a panel's header keeps its words while the
    /// room under it is free.
    @MainActor func testAHeadersWordsAreWholeAtTheLargestTextSize() {
        let on = Binding.constant(true)
        let views: [(String, AnyView)] = [
            ("Drawer", AnyView(KozmosDrawer(isPresented: on, side: .right, title: "Manage venue layers",
                                          description: "Review visibility, routing and publishing for this map.", bodyText: "Nine layers are drawn."))),
            ("Dialog", AnyView(KozmosDialog(isPresented: on, title: "Save this place?", description: "You can find it later.", bodyText: "Saved places are kept."))),
        ]
        for (name, view) in views {
            let words = DrawnTexts.read(view, width: 402, height: 1000, at: .accessibility5).map(\.words)
            XCTAssertFalse(words.contains { $0.contains("…") }, "\(name): \(words)")
            XCTAssertGreaterThanOrEqual(words.count, 2, name)
        }
    }
}
#endif
