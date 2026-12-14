import SwiftUI
import XCTest
@testable import Kozmos

/// A chosen option in error (decision 256, the owner's ruling of 13 Dec
/// 2026), as React draws it.
///
/// - A Radio's dot is the danger text role, as React's
///   `aria-checked:text-destructive-text` is: it was danger 600. Its ring
///   stays danger 600, `border-destructive`.
/// - A checked Checkbox is the theme fill, edge and all, as React's is: its
///   checked fill and edge win over `border-destructive`. Its edge was danger
///   600 on the theme fill.
///
/// Each is drawn with no label, whose words in error are the danger text role
/// too, light and dark.
final class KozmosChoiceInErrorTests: XCTestCase {
    @MainActor private func draw<V: View>(_ view: V, in scheme: ColorScheme) throws -> DrawnPixels {
        try DrawnPixels.draw(
            view
                .padding(8)
                .background(KozmosColors.primitivesColorsBackground0)
                .environment(\.colorScheme, scheme)
        )
    }

    @MainActor private func count(_ drawn: DrawnPixels, _ colour: Color, in scheme: ColorScheme, tolerance: Int = 8) throws -> Int {
        let ink = try DrawnPixels.resolved(colour, in: scheme)
        return drawn.count(in: CGRect(origin: .zero, size: drawn.size), where: DrawnPixels.matches(ink, tolerance: tolerance))
    }

    @MainActor func testAChosenRadiosDotInErrorIsTheDangerTextRole() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try draw(KozmosRadioGroupItem(value: "a", selection: .constant("a"), error: true) { EmptyView() }, in: scheme)
            let dot = try count(drawn, KozmosColors.semanticsEmotionDangerText, in: scheme)
            if dot < 20 { wrong.append("\(scheme): \(dot) pixels of the danger text role in its dot") }
            let ring = try count(drawn, KozmosColors.primitivesColorsEmotionalDanger600, in: scheme)
            if ring < 20 { wrong.append("\(scheme): \(ring) pixels of danger 600 in its ring") }
        }
        XCTAssertEqual(wrong, [], "a chosen Radio in error that is not React's")
    }

    @MainActor func testACheckedCheckboxInErrorIsTheThemeFillEdgeAndAll() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let checked = try draw(KozmosCheckbox(checked: .constant(true), error: true), in: scheme)
            let danger = try count(checked, KozmosColors.primitivesColorsEmotionalDanger600, in: scheme)
            if danger > 3 { wrong.append("checked, \(scheme): \(danger) pixels of danger 600, its edge") }
            let fill = try count(checked, KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, in: scheme, tolerance: 4)
            if fill < 100 { wrong.append("checked, \(scheme): \(fill) pixels of the theme fill") }
            // Unchecked, its edge is still danger 600, React's border-destructive.
            let unchecked = try draw(KozmosCheckbox(checked: .constant(false), error: true), in: scheme)
            let edge = try count(unchecked, KozmosColors.primitivesColorsEmotionalDanger600, in: scheme)
            if edge < 20 { wrong.append("unchecked, \(scheme): \(edge) pixels of danger 600 in its edge") }
        }
        XCTAssertEqual(wrong, [], "a Checkbox in error that is not React's")
    }
}
