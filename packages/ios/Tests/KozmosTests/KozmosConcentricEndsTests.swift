import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 238: an icon, counter or remove at a pill's end sits concentric
/// with the pill's round end — as far from the end as from the top and
/// bottom. Equivalently, its centre is the end's centre: half the pill's
/// height from the end, and half from the top. Words keep their padding.
///
/// Drawn and read back by `DrawnPixels`, so these run in `swift test` on a Mac
/// as well as on the simulator. Each part is found by a colour only it draws,
/// in the end's own square, where the words never reach.
final class KozmosConcentricEndsTests: XCTestCase {
    private static let tolerance: CGFloat = 0.5

    @MainActor private func draw<V: View>(_ view: V, rightToLeft: Bool = false) throws -> DrawnPixels {
        try DrawnPixels.draw(
            view
                .environment(\.colorScheme, .light)
                .environment(\.layoutDirection, rightToLeft ? .rightToLeft : .leftToRight),
            scale: 3
        )
    }

    /// The part's centre, found in the square at the pill's start or end,
    /// against where the end's centre is.
    private func assertConcentric(
        _ pixels: DrawnPixels, atEnd: Bool, rightToLeft: Bool, _ what: String,
        where matches: (UInt8, UInt8, UInt8, UInt8) -> Bool,
        file: StaticString = #filePath, line: UInt = #line
    ) throws {
        let height = pixels.size.height
        let width = pixels.size.width
        // From the end to a point past the part's reach (its radius is 10 at
        // most), clear of the words, which stop 4 before the part.
        let onRight = atEnd != rightToLeft
        let reach = height / 2 + 11
        let square = CGRect(x: onRight ? width - reach : 0, y: 0, width: reach, height: height)
        let found = try XCTUnwrap(pixels.cropped(to: square).boundingBox(where: matches),
                                  "\(what): nothing of the part drawn at its end", file: file, line: line)
        let centreX = square.minX + found.midX
        let fromEnd = onRight ? width - centreX : centreX
        XCTAssertEqual(fromEnd, height / 2, accuracy: Self.tolerance,
                       "\(what): the part's centre is \(fromEnd) from the end, not the end's \(height / 2)",
                       file: file, line: line)
        XCTAssertEqual(found.midY, height / 2, accuracy: Self.tolerance,
                       "\(what): the part's centre is \(found.midY) from the top, not \(height / 2)",
                       file: file, line: line)
    }

    private static let red: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, a in
        a > 200 && r > 200 && g < 60 && b < 60
    }
    private static let white: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, a in
        a > 200 && r > 235 && g > 235 && b > 235
    }
    /// The dark theme's foreground, an off-white near 232, on black.
    private static let light: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, a in
        a > 200 && r > 180 && g > 180 && b > 180
    }
    private static let ink: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, a in
        a > 200 && r < 110 && g < 110 && b < 120
    }

    @MainActor func testAChipsLeadingIconIsConcentricWithItsStartAtEverySize() throws {
        for (size, height) in [(KozmosChipSize.sm, 28.0), (.default, 32.0), (.lg, 36.0)] {
            for rightToLeft in [false, true] {
                let pixels = try draw(
                    KozmosChip(text: "Food", size: size, icon: { Color(red: 1, green: 0, blue: 0) }),
                    rightToLeft: rightToLeft)
                XCTAssertEqual(pixels.size.height, height, accuracy: 0.5, "\(size): the chip's height")
                try assertConcentric(pixels, atEnd: false, rightToLeft: rightToLeft,
                                     "\(size)\(rightToLeft ? " rtl" : "") chip icon", where: Self.red)
            }
        }
    }

    @MainActor func testAChipsRemoveIsConcentricWithItsEndAtEverySize() throws {
        for size in [KozmosChipSize.sm, .default, .lg] {
            for rightToLeft in [false, true] {
                let pixels = try draw(KozmosChip(text: "Open now", size: size, onRemove: {}),
                                      rightToLeft: rightToLeft)
                try assertConcentric(pixels, atEnd: true, rightToLeft: rightToLeft,
                                     "\(size)\(rightToLeft ? " rtl" : "") chip remove", where: Self.ink)
            }
        }
    }

    /// GAP-341: a POI detail chip that starts with its icon. A filled SF
    /// Symbol square, in the chip's ink, is the part.
    @MainActor func testAPOIChipsIconIsConcentricWithItsStart() throws {
        for rightToLeft in [false, true] {
            let pixels = try draw(
                POIDetailTags(items: [KozmosPOIDetailTag(id: "a", label: "Wheelchair access",
                                                          systemImage: "square.fill")])
                    .background(Color.white),
                rightToLeft: rightToLeft)
            try assertConcentric(pixels, atEnd: false, rightToLeft: rightToLeft,
                                 "\(rightToLeft ? "rtl " : "")poi chip icon", where: Self.ink)
        }
    }

    /// GAP-341: the compact island's leading icon, named by
    /// `compactLeadingIcon`, a light plus on its black capsule.
    @MainActor func testTheCompactIslandsLeadingIconIsConcentricWithItsStart() throws {
        for rightToLeft in [false, true] {
            let pixels = try draw(
                KozmosDynamicIsland(
                    state: .compact,
                    compactLeadingIcon: "plus",
                    expandedContent: { EmptyView() },
                    compactTrailing: { EmptyView() },
                    minimalContent: { EmptyView() }),
                rightToLeft: rightToLeft)
            XCTAssertEqual(pixels.size.height, 36.67, accuracy: 0.5, "the compact island's height (decision 240)")
            try assertConcentric(pixels, atEnd: false, rightToLeft: rightToLeft,
                                 "\(rightToLeft ? "rtl " : "")compact island icon", where: Self.light)
        }
    }

    /// GAP-341: a view of the caller's in the compact leading slot may be
    /// words, which keep their 16 (decision 238): a red 16 square starts 16
    /// from the capsule's end.
    @MainActor func testTheCompactIslandsLeadingViewKeepsItsSixteen() throws {
        for rightToLeft in [false, true] {
            let pixels = try draw(
                KozmosDynamicIsland(
                    state: .compact,
                    expandedContent: { EmptyView() },
                    compactLeading: { Color(red: 1, green: 0, blue: 0).frame(width: 16, height: 16) },
                    compactTrailing: { EmptyView() },
                    minimalContent: { EmptyView() }),
                rightToLeft: rightToLeft)
            let found = try XCTUnwrap(pixels.boundingBox(where: Self.red), "the leading view is not drawn")
            let fromEnd = rightToLeft ? pixels.size.width - found.maxX : found.minX
            XCTAssertEqual(fromEnd, 16, accuracy: Self.tolerance,
                           "\(rightToLeft ? "rtl " : "")compact island's leading view starts \(fromEnd) from the end, not 16")
        }
    }

    /// On the default Badge, the theme fill, the counter is a white disc.
    @MainActor func testABadgesCounterIsConcentricWithItsEndAtEverySize() throws {
        for size in [KozmosBadge.KozmosBadgeSize.sm, .default, .lg] {
            for rightToLeft in [false, true] {
                let pixels = try draw(KozmosBadge("Messages", size: size, counter: "3", showCounter: true),
                                      rightToLeft: rightToLeft)
                try assertConcentric(pixels, atEnd: true, rightToLeft: rightToLeft,
                                     "\(size)\(rightToLeft ? " rtl" : "") badge counter", where: Self.white)
            }
        }
    }

    /// On the default Tag, the theme fill, the remove is a white mark. On a
    /// Mac too: the remove drew as AppKit's bordered button there, with
    /// padding of its own, until it took a style of its own (15 Dec 2026).
    @MainActor func testATagsRemoveIsConcentricWithItsEnd() throws {
        for rightToLeft in [false, true] {
            let pixels = try draw(KozmosTag("Removable", onRemove: {}), rightToLeft: rightToLeft)
            try assertConcentric(pixels, atEnd: true, rightToLeft: rightToLeft,
                                 "\(rightToLeft ? "rtl " : "")tag remove", where: Self.white)
        }
    }
}
