import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 282 (GAP-242): a reading in a Tag, Progress's own bar in the
/// tone's text colour and a muted line, 8 apart from the leading edge; and one
/// element that says one sentence.
///
/// Drawn by `DrawnPixels`, so these run on a Mac as well; the last is heard on
/// the simulator.
final class KozmosSignalMeterTests: XCTestCase {
    private static let tones: [KozmosEmotion] = [.neutral, .themed, .success, .danger, .informative, .alert]

    @MainActor private func draw<V: View>(_ view: V, in scheme: ColorScheme = .light, _ direction: LayoutDirection = .leftToRight,
                                          text: DynamicTypeSize = .large) throws -> DrawnPixels {
        try DrawnPixels.draw(view.frame(width: 320).environment(\.layoutDirection, direction)
            .dynamicTypeSize(text).environment(\.colorScheme, scheme), scale: 2)
    }

    private static func meter(_ value: Double = 75, tone: KozmosEmotion? = .success, reading: String? = nil,
                              description: String? = nil) -> KozmosSignalMeter {
        KozmosSignalMeter(label: "Signal strength", value: value, tone: tone, reading: reading, description: description)
    }

    /// The bar alone is 8 tall and its room wide, filled from its start to its
    /// value in the tone's text colour, or the theme's without one.
    @MainActor func testTheBarIsProgresssInTheTonesTextColourInLightAndDark() throws {
        for scheme in [ColorScheme.light, .dark] {
            let track = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground200, in: scheme)
            for tone in Self.tones.map(Optional.some) + [nil] {
                let name = "\(scheme), \(tone.map { "\($0)" } ?? "none")"
                let ink = try DrawnPixels.resolved(tone?.text ?? KozmosColors.primitivesColorsTheme600, in: scheme)
                let bar = try draw(Self.meter(tone: tone), in: scheme)
                XCTAssertEqual(bar.size.height, 8, accuracy: 0.5, "\(name): the bar is not 8 tall")
                let whole = CGRect(origin: .zero, size: bar.size)
                let fill = try XCTUnwrap(bar.boundingBox(in: whole, where: DrawnPixels.matches(ink, tolerance: 6)), "\(name): no fill")
                XCTAssertEqual(fill.minX, 0, accuracy: 1, name)
                XCTAssertEqual(fill.maxX, 240, accuracy: 1, "\(name): 75 of 320 is not filled to 240")
                let p = bar.pixel(at: CGPoint(x: 290, y: 4))
                XCTAssertTrue(DrawnPixels.matches(track, tolerance: 4)(p.r, p.g, p.b, p.a), "\(name): the track is not background/200")
            }
        }
    }

    /// Right to left it fills from the right.
    @MainActor func testRightToLeftItFillsFromTheRight() throws {
        let ink = try DrawnPixels.resolved(KozmosColors.semanticsEmotionSuccessText, in: .light)
        let bar = try draw(Self.meter(25), in: .light, .rightToLeft)
        let fill = try XCTUnwrap(bar.boundingBox(where: DrawnPixels.matches(ink, tolerance: 6)))
        XCTAssertEqual(fill.minX, 240, accuracy: 1)
        XCTAssertEqual(fill.maxX, 320, accuracy: 1)
    }

    /// The reading is drawn in its own order, "−58 dBm" and never "dBm 58−".
    /// SwiftUI's text follows its own words unless the app asks for the
    /// layout's direction, which it can since iOS 26.
    @MainActor func testRightToLeftTheReadingKeepsItsOwnDirection() throws {
        let tag = CGRect(x: 0, y: 0, width: 320, height: 24)
        for scheme in [ColorScheme.light, .dark] {
            let ink = DrawnPixels.matches(try DrawnPixels.resolved(KozmosEmotion.success.onSurface, in: scheme), tolerance: 40)
            for byLayout in [false, true] {
                let name = "\(scheme), \(byLayout ? "by the layout" : "as it is")"
                let drawn = try draw(Self.meter(reading: "−58 dBm").modifier(LayoutDirected(on: byLayout)), in: scheme, .rightToLeft)
                let words = try XCTUnwrap(drawn.boundingBox(in: tag, where: ink), "\(name): no reading")
                XCTAssertGreaterThan(words.minX, 200, "\(name): the Tag is not at the right")
                // The minus is first and a stroke; a "d" is as tall as the words.
                let first = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: words.minX, y: words.minY, width: 4, height: words.height), where: ink))
                XCTAssertLessThan(first.height, words.height / 2, "\(name): the reading is turned round")
            }
        }
    }

    private struct LayoutDirected: ViewModifier {
        let on: Bool
        @ViewBuilder func body(content: Content) -> some View {
            if on, #available(iOS 26.0, macOS 26.0, *) { content.writingDirection(strategy: .layoutBased) } else { content }
        }
    }

    /// A value out of range is the nearer end, and what isn't a number is none.
    @MainActor func testAValueOutOfRangeIsTheNearerEnd() throws {
        for (value, fraction) in [(-20.0, 0.0), (0, 0), (41, 0.41), (100, 1), (250, 1), (.infinity, 1), (-.infinity, 0), (.nan, 0)] {
            XCTAssertEqual(Self.meter(value).fraction, fraction, accuracy: 0.0001, "\(value)")
        }
        let ink = try DrawnPixels.resolved(KozmosColors.semanticsEmotionSuccessText, in: .light)
        XCTAssertNil(try draw(Self.meter(0)).boundingBox(where: DrawnPixels.matches(ink, tolerance: 6)), "an empty bar has a fill")
    }

    /// The Tag, 8, the bar, 8 and the words, each from the leading edge, as
    /// each is drawn alone; at twice the text both grow and nothing is cut.
    @MainActor func testTheReadingTheBarAndTheWordsAreEightApartFromTheStart() throws {
        let words = "Strong · about 2 m away. The bar fills as you move closer."
        for scheme in [ColorScheme.light, .dark] {
            for text in [DynamicTypeSize.large, .accessibility3] {
                let name = "\(scheme), \(text)"
                let all = try draw(Self.meter(reading: "−58 dBm", description: words), in: scheme, text: text)
                let parts = try [
                    draw(HStack { KozmosTag("−58 dBm", variant: .secondary, emotion: .success); Spacer(minLength: 0) }, in: scheme, text: text),
                    draw(Self.meter(), in: scheme, text: text),
                    draw(HStack { KozmosText(words, style: .subheadline, tone: .muted).fixedSize(horizontal: false, vertical: true); Spacer(minLength: 0) },
                         in: scheme, text: text),
                ]
                XCTAssertEqual(all.size.height, parts.map(\.size.height).reduce(16, +), accuracy: 1, "\(name): not its parts and 8 twice")
                var top: CGFloat = 0
                for (index, part) in parts.enumerated() {
                    let apart = all.cropped(to: CGRect(x: 0, y: top, width: 320, height: part.size.height)).largestDifference(from: part)
                    XCTAssertLessThanOrEqual(try XCTUnwrap(apart, "\(name), part \(index): another size"), 8, "\(name), part \(index)")
                    top += part.size.height + 8
                }
            }
        }
    }

    /// Progress's bar and this one's, as long as the web's, and none where motion is reduced.
    func testTheBarMovesInProgresssTimeAndNotWithMotionReduced() {
        XCTAssertEqual(KozmosValueBar.motion(reduced: false), KozmosMotion.quick)
        XCTAssertNil(KozmosValueBar.motion(reduced: true))
    }

    func testItsSentenceIsTheAppsWordsThenTheDescriptionTheReadingOrAPercentage() {
        func said(_ valueText: String?, _ description: String?, _ reading: String?) -> String {
            KozmosSignalMeter(label: "S", value: 78, reading: reading, description: description, valueText: valueText).spokenValue
        }
        XCTAssertEqual(said("strong, about 2 metres", "Strong · about 2 m away", "−58 dBm"), "strong, about 2 metres")
        XCTAssertEqual(said(nil, "Strong · about 2 m away", "−58 dBm"), "Strong · about 2 m away")
        XCTAssertEqual(said(nil, nil, "−58 dBm"), "−58 dBm")
        XCTAssertTrue(said(nil, nil, nil).contains("78"))
    }

    #if os(iOS)
    /// One element, not the Tag, the bar and the line apart, and not live.
    @MainActor func testVoiceOverFindsOneElementThatIsNotLive() async throws {
        let meter = KozmosSignalMeter(label: "Signal strength", value: 78, tone: .success, reading: "−58 dBm",
                                      description: "Strong · about 2 m away", valueText: "strong, about 2 metres")
        try await inspectAccessibility(meter) { window in
            let found = accessibilityElements(window)
            XCTAssertEqual(found.map { $0.accessibilityLabel ?? "" }, ["Signal strength"])
            XCTAssertEqual(found.first?.accessibilityValue, "strong, about 2 metres")
            XCTAssertFalse(found.first?.accessibilityTraits.contains(.updatesFrequently) ?? true)
        }
        // The reading is said as the app wrote it, without the marks that keep
        // its direction.
        try await inspectAccessibility(Self.meter(reading: "−58 dBm")) { window in
            XCTAssertEqual(accessibilityElements(window).first?.accessibilityValue.map { Array($0.unicodeScalars) }, Array("−58 dBm".unicodeScalars))
        }
    }
    #endif
}
