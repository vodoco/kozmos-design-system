#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-403, GAP-411, GAP-428: the level VoiceOver hears a heading at, React's
/// `headingLevel` on an accordion and `as` on a card's title and a Heading.
final class KozmosHeadingLevelTests: XCTestCase {
    private func hours(_ accordion: KozmosHeadingLevel?, _ trigger: KozmosHeadingLevel? = nil, disabled: Bool = false) -> some View {
        let item = KozmosAccordionItem(disabled: disabled) {
            KozmosAccordionTrigger(value: "hours", title: "Hours", selection: .constant(nil), headingLevel: trigger)
            KozmosAccordionContent(value: "hours", selection: .constant(nil)) { Text("Nine to five") }
        }
        return Group {
            if let accordion { KozmosAccordion(headingLevel: accordion) { item } } else { KozmosAccordion { item } }
        }
    }

    @MainActor func testAnAccordionsTriggersAreHeadingsAtItsLevel() async throws {
        for (view, expected) in [(hours(.h2), "Hours h2"), (hours(nil), "Hours h3"), (hours(.h2, .h5), "Hours h5"), (hours(nil, .h1), "Hours h1")] {
            try await inspectAccessibility(view) { window in
                XCTAssertEqual(accessibilityHeadings(window), [expected], describeAccessibility(window))
            }
        }
    }

    /// As it was: one button, dimmed where it cannot be opened.
    @MainActor func testAHeadingTriggerIsStillOneButton() async throws {
        for disabled in [false, true] {
            try await inspectAccessibility(hours(.h2, disabled: disabled)) { window in
                let trigger = try accessibilityElement(named: "Hours", in: window)
                XCTAssertTrue(trigger.accessibilityTraits.contains(.button))
                XCTAssertEqual(trigger.accessibilityTraits.contains(.notEnabled), disabled)
            }
        }
    }

    /// A place's opening hours open as an accordion does, in one row under
    /// its own heading: a button and no heading, as it was.
    @MainActor func testAPlacesHoursAreNoHeading() async throws {
        guard #available(iOS 18.0, *) else { throw XCTSkip("the element is iOS 18's") }
        let view = KozmosAccordionTriggerElement(label: "Hours", identifier: nil, isExpanded: false, toggle: {})
        try await inspectAccessibility(view) { window in
            XCTAssertTrue(try accessibilityElement(named: "Hours", in: window).accessibilityTraits.contains(.button))
            XCTAssertEqual(accessibilityHeadings(window), [])
        }
    }

    @MainActor func testACardsTitleIsHeardAtItsLevel() async throws {
        try await inspectAccessibility(VStack { KozmosCardTitle("Search", level: .h2); KozmosCardTitle("Client", size: .sm) }) { window in
            XCTAssertEqual(accessibilityHeadings(window), ["Search h2", "Client h3"], describeAccessibility(window))
        }
    }

    @MainActor func testAHeadingIsHeardAtItsRankAndDrawnAtItsLevel() async throws {
        try await inspectAccessibility(VStack { KozmosHeading("Terminal", level: .h3, rank: .h1); KozmosHeading("Gates", level: .h4) }) { window in
            XCTAssertEqual(accessibilityHeadings(window), ["Terminal h1", "Gates h4"], describeAccessibility(window))
        }
        let ranked = try DrawnPixels.draw(KozmosHeading("Terminal", level: .h3, rank: .h1))
        XCTAssertEqual(ranked.size, try DrawnPixels.draw(KozmosHeading("Terminal", level: .h3)).size)
        XCTAssertNotEqual(ranked.size, try DrawnPixels.draw(KozmosHeading("Terminal", level: .h1)).size)
    }
}
#endif
