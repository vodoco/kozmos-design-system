// iOS only: a Mac has no text sizes for an ImageRenderer to draw at.
#if os(iOS)
import XCTest
import SwiftUI
@testable import Kozmos

/// What a part's own icon must still do once it is Kozmos's artwork and not an
/// SF Symbol (decision 299): grow with the text it stands beside, keep its
/// size where its box does, and leave a control the name it had.
final class KozmosPartIconsTests: XCTestCase {
    private func size(_ drawn: DrawnPixels) -> CGFloat { drawn.size.width }

    /// A mark beside words grows as their text style does, a mark in a 44 box
    /// stops at 28, and a mark given no style keeps its size.
    @MainActor func testAMarkGrowsWithTheWordsItStandsBeside() throws {
        func width(_ mark: KozmosPartMark, _ text: DynamicTypeSize) throws -> CGFloat {
            size(try DrawnPixels.draw(mark.environment(\.dynamicTypeSize, text)))
        }
        let beside = KozmosPartMark("check", size: 16, growsWith: .body)
        let boxed = KozmosPartMark("check", size: 16, growsWith: .body, upTo: KozmosPartMark.boxLimit)
        let fixed = KozmosPartMark("check", size: 16)
        for mark in [beside, boxed, fixed] { XCTAssertEqual(try width(mark, .large), 16, accuracy: 0.5) }
        XCTAssertGreaterThan(try width(beside, .accessibility5), 40)
        XCTAssertEqual(try width(boxed, .accessibility5), 28, accuracy: 0.5)
        XCTAssertEqual(try width(fixed, .accessibility5), 16, accuracy: 0.5)
        // Never under the size it is given, at the smallest text.
        XCTAssertGreaterThan(try width(beside, .xSmall), 12)
    }

    /// A close keeps its size, so a header is laid out alike at every text size.
    @MainActor func testACloseKeepsItsSizeAtTheLargestText() throws {
        func drawn(_ text: DynamicTypeSize) throws -> DrawnPixels {
            try DrawnPixels.draw(KozmosIconButton(closeMarkSize: 20, action: {}).environment(\.dynamicTypeSize, text))
        }
        XCTAssertEqual(try drawn(.large).largestDifference(from: drawn(.accessibility5)), 0)
    }

    /// The names VoiceOver is given for the buttons of `content`, top to bottom.
    @MainActor private func buttonNames<Content: View>(@ViewBuilder _ content: () -> Content) async throws -> [String] {
        var names: [String] = []
        try await MenusAXTree.inspect(VStack { content() }) { window in
            names = MenusAXTree.elements(window).filter { $0.accessibilityTraits.contains(.button) }.map { $0.accessibilityLabel ?? "" }
        }
        return names
    }

    /// A button with no name but its icon's says what the system says for the
    /// symbol of that name, "Add" for a plus, in the phone's language, as it
    /// did when the symbol was drawn. A name the product gives is said instead.
    @MainActor func testAControlKeepsTheNameItsIconGaveIt() async throws {
        let system = try await buttonNames { Button {} label: { Image(systemName: "plus") } }
        XCTAssertEqual(system.count, 1)
        XCTAssertFalse(system[0].isEmpty, "the system has no word for a plus, so this proves nothing")
        let unnamed = try await buttonNames {
            KozmosFloatingActionButton(iconName: "plus", action: {})
            KozmosIconButton(iconName: "plus", action: {})
        }
        XCTAssertEqual(unnamed, [system[0], system[0]])
        let named = try await buttonNames {
            KozmosFloatingActionButton(iconName: "plus", accessibilityLabel: "New place", action: {})
            KozmosIconButton(iconName: "plus", action: {}).accessibilityLabel("New floor")
            KozmosToggleButton(isOn: .constant(true), label: "Bookmark", iconName: "bookmark")
        }
        XCTAssertEqual(named, ["New place", "New floor", "Bookmark"])
    }
}
#endif
