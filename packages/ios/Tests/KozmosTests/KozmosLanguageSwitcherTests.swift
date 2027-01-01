import SwiftUI
import XCTest

@testable import Kozmos

/// KozmosLanguageSwitcher keeps React's LanguageSwitcher rules: what the
/// trigger says, when the list opens, when a choice is requested, and what
/// VoiceOver is told. The rules run on the host; the trigger's element and
/// its size need a simulator (`#if os(iOS)` below).
final class KozmosLanguageSwitcherTests: XCTestCase {
    private let languages = [
        KozmosLanguageOption(id: "en-GB", label: "English (UK)"),
        KozmosLanguageOption(id: "tr-TR", label: "Türkçe"),
        KozmosLanguageOption(id: "de-DE", label: "Deutsch", disabled: true),
        KozmosLanguageOption(id: "ar", label: "العربية", direction: .rightToLeft),
    ]

    private func state(
        _ languages: [KozmosLanguageOption]? = nil,
        selected: String = "en-GB",
        disabled: Bool = false,
        pending: Bool = false,
        error: String? = nil
    ) -> KozmosLanguageSwitcherState {
        KozmosLanguageSwitcher(
            languages: languages ?? self.languages, selectedLocale: selected, onLocaleRequest: { _ in },
            disabled: disabled, pending: pending, error: error
        ).state
    }

    func testDefaultsAreReacts() {
        let switcher = KozmosLanguageSwitcher(languages: languages, selectedLocale: "en-GB", onLocaleRequest: { _ in })
        XCTAssertEqual(switcher.label, "Language")
        XCTAssertEqual(switcher.placeholder, "Choose language")
        XCTAssertEqual(switcher.pendingLabel, "Changing language…")
        XCTAssertEqual(switcher.retryLabel, "Retry")
        XCTAssertFalse(switcher.disabled)
        XCTAssertFalse(switcher.pending)
        XCTAssertNil(switcher.error)
    }

    /// Each name in the list is marked with its own tag, as React's `lang`;
    /// the trigger's words carry no mark (it is read as "Language, Deutsch",
    /// in the interface's voice, as React's `aria-label`).
    func testEachNameIsMarkedWithItsOwnLanguage() {
        XCTAssertEqual(KozmosLanguageOption.spoken(languages[2]).languageIdentifier, "de-DE")
        XCTAssertEqual(KozmosLanguageOption.spoken(languages[1]).languageIdentifier, "tr-TR")
        XCTAssertEqual(KozmosLanguageOption.spoken(languages[3]).languageIdentifier, "ar")
        XCTAssertEqual(String(KozmosLanguageOption.spoken(languages[3]).characters), "العربية")
        XCTAssertEqual(state(selected: "de-DE").accessibilityLabel, "Language, Deutsch")
    }

    func testTriggerSaysTheCommittedLanguageInItsOwnName() {
        XCTAssertEqual(state().display, "English (UK)")
        XCTAssertEqual(state().accessibilityLabel, "Language, English (UK)")
        XCTAssertEqual(state(selected: "ar").display, "العربية")
    }

    func testUnknownLocaleShowsItsTagAndNoneShowsThePlaceholder() {
        XCTAssertEqual(state(selected: "fr-FR").display, "fr-FR")
        XCTAssertEqual(state(selected: "").display, "Choose language")
        XCTAssertEqual(state(selected: "").accessibilityLabel, "Language, Choose language")
    }

    func testUnavailableWithNothingElseToChoose() {
        let one = [KozmosLanguageOption(id: "en-GB", label: "English (UK)"), KozmosLanguageOption(id: "de-DE", label: "Deutsch", disabled: true)]
        XCTAssertTrue(state(one).unavailable)
        XCTAssertFalse(state(one).canChange)
        XCTAssertTrue(state(disabled: true).unavailable)
        XCTAssertFalse(state().unavailable)
        XCTAssertTrue(state().canChange)
    }

    func testPendingKeepsTheTriggerAvailableButOpensNothing() {
        let pending = state(pending: true)
        XCTAssertFalse(pending.unavailable, "pending keeps focus, as React's aria-disabled does")
        XCTAssertFalse(pending.canChange)
        XCTAssertTrue(pending.dimmed)
        XCTAssertEqual(pending.accessibilityHint, "Changing language…")
    }

    func testRequestsOnlyAChangeToAnEnabledLanguage() {
        let ready = state()
        XCTAssertTrue(ready.requests("tr-TR"))
        XCTAssertFalse(ready.requests("en-GB"), "the committed language is no change")
        XCTAssertFalse(ready.requests("de-DE"), "a disabled language is never requested")
        XCTAssertFalse(ready.requests("fr-FR"), "a language not in the list is never requested")
        XCTAssertFalse(state(pending: true).requests("tr-TR"))
        XCTAssertFalse(state(disabled: true).requests("tr-TR"))
    }

    func testErrorDescribesTheTriggerAheadOfPending() {
        XCTAssertEqual(state(error: "Couldn't change the language.").accessibilityError, "Couldn't change the language.")
        XCTAssertEqual(state(pending: true, error: "Failed").accessibilityError, "Failed")
        XCTAssertNil(state(pending: true, error: "Failed").accessibilityHint, "the pending words are said with the error")
        XCTAssertNil(state().accessibilityError)
        XCTAssertNil(state().accessibilityHint)
    }

    func testRetryWaitsWhileDisabledOrPending() {
        XCTAssertFalse(state(error: "Failed").retryBlocked)
        XCTAssertTrue(state(pending: true, error: "Failed").retryBlocked)
        XCTAssertTrue(state(disabled: true, error: "Failed").retryBlocked)
    }

    func testAnnouncesPendingPolitelyAndAnErrorAtOnce() {
        XCTAssertEqual(
            KozmosLanguageSwitcher.announcement(pendingFrom: false, to: true, error: nil, pendingLabel: "Changing language…"),
            KozmosNoticeAnnouncement(message: "Changing language…", queued: true)
        )
        XCTAssertNil(KozmosLanguageSwitcher.announcement(pendingFrom: true, to: false, error: nil, pendingLabel: "Changing language…"))
        XCTAssertNil(KozmosLanguageSwitcher.announcement(pendingFrom: true, to: true, error: nil, pendingLabel: "Changing language…"))
        XCTAssertEqual(
            KozmosLanguageSwitcher.announcement(pendingFrom: false, to: false, error: "Failed", pendingLabel: "Changing language…"),
            KozmosNoticeAnnouncement(message: "Failed", queued: false)
        )
    }

    /// The trigger hugs its language's name, at least 128 wide; in less room
    /// than the name takes it narrows to the room and the name ends in an
    /// ellipsis, as React's max-w-full.
    @MainActor func testTheTriggerHugsItsNameAndNarrowsToItsRoom() throws {
        func width(_ name: String, room: CGFloat) throws -> CGFloat {
            let trigger = KozmosLanguageSwitcherTrigger(
                state: state([KozmosLanguageOption(id: "x", label: name)], selected: "x"))
            let renderer = ImageRenderer(content: trigger)
            renderer.scale = 1
            renderer.proposedSize = ProposedViewSize(width: room, height: nil)
            return CGFloat(try XCTUnwrap(renderer.cgImage, "nothing was drawn").width)
        }
        XCTAssertEqual(try width("Bahasa Indonesia (Indonesia), Bahasa Melayu", room: 160), 160, accuracy: 0.5,
                       "a long name narrows to the room")
        XCTAssertEqual(try width("Türkçe", room: 400), 128, accuracy: 0.5, "a short name hugs, at the 128 minimum")
    }

    /// The committed language is a toggle that is on, which the system menu
    /// draws with its checkmark and VoiceOver reads as selected, as React's
    /// aria-selected and Compose's selected; the others are off, and turning
    /// one on chooses it.
    func testTheCommittedLanguageIsReadAsSelected() {
        var chose = 0
        let committed = KozmosLanguageSwitcherItem(language: languages[0], chosen: true) { chose += 1 }
        let other = KozmosLanguageSwitcherItem(language: languages[1], chosen: false) { chose += 1 }
        for item in [committed, other] {
            let drawn = String(describing: type(of: item.body))
            XCTAssertTrue(drawn.hasPrefix("ModifiedContent<Toggle<"), "\(item.language.id) is drawn as \(drawn)")
        }
        XCTAssertTrue(committed.isOn.wrappedValue)
        XCTAssertFalse(other.isOn.wrappedValue)
        other.isOn.wrappedValue = true
        XCTAssertEqual(chose, 1)
    }

    #if os(iOS)
    /// One element for VoiceOver: "Language, English (UK)", a button that
    /// opens the list, at least 48 high.
    @MainActor func testTriggerIsOneNamedElement48High() async throws {
        let view = KozmosLanguageSwitcher(languages: languages, selectedLocale: "en-GB", onLocaleRequest: { _ in })
            .fixedSize()
        try await inspectAccessibility(view) { window in
            let trigger = try accessibilityElement(named: "Language, English (UK)", in: window)
            XCTAssertGreaterThanOrEqual(trigger.accessibilityFrame.height, 48)
            XCTAssertGreaterThanOrEqual(trigger.accessibilityFrame.width, 128)
        }
    }

    @MainActor func testPendingTriggerStaysAnElementAndSaysWhy() async throws {
        let view = KozmosLanguageSwitcher(languages: languages, selectedLocale: "en-GB", onLocaleRequest: { _ in }, pending: true)
            .fixedSize()
        try await inspectAccessibility(view) { window in
            let trigger = try accessibilityElement(named: "Language, English (UK)", in: window)
            XCTAssertEqual(trigger.accessibilityHint, "Changing language…")
            XCTAssertTrue(trigger.accessibilityTraits.contains(.notEnabled))
        }
    }

    /// The speech languages VoiceOver is given in `spoken`, by range: UIKit's
    /// `accessibilitySpeechLanguage`, the one key the iOS SDK has for it.
    private func speechLanguages(_ spoken: NSAttributedString) -> [String] {
        var found: [String] = []
        spoken.enumerateAttribute(
            .accessibilitySpeechLanguage, in: NSRange(location: 0, length: spoken.length)
        ) { value, _, _ in
            if let lang = value as? String { found.append(lang) }
        }
        return found
    }

    /// Every attribute key in `spoken`, for a failure's message.
    private func keys(_ spoken: NSAttributedString) -> [String] {
        var found = Set<String>()
        spoken.enumerateAttributes(in: NSRange(location: 0, length: spoken.length)) { attributes, _, _ in
            found.formUnion(attributes.keys.map(\.rawValue))
        }
        return found.sorted()
    }

    /// The trigger is read in the interface's voice, as React's aria-label
    /// and Compose's content description are: "Language, Deutsch" carries no
    /// speech language, so VoiceOver says the name in the interface's voice.
    @MainActor func testTheTriggerIsReadInTheInterfacesVoice() async throws {
        let german = [
            KozmosLanguageOption(id: "en-GB", label: "English (UK)"),
            KozmosLanguageOption(id: "de-DE", label: "Deutsch"),
        ]
        let view = KozmosLanguageSwitcher(languages: german, selectedLocale: "de-DE", onLocaleRequest: { _ in })
            .fixedSize()
        try await inspectAccessibility(view) { window in
            let trigger = try accessibilityElement(named: "Language, Deutsch", in: window)
            let spoken = try XCTUnwrap(trigger.accessibilityAttributedLabel)
            XCTAssertEqual(spoken.string, "Language, Deutsch")
            XCTAssertEqual(speechLanguages(spoken), [], "keys: \(keys(spoken))")
        }
    }

    /// The speech language VoiceOver is given is the tag made whole
    /// ("de-DE" comes back "de-Latn-DE"): the same language, and the same
    /// region where the tag names one.
    private func isSpoken(_ given: String, as tag: String) -> Bool {
        let given = Locale.Language(identifier: given), wanted = Locale.Language(identifier: tag)
        guard given.languageCode == wanted.languageCode else { return false }
        return wanted.region == nil || given.region == wanted.region
    }

    /// Each name in the list, as drawn, is given to VoiceOver in its own
    /// language, as React's `lang` on each item: "Deutsch" in a German
    /// voice, "Türkçe" in a Turkish one, "العربية" in an Arabic one. The
    /// rows the system's menu draws are UIKit's: that they keep it there is
    /// not verified.
    @MainActor func testEachNameInTheListIsGivenToVoiceOverInItsOwnLanguage() async throws {
        let marked = [
            KozmosLanguageOption(id: "tr-TR", label: "Türkçe"),
            KozmosLanguageOption(id: "de-DE", label: "Deutsch"),
            KozmosLanguageOption(id: "ar", label: "العربية", direction: .rightToLeft),
        ]
        let view = VStack {
            ForEach(marked) { language in
                KozmosLanguageSwitcherItem(language: language, chosen: language.id == "tr-TR") {}
            }
        }
        .fixedSize()
        try await inspectAccessibility(view) { window in
            for language in marked {
                let item = try accessibilityElement(named: language.label, in: window)
                let spoken = try XCTUnwrap(item.accessibilityAttributedLabel)
                let given = speechLanguages(spoken)
                XCTAssertEqual(given.count, 1, "\(language.id) is given \(given); keys: \(keys(spoken))")
                for tag in given {
                    XCTAssertTrue(isSpoken(tag, as: language.id), "\(language.label) is said in \(tag), not \(language.id)")
                }
            }
        }
    }

    @MainActor func testTriggerGrowsWithTheLargestText() {
        let host = UIHostingController(
            rootView: KozmosLanguageSwitcherTrigger(state: state())
                .environment(\.dynamicTypeSize, .accessibility3)
        )
        let size = host.sizeThatFits(in: CGSize(width: 1000, height: 1000))
        XCTAssertGreaterThan(size.height, 48)
    }
    #endif
}
