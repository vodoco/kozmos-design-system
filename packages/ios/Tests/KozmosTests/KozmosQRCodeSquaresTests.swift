import CryptoKit
import XCTest
@testable import Kozmos

/// The codes React's, Vue's and Compose's encoder is held to are the ones Core
/// Image draws here (GAP-126, decision 276), at every size and every level.
final class KozmosQRCodeSquaresTests: XCTestCase {
    private struct Fixtures: Decodable {
        struct Code: Decodable {
            let text: String
            let times: Int?
            let level: String
            let size: Int
            let sha256: String
            let rows: [String]?
        }

        let codes: [Code]
    }

    private func codes() throws -> [Fixtures.Code] {
        let packages = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
        let file = packages.appendingPathComponent("react/src/recipes/qr-code.fixtures.json")
        return try JSONDecoder().decode(Fixtures.self, from: Data(contentsOf: file)).codes
    }

    private func level(_ name: String) -> KozmosQRErrorCorrection? {
        KozmosQRErrorCorrection.allCases.first { "\($0)" == name }
    }

    private func rows(_ code: QRCodeSquares) -> [String] {
        (0..<code.size).map { y in
            (0..<code.size).map { x in code.isDark(x: x, y: y) ? "1" : "0" }.joined()
        }
    }

    func testTheSharedCodesAreCoreImages() throws {
        let codes = try codes()
        XCTAssertEqual(Set(codes.map { "\($0.level) \($0.size)" }).count, 160, "every version at every level")
        for code in codes {
            let level = try XCTUnwrap(level(code.level))
            let text = String(repeating: code.text, count: code.times ?? 1)
            let drawn = try XCTUnwrap(QRCodeSquares(text, level: level))
            let rows = rows(drawn)
            let hash = SHA256.hash(data: Data(rows.joined(separator: "\n").utf8))
            let sha256 = hash.map { String(format: "%02x", $0) }.joined()
            XCTAssertEqual(drawn.size, code.size, "\(code.text) \(code.level)")
            XCTAssertEqual(sha256, code.sha256, "\(code.text) \(code.level) \(code.size)")
            if let expected = code.rows {
                XCTAssertEqual(rows, expected)
            }
        }
    }

    func testItCorrectsAboutFifteenPercentUnlessTold() {
        XCTAssertEqual(QRCodeSquares("a"), QRCodeSquares("a", level: .medium))
        XCTAssertNotEqual(QRCodeSquares("a"), QRCodeSquares("a", level: .high))
    }

    func testATextNoCodeHoldsHasNone() {
        XCTAssertEqual(QRCodeSquares(String(repeating: "x", count: 2331))?.size, 177)
        XCTAssertNil(QRCodeSquares(String(repeating: "x", count: 2332)))
    }

    func testNoTextHasACodeToo() {
        XCTAssertEqual(QRCodeSquares("")?.size, 21)
    }
}
