#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-426: React's FloatingActionButton `emotion` and `isLoading`.
final class KozmosFloatingActionButtonStateTests: XCTestCase {
    @MainActor private func draw(_ button: KozmosFloatingActionButton, _ scheme: ColorScheme = .light) throws -> DrawnPixels {
        try DrawnPixels.draw(button.environment(\.colorScheme, scheme))
    }

    /// What it means over what it is: the fill and the icon of Button's own.
    @MainActor func testAnEmotionDecidesTheFillOverTheVariant() throws {
        for scheme in [ColorScheme.light, .dark] {
            for emotion in [KozmosButtonEmotion.themed, .neutral, .success, .danger, .informative, .alert] {
                for variant in [KozmosFloatingActionButtonVariant.default, .secondary] {
                    let drawn = try draw(KozmosFloatingActionButton(variant: variant, emotion: emotion) {}, scheme)
                    let fill = try DrawnPixels.resolved(KozmosButtonLook(variant: .default, emotion: emotion).background(disabled: false), in: scheme)
                    let ink = try DrawnPixels.resolved(KozmosButtonLook(variant: .default, emotion: emotion).foreground(disabled: false), in: scheme)
                    let middle = CGPoint(x: drawn.size.width / 2, y: drawn.size.height / 2)
                    let beside = drawn.pixel(at: CGPoint(x: middle.x - 20, y: middle.y)), plus = drawn.pixel(at: CGPoint(x: middle.x - 6, y: middle.y))
                    XCTAssertTrue(DrawnPixels.matches(fill, tolerance: 2)(beside.r, beside.g, beside.b, beside.a), "\(emotion) \(variant) \(scheme): \(beside), not \(fill)")
                    XCTAssertTrue(DrawnPixels.matches(ink, tolerance: 12)(plus.r, plus.g, plus.b, plus.a), "\(emotion) \(variant) \(scheme): the plus is \(plus), not \(ink)")
                }
            }
        }
    }

    /// The spinner is 16 in the icon's place, in its colour, and the button
    /// as large as it was.
    @MainActor func testItsSpinnerStandsInTheIconsPlace() throws {
        for (size, side) in [(KozmosFloatingActionButtonSize.default, CGFloat(56)), (.sm, 48)] {
            let busy = KozmosFloatingActionButton(size: size, isLoading: true) {}
            XCTAssertEqual(UIHostingController(rootView: busy).sizeThatFits(in: CGSize(width: 200, height: 200)), CGSize(width: side, height: side))
            let drawn = try draw(busy), middle = CGPoint(x: drawn.size.width / 2, y: drawn.size.height / 2)
            let ink = try DrawnPixels.resolved(KozmosFillStates.foreground(.themed, isPressed: false, isFocused: false), in: .light)
            let fill = try DrawnPixels.resolved(KozmosFillStates.background(.themed, isPressed: false, isFocused: false), in: .light)
            let icon = CGRect(x: middle.x - 14, y: middle.y - 14, width: 28, height: 28)
            // Anything but the fill: the arc's faint end too.
            let spinner = try XCTUnwrap(drawn.boundingBox(in: icon) { r, g, b, _ in abs(Int(r) - Int(fill.r)) + abs(Int(g) - Int(fill.g)) + abs(Int(b) - Int(fill.b)) > 60 }, "\(size): no spinner")
            XCTAssertLessThanOrEqual(max(spinner.width, spinner.height), 17, "\(size)")
            XCTAssertTrue(CGRect(x: middle.x - 8.6, y: middle.y - 8.6, width: 17.2, height: 17.2).contains(spinner), "\(size): \(spinner), off \(middle)")
            XCTAssertGreaterThan(drawn.count(in: icon, where: DrawnPixels.matches(ink, tolerance: 24)), 20, "\(size): in the icon's colour")
            XCTAssertTrue(DrawnPixels.matches(fill)(fill.r, fill.g, fill.b, 255))
            let centre = drawn.pixel(at: middle)
            XCTAssertTrue(DrawnPixels.matches(fill, tolerance: 2)(centre.r, centre.g, centre.b, centre.a), "\(size): the plus is not under it")
        }
    }

    /// Busy, and by the name it had: its own, or the icon's.
    @MainActor func testItKeepsItsNameAndTakesNoPressWhileItLoads() async throws {
        for name in ["Add place", nil] {
            var names: [String] = []
            for busy in [false, true] {
                var presses = 0
                try await inspectAccessibility(KozmosFloatingActionButton(accessibilityLabel: name, isLoading: busy) { presses += 1 }) { window in
                    let button = try XCTUnwrap(accessibilityElements(window).first { $0.accessibilityTraits.contains(.button) }, describeAccessibility(window))
                    XCTAssertEqual(accessibilityElements(window).count, 1, describeAccessibility(window))
                    names.append(button.accessibilityLabel ?? "")
                    _ = button.accessibilityActivate()
                    XCTAssertEqual(presses, busy ? 0 : 1)
                }
            }
            XCTAssertEqual(names[1], names[0], "loading and not")
            XCTAssertFalse(names[1].isEmpty)
            if let name { XCTAssertEqual(names[1], name) }
        }
    }

    /// Disabled as well as loading, it is the disabled pair's.
    @MainActor func testDisabledItIsGreyLoadingOrNot() throws {
        let fill = try DrawnPixels.resolved(KozmosDisabledLook.fill, in: .light)
        for busy in [false, true] {
            let drawn = try DrawnPixels.draw(KozmosFloatingActionButton(emotion: .danger, isLoading: busy) {}.disabled(true).environment(\.colorScheme, .light))
            let beside = drawn.pixel(at: CGPoint(x: drawn.size.width / 2 - 20, y: drawn.size.height / 2))
            XCTAssertTrue(DrawnPixels.matches(fill, tolerance: 2)(beside.r, beside.g, beside.b, beside.a), "\(busy): \(beside)")
        }
    }

    @MainActor func testWithNeitherItIsAsItWas() throws {
        XCTAssertEqual(KozmosFloatingActionButton {}.fillEmotion, .themed)
        XCTAssertEqual(KozmosFloatingActionButton(variant: .secondary) {}.fillEmotion, .neutral)
    }
}
#endif
