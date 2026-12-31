import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-504: a rail item's badge on its icon. A count hangs from the icon's
/// top corner by its leading edge, so 3, 12 and 99+ cover the same 8 by 8 of
/// its 24; a dot is 8, 2 past the corner. VoiceOver hears the badge after the
/// label. Anywhere but a rail the badge is the pill it was.
///
/// Drawn without a window by `DrawnPixels`. The icon is a red square of its
/// whole 24, so what stands on it can be measured.
final class KozmosNavigationItemBadgeTests: XCTestCase {
    private static let red = Color(red: 1, green: 0, blue: 0)
    private static func isRed(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 240 && r > 240 && g < 20 && b < 20 }

    private func item(_ variant: KozmosNavigationItemBadgeVariant, _ words: String?, placement: KozmosNavigationItemPlacement = .rail,
                      selected: Bool = false, disabled: Bool = false) -> KozmosNavigationItem {
        KozmosNavigationItem(label: "Alerts", placement: placement, selected: selected, disabled: disabled, badgeVariant: variant) {
            Self.red
        } badge: {
            if let words { Text(words) }
        }
    }

    @MainActor private func draw<V: View>(_ view: V, _ scheme: ColorScheme = .light, _ direction: LayoutDirection = .leftToRight,
                                          size: DynamicTypeSize = .large) throws -> DrawnPixels {
        try DrawnPixels.draw(view.frame(width: 96).background(KozmosColors.semanticsSurface0)
            .environment(\.colorScheme, scheme).environment(\.layoutDirection, direction).environment(\.dynamicTypeSize, size), scale: 3)
    }

    /// The icon's 24 box in a 96 rail: 16 down, in the middle.
    private static let icon = CGRect(x: 36, y: 16, width: 24, height: 24)

    /// The box of `fill` round the icon, above the label.
    @MainActor private func mark(_ drawn: DrawnPixels, _ fill: Color, _ scheme: ColorScheme = .light) throws -> CGRect {
        let colour = DrawnPixels.matches(try DrawnPixels.resolved(fill, in: scheme), tolerance: 6)
        return try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: 94, height: 40), where: colour), "no mark drawn")
    }

    private static let themeFill = KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle

    /// Whatever its length, a count covers the icon's last 8 across and first
    /// 8 down, and grows away from it; mirrored right to left.
    @MainActor func testACountCoversTheSameCornerWhateverItsLength() throws {
        var widths: [CGFloat] = []
        for words in ["3", "12", "99+"] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let pill = try mark(draw(item(.count, words), .light, direction), Self.themeFill)
                let name = "\(words), \(direction): \(pill)"
                XCTAssertEqual(pill.height, 18, accuracy: 0.7, name)
                XCTAssertEqual(pill.maxY, Self.icon.minY + 8, accuracy: 0.7, name)
                if direction == .leftToRight {
                    XCTAssertEqual(pill.minX, Self.icon.minX + 16, accuracy: 0.7, name)
                    widths.append(pill.width)
                } else {
                    XCTAssertEqual(pill.maxX, Self.icon.maxX - 16, accuracy: 0.7, name)
                }
            }
        }
        XCTAssertEqual(widths[0], 18, accuracy: 0.7, "one digit is round")
        XCTAssertTrue(widths[0] < widths[1] && widths[1] < widths[2], "\(widths)")
    }

    /// At the largest text the count is two sizes up at most, from the same
    /// corner of the icon.
    @MainActor func testACountGrowsTwoSizesAndNoFurther() throws {
        let two = try mark(draw(item(.count, "12"), size: .xxLarge), Self.themeFill)
        let largest = try mark(draw(item(.count, "12"), size: .accessibility5), Self.themeFill)
        XCTAssertEqual(largest.size.width, two.size.width, accuracy: 0.7)
        XCTAssertEqual(largest.size.height, two.size.height, accuracy: 0.7)
        XCTAssertEqual(largest.minX, Self.icon.minX + 16, accuracy: 0.7)
        XCTAssertEqual(largest.maxY, Self.icon.minY + 8, accuracy: 0.7)
        XCTAssertGreaterThan(largest.minY, 0, "the item cuts it off")
    }

    @MainActor func testADotIs8Past2OfTheCorner() throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let dot = try mark(draw(item(.dot, "New reply"), .light, direction), Self.themeFill)
            XCTAssertEqual(dot.width, 8, accuracy: 0.7, "\(direction): \(dot)")
            XCTAssertEqual(dot.height, 8, accuracy: 0.7, "\(direction): \(dot)")
            XCTAssertEqual(dot.minY, Self.icon.minY - 2, accuracy: 0.7, "\(direction): \(dot)")
            if direction == .leftToRight {
                XCTAssertEqual(dot.maxX, Self.icon.maxX + 2, accuracy: 0.7, "\(dot)")
            } else {
                XCTAssertEqual(dot.minX, Self.icon.minX - 2, accuracy: 0.7, "\(dot)")
            }
        }
    }

    /// Selected, the fill stays the theme's; disabled, a count is the one
    /// disabled grey and a dot the item's own.
    @MainActor func testADisabledMarkIsGrey() throws {
        for scheme in [ColorScheme.light, .dark] {
            XCTAssertEqual(try mark(draw(item(.count, "12", selected: true), scheme), Self.themeFill, scheme).height, 18, accuracy: 0.7)
            let count = try mark(draw(item(.count, "12", disabled: true), scheme), KozmosDisabledLook.fill, scheme)
            XCTAssertEqual(count.height, 18, accuracy: 0.7, "\(scheme): \(count)")
            let dot = try mark(draw(item(.dot, "New", disabled: true), scheme), KozmosDisabledLook.quietInk, scheme)
            XCTAssertEqual(dot.width, 8, accuracy: 0.7, "\(scheme): \(dot)")
        }
    }

    /// A badge with nothing in it, `if unread > 0 { … }`, draws no mark.
    @MainActor func testAnEmptyBadgeDrawsNothing() throws {
        let bare = try draw(KozmosNavigationItem(label: "Alerts", placement: .rail) { Self.red })
        for variant in KozmosNavigationItemBadgeVariant.allCases {
            XCTAssertLessThanOrEqual(try XCTUnwrap(try draw(item(variant, nil)).largestDifference(from: bare)), 1, "\(variant)")
        }
    }

    /// The pill draws none in a rail, as before, and a side or a top item
    /// draws the pill whatever `badgeVariant` says. An old call's trailing
    /// blocks are the closures they were.
    @MainActor func testElsewhereTheBadgeIsThePillItWas() throws {
        let bare = try draw(KozmosNavigationItem(label: "Alerts", placement: .rail) { Self.red })
        XCTAssertLessThanOrEqual(try XCTUnwrap(try draw(item(.pill, "12")).largestDifference(from: bare)), 1)
        for placement in [KozmosNavigationItemPlacement.side, .top] {
            func wide(_ item: KozmosNavigationItem) throws -> DrawnPixels { try DrawnPixels.draw(item.frame(width: 240), scale: 2) }
            let old = try wide(KozmosNavigationItem(label: "Alerts", placement: placement, action: {}) { Self.red } badge: { Text("12") })
            XCTAssertNotNil(old.boundingBox(where: Self.isRed), "the first block is not the icon")
            for variant in KozmosNavigationItemBadgeVariant.allCases {
                XCTAssertLessThanOrEqual(try XCTUnwrap(try wide(item(variant, "12", placement: placement)).largestDifference(from: old)), 1,
                                         "\(variant), \(placement)")
            }
        }
    }

    #if os(iOS)
    /// "Alerts, 12": the label, then the badge, a dot's words too; still one
    /// button, its whole box, selected or disabled as it is, and pressed.
    @MainActor func testTheBadgeIsHeardAfterTheLabel() async throws {
        for (variant, words, heard) in [(KozmosNavigationItemBadgeVariant.count, "12", "Alerts, 12"), (.dot, "New reply", "Alerts, New reply"),
                                        (.count, nil, "Alerts"), (.dot, nil, "Alerts")] as [(KozmosNavigationItemBadgeVariant, String?, String)] {
            for (selected, disabled) in [(false, false), (true, false), (false, true)] {
                var pressed = 0
                let item = KozmosNavigationItem(label: "Alerts", placement: .rail, selected: selected, disabled: disabled,
                                                badgeVariant: variant, action: { pressed += 1 }) {
                    KozmosIcon("bell-01", size: .lg)
                } badge: {
                    if let words { Text(words) }
                }
                try await inspectAccessibility(item.frame(width: 96)) { window in
                    let all = self.accessibilityElements(window), name = "\(variant), \(words ?? "none"), selected \(selected), disabled \(disabled)"
                    XCTAssertEqual(all.map { $0.accessibilityLabel ?? "" }, [heard], name)
                    let button = try XCTUnwrap(all.first)
                    XCTAssertTrue(button.accessibilityTraits.contains(.button), name)
                    XCTAssertEqual(button.accessibilityTraits.contains(.selected), selected, name)
                    XCTAssertEqual(button.accessibilityTraits.contains(.notEnabled), disabled, name)
                    XCTAssertEqual(button.accessibilityFrame.width, 96, accuracy: 0.5, name)
                    XCTAssertEqual(button.accessibilityFrame.height, 76, accuracy: 1, name)
                    _ = button.accessibilityActivate()
                    XCTAssertEqual(pressed, disabled ? 0 : 1, name)
                }
            }
        }
    }
    #endif
}
