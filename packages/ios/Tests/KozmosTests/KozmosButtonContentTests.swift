#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

final class KozmosButtonContentTests: XCTestCase {
    private struct AllocatedSize: PreferenceKey {
        static var defaultValue = CGSize.zero
        static func reduce(value: inout CGSize, nextValue: () -> CGSize) {
            let next = nextValue()
            if next != .zero { value = next }
        }
    }

    @MainActor func testGhostEndpointActionAllocatesAtLeast44PointsAtFractionalPositions() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for large in [false, true] {
                var allocated = CGSize.zero
                let button = KozmosButton("Ändern", variant: .ghost, action: {})
                    .background(GeometryReader { proxy in
                        Color.clear.preference(key: AllocatedSize.self, value: proxy.size)
                    })
                    .onPreferenceChange(AllocatedSize.self) { allocated = $0 }
                let content = HStack { Text("From\nNorth Terminal · Ground floor").frame(maxWidth: .infinity); button }
                        .environment(\.layoutDirection, direction)
                        .environment(\.sizeCategory, large ? .accessibilityExtraExtraExtraLarge : .large)
                let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 151 + 1.0 / 3))
                // Preference geometry requires a live hosted layout, not the
                // detached snapshot strategy used by the pixel tests below.
                window.rootViewController = UIHostingController(rootView: content)
                window.makeKeyAndVisible()
                defer { window.isHidden = true }
                try await Task.sleep(nanoseconds: 300_000_000)
                XCTAssertGreaterThanOrEqual(allocated.height, 44, "Layout minimum must not rely on accessibility-frame rounding")
                XCTAssertGreaterThanOrEqual(allocated.width, 44)
            }
        }
    }

    @MainActor
    private func paint(_ button: KozmosButton, direction: LayoutDirection = .leftToRight,
                       large: Bool = false, width: CGFloat = 200,
                       where matches: (UInt8, UInt8, UInt8) -> Bool = RenderedPixels.isTheme) async throws -> CGRect {
        let pixels = try await RenderedPixels.render(
            button.environment(\.layoutDirection, direction)
                .environment(\.sizeCategory, large ? .accessibilityExtraExtraExtraLarge : .large),
            size: CGSize(width: width, height: 600))
        return try XCTUnwrap(pixels.boundingBox(
            in: CGRect(x: 0, y: 0, width: width, height: 600), where: matches))
    }

    @MainActor func testDecorativeIconAddsSpaceLoadingOrNot() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for loading in [false, true] {
                let plain = try await paint(KozmosButton("Go", isLoading: loading, action: {}), direction: direction)
                let icon = try await paint(KozmosButton("Go", isLoading: loading, leadingIconName: "navigation-pointer-01", action: {}), direction: direction)
                XCTAssertEqual(icon.width, plain.width + 28, accuracy: 1, "loading \(loading), \(direction)")
                XCTAssertEqual(icon.height, 44, accuracy: 1)
            }
        }
    }

    private static let variants: [KozmosButtonVariant] = [.default, .subtle, .destructive, .secondary, .outline, .ghost, .link, .glass, .ai]

    @MainActor private func draw(_ button: KozmosButton, _ direction: LayoutDirection) throws -> DrawnPixels {
        let page = button.background(KozmosColors.primitivesColorsBackground0)
        return try DrawnPixels.draw(page.environment(\.colorScheme, .light).environment(\.layoutDirection, direction))
    }

    /// `width` of a button, `from` its reading side.
    private func part(_ drawn: DrawnPixels, from: CGFloat, width: CGFloat, _ direction: LayoutDirection) -> DrawnPixels {
        let left = direction == .leftToRight ? from : drawn.size.width - from - width
        return drawn.cropped(to: CGRect(x: left, y: 12, width: width, height: 20))
    }

    /// The web's and Android's: the spinner, 8, and then the icon the button
    /// has, as it draws it when it is not loading, in its variant's colour.
    @MainActor func testLoadingTheSpinnerStandsBeforeTheIcon() throws {
        for variant in Self.variants {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                func button(loading: Bool, disabled: Bool = false, icon: String? = "navigation-pointer-01") -> KozmosButton {
                    KozmosButton("Go", variant: variant, isDisabled: disabled, isLoading: loading, leadingIconName: icon, action: {})
                }
                let say = "\(variant), \(direction)"
                let idle = try draw(button(loading: false), direction), busy = try draw(button(loading: true), direction)
                XCTAssertEqual(busy.size.width, idle.size.width + 24, accuracy: 0.5, say)
                // 16 in: the icon is 20 wide, and the spinner 16.
                let icon = part(busy, from: 40, width: 20, direction)
                let difference = try XCTUnwrap(icon.largestDifference(from: part(idle, from: 16, width: 20, direction)), say)
                // A gradient is rounded where it lies: an idle button moved by 8,
                // 24 or 40 differs from itself by 4 of 255. One colour does not.
                XCTAssertLessThanOrEqual(difference, variant == .ai ? 4 : 0, "\(say): the icon")
                let bare = try draw(button(loading: true, icon: nil), direction)
                let spinner = part(busy, from: 16, width: 16, direction)
                XCTAssertEqual(spinner.largestDifference(from: part(bare, from: 16, width: 16, direction)), 0, "\(say): the spinner")
                // Disabled as well, both are in the disabled grey.
                let off = try draw(button(loading: false, disabled: true), direction)
                let both = try draw(button(loading: true, disabled: true), direction)
                let grey = part(both, from: 40, width: 20, direction)
                XCTAssertEqual(grey.largestDifference(from: part(off, from: 16, width: 20, direction)), 0, "\(say): the icon, disabled")
            }
        }
    }

    /// A part's own mark too, at its own size.
    @MainActor func testLoadingAPartsOwnMarkStaysToo() throws {
        let idle = try draw(KozmosButton("Go", action: {}).leadingMark("marker-pin-01", size: 16), .leftToRight)
        let busy = try draw(KozmosButton("Go", isLoading: true, action: {}).leadingMark("marker-pin-01", size: 16), .leftToRight)
        XCTAssertEqual(busy.size.width, idle.size.width + 24, accuracy: 0.5)
        let mark = part(busy, from: 40, width: 16, .leftToRight)
        XCTAssertEqual(mark.largestDifference(from: part(idle, from: 16, width: 16, .leftToRight)), 0)
    }

    /// At the size that is an icon alone the spinner takes its place (GAP-594).
    @MainActor func testAtTheIconSizeTheSpinnerTakesTheIconsPlace() throws {
        let with = try draw(KozmosButton("", size: .icon, isLoading: true, leadingIconName: "plus", action: {}), .leftToRight)
        let without = try draw(KozmosButton("", size: .icon, isLoading: true, action: {}), .leftToRight)
        XCTAssertEqual(with.size, without.size)
        XCTAssertEqual(with.largestDifference(from: without), 0)
    }

    /// GAP-399: a named icon is the size the call gives it, and 20 where it
    /// gives none, as before. The button is that much narrower or wider.
    @MainActor func testALeadingIconIsTheSizeItIsGiven() async throws {
        let icon = "navigation-pointer-01"
        let before = try await paint(KozmosButton("Go", leadingIconName: icon, action: {}))
        for (size, points) in [(KozmosIconSize.xs, 12.0), (.sm, 16), (.md, 20), (.lg, 24)] {
            let button = try await paint(KozmosButton("Go", leadingIconName: icon, leadingIconSize: size) {})
            XCTAssertEqual(button.width - before.width, points - 20, accuracy: 0.5, "\(size)")
            XCTAssertEqual(button.height, before.height, accuracy: 0.5, "\(size)")
        }
    }

    @MainActor func testTranslatedIconLabelGrowsWithoutWideningItsContainer() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let frame = try await paint(KozmosButton("Wegbeschreibung zu diesem Ziel anzeigen",
                leadingIconName: "navigation-pointer-01", action: {}), direction: direction, large: true)
            XCTAssertGreaterThan(frame.height, 44)
            XCTAssertLessThanOrEqual(frame.width, 200)
            XCTAssertGreaterThanOrEqual(frame.minX, 0)
        }
    }
}
#endif
