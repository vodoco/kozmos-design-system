import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 280 (GAP-240): a marker that isn't a search result is a disc of 28
/// in its state's tone, a glyph of 16 in it and a ring of 2 of surface/0 round
/// it, its centre on the point and no shadow under it. Chosen, it is the
/// numbered pin. Its label says its state, and is heard as it is written.
///
/// Drawn by `DrawnPixels`, so these run on a Mac as well; the last two are
/// heard on the simulator.
final class KozmosLocationPinStatusTests: XCTestCase {
    typealias Pixel = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)

    /// What the web's recipe gives each state: its surface, and its glyph's ink.
    private static let looks: [(KozmosLocationPinStatus, surface: Color, ink: Color)] = [
        (.neutral, KozmosColors.semanticsEmotionNeutralSurface, KozmosColors.semanticsEmotionNeutralOnsurface),
        (.success, KozmosColors.semanticsEmotionSuccessSurface, KozmosColors.semanticsEmotionSuccessText),
        (.alert, KozmosColors.semanticsEmotionAlertSurface, KozmosColors.semanticsEmotionAlertOnsurface),
        (.danger, KozmosColors.semanticsEmotionDangerSurface, KozmosColors.semanticsEmotionDangerText),
    ]

    @MainActor private func draw<V: View>(_ view: V, in scheme: ColorScheme) throws -> DrawnPixels {
        try DrawnPixels.draw(view.environment(\.colorScheme, scheme), scale: 3)
    }

    private static let anything: (UInt8, UInt8, UInt8, UInt8) -> Bool = { _, _, _, a in a > 8 }

    /// 32 across in all: 28 of the tone, and the ring. Nothing is drawn
    /// outside it, so it casts no shadow.
    @MainActor func testADiscOf28InARingOf2InEachStatesColoursAndNoShadow() throws {
        for scheme in [ColorScheme.light, .dark] {
            let ring = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: scheme)
            for (status, surface, _) in Self.looks {
                let name = "\(scheme), \(status)"
                let tone = try DrawnPixels.resolved(surface, in: scheme)
                let pixels = try draw(KozmosLocationPin(label: "Beacon 12", status: status).padding(20), in: scheme)
                let box = try XCTUnwrap(pixels.boundingBox(where: Self.anything), "\(name): nothing drawn")
                XCTAssertEqual(box.width, 32, accuracy: 0.4, "\(name): the disc and its ring are not 32 wide")
                XCTAssertEqual(box.height, 32, accuracy: 0.4, "\(name): the disc and its ring are not 32 tall")
                XCTAssertTrue(same(pixels.pixel(at: CGPoint(x: box.minX + 1, y: box.midY)), ring), "\(name): the ring is not surface/0")
                XCTAssertTrue(same(pixels.pixel(at: CGPoint(x: box.minX + 3, y: box.midY)), tone), "\(name): the disc is not in its tone")
            }
        }
    }

    /// Each state's glyph is the web's, at 16, in its ink: as `KozmosIcon`'s
    /// artwork is drawn alone in that box.
    @MainActor func testEachStatesGlyphIsTheWebsAt16InItsInk() throws {
        let glyphs: [KozmosLocationPinStatus: KozmosPointrGlyph?] = [
            .neutral: .part("SkipForward"), .success: .named("check"), .alert: .part("CloudOff"), .danger: .part("SlashCircle01"),
        ]
        for scheme in [ColorScheme.light, .dark] {
            for (status, surface, ink) in Self.looks {
                let glyph = try XCTUnwrap(glyphs[status] ?? nil, "\(status): no artwork")
                let alone = ZStack {
                    Rectangle().fill(surface)
                    glyph.painted(size: 16).foregroundColor(ink).frame(width: 16, height: 16)
                }.frame(width: 18, height: 18)
                let pin = try draw(KozmosLocationPin(label: "Beacon 12", status: status), in: scheme)
                let middle = CGRect(x: pin.size.width / 2 - 9, y: pin.size.height / 2 - 9, width: 18, height: 18)
                let apart = try XCTUnwrap(pin.cropped(to: middle).largestDifference(from: try draw(alone, in: scheme)))
                XCTAssertLessThanOrEqual(apart, 6, "\(scheme), \(status): not its glyph at 16 in its ink")
            }
        }
    }

    /// The disc's centre is on the map's point, in either direction, where a
    /// result's pointer would be.
    @MainActor func testItsCentreIsOnThePointInEitherDirection() throws {
        let point = CGPoint(x: 50, y: 90)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let map = ZStack { KozmosLocationPin(label: "Beacon 12", status: .danger).kozmosLocationPinAt(point) }
                .frame(width: 160, height: 180).environment(\.layoutDirection, direction)
            let box = try XCTUnwrap(try draw(map, in: .light).boundingBox(where: Self.anything))
            XCTAssertEqual(box.midX, point.x, accuracy: 0.4, "\(direction)")
            XCTAssertEqual(box.midY, point.y, accuracy: 0.4, "\(direction)")
        }
    }

    /// Chosen, it is the numbered pin, or the pin with a dot; a place wins over
    /// its state. Each is drawn as that pin is without a state.
    @MainActor func testChosenItIsTheNumberedPinAndAPlaceWinsOverIt() throws {
        let pairs: [(String, KozmosLocationPin, KozmosLocationPin)] = [
            ("chosen, 12", KozmosLocationPin(label: "B", status: .success, number: 12, selected: true), KozmosLocationPin(number: 12, selected: true)),
            ("chosen", KozmosLocationPin(label: "B", status: .alert, selected: true), KozmosLocationPin(selected: true)),
            ("place", KozmosLocationPin(label: "B", status: .danger, place: true), KozmosLocationPin(place: true)),
        ]
        for scheme in [ColorScheme.light, .dark] {
            for (name, pin, plain) in pairs {
                let apart = try draw(pin, in: scheme).largestDifference(from: try draw(plain, in: scheme))
                XCTAssertLessThanOrEqual(try XCTUnwrap(apart, "\(scheme), \(name): another size"), 8, "\(scheme), \(name)")
            }
        }
        // At rest its number is not drawn.
        let apart = try draw(KozmosLocationPin(label: "B", status: .success, number: 12), in: .light)
            .largestDifference(from: try draw(KozmosLocationPin(label: "B", status: .success), in: .light))
        XCTAssertLessThanOrEqual(try XCTUnwrap(apart), 2, "a resting disc draws its number")
    }

    /// Disabled, it is in the greys every pin takes, and keeps its glyph.
    @MainActor func testDisabledItIsGreyAndKeepsItsGlyph() throws {
        for scheme in [ColorScheme.light, .dark] {
            let edge = try DrawnPixels.resolved(KozmosDisabledLook.edge, in: scheme)
            let fill = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            let ink = try DrawnPixels.resolved(KozmosDisabledLook.ink, in: scheme)
            let pixels = try draw(KozmosLocationPin(label: "B", status: .success, isDisabled: true).padding(20), in: scheme)
            let box = try XCTUnwrap(pixels.boundingBox(where: Self.anything))
            XCTAssertTrue(same(pixels.pixel(at: CGPoint(x: box.minX + 1, y: box.midY)), edge), "\(scheme): its ring is not the pale edge")
            XCTAssertTrue(same(pixels.pixel(at: CGPoint(x: box.minX + 3, y: box.midY)), fill), "\(scheme): its disc is not background/0")
            XCTAssertGreaterThan(pixels.count(in: box, where: DrawnPixels.matches(ink)), 60, "\(scheme): no grey check")
        }
    }

    /// An icon of the app's is drawn at 16 in the tone's ink, whatever size it
    /// was given, in place of the tone's glyph.
    @MainActor func testAnIconStandsInForTheGlyphAt16InItsInk() throws {
        for scheme in [ColorScheme.light, .dark] {
            let ink = try DrawnPixels.resolved(KozmosColors.semanticsEmotionNeutralOnsurface, in: scheme)
            let drawn = try [KozmosIconSize.sm, .xl].map { size in
                try draw(KozmosLocationPin(label: "Beacon 12, left to the electrician", status: .neutral) {
                    KozmosIcon("marker-pin-01", size: size)
                }, in: scheme)
            }
            XCTAssertLessThanOrEqual(try XCTUnwrap(drawn[0].largestDifference(from: drawn[1])), 2, "\(scheme): its own size shows")
            let whole = CGRect(origin: .zero, size: drawn[0].size)
            XCTAssertGreaterThan(drawn[0].count(in: whole, where: DrawnPixels.matches(ink)), 60, "\(scheme): not in the tone's ink")
            let plain = try draw(KozmosLocationPin(label: "B", status: .neutral), in: scheme)
            XCTAssertGreaterThan(try XCTUnwrap(drawn[0].largestDifference(from: plain)), 100, "\(scheme): the tone's own glyph is drawn")
        }
    }

    /// The words beside it are level with its middle and 4 from it, as beside
    /// any pin, and it grows no more with the text than a pin does.
    @MainActor func testItsNameStandsBesideItAndItKeepsItsSizeAtTwiceTheText() throws {
        let canvas: (KozmosLocationPin, DynamicTypeSize) throws -> DrawnPixels = { pin, text in
            try self.draw(ZStack { pin.kozmosLocationPinAt(CGPoint(x: 60, y: 60)) }
                .frame(width: 260, height: 120).dynamicTypeSize(text), in: .light)
        }
        let named = KozmosLocationPin(label: "B", status: .danger, externalLabel: "Beacon 14", labelPlacement: .right)
        let isWord: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, a in a > 200 && r < 90 && g < 90 && b < 90 }
        for text in [DynamicTypeSize.large, .accessibility3] {
            let pixels = try canvas(named, text)
            let words = try XCTUnwrap(pixels.boundingBox(where: isWord), "\(text): no words")
            // The first letter stands a little inside its own room.
            XCTAssertEqual(words.minX, 60 + 16 + 5, accuracy: 1.5, "\(text): the words are not 4 from the disc")
            XCTAssertEqual(words.midY, 60, accuracy: 2, "\(text): the words are not level with the disc")
            let alone = try canvas(KozmosLocationPin(label: "B", status: .danger), text)
            let disc = CGRect(x: 44, y: 44, width: 32, height: 32)
            XCTAssertLessThanOrEqual(try XCTUnwrap(pixels.cropped(to: disc).largestDifference(from: alone.cropped(to: disc))), 8, "\(text)")
            XCTAssertEqual(try XCTUnwrap(alone.boundingBox(where: Self.anything)).width, 32, accuracy: 0.4, "\(text): the disc grew")
        }
    }

    func testAnalyticsAndKindsTellAStateApart() {
        XCTAssertEqual(KozmosLocationPin(label: "B", status: .success).kind, .status)
        XCTAssertEqual("\(KozmosLocationPin(label: "B", status: .success).kind)", "status", "the kind React sends")
        XCTAssertEqual(KozmosLocationPin(label: "B", status: .success, selected: true).kind, .result)
        XCTAssertEqual(KozmosLocationPin(label: "B", status: .success, place: true).kind, .place)
        XCTAssertEqual(KozmosLocationPin(label: "Beacon 12, installed", status: .success).accessibilityDescription, "Beacon 12, installed")
    }

    private func same(_ p: Pixel, _ q: Pixel) -> Bool { DrawnPixels.matches(q, tolerance: 4)(p.r, p.g, p.b, p.a) }

    #if os(iOS)
    /// One element, named by its label; a button of 44 with an action, and an
    /// image without.
    @MainActor func testItIsOneElementNamedByItsLabelAndPressedOver44() async throws {
        var pressed = 0
        let pins = VStack(spacing: 8) {
            KozmosLocationPin(label: "Beacon 12, installed", status: .success) { pressed += 1 }
            KozmosLocationPin(label: "Beacon 13, skipped", status: .neutral)
        }
        try await inspectAccessibility(pins) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["Beacon 12, installed", "Beacon 13, skipped"])
            let button = try accessibilityElement(named: "Beacon 12, installed", in: window)
            XCTAssertTrue(button.accessibilityTraits.contains(.button))
            XCTAssertEqual(button.accessibilityFrame.width, 44, accuracy: 0.5)
            XCTAssertEqual(button.accessibilityFrame.height, 44, accuracy: 0.5)
            XCTAssertTrue(button.accessibilityActivate())
            XCTAssertEqual(pressed, 1)
            XCTAssertTrue(try accessibilityElement(named: "Beacon 13, skipped", in: window).accessibilityTraits.contains(.image))
        }
    }
    #endif
}
