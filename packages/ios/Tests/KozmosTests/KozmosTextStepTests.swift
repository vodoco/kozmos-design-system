#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// Decision 300: a text is the same size on the web, on iPhone and on Android,
/// and still grows with the reader's text size. `kozmosFont` gives a text a
/// step's size, weight and line together; `KozmosTypography`'s fonts give an
/// app the same sizes. Each is measured as drawn.
final class KozmosTextStepTests: XCTestCase {
    /// The room a view takes on a 390pt-wide screen.
    @MainActor private func height<V: View>(_ view: V, at size: DynamicTypeSize = .large) -> CGFloat {
        let host = UIHostingController(rootView: view.environment(\.dynamicTypeSize, size))
        return host.sizeThatFits(in: CGSize(width: 390, height: 10_000)).height
    }

    @MainActor private func drawn<V: View>(_ view: V, at size: DynamicTypeSize = .large) throws -> DrawnText {
        try XCTUnwrap(DrawnTexts.read(view, width: 700, at: size).first)
    }

    /// Kozmos's own steps, SwiftUI's own fonts beside them.
    private static let scale: [KozmosTextStep] = [
        .tiny, .caption, .small, .body, .large, .title, .heading3, .heading2, .heading1, .display,
    ]

    /// The sizes and lines the web's steps have, written out once more: a
    /// changed step is a changed look on every screen.
    func testTheScaleIsTheWebs() {
        XCTAssertEqual(Self.scale.map { "\(Int($0.size))/\(Int($0.line))" },
                       ["11/14", "12/16", "14/20", "16/24", "18/28", "20/28", "24/32", "30/36", "36/40", "48/54"])
        XCTAssertEqual(Set(KozmosTextStep.all.map(\.name)).count, KozmosTextStep.all.count, "a step's name is used twice")
    }

    /// Every step draws its own size and weight, and one line takes the room
    /// the step's line gives.
    @MainActor func testEveryStepDrawsItsSizeItsWeightAndItsLine() throws {
        for step in KozmosTextStep.all {
            for (weight, number) in [(Font.Weight.regular, 400), (.medium, 500), (.semibold, 600), (.bold, 700)] {
                let text = try drawn(Text("Gate 12").kozmosFont(step, weight: weight))
                XCTAssertEqual(text.size, step.size, accuracy: 0.01, step.name)
                XCTAssertEqual(text.weight, number, step.name)
            }
            XCTAssertEqual(height(Text("Gate 12").kozmosFont(step)), step.line, accuracy: 0.34, "\(step.name)'s box")
        }
    }

    /// A box as tall as the line is for a text on its own. `lineBox: false`
    /// leaves the font's own, for a text in a frame that gives the height.
    @MainActor func testWithoutItsLineBoxATextIsAsTallAsTheFont() {
        XCTAssertEqual(height(Text("Gate 12").kozmosFont(.small, lineBox: false)), height(Text("Gate 12").font(.system(size: 14))), accuracy: 0.01)
        XCTAssertEqual(height(Text("Gate\nGate").kozmosFont(.small, lineBox: false)), 20 + 17, accuracy: 0.34)
    }

    /// A box stays the step's line in a script whose letters come from another
    /// font, and with an emoji in it.
    @MainActor func testTheBoxIsTheSameInEveryScript() {
        for words in ["بوابة السفر", "登机口十二", "ประตูขึ้นเครื่อง", "שער 12", "Gate بوابة 登", "Gate 😀"] {
            XCTAssertEqual(height(Text(words).kozmosFont(.small)), 20, accuracy: 0.34, words)
            XCTAssertEqual(height(Text("\(words)\n\(words)").kozmosFont(.small)), 40, accuracy: 0.34, words)
        }
    }

    /// Bold Text, the reader's setting, makes every weight as much heavier as
    /// it makes the system font's own.
    @MainActor func testBoldTextMakesAStepHeavier() async throws {
        for size in [DynamicTypeSize.large, .accessibility3] {
            for weight in [Font.Weight.regular, .medium, .semibold, .bold] {
                let step = Text("Gate 12").kozmosFont(.small, weight: weight, lineBox: false)
                let own = Text("Gate 12").font(.system(size: KozmosTextStep.small.size(at: size), weight: weight))
                try await assertSamePixels(step.environment(\.legibilityWeight, .bold), own.environment(\.legibilityWeight, .bold), "\(weight) at \(size)", at: size)
                let plain = try await pixels(step, at: size), bold = try await pixels(step.environment(\.legibilityWeight, .bold), at: size)
                XCTAssertGreaterThan(try XCTUnwrap(plain.differingPixels(from: bold)), 50, "\(weight) at \(size) is no heavier")
            }
        }
    }

    /// A step draws the system font to the pixel, in every weight and script
    /// and with digits of one width.
    @MainActor func testAStepDrawsTheSystemFont() async throws {
        for size in [DynamicTypeSize.large, .accessibility5] {
            for step in [KozmosTextStep.tiny, .small, .body, .heading3] {
                for weight in [Font.Weight.regular, .medium, .semibold, .bold] {
                    let own = Font.system(size: step.size(at: size), weight: weight), words = "12:01 بوابة 登机"
                    try await assertSamePixels(Text(words).kozmosFont(step, weight: weight, lineBox: false), Text(words).font(own), "\(step.name) \(weight)", at: size)
                    try await assertSamePixels(Text("12:01").monospacedDigit().kozmosFont(step, weight: weight, lineBox: false),
                                               Text("12:01").monospacedDigit().font(own), "\(step.name) \(weight) digits", at: size)
                }
            }
        }
    }

    /// A word too long for its line is broken with a hyphen, as Apple's text
    /// styles break it, at every text size.
    @MainActor func testAWordTooLongForItsLineIsHyphenated() throws {
        for size in DynamicTypeSize.allCases {
            for step in [KozmosTextStep.caption, .small, .body] {
                let width = step.size(at: size) * 2.8
                let own = DrawnTexts.read(Text("Accessible navigation").font(.body).frame(width: KozmosTextStep(.body).size(at: size) * 2.8), at: size)
                XCTAssertTrue(own.contains { $0.words.contains("-") }, "Apple's own style at \(size)")
                let text = DrawnTexts.read(Text("Accessible navigation").kozmosFont(step).frame(width: width), at: size)
                XCTAssertTrue(text.contains { $0.words.contains("-") }, "\(step.name) at \(size): \(text)")
            }
        }
    }

    /// In exactly the room it asked for, as in a cell measured first, a text
    /// is whole: two of them together, at every text size, whatever their steps.
    @MainActor func testATextInTheRoomItAskedForIsNotCut() {
        let words = "Try again in a moment, or ask at the desk"
        let pairs: [(KozmosTextStep, KozmosTextStep)] = [
            (.bodyTight, .small), (.smallTight, .caption), (.resultName, .body), (.largeTight, .small), (.overlayTitle, .relaxed), (.heading1, .body),
        ]
        for size in DynamicTypeSize.allCases {
            for (title, under) in pairs {
                for width in [120, 200, 317, 386] as [CGFloat] {
                    let view = VStack(alignment: .leading, spacing: 4) {
                        Text(words).kozmosFont(title, weight: .semibold)
                        Text(words).kozmosFont(under)
                    }.frame(width: width, alignment: .leading)
                    let texts = DrawnTexts.read(view.frame(height: height(view, at: size)), width: width, height: 3_000, at: size, settle: 0)
                    XCTAssertEqual(texts.count, 2, "\(title.name) over \(under.name) in \(width) at \(size)")
                    XCTAssertFalse(texts.contains { $0.words.contains("…") }, "\(title.name) over \(under.name) in \(width) at \(size): \(texts)")
                }
            }
        }
    }

    /// Texts of two sizes in a row still stand on one baseline.
    @MainActor func testARowStandsOnTheWordsBaseline() throws {
        for size in [DynamicTypeSize.large, .accessibility3] {
            let texts = DrawnTexts.read(HStack(alignment: .firstTextBaseline) {
                Text("6 min").kozmosFont(.titleTight, weight: .semibold)
                Text("420 m").kozmosFont(.small)
                Text("late").font(.caption)
            }, width: 700, at: size)
            XCTAssertEqual(texts.count, 3)
            let first = try XCTUnwrap(texts.first?.baselines.first)
            for text in texts { XCTAssertEqual(try XCTUnwrap(text.baselines.first), first, accuracy: 0.4, "\(text) at \(size)") }
        }
    }

    // MARK: Growing

    /// A step grows as Apple's styles on either side of it: where Apple has
    /// the size, it is Apple's at every text size.
    @MainActor func testAStepOfApplesSizeIsApplesAtEveryTextSize() throws {
        let same: [(KozmosTextStep, Font)] = [(.tiny, .caption2), (.caption, .caption), (.placeChip, .footnote), (.route, .subheadline), (.body, .callout), (.title, .title3)]
        for size in DynamicTypeSize.allCases {
            for (step, font) in same {
                XCTAssertEqual(try drawn(Text("Gate").kozmosFont(step), at: size).size, try drawn(Text("Gate").font(font), at: size).size,
                               accuracy: 0.01, "\(step.name) at \(size)")
            }
        }
    }

    /// The one most of Kozmos's text is: 14, between Apple's 13 and 15 at
    /// every text size, on lines as far apart as the subheadline's.
    @MainActor func testFourteenGrowsBetweenApplesThirteenAndFifteen() throws {
        for size in DynamicTypeSize.allCases {
            let text = try drawn(Text("Gate\nGate").kozmosFont(.small), at: size)
            let above = try drawn(Text("Gate\nGate").font(.subheadline), at: size)
            let below = try drawn(Text("Gate").font(.footnote), at: size)
            XCTAssertGreaterThanOrEqual(text.size, below.size - 0.01, "\(size)")
            XCTAssertLessThanOrEqual(text.size, above.size + 0.01, "\(size)")
            XCTAssertEqual(try XCTUnwrap(text.pitch), try XCTUnwrap(above.pitch), accuracy: 0.4, "\(size)")
        }
        XCTAssertEqual(try drawn(Text("Gate").kozmosFont(.small), at: .accessibility5).size, 46.5, accuracy: 0.01)
    }

    /// Nothing smaller ever outgrows something larger, none stays as it is, and
    /// the lines never run into each other.
    @MainActor func testStepsKeepTheirOrderAndTheirLinesAtEveryTextSize() throws {
        let steps = KozmosTextStep.all.sorted { $0.size < $1.size }
        for size in DynamicTypeSize.allCases {
            let sizes = steps.map { $0.size(at: size) }
            XCTAssertEqual(sizes, sizes.sorted(), "\(size)")
            for step in steps {
                let text = try drawn(Text("Gate\nGate").kozmosFont(step), at: size)
                XCTAssertEqual(text.size, step.size(at: size), accuracy: 0.01, "\(step.name) at \(size)")
                // Apple's styles set their lines up to 4 % closer than the
                // font's own at the largest settings, and so do these.
                XCTAssertGreaterThanOrEqual(try XCTUnwrap(text.pitch), KozmosTypography.ownLine(at: text.size) * 0.96, "\(step.name)'s lines at \(size)")
            }
        }
        for step in steps {
            XCTAssertGreaterThan(step.size(at: .accessibility5), step.size * 1.7, step.name)
        }
    }

    // MARK: The fonts an app uses

    /// The size each public style draws at the default text size.
    @MainActor func testThePublicStylesDrawKozmossSizes() throws {
        let styles: [(String, Font, CGFloat, Int)] = [
            ("largeTitle", KozmosTypography.font(.largeTitle), 36, 400), ("title", KozmosTypography.font(.title), 30, 400),
            ("title2", KozmosTypography.title2, 24, 400), ("title3", KozmosTypography.title3, 20, 400),
            ("headline", KozmosTypography.headline, 16, 600), ("body", KozmosTypography.body, 16, 400),
            ("callout", KozmosTypography.font(.callout), 16, 400), ("subheadline", KozmosTypography.subheadline, 14, 400),
            ("footnote", KozmosTypography.footnote, 13, 400), ("caption", KozmosTypography.caption, 12, 400),
            ("caption2", KozmosTypography.caption2, 11, 400),
        ]
        for (name, font, size, weight) in styles {
            let text = try drawn(Text("Gate").font(font))
            XCTAssertEqual(text.size, size, accuracy: 0.01, name)
            XCTAssertEqual(text.weight, weight, name)
            XCTAssertGreaterThan(try drawn(Text("Gate").font(font), at: .accessibility3).size, size * 1.4, "\(name) grows")
        }
    }

    /// `Font.custom` with the system font's own name draws the system font, to
    /// the pixel, in every weight and script and with digits of one width.
    @MainActor func testTheSystemFontByItsNameDrawsTheSystemFont() async throws {
        XCTAssertNotNil(KozmosTypography.systemFamily)
        let words = "Gate 12, 0:11 بوابة 登机口"
        for (style, size) in [(Font.TextStyle.subheadline, CGFloat(14)), (.body, 16), (.title2, 24), (.title, 30), (.largeTitle, 36)] {
            for weight in [Font.Weight.regular, .medium, .semibold, .bold] {
                for digits in [false, true] {
                    let named = KozmosTypography.font(style).weight(weight), own = Font.system(size: size, weight: weight)
                    try await assertSamePixels(Text(words).font(digits ? named.monospacedDigit() : named),
                                               Text(words).font(digits ? own.monospacedDigit() : own), "\(style) \(weight) digits \(digits)")
                }
            }
            try await assertSamePixels(Text(words).font(KozmosTypography.mono(style)),
                                       Text(words).font(.system(size: size, design: .monospaced)), "mono \(style)")
        }
    }

    /// The comparison above sees a point of size and a step of weight.
    @MainActor func testThePixelComparisonSeesADifference() async throws {
        let own = try await pixels(Text("Gate 12").font(.system(size: 14)))
        for other in [Font.system(size: 15), .system(size: 14, weight: .medium), .subheadline] {
            let rendered = try await pixels(Text("Gate 12").font(other))
            XCTAssertGreaterThan(try XCTUnwrap(rendered.differingPixels(from: own)), 50)
        }
    }

    /// Where the system font would not answer to its name, a style is Apple's.
    @MainActor func testWithoutAFamilyNameAStyleIsApples() throws {
        XCTAssertEqual(KozmosTypography.font(.subheadline, family: nil, design: .default), .system(.subheadline, design: .default))
        XCTAssertEqual(try drawn(Text("Gate").font(KozmosTypography.font(.subheadline, family: nil, design: .default))).size, 15, accuracy: 0.01)
    }

    @MainActor private func pixels<V: View>(_ view: V, at size: DynamicTypeSize = .large) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            view.lineLimit(1).foregroundColor(.black).environment(\.dynamicTypeSize, size).frame(maxWidth: .infinity, maxHeight: .infinity).background(Color.white),
            size: CGSize(width: 700, height: 100))
    }

    @MainActor private func assertSamePixels<A: View, B: View>(_ a: A, _ b: B, _ message: String, at size: DynamicTypeSize = .large) async throws {
        let one = try await pixels(a, at: size), other = try await pixels(b, at: size)
        XCTAssertGreaterThan(one.count(in: CGRect(x: 0, y: 0, width: 700, height: 100)) { r, _, _ in r < 100 }, 100, "\(message): nothing drawn")
        XCTAssertEqual(try XCTUnwrap(one.differingPixels(from: other)), 0, message)
    }
}
#endif
