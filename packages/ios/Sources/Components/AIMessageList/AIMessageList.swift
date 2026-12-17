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
/// `KozmosUserMessage` added to it brings it there wherever the reader was: the message the visitor just sent is in view, and the reply after it
/// is followed from there. Off, it never scrolls by itself. Where it scrolls
/// to is GAP-064, still open. Nothing it announces depends on the scroll.
public struct KozmosAIMessageList<Content: View>: View {
    let label: String
    let followLatest: Bool
    let live: Bool
    let content: Content

    @State private var announcer = KozmosAssistantAnnouncer()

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
            .modifier(KozmosThreadFollower(followLatest: followLatest) {
                proxy.scrollTo(Self.end, anchor: .bottom)
            })
            .environment(\.kozmosAssistantThread, KozmosAssistantThread(announcer: announcer, live: live) {
                // A visitor's message, added: decision 259's one exception.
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

/// Where the reader is in the thread, as its layout reports it: how far they
/// have scrolled, how tall the turns are, and how tall the window onto them
/// is. What the reader can scroll to is `content - window`.
struct KozmosThreadGeometry: Equatable {
    var scrolled: CGFloat
    var content: CGFloat
    var window: CGFloat
}

/// What the thread's layout reports, a part at a time: the turns' top and
/// the end mark's place in the window, and the window's height. Each is read
/// by a GeometryReader, which SwiftUI updates as the reader scrolls, back to
/// iOS 16.
struct KozmosThreadReport: Equatable {
    var top: CGFloat?
    var bottom: CGFloat?
    var window: CGFloat?

    /// The whole of it, once every part has been reported.
    var geometry: KozmosThreadGeometry? {
        guard let top, let bottom, let window else { return nil }
        return KozmosThreadGeometry(scrolled: -top, content: bottom - top, window: window)
    }
}

private struct KozmosThreadGeometryKey: PreferenceKey {
    static var defaultValue = KozmosThreadReport()
    static func reduce(value: inout KozmosThreadReport, nextValue: () -> KozmosThreadReport) {
        let next = nextValue()
        value.top = next.top ?? value.top
        value.bottom = next.bottom ?? value.bottom
        value.window = next.window ?? value.window
    }
}

/// The geometry the thread last saw. A reference, so keeping it as the
/// reader scrolls draws nothing again.
private final class KozmosThreadSeen {
    var geometry: KozmosThreadGeometry?
}

/// Scrolls the thread to its end when `KozmosAIMessageList.follows` says so.
private struct KozmosThreadFollower: ViewModifier {
    let followLatest: Bool
    let scroll: () -> Void
    @State private var seen = KozmosThreadSeen()

    func body(content: Content) -> some View {
        content
            .onPreferenceChange(KozmosThreadGeometryKey.self) { report in
                guard let next = report.geometry else { return }
                let follows = KozmosAIMessageList<EmptyView>.follows(followLatest, from: seen.geometry, to: next)
                seen.geometry = next
                if follows { scroll() }
            }
            .onChange(of: followLatest) { on in
                if on { scroll() }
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
