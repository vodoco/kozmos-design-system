// Snapshots render on a simulator, so they only build for iOS: on the host
// this file compiles to nothing and KozmosLanguageSwitcherTests' rules still
// run. Recorded as KozmosButtonImageSnapshotTests' are, on the device
// scripts/check-ios-poi.mjs pins.
#if os(iOS)
import SnapshotTesting
import SwiftUI
import XCTest

@testable import Kozmos

/// React's LanguageSwitcher stories, drawn by SwiftUI: at rest, pending,
/// failed with Retry, disabled, right to left, dark and at the largest text.
/// The system menu is drawn by the system, outside the host, so only the
/// closed switcher is drawn.
final class KozmosLanguageSwitcherSnapshotTests: XCTestCase {
    private let languages = [
        KozmosLanguageOption(id: "en-GB", label: "English (UK)"),
        KozmosLanguageOption(id: "tr-TR", label: "Türkçe"),
        KozmosLanguageOption(id: "de-DE", label: "Deutsch"),
        KozmosLanguageOption(id: "ar", label: "العربية", direction: .rightToLeft),
    ]

    @MainActor private func assertRendered(
        _ view: some View,
        named name: String,
        dark: Bool = false,
        file: StaticString = #file,
        testName: String = #function,
        line: UInt = #line
    ) {
        assertSnapshot(
            of: UIHostingController(rootView: view.padding(24)),
            // Dark through the host's traits, so the system background and
            // every dynamic colour resolve dark together.
            as: .image(on: .iPhone13, traits: UITraitCollection(userInterfaceStyle: dark ? .dark : .light)),
            named: name,
            file: file,
            testName: testName,
            line: line
        )
    }

    @MainActor func testStates() {
        assertRendered(
            KozmosLanguageSwitcher(languages: languages, selectedLocale: "en-GB", onLocaleRequest: { _ in }),
            named: "default"
        )
        assertRendered(
            KozmosLanguageSwitcher(languages: languages, selectedLocale: "en-GB", onLocaleRequest: { _ in }, pending: true),
            named: "pending"
        )
        assertRendered(
            KozmosLanguageSwitcher(
                languages: languages, selectedLocale: "en-GB", onLocaleRequest: { _ in },
                error: "Couldn't change the language.", onRetry: {}
            ),
            named: "failure"
        )
        assertRendered(
            KozmosLanguageSwitcher(languages: languages, selectedLocale: "en-GB", onLocaleRequest: { _ in }, disabled: true),
            named: "disabled"
        )
    }

    @MainActor func testRightToLeftDarkAndLargestText() {
        assertRendered(
            KozmosLanguageSwitcher(languages: languages, selectedLocale: "ar", onLocaleRequest: { _ in }, label: "اللغة")
                .environment(\.layoutDirection, .rightToLeft),
            named: "rtl"
        )
        assertRendered(
            KozmosLanguageSwitcher(
                languages: languages, selectedLocale: "tr-TR", onLocaleRequest: { _ in },
                error: "Couldn't change the language.", onRetry: {}
            ),
            named: "dark",
            dark: true
        )
        assertRendered(
            KozmosLanguageSwitcher(languages: languages, selectedLocale: "de-DE", onLocaleRequest: { _ in })
                .environment(\.dynamicTypeSize, .accessibility3),
            named: "largest-text"
        )
    }
}
#endif
