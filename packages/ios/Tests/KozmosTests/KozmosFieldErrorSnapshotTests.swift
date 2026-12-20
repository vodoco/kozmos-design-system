// Snapshots render on a simulator, so they only build for iOS: on the host
// this file compiles to nothing and KozmosFieldStatusRolesTests' and
// KozmosFieldStateTests' rules still run. Recorded as
// KozmosButtonImageSnapshotTests' are, on the device
// scripts/check-ios-poi.mjs pins.
#if os(iOS)
import SnapshotTesting
import SwiftUI
import XCTest

@testable import Kozmos

/// React's `error` on Textarea, Search, Slider, SegmentedControl (GAP-375)
/// and Select (GAP-377), the cases Compose's KozmosFieldErrorPaparazziTest
/// draws: each part labelled, at rest, in error by the flag, and in error
/// with words, light and dark. In error each is edged in danger 600 and its
/// label and its words are the danger text role (decision 255).
final class KozmosFieldErrorSnapshotTests: XCTestCase {
    private enum Form: CaseIterable {
        case rest, flag, words
    }

    /// Every part in `form`, one under another, on the page's surface.
    private struct Parts: View {
        let form: Form

        private var error: Bool { form == .flag }
        private var words: String? { form == .words ? "Choose a level." : nil }

        var body: some View {
            VStack(alignment: .leading, spacing: 20) {
                KozmosTextarea(text: .constant("The lift on level 2 was out of order."), label: "Feedback",
                               error: error, errorMessage: words)
                KozmosSearch(text: .constant("Gate 12"), label: "Destination", error: error, errorMessage: words)
                KozmosSlider(value: .constant(0.6), label: "Opacity", error: error, errorMessage: words)
                KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], label: "Route",
                                       error: error, errorMessage: words)
                KozmosSelect(value: "Level 2", placeholder: "Choose a floor", label: "Floor", error: error,
                             errorMessage: words) { EmptyView() }
            }
            .padding(16)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .background(KozmosColors.semanticsSurface0)
        }
    }

    @MainActor private func assertRendered(
        _ form: Form,
        dark: Bool,
        file: StaticString = #file,
        testName: String = #function,
        line: UInt = #line
    ) {
        assertSnapshot(
            of: UIHostingController(rootView: Parts(form: form)),
            as: .image(on: .iPhone13, traits: UITraitCollection(userInterfaceStyle: dark ? .dark : .light)),
            named: "\(form)-\(dark ? "dark" : "light")",
            file: file,
            testName: testName,
            line: line
        )
    }

    @MainActor func testAtRest() {
        assertRendered(.rest, dark: false)
        assertRendered(.rest, dark: true)
    }

    @MainActor func testInErrorByTheFlag() {
        assertRendered(.flag, dark: false)
        assertRendered(.flag, dark: true)
    }

    @MainActor func testInErrorWithWords() {
        assertRendered(.words, dark: false)
        assertRendered(.words, dark: true)
    }
}
#endif
