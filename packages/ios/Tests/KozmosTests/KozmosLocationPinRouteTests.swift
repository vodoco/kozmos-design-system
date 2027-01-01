import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 350: a route's points are marked on the map as the list of them
/// marks them: a ring of 20 in theme 500 where it starts, a grey one of 16 at a
/// stop, and a pin of 32 in theme 500 where it ends, in a rim of 2 of
/// surface/0. A ring's centre, and the pin's tip, are on the point. No letter
/// and no number. The sizes and the colours are the web's
/// (`recipes/location-pin.ts`).
final class KozmosLocationPinRouteTests: XCTestCase {
    typealias Pixel = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)

    private static let looks: [(KozmosLocationPinRoute, colour: Color, across: CGFloat, line: CGFloat)] = [
        (.start, KozmosColors.primitivesColorsTheme500, 20, 5),
        (.stop, KozmosColors.primitivesColorsForeground400, 16, 4),
        (.end, KozmosColors.primitivesColorsTheme500, 32, 9.6),
    ]

    private static let point = CGPoint(x: 50, y: 60)

    /// A mark on a green map, its anchor on `point`. Its shadow darkens the map
    /// and turns none of it into its own colours.
    @MainActor private func draw(
        _ pin: KozmosLocationPin, in scheme: ColorScheme, _ direction: LayoutDirection = .leftToRight
    ) throws -> DrawnPixels {
        let map = ZStack {
            Color(red: 0, green: 1, blue: 0)
            pin.kozmosLocationPinAt(Self.point)
        }
        .frame(width: 120, height: 100)
        .environment(\.layoutDirection, direction)
        .environment(\.colorScheme, scheme)
        return try DrawnPixels.draw(map, scale: 3)
    }

    @MainActor func testEachPointsMarkIsItsOwnInItsColourWithItsHoleAndRimOnThePoint() throws {
        for scheme in [ColorScheme.light, .dark] {
            let ground = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: scheme)
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                for (route, colour, across, line) in Self.looks {
                    let name = "\(scheme), \(direction), \(route)"
                    let tone = try DrawnPixels.resolved(colour, in: scheme)
                    let pixels = try draw(KozmosLocationPin(label: "A point", route: route), in: scheme, direction)
                    let box = try XCTUnwrap(pixels.boundingBox(where: DrawnPixels.matches(tone, tolerance: 12)), "\(name): nothing in its colour")
                    XCTAssertEqual(box.width, across, accuracy: 0.7, "\(name): its width")
                    XCTAssertEqual(box.midX, Self.point.x, accuracy: 0.4, "\(name): its middle is not on the point")
                    let middle = box.minY + across / 2
                    if route == .end {
                        XCTAssertEqual(box.height, 38.63, accuracy: 1, "\(name): its height")
                        // A point is thin at its very tip, so its last pixels are not its full colour.
                        XCTAssertEqual(box.maxY, Self.point.y, accuracy: 0.8, "\(name): its tip is not on the point")
                    } else {
                        XCTAssertEqual(box.height, across, accuracy: 0.7, "\(name): its height")
                        XCTAssertEqual(box.midY, Self.point.y, accuracy: 0.4, "\(name): its centre is not on the point")
                    }
                    XCTAssertTrue(same(pixels.pixel(at: CGPoint(x: box.minX + line - 1, y: middle)), tone), "\(name): its line is thinner than \(line)")
                    for x in [box.minX + line + 1, box.midX, box.maxX - line - 1] {
                        XCTAssertTrue(same(pixels.pixel(at: CGPoint(x: x, y: middle)), ground), "\(name): its hole is not surface/0 at \(x)")
                    }
                    for x in [box.minX - 1, box.maxX + 1] {
                        XCTAssertTrue(same(pixels.pixel(at: CGPoint(x: x, y: middle)), ground), "\(name): its rim is not surface/0 at \(x)")
                    }
                    let past = pixels.pixel(at: CGPoint(x: box.minX - 3.5, y: middle))
                    XCTAssertFalse(same(past, ground), "\(name): its rim is wider than 2")
                }
            }
        }
    }

    @MainActor func testEachCastsTheFloatingShadow() throws {
        for (route, _, across, _) in Self.looks {
            let pixels = try draw(KozmosLocationPin(label: "A point", route: route), in: .light)
            let foot = route == .end ? Self.point.y : Self.point.y + across / 2
            let under = pixels.pixel(at: CGPoint(x: Self.point.x, y: foot + 5))
            XCTAssertLessThan(under.g, 252, "\(route): no shadow under it")
            XCTAssertEqual(pixels.pixel(at: CGPoint(x: 5, y: 95)).g, 255, "the map is not plain")
        }
    }

    /// Given a number or not, it draws none: each mark is the same.
    @MainActor func testItDrawsNoNumberAndChosenItIsTheNumberedPin() throws {
        let plain = try draw(KozmosLocationPin(label: "Stop 1, Florist", route: .stop), in: .light)
        let numbered = try draw(KozmosLocationPin(label: "Stop 1, Florist", route: .stop, number: 4), in: .light)
        XCTAssertLessThanOrEqual(try XCTUnwrap(plain.largestDifference(from: numbered)), 2, "a resting mark draws its number")
        let pairs: [(String, KozmosLocationPin, KozmosLocationPin)] = [
            ("chosen, 4", KozmosLocationPin(label: "S", route: .stop, number: 4, selected: true), KozmosLocationPin(number: 4, selected: true)),
            ("chosen", KozmosLocationPin(label: "S", route: .start, selected: true), KozmosLocationPin(selected: true)),
            ("place", KozmosLocationPin(label: "S", route: .end, place: true), KozmosLocationPin(place: true)),
        ]
        for (name, pin, other) in pairs {
            let apart = try draw(pin, in: .light).largestDifference(from: try draw(other, in: .light))
            XCTAssertLessThanOrEqual(try XCTUnwrap(apart), 8, name)
        }
    }

    @MainActor func testDisabledItIsInTheGreys() throws {
        for scheme in [ColorScheme.light, .dark] {
            let edge = try DrawnPixels.resolved(KozmosDisabledLook.edge, in: scheme)
            for (route, colour, across, _) in Self.looks {
                let pixels = try draw(KozmosLocationPin(label: "A point", route: route, isDisabled: true), in: scheme)
                let box = try XCTUnwrap(pixels.boundingBox(where: DrawnPixels.matches(edge, tolerance: 6)), "\(scheme), \(route): no grey")
                XCTAssertEqual(box.width, across, accuracy: 0.8, "\(scheme), \(route)")
                let tone = try DrawnPixels.resolved(colour, in: scheme)
                let whole = CGRect(origin: .zero, size: pixels.size)
                XCTAssertEqual(pixels.count(in: whole, where: DrawnPixels.matches(tone, tolerance: 4)), 0, "\(scheme), \(route): keeps its colour")
            }
        }
    }

    /// The words at its side are level with its round part and 4 from its rim.
    @MainActor func testItsNameStandsBesideItsRoundPart() throws {
        let isWord: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, a in a > 200 && r < 60 && g < 60 && b < 60 }
        for (route, _, across, _) in Self.looks {
            let pixels = try draw(KozmosLocationPin(label: "A point", route: route, externalLabel: "HHHH", labelPlacement: .right), in: .light)
            let words = try XCTUnwrap(pixels.boundingBox(where: isWord), "\(route): no words")
            XCTAssertEqual(words.minX, Self.point.x + across / 2 + 2 + 5, accuracy: 1.5, "\(route): the words are not 4 from its rim")
            let middle = route == .end ? Self.point.y - 38.63 + across / 2 : Self.point.y
            XCTAssertEqual(words.midY, middle, accuracy: 1.5, "\(route): the words are not level with it")
        }
    }

    func testAnalyticsAndKindsTellARoutesPointApart() {
        XCTAssertEqual(KozmosLocationPin(label: "S", route: .start).kind, .route)
        XCTAssertEqual("\(KozmosLocationPin(label: "S", route: .start).kind)", "route", "the kind React sends")
        XCTAssertEqual(KozmosLocationPin(label: "S", route: .stop, selected: true).kind, .result)
        XCTAssertEqual(KozmosLocationPin(label: "S", route: .end, place: true).kind, .place)
        XCTAssertEqual(KozmosLocationPin(label: "Start, Door 6", route: .start).accessibilityDescription, "Start, Door 6")
    }

    private func same(_ p: Pixel, _ q: Pixel) -> Bool { DrawnPixels.matches(q, tolerance: 8)(p.r, p.g, p.b, p.a) }

    #if os(iOS)
    /// One element, named by its label; a button of 44 with an action, small as
    /// its ring is, and an image without.
    @MainActor func testItIsOneElementNamedByItsLabelAndPressedOver44() async throws {
        var pressed = 0
        let pins = VStack(spacing: 8) {
            KozmosLocationPin(label: "Stop 1, Florist", route: .stop) { pressed += 1 }
            KozmosLocationPin(label: "End, Dining Hall", route: .end)
        }
        try await inspectAccessibility(pins) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["Stop 1, Florist", "End, Dining Hall"])
            let button = try accessibilityElement(named: "Stop 1, Florist", in: window)
            XCTAssertTrue(button.accessibilityTraits.contains(.button))
            XCTAssertEqual(button.accessibilityFrame.width, 44, accuracy: 0.5)
            XCTAssertEqual(button.accessibilityFrame.height, 44, accuracy: 0.5)
            XCTAssertTrue(button.accessibilityActivate())
            XCTAssertEqual(pressed, 1)
            XCTAssertTrue(try accessibilityElement(named: "End, Dining Hall", in: window).accessibilityTraits.contains(.image))
        }
    }
    #endif
}
