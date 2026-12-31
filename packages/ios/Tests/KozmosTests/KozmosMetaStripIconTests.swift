#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-438: React's MetaStrip item `icon`, the product's own.
final class KozmosMetaStripIconTests: XCTestCase {
    private func strip(_ item: KozmosMetaStripItem) -> some View { KozmosMetaStrip("About Gate 4", items: [item]).frame(width: 200) }

    @MainActor func testItIsBeforeTheValueInItsColour() async throws {
        for scheme in [ColorScheme.light, .dark] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let name = "\(scheme) \(direction)"
                let view = strip(KozmosMetaStripItem(label: "Walk", value: "4 min") { KozmosWholeIcon() })
                    .environment(\.colorScheme, scheme).environment(\.layoutDirection, direction)
                let drawn = try await RenderedPixels.render(view, size: CGSize(width: 200, height: 64))
                let want = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground0, in: scheme)
                let ink = { (r: UInt8, g: UInt8, b: UInt8) in abs(Int(r) - Int(want.r)) + abs(Int(g) - Int(want.g)) + abs(Int(b) - Int(want.b)) < 12 }
                let words = KozmosMetaStripItem(label: "Walk", value: "4 min")
                let plain = try await RenderedPixels.render(strip(words).environment(\.colorScheme, scheme).environment(\.layoutDirection, direction), size: CGSize(width: 200, height: 64))
                let all = CGRect(x: 0, y: 4, width: 200, height: 56)
                let value = try XCTUnwrap(plain.boundingBox(in: all, where: ink), name), both = try XCTUnwrap(drawn.boundingBox(in: all, where: ink), name)
                XCTAssertEqual(both.height, 16, accuracy: 0.7, "\(name): the icon is the tallest")
                XCTAssertEqual(both.midY, 32, accuracy: 0.7, "\(name): level with the value")
                XCTAssertEqual(both.width - value.width, 16 + 4, accuracy: 1.6, "\(name): 4 from the value")
                let start = direction == .leftToRight ? CGRect(x: both.minX, y: 24, width: 16, height: 16) : CGRect(x: both.maxX - 16, y: 24, width: 16, height: 16)
                XCTAssertEqual(drawn.count(in: start.insetBy(dx: 1, dy: 1), where: ink), Int(14 * 14 * drawn.scale * drawn.scale), "\(name): it is at the start")
            }
        }
    }

    @MainActor func testItIsDecoration() async throws {
        // The hosted tree does not go into the strip's scroll view: a fact by itself.
        let item = KozmosMetaStripItem(label: "Walk", value: "4 min") { KozmosIcon("clock", size: .sm, accessibilityLabel: "Clock") }
        try await inspectAccessibility(KozmosMetaStrip("About Gate 4", items: [item]).tile(item)) { window in
            let fact = try accessibilityElement(named: "Walk", in: window)
            XCTAssertEqual(fact.accessibilityValue, "4 min")
            XCTAssertEqual(accessibilityElements(window).count, 1, describeAccessibility(window))
        }
    }

    @MainActor func testWithNoneItIsAsItWas() throws {
        XCTAssertNil(KozmosMetaStripItem(label: "Walk", value: "4 min").icon)
        let empty = KozmosMetaStripItem(id: "walk", label: "Walk", value: "4 min", showLabel: true) { EmptyView() }
        XCTAssertNil(empty.icon, "an empty slot leaves no room")
        XCTAssertEqual([empty.id, empty.label, empty.value], ["walk", "Walk", "4 min"])
        XCTAssertTrue(empty.showLabel)
        XCTAssertEqual(KozmosMetaStripItem(label: "Walk", value: "4 min", systemImage: "clock").systemImage, "clock")
    }
}
#endif
