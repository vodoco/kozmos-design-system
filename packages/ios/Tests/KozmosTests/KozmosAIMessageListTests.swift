import SwiftUI
import XCTest
@testable import Kozmos
#if os(iOS)
import UIKit
#endif

/// Decision 70, GAP-141: React's AIMessageList on SwiftUI. The thread
/// announces each turn that arrives once, politely, never the words a reply
/// streams (P07), and follows its newest turn as React's does today
/// (GAP-064).
final class KozmosAIMessageListTests: XCTestCase {
    private typealias List = KozmosAIMessageList<EmptyView>

    /// React's rule: scroll to the end as the thread appears and each time
    /// it grows, while following; never when not.
    func testItFollowsAsReactsDoes() {
        XCTAssertTrue(List.follows(true, from: nil, to: 300))
        XCTAssertTrue(List.follows(true, from: 300, to: 340))
        XCTAssertTrue(List.follows(true, from: 340, to: 300))
        XCTAssertFalse(List.follows(true, from: 300, to: 300))
        XCTAssertFalse(List.follows(false, from: nil, to: 300))
        XCTAssertFalse(List.follows(false, from: 300, to: 900))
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

    #if os(iOS)
    // MARK: Following

    private func scrollView(in view: UIView) -> UIScrollView? {
        if let scroll = view as? UIScrollView { return scroll }
        for child in view.subviews { if let found = scrollView(in: child) { return found } }
        return nil
    }

    private func atEnd(_ scroll: UIScrollView) -> Bool {
        scroll.contentOffset.y + scroll.bounds.height - scroll.adjustedContentInset.bottom
            >= scroll.contentSize.height - 1
    }

    /// React's present rule (GAP-064 is open): the thread follows its growth
    /// even after the reader has scrolled up; with followLatest off it never
    /// scrolls. A fix to GAP-064 changes this test, knowingly.
    @MainActor func testItFollowsGrowthEvenAfterTheReaderScrolledUp() async throws {
        for follow in [true, false] {
            let thread = Thread((0..<12).map { .reply("Turn \($0): Boots is on Level 1, about 2 minutes' walk.", .complete) })
            let host = ThreadHost(thread: thread, follow: follow)
            let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 400))
            window.rootViewController = UIHostingController(rootView: host.frame(width: 390, height: 400))
            window.makeKeyAndVisible()
            defer { window.isHidden = true }
            await kozmosAssistantSettle()
            let scroll = try XCTUnwrap(scrollView(in: window), "no scroll view")
            XCTAssertEqual(atEnd(scroll), follow, "as it appeared, following \(follow)")
            scroll.setContentOffset(.zero, animated: false)
            await kozmosAssistantSettle()
            thread.turns.append(.reply("A new turn.", .complete))
            await kozmosAssistantSettle()
            XCTAssertEqual(atEnd(scroll), follow, "after growing, following \(follow)")
            if !follow { XCTAssertEqual(scroll.contentOffset.y, 0, accuracy: 1) }
        }
    }

    private struct ThreadHost: View {
        @ObservedObject var thread: Thread
        let follow: Bool

        var body: some View {
            KozmosAIMessageList(followLatest: follow) {
                ForEach(Array(thread.turns.enumerated()), id: \.offset) { _, turn in
                    if case .reply(let words, let status) = turn { KozmosAIMessage(words, status: status) }
                }
            }
        }
    }

    // The thread's name and its turns' names are
    // InteractionTests.testAssistantThreadIsNamedAndItsTurnsAreFound's: a
    // unit process's walk stops at a SwiftUI scroll view.
    #endif
}
