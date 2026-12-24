// Snapshots render on a simulator, so they only build for iOS: see
// KozmosButtonImageSnapshotTests for the device and OS they are recorded on.
#if os(iOS)
import SnapshotTesting
import SwiftUI
import XCTest

@testable import Kozmos

/// React's FloatingActionButton stories, drawn by SwiftUI: the theme fill at
/// 56, and React's small size, 48, in the theme fill and the neutral
/// `secondary` fill with a Kozmos glyph, in each theme.
final class KozmosFloatingActionButtonSnapshotTests: XCTestCase {
    private func row(_ scheme: ColorScheme) -> some View {
        HStack(spacing: 24) {
            KozmosFloatingActionButton(accessibilityLabel: "Add place", action: {})
            KozmosFloatingActionButton(accessibilityLabel: "Add place", size: .sm, action: {})
            KozmosFloatingActionButton(iconName: "arrow-down", accessibilityLabel: "Jump to latest",
                                       variant: .secondary, size: .sm, action: {})
        }
        .padding(24)
        .background(KozmosColors.primitivesColorsBackground0)
        .environment(\.colorScheme, scheme)
    }

    func testSizesAndVariants() {
        for (scheme, name) in [(ColorScheme.light, "light"), (.dark, "dark")] {
            assertSnapshot(of: UIHostingController(rootView: row(scheme)), as: .image(on: .iPhone13), named: name)
        }
    }
}
#endif
