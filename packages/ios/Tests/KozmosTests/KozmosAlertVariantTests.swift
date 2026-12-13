import SwiftUI
import XCTest
@testable import Kozmos

/// React's alert colours its icon, title and description by its variant: they
/// inherit the root's `text-destructive-text` and the like. Figma binds all
/// three to the variant's foreground (`alertConfig` in the Core Library's
/// importer), and SwiftUI's own Code Connect passes it to each. SwiftUI's
/// variant reached none of them: the icon drew the default's info symbol in
/// foreground/0 unless given the variant again, the title foreground/0 and the
/// description foreground/500. Each now takes the alert's variant, and a
/// variant or colour given to it still wins.
///
/// Each part is drawn alone in its alert, light, and read where its ink is
/// darkest, inside the alert's edge: on the plain surface that is the colour
/// the part is drawn in.
final class KozmosAlertVariantTests: XCTestCase {
    private typealias Variant = KozmosAlert<AnyView>.KozmosAlertVariant
    private let variants: [(Variant, String)] = [
        (.default, "default"), (.info, "info"), (.success, "success"), (.warning, "warning"), (.destructive, "destructive")
    ]

    /// The colour the part inside an alert of `variant` is drawn in.
    @MainActor private func ink(_ variant: Variant, _ part: AnyView) throws -> (r: UInt8, g: UInt8, b: UInt8, a: UInt8) {
        // The part fills the alert, so the alert's edge is the drawing's.
        // On the surface: a status alert has no fill of its own (decision 256).
        let alert = KozmosAlert<AnyView>(variant: variant) { AnyView(part.frame(maxWidth: .infinity, alignment: .leading)) }
            .frame(width: 320)
            .background(KozmosColors.semanticsSurface0)
            .environment(\.colorScheme, .light)
        let drawn = try DrawnPixels.draw(alert)
        // Clear of the edge, which is the variant's colour too: 4 in from the
        // top and bottom, and past the rounded corners at the sides, where the
        // content's 16 of padding starts.
        let inside = CGRect(x: 14, y: 4, width: CGFloat(drawn.width) / drawn.scale - 28, height: CGFloat(drawn.height) / drawn.scale - 8)
        return try XCTUnwrap(drawn.darkest(in: inside), "nothing drawn inside the alert")
    }

    private func describe(_ c: (r: UInt8, g: UInt8, b: UInt8, a: UInt8)) -> String { String(format: "#%02X%02X%02X", c.r, c.g, c.b) }

    @MainActor func testTheIconTitleAndDescriptionTakeTheAlertsVariant() throws {
        let parts: [(String, AnyView)] = [
            ("icon", AnyView(KozmosAlertIcon())),
            ("title", AnyView(KozmosAlertTitle("Level 2 is closed"))),
            ("description", AnyView(KozmosAlertDescription("Lifts at both ends")))
        ]
        var wrong: [String] = []
        for (variant, name) in variants {
            let expected = try DrawnPixels.resolved(variant.foregroundColor, in: .light)
            for (part, view) in parts {
                let drawn = try ink(variant, view)
                if !DrawnPixels.matches(expected, tolerance: 12)(drawn.r, drawn.g, drawn.b, drawn.a) {
                    wrong.append("\(name) \(part): \(describe(drawn)), not \(describe(expected))")
                }
            }
        }
        XCTAssertEqual(wrong, [], "parts not drawn in their alert's variant")
    }

    /// The icon draws its alert's symbol: a destructive alert's is not the default's.
    @MainActor func testTheIconDrawsItsAlertsSymbol() throws {
        func drawnIcon(_ alert: Variant, _ icon: KozmosAlertIcon) throws -> DrawnPixels {
            try DrawnPixels.draw(KozmosAlert<AnyView>(variant: alert) { AnyView(icon) }.environment(\.colorScheme, .light))
        }
        let inherited = try drawnIcon(.destructive, KozmosAlertIcon())
        let given = try drawnIcon(.destructive, KozmosAlertIcon(variant: .destructive))
        XCTAssertEqual(try XCTUnwrap(inherited.largestDifference(from: given)), 0, accuracy: 4,
                       "the icon in a destructive alert is not the destructive icon")
    }

    /// Decision 250 (the owner's ruling of 13 Dec 2026, GAP-373): a success
    /// alert's words, icon and edge are the success text role, and a warning
    /// alert's the alert text role, as React's Alert draws them. They were each
    /// ramp's 900 in both themes, near-white in dark; in dark they are now
    /// success 600 and alert 500, a green and an amber. Light is unchanged:
    /// the roles are 900 there. A destructive alert's are the danger text
    /// role, 700, where they were 600.
    @MainActor func testTheStatusAlertsTakeTheTextRoles() throws {
        for (variant, name, light, dark, words) in [
            (Variant.success, "success", KozmosColors.primitivesColorsEmotionalSuccess900,
             KozmosColors.primitivesColorsEmotionalSuccess600, "success 600"),
            (Variant.warning, "warning", KozmosColors.primitivesColorsEmotionalAlert900,
             KozmosColors.primitivesColorsEmotionalAlert500, "alert 500"),
            // Its error words are the danger text role, danger 700 in both
            // themes, as React's `text-destructive-text` is: they were 600.
            (Variant.destructive, "destructive", KozmosColors.primitivesColorsEmotionalDanger700,
             KozmosColors.primitivesColorsEmotionalDanger700, "danger 700"),
        ] {
            let drawn = try DrawnPixels.draw(
                KozmosAlert<AnyView>(variant: variant) { AnyView(KozmosAlertTitle("Level 2 is closed")) }
                    .frame(width: 320)
                    .environment(\.colorScheme, .dark)
            )
            let ink = try DrawnPixels.resolved(dark, in: .dark)
            let inked = drawn.count(in: CGRect(origin: .zero, size: drawn.size), where: DrawnPixels.matches(ink, tolerance: 24))
            XCTAssertGreaterThan(inked, 10, "a \(name) alert in dark is not drawn in \(words) (\(inked) pixels)")
            let inLight = try DrawnPixels.resolved(variant.foregroundColor, in: .light)
            let was = try DrawnPixels.resolved(light, in: .light)
            XCTAssertTrue(inLight == was, "a \(name) alert in light is \(describe(inLight)), not \(describe(was))")
        }
    }

    /// Decision 256 (the owner's ruling of 13 Dec 2026): a status alert is
    /// React's. Its edge is its emotion's fill step at 50 %, as
    /// `border-destructive/50`, `border-warning/50`, `border-success/50` and
    /// `border-info/50` are: danger 600, alert 800, success 800 and info 700.
    /// It has no fill of its own, as React's status variants have none. An
    /// info alert's words are the informative text role, `text-info-text`,
    /// where they were theme 600. The edge was the words' colour at full
    /// strength, on the surface's fill. The default alert keeps its surface
    /// and its foreground 500 edge.
    ///
    /// Each alert is drawn on a page no token is, light and dark: its edge
    /// must be its step at half over the page, as SwiftUI composites it, and
    /// its inside the page.
    @MainActor func testAStatusAlertsEdgeIsItsFillStepAtHalfAndItHasNoFill() throws {
        let page = Color(red: 1, green: 0.85, blue: 0.4)
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            for (variant, name, step) in [
                (Variant.info, "info", KozmosColors.primitivesColorsEmotionalInfo700),
                (Variant.success, "success", KozmosColors.primitivesColorsEmotionalSuccess800),
                (Variant.warning, "warning", KozmosColors.primitivesColorsEmotionalAlert800),
                (Variant.destructive, "destructive", KozmosColors.primitivesColorsEmotionalDanger600),
            ] {
                let half = try DrawnPixels.draw(Rectangle().fill(step.opacity(0.5)).frame(width: 8, height: 8).background(page)
                    .environment(\.colorScheme, scheme)).pixel(at: CGPoint(x: 4, y: 4))
                let pageInk = try DrawnPixels.draw(Rectangle().fill(page).frame(width: 8, height: 8)).pixel(at: CGPoint(x: 4, y: 4))
                let drawn = try DrawnPixels.draw(
                    KozmosAlert<AnyView>(variant: variant) { AnyView(Color.clear.frame(maxWidth: .infinity, minHeight: 40)) }
                        .frame(width: 320)
                        .padding(8)
                        .background(page)
                        .environment(\.colorScheme, scheme)
                )
                let edge = drawn.count(in: CGRect(origin: .zero, size: drawn.size), where: DrawnPixels.matches(half, tolerance: 6))
                if edge < 500 {
                    wrong.append("\(name), \(scheme): \(edge) pixels of its step at half over the page")
                }
                let inside = drawn.pixel(at: CGPoint(x: drawn.size.width / 2, y: drawn.size.height / 2))
                if !DrawnPixels.matches(pageInk, tolerance: 2)(inside.r, inside.g, inside.b, inside.a) {
                    wrong.append("\(name), \(scheme): filled \(describe(inside)) inside, not the page")
                }
            }
            let info = try DrawnPixels.resolved(Variant.info.foregroundColor, in: scheme)
            let informative = try DrawnPixels.resolved(KozmosColors.semanticsEmotionInformativeText, in: scheme)
            if info != informative {
                wrong.append("info, \(scheme): its words are \(describe(info)), not the informative text role \(describe(informative))")
            }
        }
        XCTAssertEqual(wrong, [], "status alerts that are not React's")
    }

    /// A variant or a colour given to a part still wins over its alert's.
    @MainActor func testAPartsOwnVariantOrColourWins() throws {
        let theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: .light)
        let success = try DrawnPixels.resolved(Variant.success.foregroundColor, in: .light)
        let title = try ink(.destructive, AnyView(KozmosAlertTitle("Level 2 is closed", color: KozmosColors.primitivesColorsTheme600)))
        let description = try ink(.destructive, AnyView(KozmosAlertDescription("Lifts at both ends", color: KozmosColors.primitivesColorsTheme600)))
        let icon = try ink(.destructive, AnyView(KozmosAlertIcon(variant: .success)))
        XCTAssertTrue(DrawnPixels.matches(theme, tolerance: 12)(title.r, title.g, title.b, title.a), "title \(describe(title))")
        XCTAssertTrue(DrawnPixels.matches(theme, tolerance: 12)(description.r, description.g, description.b, description.a), "description \(describe(description))")
        XCTAssertTrue(DrawnPixels.matches(success, tolerance: 12)(icon.r, icon.g, icon.b, icon.a), "icon \(describe(icon))")
    }
}
