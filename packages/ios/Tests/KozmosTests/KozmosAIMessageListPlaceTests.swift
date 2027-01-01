#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// A reader away from the end reads on where they were as the thread changes
/// above them (GAP-393), and where they scroll to is theirs, whatever the
/// thread was about to do (GAP-522). The cases of the web's
/// AIThreadFollow.spec.tsx.
final class KozmosAIMessageListPlaceTests: XCTestCase {
    private struct Turn: Identifiable, Equatable {
        let id: String
        var visitor = false
        var words: String
        /// Room under a turn's words, to grow it by its box alone.
        var room: CGFloat = 0
    }

    @MainActor private final class Thread: ObservableObject {
        @Published var turns: [Turn]
        @Published var width: CGFloat = 390
        /// Where each turn's top is, from the top of the thread's view.
        var tops: [String: CGFloat] = [:]
        init(_ turns: [Turn]) { self.turns = turns }
    }

    private struct Tops: PreferenceKey {
        static var defaultValue: [String: CGFloat] = [:]
        static func reduce(value: inout [String: CGFloat], nextValue: () -> [String: CGFloat]) {
            value.merge(nextValue()) { $1 }
        }
    }

    private struct Host: View {
        @ObservedObject var thread: Thread
        let follow: Bool

        var body: some View {
            VStack(spacing: 0) {
                KozmosAIMessageList(followLatest: follow) {
                    ForEach(thread.turns) { turn in
                        Group {
                            if turn.visitor { KozmosUserMessage(turn.words) } else { KozmosAIMessage(turn.words) }
                        }
                        .padding(.bottom, turn.room)
                        .background(GeometryReader { geometry in
                            Color.clear.preference(key: Tops.self, value: [turn.id: geometry.frame(in: .global).minY])
                        })
                    }
                }
                .onPreferenceChange(Tops.self) { thread.tops = $0 }
                .environment(\._accessibilityReduceMotion, true)
                .frame(width: thread.width, height: 400)
                Spacer(minLength: 0)
            }
            .ignoresSafeArea()
        }
    }

    /// The thread on screen: its scroll, and how the reader's turn stands.
    @MainActor private struct Read {
        let thread: Thread
        let window: UIWindow
        let scroll: UIScrollView
        var end: CGFloat { max(0, scroll.contentSize.height - scroll.bounds.height) }
        var fromEnd: CGFloat { end - scroll.contentOffset.y }
        var top: CGFloat { thread.tops["read"] ?? .nan }
        var described: String { "offset \(scroll.contentOffset.y), end \(end), the one they read at \(top)" }
    }

    private static let long: [Turn] = (0..<12).map {
        Turn(id: $0 == 2 ? "read" : "turn\($0)", visitor: $0 % 4 == 1,
             words: ($0 == 2 ? "The one they read. " : "") + "Turn \($0): Boots is on Level 1, about 2 minutes' walk.")
    }
    private static func history(_ count: Int) -> [Turn] {
        (0..<count).map {
            Turn(id: "history\(count - $0)", visitor: $0 % 2 == 1,
                 words: "History \(count - $0): the lifts are past the food court, by the north entrance.")
        }
    }
    private static let loading = Turn(id: "loading", words: "Loading earlier messages")
    private static let below = Turn(id: "below", words: "Boots is open until 22:00.")

    @MainActor private func reading(
        _ turns: [Turn] = long, follow: Bool = true, _ body: (Read) async throws -> Void
    ) async throws {
        let thread = Thread(turns)
        try await inspectAccessibility(Host(thread: thread, follow: follow), size: CGSize(width: 390, height: 640)) { window in
            func scrollView(in view: UIView) -> UIScrollView? {
                (view as? UIScrollView) ?? view.subviews.lazy.compactMap { scrollView(in: $0) }.first
            }
            let read = Read(thread: thread, window: window, scroll: try XCTUnwrap(scrollView(in: window), "no scroll view"))
            try await body(read)
        }
    }

    /// Waits until nothing in the thread has moved for five reads, 20 ms
    /// apart; 20 s at most, for a machine that draws slowly.
    @MainActor private func still(_ read: Read) async {
        var last = [CGFloat.nan], same = 0
        let limit = Date().addingTimeInterval(20)
        while same < 5, Date() < limit {
            try? await Task.sleep(nanoseconds: 20_000_000)
            read.window.layoutIfNeeded()
            let now = [read.scroll.contentOffset.y, read.end, read.top]
            same = now == last ? same + 1 : 0
            last = now
        }
        XCTAssertGreaterThanOrEqual(same, 5, "never still: \(read.described)")
    }

    @MainActor private func scroll(_ read: Read, to offset: CGFloat) async {
        await still(read)
        read.scroll.setContentOffset(CGPoint(x: 0, y: offset), animated: false)
        await still(read)
    }

    @MainActor private func show(_ turns: [Turn], in read: Read) async {
        read.thread.turns = turns
        await still(read)
    }

    /// The jump control's value: nil for no control, "" for one with no dot.
    @MainActor private func news(_ read: Read) -> String? {
        accessibilityElements(read.window).first { $0.accessibilityLabel == "Jump to latest" }.map { $0.accessibilityValue ?? "" }
    }

    @MainActor func testAReaderKeepsTheirPlaceAsOlderTurnsComeAbove() async throws {
        for from in [CGFloat(0), 40] {
            try await reading { read in
                await self.scroll(read, to: from)
                let place = read.top
                XCTAssertTrue((-20..<300).contains(place), "in view, from \(from): \(read.described)")

                // A row that says older turns are on their way, then the
                // turns in its place: from the very top, it is what is first
                // in view.
                await self.show([Self.loading] + Self.long, in: read)
                XCTAssertEqual(read.top, place, accuracy: 1, "the loading row, from \(from): \(read.described)")
                await self.scroll(read, to: 0)
                let beside = read.top
                await self.show(Self.history(6) + Self.long, in: read)
                XCTAssertEqual(read.top, beside, accuracy: 1, "6 older turns, from \(from): \(read.described)")
                await self.show(Self.history(12) + Self.long, in: read)
                XCTAssertEqual(read.top, beside, accuracy: 1, "12 older turns, from \(from): \(read.described)")

                // An earlier turn growing by its box alone, and going.
                var grown = Self.history(12)
                grown[0].room = 80
                await self.show(grown + Self.long, in: read)
                XCTAssertEqual(read.top, beside, accuracy: 1, "an earlier turn grew, from \(from): \(read.described)")
                await self.show(Self.history(3) + Self.long, in: read)
                XCTAssertEqual(read.top, beside, accuracy: 1, "earlier turns went, from \(from): \(read.described)")

                // None of it is news, and a reply below moves nothing.
                XCTAssertEqual(self.news(read), "", "from \(from): \(read.described)")
                await self.show(Self.history(3) + Self.long + [Self.below], in: read)
                XCTAssertEqual(read.top, beside, accuracy: 1, "a reply below, from \(from): \(read.described)")
                XCTAssertEqual(self.news(read), "New messages below", "from \(from)")
            }
        }
    }

    /// The turns above rewrap as the thread narrows, and the one read stays.
    @MainActor func testAReaderKeepsTheirPlaceAsTheThreadNarrows() async throws {
        try await reading { read in
            await self.scroll(read, to: read.end - 60)
            // The first in view keeps its place, not one far above.
            let first = try XCTUnwrap(read.thread.tops.filter { $0.value > -40 }.min { $0.value < $1.value })
            let before = read.end
            read.thread.width = 240
            await self.still(read)
            XCTAssertGreaterThan(read.end, before + 60, "the turns rewrapped taller: \(read.described)")
            XCTAssertEqual(try XCTUnwrap(read.thread.tops[first.key]), first.value, accuracy: 1, "\(first.key): \(read.described)")
            XCTAssertEqual(self.news(read), "")
        }
    }

    @MainActor func testAReaderAtTheEndStaysThereAsOlderTurnsCome() async throws {
        try await reading { read in
            await self.still(read)
            XCTAssertEqual(read.fromEnd, 0, accuracy: 1, read.described)
            await self.show(Self.history(6) + Self.long, in: read)
            XCTAssertEqual(read.fromEnd, 0, accuracy: 1, "older turns: \(read.described)")
            await self.show(Self.history(6) + Self.long + [Self.below], in: read)
            XCTAssertEqual(read.fromEnd, 0, accuracy: 1, "and follows on: \(read.described)")
        }
    }

    /// A visitor's message in history taller than the thread was stands below
    /// where the thread ended, and is not sent for that; one sent with it is.
    @MainActor func testHistoryTallerThanTheThreadIsNotAMessageSent() async throws {
        let short = Array(Self.long.prefix(7))
        try await reading(short) { read in
            await self.scroll(read, to: 0)
            XCTAssertGreaterThan(read.fromEnd, 16, read.described)
            let place = read.top, tall = read.scroll.contentSize.height
            await self.show(Self.history(30) + short, in: read)
            XCTAssertGreaterThan(read.scroll.contentSize.height, 2 * tall, read.described)
            XCTAssertEqual(read.top, place, accuracy: 1, read.described)
            await self.show(Self.history(60) + short + [Turn(id: "asked", visitor: true, words: "Is it step free?")], in: read)
            XCTAssertEqual(read.fromEnd, 0, accuracy: 1, "one sent with it: \(read.described)")
        }
    }

    /// `followLatest: false`, the product scrolls the thread, and it moves
    /// nothing.
    @MainActor func testWithFollowLatestOffTheThreadMovesNothing() async throws {
        try await reading(follow: false) { read in
            await self.still(read)
            await self.show(Self.history(6) + Self.long, in: read)
            XCTAssertEqual(read.scroll.contentOffset.y, 0, accuracy: 0.5, read.described)
        }
    }

    /// GAP-522: a scroll the reader makes in one step, as VoiceOver's
    /// three-finger scroll is, at any moment as a streaming reply grows,
    /// leaves them where they went: a follow asked for before it does not
    /// land after it.
    @MainActor func testAOneStepScrollAsAReplyGrowsIsNeverUndone() async throws {
        try await reading(Self.long + [Turn(id: "reply", words: "Yes.")]) { read in
            var undone: [Int] = []
            for trial in 0..<120 {
                read.scroll.setContentOffset(CGPoint(x: 0, y: read.end), animated: false)
                await self.still(read)
                XCTAssertEqual(read.fromEnd, 0, accuracy: 1, "at the end, \(trial): \(read.described)")
                let from = read.scroll.contentOffset.y
                read.thread.turns[read.thread.turns.count - 1].words += " The ramp is past the lifts, by gate \(trial)."
                try await Task.sleep(nanoseconds: UInt64(trial % 20) * 1_000_000)
                read.scroll.setContentOffset(CGPoint(x: 0, y: from - 200), animated: false)
                await self.still(read)
                if abs(read.scroll.contentOffset.y - (from - 200)) > 1 { undone.append(trial % 20) }
            }
            XCTAssertEqual(undone, [], "scrolls undone, by how many ms after the reply grew")
        }
    }

    /// GAP-522: and one made in the same turn of the run loop as the growth,
    /// before the thread is laid out, which moved the reader down by the line
    /// the reply grew. The growth is still news to them.
    @MainActor func testAOneStepScrollInTheTurnAReplyGrowsIsNeverMoved() async throws {
        try await reading(Self.long + [Turn(id: "reply", words: "Yes.")]) { read in
            var moved: [CGFloat] = []
            for trial in 0..<20 {
                read.scroll.setContentOffset(CGPoint(x: 0, y: read.end), animated: false)
                await self.still(read)
                let from = read.scroll.contentOffset.y, tall = read.scroll.contentSize.height
                read.thread.turns[read.thread.turns.count - 1].words += " The ramp is past the lifts, by gate \(trial), and the stairs by the next one."
                read.scroll.setContentOffset(CGPoint(x: 0, y: from - 200), animated: false)
                await self.still(read)
                XCTAssertGreaterThan(read.scroll.contentSize.height, tall + 10, "the reply grew, \(trial)")
                moved.append(read.scroll.contentOffset.y - (from - 200))
            }
            XCTAssertEqual(moved.filter { abs($0) > 1 }, [], "how far the reader was moved from where they went")
        }
    }
}
#endif
