// Snapshots render on a simulator, so they only build for iOS: on the host
// this file compiles to nothing. KozmosManoeuvreCardTests measures the same
// sizes on the simulator. Recorded as KozmosButtonImageSnapshotTests' are, on
// the device scripts/check-ios-poi.mjs pins.
#if os(iOS)
import SnapshotTesting
import SwiftUI
import XCTest

@testable import Kozmos

/// ManoeuvreCard's two sizes by its own width (decision 235): compact on a
/// 320 phone's 288-wide card, the web's and Compose's compact card since
/// GAP-339 (the instruction 20 semibold on 25, the detail 14 on 20, a 24
/// glyph in a 32 box), and large on a 440 phone's 408, light and dark. The
/// cases Compose's KozmosManoeuvreCardSizePaparazziTest draws.
final class KozmosManoeuvreCardSizeSnapshotTests: XCTestCase {
    @MainActor private func assertRendered(
        width: CGFloat,
        dark: Bool,
        file: StaticString = #file,
        testName: String = #function,
        line: UInt = #line
    ) {
        let card = KozmosManoeuvreCard(
            type: .right, instruction: "Turn right at the lifts towards Gate 12", detail: "40 m · Level 1",
            isExpanded: false, onToggle: {}) { EmptyView() }
            .frame(width: width)
            .padding(16)
            .background(KozmosColors.semanticsSurface0)
        assertSnapshot(
            of: UIHostingController(rootView: card),
            as: .image(size: CGSize(width: width + 32, height: 200),
                       traits: UITraitCollection(userInterfaceStyle: dark ? .dark : .light)),
            named: "\(Int(width))-\(dark ? "dark" : "light")",
            file: file,
            testName: testName,
            line: line
        )
    }

    @MainActor func testACompactCard() {
        assertRendered(width: 288, dark: false)
        assertRendered(width: 288, dark: true)
    }

    @MainActor func testALargeCard() {
        assertRendered(width: 408, dark: false)
        assertRendered(width: 408, dark: true)
    }
}
#endif
