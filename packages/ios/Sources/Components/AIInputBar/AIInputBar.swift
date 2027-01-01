import SwiftUI

/// What the visitor asks the assistant with, as React's AIInputBar (decision
/// 70, GAP-141): a field in a pill, the product's `trailing` control inside
/// it at its end, and send, 44 round, in the theme's fill. A 1-point rule
/// above it, in the border role, parts it from the thread.
///
/// Send, and the keyboard's Send key, call `onSubmit` with the words trimmed,
/// and only when there are some and the bar is not disabled: empty or white
/// space sends nothing. The product clears `text` itself, as React's does.
///
/// Voice is presentation only (decision 22): given `onVoiceStart`, a
/// microphone sits between the field and send and draws `voiceState`, as
/// React's does, and calls the product back; Kozmos never records, plays or
/// asks for the microphone. Its name is what a press does: start, or end
/// while connecting, listening or speaking, so a live conversation can always
/// be ended, offline too. Unavailable, or disabled while not live, it keeps
/// its place, says `voiceUnavailableLabel` and does nothing: a disabled
/// button, which VoiceOver finds and reads as dimmed, as React's
/// `aria-disabled` is, but a hardware keyboard's Tab passes over.
/// Each change of state is announced once, politely: the state's words, and
/// `voiceEndedLabel` only on going back to idle from a live state; the state
/// it is first drawn in is not announced. While live, the empty field shows
/// the state's words in place of `placeholder`.
public struct KozmosAIInputBar<Trailing: View>: View {
    @Binding var text: String
    let onSubmit: (String) -> Void
    let placeholder: String
    let sendLabel: String
    let inputLabel: String
    let disabled: Bool
    let focused: FocusState<Bool>.Binding?
    let onVoiceStart: (() -> Void)?
    let onVoiceEnd: (() -> Void)?
    let voiceState: KozmosAIVoiceState
    let voiceLabels: KozmosAIVoiceLabels
    let trailing: Trailing

    @FocusState private var ownFocus: Bool
    @Environment(\.kozmosAssistantSay) private var say
    @KozmosGenericClick private var tellClick
    @Environment(\.isEnabled) private var isEnabled

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    /// - Parameters:
    ///   - text: The visitor's words.
    ///   - onSubmit: Called with the words, trimmed, when the visitor sends
    ///     them: never with none.
    ///   - placeholder: Shown in the empty field.
    ///   - sendLabel: Send's name.
    ///   - inputLabel: The field's name.
    ///   - disabled: The field and send take nothing; the microphone is
    ///     unavailable unless a conversation is live.
    ///   - focused: The product's focus for the field, React's `inputRef`:
    ///     set it true to put the caret in the field.
    ///   - onVoiceStart: Called when the visitor starts a voice conversation;
    ///     nil draws no microphone (decision 37).
    ///   - onVoiceEnd: Called when the visitor ends one.
    ///   - voiceState: What the voice conversation is doing.
    ///   - voiceStartLabel ... voiceErrorLabel: React's eight voice labels,
    ///     with its words. An empty one is not announced.
    ///   - trailing: The product's control inside the field, at its end.
    public init(
        text: Binding<String>,
        onSubmit: @escaping (String) -> Void,
        placeholder: String = "Ask anything",
        sendLabel: String = "Send",
        inputLabel: String = "Ask the assistant",
        disabled: Bool = false,
        focused: FocusState<Bool>.Binding? = nil,
        onVoiceStart: (() -> Void)? = nil,
        onVoiceEnd: (() -> Void)? = nil,
        voiceState: KozmosAIVoiceState = .idle,
        voiceStartLabel: String = "Start voice conversation",
        voiceEndLabel: String = "End voice conversation",
        voiceConnectingLabel: String = "Connecting…",
        voiceListeningLabel: String = "Listening…",
        voiceSpeakingLabel: String = "Assistant is speaking…",
        voiceEndedLabel: String = "Voice conversation ended",
        voiceUnavailableLabel: String = "Voice conversation unavailable",
        voiceErrorLabel: String = "Voice conversation failed. Try again.",
        @ViewBuilder trailing: () -> Trailing
    ) {
        self._text = text
        self.onSubmit = onSubmit
        self.placeholder = placeholder
        self.sendLabel = sendLabel
        self.inputLabel = inputLabel
        self.disabled = disabled
        self.focused = focused
        self.onVoiceStart = onVoiceStart
        self.onVoiceEnd = onVoiceEnd
        self.voiceState = voiceState
        self.voiceLabels = KozmosAIVoiceLabels(
            start: voiceStartLabel, end: voiceEndLabel, connecting: voiceConnectingLabel,
            listening: voiceListeningLabel, speaking: voiceSpeakingLabel, ended: voiceEndedLabel,
            unavailable: voiceUnavailableLabel, error: voiceErrorLabel)
        self.trailing = trailing()
    }

    private var rules: KozmosAIInputBarRules {
        KozmosAIInputBarRules(text: text, disabled: drawsDisabled, voiceOn: onVoiceStart != nil,
                              voiceState: voiceState, labels: voiceLabels, placeholder: placeholder)
    }

    private var hasFocus: Bool { focused?.wrappedValue ?? ownFocus }

    public var body: some View {
        let rules = rules
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            fieldPill(rules)
            if rules.voiceOn {
                microphone(rules)
            }
            KozmosIconButton(mark: KozmosPartMark(part: "Send01", size: 20), variant: .default,
                             isDisabled: !rules.canSend, action: submit)
                .round()
                .accessibilityLabel(Text(sendLabel))
        }
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing150)
        // The line is over the 12, not in it.
        .padding(.top, 1)
        .frame(maxWidth: .infinity)
        .overlay(alignment: .top) { KozmosHairline() }
        .onChange(of: voiceState) { [voiceState] next in
            guard onVoiceStart != nil,
                  let message = KozmosAIInputBarRules.announcement(from: voiceState, to: next, labels: voiceLabels)
            else { return }
            say(message)
        }
    }

    private func submit() {
        guard let words = rules.submission else { return }
        onSubmit(words)
    }

    private func fieldPill(_ rules: KozmosAIInputBarRules) -> some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            field(rules)
            trailing
        }
        // 16 inside the pill's line, which is drawn inside its frame.
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200 + 1)
        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100)
        .frame(minHeight: 44)
        .background(Capsule().fill(drawsDisabled ? KozmosDisabledLook.fill
                                   : KozmosColors.primitivesColorsBackground0))
        .overlay(Capsule().strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
        // The ring round the whole pill while the field has focus, 2 wide and
        // 2 out, in the ring role, as React's focus-within draws it; React's
        // also rings it while a control in the pill has focus, a difference
        // the owner keeps (16 Dec).
        .overlay(
            Capsule()
                .stroke(KozmosColors.primitivesColorsTheme600, lineWidth: 2)
                .padding(-3)
                .opacity(hasFocus ? 1 : 0)
        )
        .kozmosOverKeyboard(hasFocus)
    }

    @ViewBuilder private func field(_ rules: KozmosAIInputBarRules) -> some View {
        // The field's name is `inputLabel`, as React's aria-label, and its
        // placeholder the prompt. The name is the accessibility label, as
        // Combobox's is: XCUI reads it on iOS 26.5 (InteractionTests'
        // testAssistantInputBarIsNamedForVoiceOver). A title with
        // labelsHidden() instead leaves the field unnamed there. A unit
        // test's walk sees no text field's name either way.
        let input = TextField(
            "", text: $text,
            prompt: .kozmosHint(rules.shownPlaceholder, disabled: drawsDisabled)
        )
        .kozmosWordsAtStart()
        .textFieldStyle(.plain)
        .kozmosFont(.small, lineBox: false)
        .foregroundColor(drawsDisabled ? KozmosDisabledLook.ink : KozmosInk.default)
        .tint(KozmosColors.primitivesColorsTheme600)
        .disabled(drawsDisabled)
        .submitLabel(.send)
        // The keyboard's Send is a press of the bar's, as Enter is on the web.
        .onSubmit {
            if rules.canSend { tellClick("default") }
            submit()
        }
        .frame(maxWidth: .infinity)
        .accessibilityLabel(Text(inputLabel))
        if let focused {
            input.focused(focused)
        } else {
            input.focused($ownFocus)
        }
    }

    private func microphone(_ rules: KozmosAIInputBarRules) -> some View {
        let look = rules.microphoneLook
        return Button {
            switch rules.microphonePress {
            case .start: onVoiceStart?()
            case .end: onVoiceEnd?()
            case .none: break
            }
        } label: {
            Group {
                if look.mark == .spinner {
                    KozmosSpinner(diameter: 20, color: look.ink)
                        .accessibilityHidden(true)
                } else {
                    KozmosPartMark(part: look.mark.rawValue, size: 20)
                }
            }
            .foregroundColor(look.ink)
            .frame(width: 44, height: 44)
            .background(Circle().fill(look.fill))
            .overlay(Circle().strokeBorder(look.edge, lineWidth: 1))
            .contentShape(Circle())
        }
        // Unavailable, a disabled button: VoiceOver still finds it, by its
        // name, and reads it dimmed, as React's aria-disabled is read; a
        // press does nothing either way. The plain style would also draw it
        // at half, over its own unavailable look, so this style dims nothing.
        // Unlike aria-disabled, a hardware keyboard's Tab passes over it.
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Circle()))
        .disabled(rules.unavailable)
        .accessibilityLabel(Text(rules.microphoneName))
    }
}

public extension KozmosAIInputBar where Trailing == EmptyView {
    /// A bar with nothing inside the field after the words.
    init(
        text: Binding<String>,
        onSubmit: @escaping (String) -> Void,
        placeholder: String = "Ask anything",
        sendLabel: String = "Send",
        inputLabel: String = "Ask the assistant",
        disabled: Bool = false,
        focused: FocusState<Bool>.Binding? = nil,
        onVoiceStart: (() -> Void)? = nil,
        onVoiceEnd: (() -> Void)? = nil,
        voiceState: KozmosAIVoiceState = .idle,
        voiceStartLabel: String = "Start voice conversation",
        voiceEndLabel: String = "End voice conversation",
        voiceConnectingLabel: String = "Connecting…",
        voiceListeningLabel: String = "Listening…",
        voiceSpeakingLabel: String = "Assistant is speaking…",
        voiceEndedLabel: String = "Voice conversation ended",
        voiceUnavailableLabel: String = "Voice conversation unavailable",
        voiceErrorLabel: String = "Voice conversation failed. Try again."
    ) {
        self.init(
            text: text, onSubmit: onSubmit, placeholder: placeholder, sendLabel: sendLabel,
            inputLabel: inputLabel, disabled: disabled, focused: focused, onVoiceStart: onVoiceStart,
            onVoiceEnd: onVoiceEnd, voiceState: voiceState, voiceStartLabel: voiceStartLabel,
            voiceEndLabel: voiceEndLabel, voiceConnectingLabel: voiceConnectingLabel,
            voiceListeningLabel: voiceListeningLabel, voiceSpeakingLabel: voiceSpeakingLabel,
            voiceEndedLabel: voiceEndedLabel, voiceUnavailableLabel: voiceUnavailableLabel,
            voiceErrorLabel: voiceErrorLabel, trailing: { EmptyView() })
    }
}

/// React's eight voice labels: the start, the end, and one for each change.
struct KozmosAIVoiceLabels: Equatable {
    var start = "Start voice conversation"
    var end = "End voice conversation"
    var connecting = "Connecting…"
    var listening = "Listening…"
    var speaking = "Assistant is speaking…"
    var ended = "Voice conversation ended"
    var unavailable = "Voice conversation unavailable"
    var error = "Voice conversation failed. Try again."

    /// A state's words, as React's `voiceWords`: none for idle.
    func words(_ state: KozmosAIVoiceState) -> String {
        switch state {
        case .idle: return ""
        case .connecting: return connecting
        case .listening: return listening
        case .speaking: return speaking
        case .unavailable: return unavailable
        case .error: return error
        }
    }
}

/// AIInputBar's rules, React's, kept apart from the drawing so they are
/// tested without a screen; Compose's `KozmosAIInputBarRules` says the same.
struct KozmosAIInputBarRules {
    var text: String
    var disabled = false
    var voiceOn = false
    var voiceState: KozmosAIVoiceState = .idle
    var labels = KozmosAIVoiceLabels()
    var placeholder = "Ask anything"

    /// Connecting, listening and speaking: a conversation is on.
    static func isLive(_ state: KozmosAIVoiceState) -> Bool {
        state == .connecting || state == .listening || state == .speaking
    }

    var live: Bool { Self.isLive(voiceState) }

    /// The words as sent: trimmed of white space and new lines.
    var trimmed: String { text.trimmingCharacters(in: .whitespacesAndNewlines) }

    /// Send is enabled, and the keyboard's Send sends, only with words.
    var canSend: Bool { !disabled && !trimmed.isEmpty }

    /// What `onSubmit` is called with, or nil: nothing is sent.
    var submission: String? { canSend ? trimmed : nil }

    /// The microphone takes no press: unavailable, or disabled while no
    /// conversation is live. A live one can always be ended.
    var unavailable: Bool { voiceState == .unavailable || (disabled && !live) }

    /// The empty field's words: a live state's, else `placeholder`.
    var shownPlaceholder: String {
        let words = labels.words(voiceState)
        return voiceOn && live && !words.isEmpty ? words : placeholder
    }

    /// The microphone's name: what a press does, or that it cannot.
    var microphoneName: String {
        if unavailable { return labels.unavailable.isEmpty ? labels.start : labels.unavailable }
        return live ? labels.end : labels.start
    }

    enum Press: Equatable { case start, end, none }

    /// What a press of the microphone calls.
    var microphonePress: Press {
        if unavailable { return .none }
        return live ? .end : .start
    }

    enum Mark: String { case microphone = "Microphone01", microphoneOff = "MicrophoneOff01", speaking = "VolumeMax", spinner }

    struct Look: Equatable {
        var mark: Mark
        var fill: Color
        var ink: Color
        var edge: Color
    }

    /// The microphone as React draws each state: the field's disabled look
    /// unavailable, the themed emotion's tint in a primary edge while live,
    /// the danger outline after a failure, and the card at rest.
    var microphoneLook: Look {
        let mark: Mark
        switch voiceState {
        case .connecting: mark = .spinner
        case .speaking: mark = .speaking
        default: mark = unavailable || voiceState == .error ? .microphoneOff : .microphone
        }
        if unavailable {
            return Look(mark: mark, fill: KozmosDisabledLook.fill, ink: KozmosDisabledLook.ink, edge: KozmosDisabledLook.edge)
        }
        if live {
            return Look(mark: mark, fill: KozmosColors.semanticsEmotionThemedSurface,
                        ink: KozmosColors.semanticsEmotionThemedOnsurface, edge: KozmosColors.primitivesColorsTheme600)
        }
        if voiceState == .error {
            return Look(mark: mark, fill: KozmosColors.primitivesColorsBackground0,
                        ink: KozmosColors.semanticsEmotionDangerText, edge: KozmosColors.semanticsEmotionDangerText)
        }
        return Look(mark: mark, fill: KozmosColors.primitivesColorsBackground0,
                    ink: KozmosInk.default, edge: KozmosColors.semanticsBorderSubtle)
    }

    /// What a change of state says, once, or nil: the new state's words,
    /// and on going back to idle, `ended` only from a live state. An empty
    /// label says nothing.
    static func announcement(from old: KozmosAIVoiceState, to new: KozmosAIVoiceState,
                             labels: KozmosAIVoiceLabels) -> String? {
        guard old != new else { return nil }
        let words = new != .idle ? labels.words(new) : (isLive(old) ? labels.ended : "")
        return words.isEmpty ? nil : words
    }
}

#if DEBUG
private struct KozmosAIInputBarPreview: View {
    @State var text = ""
    var state: KozmosAIVoiceState = .idle
    var voice = true
    var disabled = false

    var body: some View {
        KozmosAIInputBar(text: $text, onSubmit: { _ in text = "" }, disabled: disabled,
                         onVoiceStart: voice ? {} : nil, onVoiceEnd: {}, voiceState: state)
    }
}

#Preview("Empty, filled, disabled") {
    VStack(spacing: 0) {
        KozmosAIInputBarPreview(voice: false)
        KozmosAIInputBarPreview(text: "Where is the nearest pharmacy?", voice: false)
        KozmosAIInputBarPreview(voice: false, disabled: true)
    }
}

#Preview("Each voice state") {
    VStack(spacing: 0) {
        ForEach(KozmosAIVoiceState.allCases, id: \.self) { state in
            KozmosAIInputBarPreview(state: state)
        }
        KozmosAIInputBarPreview(disabled: true)
    }
}

#Preview("Right to left") {
    KozmosAIInputBar(text: .constant("أين أقرب صيدلية؟"), onSubmit: { _ in }, placeholder: "اسأل أي شيء",
                     sendLabel: "إرسال", inputLabel: "اسأل المساعد", onVoiceStart: {}, onVoiceEnd: {})
        .environment(\.layoutDirection, .rightToLeft)
}

#Preview("Dark, largest text") {
    VStack(spacing: 0) {
        KozmosAIInputBarPreview(state: .listening)
        KozmosAIInputBarPreview(state: .error)
    }
    .background(KozmosColors.primitivesColorsBackground0)
    // The subtree's scheme, not the window's (tokens:theme).
    .environment(\.colorScheme, .dark)
    .dynamicTypeSize(.accessibility3)
}
#endif
