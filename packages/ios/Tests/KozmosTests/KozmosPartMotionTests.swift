import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-637: what opens and grows on the iPhone moves as the web's does, on
/// its curve and in its time, and stands still under Reduce Motion.
final class KozmosPartMotionTests: XCTestCase {
    private let standard = KozmosMotion.semanticsMotionEasingStandard
    /// CSS's `ease`, which a web part that names no curve enters and leaves on.
    private let ease = KozmosCubicBezierToken(x1: 0.25, y1: 0.1, x2: 0.25, y2: 1)

    func testEachMovesAsTheWebs() {
        for (name, move, want) in [
            // `ease-in-out data-[state=open]:duration-300 data-[state=closed]:duration-200`
            ("a drawer that opens", KozmosPartMotion.drawer(opening: true, reduceMotion: false), standard.animation(duration: 0.3)),
            ("a drawer that closes", KozmosPartMotion.drawer(opening: false, reduceMotion: false), standard.animation(duration: 0.2)),
            // A drawer's, at the foot.
            ("a bottom sheet that opens", KozmosPartMotion.bottomSheet(opening: true, reduceMotion: false), standard.animation(duration: 0.3)),
            ("a bottom sheet that closes", KozmosPartMotion.bottomSheet(opening: false, reduceMotion: false), standard.animation(duration: 0.2)),
            // `duration-300`
            ("a dialog", KozmosPartMotion.dialog(reduceMotion: false), ease.animation(duration: 0.3)),
            // `animate-in`, 150 ms
            ("a tooltip", KozmosPartMotion.tooltip(reduceMotion: false), ease.animation(duration: 0.15)),
            // `transition-transform duration-500`
            ("a card's picture", KozmosPartMotion.picture(reduceMotion: false), standard.animation(duration: 0.5)),
            // `duration-300 ease-in-out`
            ("a map button's name", KozmosPartMotion.name(reduceMotion: false), standard.animation(duration: 0.3))
        ] as [(String, Animation?, Animation)] {
            XCTAssertEqual(move, want, name)
        }
    }

    func testNoneMovesUnderReduceMotion() {
        for (name, move) in [
            ("a drawer that opens", KozmosPartMotion.drawer(opening: true, reduceMotion: true)),
            ("a drawer that closes", KozmosPartMotion.drawer(opening: false, reduceMotion: true)),
            ("a dialog", KozmosPartMotion.dialog(reduceMotion: true)),
            ("a tooltip", KozmosPartMotion.tooltip(reduceMotion: true)),
            ("a card's picture", KozmosPartMotion.picture(reduceMotion: true)),
            ("a map button's name", KozmosPartMotion.name(reduceMotion: true))
        ] as [(String, Animation?)] {
            XCTAssertNil(move, name)
        }
    }

    /// A part that writes SwiftUI's own curve moves unlike the web's, and most
    /// that did forgot Reduce Motion. Turning and passing for ever is linear on
    /// the web too, and is left out here.
    func testNoPartWritesACurveOfTheSystems() throws {
        let sources = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
            .appendingPathComponent("Sources/Components")
        let files = try XCTUnwrap(FileManager.default.enumerator(at: sources, includingPropertiesForKeys: nil))
            .compactMap { $0 as? URL }.filter { $0.pathExtension == "swift" }
        XCTAssertGreaterThan(files.count, 100, "the parts were read")
        var found: [String] = []
        for file in files {
            for (index, line) in try String(contentsOf: file, encoding: .utf8).split(separator: "\n", omittingEmptySubsequences: false).enumerated()
            where [".easeInOut(", ".easeOut(", ".easeIn("].contains(where: line.contains) {
                found.append("\(file.lastPathComponent):\(index + 1)")
            }
        }
        XCTAssertEqual(found, [])
    }
}
