import XCTest
import SwiftUI
@testable import Kozmos

/// GAP-558: NumberInput is one rounded box with a line on each side of its
/// value, as the web draws it. Each of its three parts was stroked square and
/// the row then clipped round, so all four corners had no outline.
///
/// Drawn without a window by `DrawnPixels`, so these run in `swift test` on a
/// Mac as well as on a simulator.
final class KozmosNumberInputOutlineTests: XCTestCase {
    private let width: CGFloat = 240, height: CGFloat = 44, scale: CGFloat = 4

    @MainActor private func draw(_ scheme: ColorScheme, status: KozmosInputStatus = .default, disabled: Bool = false,
                                 steppers: Bool = true) throws -> DrawnPixels {
        try DrawnPixels.draw(
            KozmosNumberInput(value: .constant(nil), disabled: disabled, status: status, showSteppers: steppers)
                .frame(width: width).environment(\.colorScheme, scheme), scale: scale)
    }

    /// The middle of the outline where each corner turns: a corner's arc is
    /// half the line's width inside its radius, at 45 degrees.
    private var corners: [(String, CGPoint)] {
        let radius = KozmosDimensions.semanticsRadiusControl
        let inset = radius - (radius - 0.5) * CGFloat(0.5).squareRoot()
        return [("top left", CGPoint(x: inset, y: inset)), ("top right", CGPoint(x: width - inset, y: inset)),
                ("bottom left", CGPoint(x: inset, y: height - inset)), ("bottom right", CGPoint(x: width - inset, y: height - inset))]
    }

    @MainActor private func check(_ drawn: DrawnPixels, _ points: [(String, CGPoint)], are colour: Color, in scheme: ColorScheme, _ what: String) throws {
        let isEdge = DrawnPixels.matches(try DrawnPixels.resolved(colour, in: scheme), tolerance: 24)
        for (name, point) in points {
            let pixel = drawn.pixel(at: point)
            XCTAssertTrue(isEdge(pixel.r, pixel.g, pixel.b, pixel.a), "\(what): the \(name) is \(pixel)")
        }
    }

    @MainActor func testTheOutlineTurnsEveryCorner() throws {
        let sides = [("left", CGPoint(x: 0.5, y: height / 2)), ("right", CGPoint(x: width - 0.5, y: height / 2)),
                     ("top", CGPoint(x: width / 2, y: 0.5)), ("bottom", CGPoint(x: width / 2, y: height - 0.5))]
        let edges: [(KozmosInputStatus, Color)] = [
            (.default, KozmosColors.primitivesColorsForeground500), (.error, KozmosColors.primitivesColorsEmotionalDanger600),
            (.warning, KozmosColors.primitivesColorsEmotionalAlert800), (.success, KozmosColors.primitivesColorsEmotionalSuccess800)]
        for scheme in [ColorScheme.light, .dark] {
            for (status, colour) in edges {
                for steppers in [true, false] {
                    let drawn = try draw(scheme, status: status, steppers: steppers)
                    XCTAssertEqual([drawn.width, drawn.height], [Int(width * scale), Int(height * scale)])
                    try check(drawn, corners + sides, are: colour, in: scheme, "\(status), \(scheme), steppers \(steppers)")
                }
            }
            try check(draw(scheme, disabled: true), corners + sides, are: KozmosColors.primitivesColorsForeground500, in: scheme, "disabled, \(scheme)")
        }
    }

    /// One line on each side of the value, 1 wide and inside the field, 44 in
    /// from either edge as the web's input keeps its own borders; none without
    /// the steppers.
    @MainActor func testOneLineStandsBetweenTheValueAndEachStepper() throws {
        let isEdge = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground500, in: .light), tolerance: 24)
        // Under the marks and the value, clear of the outline's own corners.
        let y = height - 6, corner = KozmosDimensions.semanticsRadiusControl
        func lines(_ drawn: DrawnPixels) -> [Int] {
            (Int(corner * scale)..<Int((width - corner) * scale)).filter { x in
                let pixel = drawn.pixel(at: CGPoint(x: (CGFloat(x) + 0.5) / scale, y: y))
                return isEdge(pixel.r, pixel.g, pixel.b, pixel.a)
            }
        }
        let line = Int(scale)
        XCTAssertEqual(lines(try draw(.light)), Array((44 * line)..<(45 * line)) + Array((195 * line)..<(196 * line)))
        XCTAssertEqual(lines(try draw(.light, steppers: false)), [])
    }
}
