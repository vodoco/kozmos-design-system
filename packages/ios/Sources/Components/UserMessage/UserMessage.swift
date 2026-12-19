import SwiftUI

/// The visitor's turn in the assistant's thread, as React's UserMessage
/// (decision 70, GAP-141): the words in the theme's fill, at the end of the
/// row, at most 85% of it, as React's recipe draws them (decision 256).
///
/// VoiceOver reads the bubble as one element, `speakerLabel` first: "You
/// said, Where is the lift?". The speaker is read and never drawn (row 61);
/// an empty one leaves it out. In a `KozmosAIMessageList` a turn the visitor
/// adds after the thread first appeared is announced once, as React's log
/// reads a turn added to it.
///
/// Answered by the owner 17 Dec: a message the visitor sends brings the
/// thread to its end. Added to a `KozmosAIMessageList` below its turns, it
/// brings the thread there however far up the visitor had scrolled, or,
/// where the end would put it above the top, to the message 16 below the top,
/// so the message they just sent is in view and the reply after it is
/// followed (decisions 259 and 262, as React's UserMessage). Once, as it is
/// added: older history inserted above it, or the message mounted again
/// where it was, does not; nothing while the thread's `followLatest` is off,
/// and nothing outside a thread. While it is the visitor's lowest message
/// and in view, the thread never follows a reply so far that it goes above
/// the top: a long reply is read from this question (decision 262).
public struct KozmosUserMessage: View {
    let text: String
    let speakerLabel: String

    /// - Parameters:
    ///   - text: The visitor's words.
    ///   - speakerLabel: Read before the words, never drawn. "You said" by
    ///     default; an empty string leaves it out.
    public init(_ text: String, speakerLabel: String = "You said") {
        self.text = text
        self.speakerLabel = speakerLabel
    }

    public var body: some View {
        KozmosTurnRowLayout(spacing: 0, atEnd: true) {
            Text(text)
                .font(KozmosTypography.subheadline)
                .foregroundColor(KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle)
                .fixedSize(horizontal: false, vertical: true)
                .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
                .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing150)
                .background(
                    RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)
                        .fill(KozmosColors.primitivesColorsTheme500)
                )
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: KozmosAssistantAnnouncement.visitor(text, speakerLabel: speakerLabel)))
        }
        .frame(maxWidth: .infinity)
        .modifier(KozmosAssistantTurnVoice(
            said: KozmosAssistantAnnouncement.visitor(text, speakerLabel: speakerLabel),
            status: { _ in nil },
            arrival: { $0 }
        ))
        .modifier(KozmosVisitorBringsTheThreadToItsEnd())
    }
}

#if DEBUG
#Preview("Visitor's turn") {
    VStack(spacing: 16) {
        KozmosUserMessage("Where is the nearest pharmacy?")
        KozmosUserMessage("And is there step-free access to it from the east entrance, near the lifts by gate 12?")
    }
    .padding(16)
}

#Preview("Right to left") {
    KozmosUserMessage("أين أقرب صيدلية؟", speakerLabel: "قلت")
        .padding(16)
        .environment(\.layoutDirection, .rightToLeft)
}

#Preview("Dark, largest text") {
    KozmosUserMessage("Where is the nearest pharmacy?")
        .padding(16)
        .background(KozmosColors.primitivesColorsBackground0)
        // The subtree's scheme, not the window's (tokens:theme).
        .environment(\.colorScheme, .dark)
        .dynamicTypeSize(.accessibility3)
}
#endif
