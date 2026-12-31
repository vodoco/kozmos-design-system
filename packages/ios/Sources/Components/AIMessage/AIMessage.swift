import SwiftUI

/// The assistant's turn in its thread, as React's AIMessage (decision 70,
/// GAP-141): its words in an outlined card at the start of the row, at most
/// 85% of it, as React's recipe draws them (decision 256), with the product's
/// `trailing` control beside the bubble and an `actionCard` under it.
///
/// `status` is the reply's state. Streaming, three dots in the primary colour
/// pulse before the words, as React's do, and rest at full strength while the
/// reader asks for less motion, as React's rest (decision 260). Timed out, the
/// words are `timedOutLabel` unless the product passes its own, in the muted
/// colour.
///
/// VoiceOver reads the bubble as one element: `speakerLabel`, then
/// `streamingLabel` while it streams, then the words: "Assistant said,
/// Assistant is replying". The speaker and the dots are never drawn and never
/// read twice. In a `KozmosAIMessageList` a reply that arrives after the
/// thread first appeared is announced once, and once more as it completes or
/// times out; the words it grows by while it streams are not announced, so a
/// reply is never read token by token (P07).
///
/// An answer in steps is built from its words and its lists, in the order they
/// are read, in place of one text (GAP-502):
///
/// ```swift
/// KozmosAIMessage(status: status, content: {
///     "To book a desk for tomorrow:"
///     KozmosList(marker: .number) {
///         KozmosListItem("Open the map and choose the second floor.")
///         KozmosListItem("Press Book.")
///     }
///     "The desk is held for fifteen minutes after its start."
/// })
/// ```
///
/// Each paragraph and each item is then an element of its own to VoiceOver,
/// the first of them read after the speaker, and the thread announces the
/// whole of it once, numbers too.
public struct KozmosAIMessage<Trailing: View, ActionCard: View>: View {
    let text: String?
    /// The reply's words and lists, where it was built from them.
    let blocks: [KozmosAIMessageBlock]
    let status: KozmosAIMessageStatus
    let streamingLabel: String
    let timedOutLabel: String
    let speakerLabel: String
    let trailing: Trailing
    let actionCard: ActionCard
    /// The space after the streaming dots, 8 at the default text size,
    /// growing with the words as React's `me-2` does.
    @ScaledMetric(relativeTo: .subheadline) private var dotsEnd: CGFloat = 8

    /// - Parameters:
    ///   - text: The reply's words, as they stream in; nil while there are
    ///     none.
    ///   - status: Complete by default; streaming while the words arrive;
    ///     timed out when the assistant did not reply in time.
    ///   - streamingLabel: Read after the speaker while the reply streams.
    ///   - timedOutLabel: The words of a reply that timed out with none of
    ///     its own.
    ///   - speakerLabel: Read before the words, never drawn. An empty string
    ///     leaves it out.
    ///   - trailing: The product's control beside the bubble: a speak-aloud
    ///     or copy button.
    ///   - actionCard: What the reply offers under the bubble, a
    ///     `KozmosActionCard`.
    public init(
        _ text: String? = nil,
        status: KozmosAIMessageStatus = .complete,
        streamingLabel: String = "Assistant is replying",
        timedOutLabel: String = "The assistant did not reply in time.",
        speakerLabel: String = "Assistant said",
        @ViewBuilder trailing: () -> Trailing,
        @ViewBuilder actionCard: () -> ActionCard
    ) {
        self.text = text
        self.blocks = []
        self.status = status
        self.streamingLabel = streamingLabel
        self.timedOutLabel = timedOutLabel
        self.speakerLabel = speakerLabel
        self.trailing = trailing()
        self.actionCard = actionCard()
    }

    /// A reply built from its words and its lists, with the product's control
    /// beside it and an action card under it.
    ///
    /// - Parameter content: The words, each string a paragraph of its own, and
    ///   the `KozmosList(marker:)`s among them, 8 apart. Let it grow as the
    ///   reply streams, an item at a time. Begin with a few words, so the dots
    ///   have a line to stand on.
    public init(
        status: KozmosAIMessageStatus = .complete,
        streamingLabel: String = "Assistant is replying",
        timedOutLabel: String = "The assistant did not reply in time.",
        speakerLabel: String = "Assistant said",
        @KozmosAIMessageContentBuilder content: () -> [KozmosAIMessageBlock],
        @ViewBuilder trailing: () -> Trailing,
        @ViewBuilder actionCard: () -> ActionCard
    ) {
        self.text = nil
        self.blocks = content()
        self.status = status
        self.streamingLabel = streamingLabel
        self.timedOutLabel = timedOutLabel
        self.speakerLabel = speakerLabel
        self.trailing = trailing()
        self.actionCard = actionCard()
    }

    /// What the bubble shows: the text, else, timed out, `timedOutLabel`.
    var words: String? { KozmosAssistantAnnouncement.words(text, status: status, timedOutLabel: timedOutLabel) }

    /// What VoiceOver reads for the bubble.
    var spoken: String {
        KozmosAssistantAnnouncement.reply(text, status: status, streamingLabel: streamingLabel,
                                          timedOutLabel: timedOutLabel, speakerLabel: speakerLabel)
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            KozmosTurnRowLayout(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                bubble
                trailing
            }
            actionCard
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        // The voice where the action card's title is read, in the same
        // update as the card, so a reply that arrives with its card says it.
        .overlayPreferenceValue(KozmosActionCardTitlesKey.self) { cards in
            Color.clear.preference(key: KozmosAssistantReplyPartsKey.self, value: KozmosAssistantReplyParts(cards: cards))
        }
        .overlayPreferenceValue(KozmosSaidWordsKey.self) { said in
            Color.clear.preference(key: KozmosAssistantReplyPartsKey.self, value: KozmosAssistantReplyParts(words: said.map(\.words)))
        }
        .overlayPreferenceValue(KozmosAssistantReplyPartsKey.self) { parts in
            Color.clear
                .allowsHitTesting(false)
                .accessibilityHidden(true)
                .modifier(KozmosAssistantTurnVoice(
                    said: said(parts),
                    status: { $0.status },
                    arrival: { $0.arrival },
                    change: { from, said in said.change(from: from) }
                ))
        }
        // The cards and the words are this turn's to say, not the thread's.
        .transformPreference(KozmosActionCardTitlesKey.self) { $0 = [] }
        .transformPreference(KozmosSaidWordsKey.self) { $0 = [] }
        .transformPreference(KozmosAssistantReplyPartsKey.self) { $0 = KozmosAssistantReplyParts() }
    }

    private func said(_ parts: KozmosAssistantReplyParts) -> KozmosAssistantReplySaid {
        KozmosAssistantReplySaid(
            text: blocks.isEmpty ? text : parts.text, status: status, streamingLabel: streamingLabel,
            timedOutLabel: timedOutLabel, speakerLabel: speakerLabel, cards: parts.cards)
    }

    @ViewBuilder private var bubble: some View {
        if blocks.isEmpty {
            card(line(words))
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: spoken))
        } else {
            card(paragraphs)
                .accessibilityElement(children: .contain)
        }
    }

    /// 16 and 12 inside the bubble's line, which is drawn inside its frame.
    private func card(_ inside: some View) -> some View {
        inside
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200 + 1)
            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing150 + 1)
            .background(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)
                    .fill(KozmosColors.primitivesColorsBackground0)
            )
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)
                    .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
            )
    }

    private var ink: Color { status == .timedOut ? KozmosColors.primitivesColorsForeground400 : KozmosInk.default }

    /// The dots, while it streams, and words beside them.
    private func line(_ words: String?) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: dotsEnd) {
            if status == .streaming {
                // The dots' bottom on the words' baseline, as React's
                // inline-flex row sits on it.
                KozmosStreamingDots()
            }
            if let words {
                Text(words)
                    .kozmosFont(.small)
                    .foregroundColor(ink)
                    .fixedSize(horizontal: false, vertical: true)
            } else if status == .streaming {
                // A line of the words' height and no width, so the bubble is
                // as tall as one line of words, as React's line box is.
                Text(verbatim: "\u{200B}").kozmosFont(.small)
            }
        }
    }

    /// The words and the lists, one under the other. The first says who is
    /// speaking before its own words; the dots stand before it, or on a line
    /// of their own over a list.
    private var paragraphs: some View {
        let lead = KozmosAssistantAnnouncement.spoken(speakerLabel, status == .streaming ? streamingLabel : nil)
        return VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            if status == .streaming, blocks.first?.words == nil {
                line(nil).accessibilityHidden(true)
            }
            ForEach(blocks.indices, id: \.self) { place in
                paragraph(blocks[place], isFirst: place == 0, lead: place == 0 ? lead : nil)
            }
        }
    }

    @ViewBuilder private func paragraph(_ block: KozmosAIMessageBlock, isFirst: Bool, lead: String?) -> some View {
        switch block.kind {
        case .words(let words):
            Group {
                if isFirst {
                    line(words)
                } else {
                    Text(words)
                        .kozmosFont(.small)
                        .foregroundColor(ink)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: KozmosAssistantAnnouncement.spoken(lead, words)))
            .preference(key: KozmosSaidWordsKey.self, value: [KozmosSaidWords(words: words)])
        case .list(let list):
            list
                .foregroundColor(ink)
                .environment(\.kozmosListLead, lead)
        }
    }
}

/// A paragraph or a list of an assistant's reply, which
/// `KozmosAIMessageContentBuilder` makes of a string or a `KozmosList`.
public struct KozmosAIMessageBlock {
    enum Kind {
        case words(String)
        case list(AnyView)
    }

    let kind: Kind

    var words: String? {
        if case .words(let words) = kind { return words }
        return nil
    }
}

/// Builds an assistant's reply from strings and `KozmosList(marker:)`s, in the
/// order they are read, with `if`, `switch` and `for` among them. It takes
/// nothing else, so that all a reply shows can also be read. An empty string is
/// no paragraph: a reply that streams may start with one.
@resultBuilder
public enum KozmosAIMessageContentBuilder {
    public static func buildExpression(_ words: String) -> [KozmosAIMessageBlock] {
        words.isEmpty ? [] : [KozmosAIMessageBlock(kind: .words(words))]
    }

    public static func buildExpression<Items: View>(_ list: KozmosList<Items>) -> [KozmosAIMessageBlock] {
        [KozmosAIMessageBlock(kind: .list(AnyView(list)))]
    }

    public static func buildBlock(_ blocks: [KozmosAIMessageBlock]...) -> [KozmosAIMessageBlock] { blocks.flatMap { $0 } }
    public static func buildOptional(_ blocks: [KozmosAIMessageBlock]?) -> [KozmosAIMessageBlock] { blocks ?? [] }
    public static func buildEither(first blocks: [KozmosAIMessageBlock]) -> [KozmosAIMessageBlock] { blocks }
    public static func buildEither(second blocks: [KozmosAIMessageBlock]) -> [KozmosAIMessageBlock] { blocks }
    public static func buildArray(_ blocks: [[KozmosAIMessageBlock]]) -> [KozmosAIMessageBlock] { blocks.flatMap { $0 } }
}

public extension KozmosAIMessage where Trailing == EmptyView, ActionCard == EmptyView {
    /// A reply with nothing beside or under it.
    init(
        _ text: String? = nil,
        status: KozmosAIMessageStatus = .complete,
        streamingLabel: String = "Assistant is replying",
        timedOutLabel: String = "The assistant did not reply in time.",
        speakerLabel: String = "Assistant said"
    ) {
        self.init(text, status: status, streamingLabel: streamingLabel, timedOutLabel: timedOutLabel,
                  speakerLabel: speakerLabel, trailing: { EmptyView() }, actionCard: { EmptyView() })
    }

    /// A reply built from its words and its lists, with nothing beside or
    /// under it.
    init(
        status: KozmosAIMessageStatus = .complete,
        streamingLabel: String = "Assistant is replying",
        timedOutLabel: String = "The assistant did not reply in time.",
        speakerLabel: String = "Assistant said",
        @KozmosAIMessageContentBuilder content: () -> [KozmosAIMessageBlock]
    ) {
        self.init(status: status, streamingLabel: streamingLabel, timedOutLabel: timedOutLabel,
                  speakerLabel: speakerLabel, content: content, trailing: { EmptyView() }, actionCard: { EmptyView() })
    }
}

public extension KozmosAIMessage where Trailing == EmptyView {
    /// A reply with an action card under it and nothing beside it.
    init(
        _ text: String? = nil,
        status: KozmosAIMessageStatus = .complete,
        streamingLabel: String = "Assistant is replying",
        timedOutLabel: String = "The assistant did not reply in time.",
        speakerLabel: String = "Assistant said",
        @ViewBuilder actionCard: () -> ActionCard
    ) {
        self.init(text, status: status, streamingLabel: streamingLabel, timedOutLabel: timedOutLabel,
                  speakerLabel: speakerLabel, trailing: { EmptyView() }, actionCard: actionCard)
    }

    /// A reply built from its words and its lists, with an action card under
    /// it and nothing beside it.
    init(
        status: KozmosAIMessageStatus = .complete,
        streamingLabel: String = "Assistant is replying",
        timedOutLabel: String = "The assistant did not reply in time.",
        speakerLabel: String = "Assistant said",
        @KozmosAIMessageContentBuilder content: () -> [KozmosAIMessageBlock],
        @ViewBuilder actionCard: () -> ActionCard
    ) {
        self.init(status: status, streamingLabel: streamingLabel, timedOutLabel: timedOutLabel,
                  speakerLabel: speakerLabel, content: content, trailing: { EmptyView() }, actionCard: actionCard)
    }
}

public extension KozmosAIMessage where ActionCard == EmptyView {
    /// A reply with the product's control beside it and nothing under it.
    init(
        _ text: String? = nil,
        status: KozmosAIMessageStatus = .complete,
        streamingLabel: String = "Assistant is replying",
        timedOutLabel: String = "The assistant did not reply in time.",
        speakerLabel: String = "Assistant said",
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(text, status: status, streamingLabel: streamingLabel, timedOutLabel: timedOutLabel,
                  speakerLabel: speakerLabel, trailing: trailing, actionCard: { EmptyView() })
    }

    /// A reply built from its words and its lists, with the product's control
    /// beside it and nothing under it.
    init(
        status: KozmosAIMessageStatus = .complete,
        streamingLabel: String = "Assistant is replying",
        timedOutLabel: String = "The assistant did not reply in time.",
        speakerLabel: String = "Assistant said",
        @KozmosAIMessageContentBuilder content: () -> [KozmosAIMessageBlock],
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(status: status, streamingLabel: streamingLabel, timedOutLabel: timedOutLabel,
                  speakerLabel: speakerLabel, content: content, trailing: trailing, actionCard: { EmptyView() })
    }
}

/// The three dots of a streaming reply, as React's: 6 by 6 pills in the
/// primary colour, 4 apart, at the default text size, growing with Dynamic
/// Type along the words' curve as React's rem and Compose's sp do; each
/// pulsing as Tailwind's `animate-pulse` does
/// (2 s, to half strength and back, `cubic-bezier(0.4, 0, 0.6, 1)`), the
/// second 150 ms and the third 300 ms after the first. At rest at full
/// strength while the reader asks for less motion. Hidden from VoiceOver: the
/// bubble says `streamingLabel`.
struct KozmosStreamingDots: View {
    @KozmosReduceMotion private var reduceMotion
    @Environment(\.kozmosAssistantMotion) private var motion
    @State private var start = Date()
    /// A dot's side and the space between dots, scaled with the words.
    @ScaledMetric(relativeTo: .subheadline) private var side: CGFloat = 6
    @ScaledMetric(relativeTo: .subheadline) private var gap: CGFloat = 4

    static let delays: [Double] = [0, 0.15, 0.3]
    static let period: Double = 2

    var moves: Bool { Self.moves(motion: motion, reduceMotion: reduceMotion) }

    /// Whether the dots pulse: unless the reader asks for less motion, or a
    /// snapshot turns motion off.
    static func moves(motion: Bool, reduceMotion: Bool) -> Bool { motion && !reduceMotion }

    var body: some View {
        Group {
            if moves {
                TimelineView(.animation) { context in
                    dots(at: context.date.timeIntervalSince(start))
                }
            } else {
                dots(at: nil)
            }
        }
        .accessibilityHidden(true)
    }

    private func dots(at elapsed: Double?) -> some View {
        HStack(spacing: gap) {
            ForEach(Self.delays.indices, id: \.self) { index in
                Capsule()
                    .fill(KozmosColors.primitivesColorsTheme600)
                    .frame(width: side, height: side)
                    .opacity(elapsed.map { Self.opacity(elapsed: $0, delay: Self.delays[index]) } ?? 1)
            }
        }
    }

    /// A dot's strength `elapsed` seconds in: full before its delay has
    /// passed, as a CSS animation with a delay and no fill is, then from full
    /// to half at the period's middle and back, eased each way.
    static func opacity(elapsed: Double, delay: Double) -> Double {
        guard elapsed >= delay else { return 1 }
        let phase = (elapsed - delay).truncatingRemainder(dividingBy: period) / period
        let half = phase < 0.5 ? phase * 2 : (phase - 0.5) * 2
        let eased = KozmosCubicBezier(0.4, 0, 0.6, 1).value(at: half)
        return phase < 0.5 ? 1 - 0.5 * eased : 0.5 + 0.5 * eased
    }
}

/// CSS's `cubic-bezier(x1, y1, x2, y2)`: the curve's y where its x is the
/// given progress, found by Newton's method, then bisection.
struct KozmosCubicBezier {
    let x1: Double, y1: Double, x2: Double, y2: Double

    init(_ x1: Double, _ y1: Double, _ x2: Double, _ y2: Double) {
        self.x1 = x1; self.y1 = y1; self.x2 = x2; self.y2 = y2
    }

    private func curve(_ t: Double, _ p1: Double, _ p2: Double) -> Double {
        let u = 1 - t
        return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t
    }

    private func slope(_ t: Double, _ p1: Double, _ p2: Double) -> Double {
        let u = 1 - t
        return 3 * u * u * p1 + 6 * u * t * (p2 - p1) + 3 * t * t * (1 - p2)
    }

    func value(at x: Double) -> Double {
        let x = min(max(x, 0), 1)
        var t = x
        for _ in 0..<8 {
            let error = curve(t, x1, x2) - x
            if abs(error) < 1e-6 { return curve(t, y1, y2) }
            let d = slope(t, x1, x2)
            if abs(d) < 1e-6 { break }
            t -= error / d
        }
        var low = 0.0, high = 1.0
        t = x
        for _ in 0..<32 {
            let value = curve(t, x1, x2)
            if abs(value - x) < 1e-6 { break }
            if value < x { low = t } else { high = t }
            t = (low + high) / 2
        }
        return curve(t, y1, y2)
    }
}

#if DEBUG
#Preview("The states") {
    VStack(spacing: 16) {
        KozmosAIMessage("Boots is on Level 1, about 2 minutes' walk.")
        KozmosAIMessage(status: .streaming)
        KozmosAIMessage("Boots is on", status: .streaming)
        KozmosAIMessage(status: .timedOut)
    }
    .padding(16)
}

#Preview("A long answer, with a result") {
    KozmosAIMessage(
        "The nearest pharmacy is Boots, on Level 1 beside gate 12. From here, take the lifts by the information desk down one floor, turn left and walk past the cafés; it is on your right, about 2 minutes away. It is open until 22:00 and has step-free access from the east entrance.",
        trailing: { KozmosIconButton(mark: KozmosPartMark(part: "VolumeMax", size: 16), action: {}).accessibilityLabel("Read aloud") },
        actionCard: {
            KozmosActionCard(title: "1 result") {
                KozmosPOIResultCard(
                    poi: KozmosPOIPresentation(id: "boots", name: "Boots", floorId: "l1", floorLabel: "Level 1", actions: []),
                    result: KozmosPOIResultPresentation(poiId: "boots", resultIndex: 1, floorId: "l1"),
                    onSelect: { _ in }
                )
            }
        }
    )
    .padding(16)
}

#Preview("Streaming, less motion") {
    KozmosAIMessage("Boots is on", status: .streaming)
        .padding(16)
        .environment(\.kozmosAssistantMotion, false)
}

#Preview("Right to left") {
    KozmosAIMessage("صيدلية بوتس في الطابق الأول.", status: .streaming, speakerLabel: "قال المساعد")
        .padding(16)
        .environment(\.layoutDirection, .rightToLeft)
}

#Preview("Dark, largest text") {
    VStack(spacing: 16) {
        KozmosAIMessage("Boots is on Level 1, about 2 minutes' walk.")
        KozmosAIMessage(status: .timedOut)
    }
    .padding(16)
    .background(KozmosColors.primitivesColorsBackground0)
    // The subtree's scheme, not the window's (tokens:theme).
    .environment(\.colorScheme, .dark)
    .dynamicTypeSize(.accessibility3)
}
#endif
