import XCTest
import SwiftUI
@testable import Kozmos

/// SwiftUI draws what React's recipes draw (decision 256, the owner's ruling
/// of 13 Dec 2026) and what the status-colour audit of that day found it did
/// not (items 1, 2, 3 and 6). Each part is drawn on the page, background/0, in
/// light and dark, and read back: its fill, its words' ink and its edge are the
/// tokens React's recipe names, read through to the token, and the words read
/// 4.5:1 or more on the fill they are drawn on.
///
/// - Tag `.secondary` is `bg-secondary text-secondary-foreground`
///   (`packages/react/src/recipes/tag.ts`): background/200 under foreground/0.
///   It was foreground/900 on background/100, 1.00:1 light and 1.02:1 dark.
/// - Tag `.outline` is `text-foreground` on no fill, edged in the container
///   edge, `--semantics-border-subtle`. Its words were foreground/900, 1.27:1
///   on white.
/// - Badge, Counter and Tag `.destructive` are `bg-destructive` under
///   foreground/1000 (`recipes/badge.ts`, `counter.ts`, `tag.ts`): danger 600.
///   Badge and Counter drew the Button's danger fill, danger 700; Tag drew
///   Data.Red, a chart colour.
/// - Badge `.secondary` is `bg-secondary text-secondary-foreground` and
///   `.outline` `border border-input bg-background` under the page's words
///   (decision 256, extended on 13 Dec). Secondary was the neutral Button's
///   fill, background/300 in the dark; outline drew theme 700 words and edge.
/// - Badge and Tag `.success`, SwiftUI's own, are the success fill role,
///   success 800, under foreground/1000, as the destructive fill pairs. They
///   were white on Data.Teal, 3.74:1 in light.
/// - Chip `.destructive` (`recipes/chip.ts`) at rest is danger 600 at 10 %,
///   edged in danger 600 at 30 %, its words danger's onSurface; selected it is
///   danger 600, edged in it, under foreground/1000. At rest it drew danger 0
///   edged in danger 200 under the Button's danger words, and selected the
///   Button's danger fill.
/// - Icon `.destructive` is `text-destructive-text`, the danger role
///   (`recipes/icon.ts`); it drew danger 600.
/// - RoutePreviewPanel's alert slot is the alert emotion's surface under its
///   onSurface words, `EMOTION_FILLED_CLASSES` with the alert emotion's
///   properties; it drew alert 500 at 15 % under the page's words.
///
/// Drawn by `DrawnPixels`, so these run in `swift test` on a Mac too.
final class KozmosRecipeParityTests: XCTestCase {
    private typealias Ink = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)
    private static let schemes: [ColorScheme] = [.light, .dark]

    // MARK: - Reading a drawing

    private static func luminance(_ c: Ink) -> Double {
        func channel(_ v: UInt8) -> Double {
            let s = Double(v) / 255
            return s <= 0.03928 ? s / 12.92 : pow((s + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b)
    }

    private static func contrast(_ a: Ink, _ b: Ink) -> Double {
        let (la, lb) = (luminance(a), luminance(b))
        return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)
    }

    private func hex(_ c: Ink?) -> String { c.map { String(format: "#%02X%02X%02X", $0.r, $0.g, $0.b) } ?? "nothing" }

    private func close(_ a: Ink?, _ b: Ink, within tolerance: Int) -> Bool {
        guard let a else { return false }
        return abs(Int(a.r) - Int(b.r)) <= tolerance && abs(Int(a.g) - Int(b.g)) <= tolerance
            && abs(Int(a.b) - Int(b.b)) <= tolerance
    }

    /// The opaque pixel in `region` furthest from `fill`: the ink of the
    /// words drawn there, where a stroke covers a pixel whole.
    private func ink(_ drawn: DrawnPixels, in region: CGRect, against fill: Ink) -> Ink? {
        var found: Ink?, furthest = -1
        for y in stride(from: region.minY, to: region.maxY, by: 1 / drawn.scale) {
            for x in stride(from: region.minX, to: region.maxX, by: 1 / drawn.scale) {
                let p = drawn.pixel(at: CGPoint(x: x, y: y))
                guard p.a > 240 else { continue }
                let d = abs(Int(p.r) - Int(fill.r)) + abs(Int(p.g) - Int(fill.g)) + abs(Int(p.b) - Int(fill.b))
                if d > furthest { furthest = d; found = p }
            }
        }
        return found
    }

    @MainActor private func draw<V: View>(_ part: V, _ scheme: ColorScheme) throws -> DrawnPixels {
        try DrawnPixels.draw(part.fixedSize().background(KozmosColors.primitivesColorsBackground0)
            .environment(\.colorScheme, scheme), scale: 3)
    }

    /// Colours laid one over the other on the page, as they are drawn: a
    /// translucent fill and a translucent edge over it.
    @MainActor private func onPage(_ layers: [(Color, Double)], _ scheme: ColorScheme) throws -> Ink {
        let swatch = try DrawnPixels.draw(
            ZStack {
                Rectangle().fill(KozmosColors.primitivesColorsBackground0)
                ForEach(layers.indices, id: \.self) { i in Rectangle().fill(layers[i].0.opacity(layers[i].1)) }
            }
            .frame(width: 4, height: 4)
            .environment(\.colorScheme, scheme))
        return swatch.pixel(at: CGPoint(x: 2, y: 2))
    }

    private struct Want { let fill: Ink, ink: Ink, edge: Ink? }

    /// A part's fill `fillAt`, its words' ink inside `words`, and, where it
    /// has one, its edge at its first pixel column: each against the tokens,
    /// and the words' ratio on the fill.
    @MainActor private func check<V: View>(_ part: V, _ scheme: ColorScheme, _ label: String, want: Want,
                                           fillAt: CGPoint, words: (CGSize) -> CGRect,
                                           into wrong: inout [String]) throws {
        let drawn = try draw(part, scheme)
        let fill = drawn.pixel(at: fillAt)
        let region = words(drawn.size)
        let inked = ink(drawn, in: region, against: fill)
        let ratio = inked.map { Self.contrast($0, fill) } ?? 1
        print("Recipe parity, \(label): fill \(hex(fill)), words \(hex(inked)), \(String(format: "%.2f", ratio)):1")
        if !close(fill, want.fill, within: 3) { wrong.append("\(label): the fill is \(hex(fill)), not \(hex(want.fill))") }
        if !close(inked, want.ink, within: 14) { wrong.append("\(label): the words are \(hex(inked)), not \(hex(want.ink))") }
        if ratio < 4.5 { wrong.append("\(label): the words read \(String(format: "%.2f", ratio)):1 on the fill, under 4.5:1") }
        if let edgeWant = want.edge {
            let edge = drawn.pixel(at: CGPoint(x: 0.2, y: drawn.size.height / 2))
            if !close(edge, edgeWant, within: 20) { wrong.append("\(label): the edge is \(hex(edge)), not \(hex(edgeWant))") }
        }
    }

    private func name(_ scheme: ColorScheme) -> String { scheme == .dark ? "dark" : "light" }

    // MARK: - Tag

    /// Audit items 1 and 2: Tag's secondary and outline words were invisible.
    @MainActor func testTagSecondaryAndOutlineAreReactsAndReadOnTheirFill() throws {
        var wrong: [String] = []
        for scheme in Self.schemes {
            let words = { (size: CGSize) in CGRect(x: 9, y: 5, width: size.width - 18, height: size.height - 10) }
            try check(KozmosTag("Overridden", variant: .secondary), scheme, "\(name(scheme)) Tag secondary",
                      want: Want(fill: try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground200, in: scheme),
                                 ink: try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground0, in: scheme),
                                 edge: nil),
                      fillAt: CGPoint(x: 4, y: 12), words: words, into: &wrong)
            try check(KozmosTag("Default", variant: .outline), scheme, "\(name(scheme)) Tag outline",
                      want: Want(fill: try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme),
                                 ink: try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground0, in: scheme),
                                 edge: try DrawnPixels.resolved(KozmosColors.semanticsBorderSubtle, in: scheme)),
                      fillAt: CGPoint(x: 4, y: 12), words: words, into: &wrong)
        }
        XCTAssertEqual(wrong, [])
    }

    /// Decision 256: a destructive Tag is React's danger fill, not Data.Red;
    /// audit item 3: a success Tag is the success fill, not Data.Teal.
    @MainActor func testTagDestructiveAndSuccessAreTheStatusFillsUnderForeground1000() throws {
        var wrong: [String] = []
        for scheme in Self.schemes {
            let words = { (size: CGSize) in CGRect(x: 9, y: 5, width: size.width - 18, height: size.height - 10) }
            let ink = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground1000, in: scheme)
            try check(KozmosTag("Blocked", variant: .destructive), scheme, "\(name(scheme)) Tag destructive",
                      want: Want(fill: try DrawnPixels.resolved(KozmosColors.primitivesColorsEmotionalDanger600, in: scheme),
                                 ink: ink, edge: nil),
                      fillAt: CGPoint(x: 4, y: 12), words: words, into: &wrong)
            try check(KozmosTag("Published", variant: .success), scheme, "\(name(scheme)) Tag success",
                      want: Want(fill: try DrawnPixels.resolved(KozmosColors.primitivesColorsEmotionalSuccess800, in: scheme),
                                 ink: ink, edge: nil),
                      fillAt: CGPoint(x: 4, y: 12), words: words, into: &wrong)
        }
        XCTAssertEqual(wrong, [])
    }

    // MARK: - Badge and Counter

    @MainActor func testBadgeDestructiveAndSuccessAreTheStatusFillsUnderForeground1000() throws {
        var wrong: [String] = []
        for scheme in Self.schemes {
            let words = { (size: CGSize) in CGRect(x: 17, y: 8, width: size.width - 34, height: size.height - 16) }
            let ink = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground1000, in: scheme)
            try check(KozmosBadge("Closed", variant: .destructive), scheme, "\(name(scheme)) Badge destructive",
                      want: Want(fill: try DrawnPixels.resolved(KozmosColors.primitivesColorsEmotionalDanger600, in: scheme),
                                 ink: ink, edge: nil),
                      fillAt: CGPoint(x: 6, y: 16), words: words, into: &wrong)
            try check(KozmosBadge("Open", variant: .success), scheme, "\(name(scheme)) Badge success",
                      want: Want(fill: try DrawnPixels.resolved(KozmosColors.primitivesColorsEmotionalSuccess800, in: scheme),
                                 ink: ink, edge: nil),
                      fillAt: CGPoint(x: 6, y: 16), words: words, into: &wrong)
        }
        XCTAssertEqual(wrong, [])
    }

    /// Decision 256, extended by the owner on 13 Dec: Badge `.secondary` is
    /// React's `bg-secondary text-secondary-foreground`, background/200 under
    /// foreground/0; `.outline` is `border border-input bg-background` under
    /// the page's words, foreground/0, edged in the input edge.
    @MainActor func testBadgeSecondaryAndOutlineAreReacts() throws {
        var wrong: [String] = []
        for scheme in Self.schemes {
            let words = { (size: CGSize) in CGRect(x: 17, y: 8, width: size.width - 34, height: size.height - 16) }
            let ink = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground0, in: scheme)
            try check(KozmosBadge("Draft", variant: .secondary), scheme, "\(name(scheme)) Badge secondary",
                      want: Want(fill: try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground200, in: scheme),
                                 ink: ink, edge: nil),
                      fillAt: CGPoint(x: 6, y: 16), words: words, into: &wrong)
            try check(KozmosBadge("Optional", variant: .outline), scheme, "\(name(scheme)) Badge outline",
                      want: Want(fill: try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme),
                                 ink: ink,
                                 edge: try DrawnPixels.resolved(KozmosColors.semanticsBorderInput, in: scheme)),
                      fillAt: CGPoint(x: 6, y: 16), words: words, into: &wrong)
        }
        XCTAssertEqual(wrong, [])
    }

    @MainActor func testCounterDestructiveIsDanger600UnderForeground1000() throws {
        var wrong: [String] = []
        for scheme in Self.schemes {
            try check(KozmosCounter("128", tone: .destructive), scheme, "\(name(scheme)) Counter destructive",
                      want: Want(fill: try DrawnPixels.resolved(KozmosColors.primitivesColorsEmotionalDanger600, in: scheme),
                                 ink: try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground1000, in: scheme),
                                 edge: nil),
                      fillAt: CGPoint(x: 3, y: 10),
                      words: { size in CGRect(x: 7, y: 4, width: size.width - 14, height: size.height - 8) },
                      into: &wrong)
        }
        XCTAssertEqual(wrong, [])
    }

    // MARK: - Chip

    @MainActor func testChipDestructiveAtRestIsReactsTintEdgeAndOnSurfaceWords() throws {
        var wrong: [String] = []
        let danger = KozmosColors.primitivesColorsEmotionalDanger600
        for scheme in Self.schemes {
            try check(KozmosChip(text: "Remove all", variant: .destructive, action: {}), scheme,
                      "\(name(scheme)) Chip destructive at rest",
                      want: Want(fill: try onPage([(danger, 0.1)], scheme),
                                 ink: try DrawnPixels.resolved(KozmosColors.semanticsEmotionDangerOnsurface, in: scheme),
                                 edge: try onPage([(danger, 0.1), (danger, 0.3)], scheme)),
                      fillAt: CGPoint(x: 6, y: 16),
                      words: { size in CGRect(x: 12, y: 4, width: size.width - 24, height: size.height - 8) },
                      into: &wrong)
        }
        XCTAssertEqual(wrong, [])
    }

    @MainActor func testChipDestructiveSelectedIsDanger600UnderForeground1000() throws {
        var wrong: [String] = []
        for scheme in Self.schemes {
            let danger = try DrawnPixels.resolved(KozmosColors.primitivesColorsEmotionalDanger600, in: scheme)
            try check(KozmosChip(text: "Remove all", variant: .destructive, selected: true, action: {}), scheme,
                      "\(name(scheme)) Chip destructive selected",
                      want: Want(fill: danger,
                                 ink: try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground1000, in: scheme),
                                 edge: danger),
                      fillAt: CGPoint(x: 6, y: 16),
                      words: { size in CGRect(x: 12, y: 4, width: size.width - 24, height: size.height - 8) },
                      into: &wrong)
        }
        XCTAssertEqual(wrong, [])
    }

    // MARK: - Icon

    /// React's `text-destructive-text`: the danger role, danger 700 in both
    /// themes' ramps, which reads 4.5:1 on the page where danger 600 is the
    /// fill.
    @MainActor func testIconDestructiveIsTheDangerRole() throws {
        var wrong: [String] = []
        for scheme in Self.schemes {
            let role = try DrawnPixels.resolved(KozmosColors.semanticsEmotionDangerText, in: scheme)
            let colour = try DrawnPixels.resolved(KozmosIconColor.destructive.swiftUIColor, in: scheme)
            if !close(colour, role, within: 1) {
                wrong.append("\(name(scheme)): Icon destructive is \(hex(colour)), not the danger role \(hex(role))")
            }
            let drawn = try draw(KozmosIcon("bluetooth-off", size: .xl, color: .destructive), scheme)
            if drawn.boundingBox(where: DrawnPixels.matches(role, tolerance: 6)) == nil {
                wrong.append("\(name(scheme)): no stroke of the icon is drawn in the danger role \(hex(role))")
            }
        }
        XCTAssertEqual(wrong, [])
    }

    // MARK: - RoutePreviewPanel

    /// Audit item 6: the alert slot is the alert emotion's surface, its
    /// words in the emotion's onSurface, as React's `EMOTION_FILLED_CLASSES`
    /// draw it with the alert emotion's properties. The slot is drawn alone:
    /// the panel holds it in a scroll view, which a drawing without a window
    /// leaves empty.
    @MainActor func testRoutePreviewAlertSlotIsTheAlertSurfaceUnderItsOnSurfaceWords() throws {
        var wrong: [String] = []
        for scheme in Self.schemes {
            let slot = KozmosRoutePreviewAlertSlot(content: Text("Step-free route unavailable"))
                .frame(width: 328)
                .padding(16)
                .background(KozmosColors.primitivesColorsBackground0)
            let drawn = try DrawnPixels.draw(slot.environment(\.colorScheme, scheme), scale: 3)
            let surface = try DrawnPixels.resolved(KozmosColors.semanticsEmotionAlertSurface, in: scheme)
            let onSurface = try DrawnPixels.resolved(KozmosColors.semanticsEmotionAlertOnsurface, in: scheme)
            guard let box = drawn.boundingBox(where: DrawnPixels.matches(surface, tolerance: 3)) else {
                wrong.append("\(name(scheme)): nothing is drawn in the alert surface \(hex(surface))")
                continue
            }
            let words = ink(drawn, in: box.insetBy(dx: 6, dy: 6), against: surface)
            let ratio = words.map { Self.contrast($0, surface) } ?? 1
            print("Recipe parity, \(name(scheme)) RoutePreviewPanel alert: slot \(box), words \(hex(words)), \(String(format: "%.2f", ratio)):1")
            if box.width < 320 || box.height < 30 {
                wrong.append("\(name(scheme)): the alert surface is \(box.size), not the slot's")
            }
            if !close(words, onSurface, within: 14) {
                wrong.append("\(name(scheme)): the alert's words are \(hex(words)), not its onSurface \(hex(onSurface))")
            }
            if ratio < 4.5 { wrong.append("\(name(scheme)): the alert's words read \(ratio):1 on its surface") }
        }
        XCTAssertEqual(wrong, [])
    }
}
