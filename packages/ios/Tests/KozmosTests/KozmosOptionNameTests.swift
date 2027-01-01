#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// A name in a list goes on under itself for up to three lines and then ends
/// in "…", with the detail where it was, at the row's end (decision 352). A
/// word wider than its line breaks at a syllable, with a hyphen.
final class KozmosOptionNameTests: XCTestCase {
    private static let names = [
        "Pharmacy",
        "International departures",
        "Electroencephalography clinic",
        "Passport control for international departures on the upper level",
    ]

    @MainActor private func drawn(width: CGFloat, at size: DynamicTypeSize = .large) -> [DrawnText] {
        let options = Self.names.enumerated().map { index, name in
            KozmosListboxOption(value: name, label: name, trailing: "+\(index + 2) min")
        }
        return DrawnTexts.read(
            KozmosListbox(options: options, selectedValues: .constant([]), maxHeight: 2_000).frame(width: width),
            width: width, height: 2_000, at: size
        ) { $0.count == 2 * Self.names.count }
    }

    /// The row's name and its detail, in the order the names are given.
    @MainActor private func rows(width: CGFloat, at size: DynamicTypeSize = .large) throws -> [(name: DrawnText, detail: DrawnText)] {
        let texts = drawn(width: width, at: size)
        return try Self.names.enumerated().map { index, name in
            // By its letters: a break may come after the first two of them, as
            // it does at the largest size in CI.
            let start = name.filter(\.isLetter).prefix(6)
            return (try XCTUnwrap(texts.first { $0.words.filter(\.isLetter).hasPrefix(start) }, "\(name) in \(texts)"),
                    try XCTUnwrap(texts.first { $0.words == "+\(index + 2) min" }, "the detail of \(name) in \(texts)"))
        }
    }

    @MainActor func testANameTakesUpToThreeLinesBesideItsDetail() throws {
        let rows = try rows(width: 240)
        XCTAssertEqual(rows.map { $0.name.baselines.count }, [1, 2, 2, 3])
        XCTAssertEqual(rows[1].name.words, "International departures")
        XCTAssertTrue(rows[3].name.words.hasSuffix("…"), rows[3].name.words)
        for (name, detail) in rows {
            XCTAssertEqual(detail.baselines.count, 1)
            XCTAssertGreaterThan(detail.x, 170, "\(name.words): the detail is at the row's end")
            // The detail stands on the row's middle line.
            let middle = (name.baselines[0] + name.baselines[name.baselines.count - 1]) / 2
            XCTAssertEqual(detail.baselines[0], middle, accuracy: 1.5, name.words)
        }
    }

    @MainActor func testAWordWiderThanItsLineBreaksWithAHyphen() throws {
        let name = try rows(width: 240)[2].name.words
        XCTAssertTrue(name.contains("-"), name)
        XCTAssertFalse(name.contains("…"), name)
        XCTAssertEqual(name.replacingOccurrences(of: "-", with: "").filter { !$0.isWhitespace }, "Electroencephalographyclinic")
    }

    /// At the accessibility text sizes a name takes every line it needs.
    @MainActor func testNoNameIsCutAtTheLargestTextSize() throws {
        for (name, _) in try rows(width: 390, at: .accessibility5) {
            XCTAssertFalse(name.words.contains("…"), name.words)
        }
    }
}
#endif
