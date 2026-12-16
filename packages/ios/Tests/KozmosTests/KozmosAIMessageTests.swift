import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 70, GAP-141: React's AIMessage on SwiftUI. What the bubble shows
/// and says in each status, and the streaming dots' pulse.
final class KozmosAIMessageTests: XCTestCase {
    private typealias A = KozmosAssistantAnnouncement

    func testReactsDefaults() {
        let reply = KozmosAIMessage()
        XCTAssertEqual(reply.status, .complete)
        XCTAssertEqual(reply.streamingLabel, "Assistant is replying")
        XCTAssertEqual(reply.timedOutLabel, "The assistant did not reply in time.")
        XCTAssertEqual(reply.speakerLabel, "Assistant said")
    }

    /// React's `children ?? (timedOut ? timedOutLabel : null)`: an empty
    /// text is a text.
    func testTheWordsAreTheTextElseTimedOutsLabel() {
        XCTAssertNil(A.words(nil, status: .complete, timedOutLabel: "Late"))
        XCTAssertNil(A.words(nil, status: .streaming, timedOutLabel: "Late"))
        XCTAssertEqual(A.words(nil, status: .timedOut, timedOutLabel: "Late"), "Late")
        XCTAssertEqual(A.words("Boots", status: .timedOut, timedOutLabel: "Late"), "Boots")
        XCTAssertEqual(A.words("", status: .timedOut, timedOutLabel: "Late"), "")
    }

    /// The bubble is one element: the speaker, that it is replying while
    /// it streams, then the words. An empty speaker is left out.
    func testTheBubbleReadsTheSpeakerThenTheStatusThenTheWords() {
        func spoken(_ text: String?, _ status: KozmosAIMessageStatus, speaker: String = "Assistant said") -> String {
            KozmosAIMessage(text, status: status, speakerLabel: speaker).spoken
        }
        XCTAssertEqual(spoken("Boots is on Level 1.", .complete), "Assistant said, Boots is on Level 1.")
        XCTAssertEqual(spoken(nil, .streaming), "Assistant said, Assistant is replying")
        XCTAssertEqual(spoken("Boots is", .streaming), "Assistant said, Assistant is replying, Boots is")
        XCTAssertEqual(spoken(nil, .timedOut), "Assistant said, The assistant did not reply in time.")
        XCTAssertEqual(spoken("Boots", .complete, speaker: ""), "Boots")
    }

    /// A status change says the reply once: never the words a streaming
    /// reply grows by (P07).
    func testAStatusChangeIsAnnouncedOnce() {
        func change(_ from: KozmosAIMessageStatus, _ to: KozmosAIMessageStatus, _ text: String?) -> String? {
            A.forStatusChange(from: from, to: to, text: text, streamingLabel: "Assistant is replying",
                              timedOutLabel: "Late", speakerLabel: "Assistant said")
        }
        XCTAssertEqual(change(.streaming, .complete, "Boots is on Level 1."), "Assistant said, Boots is on Level 1.")
        XCTAssertEqual(change(.streaming, .timedOut, nil), "Assistant said, Late")
        XCTAssertEqual(change(.complete, .streaming, "Boots"), "Assistant said, Assistant is replying")
        XCTAssertNil(change(.streaming, .streaming, "Boots is on"))
    }

    /// Tailwind's `animate-pulse`: full, half at the period's middle, full
    /// again; each dot full until its delay has passed.
    func testTheDotsPulseAsReactsDo() {
        typealias D = KozmosStreamingDots
        XCTAssertEqual(D.delays, [0, 0.15, 0.3])
        XCTAssertEqual(D.period, 2)
        XCTAssertEqual(D.opacity(elapsed: 0, delay: 0), 1, accuracy: 1e-6)
        XCTAssertEqual(D.opacity(elapsed: 1, delay: 0), 0.5, accuracy: 1e-6)
        XCTAssertEqual(D.opacity(elapsed: 2, delay: 0), 1, accuracy: 1e-6)
        XCTAssertEqual(D.opacity(elapsed: 0.1, delay: 0.15), 1, accuracy: 1e-6)
        XCTAssertEqual(D.opacity(elapsed: 1.3, delay: 0.3), 0.5, accuracy: 1e-6)
        var last = 1.0
        for step in 1...10 {
            let next = D.opacity(elapsed: Double(step) / 10, delay: 0)
            XCTAssertLessThan(next, last, "it fades all the way to the middle")
            last = next
        }
    }

    func testTheEasingIsCSSsCubicBezier() {
        let ease = KozmosCubicBezier(0.4, 0, 0.6, 1)
        XCTAssertEqual(ease.value(at: 0), 0, accuracy: 1e-4)
        XCTAssertEqual(ease.value(at: 1), 1, accuracy: 1e-4)
        // Symmetric about the middle.
        XCTAssertEqual(ease.value(at: 0.5), 0.5, accuracy: 1e-4)
        XCTAssertEqual(ease.value(at: 0.25) + ease.value(at: 0.75), 1, accuracy: 1e-4)
        // Slow in: a quarter of the way along it has gone less than a quarter.
        XCTAssertLessThan(ease.value(at: 0.25), 0.25)
    }

    /// The dots rest at full strength, still, when the reader asks for less
    /// motion, or a snapshot turns motion off; they pulse otherwise.
    /// The dots grow with the reader's text size, as React's rem and
    /// Compose's sp do: 6 by 6, 4 apart, three wide at the default size,
    /// larger at the largest accessibility size.
    @MainActor func testTheDotsGrowWithTheText() async {
        func dots(_ textSize: DynamicTypeSize) async -> CGRect {
            let box = KozmosAssistantFrame()
            let close = await kozmosAssistantHost(
                KozmosStreamingDots()
                    .kozmosAssistantMeasured(box)
                    .environment(\.kozmosAssistantMotion, false)
                    .environment(\.dynamicTypeSize, textSize)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading),
                size: CGSize(width: 200, height: 100))
            close()
            return box.frame
        }
        let normal = await dots(.large)
        XCTAssertEqual(normal.height, 6, accuracy: 0.01, "a dot at the default size")
        XCTAssertEqual(normal.width, 6 * 3 + 4 * 2, accuracy: 0.01, "three dots 4 apart at the default size")
        let largest = await dots(.accessibility5)
        #if os(iOS)
        XCTAssertGreaterThan(largest.height, 6 * 1.5, "a dot at the largest size: \(largest.size), at the default \(normal.size)")
        XCTAssertEqual(largest.width / largest.height, normal.width / normal.height, accuracy: 0.05,
                       "the gaps grow with the dots: \(largest.size)")
        #else
        // A Mac has no Dynamic Type: the size it is given changes nothing.
        XCTAssertEqual(largest.height, normal.height, accuracy: 0.01)
        #endif
    }

    func testTheDotsRestWithLessMotion() {
        XCTAssertTrue(KozmosStreamingDots.moves(motion: true, reduceMotion: false))
        XCTAssertFalse(KozmosStreamingDots.moves(motion: true, reduceMotion: true))
        XCTAssertFalse(KozmosStreamingDots.moves(motion: false, reduceMotion: false))
    }

    #if os(iOS)
    /// The dots and the speaker are never elements of their own; the reply
    /// is one element, and the trailing control another.
    @MainActor func testVoiceOverReadsTheBubbleAsOneElement() async throws {
        let view = KozmosAIMessage("Boots is", status: .streaming, trailing: {
            Button("Read aloud") {}.buttonStyle(.plain)
        })
        .padding(16)
        try await inspectAccessibility(view) { window in
            let labels = accessibilityElements(window).compactMap(\.accessibilityLabel)
            XCTAssertEqual(labels, ["Assistant said, Assistant is replying, Boots is", "Read aloud"])
        }
    }
    #endif
}
