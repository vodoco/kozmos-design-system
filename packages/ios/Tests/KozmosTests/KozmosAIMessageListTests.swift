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
/// never so far that the visitor's latest message goes above the top
/// (decision 262).
final class KozmosAIMessageListTests: XCTestCase {
    private typealias List = KozmosAIMessageList<EmptyView>

    /// A thread 1000 tall in a 400 window, `scrolled` from its top: at its
    /// end at 600.
    private func at(_ scrolled: CGFloat, content: CGFloat = 1000, window: CGFloat = 400) -> KozmosThreadGeometry {
        KozmosThreadGeometry(scrolled: scrolled, content: content, window: window)
    }

    /// N2's testItFollowsAsReactsDoes, turned round by decision 259: the
    /// thread opens at its end and follows growth only from there, judged
    /// from before the growth; within 16 of the end is the end.
    func testItFollowsOnlyFromTheEnd() {
        XCTAssertTrue(List.follows(true, from: nil, to: at(0)), "as it opens")
        XCTAssertTrue(List.follows(true, from: at(600), to: at(600, content: 1040)), "at the end, a turn")
        // 400 more at once: after it the reader is 400 from the end; before
        // it they were at the end, and that is what counts.
        XCTAssertTrue(List.follows(true, from: at(600), to: at(600, content: 1400)), "at the end, 400 at once")
        XCTAssertTrue(List.follows(true, from: at(584), to: at(584, content: 1100)), "16 from the end")
        XCTAssertFalse(List.follows(true, from: at(583), to: at(583, content: 1100)), "17 from the end")
        XCTAssertFalse(List.follows(true, from: at(120), to: at(120, content: 1100)), "scrolled up")
        // A scroll alone never scrolls, to the end or away from it.
        XCTAssertFalse(List.follows(true, from: at(120), to: at(600)))
        XCTAssertFalse(List.follows(true, from: at(600), to: at(120)))
        // Back at the end, the next growth is followed.
        XCTAssertTrue(List.follows(true, from: at(600), to: at(600, content: 1100)), "scrolled back")
        // Where the reader is now counts, against the thread as it was: a
        // reader who scrolled up as it grew is not pulled down.
        XCTAssertFalse(List.follows(true, from: at(600), to: at(300, content: 1100)), "scrolled up as it grew")
    }

    /// Its window shrinking at the end (the keyboard, a panel resizing)
    /// keeps the reader at the end; scrolled up, it leaves them.
    func testItStaysAtTheEndWhenItsWindowShrinks() {
        XCTAssertTrue(List.follows(true, from: at(600), to: at(600, window: 250)), "at the end")
        XCTAssertFalse(List.follows(true, from: at(100), to: at(100, window: 250)), "scrolled up")
    }

    /// Followed off, it never scrolls.
    func testWithFollowLatestOffItNeverScrolls() {
        XCTAssertFalse(List.follows(false, from: nil, to: at(0)))
        XCTAssertFalse(List.follows(false, from: at(600), to: at(600, content: 1400)))
        XCTAssertFalse(List.follows(false, from: at(600), to: at(600, window: 250)))
    }

    /// The layout reports the turns' top and the end's place in the window
    /// a part at a time; the geometry is whole once all three are in.
    func testTheLayoutsReportMakesTheGeometry() {
        XCTAssertNil(KozmosThreadReport(top: 0, bottom: 1000).geometry)
        XCTAssertEqual(
            KozmosThreadReport(top: -120, bottom: 880, window: 400).geometry,
            KozmosThreadGeometry(scrolled: 120, content: 1000, window: 400))
        XCTAssertEqual(kozmosThreadEndSlack, 16, "the thread's own bottom padding")
    }

    /// Decision 262 (GAP-064): following stops where it would move the
    /// visitor's latest message from in view to above the top, less the
    /// thread's top padding, 16. A thread 1000 tall in a 400 window.
    func testFollowingHoldsTheVisitorsLatestMessageInView() {
        XCTAssertEqual(kozmosThreadSentTop, 16, "the thread's own top padding")
        XCTAssertEqual(List.stop(at: at(600), sent: nil), .end, "no message")
        // At 600 the end is 600 away: the message 350 down stops at 334.
        XCTAssertEqual(List.stop(at: at(0), sent: 350), .sent, "a long reply")
        // The end puts it 50 down: a short reply is followed.
        XCTAssertEqual(List.stop(at: at(550), sent: 100), .end, "a short reply")
        // 16 down, 16 from the end: the end would put it at the very top.
        XCTAssertEqual(List.stop(at: at(584), sent: 16), .stay, "16 down, near the end")
        XCTAssertEqual(List.stop(at: at(584), sent: 32), .end, "32 down, 16 from the end")
        // Nearer the top than 16, in view: never up, never further.
        XCTAssertEqual(List.stop(at: at(500), sent: 16), .stay, "16 down")
        XCTAssertEqual(List.stop(at: at(500), sent: 6), .stay, "6 down")
        // Out of view, decision 259 alone.
        XCTAssertEqual(List.stop(at: at(500), sent: -10), .end, "above the top")
        XCTAssertEqual(List.stop(at: at(100), sent: 400), .end, "below the window")
        // A message is reported by its place in the thread's reports.
        var report = KozmosThreadReport(top: -100, bottom: 900, window: 400)
        let mark = KozmosSentMark(id: UUID())
        report.sent[mark] = 250
        XCTAssertEqual(report.sent[mark], 250)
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

        var body: some View {
            VStack(spacing: 0) {
                KozmosAIMessageList(followLatest: follow) {
                    ForEach(Array(thread.turns.enumerated()), id: \.offset) { _, turn in
                        if let reply = turn.reply {
                            KozmosAIMessage(reply.0, status: reply.1)
                        } else if case .visitor(let words) = turn {
                            if words == KozmosAIMessageListTests.question {
                                KozmosUserMessage(words).background(GeometryReader { geometry in
                                    Color.clear.preference(key: ProbedTop.self, value: geometry.frame(in: .global).minY)
                                })
                            } else {
                                KozmosUserMessage(words)
                            }
                        }
                    }
                }
                .onPreferenceChange(ProbedTop.self) { probe.question = $0 }
                .background(GeometryReader { geometry in
                    Color.clear.onAppear { probe.thread = geometry.frame(in: .global).minY }
                })
                .frame(height: window.height)
                Spacer(minLength: 0)
            }
        }
    }

    /// The visitor's turns are the first few only: decision 259's tests
    /// follow with no visitor's message in view, which decision 262 would
    /// hold at the top.
    private static let earlier: [Turn] = (0..<12).map {
        $0 == 0 || $0 == 3
            ? .visitor("Question \($0): where is the pharmacy?")
            : .reply("Turn \($0): Boots is on Level 1, about 2 minutes' walk.", .complete)
    }

    private static let longReply = String(repeating: "Boots is on Level 1, past the food court, next to the lifts. ", count: 8)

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

    /// The reader scrolls, and the thread settles.
    @MainActor private func scroll(_ scroll: Scroll, to offset: CGFloat) async {
        scroll.scroll(to: offset)
        await kozmosAssistantSettle()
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
    /// resizing) keeps a reader at the end there, and leaves a scrolled-up
    /// reader where they are.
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
            thread.turns[thread.turns.count - 1] = .reply(Self.longReply, .streaming)
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.fromEnd, 0, accuracy: 1, "the reply after it: \(scroll.described)")
        }
    }

    /// A visitor's message the thread already holds never pulls the reader
    /// down: not as they scroll past it, nor as the thread is drawn again
    /// with the same turns.
    @MainActor func testAVisitorsMessageAlreadyThereNeverPullsTheReaderDown() async throws {
        try await withThread { thread, _, scroll in
            for offset: CGFloat in [300, 160, 40, 0, 90] {
                await self.scroll(scroll, to: offset)
                XCTAssertEqual(scroll.offset, offset, accuracy: 1, "scrolled to \(offset): \(scroll.described)")
            }
            let same = thread.turns
            thread.turns = same
            await kozmosAssistantSettle()
            XCTAssertEqual(scroll.offset, 90, accuracy: 1, "the same turns again: \(scroll.described)")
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
}
