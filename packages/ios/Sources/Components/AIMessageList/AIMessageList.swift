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
/// `followLatest`, on by default, keeps the newest turn in view: each time
/// the thread grows, a turn added or a reply's words growing, it scrolls to
/// the end, as React's does today, wherever the reader had scrolled to
/// (GAP-064 is open on that).
public struct KozmosAIMessageList<Content: View>: View {
    let label: String
    let followLatest: Bool
    let live: Bool
    let content: Content

    @State private var announcer = KozmosAssistantAnnouncer()

    /// - Parameters:
    ///   - label: What VoiceOver calls the thread.
    ///   - followLatest: Scroll to the newest turn as the thread grows.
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

    /// Whether the thread scrolls to its end: as it first appears and each
    /// time it grows, while it follows; never when it does not. React's
    /// MutationObserver rule, read by the thread's height.
    static func follows(_ followLatest: Bool, from old: CGFloat?, to new: CGFloat) -> Bool {
        guard followLatest else { return false }
        guard let old else { return true }
        return new != old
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
                    Color.clear.preference(key: KozmosThreadHeightKey.self, value: geometry.size.height)
                })
                Color.clear.frame(height: 0).id(Self.end)
            }
            .modifier(KozmosThreadFollower(followLatest: followLatest) {
                proxy.scrollTo(Self.end, anchor: .bottom)
            })
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .environment(\.kozmosAssistantThread, KozmosAssistantThread(announcer: announcer, live: live))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(label))
        .onAppear {
            // After the turns it appeared with have each heard they were
            // there: a turn that appears after this is news.
            DispatchQueue.main.async { announcer.settled = true }
        }
    }
}

private struct KozmosThreadHeightKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

/// Scrolls the thread to its end when `KozmosAIMessageList.follows` says so.
private struct KozmosThreadFollower: ViewModifier {
    let followLatest: Bool
    let scroll: () -> Void
    @State private var height: CGFloat?

    func body(content: Content) -> some View {
        content
            .onPreferenceChange(KozmosThreadHeightKey.self) { next in
                let follows = KozmosAIMessageList<EmptyView>.follows(followLatest, from: height, to: next)
                height = next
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
