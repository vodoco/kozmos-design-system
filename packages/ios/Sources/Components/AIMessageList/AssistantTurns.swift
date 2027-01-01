import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// What the assistant's turns say to VoiceOver, as React's say to a screen
/// reader: the speaker first, read and never drawn (row 61), then the words.
/// Pure, so the rules are tested without a screen; Compose's
/// `KozmosAssistantAnnouncement` says the same.
enum KozmosAssistantAnnouncement {
    /// The parts read one after another, with a pause between: empty ones
    /// left out.
    static func spoken(_ parts: String?...) -> String {
        parts.compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ", ")
    }

    /// The words a reply shows, as React's `children ?? (timedOut ?
    /// timedOutLabel : null)`: its text, else, timed out, `timedOutLabel`.
    static func words(_ text: String?, status: KozmosAIMessageStatus, timedOutLabel: String) -> String? {
        text ?? (status == .timedOut ? timedOutLabel : nil)
    }

    /// Whether a reply streams with no word here yet: until then it says what
    /// the assistant is doing.
    static func waits(_ text: String?, status: KozmosAIMessageStatus) -> Bool {
        status == .streaming && (text ?? "").allSatisfy(\.isWhitespace)
    }

    /// A reply's bubble, as one element: who, that it is replying while it
    /// streams, and the words, or, before the first, `activity`.
    static func reply(
        _ text: String?, status: KozmosAIMessageStatus, activity: String? = nil,
        streamingLabel: String, timedOutLabel: String, speakerLabel: String
    ) -> String {
        spoken(speakerLabel, status == .streaming ? streamingLabel : nil,
               waits(text, status: status) ? activity : words(text, status: status, timedOutLabel: timedOutLabel))
    }

    /// The visitor's turn: "You said, Where is the lift?".
    static func visitor(_ text: String, speakerLabel: String) -> String {
        spoken(speakerLabel, text)
    }

    /// What a reply says when its status changes, once: its words as it
    /// completes or times out, that it is replying, and what it is doing, as
    /// it starts to stream.
    /// Never for the words a streaming reply grows by, which would be read
    /// token by token ("progress must not flood announcements", P07). Nil
    /// when nothing changed.
    static func forStatusChange(
        from: KozmosAIMessageStatus, to: KozmosAIMessageStatus, text: String?, activity: String? = nil,
        streamingLabel: String, timedOutLabel: String, speakerLabel: String
    ) -> String? {
        guard from != to else { return nil }
        if to == .streaming { return spoken(speakerLabel, streamingLabel, waits(text, status: to) ? activity : nil) }
        return reply(text, status: to, streamingLabel: streamingLabel,
                     timedOutLabel: timedOutLabel, speakerLabel: speakerLabel)
    }

    /// `message` with the titles of the reply's action cards after it, each
    /// its own sentence, as React's log reads a card added with its turn:
    /// "Assistant said, I found 2 pharmacies near you. 2 results". Nil and
    /// empty titles are left out.
    static func withCards(_ message: String?, titles: [String]) -> String? {
        guard var said = message else { return nil }
        for title in titles where !title.isEmpty {
            said += said.isEmpty ? title : (endsASentence(said) ? " " : ". ") + title
        }
        return said
    }

    /// Whether `words` end on a sentence's last mark, so the next sentence
    /// needs no full stop before it.
    static func endsASentence(_ words: String) -> Bool {
        guard let last = words.last else { return true }
        return ".!?…。！？؟".contains(last)
    }
}

/// What a reply says, as of one update: its words, status and labels, and
/// its action cards' titles. A turn's voice observes it whole and makes each
/// message from the value it changed to, so words that arrive with the
/// completion, in one update, are the words said.
struct KozmosAssistantReplySaid: Equatable {
    var text: String?
    var status: KozmosAIMessageStatus
    var activity: String?
    var streamingLabel: String
    var timedOutLabel: String
    var speakerLabel: String
    var cards: [String] = []

    /// As the reply arrives: the bubble's words, then its cards.
    var arrival: String? {
        KozmosAssistantAnnouncement.withCards(
            KozmosAssistantAnnouncement.reply(text, status: status, activity: activity, streamingLabel: streamingLabel,
                                              timedOutLabel: timedOutLabel, speakerLabel: speakerLabel),
            titles: cards)
    }

    /// What the assistant is doing, before the reply's first word.
    var doing: String? { KozmosAssistantAnnouncement.waits(text, status: status) ? activity : nil }

    /// As its status changes to this one from `from`: that it is replying,
    /// or, as it completes or times out, its words, then its cards.
    func change(from: KozmosAIMessageStatus) -> String? {
        let said = KozmosAssistantAnnouncement.forStatusChange(
            from: from, to: status, text: text, activity: activity, streamingLabel: streamingLabel,
            timedOutLabel: timedOutLabel, speakerLabel: speakerLabel)
        return status == .streaming ? said : KozmosAssistantAnnouncement.withCards(said, titles: cards)
    }
}

/// What a reply built from words and lists says of itself, as it is drawn:
/// each paragraph and each item of a list, in the order they are read, and
/// its action cards' titles.
struct KozmosAssistantReplyParts: Equatable {
    var words: [String] = []
    var cards: [String] = []

    /// The paragraphs and items as one text, each its own sentence: "To book
    /// a desk: 1. Open the map. 2. Press Book." Nil where there are none.
    var text: String? {
        guard var said = words.first else { return nil }
        for next in words.dropFirst() {
            said += (Self.pauses(said) ? " " : ". ") + next
        }
        return said
    }

    /// Whether `words` end on a mark a reader pauses at, "a window seat;" and
    /// "To book a desk:" too, and need no full stop after them.
    private static func pauses(_ words: String) -> Bool {
        KozmosAssistantAnnouncement.endsASentence(words) || words.last?.isPunctuation == true
    }
}

struct KozmosAssistantReplyPartsKey: PreferenceKey {
    static let defaultValue = KozmosAssistantReplyParts()
    static func reduce(value: inout KozmosAssistantReplyParts, nextValue: () -> KozmosAssistantReplyParts) {
        let next = nextValue()
        value.words += next.words
        value.cards += next.cards
    }
}

/// The titles of the action cards in a turn, which `KozmosActionCard`
/// publishes and `KozmosAIMessage` reads, to say with the reply.
struct KozmosActionCardTitlesKey: PreferenceKey {
    static var defaultValue: [String] = []
    static func reduce(value: inout [String], nextValue: () -> [String]) { value += nextValue() }
}

/// The thread's voice: what `KozmosAIMessageList` says as turns arrive, as
/// React's `role="log"`, `aria-live="polite"`. The list publishes it to its
/// turns; each says itself once, through it. A turn that was there as the
/// list first appeared is not news and says nothing.
final class KozmosAssistantAnnouncer {
    /// Set once the list has first appeared: a turn that appears after that
    /// is an arrival.
    var settled = false
}

/// The thread a turn is in, and whether it speaks: `live` off quiets it,
/// as React's `aria-live="off"` (decision 22). `sent` is a visitor's
/// message, added: the thread goes to its end (decision 259) and holds that
/// message in view as it follows (decision 262); nothing while the thread
/// does not follow. `space` is the coordinate space a message reports its
/// place in.
struct KozmosAssistantThread {
    let announcer: KozmosAssistantAnnouncer
    let live: Bool
    var space: String = ""
}

/// A visitor's message, for the thread to find: its place in the thread's
/// reports, and the mark at its top that the thread scrolls to.
struct KozmosSentMark: Hashable {
    let id: UUID
}

/// A turn of the thread's, a visitor's or the assistant's, and where it
/// stands: the same turn for as long as its view is, so a product gives its
/// turns ids of their own and not their places in a list.
struct KozmosTurnMark: Hashable {
    let id: UUID
}

struct KozmosTurnPlace: Equatable {
    var top: CGFloat
    var bottom: CGFloat
}

/// A visitor's message, added to a thread below its turns, brings it to its
/// end however far up the reader had scrolled (decision 259, answered by the
/// owner 17 Dec 2026), or to the message 16 below the top (decision 262).
/// The message reports where its top is in the thread, with a mark of its
/// own, and the thread judges it, once, as it is first reported: added below
/// where the turns ended before, it was sent; inserted above them, or
/// mounted again where one was, it was not. Scrolling past it, or the thread
/// drawn again with the same turns, reports no new mark. Nothing outside a
/// thread.
///
/// The thread holds the lowest of them in view as a reply grows (decision
/// 262), scrolling to the mark at its top with its `ScrollViewReader`.
struct KozmosVisitorBringsTheThreadToItsEnd: ViewModifier {
    @Environment(\.kozmosAssistantThread) private var thread
    @State private var mark = KozmosSentMark(id: UUID())

    func body(content: Content) -> some View {
        if let thread {
            content
                .background(alignment: .top) {
                    GeometryReader { geometry in
                        Color.clear.preference(
                            key: KozmosThreadGeometryKey.self,
                            value: KozmosThreadReport(sent: [mark: geometry.frame(in: .named(thread.space)).minY]))
                    }
                }
                .overlay(alignment: .top) {
                    // Where the thread scrolls to put the message 16 below
                    // the top of its view.
                    Color.clear.frame(width: 0, height: 0).id(mark).accessibilityHidden(true)
                }
        } else {
            content
        }
    }
}

private struct KozmosAssistantThreadKey: EnvironmentKey {
    static let defaultValue: KozmosAssistantThread? = nil
}

/// How the thread says what it has to say: VoiceOver's announcement, queued
/// after what it is saying, as a polite live region is; else a test's ear.
private struct KozmosAssistantSayKey: EnvironmentKey {
    static let defaultValue: (String) -> Void = kozmosAssistantPost
}

/// Whether a light passes over what the assistant is doing: on, unless the
/// reader asks for less motion. A snapshot turns it off, to draw it at rest.
private struct KozmosAssistantMotionKey: EnvironmentKey {
    static let defaultValue = true
}

/// Says `message` through VoiceOver, after what it is saying.
func kozmosAssistantPost(_ message: String) {
    #if canImport(UIKit)
    UIAccessibility.post(
        notification: .announcement,
        argument: NSAttributedString(string: message, attributes: [.accessibilitySpeechQueueAnnouncement: true]))
    #endif
}

extension EnvironmentValues {
    var kozmosAssistantThread: KozmosAssistantThread? {
        get { self[KozmosAssistantThreadKey.self] }
        set { self[KozmosAssistantThreadKey.self] = newValue }
    }

    var kozmosAssistantSay: (String) -> Void {
        get { self[KozmosAssistantSayKey.self] }
        set { self[KozmosAssistantSayKey.self] = newValue }
    }

    var kozmosAssistantMotion: Bool {
        get { self[KozmosAssistantMotionKey.self] }
        set { self[KozmosAssistantMotionKey.self] = newValue }
    }
}

/// A turn's voice in its thread: what `arrival` makes of `said` once, as
/// the turn first appears, if the thread was already on screen; then, for a
/// reply, what `change` makes of it each time its status changes, and between
/// two, before its first word, what the assistant is `doing` each time that
/// does, as React's log reads the new words. Nothing outside a
/// `KozmosAIMessageList`, which is where React's log is.
///
/// It observes `said` whole, not the status alone, and each message is made
/// from the value `said` changed to. Built from the turn's own properties
/// inside `onChange`'s closure, it said the update before's words: "Assistant
/// said" for a reply whose words came with its completion in one update
/// (measured on a Mac, 16 Dec 2026).
struct KozmosAssistantTurnVoice<Said: Equatable>: ViewModifier {
    let said: Said
    let status: (Said) -> KozmosAIMessageStatus?
    let arrival: (Said) -> String?
    var doing: (Said) -> String? = { _ in nil }
    var change: (KozmosAIMessageStatus, Said) -> String? = { _, _ in nil }

    @Environment(\.kozmosAssistantThread) private var thread
    @Environment(\.kozmosAssistantSay) private var say
    @State private var heard: KozmosAIMessageStatus??
    @State private var did: String?
    @State private var mark = KozmosTurnMark(id: UUID())

    func body(content: Content) -> some View {
        content
            // Where the turn stands, for the thread to keep the reader's
            // place by (GAP-393).
            .background {
                if let thread {
                    GeometryReader { geometry in
                        let frame = geometry.frame(in: .named(thread.space))
                        Color.clear.preference(
                            key: KozmosThreadGeometryKey.self,
                            value: KozmosThreadReport(turns: [mark: KozmosTurnPlace(top: frame.minY, bottom: frame.maxY)]))
                    }
                }
            }
            .onAppear {
                guard heard == nil else { return }
                heard = .some(status(said))
                did = doing(said)
                guard let thread, thread.announcer.settled else { return }
                speak(arrival(said), in: thread)
            }
            .onChange(of: said) { next in
                let to = status(next), does = doing(next), changes = does != did
                did = does
                guard case .some(let previous) = heard, let previous, let to, previous != to else {
                    heard = .some(to)
                    if changes, let thread { speak(does, in: thread) }
                    return
                }
                heard = .some(to)
                guard let thread else { return }
                speak(change(previous, next), in: thread)
            }
    }

    private func speak(_ message: String?, in thread: KozmosAssistantThread) {
        guard thread.live, let message, !message.isEmpty else { return }
        say(message)
    }
}

/// A bubble beside what follows it in its row: the bubble at most 85% of
/// the row, as React's `max-w-[85%]`, and as wide as its words below that;
/// whatever follows it (an assistant turn's `trailing`) after it, `spacing`
/// apart, tops aligned. At the row's start, or with `atEnd` its end, as the
/// visitor's turn sits. Placement is logical: SwiftUI mirrors it right to
/// left.
struct KozmosTurnRowLayout: Layout {
    var spacing: CGFloat
    var atEnd = false

    private func sizes(_ proposal: ProposedViewSize, _ subviews: Subviews) -> (bubble: CGSize, rest: [CGSize], width: CGFloat?) {
        let rest = subviews.dropFirst().map { $0.sizeThatFits(.unspecified) }
        let restWidth = rest.reduce(0) { $0 + $1.width + spacing }
        let width = proposal.width.flatMap { $0.isFinite ? $0 : nil }
        let cap = width.map { max(0, min($0 * 0.85, $0 - restWidth)) }
        let bubble = subviews.first?.sizeThatFits(ProposedViewSize(width: cap, height: nil)) ?? .zero
        return (CGSize(width: min(bubble.width, cap ?? bubble.width), height: bubble.height), rest, width)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard !subviews.isEmpty else { return .zero }
        let (bubble, rest, width) = sizes(proposal, subviews)
        let height = ([bubble.height] + rest.map(\.height)).max() ?? 0
        return CGSize(width: width ?? bubble.width + rest.reduce(0) { $0 + $1.width + spacing }, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard let first = subviews.first else { return }
        let (bubble, rest, _) = sizes(ProposedViewSize(width: bounds.width, height: nil), subviews)
        let used = bubble.width + rest.reduce(0) { $0 + $1.width + spacing }
        var x = atEnd ? bounds.maxX - used : bounds.minX
        first.place(at: CGPoint(x: x, y: bounds.minY), anchor: .topLeading,
                    proposal: ProposedViewSize(width: bubble.width, height: bubble.height))
        x += bubble.width
        for (subview, size) in zip(subviews.dropFirst(), rest) {
            x += spacing
            subview.place(at: CGPoint(x: x, y: bounds.minY), anchor: .topLeading, proposal: ProposedViewSize(size))
            x += size.width
        }
    }
}

/// One-point rule in the border role along an edge: React's `border-t` or
/// `border-b`.
struct KozmosHairline: View {
    var body: some View {
        Rectangle().fill(KozmosColors.semanticsBorderSubtle).frame(height: 1)
    }
}
