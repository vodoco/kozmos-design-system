import SwiftUI
import XCTest
@testable import Kozmos

/// The names before decision 274's prefix (the owner's ruling of 20 Dec
/// 2026; GAP-484, GAP-513) and the sheet's `interactiveDismissDisabled:`
/// before decision 273's `dismissible`, each kept one minor as a deprecated
/// alias or overload. Nothing here runs: the target fails to compile when an
/// old name or call stops resolving, and each annotation names the new type,
/// so an old name that became a copy of it, not the type itself, fails too.
/// Deprecated itself, so the old names it uses raise no warnings.
@available(*, deprecated, message: "Compiles the deprecated names; never called")
@MainActor
enum KozmosDeprecatedNamesCallForms {
    static func views(shown: Binding<Bool>) -> some View {
        let _: KozmosGrid<Text> = Grid(cols: 3) { Text("Cell") }
        let _: KozmosStack<Text> = Stack(direction: StackDirection.horizontal, alignment: StackAlignment.start) { Text("Row") }
        let _: KozmosBox<Text> = Box { Text("Box") }
        let _: KozmosIcon = Icon("home-line", size: .sm)
        let _: KozmosHeading = Heading("Levels")
        let heights: Set<PresentationDetent> = [.height(320), .large]
        return VStack {
            Grid { Text("Cell") }
            Stack { Text("Row") }
            Box { Text("Box") }
            Icon()
            Text("Sheet")
                .kozmosBottomSheet(isPresented: shown, interactiveDismissDisabled: true) { Text("Sheet body") }
            KozmosBottomSheet(isPresented: shown, interactiveDismissDisabled: true) { Text("Sheet body") }
            // Heights an app typed as the system's (decision 335).
            Text("Sheet").kozmosBottomSheet(isPresented: shown, detents: heights, title: "Hours") { Text("Sheet body") }
            KozmosBottomSheet(isPresented: shown, detents: heights, dismissible: false) { Text("Sheet body") }
            KozmosBottomSheet(isPresented: shown, detents: [.medium], interactiveDismissDisabled: true) { Text("Sheet body") }
            Text("Host").modifier(
                KozmosBottomSheetModifier(isPresented: shown, interactiveDismissDisabled: false) { Text("Sheet body") }
            )
        }
    }

    static func values() {
        let _: KozmosTreeNode = Node(value: "Level 1", children: [Node(value: "Room 101")])
        let _: KozmosStackDirection = StackDirection.vertical
        let _: KozmosStackAlignment = StackAlignment.end
        let _: KozmosThemeManager = ThemeManager()
        let _: KozmosTimelineEntry = TimelineItem(time: "09:00", title: "Doors", description: "Hall A")
        let _: KozmosDirectionKind = DirectionType.left
        let _: KozmosShadowToken = ShadowToken(color: .black, radius: 4, x: 0, y: 2)
        let _: KozmosGlassEffectToken = GlassEffectToken(
            opacity: 0.5, blur: 20, saturation: 1.2, noiseOpacity: 0.02, borderOpacity: 0.3, refractionOpacity: 0.1
        )
        let _: KozmosCubicBezierToken = CubicBezierToken(x1: 0.2, y1: 0, x2: 0, y2: 1)
    }
}

final class KozmosDeprecatedNamesCallFormsTests: XCTestCase {
    /// The forms above compiled, or this target would not have built.
    func testTheDeprecatedNamesCompile() {}
}
