import SwiftUI
import XCTest
@testable import Kozmos

/// How far apart a wrapped text's lines fall, step by step.
///
/// SwiftUI sets no line tighter than the font's own: a negative `lineSpacing`
/// is ignored without a word, and the lines fall at the platform's limit, as a
/// wrapped display headline's do (decision 203, #575: 56.7pt apart at 48pt
/// bold where the web's are 54). So every step is drawn on two lines here and
/// measured, and the steps whose line is out of SwiftUI's reach are named: a
/// new one is noticed as it lands, and nobody takes its line for drawn.
///
/// `pnpm ios:line-spacing:check` fails when a part sets a size, a text style or
/// a `lineSpacing` of its own, so every text of Kozmos's is on one of these.
final class KozmosLineSpacingTests: XCTestCase {
    #if os(iOS)
    /// The steps whose line is shorter than the system font's own: a wrapped
    /// text's lines are the font's own apart, wider than the web's by this
    /// much. One line of each is still as tall as its step's line.
    private static let tighterThanTheFont: [String: CGFloat] = [
        "sectionCount": 2.2, "smallTight": 2.5, "marker": 0.5, "bodyTight": 2.9, "largeTight": 3.3,
        "titleTight": 3.6, "heading3Tight": 4.4, "heading1": 2.5, "display": 2.7,
        "donut": 1,
    ]

    /// The height a view needs on a 390pt-wide screen at the default text size.
    @MainActor private func height<V: View>(_ view: V) -> CGFloat {
        let host = UIHostingController(rootView: view.environment(\.dynamicTypeSize, .large))
        return host.sizeThatFits(in: CGSize(width: 390, height: 10_000)).height
    }

    /// Drawn on three lines, each step's lines are as far apart as it says,
    /// apart from those named above, which are the font's own apart.
    @MainActor func testEveryStepsLinesAreAsFarApartAsItSays() {
        for step in KozmosTextStep.all {
            let pitch = (height(Text("Gate\nGate\nGate").kozmosFont(step)) - height(Text("Gate").kozmosFont(step))) / 2
            XCTAssertEqual(pitch, step.line + (Self.tighterThanTheFont[step.name] ?? 0), accuracy: 0.35, step.name)
        }
    }

    /// The named steps are the ones whose line the font's own is taller than.
    func testTheStepsOutOfSwiftUIsReachAreNamed() {
        let tight = KozmosTextStep.all.filter { KozmosTypography.ownLine(at: $0.size) > $0.line + 0.01 }
        XCTAssertEqual(Set(tight.map(\.name)), Set(Self.tighterThanTheFont.keys))
    }
    #endif
}
