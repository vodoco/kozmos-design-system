#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// GAP-246: what is drawn over a camera while a person takes a photo. Its
/// frame is the scanner's, which `KozmosScannerViewfinderTests` draws; here are
/// its square and its shutter.
final class KozmosCameraViewfinderTests: XCTestCase {
    private func camera(busy: Bool = false, onShutter: @escaping () -> Void = {}) -> KozmosCameraViewfinder<Color> {
        KozmosCameraViewfinder(title: "Photo of the beacon", closeLabel: "Close the camera", frameLabel: "Keep the beacon inside the square",
                               hint: "Frame the beacon with its label in view.", shutterLabel: busy ? "Taking the photo" : "Take the photo",
                               busy: busy, onShutter: onShutter, onClose: {}) { Color(red: 0, green: 0, blue: 1) }
    }

    @MainActor private func draw<V: View>(_ view: V, _ scheme: ColorScheme = .light, size: CGSize = CGSize(width: 390, height: 844),
                                          _ direction: LayoutDirection = .leftToRight, text: DynamicTypeSize = .large) async throws -> RenderedPixels {
        try await RenderedPixels.render(view.environment(\.layoutDirection, direction).dynamicTypeSize(text)
            .environment(\.kozmosDesignConfig, KozmosDesignConfig(reduceMotion: true)).environment(\.colorScheme, scheme), size: size)
    }

    private static func white(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r > 235 && g > 235 && b > 235 }
    private static func clear(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r < 20 && g < 20 && b > 235 }

    /// A square of 326, its centre where the web's is, and a shutter of 72 in
    /// the middle under the card, 8 over its words, in both themes and both
    /// directions.
    @MainActor func testTheSquareIs326AndTheShutterIs72UnderTheCard() async throws {
        for scheme in [ColorScheme.light, .dark] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let name = "\(scheme), \(direction)", pixels = try await draw(camera(), scheme, direction)
                let hole = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 20, y: 150, width: 350, height: 400), where: Self.clear), "\(name): no square")
                XCTAssertEqual(hole.width, 326, accuracy: 0.7, name)
                XCTAssertEqual(hole.midY, 16 + 161.8 + 16 + 166, accuracy: 0.7, name)
                // 844, less 16, the words' line of 20 and 8.
                let foot = CGRect(x: 150, y: 722, width: 90, height: 79)
                let ring = try XCTUnwrap(pixels.boundingBox(in: foot, where: Self.white), "\(name): no shutter")
                XCTAssertEqual(ring.width, 72, accuracy: 0.7, name)
                XCTAssertEqual(ring.midX, 195, accuracy: 0.4, name)
                XCTAssertEqual(ring.maxY, 800, accuracy: 0.7, "\(name): not 8 over its words")
                // The ring is 4 and the disc 56: 4 of the picture between them.
                let row = CGRect(x: ring.minX, y: ring.midY - 1, width: 72, height: 2)
                XCTAssertEqual(pixels.count(in: row, where: Self.white), Int(64 * pixels.scale * 2 * pixels.scale), accuracy: 30, name)
            }
        }
    }

    /// On a phone on its side the square is as tall as there is room for, and
    /// the shutter stands under the card beside it, whole (GAP-655).
    @MainActor func testOnAPhonesSideTheShutterStandsBesideTheSquare() async throws {
        let size = CGSize(width: 740, height: 360), pixels = try await draw(camera(), size: size)
        let hole = try XCTUnwrap(pixels.boundingBox(in: CGRect(origin: .zero, size: size), where: Self.clear), "no square")
        XCTAssertEqual(hole.width, 310, accuracy: 0.7)
        XCTAssertEqual(hole.midX, 370, accuracy: 0.7)
        try await inspectAccessibility(camera().chrome.column(room: 328, beside: true).frame(width: 708)) { window in
            let frames = accessibilityElements(window).map(\.accessibilityFrame)
            XCTAssertEqual(frames.count, 5)
            let (square, hint, shutter) = (frames[2], frames[3], frames[4])
            XCTAssertEqual(shutter.size, CGSize(width: 72, height: 72))
            XCTAssertGreaterThanOrEqual(hint.minX, square.maxX + 19)
            XCTAssertEqual(shutter.midX, square.maxX + 19 + 90, accuracy: 0.7, "not in the middle of its column")
            XCTAssertLessThanOrEqual(hint.maxY, shutter.minY)
            XCTAssertLessThanOrEqual(frames[1].maxX, square.minX - 19 + 0.5, "the title meets the square")
        }
    }

    /// Taking the picture: an arc of 32 on the disc, in the scrim's colour.
    @MainActor func testBusyItTurnsAnArcOnTheDisc() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let disc = CGRect(x: 177, y: 746, width: 36, height: 36), ink: (UInt8, UInt8, UInt8) -> Bool = { r, _, _ in r < 190 }
            let idle = try await draw(camera(), scheme).count(in: disc, where: ink)
            XCTAssertEqual(idle, 0, "\(scheme)")
            let busy = try await draw(camera(busy: true), scheme)
            let arc = try XCTUnwrap(busy.boundingBox(in: disc, where: ink), "\(scheme): no arc")
            XCTAssertEqual(arc.width, 32 * 20 / 24, accuracy: 1, "\(scheme): not an arc of 32")
            XCTAssertEqual(arc.midX, 195, accuracy: 0.7, "\(scheme)")
        }
    }

    /// On a small phone at twice the text, the square gives way and the parts
    /// under it stand one under another, the shutter whole.
    @MainActor func testAtTheLargestTextTheSquareGivesWayAndTheShutterIsWhole() async throws {
        let small = CGSize(width: 320, height: 568)
        for scheme in [ColorScheme.light, .dark] {
            let pixels = try await draw(camera(), scheme, size: small, text: .accessibility3)
            let hole = try XCTUnwrap(pixels.boundingBox(in: CGRect(origin: .zero, size: small), where: Self.clear), "\(scheme): no square")
            XCTAssertEqual(hole.width, 90, accuracy: 0.7, "\(scheme)")
        }
        let column = camera().chrome.column(room: 536).frame(width: 288).dynamicTypeSize(.accessibility3)
        try await inspectAccessibility(column) { window in
            let frames = accessibilityElements(window).map(\.accessibilityFrame)
            XCTAssertEqual(frames.count, 5)
            XCTAssertEqual(frames.last?.size, CGSize(width: 72, height: 72))
            for (above, below) in zip(frames.dropFirst(), frames.dropFirst(2)) { XCTAssertLessThanOrEqual(above.maxY, below.minY + 0.5, "two parts meet: \(frames)") }
        }
    }

    /// One button named by its words, which are not read again. Busy, it is
    /// read as dimmed and hears no press.
    @MainActor func testTheShutterIsOneButtonAndBusyItHearsNoPress() async throws {
        var pressed = 0
        let sent = SentEvents()
        let tells = camera(onShutter: { pressed += 1 }).chrome.column(room: 700)
            .environment(\.kozmosAnalytics, sent.tracker)
        try await inspectAccessibility(tells) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel),
                           ["Close the camera", "Photo of the beacon", "Keep the beacon inside the square", "Frame the beacon with its label in view.", "Take the photo"])
            XCTAssertEqual(accessibilityHeadings(window), ["Photo of the beacon h1"])
            let shutter = try accessibilityElement(named: "Take the photo", in: window)
            XCTAssertTrue(shutter.accessibilityTraits.contains(.button))
            XCTAssertFalse(shutter.accessibilityTraits.contains(.notEnabled))
            XCTAssertTrue(shutter.accessibilityActivate())
            XCTAssertEqual(pressed, 1)
            XCTAssertEqual(sent.take(), [SentEvents.button("ghost")])
        }
        try await inspectAccessibility(camera(busy: true, onShutter: { pressed += 1 }).chrome.column(room: 700)) { window in
            XCTAssertEqual(accessibilityElements(window).count, 5, "the arc is read")
            let shutter = try accessibilityElement(named: "Taking the photo", in: window)
            XCTAssertTrue(shutter.accessibilityTraits.contains(.notEnabled))
            _ = shutter.accessibilityActivate()
            XCTAssertEqual(pressed, 1)
        }
        camera(busy: true, onShutter: { pressed += 1 }).chrome.shutter.press()
        XCTAssertEqual(pressed, 1, "a second press was heard")
    }
}
#endif
