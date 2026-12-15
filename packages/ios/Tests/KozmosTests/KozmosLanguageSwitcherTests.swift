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

    func testEachNameIsMarkedWithItsOwnLanguage() {
        // React's lang on each name: VoiceOver can say "Deutsch" in German.
        XCTAssertEqual(KozmosLanguageOption.spoken(languages[2]).languageIdentifier, "de-DE")
        XCTAssertEqual(String(KozmosLanguageOption.spoken(languages[3]).characters), "العربية")
        let said = state(selected: "tr-TR").spokenLabel
        XCTAssertEqual(String(said.characters), "Language, Türkçe", "the same words as the label")
        let runs = said.runs.map { (String(said[$0.range].characters), $0.languageIdentifier) }
        XCTAssertEqual(runs.map(\.0), ["Language, ", "Türkçe"])
        XCTAssertEqual(runs.map(\.1), [nil, "tr-TR"], "the label in the interface's language, the name in its own")
        XCTAssertNil(state(selected: "fr-FR").spokenDisplay.runs.first?.languageIdentifier, "a tag not in the list has none")
        XCTAssertNil(state(selected: "").spokenDisplay.runs.first?.languageIdentifier, "nor the placeholder")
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
        XCTAssertEqual(state(error: "Couldn't change the language.").accessibilityHint, "Couldn't change the language.")
        XCTAssertEqual(state(pending: true, error: "Failed").accessibilityHint, "Failed")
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
