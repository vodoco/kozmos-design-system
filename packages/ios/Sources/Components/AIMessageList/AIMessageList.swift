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
/// a reply's words growing, it scrolls to the end if the reader was within
/// 16 of it before the growth, and leaves a reader who has scrolled up
/// exactly where they are, until they scroll back down. It opens at its end,
/// and stays there when its own height shrinks while the reader is there
/// (the keyboard opening under the input, a panel resizing). Answered by the
/// owner 17 Dec: a message the visitor sends brings the thread to its end. A
/// `KozmosUserMessage` added to it brings it there wherever the reader was:
/// the message the visitor just sent is in view, and the reply after it is
/// followed from there. While the visitor's latest message is in view,
/// following never moves it above the top, less the thread's top padding, 16
/// (decision 262): a long reply scrolls up as it grows until its question
/// reaches the top, then grows below the fold. Off, it never scrolls by
/// itself. Nothing it announces depends on the scroll.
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

    /// Whether the thread scrolls to its end, from where the reader was to
    /// where they are now (decision 259): as it first appears; and when it
    /// grew or its window changed size, if the reader was at the end before
    /// that — where they are now, against the thread as it was, since growth
    /// at the bottom moves the end away from a reader who was at it, and
    /// never moves the reader. A scroll alone never scrolls it. Never while
    /// it does not follow.
    static func follows(_ followLatest: Bool, from old: KozmosThreadGeometry?, to new: KozmosThreadGeometry) -> Bool {
        guard followLatest else { return false }
        guard let old else { return true }
        guard new.content != old.content || new.window != old.window else { return false }
        return old.content - new.scrolled - old.window <= kozmosThreadEndSlack
    }

    /// Where following takes the thread (decision 262), given where the top
    /// of the visitor's latest message is in the window (`sent`, nil for
    /// none): to its end; or, where that would move the message from in view
    /// to above the top less 16, to the message 16 below the top; or nowhere,
    /// a message already nearer the top than 16 never moving. A message out
    /// of view leaves decision 259 alone.
    static func stop(at geometry: KozmosThreadGeometry, sent: CGFloat?) -> KozmosThreadStop {
        guard let sent, sent >= 0, sent < geometry.window else { return .end }
        let end = geometry.content - geometry.window
        let held = geometry.scrolled + sent - kozmosThreadSentTop
        if held >= end { return .end }
        return held > geometry.scrolled ? .sent : .stay
    }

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
            .modifier(KozmosThreadFollower(
                followLatest: followLatest, seen: seen,
                toEnd: { proxy.scrollTo(Self.end, anchor: .bottom) },
                toSent: { mark, window in
                    // The mark is at the message's top: this puts it 16
                    // below the top of a window `window` tall.
                    proxy.scrollTo(mark, anchor: UnitPoint(x: 0.5, y: kozmosThreadSentTop / window))
                }))
            .environment(\.kozmosAssistantThread, KozmosAssistantThread(
                announcer: announcer, live: live, space: Self.space
            ) { mark in
                // A visitor's message, added: decision 259's one exception,
                // and the message decision 262 holds in view.
                seen.latest = mark
                if followLatest { proxy.scrollTo(Self.end, anchor: .bottom) }
            })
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

/// How far below the top of the view the visitor's latest message stops as a
/// long reply is followed, in points: the thread's own top padding, so the
/// question sits where the first turn does (decision 262). React's and
/// Compose's threads use the same 16.
let kozmosThreadSentTop: CGFloat = 16

/// Where following takes the thread: see `KozmosAIMessageList.stop`.
enum KozmosThreadStop: Equatable {
    case end, sent, stay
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

/// The geometry the thread last saw, and the visitor's latest message. A
/// reference, so keeping them as the reader scrolls draws nothing again.
final class KozmosThreadSeen {
    var geometry: KozmosThreadGeometry?
    var latest: KozmosSentMark?
}

/// Follows the thread when `KozmosAIMessageList.follows` says so, as far as
/// `KozmosAIMessageList.stop` says.
private struct KozmosThreadFollower: ViewModifier {
    let followLatest: Bool
    let seen: KozmosThreadSeen
    let toEnd: () -> Void
    let toSent: (KozmosSentMark, CGFloat) -> Void

    func body(content: Content) -> some View {
        content
            .onPreferenceChange(KozmosThreadGeometryKey.self) { report in
                guard let next = report.geometry else { return }
                let opening = seen.geometry == nil
                let follows = KozmosAIMessageList<EmptyView>.follows(followLatest, from: seen.geometry, to: next)
                seen.geometry = next
                guard follows else { return }
                // It opens at its end, whatever it opens with: no message
                // was sent.
                if opening { return toEnd() }
                // A message no longer in the thread reports nothing.
                let latest = seen.latest
                switch KozmosAIMessageList<EmptyView>.stop(at: next, sent: latest.flatMap { report.sent[$0] }) {
                case .end: toEnd()
                case .sent: if let latest { toSent(latest, next.window) }
                case .stay: break
                }
            }
            .onChange(of: followLatest) { on in
                if on { toEnd() }
            }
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
