import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 70, GAP-141, decision 22: React's AIInputBar on SwiftUI. Words
/// are sent trimmed and never empty; the microphone draws React's voice
/// states, is named for what a press does, and each change of state is
/// announced once, as React's status region says it.
final class KozmosAIInputBarTests: XCTestCase {
    private typealias R = KozmosAIInputBarRules

    // MARK: Sending

    func testEmptyOrWhiteSpaceNeverSendsAndWordsAreSentTrimmed() {
        XCTAssertNil(R(text: "").submission)
        XCTAssertNil(R(text: "   ").submission)
        XCTAssertNil(R(text: " \n\t ").submission)
        XCTAssertFalse(R(text: "  ").canSend)
        XCTAssertEqual(R(text: "  Where is the lift?\n").submission, "Where is the lift?")
        XCTAssertTrue(R(text: "Where").canSend)
    }

    func testADisabledBarSendsNothing() {
        XCTAssertNil(R(text: "Where is the lift?", disabled: true).submission)
        XCTAssertFalse(R(text: "Where is the lift?", disabled: true).canSend)
    }

    // MARK: Voice

    private let labels = KozmosAIVoiceLabels()

    /// Every state's name and press, enabled and disabled: the name is what
    /// a press does; unavailable takes no press; a live conversation can
    /// always be ended, disabled (offline) too.
    func testEveryVoiceStatesNameAndPress() {
        let expected: [(KozmosAIVoiceState, Bool, String, R.Press)] = [
            (.idle, false, "Start voice conversation", .start),
            (.connecting, false, "End voice conversation", .end),
            (.listening, false, "End voice conversation", .end),
            (.speaking, false, "End voice conversation", .end),
            (.unavailable, false, "Voice conversation unavailable", .none),
            (.error, false, "Start voice conversation", .start),
            (.idle, true, "Voice conversation unavailable", .none),
            (.connecting, true, "End voice conversation", .end),
            (.listening, true, "End voice conversation", .end),
            (.speaking, true, "End voice conversation", .end),
            (.unavailable, true, "Voice conversation unavailable", .none),
            (.error, true, "Voice conversation unavailable", .none),
        ]
        XCTAssertEqual(expected.count, KozmosAIVoiceState.allCases.count * 2)
        for (state, disabled, name, press) in expected {
            let rules = R(text: "", disabled: disabled, voiceOn: true, voiceState: state)
            XCTAssertEqual(rules.microphoneName, name, "\(state), disabled \(disabled)")
            XCTAssertEqual(rules.microphonePress, press, "\(state), disabled \(disabled)")
        }
    }

    /// A blank unavailable label falls back to the start label, as React's
    /// `voiceUnavailableLabel || voiceStartLabel`.
    func testABlankUnavailableLabelFallsBackToStart() {
        var blank = labels
        blank.unavailable = ""
        XCTAssertEqual(R(text: "", voiceOn: true, voiceState: .unavailable, labels: blank).microphoneName,
                       "Start voice conversation")
    }

    /// React's marks: the spinner connecting, the speaker speaking, the
    /// struck-out microphone unavailable or failed, the microphone else.
    func testEachStatesMark() {
        let marks: [KozmosAIVoiceState: R.Mark] = [
            .idle: .microphone, .connecting: .spinner, .listening: .microphone,
            .speaking: .speaking, .unavailable: .microphoneOff, .error: .microphoneOff,
        ]
        for (state, mark) in marks {
            XCTAssertEqual(R(text: "", voiceOn: true, voiceState: state).microphoneLook.mark, mark, "\(state)")
        }
        XCTAssertEqual(R(text: "", disabled: true, voiceOn: true, voiceState: .idle).microphoneLook.mark, .microphoneOff)
        XCTAssertEqual(R.Mark.microphone.rawValue, "Microphone01")
        XCTAssertEqual(R.Mark.microphoneOff.rawValue, "MicrophoneOff01")
        XCTAssertEqual(R.Mark.speaking.rawValue, "VolumeMax")
        for name in ["Send01", "Microphone01", "MicrophoneOff01", "VolumeMax"] {
            XCTAssertNotNil(KozmosPointrIconPaths.part(name), "\(name) has no artwork")
        }
    }

    /// React's colours: the field's disabled look unavailable, the themed
    /// emotion's tint in a primary edge live, the danger outline failed,
    /// the card at rest. Compared as drawn, light and dark.
    @MainActor func testEachStatesColours() throws {
        func look(_ state: KozmosAIVoiceState, disabled: Bool = false) -> R.Look {
            R(text: "", disabled: disabled, voiceOn: true, voiceState: state).microphoneLook
        }
        func same(_ got: Color, _ want: Color, _ what: String) throws {
            for scheme in [ColorScheme.light, .dark] {
                let a = try DrawnPixels.resolved(got, in: scheme), b = try DrawnPixels.resolved(want, in: scheme)
                XCTAssertEqual([a.r, a.g, a.b, a.a], [b.r, b.g, b.b, b.a], "\(what), \(scheme)")
            }
        }
        try same(look(.idle).fill, KozmosColors.primitivesColorsBackground0, "idle fill")
        try same(look(.idle).edge, KozmosColors.semanticsBorderSubtle, "idle edge")
        try same(look(.idle).ink, KozmosColors.primitivesColorsForeground0, "idle ink")
        for live in [KozmosAIVoiceState.connecting, .listening, .speaking] {
            try same(look(live).fill, KozmosColors.semanticsEmotionThemedSurface, "\(live) fill")
            try same(look(live).ink, KozmosColors.semanticsEmotionThemedOnsurface, "\(live) ink")
            try same(look(live).edge, KozmosColors.primitivesColorsTheme600, "\(live) edge")
        }
        try same(look(.error).ink, KozmosColors.semanticsEmotionDangerText, "error ink")
        try same(look(.error).edge, KozmosColors.semanticsEmotionDangerText, "error edge")
        try same(look(.error).fill, KozmosColors.primitivesColorsBackground0, "error fill")
        for (name, unavailable) in [("unavailable", look(.unavailable)), ("disabled", look(.idle, disabled: true))] {
            try same(unavailable.fill, KozmosColors.primitivesColorsBackground100, "\(name) fill")
            try same(unavailable.ink, KozmosColors.primitivesColorsForeground400, "\(name) ink")
            try same(unavailable.edge, KozmosColors.semanticsBorderSubtle, "\(name) edge")
        }
    }

    /// The empty field shows a live state's words, else the placeholder;
    /// with no microphone, always the placeholder.
    func testTheFieldShowsALiveStatesWords() {
        XCTAssertEqual(R(text: "", voiceOn: true, voiceState: .listening).shownPlaceholder, "Listening…")
        XCTAssertEqual(R(text: "", voiceOn: true, voiceState: .connecting).shownPlaceholder, "Connecting…")
        XCTAssertEqual(R(text: "", voiceOn: true, voiceState: .speaking).shownPlaceholder, "Assistant is speaking…")
        XCTAssertEqual(R(text: "", voiceOn: true, voiceState: .error).shownPlaceholder, "Ask anything")
        XCTAssertEqual(R(text: "", voiceOn: true, voiceState: .unavailable).shownPlaceholder, "Ask anything")
        XCTAssertEqual(R(text: "", voiceOn: false, voiceState: .listening).shownPlaceholder, "Ask anything")
        var blank = labels
        blank.listening = ""
        XCTAssertEqual(R(text: "", voiceOn: true, voiceState: .listening, labels: blank).shownPlaceholder, "Ask anything")
    }

    /// Each change says the new state's words; going back to idle says
    /// "ended" only from a live state; a blank label says nothing.
    func testEachChangeOfStateIsAnnouncedAsReactsIs() {
        func said(_ from: KozmosAIVoiceState, _ to: KozmosAIVoiceState, _ labels: KozmosAIVoiceLabels = .init()) -> String? {
            R.announcement(from: from, to: to, labels: labels)
        }
        XCTAssertEqual(said(.idle, .connecting), "Connecting…")
        XCTAssertEqual(said(.connecting, .listening), "Listening…")
        XCTAssertEqual(said(.listening, .speaking), "Assistant is speaking…")
        XCTAssertEqual(said(.speaking, .idle), "Voice conversation ended")
        XCTAssertEqual(said(.connecting, .idle), "Voice conversation ended")
        XCTAssertEqual(said(.idle, .unavailable), "Voice conversation unavailable")
        XCTAssertEqual(said(.listening, .error), "Voice conversation failed. Try again.")
        XCTAssertNil(said(.unavailable, .idle))
        XCTAssertNil(said(.error, .idle))
        XCTAssertNil(said(.listening, .listening))
        var blank = KozmosAIVoiceLabels()
        blank.ended = ""
        blank.listening = ""
        XCTAssertNil(said(.speaking, .idle, blank))
        XCTAssertNil(said(.connecting, .listening, blank))
    }

    @MainActor private final class Voice: ObservableObject {
        @Published var state: KozmosAIVoiceState
        @Published var microphone: Bool
        init(_ state: KozmosAIVoiceState, microphone: Bool = true) {
            self.state = state
            self.microphone = microphone
        }
    }

    private struct Host: View {
        @ObservedObject var voice: Voice
        let say: (String) -> Void

        var body: some View {
            KozmosAIInputBar(text: .constant(""), onSubmit: { _ in },
                             onVoiceStart: voice.microphone ? {} : nil, onVoiceEnd: {}, voiceState: voice.state)
                .environment(\.kozmosAssistantSay, say)
        }
    }

    /// Drawn: the state it is first drawn in is not announced; each change
    /// after is, once; with no microphone nothing is, as React's region is
    /// only there with one.
    @MainActor func testTheBarAnnouncesChangesNotTheFirstState() async throws {
        let ear = KozmosAssistantEar()
        let voice = Voice(.listening)
        let close = await kozmosAssistantHost(Host(voice: voice, say: ear.say))
        defer { close() }
        XCTAssertEqual(ear.take(), [], "the first-drawn state was announced")
        voice.state = .speaking
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant is speaking…"])
        voice.state = .idle
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Voice conversation ended"])
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), [])
    }

    /// With no microphone a change of state says nothing. Heard first with
    /// one, so the quiet is the microphone's absence, not a host that hears
    /// nothing.
    @MainActor func testWithNoMicrophoneNothingIsAnnounced() async throws {
        let ear = KozmosAssistantEar()
        let voice = Voice(.idle)
        let close = await kozmosAssistantHost(Host(voice: voice, say: ear.say))
        defer { close() }
        voice.state = .listening
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Listening…"], "with a microphone, a change is heard")
        voice.microphone = false
        await kozmosAssistantSettle()
        _ = ear.take()
        voice.state = .speaking
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), [])
    }

    #if os(iOS)
    /// VoiceOver finds send, disabled while empty, and the microphone by
    /// what a press does; no microphone without onVoiceStart (decision 37).
    /// The field's name is InteractionTests.testAssistantInputBarIsNamedForVoiceOver's:
    /// a unit process's walk gives a hosted text field no element.
    @MainActor func testVoiceOverNamesSendAndTheMicrophone() async throws {
        let bar = VStack {
            KozmosAIInputBar(text: .constant(""), onSubmit: { _ in }, onVoiceStart: {}, onVoiceEnd: {},
                             voiceState: .listening)
            Spacer()
        }
        try await inspectAccessibility(bar) { window in
            let send = try accessibilityElement(named: "Send", in: window)
            XCTAssertTrue(send.accessibilityTraits.contains(.notEnabled), "send takes empty words")
            let microphone = try accessibilityElement(named: "End voice conversation", in: window)
            XCTAssertFalse(microphone.accessibilityTraits.contains(.notEnabled))
        }
        let quiet = VStack { KozmosAIInputBar(text: .constant(""), onSubmit: { _ in }); Spacer() }
        try await inspectAccessibility(quiet) { window in
            // Send is found, so the walk reaches the bar's buttons.
            XCTAssertNoThrow(try accessibilityElement(named: "Send", in: window))
            let labels = accessibilityElements(window).compactMap(\.accessibilityLabel)
            XCTAssertFalse(labels.contains { $0.contains("voice conversation") })
        }
    }

    /// Unavailable, the microphone is still found, read dimmed, and does
    /// nothing.
    @MainActor func testAnUnavailableMicrophoneIsFoundAndDoesNothing() async throws {
        var started = 0
        let bar = VStack {
            KozmosAIInputBar(text: .constant(""), onSubmit: { _ in }, onVoiceStart: { started += 1 },
                             onVoiceEnd: {}, voiceState: .unavailable)
            Spacer()
        }
        try await inspectAccessibility(bar) { window in
            let microphone = try accessibilityElement(named: "Voice conversation unavailable", in: window)
            XCTAssertTrue(microphone.accessibilityTraits.contains(.button), "the microphone is no button")
            XCTAssertTrue(microphone.accessibilityTraits.contains(.notEnabled), "VoiceOver does not read it dimmed")
            _ = microphone.accessibilityActivate()
            try await Task.sleep(nanoseconds: 100_000_000)
            XCTAssertEqual(started, 0)
        }
    }

    /// Send sends the words trimmed; the product clears them.
    @MainActor func testSendSendsTheWordsTrimmed() async throws {
        var sent: [String] = []
        let bar = VStack {
            KozmosAIInputBar(text: .constant("  Where is the lift?  "), onSubmit: { sent.append($0) })
            Spacer()
        }
        try await inspectAccessibility(bar) { window in
            _ = try accessibilityElement(named: "Send", in: window).accessibilityActivate()
            try await Task.sleep(nanoseconds: 100_000_000)
            XCTAssertEqual(sent, ["Where is the lift?"])
        }
    }
    #endif
}
