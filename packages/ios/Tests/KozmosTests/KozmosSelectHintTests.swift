import SwiftUI
import XCTest
@testable import Kozmos

#if os(iOS)
/// Select's hint is "Required", and only that: its error message is said after
/// its value (GAP-377, GAP-394). N3 set the hint on the menu empty at rest, and
/// an empty hint is still a hint: it replaced a hint set on the trigger inside
/// the menu, so LanguageSwitcher, which is built on Select, lost "Changing
/// language…" (CI, 19 Dec 2026). A hint set around Select outranks its own, as
/// a caller's does on any SwiftUI view.
@MainActor
final class KozmosSelectHintTests: XCTestCase {
    private func triggerHint<V: View>(_ view: V) async throws -> String? {
        var hint: String?
        try await inspectAccessibility(view.fixedSize()) { window in
            hint = try accessibilityElement(named: "Level 2", in: window).accessibilityHint
        }
        return hint
    }

    func testAHintOnTheTriggerIsSaidWhileSelectSaysNothing() async throws {
        let select = KozmosSelect(trigger: { Text(verbatim: "Level 2").accessibilityHint("Said on the trigger.") },
                                  content: { Button("Level 3") {} })
        let hint = try await triggerHint(select)
        XCTAssertEqual(hint, "Said on the trigger.")
    }

    func testItsErrorMessageIsSaidWhateverTheHintsSetting() async throws {
        let select = KozmosSelect(errorMessage: "Choose a floor.", trigger: { Text(verbatim: "Level 2") },
                                  content: { Button("Level 3") {} })
        try await inspectAccessibility(select.fixedSize()) { window in
            let trigger = try accessibilityElement(named: "Level 2", in: window)
            XCTAssertEqual(accessibilityError(of: trigger), "Choose a floor.")
            XCTAssertEqual(trigger.accessibilityHint ?? "", "")
        }
    }
}
#endif
