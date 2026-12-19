// Snapshots render on a simulator, so they only build for iOS: on the host
// this file compiles to nothing and KozmosMapViewTests' rules still run.
// Recorded as KozmosButtonImageSnapshotTests' are, on the device
// scripts/check-ios-poi.mjs pins.
#if os(iOS)
import SnapshotTesting
import SwiftUI
import XCTest

@testable import Kozmos

/// React's MapView `variant` (GAP-187), the cases Compose's
/// KozmosMapViewVariantPaparazziTest draws: framed, in a page, with its
/// corners, its hairline and its 400 floor, and filling its container edge
/// to edge, light and dark.
final class KozmosMapViewVariantSnapshotTests: XCTestCase {
    @MainActor private func assertRendered(
        _ variant: KozmosMapViewVariant,
        dark: Bool,
        file: StaticString = #file,
        testName: String = #function,
        line: UInt = #line
    ) {
        let page = VStack {
            KozmosMapView(variant: variant)
        }
        .padding(variant == .framed ? 16 : 0)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(KozmosColors.semanticsSurface0)
        assertSnapshot(
            of: UIHostingController(rootView: page),
            as: .image(on: .iPhone13, traits: UITraitCollection(userInterfaceStyle: dark ? .dark : .light)),
            named: "\(variant)-\(dark ? "dark" : "light")",
            file: file,
            testName: testName,
            line: line
        )
    }

    @MainActor func testFramed() {
        assertRendered(.framed, dark: false)
        assertRendered(.framed, dark: true)
    }

    @MainActor func testFill() {
        assertRendered(.fill, dark: false)
        assertRendered(.fill, dark: true)
    }
}
#endif
