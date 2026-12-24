#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// A part's edge is drawn inside its frame, as a CSS border is: 1 pt whole,
/// starting at the frame.
///
/// `.stroke` centres a line on the outline, so half of it fell outside: a
/// 1 pt edge read half as strong where something clipped it, the part stood
/// half a point out of its frame on every side where nothing did, and it
/// covered half a point less of its own fill.
final class KozmosEdgeInsideTests: XCTestCase {
    /// Round every part, a page no part draws: it has no green in it, and a
    /// shadow, which is black, adds none.
    private static let room: CGFloat = 24
    private static let page = Color(red: 1, green: 0, blue: 1)

    private struct Part {
        let name: String
        let line: Color
        var width: CGFloat = 1
        var height: CGFloat = 220
        /// How far in from the view's own start its edged box begins.
        var start: CGFloat = 0
        let view: AnyView

        init<V: View>(_ name: String, line: Color, width: CGFloat = 1, height: CGFloat = 220, start: CGFloat = 0, @ViewBuilder _ view: () -> V) {
            self.name = name; self.line = line; self.width = width; self.height = height; self.start = start; self.view = AnyView(view())
        }
    }

    private static let options = [KozmosListboxOption(value: "a", label: "Overview"), KozmosListboxOption(value: "b", label: "Details")]
    private static let place = KozmosPOIPresentation(id: "gate-12", name: "Gate 12", floorLabel: "Level 1")
    private static func result(_ index: Int) -> KozmosPOIResultPresentation { .init(poiId: "gate-12", resultIndex: index) }
    private static let route = KozmosRouteOptionPresentation(
        id: "quickest", label: "Quickest", durationSeconds: 60, durationLabel: "1 min",
        distanceMetres: 80, distanceLabel: "80 m", preference: .quickest)

    @MainActor private static var parts: [Part] {
        let subtle = KozmosColors.semanticsBorderSubtle, input = KozmosColors.semanticsBorderInput
        return [
            Part("Checkbox", line: input) { KozmosCheckbox(checked: .constant(false), label: "Show labels") },
            Part("Tree's box", line: input) { KozmosTreeCheckBox(state: .unchecked) },
            Part("Input", line: input) { KozmosInput(text: .constant(""), label: "Email") },
            Part("PasswordInput", line: input) { KozmosPasswordInput(text: .constant(""), label: "Password") },
            Part("Textarea", line: input) { KozmosTextarea(text: .constant(""), placeholder: "Message", label: "Message") },
            Part("Select", line: input) { KozmosSelect(value: nil, placeholder: "Choose a floor", label: "Floor") { Button("One") {} } },
            Part("Combobox", line: input) { KozmosCombobox(options: options, label: "View") },
            Part("MultiSelect", line: input) { KozmosMultiSelect(options: options, label: "Tools") },
            Part("ChipInput", line: input) { KozmosChipInput(values: .constant([]), label: "Keywords") },
            Part("Search", line: input) { KozmosSearch(text: .constant(""), placeholder: "Search places") },
            Part("DatePicker", line: input) { KozmosDatePicker(selection: .constant(Date(timeIntervalSince1970: 0)), label: "Visit date") },
            Part("ColorPicker", line: input) { KozmosColorPicker(label: "Brand color") },
            Part("OTPInput", line: input) { KozmosOTPInput(value: .constant(""), label: "Code") },
            Part("ToggleButton", line: KozmosColors.primitivesColorsBackground400) {
                KozmosToggleButton(isOn: .constant(false), label: "Labels", variant: .outline)
            },
            Part("Tag", line: subtle) { KozmosTag("Level 2", variant: .outline) },
            Part("Chip", line: subtle) { KozmosChip(text: "Cafes") {} },
            Part("Listbox", line: subtle) { KozmosListbox(options: options) },
            Part("Time list", line: subtle, height: 320) {
                KozmosTimeList(options: [], selected: nil, name: "Time", choose: { _ in }, close: {}).frame(minHeight: 60)
            },
            Part("Card", line: KozmosColors.primitivesColorsBackground200) { KozmosCard { KozmosText("Lunch nearby").frame(maxWidth: .infinity) } },
            Part("Toast", line: subtle, start: 24) { KozmosToast(isPresented: .constant(true), title: "Location saved", autoDismissAfter: nil) },
            Part("MapView", line: KozmosColors.primitivesColorsBackground300, height: 440) { KozmosMapView { Color.white } },
            Part("Tooltip", line: subtle) { KozmosTooltipBubble(text: "Hours", side: .top) },
            Part("CategoryTile", line: subtle, start: 4) {
                KozmosCategoryTile(category: KozmosCategoryPresentation(id: "cafes", label: "Cafés"), onSelect: { _ in }) { KozmosIcon("home-line") }.frame(width: 72)
            },
            Part("POIResultCard", line: subtle) { KozmosPOIResultCard(poi: place, result: result(0), onSelect: { _ in }) },
            Part("DirectionStep", line: KozmosColors.primitivesColorsBackground300) { KozmosDirectionStep(type: .straight, instruction: "Go straight") },
            Part("RouteLocationField", line: subtle) {
                KozmosRouteLocationField(label: "From", location: options[0], query: "", options: [], onQueryChange: { _ in }, onSelect: { _ in }, onClear: {})
            },
            Part("RouteOptionCard", line: subtle) { KozmosRouteOptionCard(option: route) { _ in } },
            Part("POIDetailPanel", line: subtle, height: 420) { KozmosPOIDetailPanel(poi: place, actionLabels: [:], onAction: { _, _ in }) },
        ]
    }

    /// Every edged part, on a page with no green: nothing of the line outside
    /// the frame, and the whole of its width from the frame in.
    @MainActor func testEveryPartsEdgeIsInsideItsFrame() async throws {
        var problems: [String] = []
        for part in Self.parts {
            for scheme in [ColorScheme.light, .dark] {
                if let problem = try await problem(part, scheme) { problems.append("\(part.name), \(scheme): \(problem)") }
            }
        }
        XCTAssertEqual(problems, [], "\n" + problems.joined(separator: "\n"))
    }

    @MainActor private func problem(_ part: Part, _ scheme: ColorScheme) async throws -> String? {
        let size = CGSize(width: 393, height: part.height + 2 * Self.room)
        let drawn = try await RenderedPixels.render(
            part.view.padding(Self.room)
                .frame(width: size.width, height: size.height, alignment: .topLeading)
                .background(Self.page).ignoresSafeArea().environment(\.colorScheme, scheme),
            size: size)
        let line = UIColor(part.line).resolvedColor(with: UITraitCollection(userInterfaceStyle: scheme == .dark ? .dark : .light))
        var (r, g, b, a): (CGFloat, CGFloat, CGFloat, CGFloat) = (0, 0, 0, 0)
        line.getRed(&r, green: &g, blue: &b, alpha: &a)
        let step = 1 / drawn.scale, edge = Self.room + part.start
        func green(_ x: CGFloat, _ y: CGFloat) -> Int { Int(drawn.color(at: CGPoint(x: x + step / 2, y: y + step / 2)).g) }
        func isLine(_ x: CGFloat, _ y: CGFloat) -> Bool {
            let c = drawn.color(at: CGPoint(x: x + step / 2, y: y + step / 2))
            return abs(Double(c.r) - r * 255) < 6 && abs(Double(c.g) - g * 255) < 6 && abs(Double(c.b) - b * 255) < 6
        }
        // How many rows have the whole line, from the frame in, and no more.
        var whole = 0, outside = 0
        for y in stride(from: 0, to: size.height, by: step) {
            // Anything green just outside the frame, beyond what the
            // renderer's colour matching leaves of the page.
            if green(edge - step, y) > 16 { outside += 1 }
            let across = stride(from: 0, to: part.width, by: step).allSatisfy { isLine(edge + $0, y) }
            if across, !isLine(edge + part.width, y) { whole += 1 }
        }
        if outside > 0 { return "the line is drawn outside the frame, down \(outside) rows of pixels" }
        if whole < 4 { return "the line is not \(part.width) pt wide from the frame in" }
        return nil
    }

    /// The round ones, by the size they are drawn at: a circle's side is
    /// never upright, so it has no whole line to read.
    @MainActor func testARoundPartIsDrawnAtItsSize() async throws {
        let round: [(name: String, size: CGSize, view: AnyView)] = [
            ("Radio", CGSize(width: 20, height: 20), AnyView(KozmosRadioGroupItem(value: "b", label: "", selection: .constant("a")))),
            ("Radio, chosen", CGSize(width: 20, height: 20), AnyView(KozmosRadioGroupItem(value: "a", label: "", selection: .constant("a")))),
            ("Switch", CGSize(width: 44, height: 24), AnyView(KozmosSwitch(checked: .constant(true)))),
            ("Rating's chosen thumb", CGSize(width: 40, height: 40),
             AnyView(KozmosRating(value: .constant(1), variant: .thumbs))),
        ]
        for part in round {
            let drawn = try await RenderedPixels.render(
                part.view.padding(Self.room).frame(width: 200, height: 120, alignment: .topLeading).background(Self.page).ignoresSafeArea(),
                size: CGSize(width: 200, height: 120))
            // More than half of a pixel covered, so the outline to a pixel.
            // The second thumb is not chosen, and has no edge.
            let box = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: Self.room + part.size.width + 5, height: 120)) { r, _, b in r < 200 || b < 200 }, part.name)
            XCTAssertEqual(box.width, part.size.width, accuracy: 0.4, "\(part.name) is \(box.width) wide")
            XCTAssertEqual(box.height, part.size.height, accuracy: 0.4, "\(part.name) is \(box.height) tall")
        }
    }
}
#endif
