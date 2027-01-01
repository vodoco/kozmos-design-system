import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-326: an empty state that is a page's main message has a title VoiceOver
/// finds among the headings, React's `titleLevel`.
final class KozmosEmptyStateTitleLevelTests: XCTestCase {
    #if os(iOS)
    @MainActor func testATitleWithALevelIsAHeadingOfThatLevelAndNothingElseIs() async throws {
        for level in KozmosHeadingLevel.allCases {
            let state = KozmosEmptyState(title: "No client access", description: "Ask an administrator.", titleLevel: level)
            try await inspectAccessibility(state) { window in
                XCTAssertEqual(accessibilityHeadings(window), ["No client access h\(level.rawValue)"], describeAccessibility(window))
                XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["No client access", "Ask an administrator."])
            }
        }
    }

    /// The form with an icon and an action takes it too.
    @MainActor func testTheFormWithAnActionTakesIt() async throws {
        let state = KozmosEmptyState(title: "No client access", tone: .alert, titleLevel: .h2) {
            KozmosIcon("lock-01", size: .xl)
        } action: {
            KozmosButton("Sign out", variant: .outline) {}
        }
        try await inspectAccessibility(state) { window in
            XCTAssertEqual(accessibilityHeadings(window), ["No client access h2"], describeAccessibility(window))
        }
    }

    @MainActor func testWithNoLevelTheTitleIsTextAsItWas() async throws {
        try await inspectAccessibility(KozmosEmptyState(title: "No results found")) { window in
            XCTAssertEqual(accessibilityHeadings(window), [])
            XCTAssertTrue(try accessibilityElement(named: "No results found", in: window).accessibilityTraits.contains(.staticText))
        }
    }
    #endif

    @MainActor func testItLooksTheSameEitherWay() throws {
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try [nil, KozmosHeadingLevel.h1, .h2, .h6].map { level in
                try DrawnPixels.draw(KozmosEmptyState(title: "No client access", description: "Ask an administrator.", titleLevel: level)
                    .frame(width: 320).environment(\.colorScheme, scheme))
            }
            for other in drawn.dropFirst() {
                XCTAssertEqual(drawn[0].size, other.size, "\(scheme)")
                XCTAssertEqual(drawn[0].largestDifference(from: other), 0, "\(scheme)")
            }
        }
    }
}
