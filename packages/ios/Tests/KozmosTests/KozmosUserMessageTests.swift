import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 70, GAP-141: React's UserMessage on SwiftUI. The visitor's words
/// at the end of the row, at most 85% of it, read as one element with the
/// speaker first.
final class KozmosUserMessageTests: XCTestCase {
    func testTheSpeakerIsReadFirstAndAnEmptyOneIsLeftOut() {
        XCTAssertEqual(KozmosUserMessage("x").speakerLabel, "You said")
        XCTAssertEqual(KozmosAssistantAnnouncement.visitor("Where is the lift?", speakerLabel: "You said"),
                       "You said, Where is the lift?")
        XCTAssertEqual(KozmosAssistantAnnouncement.visitor("Where is the lift?", speakerLabel: ""),
                       "Where is the lift?")
    }

    /// React's `max-w-[85%]` at the row's end: a long turn is 85% of the
    /// row, a short one as wide as its words, both against the end, which
    /// is the left right to left.
    @MainActor func testTheBubbleIsAtMostEightyFivePercentAndSitsAtTheEnd() async throws {
        let row: CGFloat = 400
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let long = KozmosAssistantFrame(), short = KozmosAssistantFrame()
            let view = VStack(spacing: 0) {
                KozmosTurnRowLayout(spacing: 0, atEnd: true) {
                    Color.blue.kozmosAssistantMeasured(long)
                }
                .frame(height: 40)
                KozmosTurnRowLayout(spacing: 0, atEnd: true) {
                    Color.blue.frame(width: 100).kozmosAssistantMeasured(short)
                }
                .frame(height: 40)
                Spacer(minLength: 0)
            }
            .environment(\.layoutDirection, direction)
            let close = await kozmosAssistantHost(view, size: CGSize(width: row, height: 200))
            defer { close() }
            XCTAssertEqual(long.frame.width, row * 0.85, accuracy: 0.5, "\(direction)")
            XCTAssertEqual(short.frame.width, 100, accuracy: 0.5, "\(direction)")
            if direction == .leftToRight {
                XCTAssertEqual(long.frame.maxX, row, accuracy: 0.5)
                XCTAssertEqual(short.frame.maxX, row, accuracy: 0.5)
            } else {
                XCTAssertEqual(long.frame.minX, 0, accuracy: 0.5)
                XCTAssertEqual(short.frame.minX, 0, accuracy: 0.5)
            }
        }
    }

    #if os(iOS)
    /// One element, speaker first; the speaker is never an element of its
    /// own.
    @MainActor func testVoiceOverReadsTheTurnAsOneElement() async throws {
        try await inspectAccessibility(KozmosUserMessage("Where is the lift?").padding(16)) { window in
            let labels = accessibilityElements(window).compactMap(\.accessibilityLabel)
            XCTAssertEqual(labels.filter { $0.contains("Where is the lift?") }, ["You said, Where is the lift?"])
            XCTAssertFalse(labels.contains("You said"))
        }
    }
    #endif
}
