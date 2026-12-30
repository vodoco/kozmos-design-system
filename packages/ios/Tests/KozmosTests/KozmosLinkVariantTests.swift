import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-433: React's Link `variant="subtle"`.
final class KozmosLinkVariantTests: XCTestCase {
    private let page = URL(string: "https://example.com")!

    @MainActor func testASubtleLinkIsMutedAndInFullInkUnderAPointer() throws {
        try assertSameColour(KozmosLink.ink(.subtle, hovered: false), KozmosColors.primitivesColorsForeground400, "at rest")
        try assertSameColour(KozmosLink.ink(.subtle, hovered: true), KozmosColors.primitivesColorsForeground0, "under a pointer")
        for hovered in [false, true] {
            try assertSameColour(KozmosLink.ink(.default, hovered: hovered), KozmosColors.primitivesColorsTheme600, "as it was")
        }
    }

    #if os(iOS)
    /// It is drawn in that ink, line and mark too, and set as a link is. On a
    /// Mac SwiftUI draws every `Link` in the system's own colour.
    @MainActor func testASubtleLinkIsDrawnMutedAndIsSetAsALinkIs() throws {
        for scheme in [ColorScheme.light, .dark] {
            for external in [false, true] {
                func draw(_ variant: KozmosLinkVariant) throws -> DrawnPixels {
                    try DrawnPixels.draw(KozmosLink("Level 2", destination: page, external: external, variant: variant)
                        .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme))
                }
                let subtle = try draw(.subtle), themed = try draw(.default)
                let all = CGRect(origin: .zero, size: subtle.size)
                XCTAssertEqual(subtle.size, themed.size)
                func count(_ colour: Color, _ drawn: DrawnPixels) throws -> Int {
                    drawn.count(in: all, where: DrawnPixels.matches(try DrawnPixels.resolved(colour, in: scheme), tolerance: 8))
                }
                let muted = try count(KozmosColors.primitivesColorsForeground400, subtle), theme = try count(KozmosColors.primitivesColorsTheme600, themed)
                XCTAssertGreaterThan(theme, 100)
                XCTAssertEqual(Double(muted), Double(theme), accuracy: Double(theme) * 0.15, "\(scheme), external \(external): as much of it is muted as was the theme's")
                XCTAssertEqual(try count(KozmosColors.primitivesColorsTheme600, subtle), 0, "\(scheme), external \(external)")
            }
        }
    }
    #endif
}
