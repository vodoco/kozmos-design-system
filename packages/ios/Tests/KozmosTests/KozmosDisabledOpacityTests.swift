import SwiftUI
import XCTest
@testable import Kozmos

#if os(iOS)
import Darwin
import UIKit
#endif

/// A disabled part is drawn whole, in the disabled greys (decision 301):
/// nothing of it is seen through. It was drawn at half, or at 0.4 or 0.6, and
/// under SwiftUI's plain button style, which draws a disabled button's label
/// at half by itself (measured on iPhone 17 Pro, iOS 26.5, and on a Mac), at
/// half again. `KozmosControlsTableTests` reads which greys they are.
///
/// Each part with a ground of its own is drawn disabled on two pages, in
/// light and in dark: inside its edge the two are the same picture. Drawn
/// without a window by `DrawnPixels`, so these run in `swift test` on a Mac as
/// well as on the simulator.
final class KozmosDisabledOpacityTests: XCTestCase {
    typealias Pixel = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)

    /// The page every part is drawn on: none of their colours.
    private static let grey = Color(.sRGB, red: 0.5, green: 0.5, blue: 0.5, opacity: 1)

    @MainActor private func draw<V: View>(_ view: V, _ scheme: ColorScheme, on page: Color = grey) throws -> DrawnPixels {
        try DrawnPixels.draw(
            view
                .padding(16)
                .background(page)
                .environment(\.colorScheme, scheme),
            scale: 3
        )
    }

    private static func hex(_ p: Pixel) -> String { String(format: "#%02X%02X%02X", p.r, p.g, p.b) }

    // MARK: Nothing is seen through

    @MainActor private static var parts: [(name: String, view: AnyView)] {
        let day = Calendar(identifier: .gregorian).date(from: DateComponents(year: 2026, month: 12, day: 15)) ?? Date()
        let option = KozmosRouteOptionPresentation(
            id: "quickest", label: "Quickest", durationSeconds: 60, durationLabel: "1 min",
            distanceMetres: 80, distanceLabel: "80 m", preference: .quickest)
        let ground = KozmosFloorPresentation(id: "G", label: "Ground floor", shortLabel: "GF")
        let closed = KozmosFloorPresentation(id: "1", label: "First floor", shortLabel: "1F", disabled: true)
        return [
            ("a segmented control", AnyView(KozmosSegmentedControl(selection: .constant(0), items: ["One", "Two"], disabled: true))),
            ("a chosen chip", AnyView(KozmosChip(text: "Cafés", selected: true, disabled: true) {})),
            ("a chip with a remove", AnyView(KozmosChip(text: "Cafés", disabled: true, onRemove: {}))),
            ("a toggle that is on", AnyView(KozmosToggleButton(isOn: .constant(true), label: "Labels").disabled(true))),
            ("a calendar on its panel", AnyView(KozmosCalendar(selection: .constant(day as Date?), disabled: true).frame(width: 340)
                .padding(12).background(KozmosColors.primitivesColorsBackground0))),
            ("a route option", AnyView(KozmosRouteOptionCard(option: option, isDisabled: true, onSelect: { _ in }).frame(width: 240))),
            ("a closed level", AnyView(KozmosFloorSelector(floors: [closed, ground], selectedFloor: .constant("G"), variant: .verticalList))),
            ("a stepper with nowhere to step", AnyView(KozmosFloorSelector(floors: [ground], selectedFloor: .constant("G"), variant: .compactStepper))),
            ("an unavailable result", AnyView(KozmosPOIResultCard(
                poi: poi, result: KozmosPOIResultPresentation(poiId: "gate-12", resultIndex: 0, available: false),
                onSelect: { _ in }).frame(width: 320))),
        ]
    }

    @MainActor func testNothingOfADisabledPartIsSeenThroughInLightAndDark() throws {
        var problems: [String] = []
        let pages = [Color(.sRGB, red: 1, green: 0, blue: 1, opacity: 1), Color(.sRGB, red: 0, green: 1, blue: 0, opacity: 1)]
        for part in Self.parts {
            for scheme in [ColorScheme.light, .dark] {
                let one = try draw(part.view, scheme, on: pages[0]), other = try draw(part.view, scheme, on: pages[1])
                // Down the middle and across it, clear of the corners.
                let box = CGRect(origin: .zero, size: one.size)
                let across = CGRect(x: 16 + 2, y: box.midY - 6, width: box.width - 36, height: 12)
                let down = CGRect(x: box.midX - 6, y: 16 + 2, width: 12, height: box.height - 36)
                var through = 0, first: String?
                let ink = try DrawnPixels.resolved(KozmosDisabledLook.ink, in: scheme)
                let inks = one.count(in: box, where: DrawnPixels.matches(ink, tolerance: 3))
                let step = 1 / one.scale
                for region in [across, down] {
                    var y = region.minY + step / 2
                    while y < region.maxY {
                        var x = region.minX + step / 2
                        while x < region.maxX {
                            let a = one.pixel(at: CGPoint(x: x, y: y)), b = other.pixel(at: CGPoint(x: x, y: y))
                            if max(abs(Int(a.r) - Int(b.r)), abs(Int(a.g) - Int(b.g)), abs(Int(a.b) - Int(b.b))) > 3 {
                                through += 1
                                first = first ?? "\(Self.hex(a)) and \(Self.hex(b)) at \(x), \(y)"
                            }
                            x += step
                        }
                        y += step
                    }
                }
                if let first { problems.append("\(part.name), \(scheme): \(through) pixels show the page, \(first)") }
                if inks < 12 { problems.append("\(part.name), \(scheme): \(inks) pixels in the disabled foreground \(Self.hex(ink))") }
            }
        }
        XCTAssertTrue(problems.isEmpty, problems.joined(separator: "\n"))
    }

    private static let poi = KozmosPOIPresentation(id: "gate-12", name: "Gate 12", floorLabel: "Level 1")

    /// A selected result's disabled outline action is drawn from the
    /// disabled pair, as every disabled Button is since decision 197: its
    /// words and its edge are the disabled foreground itself, so no style
    /// round it dims it again. The plain style the card set round it drew
    /// it, at half then, at half again, to a quarter. On a Mac too since the
    /// action sets its own style (15 Dec 2026): the card's borderless one was
    /// AppKit's there, which `ImageRenderer` drew as a yellow placeholder.
    @MainActor func testADisabledResultActionIsDrawnFromTheDisabledPairInLightAndDark() throws {
        var problems: [String] = []
        // The card with the action, disabled, and the same card with none.
        let make = { (actions: [KozmosPOIResultActionPresentation]) in
            KozmosPOIResultCard(poi: Self.poi, result: KozmosPOIResultPresentation(
                poiId: "gate-12", resultIndex: 0, selected: true, actions: actions),
                                onSelect: { _ in }, onAction: { _, _ in })
                .frame(width: 320)
        }
        for scheme in [ColorScheme.light, .dark] {
            let disabled = try draw(make([KozmosPOIResultActionPresentation(action: .share, label: "Share", disabled: true)]), scheme)
            let without = try draw(make([]), scheme)
            let ink = try DrawnPixels.resolved(KozmosColors.semanticsDisabledForeground, in: scheme)
            // What the action adds to the card in the disabled foreground,
            // read over the whole card: the card's own muted words are the
            // same foreground/400, and are there with no action too.
            let whole = { (d: DrawnPixels) in CGRect(origin: .zero, size: d.size) }
            let before = without.count(in: whole(without), where: DrawnPixels.matches(ink, tolerance: 3))
            let after = disabled.count(in: whole(disabled), where: DrawnPixels.matches(ink, tolerance: 3))
            if after - before < 300 {
                problems.append("\(scheme): the disabled action adds \(after - before) pixels in the disabled foreground \(Self.hex(ink)) (\(before) to \(after)), not its words and its edge")
            }
        }
        XCTAssertTrue(problems.isEmpty, problems.joined(separator: "\n"))
    }

    // MARK: Still disabled

    #if os(iOS)
    /// Drawn grey, each part is still disabled: VoiceOver hears
    /// "dimmed" (not enabled) on it, and activating it does nothing. Read
    /// with the accessibility automation the suite reads elements with, as
    /// KozmosPOIResultLanguageTests does.
    @MainActor func testEachDisabledPartIsStillHeardAsDimmedAndDoesNothing() async throws {
        typealias Get = @convention(c) () -> Int32
        typealias Set = @convention(c) (Int32) -> Void
        let library = try XCTUnwrap(dlopen("/usr/lib/libAccessibility.dylib", RTLD_NOW))
        let get = unsafeBitCast(try XCTUnwrap(dlsym(library, "_AXSAutomationEnabled")), to: Get.self)
        let set = unsafeBitCast(try XCTUnwrap(dlsym(library, "_AXSSetAutomationEnabled")), to: Set.self)
        let old = get()
        set(1)
        defer { set(old) }

        var ran: [String] = []
        let ranAction = { (name: String) in { ran.append(name) } }
        let parts: [(label: String, view: AnyView)] = [
            ("Zoom in", AnyView(KozmosMapControlButton(label: "Zoom in", systemImage: "plus", isDisabled: true, action: ranAction("map control")))),
            ("Focus", AnyView(KozmosMapControlButton(label: "Focus", systemImage: "location", emphasis: .filled, pressed: true,
                                                     isDisabled: true, action: ranAction("filled map control")))),
            ("Two", AnyView(KozmosSegmentedControl(selection: .constant(0), items: ["One", "Two"], disabled: true))),
            ("Home", AnyView(KozmosNavigationItem(label: "Home", disabled: true, action: ranAction("navigation item")))),
            ("Cafés", AnyView(KozmosCategoryTile(category: KozmosCategoryPresentation(id: "cafes", label: "Cafés"), isDisabled: true,
                                                 onSelect: { _ in ran.append("category tile") }) { Image(systemName: "cup.and.saucer") })),
            ("Quickest", AnyView(KozmosRouteOptionCard(option: KozmosRouteOptionPresentation(
                id: "quickest", label: "Quickest", durationSeconds: 60, durationLabel: "1 min",
                distanceMetres: 80, distanceLabel: "80 m", preference: .quickest), isDisabled: true,
                                                       onSelect: { _ in ran.append("route option") }))),
            ("Directions", AnyView(POIDetailActionButton(label: "Directions", iconName: "arrow-up-right", primary: true,
                                                         state: .init(disabled: true), action: ranAction("detail action")))),
            ("Remove Cafés", AnyView(KozmosChip(text: "Cafés", disabled: true, onRemove: ranAction("chip remove")))),
            ("First floor", AnyView(KozmosFloorSelector(floors: [
                KozmosFloorPresentation(id: "1", label: "First floor", shortLabel: "1F", disabled: true),
                KozmosFloorPresentation(id: "G", label: "Ground floor", shortLabel: "GF"),
            ], selectedFloor: .constant("G"), variant: .verticalList))),
            ("Floor up", AnyView(KozmosFloorSelector(floors: [KozmosFloorPresentation(id: "G", label: "Ground floor", shortLabel: "GF")],
                                                     selectedFloor: .constant("G"), variant: .compactStepper))),
            ("Gate 12", AnyView(KozmosPOIResultCard(poi: Self.poi, result: KozmosPOIResultPresentation(poiId: "gate-12", resultIndex: 0, available: false),
                                                    onSelect: { _ in ran.append("unavailable result") }))),
            ("Share", AnyView(KozmosPOIResultCard(poi: Self.poi, result: KozmosPOIResultPresentation(
                poiId: "gate-12", resultIndex: 0, selected: true,
                actions: [KozmosPOIResultActionPresentation(action: .share, label: "Share", disabled: true)]),
                                                  onSelect: { _ in }, onAction: { _, _ in ran.append("result action") }))),
        ]
        var problems: [String] = []
        for part in parts {
            let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
            window.rootViewController = UIHostingController(rootView: part.view.frame(width: 340).offset(x: 20, y: 100))
            window.makeKeyAndVisible()
            for _ in 0..<10 { try? await Task.sleep(nanoseconds: 30_000_000) }
            guard let element = elements(window).first(where: { ($0.accessibilityLabel ?? "").hasPrefix(part.label) }) else {
                problems.append("\(part.label): no element is heard, among \(elements(window).compactMap(\.accessibilityLabel))")
                continue
            }
            if !element.accessibilityTraits.contains(.notEnabled) {
                problems.append("\(part.label): heard as enabled")
            }
            _ = element.accessibilityActivate()
            for _ in 0..<3 { try? await Task.sleep(nanoseconds: 30_000_000) }
            window.isHidden = true
        }
        if !ran.isEmpty { problems.append("activating a disabled part ran: \(ran)") }
        XCTAssertTrue(problems.isEmpty, problems.joined(separator: "\n"))
    }

    @MainActor private func elements(_ node: NSObject) -> [NSObject] {
        if node.accessibilityElementsHidden { return [] }
        if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
        if node.isAccessibilityElement { return [node] }
        let children: [NSObject]
        if let values = node.accessibilityElements as? [NSObject], !values.isEmpty {
            children = values
        } else if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
            children = (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }
        } else {
            children = (node as? UIView)?.subviews ?? []
        }
        return children.flatMap { elements($0) }
    }
    #endif
}
