#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// A part drawn in the disabled colours is drawn in them whole, as Input is.
///
/// SwiftUI's plain button style draws a disabled button's label at half, so
/// a part that is a button and picks its own disabled colours was dimmed
/// twice: a disabled date field's grey fill read as white, and a disabled
/// checkbox's box all but went.
///
/// Read hosted, in light and dark, on a mid grey none of these colours are.
final class KozmosDisabledColoursTests: XCTestCase {
    private static let page = Color(.sRGB, red: 0.5, green: 0.5, blue: 0.5, opacity: 1)
    private static let size = CGSize(width: 320, height: 160)

    private struct Part {
        let name: String
        let colour: Color
        /// The fewest pixels of the colour that are the part and not chance.
        let atLeast: Int
        /// Where to look: all of it, or a part of it whose colour another
        /// part has too.
        let region: CGRect
        let view: AnyView

        init<V: View>(_ name: String, _ colour: Color, atLeast: Int, in region: CGRect? = nil, _ view: V) {
            self.name = name; self.colour = colour; self.atLeast = atLeast
            self.region = region ?? CGRect(origin: .zero, size: KozmosDisabledColoursTests.size); self.view = AnyView(view)
        }
    }

    @MainActor private static var parts: [Part] {
        let day = Date(timeIntervalSince1970: 0)
        let ink = KozmosDisabledLook.ink, fill = KozmosDisabledLook.fill, edge = KozmosDisabledLook.edge
        // An action's square, inside its field's 44 at the trailing end.
        let action = CGRect(x: 266, y: 64, width: 32, height: 32)
        let closed = KozmosFloorPresentation(id: "2", label: "Level 2", shortLabel: "2", disabled: true)
        return [
            Part("a date field", fill, atLeast: 5000, KozmosDatePicker(selection: .constant(day), disabled: true)),
            Part("a time field", fill, atLeast: 5000, KozmosTimePicker(selection: .constant(day), disabled: true)),
            Part("a date range's fields", fill, atLeast: 5000,
                 KozmosDateRangePicker(startDate: .constant(day), endDate: .constant(day), disabled: true)),
            Part("a colour field", fill, atLeast: 5000, KozmosColorPicker(disabled: true)),
            Part("a checkbox's edge, off", edge, atLeast: 150, KozmosCheckbox(checked: .constant(false), disabled: true)),
            Part("a checkbox, on", fill, atLeast: 500,
                 KozmosCheckbox(checked: .constant(true), disabled: true)),
            Part("a switch, off", fill, atLeast: 3000, KozmosSwitch(checked: .constant(false), disabled: true)),
            Part("a switch, on", KozmosDisabledLook.raised, atLeast: 3000, KozmosSwitch(checked: .constant(true), disabled: true)),
            Part("a chosen radio's dot", KozmosDisabledLook.quietInk, atLeast: 300, KozmosRadioGroupItem(value: "a", selection: .constant("a"), disabled: true)),
            Part("a list's row", ink, atLeast: 200,
                 KozmosListbox(options: [KozmosListboxOption(value: "a", label: "Overview of the level", disabled: true)])),
            Part("a level in the switcher's open column", fill, atLeast: 5000,
                 KozmosFloorSelector(floors: [closed], selectedFloor: .constant("1")).columnLevel(closed)),
            Part("a field's copy", ink, atLeast: 60, in: action,
                 KozmosInput(text: .constant("KZ-1"), disabled: true, action: .copy())),
            Part("a field's pressed toggle", ink, atLeast: 60, in: action,
                 KozmosInput(text: .constant("KZ-1"), disabled: true,
                             action: .toggle(label: "Lock", icon: Image(systemName: "lock"), isPressed: .constant(true)))),
            Part("a navigation item, selected", ink, atLeast: 60, KozmosNavigationItem(label: "Home, with a longer name", selected: true, disabled: true)),
            Part("a navigation item's words", ink, atLeast: 60, KozmosNavigationItem(label: "Home, with a longer name", disabled: true)),
        ]
    }

    @MainActor func testEveryDisabledColourIsDrawnWhole() async throws {
        var problems: [String] = []
        for part in Self.parts {
            for scheme in [ColorScheme.light, .dark] {
                let drawn = try await RenderedPixels.render(
                    part.view.padding(16).frame(width: Self.size.width, height: Self.size.height)
                        .background(Self.page).ignoresSafeArea().environment(\.colorScheme, scheme),
                    size: Self.size)
                let want = try DrawnPixels.resolved(part.colour, in: scheme)
                let whole = drawn.count(in: part.region) { r, g, b in
                    abs(Int(r) - Int(want.r)) <= 3 && abs(Int(g) - Int(want.g)) <= 3 && abs(Int(b) - Int(want.b)) <= 3
                }
                if whole < part.atLeast {
                    problems.append("\(part.name), \(scheme): \(whole) pixels in its disabled colour, not \(part.atLeast) or more")
                }
            }
        }
        XCTAssertEqual(problems, [], "\n" + problems.joined(separator: "\n"))
    }
}
#endif
