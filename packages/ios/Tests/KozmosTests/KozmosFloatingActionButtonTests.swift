import SwiftUI
import XCTest
@testable import Kozmos

/// The FloatingActionButton as React's (decision 261's parity): React's small
/// size, 48, beside today's 56; its neutral `secondary` fill; a Kozmos glyph
/// drawn where a part gives one; and a name a caller gives it, read by
/// VoiceOver as the button's.
final class KozmosFloatingActionButtonTests: XCTestCase {
    /// Room round the button, for its shadow.
    private let margin: CGFloat = 16

    @MainActor private func draw(_ button: KozmosFloatingActionButton, _ scheme: ColorScheme = .light) throws -> DrawnPixels {
        try DrawnPixels.draw(button.padding(margin).environment(\.colorScheme, scheme), scale: 2)
    }

    @MainActor func testItIsFiftySixAcrossAndTheSmallSizeFortyEight() throws {
        let fill = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, in: .light)
        for (size, side) in [(KozmosFloatingActionButtonSize.default, CGFloat(56)), (.sm, 48)] {
            let box = try XCTUnwrap(try draw(KozmosFloatingActionButton(size: size, action: {}))
                .boundingBox(where: DrawnPixels.matches(fill, tolerance: 4)), "\(size): no theme fill drawn")
            XCTAssertEqual(box.width, side, accuracy: 1, "\(size): its width")
            XCTAssertEqual(box.height, side, accuracy: 1, "\(size): its height")
        }
    }

    @MainActor func testTheSecondaryIsTheNeutralFill() throws {
        for scheme in [ColorScheme.light, .dark] {
            let neutral = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsNeutralButtonBackgroundIdle, in: scheme)
            let themed = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, in: scheme)
            let drawn = try draw(KozmosFloatingActionButton(variant: .secondary, size: .sm, action: {}), scheme)
            let box = try XCTUnwrap(drawn.boundingBox(where: DrawnPixels.matches(neutral, tolerance: 4)),
                                    "\(scheme): no neutral fill drawn")
            XCTAssertEqual(box.width, 48, accuracy: 1, "\(scheme)")
            XCTAssertNil(drawn.boundingBox(where: DrawnPixels.matches(themed, tolerance: 4)),
                         "\(scheme): the secondary draws the theme fill")
        }
    }

    /// Whether ink is drawn round a point of the 24 grid, centred in the 48 button.
    @MainActor private func ink(in drawn: DrawnPixels, at gridX: CGFloat, _ gridY: CGFloat,
                                like ink: (r: UInt8, g: UInt8, b: UInt8, a: UInt8)) -> Bool {
        let origin = margin + (48 - 24) / 2
        let region = CGRect(x: origin + gridX - 1, y: origin + gridY - 1, width: 2, height: 2)
        return drawn.count(in: region, where: DrawnPixels.matches(ink, tolerance: 60)) > 0
    }

    @MainActor func testItDrawsTheKozmosGlyphItIsGiven() throws {
        let inkColour = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsNeutralButtonForegroundContentIdle, in: .light)
        let arrow = try draw(KozmosFloatingActionButton(iconName: "arrow-down", accessibilityLabel: "Jump to latest",
                                                        variant: .secondary, size: .sm, action: {}))
        // Pointr's arrow-down, M12 5V19 M5 12L12 19L19 12: its two heads.
        XCTAssertTrue(ink(in: arrow, at: 8.5, 15.5, like: inkColour), "no ink on the arrow's left head")
        XCTAssertTrue(ink(in: arrow, at: 15.5, 15.5, like: inkColour), "no ink on the arrow's right head")
        XCTAssertFalse(ink(in: arrow, at: 8.5, 8.5, like: inkColour), "ink above the heads, where the arrow has none")
        // The plus has no heads: the mark drawn is the glyph given.
        let plus = try draw(KozmosFloatingActionButton(variant: .secondary, size: .sm, action: {}))
        XCTAssertFalse(ink(in: plus, at: 8.5, 15.5, like: inkColour), "the plus drew the arrow's head")
    }

    #if os(iOS)
    // MARK: - What VoiceOver hears

    /// One element, the button, named by `accessibilityLabel`.
    @MainActor func testVoiceOverCallsItByTheNameItIsGiven() async throws {
        try await inspectAccessibility(KozmosFloatingActionButton(accessibilityLabel: "Add place", action: {})) { window in
            let found = self.accessibilityElements(window)
            XCTAssertEqual(found.map(\.accessibilityLabel), ["Add place"])
            XCTAssertTrue(try XCTUnwrap(found.first).accessibilityTraits.contains(.button))
        }
    }

    /// The glyph is the button's mark, not an element of its own.
    @MainActor func testTheGlyphIsReadOnlyAsTheButtonsName() async throws {
        let button = KozmosFloatingActionButton(iconName: "arrow-down", accessibilityLabel: "Jump to latest",
                                                variant: .secondary, size: .sm, action: {})
        try await inspectAccessibility(button) { window in
            XCTAssertEqual(self.accessibilityElements(window).map(\.accessibilityLabel), ["Jump to latest"])
        }
    }

    /// A caller who named it with `.accessibilityLabel` keeps that name.
    @MainActor func testACallersAccessibilityLabelStillNamesIt() async throws {
        try await inspectAccessibility(KozmosFloatingActionButton(action: {}).accessibilityLabel("Add place")) { window in
            XCTAssertEqual(self.accessibilityElements(window).map(\.accessibilityLabel), ["Add place"])
        }
    }
    #endif
}
