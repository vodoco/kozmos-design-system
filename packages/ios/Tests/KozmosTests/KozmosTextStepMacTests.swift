#if os(macOS)
import XCTest
import SwiftUI
@testable import Kozmos

/// A Mac's line is a whole number of points tall, where an iPhone's is as tall
/// as the font's own figures to a pixel. `KozmosTextStepTests` measures the
/// steps on a simulator; this is `swift test`'s, where a box half a point too
/// tall moved a tag's icon and made Go 57.
final class KozmosTextStepMacTests: XCTestCase {
    @MainActor func testEveryStepsBoxIsItsLine() throws {
        for monospaced in [false, true] {
            for step in KozmosTextStep.all {
                let height = { (words: String) in
                    try DrawnPixels.draw(Text(words).kozmosFont(step, monospaced: monospaced).fixedSize()).size.height
                }
                XCTAssertEqual(try height("Ag"), step.line, accuracy: 0.26, "\(step.name), one line, monospaced: \(monospaced)")
                // A line tighter than the font's own cannot be drawn, and the
                // space between two is a whole number of points too: 19.25 is
                // half a point out over two lines.
                let own = KozmosTypography.ownLine(at: step.size, monospaced: monospaced)
                XCTAssertEqual(try height("Ag\nAg"), step.line + max(step.line, own), accuracy: 0.51,
                               "\(step.name), two lines, monospaced: \(monospaced)")
            }
        }
    }
}
#endif
