import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 70, GAP-141: React's AIMessage on SwiftUI. What the bubble shows
/// and says in each status, and what it says it is doing before its first word
/// (decision 330).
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
        func spoken(_ text: String?, _ status: KozmosAIMessageStatus, _ activity: String? = nil, speaker: String = "Assistant said") -> String {
            KozmosAIMessage(text, status: status, activity: activity, speakerLabel: speaker).spoken
        }
        XCTAssertEqual(spoken("Boots is on Level 1.", .complete), "Assistant said, Boots is on Level 1.")
        XCTAssertEqual(spoken(nil, .streaming), "Assistant said, Assistant is replying")
        XCTAssertEqual(spoken("Boots is", .streaming), "Assistant said, Assistant is replying, Boots is")
        XCTAssertEqual(spoken(nil, .timedOut), "Assistant said, The assistant did not reply in time.")
        XCTAssertEqual(spoken("Boots", .complete, speaker: ""), "Boots")
        XCTAssertEqual(spoken(nil, .streaming, "Looking"), "Assistant said, Assistant is replying, Looking")
        XCTAssertEqual(spoken(" ", .streaming, "Looking"), "Assistant said, Assistant is replying, Looking", "a space is no word")
        XCTAssertEqual(spoken("Boots", .streaming, "Looking"), "Assistant said, Assistant is replying, Boots")
        XCTAssertEqual(spoken(nil, .complete, "Looking"), "Assistant said")
    }

    /// A status change says the reply once: never the words a streaming
    /// reply grows by (P07).
    func testAStatusChangeIsAnnouncedOnce() {
        func change(_ from: KozmosAIMessageStatus, _ to: KozmosAIMessageStatus, _ text: String?) -> String? {
            A.forStatusChange(from: from, to: to, text: text, activity: "Looking", streamingLabel: "Assistant is replying",
                              timedOutLabel: "Late", speakerLabel: "Assistant said")
        }
        XCTAssertEqual(change(.streaming, .complete, "Boots is on Level 1."), "Assistant said, Boots is on Level 1.")
        XCTAssertEqual(change(.streaming, .timedOut, nil), "Assistant said, Late")
        XCTAssertEqual(change(.complete, .streaming, "Boots"), "Assistant said, Assistant is replying")
        XCTAssertEqual(change(.timedOut, .streaming, nil), "Assistant said, Assistant is replying, Looking")
        XCTAssertNil(change(.streaming, .streaming, "Boots is on"))
    }

    /// The light passes unless the reader asks for less motion, or a snapshot
    /// turns motion off.
    func testTheLightPassesUnlessLessMotionIsAskedFor() {
        XCTAssertTrue(KozmosActivityWords.moves(motion: true, reduceMotion: false))
        XCTAssertFalse(KozmosActivityWords.moves(motion: true, reduceMotion: true))
        XCTAssertFalse(KozmosActivityWords.moves(motion: false, reduceMotion: false))
    }

    func testWithoutAnActivityItSaysThinking() {
        XCTAssertEqual(KozmosActivityWords(nil).words, "Thinking")
        XCTAssertEqual(KozmosActivityWords("").words, "Thinking")
        XCTAssertEqual(KozmosActivityWords("Looking").words, "Looking")
    }

    #if os(iOS)
    /// The light passes from the left to the right over muted words, whichever
    /// way the language runs, and is out of sight at either end.
    @MainActor func testTheLightPassesFromTheLeftToTheRight() throws {
        func coloured(_ held: Double, rtl: Bool = false) throws -> ClosedRange<CGFloat>? {
            let pixels = try DrawnPixels.draw(
                KozmosActivityWords("Looking through this building", held: held)
                    .background(KozmosColors.primitivesColorsBackground0)
                    .environment(\.layoutDirection, rtl ? .rightToLeft : .leftToRight))
            // The muted ink is a grey blue: 16 between its channels.
            let box = pixels.boundingBox { r, g, b, _ in Int(max(r, g, b)) - Int(min(r, g, b)) > 90 }
            return box.map { $0.minX / pixels.size.width...$0.maxX / pixels.size.width }
        }
        for rtl in [false, true] {
            XCTAssertNil(try coloured(0, rtl: rtl), "it begins out of sight")
            let early = try XCTUnwrap(coloured(0.3, rtl: rtl)), middle = try XCTUnwrap(coloured(0.5, rtl: rtl)), late = try XCTUnwrap(coloured(0.7, rtl: rtl))
            XCTAssertLessThan(early.lowerBound, 0.1); XCTAssertLessThan(early.upperBound, 0.55)
            XCTAssertGreaterThan(middle.lowerBound, 0.1); XCTAssertLessThan(middle.upperBound, 0.9)
            XCTAssertGreaterThan(late.lowerBound, 0.45); XCTAssertGreaterThan(late.upperBound, 0.9)
        }
    }

    /// What it is doing takes the room a reply's words do, and words the same
    /// room whether they stream or are done.
    @MainActor func testWhatItIsDoingStandsWhereTheWordsWill() {
        func read(_ reply: some View) -> DrawnText? { DrawnTexts.read(reply.environment(\.kozmosAssistantMotion, false)).first }
        let doing = read(KozmosAIMessage(status: .streaming, activity: "Looking")), words = read(KozmosAIMessage("Looking"))
        XCTAssertEqual(doing?.words, "Looking")
        XCTAssertEqual(doing?.x ?? 0, words?.x ?? 1, accuracy: 0.1)
        XCTAssertEqual(doing?.baselines.first ?? 0, words?.baselines.first ?? 1, accuracy: 0.1)
        XCTAssertEqual(read(KozmosAIMessage(status: .streaming))?.words, "Thinking")
        XCTAssertEqual(read(KozmosAIMessage("Boots is", status: .streaming))?.x ?? 0, 17, accuracy: 0.6, "nothing stands before the words")
    }

    /// The reply is one element, and the trailing control another; the speaker
    /// is never one of its own, nor is our own word for what it is doing read.
    @MainActor func testVoiceOverReadsTheBubbleAsOneElement() async throws {
        let view = KozmosAIMessage("Boots is", status: .streaming, trailing: {
            Button("Read aloud") {}.buttonStyle(.plain)
        })
        .padding(16)
        try await inspectAccessibility(view) { window in
            let labels = accessibilityElements(window).compactMap(\.accessibilityLabel)
            XCTAssertEqual(labels, ["Assistant said, Assistant is replying, Boots is", "Read aloud"])
        }
        try await inspectAccessibility(KozmosAIMessage(status: .streaming)) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["Assistant said, Assistant is replying"])
        }
    }
    #endif
}
