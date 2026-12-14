import SwiftUI
import XCTest
@testable import Kozmos

/// A place's status words in the emotions' text roles, as React draws them
/// (the status colour audit of 13 Dec 2026, items 4 and 5): POIDetailPanel's
/// "Open" is `text-success-text`, its error message `text-destructive-text`,
/// and POIResultCard's opening hours are the success and alert roles in its
/// legacy presentation as in the SDK's. They were Button fills, success and
/// alert 800, and raw danger 600, which as words read under 4.5:1 on
/// background 100.
final class KozmosPOIStatusWordsTests: XCTestCase {
    /// The card is drawn: no ScrollView.
    @MainActor private func count<V: View>(_ view: V, _ colour: Color, in scheme: ColorScheme) throws -> Int {
        let drawn = try DrawnPixels.draw(view.frame(width: 390).environment(\.colorScheme, scheme))
        let ink = try DrawnPixels.resolved(colour, in: scheme)
        return drawn.count(in: CGRect(origin: .zero, size: drawn.size), where: DrawnPixels.matches(ink, tolerance: 10))
    }

    /// The panel's words are in a ScrollView, which `ImageRenderer` leaves
    /// out on macOS: their colours are read from the panel.
    @MainActor func testThePanelsOpenAndItsErrorMessageAreTheTextRoles() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let open = try DrawnPixels.resolved(try XCTUnwrap(KozmosPOIDetailPanel.availabilityTone(.open)), in: scheme)
            let success = try DrawnPixels.resolved(KozmosColors.semanticsEmotionSuccessText, in: scheme)
            if open != success { wrong.append("\"Open\", \(scheme): \(open), not the success text role \(success)") }
            if KozmosPOIDetailPanel.availabilityTone(.closed) != nil { wrong.append("closed, \(scheme): not the muted words") }
            let error = try DrawnPixels.resolved(KozmosPOIDetailPanel.messageColor(.error), in: scheme)
            let danger = try DrawnPixels.resolved(KozmosColors.semanticsEmotionDangerText, in: scheme)
            if error != danger { wrong.append("the error message, \(scheme): \(error), not the danger text role \(danger)") }
        }
        XCTAssertEqual(wrong, [], "POIDetailPanel's status words not in their text roles")
    }

    @MainActor func testTheCardsOpeningHoursAreTheTextRolesInEveryPresentation() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            for style in [KozmosPOIResultPresentationStyle.legacy, .sdk] {
                for (availability, label, role, name) in [
                    (KozmosPOIAvailability.open, "Open now", KozmosColors.semanticsEmotionSuccessText, "success"),
                    (KozmosPOIAvailability.closingSoon, "Closing soon", KozmosColors.semanticsEmotionAlertText, "alert"),
                ] {
                    let card = KozmosPOIResultCard(
                        poi: KozmosPOIPresentation(id: "cafe", name: "Harbour Coffee", floorLabel: "Level 2", availability: availability, availabilityLabel: label),
                        result: KozmosPOIResultPresentation(poiId: "cafe", resultIndex: 1),
                        onSelect: { _ in },
                        presentationStyle: style
                    )
                    let inked = try count(card, role, in: scheme)
                    if inked <= 10 { wrong.append("\(label), \(style), \(scheme): \(inked) pixels of the \(name) text role") }
                }
            }
        }
        XCTAssertEqual(wrong, [], "POIResultCard's opening hours not in their text roles")
    }
}
