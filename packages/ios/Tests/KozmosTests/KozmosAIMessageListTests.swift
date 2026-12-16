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
                    switch turn {
                    case .visitor(let words): KozmosUserMessage(words)
                    case .reply(let words, let status): KozmosAIMessage(words, status: status)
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
    /// nothing is announced.
    @MainActor func testLiveOffAnnouncesNothing() async throws {
        let ear = KozmosAssistantEar()
        let thread = Thread([])
        thread.live = false
        let close = await kozmosAssistantHost(Host(thread: thread, say: ear.say))
        defer { close() }
        thread.turns.append(.visitor("Where is the lift?"))
        thread.turns.append(.reply("Beside gate 12.", .complete))
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), [])
    }

    /// Outside a thread a turn says nothing of itself: React's log is the
    /// list.
    @MainActor func testATurnOutsideAThreadSaysNothing() async throws {
        let ear = KozmosAssistantEar()
        let close = await kozmosAssistantHost(
            VStack {
                KozmosUserMessage("Where is the lift?")
                KozmosAIMessage("Beside gate 12.")
            }
            .environment(\.kozmosAssistantSay, ear.say))
        defer { close() }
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

    /// The thread is a container named by its label; its turns are its own
    /// elements.
    @MainActor func testVoiceOverFindsTheThreadByItsLabel() async throws {
        let view = KozmosAIMessageList {
            KozmosUserMessage("Where is the lift?")
            KozmosAIMessage("Beside gate 12.")
        }
        try await inspectAccessibility(view) { window in
            let nodes = accessibilityNodes(window)
            XCTAssertTrue(nodes.contains { $0.accessibilityLabel == "Assistant conversation" })
            let labels = accessibilityElements(window).compactMap(\.accessibilityLabel)
            XCTAssertTrue(labels.contains("You said, Where is the lift?"))
            XCTAssertTrue(labels.contains("Assistant said, Beside gate 12."))
        }
    }
    #endif
}
