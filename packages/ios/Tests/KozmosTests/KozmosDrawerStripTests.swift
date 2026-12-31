#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-573: a side drawer leaves 48 of the page beside it, at every width and
/// text size, for the press that closes it (decision 334). It covered a phone
/// 384 wide or less.
final class KozmosDrawerStripTests: XCTestCase {
    private static let height: CGFloat = 780

    /// The drawer's surface as drawn, in a window this wide whose sides keep
    /// `sides` clear, as a phone on its side does.
    @MainActor private func surface(_ side: KozmosDrawerSide, width: CGFloat, sides: (left: CGFloat, right: CGFloat) = (0, 0),
                                    _ direction: LayoutDirection = .leftToRight, _ text: DynamicTypeSize = .large) async throws -> CGRect {
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: width, height: Self.height))
        window.overrideUserInterfaceStyle = .light
        let host = UIHostingController(rootView: Color.red.ignoresSafeArea().overlay {
            KozmosDrawer(isPresented: .constant(true), side: side, title: "Manage venue layers",
                         description: "Review visibility, routing and publishing for this map.") { Color.white.frame(height: 40) }
        }
        .environment(\.layoutDirection, direction)
        .environment(\.dynamicTypeSize, text))
        host.additionalSafeAreaInsets = UIEdgeInsets(top: 0, left: sides.left, bottom: 0, right: sides.right)
        window.rootViewController = host
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        try await Task.sleep(nanoseconds: 300_000_000)
        let image = UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) }
        let row = CGRect(x: 0, y: Self.height - 120, width: width, height: 60)
        return try XCTUnwrap(RenderedPixels(image, pointWidth: width).boundingBox(in: row) { r, g, b in r > 225 && g > 225 && b > 225 },
                             "\(side), \(width) wide: no drawer")
    }

    @MainActor func testASideDrawerLeavesFortyEightOfThePage() async throws {
        for width in [CGFloat(320), 360, 390, 402, 431] {
            for text in [DynamicTypeSize.large, .accessibility5] {
                let right = try await surface(.right, width: width, text: text)
                XCTAssertEqual(right.minX, 48, accuracy: 1, "\(width) wide, \(text)")
                XCTAssertEqual(right.maxX, width, accuracy: 1, "\(width) wide, \(text)")
                let left = try await surface(.left, width: width, text: text)
                XCTAssertEqual(width - left.maxX, 48, accuracy: 1, "\(width) wide, \(text)")
                XCTAssertEqual(left.minX, 0, accuracy: 1, "\(width) wide, \(text)")
            }
        }
    }

    @MainActor func testItMirrorsRightToLeft() async throws {
        let trailing = try await surface(.right, width: 360, .rightToLeft)
        XCTAssertEqual(trailing.minX, 0, accuracy: 1)
        XCTAssertEqual(trailing.maxX, 312, accuracy: 1)
        let leading = try await surface(.left, width: 360, .rightToLeft)
        XCTAssertEqual(leading.minX, 48, accuracy: 1)
        XCTAssertEqual(leading.maxX, 360, accuracy: 1)
    }

    /// With room for both it is 384 wide, as it was.
    @MainActor func testWhereThereIsRoomItIsAsWideAsItWas() async throws {
        for width in [CGFloat(432), 768] {
            let drawn = try await surface(.right, width: width)
            XCTAssertEqual(drawn.minX, width - 384, accuracy: 1, "\(width) wide")
        }
    }

    /// The 48 are of the page a finger can reach: past what the phone keeps
    /// clear at that side.
    @MainActor func testWhatThePhoneKeepsClearIsNotCounted() async throws {
        let right = try await surface(.right, width: 430, sides: (30, 0))
        XCTAssertEqual(right.minX, 78, accuracy: 1)
        let left = try await surface(.left, width: 430, sides: (0, 30))
        XCTAssertEqual(left.maxX, 430 - 78, accuracy: 1)
    }

    @MainActor private func surface(_ side: KozmosDrawerSide, width: CGFloat, text: DynamicTypeSize) async throws -> CGRect {
        try await surface(side, width: width, sides: (0, 0), .leftToRight, text)
    }
}
#endif
