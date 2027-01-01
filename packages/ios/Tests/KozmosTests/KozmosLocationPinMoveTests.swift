import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-249: where a thing stood before it was moved, a dashed ring of 26 on
/// the old point and a dashed line of 2 from its edge to the new one, in the
/// theme's text colour. The points are the map's: nothing is mirrored.
final class KozmosLocationPinMoveTests: XCTestCase {
    private static let old = CGPoint(x: 40, y: 60)
    private static let new = CGPoint(x: 150, y: 60)

    @MainActor private func draw(_ from: CGPoint, _ to: CGPoint, in scheme: ColorScheme = .light,
                                 _ direction: LayoutDirection = .leftToRight) throws -> DrawnPixels {
        try DrawnPixels.draw(
            ZStack { KozmosLocationPinMove(from: from, to: to, label: "Beacon 7, its old place") }
                .frame(width: 200, height: 120)
                .environment(\.layoutDirection, direction)
                .environment(\.colorScheme, scheme), scale: 3)
    }

    private static let anything: (UInt8, UInt8, UInt8, UInt8) -> Bool = { _, _, _, a in a > 100 }

    /// The ring is 26 on the old point, surface/0 inside its edge.
    @MainActor func testARingOf26OnTheOldPointInLightAndDark() throws {
        for scheme in [ColorScheme.light, .dark] {
            let pixels = try draw(Self.old, Self.old, in: scheme)
            let box = try XCTUnwrap(pixels.boundingBox(where: Self.anything), "\(scheme): nothing drawn")
            XCTAssertEqual(box.width, 26, accuracy: 0.4, "\(scheme)")
            XCTAssertEqual(box.midX, Self.old.x, accuracy: 0.3, "\(scheme)")
            XCTAssertEqual(box.midY, Self.old.y, accuracy: 0.3, "\(scheme)")
            let ground = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: scheme)
            XCTAssertTrue(pixels.pixel(at: Self.old) == ground, "\(scheme): its middle is not surface/0")
        }
    }

    /// Seven dashes round it, in the theme's text colour, the first from the
    /// top: counted along the middle of its edge.
    @MainActor func testTheRingsEdgeIsSevenDashesFromTheTop() throws {
        for scheme in [ColorScheme.light, .dark] {
            let pixels = try draw(Self.old, Self.old, in: scheme)
            let ink = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsEmotionThemedText, in: scheme), tolerance: 60)
            let round = (0..<720).map { step -> Bool in
                let angle = Double(step) / 720 * 2 * .pi
                let p = pixels.pixel(at: CGPoint(x: Self.old.x + 12 * sin(angle), y: Self.old.y - 12 * cos(angle)))
                return ink(p.r, p.g, p.b, p.a)
            }
            let starts = round.indices.filter { round[$0] && !round[($0 + 719) % 720] }
            XCTAssertEqual(starts.count, 7, "\(scheme): \(starts.count) dashes")
            XCTAssertTrue(round[8], "\(scheme): no dash just after the top")
            XCTAssertFalse(round[712], "\(scheme): a dash just before the top")
            // 6 of each 10.77.
            XCTAssertEqual(Double(round.filter { $0 }.count) / 720, 6 / 10.77, accuracy: 0.06, "\(scheme)")
        }
    }

    /// The line starts at the ring's edge, ends on the new point, is 2 wide and
    /// dashed 4 on, 4 off.
    @MainActor func testADashedLineOf2FromTheRingsEdgeToTheNewPoint() throws {
        for scheme in [ColorScheme.light, .dark] {
            let pixels = try draw(Self.old, Self.new, in: scheme)
            let ink = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsEmotionThemedText, in: scheme), tolerance: 60)
            let past = CGRect(x: Self.old.x + 13.2, y: 0, width: 150, height: 120)
            let line = try XCTUnwrap(pixels.boundingBox(in: past, where: ink), "\(scheme): no line")
            XCTAssertEqual(line.minX, Self.old.x + 13, accuracy: 0.5, "\(scheme): it doesn't start at the ring's edge")
            // 97 long: twelve of 8 and a last dash of 1.
            XCTAssertEqual(line.maxX, Self.new.x, accuracy: 0.5, "\(scheme): it doesn't end on the new point")
            XCTAssertEqual(line.height, 2, accuracy: 0.4, "\(scheme): it isn't 2 wide")
            let on = (0..<97).map { x -> Bool in
                let p = pixels.pixel(at: CGPoint(x: Self.old.x + 13 + CGFloat(x) + 0.5, y: Self.old.y))
                return ink(p.r, p.g, p.b, p.a)
            }
            XCTAssertEqual(on, (0..<97).map { $0 % 8 < 4 }, "\(scheme): it isn't dashed 4 on, 4 off")
        }
    }

    /// A map isn't mirrored: right to left it is drawn where it was.
    @MainActor func testRightToLeftItIsDrawnTheSame() throws {
        let to = CGPoint(x: 140, y: 20)
        let apart = try draw(Self.old, to).largestDifference(from: try draw(Self.old, to, in: .light, .rightToLeft))
        XCTAssertLessThanOrEqual(try XCTUnwrap(apart), 2)
    }

    /// Nothing of it is drawn where the ring covers the new point.
    func testThereIsNoLineInsideTheRing() {
        XCTAssertNil(KozmosLocationPinMove.line(from: .zero, to: .zero))
        XCTAssertNil(KozmosLocationPinMove.line(from: .zero, to: CGPoint(x: 9, y: 9)))
        let line = KozmosLocationPinMove.line(from: .zero, to: CGPoint(x: 30, y: 40))
        XCTAssertEqual(line?.start.x ?? 0, 7.8, accuracy: 0.001)
        XCTAssertEqual(line?.start.y ?? 0, 10.4, accuracy: 0.001)
        XCTAssertEqual(line?.end, CGPoint(x: 30, y: 40))
    }

    #if os(iOS)
    /// VoiceOver finds the ring, where it is and by its name, and not the line.
    @MainActor func testVoiceOverFindsTheRingByItsNameAndNotTheLine() async throws {
        let canvas = ZStack { KozmosLocationPinMove(from: Self.old, to: Self.new, label: "Beacon 7, its old place") }
            .frame(width: 390, height: 844)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            try await inspectAccessibility(canvas.environment(\.layoutDirection, direction).ignoresSafeArea()) { window in
                XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["Beacon 7, its old place"])
                let ring = try accessibilityElement(named: "Beacon 7, its old place", in: window)
                XCTAssertTrue(ring.accessibilityTraits.contains(.image))
                XCTAssertEqual(ring.accessibilityFrame.width, 26, accuracy: 0.5)
                XCTAssertEqual(ring.accessibilityFrame.midX, Self.old.x, accuracy: 0.5, "\(direction)")
            }
        }
    }
    #endif
}
