import SwiftUI
import XCTest
@testable import Kozmos
#if os(iOS)
import UIKit
#endif

/// Decision 70, GAP-141: React's AIMessageList on SwiftUI. The thread
/// announces each turn that arrives once, politely, never the words a reply
/// streams (P07), and keeps the reader's place as React's does (decision
/// 259): it follows its newest turn only while the reader is at the end, and
/// never so far that the visitor's lowest message goes above the top
/// (decision 262).
final class KozmosAIMessageListTests: XCTestCase {
    private typealias List = KozmosAIMessageList<EmptyView>

    /// A thread 1000 tall in a 400 window, `scrolled` from its top: at its
    /// end at 600.
    private func at(_ scrolled: CGFloat, content: CGFloat = 1000, window: CGFloat = 400) -> KozmosThreadGeometry {
        KozmosThreadGeometry(scrolled: scrolled, content: content, window: window)
    }

    /// What the layout reports of a thread `content` tall in a `window`,
    /// `scrolled` from its top, with the visitor's messages at `sent`, their
    /// tops' places in the turns.
    private func report(
        _ scrolled: CGFloat, content: CGFloat = 1000, window: CGFloat = 400, sent: [KozmosSentMark: CGFloat] = [:],
        width: CGFloat = 390
    ) -> KozmosThreadReport {
        var report = KozmosThreadReport(top: -scrolled, bottom: content - scrolled, window: window, width: width)
        report.sent = sent.mapValues { $0 - scrolled }
        return report
    }

    private func mark() -> KozmosSentMark { KozmosSentMark(id: UUID()) }

    /// A thread of the assistant's turns, 1000 tall in a 400 window, opened
    /// and gone to its end at 600.
    private func opened() -> KozmosThreadFollowing {
        var thread = KozmosThreadFollowing()
        XCTAssertEqual(thread.next(report(0), following: true), .end, "as it opens")
        XCTAssertEqual(thread.next(report(600), following: true), .stay, "it went there")
        return thread
    }

    /// N2's testItFollowsAsReactsDoes, turned round by decision 259: the
    /// thread opens at its end and follows growth only while the reader is
    /// there; within 16 of the end is the end.
    func testItFollowsOnlyFromTheEnd() {
        var thread = opened()
        XCTAssertEqual(thread.next(report(600, content: 1040), following: true), .end, "at the end, a turn")
        XCTAssertEqual(thread.next(report(640, content: 1040), following: true), .stay, "it went there")
        // 400 more at once: after it the reader is 400 from the end; they
        // were at it, and that is what counts.
        XCTAssertEqual(thread.next(report(640, content: 1440), following: true), .end, "at the end, 400 at once")
        XCTAssertEqual(thread.next(report(1040, content: 1440), following: true), .stay)
        // A scroll alone never scrolls, to the end or away from it.
        XCTAssertEqual(thread.next(report(120, content: 1440), following: true), .stay, "scrolled up")
        XCTAssertEqual(thread.next(report(120, content: 1500), following: true), .stay, "scrolled up, it grew")
        // Down to 17 from the end is not the end; to 16 is.
        XCTAssertEqual(thread.next(report(1083, content: 1500), following: true), .stay)
        XCTAssertEqual(thread.next(report(1083, content: 1540), following: true), .stay, "17 from the end")
        XCTAssertEqual(thread.next(report(1124, content: 1540), following: true), .stay)
        XCTAssertEqual(thread.next(report(1124, content: 1580), following: true), .end, "16 from the end")
        // The end clamping the scroll as the thread shrinks is not a move up.
        XCTAssertEqual(thread.next(report(1180, content: 1580), following: true), .stay)
        XCTAssertEqual(thread.next(report(1100, content: 1500), following: true), .end, "it shrank at the end")
    }

    /// Review round 1, fix 2: the reader leaves the end with any move up, so
    /// a slow drag's first few points are not pulled back by the next word.
    /// A scroll down to within 16 rejoins it.
    func testAnyMoveUpLeavesTheEnd() {
        var thread = opened()
        XCTAssertEqual(thread.next(report(595), following: true), .stay, "moved up 5")
        XCTAssertFalse(thread.atEnd)
        XCTAssertEqual(thread.next(report(595, content: 1020), following: true), .stay, "then 20 more")
        XCTAssertEqual(thread.next(report(610, content: 1020), following: true), .stay, "back down, 10 from the end")
        XCTAssertTrue(thread.atEnd)
        XCTAssertEqual(thread.next(report(610, content: 1060), following: true), .end, "followed again")
        // A move up the layout reports with the growth, in one report.
        XCTAssertEqual(thread.next(report(660, content: 1060), following: true), .stay)
        XCTAssertEqual(thread.next(report(655, content: 1100), following: true), .stay, "moved up 5 as it grew")
    }

    /// Round 6: a slow drag moves the thread less than half a point a
    /// report (0.4 at 120 Hz is 48 points a second), never more than 0.5
    /// above the report before. Judged from where the reader was held at the
    /// end, it leaves the end all the same: the thread's growth keeps their
    /// place, and the control shows away from the end.
    func testASlowDragLeavesTheEnd() {
        var thread = KozmosThreadFollowing()
        XCTAssertEqual(thread.next(report(0, content: 960), following: true), .end, "as it opens")
        XCTAssertEqual(thread.next(report(560, content: 960), following: true), .stay, "at the end")
        let dragged = { (step: Int) in 560 - CGFloat(step) * 0.4 }
        for step in 1...201 {
            XCTAssertEqual(thread.next(report(dragged(step), content: 960), following: true), .stay, "0.4 up")
            if step == 5 { XCTAssertFalse(thread.atEnd, "2 up, a slow drag has left the end") }
        }
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: false), "80 from the end")
        XCTAssertEqual(
            thread.next(report(dragged(201), content: 1000), following: true), .stay, "the reader keeps their place")
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: true), "something new below")
    }

    /// Its window shrinking at the end (the keyboard, a panel resizing)
    /// keeps the reader at the end; scrolled up, it leaves them.
    func testItStaysAtTheEndWhenItsWindowShrinks() {
        var thread = opened()
        XCTAssertEqual(thread.next(report(600, window: 250), following: true), .end, "at the end")
        XCTAssertEqual(thread.next(report(750, window: 250), following: true), .stay)
        XCTAssertEqual(thread.next(report(100, window: 250), following: true), .stay, "scrolled up")
        XCTAssertEqual(thread.next(report(100, window: 200), following: true), .stay, "scrolled up, it shrank")
    }

    /// Followed off, it never scrolls: not as it opens, grows, shrinks, or
    /// the visitor sends.
    func testWithFollowLatestOffItNeverScrolls() {
        var thread = KozmosThreadFollowing()
        XCTAssertEqual(thread.next(report(0), following: false), .stay)
        XCTAssertEqual(thread.next(report(0, content: 1400), following: false), .stay)
        XCTAssertEqual(thread.next(report(0, window: 250), following: false), .stay)
        XCTAssertEqual(thread.next(report(0, content: 1500, sent: [mark(): 1400]), following: false), .stay)
    }

    /// The layout reports the turns' top and the end's place in the window
    /// a part at a time; the geometry is whole once all three are in.
    func testTheLayoutsReportMakesTheGeometry() {
        XCTAssertNil(KozmosThreadReport(top: 0, bottom: 1000).geometry)
        XCTAssertEqual(
            KozmosThreadReport(top: -120, bottom: 880, window: 400).geometry,
            KozmosThreadGeometry(scrolled: 120, content: 1000, window: 400))
        XCTAssertEqual(kozmosThreadEndSlack, 16, "the thread's own bottom padding")
        var thread = KozmosThreadFollowing()
        XCTAssertEqual(thread.next(KozmosThreadReport(top: 0, bottom: 1000), following: true), .stay, "not whole yet")
    }

    /// Decision 262 (GAP-064): following stops where it would move the
    /// visitor's lowest message from in view to above the top, less the
    /// thread's top padding, 16. A thread 1000 tall in a 400 window.
    func testFollowingHoldsTheVisitorsLatestMessageInView() {
        typealias Following = KozmosThreadFollowing
        XCTAssertEqual(kozmosThreadSentTop, 16, "the thread's own top padding")
        XCTAssertEqual(Following.stop(at: at(600), sent: nil), .end, "no message")
        // At 600 the end is 600 away: the message 350 down stops at 334.
        XCTAssertEqual(Following.stop(at: at(0), sent: 350), .sent, "a long reply")
        // The end puts it 50 down: a short reply is followed.
        XCTAssertEqual(Following.stop(at: at(550), sent: 100), .end, "a short reply")
        // 16 down, 16 from the end: the end would put it at the very top.
        XCTAssertEqual(Following.stop(at: at(584), sent: 16), .stay, "16 down, near the end")
        XCTAssertEqual(Following.stop(at: at(584), sent: 32), .end, "32 down, 16 from the end")
        // Nearer the top than 16, in view: never up, never further.
        XCTAssertEqual(Following.stop(at: at(500), sent: 16), .stay, "16 down")
        XCTAssertEqual(Following.stop(at: at(500), sent: 6), .stay, "6 down")
        // Out of view, decision 259 alone.
        XCTAssertEqual(Following.stop(at: at(500), sent: -10), .end, "above the top")
        XCTAssertEqual(Following.stop(at: at(100), sent: 400), .end, "below the window")
        // Review round 1, fix 4: a window that shrank from 400 to 100 under a
        // message 300 down holds it, in view as it was.
        XCTAssertEqual(Following.stop(at: at(600, window: 100), sent: 300, seen: 400), .sent, "the window shrank under it")
        XCTAssertEqual(Following.stop(at: at(600, window: 100), sent: 300), .end, "judged in the new window alone")
    }

    /// Review round 1, fix 4: a reader at the end stays there as the window
    /// shrinks, as far as decision 262 allows.
    func testAWindowShrinkingUnderAQuestionHoldsIt() {
        var thread = opened()
        let question = mark()
        // The question 200 down, at 800 in the turns.
        XCTAssertEqual(thread.next(report(600, sent: [question: 800]), following: true), .stay, "already there")
        XCTAssertEqual(thread.next(report(600, window: 100, sent: [question: 800]), following: true), .sent(question))
        XCTAssertFalse(thread.atEnd, "held short of the end")
    }

    /// Review round 1, fix 3: a send goes to the end, or to the visitor's
    /// message 16 below the top, whichever is higher up; it may move up.
    func testASendGoesToTheEndOrToItsMessageSixteenBelowTheTop() {
        // A short message, sent from scrolled up: the end.
        var thread = opened()
        XCTAssertEqual(thread.next(report(100), following: true), .stay)
        let short = mark()
        XCTAssertEqual(thread.next(report(100, content: 1080, sent: [short: 1000]), following: true), .end, "a short one")
        // The question and a 600 reply at once: the question 16 below the top.
        thread = opened()
        let question = mark()
        XCTAssertEqual(thread.next(report(600, content: 1700, sent: [question: 1000]), following: true), .sent(question))
        XCTAssertFalse(thread.atEnd)
        XCTAssertEqual(thread.next(report(984, content: 1700, sent: [question: 1000]), following: true), .stay, "it went there")
        XCTAssertEqual(thread.next(report(984, content: 1800, sent: [question: 1000]), following: true), .stay, "the reply grows below")
        // A message taller than the window, sent from scrolled up.
        thread = opened()
        XCTAssertEqual(thread.next(report(100), following: true), .stay)
        let tall = mark()
        XCTAssertEqual(thread.next(report(100, content: 1600, sent: [tall: 1000]), following: true), .sent(tall), "taller than the window")
    }

    /// Review round 1, fix 3: it opens where a send would take it.
    func testOpeningLandsWhereASendDoes() {
        var thread = KozmosThreadFollowing()
        let question = mark()
        XCTAssertEqual(thread.next(report(0, sent: [question: 300]), following: true), .sent(question), "a long reply after it")
        thread = KozmosThreadFollowing()
        XCTAssertEqual(thread.next(report(0, sent: [question: 700]), following: true), .end, "a short one")
    }

    /// Review round 1, fix 5: a visitor's message is sent only if its top is
    /// at or below where the turns ended before (the last content height,
    /// less the bottom padding), and is judged once.
    func testOnlyAMessageAddedBelowTheTurnsIsSent() {
        var thread = opened()
        let latest = mark()
        XCTAssertEqual(thread.next(report(600, content: 1080, sent: [latest: 1000]), following: true), .end, "appended")
        XCTAssertEqual(thread.next(report(680, content: 1080, sent: [latest: 1000]), following: true), .stay)
        XCTAssertEqual(thread.next(report(0, content: 1080, sent: [latest: 1000]), following: true), .stay, "to the top")
        // 300 of older history above, a visitor's message in it: the latest
        // question moves down with it.
        let older = mark()
        XCTAssertEqual(
            thread.next(report(0, content: 1380, sent: [older: 16, latest: 1300]), following: true), .stay, "older history")
        // The latest question mounted again where it was, a new mark.
        let again = mark()
        XCTAssertEqual(thread.next(report(0, content: 1380, sent: [older: 16, again: 1300]), following: true), .stay, "mounted again")
        // Its line is the end of the turns before, less 16: 1364.
        let below = mark()
        XCTAssertEqual(
            thread.next(report(0, content: 1460, sent: [older: 16, again: 1300, below: 1364]), following: true),
            .end, "at the line")
    }

    /// Review round 1, fix 5: the message held is the visitor's lowest, not
    /// the last reported.
    func testTheMessageHeldIsTheLowest() {
        var thread = opened()
        let first = mark(), second = mark()
        XCTAssertEqual(
            thread.next(report(600, content: 1700, sent: [first: 300, second: 1000]), following: true), .sent(second))
        let again = mark()
        XCTAssertEqual(
            thread.next(report(984, content: 1700, sent: [again: 300, second: 1000]), following: true), .stay,
            "the first mounted again")
        XCTAssertEqual(KozmosThreadFollowing.lowest(report(0, sent: [again: 300, second: 1000]))?.mark, second)
    }

    // MARK: Announced once

    private enum Turn: Equatable {
        case visitor(String)
        case reply(String?, KozmosAIMessageStatus)
        /// A reply with an action card under it, titled.
        case carded(String?, KozmosAIMessageStatus, String)

        /// A reply's words, status and card, the same view either way, so a
        /// reply that gains a card is the same turn, not a new one.
        var reply: (String?, KozmosAIMessageStatus, String?)? {
            switch self {
            case .visitor: return nil
            case .reply(let words, let status): return (words, status, nil)
            case .carded(let words, let status, let card): return (words, status, card)
            }
        }
    }

    @MainActor private final class Thread: ObservableObject {
        @Published var turns: [Turn]
        @Published var live = true
        /// How many times each visitor's message, by its words, has been
        /// mounted again: a new identity, as a product changing its key.
        @Published var remount: [String: Int] = [:]
        init(_ turns: [Turn]) { self.turns = turns }
    }

    private struct Host: View {
        @ObservedObject var thread: Thread
        let say: (String) -> Void

        var body: some View {
            KozmosAIMessageList(live: thread.live) {
                ForEach(Array(thread.turns.enumerated()), id: \.offset) { _, turn in
                    if let reply = turn.reply {
                        KozmosAIMessage(reply.0, status: reply.1, actionCard: {
                            if let card = reply.2 { KozmosActionCard(title: card) { Text("Boots · Level 1") } }
                        })
                    } else if case .visitor(let words) = turn {
                        KozmosUserMessage(words)
                    }
                }
            }
            .environment(\.kozmosAssistantSay, say)
        }
    }

    /// The turns the thread appears with are not news; one added after is
    /// announced once; a streaming reply's words are not announced as they
    /// grow, only once more as it completes.
    @MainActor func testEachArrivalIsAnnouncedOnceAndNeverEachStreamedWord() async throws {
        let ear = KozmosAssistantEar()
        let thread = Thread([.visitor("Where is the nearest pharmacy?"), .reply("Boots is on Level 1.", .complete)])
        let close = await kozmosAssistantHost(Host(thread: thread, say: ear.say))
        defer { close() }
        XCTAssertEqual(ear.take(), [], "the turns it appeared with were announced")

        thread.turns.append(.visitor("Is it open now?"))
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["You said, Is it open now?"])

        thread.turns.append(.reply(nil, .streaming))
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant said, Assistant is replying"])

        for words in ["Yes", "Yes, until", "Yes, until 22:00."] {
            thread.turns[3] = .reply(words, .streaming)
            await kozmosAssistantSettle()
        }
        XCTAssertEqual(ear.take(), [], "a streamed word was announced")

        thread.turns[3] = .reply("Yes, until 22:00.", .complete)
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant said, Yes, until 22:00."])
    }

    /// A reply whose words and completion arrive in one update says those
    /// words: the message is made from the new words, not the last update's.
    @MainActor func testWordsThatArriveWithTheCompletionAreSaid() async throws {
        let ear = KozmosAssistantEar()
        let thread = Thread([.visitor("Is it open now?")])
        let close = await kozmosAssistantHost(Host(thread: thread, say: ear.say))
        defer { close() }

        thread.turns.append(.reply(nil, .streaming))
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant said, Assistant is replying"])
        thread.turns[1] = .reply("Yes.", .complete)
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant said, Yes."], "no words to streaming, then the whole reply at once")

        thread.turns.append(.reply("Boots is", .streaming))
        await kozmosAssistantSettle()
        _ = ear.take()
        thread.turns[2] = .reply("Boots is on Level 1.", .complete)
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant said, Boots is on Level 1."], "the last words came with the completion")
    }

    /// A reply's action card is said with it, its title after the words, as
    /// React's log reads the card added with the turn: as the reply arrives,
    /// and as it completes, never as it starts to stream.
    @MainActor func testAnActionCardsTitleIsSaidWithTheReply() async throws {
        let ear = KozmosAssistantEar()
        let thread = Thread([.visitor("Where is the nearest pharmacy?")])
        let close = await kozmosAssistantHost(Host(thread: thread, say: ear.say))
        defer { close() }

        thread.turns.append(.carded("I found 2 pharmacies near you.", .complete, "2 results"))
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant said, I found 2 pharmacies near you. 2 results"])

        thread.turns.append(.reply(nil, .streaming))
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant said, Assistant is replying"])
        thread.turns[2] = .carded("Boots is on Level 1", .complete, "1 result")
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant said, Boots is on Level 1. 1 result"], "the card came with the completion")
    }

    @MainActor func testATimedOutReplyIsAnnouncedOnce() async throws {
        let ear = KozmosAssistantEar()
        let thread = Thread([.visitor("Where is the lift?")])
        let close = await kozmosAssistantHost(Host(thread: thread, say: ear.say))
        defer { close() }
        thread.turns.append(.reply(nil, .streaming))
        await kozmosAssistantSettle()
        _ = ear.take()
        thread.turns[1] = .reply(nil, .timedOut)
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant said, The assistant did not reply in time."])
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), [])
    }

    /// `live` off, as React's `aria-live="off"` during a voice conversation:
    /// nothing is announced. Heard first with it on, so the quiet is the
    /// switch's, not a host that hears nothing.
    @MainActor func testLiveOffAnnouncesNothing() async throws {
        let ear = KozmosAssistantEar()
        let thread = Thread([])
        let close = await kozmosAssistantHost(Host(thread: thread, say: ear.say))
        defer { close() }
        thread.turns.append(.visitor("Is it open now?"))
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["You said, Is it open now?"], "with live on, an arrival is heard")
        thread.live = false
        await kozmosAssistantSettle()
        thread.turns.append(.visitor("Where is the lift?"))
        thread.turns.append(.reply("Beside gate 12.", .complete))
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), [])
    }

    @MainActor private final class Outside: ObservableObject {
        @Published var inside: [String] = []
        @Published var outside: [String] = []
    }

    /// The turns of a thread, and turns beside it in no thread, all hearing
    /// the same voice.
    private struct OutsideHost: View {
        @ObservedObject var turns: Outside
        let say: (String) -> Void

        var body: some View {
            VStack {
                KozmosAIMessageList {
                    ForEach(turns.inside, id: \.self) { KozmosUserMessage($0) }
                }
                ForEach(turns.outside, id: \.self) { KozmosAIMessage($0) }
            }
            .environment(\.kozmosAssistantSay, say)
        }
    }

    /// Outside a thread a turn says nothing of itself: React's log is the
    /// list. A turn that arrives in the thread beside it is heard first, so
    /// the quiet is the turn's, not a host that hears nothing.
    @MainActor func testATurnOutsideAThreadSaysNothing() async throws {
        let ear = KozmosAssistantEar()
        let turns = Outside()
        let close = await kozmosAssistantHost(OutsideHost(turns: turns, say: ear.say))
        defer { close() }
        turns.inside.append("Where is the lift?")
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["You said, Where is the lift?"], "a turn arriving in the thread is heard")
        turns.outside.append("Beside gate 12.")
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), [])
    }

    // MARK: Jump to latest (decision 261)

    /// The control shows while the reader is more than 16 from the end, and
    /// hides within it.
    func testTheJumpShowsAwayFromTheEndAndHidesAtIt() {
        var thread = opened()
        XCTAssertEqual(thread.jump, KozmosThreadJump(), "at the end")
        _ = thread.next(report(584), following: true)
        XCTAssertFalse(thread.jump.shown, "16 from the end")
        _ = thread.next(report(583), following: true)
        XCTAssertTrue(thread.jump.shown, "17 from the end")
        _ = thread.next(report(100), following: true)
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: false), "scrolled up")
        _ = thread.next(report(600), following: true)
        XCTAssertEqual(thread.jump, KozmosThreadJump(), "back at the end")
    }

    /// Its dot comes only once the thread grows below the reader; its window
    /// changing size is not news, and the end clears it.
    func testTheJumpCarriesNewsOnlyOnceTheThreadGrowsBelow() {
        var thread = opened()
        _ = thread.next(report(100), following: true)
        XCTAssertFalse(thread.jump.news, "scrolled up, nothing new")
        _ = thread.next(report(100, window: 300), following: true)
        XCTAssertFalse(thread.jump.news, "its window shrank")
        XCTAssertEqual(thread.next(report(100, content: 1100, window: 300), following: true), .stay)
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: true), "a turn below")
        _ = thread.next(report(800, content: 1100, window: 300), following: true)
        XCTAssertEqual(thread.jump, KozmosThreadJump(), "the end")
        _ = thread.next(report(100, content: 1100, window: 300), following: true)
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: false), "the end cleared it")
    }

    /// Following, the thread's growth moves the reader 400 from the end for
    /// the frame before the follow lands: the control never shows for it.
    func testTheJumpNeverShowsWhileTheThreadFollows() {
        var thread = opened()
        XCTAssertEqual(thread.next(report(600, content: 1400), following: true), .end)
        XCTAssertEqual(thread.jump, KozmosThreadJump(), "the frame before the follow lands")
    }

    /// The thread's own scroll to the end reaches it over two reports on
    /// iOS, the first short of it (round 5: 529 of 560 as a thread opened,
    /// which CI's slow runner held long enough to read): the control never
    /// shows on the way. A reader's scroll up from the end still shows it.
    func testTheJumpNeverShowsWhileTheThreadsOwnScrollLands() {
        var thread = KozmosThreadFollowing()
        XCTAssertEqual(thread.next(report(0, content: 960), following: true), .end, "as it opens")
        XCTAssertEqual(thread.next(report(529, content: 960), following: true), .stay)
        XCTAssertEqual(thread.jump, KozmosThreadJump(), "31 short of the end, on the thread's way there")
        XCTAssertEqual(thread.next(report(560, content: 960), following: true), .stay)
        XCTAssertEqual(thread.jump, KozmosThreadJump(), "at the end")
        _ = thread.next(report(500, content: 960), following: true)
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: false), "the reader scrolled up")
    }

    /// Where decision 262 stops following at the visitor's question, the
    /// control shows, and the reply growing below brings its dot.
    func testTheJumpShowsWhereFollowingStopsAtAQuestion() {
        let question = mark()
        var thread = opened()
        XCTAssertEqual(thread.next(report(600, content: 1800, sent: [question: 1000]), following: true), .sent(question))
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: false), "the question held at the top")
        XCTAssertEqual(thread.next(report(984, content: 1800, sent: [question: 1000]), following: true), .stay)
        XCTAssertEqual(thread.next(report(984, content: 1900, sent: [question: 1000]), following: true), .stay)
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: true), "the reply grew below")
    }

    /// Activated, the reader is at the end from then: the dot clears, and the
    /// thread follows again, even before the scroll there has landed.
    func testJumpingResumesFollowing() {
        var thread = opened()
        _ = thread.next(report(100), following: true)
        _ = thread.next(report(100, content: 1100), following: true)
        XCTAssertTrue(thread.jump.news)
        thread.jumped()
        XCTAssertFalse(thread.jump.news, "the dot clears")
        XCTAssertEqual(thread.next(report(400, content: 1100), following: true), .stay, "on its way")
        XCTAssertEqual(thread.next(report(400, content: 1200), following: true), .end, "following again")
        XCTAssertEqual(thread.jump, KozmosThreadJump())
    }

    /// With followLatest off it shows all the same: the thread opens where it
    /// is, at the top, and its growth leaves even a reader at the end.
    func testTheJumpWorksWithFollowLatestOff() {
        var thread = KozmosThreadFollowing()
        XCTAssertEqual(thread.next(report(0), following: false), .stay)
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: false), "it opens at the top")
        XCTAssertEqual(thread.next(report(0, content: 1100), following: false), .stay)
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: true))
        thread.jumped()
        XCTAssertEqual(thread.next(report(700, content: 1100), following: false), .stay)
        XCTAssertEqual(thread.jump, KozmosThreadJump(), "at the end")
        XCTAssertEqual(thread.next(report(700, content: 1200), following: false), .stay, "never follows")
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: true), "left by the thread's growth")
    }

    /// Under Reduce Motion the scroll to the end is not animated.
    func testTheJumpScrollsAtOnceUnderReduceMotion() {
        XCTAssertNil(KozmosThreadJump.animation(reduceMotion: true))
        XCTAssertNotNil(KozmosThreadJump.animation(reduceMotion: false))
    }

    /// Review round 2, fix 1: activating the control is the reader choosing
    /// the end. Decision 262's hold at the visitor's question in view is
    /// released: the reply growing on the jump's way aims it again, never
    /// moving the reader to the question, and following goes to the end
    /// until the next send, which holds again.
    func testJumpingReleasesTheHoldAtTheQuestionUntilTheNextSend() {
        let question = mark(), next = mark()
        var thread = opened()
        // The question at 1000, where the turns ended; a short reply under it.
        XCTAssertEqual(thread.next(report(600, content: 1300, sent: [question: 1000]), following: true), .end, "the send")
        XCTAssertEqual(thread.next(report(900, content: 1300, sent: [question: 1000]), following: true), .stay)
        XCTAssertEqual(thread.next(report(800, content: 1300, sent: [question: 1000]), following: true), .stay, "scrolled up")
        XCTAssertTrue(thread.jump.shown)
        thread.jumped(animated: true)
        // On its way, the question 150 down: decision 262 would hold it at 16.
        XCTAssertEqual(
            thread.next(report(850, content: 1400, sent: [question: 1000]), following: true), .aim, "the reply grew on its way")
        XCTAssertEqual(thread.choseEnd, .onItsWay)
        XCTAssertEqual(thread.next(report(1000, content: 1400, sent: [question: 1000]), following: true), .stay, "arrived")
        XCTAssertEqual(thread.jump, KozmosThreadJump(), "the control went")
        XCTAssertEqual(thread.choseEnd, .released)
        // The question at the very top, nearer it than 16: decision 262 would leave the reader there.
        XCTAssertEqual(
            thread.next(report(1000, content: 1500, sent: [question: 1000]), following: true), .end, "following on")
        // The next send: the hold is back.
        XCTAssertEqual(
            thread.next(report(1100, content: 1700, sent: [question: 1000, next: 1500]), following: true), .end,
            "the next send")
        XCTAssertEqual(thread.choseEnd, .no)
        XCTAssertEqual(thread.next(report(1300, content: 1700, sent: [question: 1000, next: 1500]), following: true), .stay)
        XCTAssertEqual(
            thread.next(report(1300, content: 2000, sent: [question: 1000, next: 1500]), following: true), .sent(next),
            "held again")
    }

    /// Review round 2, fix 1: while the jump's animated scroll is on its
    /// way, the thread's growth aims it again; a reader who moves up takes
    /// over, and arriving within 16 of the end ends it.
    func testWhileTheJumpIsOnItsWayGrowthAimsItAgain() {
        var thread = opened()
        _ = thread.next(report(100), following: true)
        thread.jumped(animated: true)
        XCTAssertEqual(thread.next(report(300, content: 1100), following: true), .aim, "it grew on the way")
        XCTAssertTrue(thread.jump.shown, "the control stays until it arrives")
        XCTAssertEqual(thread.next(report(500, content: 1100), following: true), .stay, "on its way")
        XCTAssertEqual(thread.next(report(450, content: 1100), following: true), .stay, "the reader moved up")
        XCTAssertEqual(thread.choseEnd, .released)
        XCTAssertEqual(thread.next(report(450, content: 1200), following: true), .stay, "not followed")
        XCTAssertTrue(thread.jump.news)
        XCTAssertEqual(thread.next(report(800, content: 1200), following: true), .stay, "back at the end")
        XCTAssertEqual(thread.next(report(800, content: 1300), following: true), .end, "followed, at once")

        thread = opened()
        _ = thread.next(report(100), following: true)
        thread.jumped(animated: true)
        XCTAssertEqual(thread.next(report(590), following: true), .stay, "within 16 of the end: arrived")
        XCTAssertEqual(thread.choseEnd, .released)
        XCTAssertEqual(thread.next(report(590, content: 1100), following: true), .end, "followed, at once")

        thread = opened()
        _ = thread.next(report(100), following: true)
        thread.jumped()
        XCTAssertEqual(thread.choseEnd, .released, "at once, under Reduce Motion")
        XCTAssertEqual(thread.next(report(600, content: 1100), following: true), .end)
    }

    /// Review round 2, fix 4: the turns rewrapping taller as the thread
    /// narrows, or shorter as it widens, are not news; a turn below at the
    /// width they had is.
    func testARewrapAsTheThreadNarrowsIsNoNews() {
        var thread = opened()
        _ = thread.next(report(100), following: true)
        _ = thread.next(report(100, content: 1300, width: 300), following: true)
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: false), "narrower, rewrapped taller")
        _ = thread.next(report(100), following: true)
        XCTAssertFalse(thread.jump.news, "wider again")
        _ = thread.next(report(100, content: 1100), following: true)
        XCTAssertEqual(thread.jump, KozmosThreadJump(shown: true, news: true), "a turn below")
    }

    /// Review round 2, fix 6: the control going with a hardware keyboard's
    /// focus on it, pressed or not, sends the focus to the thread, which is
    /// focusable until the focus has been there and gone on. The control's
    /// own focus going first, as it goes, never refuses the hand-off.
    /// Rule-level: without Full Keyboard Access a simulator's buttons take
    /// no keyboard focus.
    func testTheControlGoingHandsAKeyboardsFocusToTheThread() {
        XCTAssertTrue(
            KozmosThreadHandOff.controlGoes(from: KozmosThreadJump(shown: true), to: KozmosThreadJump()),
            "the reader at the end by any means")
        XCTAssertFalse(KozmosThreadHandOff.controlGoes(from: KozmosThreadJump(), to: KozmosThreadJump()))
        XCTAssertFalse(
            KozmosThreadHandOff.controlGoes(from: KozmosThreadJump(shown: true), to: KozmosThreadJump(shown: true, news: true)))

        var handOff = KozmosThreadHandOff()
        XCTAssertFalse(handOff.controlGoes(focused: false), "no keyboard focus on it: nothing to hand on")
        XCTAssertFalse(handOff.handing)
        XCTAssertTrue(handOff.controlGoes(focused: true))
        XCTAssertTrue(handOff.handing, "focusable first")
        handOff.focusMoved(to: nil)
        XCTAssertTrue(handOff.handing, "the control went first, taking its focus: still focusable as the focus arrives")
        handOff.focusMoved(to: .thread)
        XCTAssertTrue(handOff.handing, "focused")
        handOff.focusMoved(to: nil)
        XCTAssertFalse(handOff.handing, "gone on from the thread: no stop of its own")
        XCTAssertTrue(handOff.controlGoes(focused: true))
        handOff.focusMoved(to: .jump)
        XCTAssertFalse(handOff.handing, "back on a control before it arrived")
    }

    // MARK: Keeping the reader's place (decision 259)

    /// The thread's scroll view as the platform draws it: UIKit's on iOS,
    /// AppKit's on the Mac, where `swift test` runs these too.
    @MainActor private struct Scroll {
        #if os(iOS)
        let view: UIScrollView
        /// How far the reader has scrolled from the top.
        var offset: CGFloat { view.contentOffset.y + view.adjustedContentInset.top }
        /// The furthest they can scroll.
        var end: CGFloat {
            max(0, view.contentSize.height + view.adjustedContentInset.top + view.adjustedContentInset.bottom
                - view.bounds.height)
        }
        func scroll(to offset: CGFloat) {
            view.setContentOffset(CGPoint(x: 0, y: offset - view.adjustedContentInset.top), animated: false)
        }
        #else
        let view: NSScrollView
        var offset: CGFloat { view.contentView.bounds.origin.y }
        var end: CGFloat { max(0, (view.documentView?.frame.height ?? 0) - view.contentView.bounds.height) }
        func scroll(to offset: CGFloat) {
            view.contentView.scroll(to: NSPoint(x: 0, y: offset))
            view.reflectScrolledClipView(view.contentView)
        }
        #endif

        var fromEnd: CGFloat { end - offset }
        var described: String { "offset \(offset), end \(end)" }
    }

    #if os(iOS)
    private func scrollView(in view: UIView) -> UIScrollView? {
        if let scroll = view as? UIScrollView { return scroll }
        for child in view.subviews { if let found = scrollView(in: child) { return found } }
        return nil
    }
    #else
    private func scrollView(in view: NSView) -> NSScrollView? {
        if let scroll = view as? NSScrollView { return scroll }
        for child in view.subviews { if let found = scrollView(in: child) { return found } }
        return nil
    }
    #endif

    @MainActor private final class Window: ObservableObject {
        @Published var height: CGFloat = 400
        /// The thread's width, which a test narrows as a panel resizing would.
        @Published var width: CGFloat = 390
    }

    /// Where the probed question's top is, below the top of the thread's
    /// view (decision 262), as the layout reports it.
    private final class Probe {
        var question: CGFloat?
        var thread: CGFloat?
        var top: CGFloat? {
            guard let question, let thread else { return nil }
            return question - thread
        }
    }

    private struct ProbedTop: PreferenceKey {
        static var defaultValue: CGFloat?
        static func reduce(value: inout CGFloat?, nextValue: () -> CGFloat?) { value = nextValue() ?? value }
    }

    /// The question the probe measures.
    private static let question = "Is it step free from the east entrance?"

    /// A thread of the host's turns, `window.height` tall, in a 390 by 640
    /// window.
    private struct FollowHost: View {
        @ObservedObject var thread: Thread
        @ObservedObject var window: Window
        let follow: Bool
        let probe: Probe
        var jump = true
        var reduceMotion = true

        var body: some View {
            VStack(spacing: 0) {
                KozmosAIMessageList(followLatest: follow, jumpToLatest: jump) {
                    ForEach(Array(thread.turns.enumerated()), id: \.offset) { _, turn in
                        if let reply = turn.reply {
                            KozmosAIMessage(reply.0, status: reply.1)
                        } else if case .visitor(let words) = turn {
                            if words.hasPrefix(KozmosAIMessageListTests.question) {
                                KozmosUserMessage(words).background(GeometryReader { geometry in
                                    Color.clear.preference(key: ProbedTop.self, value: geometry.frame(in: .global).minY)
                                })
                                .id(thread.remount[words, default: 0])
                            } else {
                                KozmosUserMessage(words).id(thread.remount[words, default: 0])
                            }
                        }
                    }
                }
                .onPreferenceChange(ProbedTop.self) { probe.question = $0 }
                // Decision 261's scroll lands at once: a runner may have
                // Reduce Motion either way.
                .environment(\._accessibilityReduceMotion, reduceMotion)
                .background(GeometryReader { geometry in
                    Color.clear.onAppear { probe.thread = geometry.frame(in: .global).minY }
                })
                .frame(width: window.width, height: window.height)
                Spacer(minLength: 0)
            }
        }
    }

    /// The assistant's turns only: decision 259's tests follow with no
    /// visitor's message in view, which decision 262 would hold at the top,
    /// and open at the end, where a visitor's message far up would open the
    /// thread at it (review round 1, fix 3).
    private static let earlier: [Turn] = (0..<12).map {
        .reply("Turn \($0): Boots is on Level 1, about 2 minutes' walk.", .complete)
    }

    /// A visitor's message far up, with the assistant's turns after it.
    private static let pharmacy = "Where is the pharmacy?"
    private static let withAQuestionUp: [Turn] = (0..<12).map {
        $0 == 3 ? .visitor(pharmacy) : .reply("Turn \($0): Boots is on Level 1, about 2 minutes' walk.", .complete)
    }

    private static let longReply = String(repeating: "Boots is on Level 1, past the food court, next to the lifts. ", count: 8)

    /// A reply that grows by far more than 16 and still fits under its
    /// question in the 400 window. One that does not stops at the question
    /// (decision 262), as `longReply` does on a Mac.
    private static let fittingReply = String(repeating: "Boots is on Level 1, past the food court, next to the lifts. ", count: 5)

    /// Hosts a thread of `turns`, `follow`ing or not, and hands its scroll to
    /// `body`.
    @MainActor private func withThread(
        _ turns: [Turn] = earlier, follow: Bool = true, probe: Probe = Probe(),
        _ body: (Thread, Window, Scroll) async throws -> Void
    ) async throws {
        let thread = Thread(turns)
        let window = Window()
        #if os(iOS)
        let root = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 640))
        root.rootViewController = UIHostingController(
            rootView: FollowHost(thread: thread, window: window, follow: follow, probe: probe).frame(width: 390, height: 640))
        root.makeKeyAndVisible()
        defer { root.isHidden = true }
        await kozmosAssistantSettle()
        let found = try XCTUnwrap(scrollView(in: root), "no scroll view")
        #else
        let hosting = NSHostingView(
            rootView: FollowHost(thread: thread, window: window, follow: follow, probe: probe).frame(width: 390, height: 640))
        hosting.frame = CGRect(x: 0, y: 0, width: 390, height: 640)
        let root = NSWindow(contentRect: hosting.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        root.appearance = NSAppearance(named: .aqua)
        root.isReleasedWhenClosed = false
        root.contentView = hosting
        root.orderFront(nil)
        defer { root.close() }
        await kozmosAssistantSettle()
        let found = try XCTUnwrap(scrollView(in: hosting), "no scroll view")
        #endif
        let scroll = Scroll(view: found)
        XCTAssertGreaterThan(scroll.end, 200, "the thread is taller than its window: \(scroll.described)")
        try await body(thread, window, scroll)
    }

    /// The reader scrolls, and the thread settles. They scroll only once the
    /// thread is still. The thread asks for its own scroll, to where it opens
    /// or follows, on one layout, and SwiftUI makes it on a later one: a
    /// scroll made in one step between the two is undone by it, and the
    /// thread never hears the reader left. Two tests here failed so on CI,
    /// one with the reader back at the end ("offset 800.0, end 800.0" after
    /// a scroll to 100), and with the settle in `inspectAccessibility` taken
    /// out, the narrowing test failed so in both of two runs. These tests are
    /// about what the thread does once the reader has left, so the reader
    /// leaves when nothing is on its way. A reader's one step in that gap,
    /// as VoiceOver's three-finger scroll is, being undone is the thread's
    /// own gap: GAP-522, open, whose test comes with its fix.
    @MainActor private func scroll(_ scroll: Scroll, to offset: CGFloat) async {
        await still(scroll)
        scroll.scroll(to: offset)
        await kozmosAssistantSettle()
    }

    /// Waits until the thread has stopped moving: its place and its end the
    /// same over five layout passes, 20 ms apart, each forced, so a scroll
    /// the thread has called has landed. Fails if it never does in 3 s.
    @MainActor private func still(_ scroll: Scroll) async {
        var last = (scroll.offset, scroll.end)
        var same = 0
        let start = Date()
        while same < 5, Date().timeIntervalSince(start) < 3 {
            try? await Task.sleep(nanoseconds: 20_000_000)
            scroll.view.window?.layoutIfNeeded()
            let now = (scroll.offset, scroll.end)
            same = abs(now.0 - last.0) < 0.5 && abs(now.1 - last.1) < 0.5 ? same + 1 : 0
            last = now
        }
        XCTAssertGreaterThanOrEqual(same, 5, "the thread never stopped moving for the reader to scroll: \(scroll.described)")
    }

    /// How long `holds` took to hold, read every 20 ms for up to `seconds`,
    /// or nil if it never did. The hosted thread hears its geometry a layout
    /// pass or more after a change, which a slow runner takes longer than
    /// `kozmosAssistantSettle`'s 300 ms to make: a state that comes late is
    /// told from one that never comes. A wait past 300 ms is printed.
    @MainActor private func waited(
        _ what: String, _ seconds: Double = 3, until holds: () -> Bool
    ) async -> Double? {
        let start = Date()
        while !holds() {
            guard Date().timeIntervalSince(start) < seconds else { return nil }
            try? await Task.sleep(nanoseconds: 20_000_000)
        }
        let took = Date().timeIntervalSince(start)
        if took > 0.3 { print("KozmosAIMessageListTests: \(what) after \(Int(took * 1000)) ms") }
        return took
    }

    /// How long `holds` held before it first did not, read every 20 ms over
    /// `seconds`, or nil if it held throughout (round 6): a state that must
    /// not come is told from one that comes late, on a slow runner, only by
    /// watching for it.
    @MainActor private func held(_ seconds: Double = 1.5, while holds: () -> Bool) async -> Double? {
        let start = Date()
        while Date().timeIntervalSince(start) < seconds {
            if !holds() { return Date().timeIntervalSince(start) }
            try? await Task.sleep(nanoseconds: 20_000_000)
        }
        return holds() ? nil : seconds
    }

    /// It opens at its end, and while the reader is there it follows a new
    /// turn and a reply that grows, even by far more than 16 at once: at the
    /// end is judged from before the growth.
    @MainActor func testAtTheEndItFollowsANewTurnAndAReplyThatGrows() async throws {
        try await withThread { thread, _, scroll in
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "as it opens: \(scroll.described)")
            thread.turns.append(.reply("Boots", .streaming))
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "a new turn: \(scroll.described)")
            let before = scroll.end
            thread.turns[thread.turns.count - 1] = .reply(Self.longReply, .streaming)
            await kozmosAssistantSettle()
            XCTAssertGreaterThan(scroll.end - before, 100, "the reply grew by far more than 16: \(scroll.described)")
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "a reply that grew: \(scroll.described)")
        }
    }

    /// The last turn ends 16 above the thread's bottom at its end, its bottom
    /// padding, as on the web and on Android: the scroll view's own stack put
    /// 8 more under it.
    @MainActor func testTheLastTurnEndsSixteenAboveTheThreadsBottom() async throws {
        final class Read { var turn = CGFloat.nan; var thread = CGFloat.nan }
        let read = Read()
        struct Bottom: View {
            let heard: (CGFloat) -> Void
            var body: some View {
                GeometryReader { geometry in
                    let bottom = geometry.frame(in: .global).maxY
                    Color.clear.onAppear { heard(bottom) }.onChange(of: bottom) { heard($0) }
                }
            }
        }
        let view = KozmosAIMessageList {
            Text("A turn").frame(height: 900).background(Bottom { read.turn = $0 })
        }
        .frame(width: 390, height: 400)
        .background(Bottom { read.thread = $0 })
        #if os(iOS)
        let root = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 640))
        root.rootViewController = UIHostingController(rootView: view)
        root.makeKeyAndVisible()
        defer { root.isHidden = true }
        #else
        let root = NSWindow(contentRect: CGRect(x: 0, y: 0, width: 390, height: 640), styleMask: [.borderless], backing: .buffered, defer: false)
        root.isReleasedWhenClosed = false
        root.contentView = NSHostingView(rootView: view)
        root.orderFront(nil)
        defer { root.close() }
        #endif
        _ = await waited("the thread at its end") { abs(read.thread - read.turn - 16) < 0.5 }
        XCTAssertEqual(read.thread - read.turn, 16, accuracy: 0.5)
    }

    /// N2's testItFollowsGrowthEvenAfterTheReaderScrolledUp, turned round by
    /// decision 259: a reader who scrolled up keeps their place, offset and
    /// all, as a turn arrives and a reply grows.
    @MainActor func testAReaderWhoScrolledUpKeepsTheirPlaceAsTheThreadGrows() async throws {
        try await withThread { thread, _, scroll in
            await self.scroll(scroll, to: 120)
            XCTAssertEqual(scroll.offset, 120, accuracy: 1, "scrolled up: \(scroll.described)")
            thread.turns.append(.reply("Boots", .streaming))
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, 120, accuracy: 1, "a new turn: \(scroll.described)")
            thread.turns[thread.turns.count - 1] = .reply(Self.longReply, .streaming)
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, 120, accuracy: 1, "a reply that grew: \(scroll.described)")
        }
    }

    /// Within 16 of the end is the end, so scrolling back down resumes
    /// following; 40 short of it is not.
    @MainActor func testScrollingBackToTheEndResumesFollowing() async throws {
        try await withThread { thread, _, scroll in
            await self.scroll(scroll, to: scroll.end - 40)
            let place = scroll.offset
            thread.turns.append(.reply("Beside gate 12.", .complete))
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, place, accuracy: 1, "40 from the end: \(scroll.described)")

            await self.scroll(scroll, to: scroll.end - 10)
            thread.turns.append(.reply("Open until 22:00.", .complete))
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "10 from the end: \(scroll.described)")
        }
    }

    /// Its window shrinking (the keyboard opening under the input, a panel
    /// resizing) keeps a reader at the end there, with no visitor's message
    /// in view, and leaves a scrolled-up reader where they are.
    @MainActor func testTheWindowShrinkingAtTheEndStaysAtTheEnd() async throws {
        try await withThread { _, window, scroll in
            window.height = 250
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "at the end: \(scroll.described)")

            await self.scroll(scroll, to: 80)
            window.height = 200
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, 80, accuracy: 1, "scrolled up: \(scroll.described)")
        }
    }

    /// Followed off, it never scrolls: not as it opens, grows, shrinks, or
    /// the visitor sends. The product scrolls it.
    @MainActor func testWithFollowLatestOffAHostedThreadNeverScrolls() async throws {
        try await withThread(follow: false) { thread, window, scroll in
            XCTAssertEqual(scroll.offset, 0, accuracy: 1, "as it opens: \(scroll.described)")
            thread.turns.append(.reply(Self.longReply, .streaming))
            await kozmosAssistantSettle()
            window.height = 250
            await kozmosAssistantSettle()
            thread.turns.append(.visitor("Thanks"))
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, 0, accuracy: 1, "after all of it: \(scroll.described)")
        }
    }

    /// Answered by the owner, 17 Dec: a message the visitor sends brings the
    /// thread to its end, and the reply after it is followed from there. A
    /// turn that is not the visitor's leaves a scrolled-up reader in place.
    @MainActor func testTheVisitorsMessageBringsTheThreadToItsEnd() async throws {
        try await withThread { thread, _, scroll in
            await self.scroll(scroll, to: 100)
            thread.turns.append(.reply("Also on Level 2.", .complete))
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, 100, accuracy: 1, "an assistant turn: \(scroll.described)")

            thread.turns.append(.visitor("Is it step free?"))
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "the visitor's message: \(scroll.described)")

            thread.turns.append(.reply("Yes", .streaming))
            await kozmosAssistantSettle()
            thread.turns[thread.turns.count - 1] = .reply(Self.fittingReply, .streaming)
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "the reply after it: \(scroll.described)")
        }
    }

    /// A visitor's message the thread already holds never pulls the reader
    /// down: not as they scroll past it, nor as the thread is drawn again
    /// with the same turns, nor as it appears again, mounted anew where it
    /// was (review round 1, fixes 5 and 6: its `onAppear` runs twice).
    @MainActor func testAVisitorsMessageAlreadyThereNeverPullsTheReaderDown() async throws {
        try await withThread(Self.withAQuestionUp) { thread, _, scroll in
            for offset: CGFloat in [300, 160, 40, 0, 90] {
                await self.scroll(scroll, to: offset)
                XCTAssertEqual(scroll.offset, offset, accuracy: 1, "scrolled to \(offset): \(scroll.described)")
            }
            let same = thread.turns
            thread.turns = same
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, 90, accuracy: 1, "the same turns again: \(scroll.described)")
            thread.remount[Self.pharmacy, default: 0] += 1
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, 90, accuracy: 1, "it appeared again: \(scroll.described)")
        }
    }

    // MARK: Review round 1

    /// Fix 2: the reader leaves the end with any move up: 5 up from the end,
    /// the thread grows, and they stay where they are.
    @MainActor func testAReaderWhoMovesUpFiveFromTheEndKeepsTheirPlace() async throws {
        try await withThread { thread, _, scroll in
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "as it opens: \(scroll.described)")
            await self.scroll(scroll, to: scroll.end - 5)
            let place = scroll.offset
            thread.turns.append(.reply("Beside gate 12.", .complete))
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, place, accuracy: 1, "moved up 5: \(scroll.described)")
        }
    }

    /// Fix 3: a question and its whole answer arriving together are read
    /// from the question, 16 below the top.
    @MainActor func testAQuestionAndItsWholeAnswerArrivingTogetherAreReadFromTheQuestion() async throws {
        let probe = Probe()
        try await withThread(probe: probe) { thread, _, scroll in
            thread.turns += [.visitor(Self.question), .reply(Self.reply(64), .complete)]
            await kozmosAssistantSettle()
            XCTAssertEqual(try XCTUnwrap(probe.top), 16, accuracy: 1, "the question at the top: \(scroll.described)")
            XCTAssertGreaterThan(scroll.fromEnd, 100, "the rest is below the fold: \(scroll.described)")
        }
    }

    /// Fix 3: a message taller than the window lands with its top 16 below
    /// the top.
    @MainActor func testASentMessageTallerThanTheWindowLandsWithItsTopAtTheTop() async throws {
        let probe = Probe()
        let tall = Self.question + " " + String(
            repeating: "I need step-free access from the east entrance with a pushchair. ", count: 20)
        try await withThread(probe: probe) { thread, _, scroll in
            await self.scroll(scroll, to: 100)
            thread.turns.append(.visitor(tall))
            await kozmosAssistantSettle()
            XCTAssertEqual(try XCTUnwrap(probe.top), 16, accuracy: 1, "its top at the top: \(scroll.described)")
            XCTAssertGreaterThan(scroll.fromEnd, 50, "its end below the fold: \(scroll.described)")
        }
    }

    /// Fix 3: it opens where a send would take it, so a thread reopened in
    /// the middle of a long reply is read from its question.
    @MainActor func testItOpensWhereASendWouldTakeIt() async throws {
        let probe = Probe()
        let turns = Array(Self.earlier.prefix(4)) + [.visitor(Self.question), .reply(Self.reply(64), .streaming)]
        try await withThread(turns, probe: probe) { _, _, scroll in
            XCTAssertEqual(try XCTUnwrap(probe.top), 16, accuracy: 1, "opened at the question: \(scroll.described)")
            XCTAssertGreaterThan(scroll.fromEnd, 100, "the rest is below the fold: \(scroll.described)")
        }
    }

    /// Fix 4: a reader at the end stays there as the window shrinks, as far
    /// as decision 262 allows: a shrink that makes the reply too long to
    /// show with its question holds the question 16 below the top.
    @MainActor func testAWindowShrinkingUnderAQuestionInViewHoldsItAtTheTop() async throws {
        let probe = Probe()
        try await withThread(probe: probe) { thread, window, scroll in
            thread.turns += [.visitor(Self.question), .reply("Yes, by the north entrance.", .complete)]
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "the send: \(scroll.described)")
            XCTAssertGreaterThan(try XCTUnwrap(probe.top), 100, "the question well in view")
            window.height = 100
            await kozmosAssistantSettle()
            XCTAssertEqual(try XCTUnwrap(probe.top), 16, accuracy: 1, "held at the top: \(scroll.described)")
        }
    }

    /// Fix 5: older history inserted above sends nothing: a reader at the top
    /// stays there.
    @MainActor func testOlderHistoryInsertedAboveSendsNothing() async throws {
        try await withThread(Self.withAQuestionUp) { thread, _, scroll in
            await self.scroll(scroll, to: 0)
            thread.turns.insert(contentsOf: [.visitor("Where are the toilets?"), .reply("By gate 3.", .complete)], at: 0)
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, 0, accuracy: 1, "older history: \(scroll.described)")
        }
    }

    /// Fix 5: a visitor's message mounted again where it was, its key
    /// changed, sends nothing; one appended does.
    @MainActor func testAMessageMountedAgainWhereItWasSendsNothing() async throws {
        try await withThread { thread, _, scroll in
            thread.turns += [.visitor(Self.pharmacy), .reply("Boots, on Level 1.", .complete)]
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "appended: \(scroll.described)")
            await self.scroll(scroll, to: 100)
            thread.remount[Self.pharmacy, default: 0] += 1
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, 100, accuracy: 1, "mounted again: \(scroll.described)")
        }
    }

    /// Fix 5: the message following holds is the visitor's lowest, not the
    /// last mounted.
    @MainActor func testFollowingHoldsTheLowestMessageNotTheLastMounted() async throws {
        let probe = Probe()
        try await withThread(probe: probe) { thread, _, scroll in
            thread.turns += [.visitor(Self.pharmacy), .reply("Boots, on Level 1.", .complete)]
            await kozmosAssistantSettle()
            thread.turns += [.visitor(Self.question)]
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "the send: \(scroll.described)")
            // The earlier message is mounted again: the last mounted.
            thread.remount[Self.pharmacy, default: 0] += 1
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "not a send: \(scroll.described)")
            thread.turns.append(.reply(Self.reply(64), .streaming))
            await kozmosAssistantSettle()
            XCTAssertEqual(try XCTUnwrap(probe.top), 16, accuracy: 1, "held at the lowest: \(scroll.described)")
        }
    }

    // MARK: A sent question is read from the top (decision 262)

    private static func reply(_ sentences: Int) -> String {
        String(repeating: "Yes, by the north entrance, past the lifts. ", count: sentences)
    }

    /// A long reply is followed until the visitor's question reaches the top,
    /// 16 below it, then grows below the fold; a short one is followed as
    /// before. No spacer: the question gets there by the reply's growth.
    @MainActor func testALongReplyIsFollowedUntilItsQuestionReachesTheTop() async throws {
        let probe = Probe()
        try await withThread(probe: probe) { thread, _, scroll in
            await self.scroll(scroll, to: 100)
            thread.turns.append(.visitor(Self.question))
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "the send: \(scroll.described)")

            thread.turns.append(.reply("Yes", .streaming))
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "a short reply: \(scroll.described)")
            let shortTop = try XCTUnwrap(probe.top, "the question was measured")
            XCTAssertGreaterThan(shortTop, 16, "the question is well in view")

            // About 28 a sentence: the question is 270 down with one.
            for sentences in [4, 16, 32, 64] {
                thread.turns[thread.turns.count - 1] = .reply(Self.reply(sentences), .streaming)
                await kozmosAssistantSettle()
                XCTAssertGreaterThanOrEqual(try XCTUnwrap(probe.top), 15, "\(sentences) sentences: \(scroll.described)")
            }
            XCTAssertEqual(try XCTUnwrap(probe.top), 16, accuracy: 1, "the question at the top: \(scroll.described)")
            XCTAssertGreaterThan(scroll.fromEnd, 100, "the rest is below the fold: \(scroll.described)")
        }
    }

    /// Once the reader has scrolled the question above the top, ordinary
    /// following (decision 259) applies.
    @MainActor func testOnceTheQuestionIsAboveTheTopTheThreadFollowsAsBefore() async throws {
        let probe = Probe()
        try await withThread(probe: probe) { thread, _, scroll in
            thread.turns.append(.visitor(Self.question))
            await kozmosAssistantSettle()
            thread.turns.append(.reply(Self.reply(64), .streaming))
            await kozmosAssistantSettle()
            XCTAssertEqual(try XCTUnwrap(probe.top), 16, accuracy: 1, "held: \(scroll.described)")

            await self.scroll(scroll, to: scroll.end)
            XCTAssertLessThan(try XCTUnwrap(probe.top), 0, "the reader read on: the question is above the top")
            thread.turns[thread.turns.count - 1] = .reply(Self.reply(72), .streaming)
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "followed: \(scroll.described)")
        }
    }

    // The thread's name and its turns' names are
    // InteractionTests.testAssistantThreadIsNamedAndItsTurnsAreFound's: a
    // unit process's walk stops at a SwiftUI scroll view.

    // MARK: Jump to latest, hosted (decision 261)

    #if os(iOS)
    /// The control, as VoiceOver finds it: none at the end; scrolled up, it
    /// is "Jump to latest", a button, with no value until a turn arrives
    /// below, then "New messages below". Activated, the thread lands at its
    /// end, the control goes, and following resumes. Each state the thread's
    /// reports bring is waited for, up to 3 s (`waited`): on CI's slow runner
    /// one read 300 ms after hosting found the control still shown at the
    /// end (round 5).
    @MainActor func testTheJumpControlShowsWithItsNewsAndLandsAtTheEnd() async throws {
        let thread = Thread(Self.earlier)
        let host = FollowHost(thread: thread, window: Window(), follow: true, probe: Probe())
        try await inspectAccessibility(host, size: CGSize(width: 390, height: 640)) { root in
            let scroll = Scroll(view: try XCTUnwrap(self.scrollView(in: root), "no scroll view"))
            let named = { self.accessibilityElements(root).filter { $0.accessibilityLabel == "Jump to latest" } }
            let shown = { named().isEmpty ? "no control" : "the control shown" }
            let opened = await self.waited("opened at the end with no control") {
                scroll.end > 200 && scroll.fromEnd <= 16 && named().isEmpty
            }
            XCTAssertNotNil(opened, "at the end with no control, within 3 s: \(scroll.described), \(shown())")
            await self.scroll(scroll, to: 100)
            _ = await self.waited("the control shown") { !named().isEmpty }
            let control = try XCTUnwrap(named().first, "scrolled up:\n\(self.describeAccessibility(root))")
            XCTAssertTrue(control.accessibilityTraits.contains(.button))
            XCTAssertEqual(control.accessibilityValue ?? "", "", "nothing new yet")
            thread.turns.append(.reply("Boots is open until 22:00.", .complete))
            let news = await self.waited("the news") { named().first?.accessibilityValue == "New messages below" }
            XCTAssertNotNil(news, "New messages below, within 3 s: \(String(describing: named().first?.accessibilityValue))")
            XCTAssertEqual(scroll.offset, 100, accuracy: 1, "the reader kept their place: \(scroll.described)")
            XCTAssertTrue(named().first?.accessibilityActivate() ?? false, "the control took no press")
            let landed = await self.waited("landed") { abs(scroll.fromEnd) <= 1 && named().isEmpty }
            XCTAssertNotNil(landed, "landed with the control gone, within 3 s: \(scroll.described), \(shown())")
            let end = scroll.end
            thread.turns.append(.reply(Self.longReply, .streaming))
            let following = await self.waited("following again") { scroll.end > end + 50 && abs(scroll.fromEnd) <= 1 }
            XCTAssertNotNil(following, "following again, within 3 s: \(scroll.described)")
        }
    }

    /// Review round 2, fix 1, hosted: pressed under Reduce Motion, an
    /// instant scroll, as a reply streams under the visitor's question, the
    /// jump releases decision 262's hold. The reply, growing on past the
    /// window, is followed to the end, and the question goes above the top,
    /// where without the jump it stops 16 below it
    /// (testALongReplyIsFollowedUntilItsQuestionReachesTheTop). The reply is
    /// short as the jump lands, so the question is still in view and the
    /// hold would apply: jumped to the end of a reply already far below the
    /// fold, the question is above the top and there is nothing to hold.
    ///
    /// The animated jump, and the reply's growth aiming it again on its way,
    /// cannot be proven here: this window has no scene, SwiftUI runs no
    /// animation in it, and an animated scroll never moves
    /// (`inspectAccessibility`). InteractionTests'
    /// testTheAnimatedJumpLandsAtTheEndAsAReplyStreamsUnderTheQuestion
    /// proves them in the interaction host, a real app.
    @MainActor func testTheJumpLandsAtTheEndAsAReplyStreamsUnderTheQuestion() async throws {
        let thread = Thread(Self.earlier)
        let probe = Probe()
        let host = FollowHost(thread: thread, window: Window(), follow: true, probe: probe, reduceMotion: true)
        try await inspectAccessibility(host, size: CGSize(width: 390, height: 640)) { root in
            let scroll = Scroll(view: try XCTUnwrap(self.scrollView(in: root), "no scroll view"))
            let named = { self.accessibilityElements(root).filter { $0.accessibilityLabel == "Jump to latest" } }
            let shown = { named().isEmpty ? "no control" : "the control shown" }
            var end = scroll.end
            thread.turns.append(.visitor(Self.question))
            let asked = await self.waited("the question sent") { scroll.end > end && abs(scroll.fromEnd) <= 1 }
            XCTAssertNotNil(asked, "the question in, at the end, within 3 s: \(scroll.described)")
            end = scroll.end
            thread.turns.append(.reply(Self.reply(2), .streaming))
            let started = await self.waited("the reply started") {
                scroll.end > end && probe.top != nil && abs(scroll.fromEnd) <= 1
            }
            XCTAssertNotNil(started, "the reply under the question, at the end, within 3 s: \(scroll.described)")
            // The reader moves up a little as the reply starts.
            await self.scroll(scroll, to: scroll.offset - 100)
            _ = await self.waited("the control shown") { !named().isEmpty }
            let control = try XCTUnwrap(named().first, "the control shows, scrolled up: \(scroll.described)")
            XCTAssertTrue(control.accessibilityActivate(), "the control took no press")
            let landed = await self.waited("landed") { abs(scroll.fromEnd) <= 1 && named().isEmpty }
            XCTAssertNotNil(landed, "landed with the control gone, within 3 s: \(scroll.described), \(shown())")
            let question = try XCTUnwrap(probe.top)
            XCTAssertTrue((0..<400).contains(question), "the question is in view at the end, for the hold to apply: \(question)")
            var held: [String] = []
            for sentences in stride(from: 6, through: 42, by: 4) {
                end = scroll.end
                thread.turns[thread.turns.count - 1] = .reply(Self.reply(sentences), .streaming)
                let followed = await self.waited("followed at \(sentences) sentences") {
                    scroll.end > end + 0.5 && abs(scroll.fromEnd) <= 1
                }
                if followed == nil {
                    held.append("\(sentences) sentences: \(scroll.described), the question at \(probe.top ?? .nan)")
                    break
                }
            }
            XCTAssertEqual(held, [], "following on, to the end, each step within 3 s")
            XCTAssertLessThan(try XCTUnwrap(probe.top), 0, "the question went above the top: the hold is released")
        }
    }

    /// Review round 2, fix 4: the thread narrowing under a reader scrolled
    /// up rewraps its turns taller, which is not news; a turn added below is.
    @MainActor func testTheThreadNarrowingBringsNoNewsATurnBelowDoes() async throws {
        let thread = Thread(Self.earlier)
        let window = Window()
        let host = FollowHost(thread: thread, window: window, follow: true, probe: Probe())
        try await inspectAccessibility(host, size: CGSize(width: 390, height: 640)) { root in
            let scroll = Scroll(view: try XCTUnwrap(self.scrollView(in: root), "no scroll view"))
            let named = { self.accessibilityElements(root).filter { $0.accessibilityLabel == "Jump to latest" } }
            await self.scroll(scroll, to: 100)
            _ = await self.waited("the control shown") { !named().isEmpty }
            XCTAssertEqual(try XCTUnwrap(named().first, "the control shows, scrolled up: \(scroll.described)").accessibilityValue ?? "", "", "nothing new yet")
            let before = scroll.end
            window.width = 240
            let rewrapped = await self.waited("rewrapped") { scroll.end > before }
            XCTAssertNotNil(rewrapped, "the turns rewrapped taller, within 3 s: \(scroll.described)")
            // Nothing is to come, and a slow runner's late report would bring
            // it after any one read: the reader's place and the control's
            // words are watched for 1.5 s.
            var broke = ""
            let lasted = await self.held {
                if abs(scroll.offset - 100) > 1 {
                    broke = "the reader kept their place: \(scroll.described)"
                } else if named().isEmpty {
                    broke = "still away: the control went"
                } else if let value = named().first?.accessibilityValue, !value.isEmpty {
                    broke = "a rewrap is no news: \(value)"
                }
                return broke.isEmpty
            }
            XCTAssertNil(lasted, "\(broke), after \(Int((lasted ?? 0) * 1000)) ms")
            thread.turns.append(.reply("Boots is open until 22:00.", .complete))
            let news = await self.waited("the news") { named().first?.accessibilityValue == "New messages below" }
            XCTAssertNotNil(news, "New messages below, within 3 s: \(String(describing: named().first?.accessibilityValue))")
        }
    }

    /// `jumpToLatest: false` draws no control, wherever the reader is.
    @MainActor func testWithJumpToLatestOffThereIsNoControl() async throws {
        let host = FollowHost(thread: Thread(Self.earlier), window: Window(), follow: true, probe: Probe(), jump: false)
        try await inspectAccessibility(host, size: CGSize(width: 390, height: 640)) { root in
            let scroll = Scroll(view: try XCTUnwrap(self.scrollView(in: root), "no scroll view"))
            await self.scroll(scroll, to: 100)
            XCTAssertTrue(
                self.accessibilityElements(root).filter { $0.accessibilityLabel == "Jump to latest" }.isEmpty,
                self.describeAccessibility(root))
        }
    }
    #endif
}
