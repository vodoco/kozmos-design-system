import SwiftUI

/// The assistant's thread, as React's AIMessageList (decision 70, GAP-141):
/// the turns, `KozmosUserMessage`s and `KozmosAIMessage`s, 16 apart in a
/// scrolling column padded 16 all round, taking the height its container
/// leaves, as React's `flex-1`.
///
/// It is a container VoiceOver names `label`, and React's log: a turn added
/// after the thread first appeared is announced once, politely, after what
/// VoiceOver is saying; a reply again as it completes or times out, never
/// for each word it streams (P07). The turns the thread appears with are not
/// news and are not announced. `live` false quiets it, as React's
/// `aria-live="off"`, while a voice conversation speaks the replies itself
/// (decision 22).
///
/// `followLatest`, on by default, keeps the newest turn in view while the
/// reader is at the end (decision 259): as the thread grows, a turn added or
/// a reply's words growing, it scrolls to the end while the reader is there,
/// within 16 of it, and leaves a reader who has scrolled up exactly where
/// they are, until a scroll down brings them back within 16. The reader
/// leaves the end with any move up, however small. When its own height
/// shrinks (the keyboard opening under the input, a panel resizing), a
/// reader at the end stays there, as far as decision 262 allows. Answered by
/// the owner 17 Dec: a message the visitor sends brings the thread to its
/// end. A `KozmosUserMessage` added below the turns brings it there wherever
/// the reader was, or, where the end would put the message above the top, to
/// the message 16 below the top: the message the visitor just sent is in
/// view, and the reply after it is followed from there. It opens the same
/// way. While the visitor's lowest message is in view, following never moves
/// it above the top, less the thread's top padding, 16 (decision 262): a
/// long reply scrolls up as it grows until its question reaches the top,
/// then grows below the fold. Off, it never scrolls by itself. Nothing it
/// announces depends on the scroll.
public struct KozmosAIMessageList<Content: View>: View {
    let label: String
    let followLatest: Bool
    let live: Bool
    let content: Content

    @State private var announcer = KozmosAssistantAnnouncer()
    @State private var seen = KozmosThreadSeen()

    /// - Parameters:
    ///   - label: What VoiceOver calls the thread.
    ///   - followLatest: Keep the newest turn in view while the reader is
    ///     at the end; a visitor's message brings the thread to its end.
    ///   - live: Announce the turns that arrive. Off while a voice
    ///     conversation speaks the replies itself.
    ///   - content: The turns, oldest first.
    public init(
        label: String = "Assistant conversation",
        followLatest: Bool = true,
        live: Bool = true,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.followLatest = followLatest
        self.live = live
        self.content = content()
    }

    private static var end: String { "kozmos-ai-message-list-end" }
    private static var space: String { "kozmos-ai-message-list" }

    public var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.vertical) {
                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
                    content
                }
                .padding(KozmosDimensions.primitivesLayoutSpacing200)
                .frame(maxWidth: .infinity, alignment: .topLeading)
                .background(GeometryReader { geometry in
                    Color.clear.preference(
                        key: KozmosThreadGeometryKey.self,
                        value: KozmosThreadReport(top: geometry.frame(in: .named(Self.space)).minY))
                })
                Color.clear.frame(height: 0).id(Self.end)
                    .background(GeometryReader { geometry in
                        Color.clear.preference(
                            key: KozmosThreadGeometryKey.self,
                            value: KozmosThreadReport(bottom: geometry.frame(in: .named(Self.space)).minY))
                    })
            }
            .coordinateSpace(name: Self.space)
            .background(GeometryReader { geometry in
                Color.clear.preference(key: KozmosThreadGeometryKey.self, value: KozmosThreadReport(window: geometry.size.height))
            })
            .modifier(KozmosThreadFollower(followLatest: followLatest, seen: seen) { move, window in
                switch move {
                case .end: proxy.scrollTo(Self.end, anchor: .bottom)
                case .sent(let mark):
                    // The mark is at the message's top: this puts it 16
                    // below the top of a window `window` tall.
                    proxy.scrollTo(mark, anchor: UnitPoint(x: 0.5, y: kozmosThreadSentTop / window))
                case .stay: break
                }
            })
            .environment(\.kozmosAssistantThread, KozmosAssistantThread(
                announcer: announcer, live: live, space: Self.space))
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(label))
        .onAppear {
            // After the turns it appeared with have each heard they were
            // there: a turn that appears after this is news.
            DispatchQueue.main.async { announcer.settled = true }
        }
    }
}

/// How near its bottom the reader must be for the thread to be at its end,
/// in points: the thread's own bottom padding, so the last turn is wholly in
/// view there (decision 259). React's and Compose's threads use the same 16.
let kozmosThreadEndSlack: CGFloat = 16

/// How far below the top of the view the visitor's lowest message stops as a
/// long reply is followed, in points: the thread's own top padding, so the
/// question sits where the first turn does (decision 262). React's and
/// Compose's threads use the same 16.
let kozmosThreadSentTop: CGFloat = 16

/// Where the thread scrolls: to its end, to the visitor's message 16 below
/// the top, or nowhere.
enum KozmosThreadMove: Equatable {
    case end
    case sent(KozmosSentMark)
    case stay
}

/// Where the reader is in the thread, as its layout reports it: how far they
/// have scrolled, how tall the turns are, and how tall the window onto them
/// is. What the reader can scroll to is `content - window`.
struct KozmosThreadGeometry: Equatable {
    var scrolled: CGFloat
    var content: CGFloat
    var window: CGFloat
}

/// What the thread's layout reports, a part at a time: the turns' top and
/// the end mark's place in the window, the window's height, and the top of
/// each visitor's message in the window (decision 262). Each is read by a
/// GeometryReader, which SwiftUI updates as the reader scrolls, back to
/// iOS 16.
struct KozmosThreadReport: Equatable {
    var top: CGFloat?
    var bottom: CGFloat?
    var window: CGFloat?
    var sent: [KozmosSentMark: CGFloat] = [:]

    /// The whole of it, once every part has been reported.
    var geometry: KozmosThreadGeometry? {
        guard let top, let bottom, let window else { return nil }
        return KozmosThreadGeometry(scrolled: -top, content: bottom - top, window: window)
    }
}

struct KozmosThreadGeometryKey: PreferenceKey {
    static var defaultValue = KozmosThreadReport()
    static func reduce(value: inout KozmosThreadReport, nextValue: () -> KozmosThreadReport) {
        let next = nextValue()
        value.top = next.top ?? value.top
        value.bottom = next.bottom ?? value.bottom
        value.window = next.window ?? value.window
        value.sent.merge(next.sent) { _, new in new }
    }
}

/// What the thread knows of its reader, kept between its layout's reports,
/// and what it does with each (decisions 259 and 262). Pure: the tests drive
/// it with reports.
struct KozmosThreadFollowing {
    /// The geometry of the last report.
    var geometry: KozmosThreadGeometry?
    /// Every visitor's message the thread has had: each is judged a send
    /// once, as it is first reported.
    var known: Set<KozmosSentMark> = []
    /// Whether the reader is at the end. Kept, not measured as the thread
    /// grows: by then the growth has moved the end away from a reader who
    /// was at it. They leave it the moment they scroll up, by any amount:
    /// the thread's growth never moves the scroll position, so a smaller one
    /// is theirs. They rejoin it when a scroll that does not move up brings
    /// them within 16 of the bottom.
    var atEnd = true

    /// What the thread does with `report`: nothing while it does not follow
    /// (`following` false), though it keeps count of where the reader is.
    ///
    /// - As it opens, it goes where a send would.
    /// - A visitor's message first reported at or below where the turns
    ///   ended before (the last content height, less the bottom padding) was
    ///   sent: the thread goes to its end, or to the message 16 below the
    ///   top, whichever is higher up. A message inserted above that line
    ///   (older history), or mounted again where one was, was not.
    /// - Otherwise, if it grew or its window changed size and the reader is
    ///   at the end, it follows, as far as `stop` says.
    mutating func next(_ report: KozmosThreadReport, following: Bool) -> KozmosThreadMove {
        guard let now = report.geometry, let top = report.top else { return .stay }
        let before = geometry
        geometry = now
        let fresh = report.sent.filter { !known.contains($0.key) }
        known.formUnion(report.sent.keys)
        guard following else { return .stay }
        guard let before else { return land(report) }
        let fromEnd = now.content - now.window - now.scrolled
        // A move up that ends at the very bottom is the thread clamping the
        // scroll as it shrank, not the reader.
        if now.scrolled < before.scrolled - 0.5 && fromEnd > 0.5 {
            atEnd = false
        } else if fromEnd <= kozmosThreadEndSlack {
            atEnd = true
        }
        let line = before.content - kozmosThreadEndSlack - 0.5
        if fresh.contains(where: { $0.value - top >= line }) { return land(report) }
        guard atEnd, now.content != before.content || now.window != before.window else { return .stay }
        return settle(Self.stop(at: now, sent: Self.lowest(report)?.top, seen: max(before.window, now.window)), report)
    }

    /// Where following takes the thread (decision 262), given where the top
    /// of the visitor's lowest message is in the window (`sent`, nil for
    /// none): to its end; or, where that would move the message from in view
    /// to above the top less 16, to the message 16 below the top; or nowhere,
    /// a message already nearer the top than 16 never moving. In view is
    /// judged in the larger of the window before and after it changed size
    /// (`seen`), so a window shrinking under a question in view holds it at
    /// the top too. A message out of view leaves decision 259 alone.
    static func stop(at geometry: KozmosThreadGeometry, sent: CGFloat?, seen window: CGFloat? = nil) -> KozmosThreadStop {
        guard let sent, sent >= 0, sent < max(geometry.window, window ?? 0) else { return .end }
        let end = geometry.content - geometry.window
        let held = geometry.scrolled + sent - kozmosThreadSentTop
        if held >= end { return .end }
        return held > geometry.scrolled ? .sent : .stay
    }

    /// Where a send, and opening, take the thread (decision 262): to its
    /// end, or to the visitor's lowest message 16 below the top, whichever
    /// is higher up. A message taller than the window lands with its top
    /// there. It may move up: never up is following's rule, not a send's.
    static func land(at geometry: KozmosThreadGeometry, sent: CGFloat?) -> KozmosThreadStop {
        guard let sent else { return .end }
        return geometry.scrolled + sent - kozmosThreadSentTop >= geometry.content - geometry.window ? .end : .sent
    }

    /// The visitor's lowest message in the report, the last in the thread's
    /// order, and where its top is in the window.
    static func lowest(_ report: KozmosThreadReport) -> (mark: KozmosSentMark, top: CGFloat)? {
        report.sent.max { $0.value < $1.value }.map { ($0.key, $0.value) }
    }

    private mutating func land(_ report: KozmosThreadReport) -> KozmosThreadMove {
        guard let geometry = report.geometry else { return .stay }
        return settle(Self.land(at: geometry, sent: Self.lowest(report)?.top), report)
    }

    /// The move, and whether it leaves the reader at the end: a move that
    /// stops short of it, more than 16 away, does not.
    private mutating func settle(_ stop: KozmosThreadStop, _ report: KozmosThreadReport) -> KozmosThreadMove {
        guard let geometry = report.geometry else { return .stay }
        let end = geometry.content - geometry.window
        switch stop {
        case .end:
            atEnd = true
            return .end
        case .sent:
            guard let lowest = Self.lowest(report) else { return .stay }
            let to = min(end, max(0, geometry.scrolled + lowest.top - kozmosThreadSentTop))
            atEnd = end - to <= kozmosThreadEndSlack
            return .sent(lowest.mark)
        case .stay:
            atEnd = end - geometry.scrolled <= kozmosThreadEndSlack
            return .stay
        }
    }
}

/// Where following takes the thread: see `KozmosThreadFollowing.stop`.
enum KozmosThreadStop: Equatable {
    case end, sent, stay
}

/// The thread's following, and its last report. A reference, so keeping
/// them as the reader scrolls draws nothing again.
final class KozmosThreadSeen {
    var following = KozmosThreadFollowing()
    var report: KozmosThreadReport?
}

/// Follows the thread as `KozmosThreadFollowing` says, handing each move
/// and the window's height to `move`.
private struct KozmosThreadFollower: ViewModifier {
    let followLatest: Bool
    let seen: KozmosThreadSeen
    let move: (KozmosThreadMove, CGFloat) -> Void

    func body(content: Content) -> some View {
        content
            .onPreferenceChange(KozmosThreadGeometryKey.self) { report in
                seen.report = report
                act(seen.following.next(report, following: followLatest), report)
            }
            .onChange(of: followLatest) { on in
                // Turned on, it goes where it would as it opens.
                guard on, let report = seen.report else { return }
                seen.following.geometry = nil
                act(seen.following.next(report, following: true), report)
            }
    }

    private func act(_ next: KozmosThreadMove, _ report: KozmosThreadReport) {
        guard next != .stay, let window = report.window else { return }
        move(next, window)
    }
}

#if DEBUG
#Preview("A conversation") {
    KozmosAIMessageList {
        KozmosUserMessage("Where is the nearest pharmacy?")
        KozmosAIMessage("Boots is on Level 1, about 2 minutes' walk.")
        KozmosUserMessage("Is it open now?")
        KozmosAIMessage(status: .streaming)
    }
    .frame(height: 420)
}

#Preview("Right to left") {
    KozmosAIMessageList(label: "محادثة المساعد") {
        KozmosUserMessage("أين أقرب صيدلية؟", speakerLabel: "قلت")
        KozmosAIMessage("صيدلية بوتس في الطابق الأول.", speakerLabel: "قال المساعد")
    }
    .frame(height: 320)
    .environment(\.layoutDirection, .rightToLeft)
}

#Preview("Dark, largest text") {
    KozmosAIMessageList {
        KozmosUserMessage("Where is the nearest pharmacy?")
        KozmosAIMessage("Boots is on Level 1, about 2 minutes' walk.")
    }
    .frame(height: 420)
    .background(KozmosColors.primitivesColorsBackground0)
    // The subtree's scheme, not the window's (tokens:theme).
    .environment(\.colorScheme, .dark)
    .dynamicTypeSize(.accessibility3)
}
#endif
