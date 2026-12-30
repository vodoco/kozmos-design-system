#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// What stands how far from what in a field, measured on what is drawn: a
/// field's chips from its edge, a slider's label from its thumb, and the
/// ColorPicker's presets and value boxes in their panel. The web and Android
/// hold to the same numbers.
final class KozmosFieldMeasuresTests: XCTestCase {
    private typealias Ink = (r: UInt8, g: UInt8, b: UInt8)
    private static func near(_ a: Ink, _ b: Ink, _ most: Int = 3) -> Bool {
        abs(Int(a.r) - Int(b.r)) <= most && abs(Int(a.g) - Int(b.g)) <= most && abs(Int(a.b) - Int(b.b)) <= most
    }
    private static func isPage(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r > 200 && g < 90 && b > 200 }
    private static func isWhite(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r > 246 && g > 246 && b > 246 }
    private static func isRed(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r > 215 && g < 70 && b < 60 }

    /// `view`, `width` wide, 20 from the top and the start of a page of `page`.
    @MainActor private func draw<V: View>(_ view: V, width: CGFloat, height: CGFloat, page: Color = Color(red: 1, green: 0, blue: 1),
                                          _ scheme: ColorScheme = .light) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            view.frame(width: width).fixedSize(horizontal: false, vertical: true).padding(20)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .background(page).environment(\.colorScheme, scheme),
            size: CGSize(width: width + 40, height: height))
    }

    // MARK: Chips in a field

    /// The first chip is 8 from the field's outer edge at its top and at its
    /// start, and the last row 8 from its foot, whatever is on the row; rows
    /// are 6 apart. One row is 44: 8, 28 and 8.
    @MainActor func testChipsStandEightFromTheirFieldsEdgeOverUnderAndBeside() async throws {
        let options = ["Level 1", "Level 2", "Level 3", "Level 4"].map { KozmosListboxOption(value: $0, label: $0) }
        var wrong: [String] = []
        for (state, off, read) in [("at rest", false, false), ("disabled", true, false), ("read only", false, true)] {
            for (chips, rows) in [(1, 1), (2, 1), (4, 2)] {
                let values = options.prefix(chips).map(\.value)
                let fields: [(String, CGFloat, AnyView)] = [
                    ("MultiSelect", rows == 1 && chips == 1 ? 260 : 340, AnyView(KozmosMultiSelect(selectedValues: .constant(values), options: options, disabled: off, readOnly: read))),
                    ("ChipInput", rows == 1 && chips == 1 ? 260 : 300, AnyView(KozmosChipInput(values: .constant(values), disabled: off, readOnly: read))),
                ]
                for (part, width, view) in fields {
                    let at = "\(part), \(chips) chip(s), \(state)"
                    let drawn = try await draw(view, width: width, height: 160)
                    let field = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: width + 40, height: 160)) { !Self.isPage($0, $1, $2) }, at)
                    let fill = drawn.color(at: CGPoint(x: field.minX + 4, y: field.minY + 22))
                    func other(_ x: CGFloat, _ y: CGFloat) -> Bool { !Self.near(drawn.color(at: CGPoint(x: field.minX + x, y: field.minY + y)), fill) }
                    let step: CGFloat = 1 / drawn.scale, half = step / 2
                    // Down from the field's top and up from its foot, where the
                    // pill's round end is over; and in from its start, half way
                    // up the first row. Past the field's own line of 1.
                    let top = stride(from: 1 + half, to: 30, by: step).first { other(24, $0) }.map { $0 - half } ?? -1
                    let foot = stride(from: 1 + half, to: 30, by: step).first { other(24, field.height - $0) }.map { $0 - half } ?? -1
                    let start = stride(from: 1 + half, to: 30, by: step).first { other($0, 22) }.map { $0 - half } ?? -1
                    print("MEASURE chips \(at): field \(field.height), top \(top), start \(start), foot \(foot)")
                    let tall = CGFloat(rows) * 28 + CGFloat(rows - 1) * 6 + 16
                    for (what, got, want) in [("the field's height", field.height, tall), ("over", top, 8), ("beside", start, 8), ("under", foot, 8)]
                    where abs(got - want) > 0.34 { wrong.append("\(at): \(what) \(got), not \(want)") }
                    if rows == 2 {
                        let between = stride(from: 36 + half, to: 42, by: step).filter { other(24, $0) }.count
                        if between > 0 || !other(24, 35.5) || !other(24, 42.5) { wrong.append("\(at): the rows are not 6 apart") }
                    }
                }
            }
        }
        XCTAssertEqual(wrong, [])
    }

    /// A field nothing can be typed in keeps no empty row for typing: one chip
    /// in a narrow field is one row of 44, as it is on the web.
    @MainActor func testALockedFieldKeepsNoEmptyRowForTyping() async throws {
        let options = [KozmosListboxOption(value: "1", label: "Level 1")]
        for (state, off, read) in [("disabled", true, false), ("read only", false, true)] {
            let fields: [(String, CGFloat, AnyView)] = [
                ("MultiSelect", 167, AnyView(KozmosMultiSelect(selectedValues: .constant(["1"]), options: options, disabled: off, readOnly: read))),
                ("ChipInput", 120, AnyView(KozmosChipInput(values: .constant(["Level 1"]), disabled: off, readOnly: read))),
            ]
            for (part, width, view) in fields {
                let drawn = try await draw(view, width: width, height: 160)
                let field = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: width + 40, height: 160)) { !Self.isPage($0, $1, $2) })
                XCTAssertEqual(field.height, 44, accuracy: 0.34, "\(part), \(state)")
            }
        }
    }

    // MARK: A slider's label

    /// The system's sliders in `view`, each with its frame and its thumb's in
    /// the window. Asked of the slider: a hosted picture leaves the thumb out.
    /// On the simulator's screen the thumb is drawn in just this box.
    @MainActor private func sliders<V: View>(_ view: V, height: CGFloat = 700) async throws -> [(window: UIWindow, slider: UISlider, frame: CGRect, thumb: CGRect)] {
        func found(_ view: UIView) -> [UISlider] { (view as? UISlider).map { [$0] } ?? view.subviews.flatMap(found) }
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 360, height: height))
        window.rootViewController = UIHostingController(
            rootView: view.frame(width: 320).fixedSize(horizontal: false, vertical: true).padding(20)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).ignoresSafeArea())
        window.isHidden = false
        window.layoutIfNeeded()
        try await Task.sleep(nanoseconds: 300_000_000)
        addTeardownBlock { @MainActor in window.isHidden = true }
        return found(window).map { slider in
            let thumb = slider.thumbRect(forBounds: slider.bounds, trackRect: slider.trackRect(forBounds: slider.bounds), value: slider.value)
            return (window, slider, slider.convert(slider.bounds, to: window), slider.convert(thumb, to: window))
        }.sorted { $0.frame.minY < $1.frame.minY }
    }

    /// A slider's label stands 6 over the thumb, as a field's stands 6 over
    /// the field, its message 6 under it, and the slider still takes a touch
    /// in the whole of its own frame.
    @MainActor func testASlidersLabelStandsSixOverItsThumb() async throws {
        let line = UIHostingController(rootView: KozmosFieldLabel(text: "Hue", required: false, color: .black)).sizeThatFits(in: CGSize(width: 300, height: 100)).height
        for error in [nil, "Too low"] as [String?] {
            let view = KozmosSlider(value: .constant(0.6), label: "Hue", errorMessage: error)
            let whole = UIHostingController(rootView: view.frame(width: 320)).sizeThatFits(in: CGSize(width: 320, height: 300)).height
            let found = try await sliders(view)
            let one = try XCTUnwrap(found.first, "no slider")
            print("MEASURE slider, message \(error ?? "none"): label's line \(line), frame \(one.frame), thumb \(one.thumb), label to thumb \(one.thumb.minY - 20 - line), thumb to the end \(20 + whole - one.thumb.maxY)")
            XCTAssertEqual(one.thumb.minY - 20 - line, 6, accuracy: 0.34, "the label over the thumb")
            XCTAssertEqual(20 + whole - one.thumb.maxY, error == nil ? 0 : 6 + line, accuracy: 0.34, "the thumb to the message's end")
            XCTAssertGreaterThanOrEqual(one.frame.height, 31, "the slider's own frame is cut")
            for y in stride(from: one.frame.minY + 0.5, to: one.frame.maxY, by: 1) {
                let hit = one.window.hitTest(CGPoint(x: one.thumb.midX, y: y), with: nil)
                XCTAssertTrue(hit?.isDescendant(of: one.slider) ?? false, "no touch \(y - one.frame.minY) down the slider")
            }
        }
    }

    /// Hue's and Opacity's labels stand 6 over their thumbs in the picker too.
    @MainActor func testThePickersSliderLabelsStandSixOverTheirThumbs() async throws {
        let picker = KozmosColorPicker(value: .constant("#1051E8"), alpha: .constant(60), presets: [], defaultOpen: true)
        let found = try await sliders(picker)
        XCTAssertEqual(found.count, 2)
        let drawn = try await draw(picker, width: 320, height: 700, page: .white)
        for (one, name) in zip(found, ["Hue", "Opacity"]) {
            // The word in its line of 20, against the same word drawn alone.
            let isInk = { (r: UInt8, _: UInt8, _: UInt8) in r < 120 }
            let alone = try await draw(KozmosFieldLabel(text: name, required: false, color: KozmosInk.default), width: 100, height: 60, page: .white)
            let word = try XCTUnwrap(alone.boundingBox(in: CGRect(x: 0, y: 0, width: 140, height: 60), where: isInk))
            let ink = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 30, y: one.thumb.minY - 30, width: 70, height: 29), where: isInk), name)
            let gap = one.thumb.minY - (ink.minY + 40 - word.minY)
            print("MEASURE picker \(name): label to thumb \(gap)")
            XCTAssertEqual(gap, 6, accuracy: 0.5, name)
        }
    }

    // MARK: The picker's presets

    /// A preset is a rounded square of 32 with corners of 8. The first of a
    /// row stands on the panel's content edge, the last column's on the other,
    /// with even spaces between; a short last row keeps the columns. The one
    /// chosen has a ring of 40 with corners of 12, 2 wide.
    @MainActor func testPresetsAreRoundedSquaresFromEdgeToEdge() async throws {
        let presets = (0..<11).map { String(format: "#%02X0000", 255 - $0) }
        for width in [320, 390] as [CGFloat] {
            let drawn = try await draw(KozmosColorPicker(value: .constant("#1051E8"), presets: presets, defaultOpen: true), width: width, height: 800, page: .white)
            let found = drawn.shapes(in: CGRect(x: 0, y: 200, width: width + 40, height: 600), where: Self.isRed).filter { $0.width > 20 }
                .sorted { ($0.minY.rounded(), $0.minX) < ($1.minY.rounded(), $1.minX) }
            guard found.count == presets.count else { XCTFail("\(width): \(found.count) presets drawn"); continue }
            let content = width - 24, columns = Int((content + 12) / 44), pitch = (content - 32) / CGFloat(columns - 1)
            print("MEASURE presets at \(width): first \(found[0].minX - 1 - 32) from the content edge, last column's \(width + 20 - 12 - found[columns - 1].maxX - 1) from the other, \(found[0].size) of colour, pitch \(found[1].minX - found[0].minX), rows \(found[columns].minY - found[0].minY)")
            for (i, box) in found.enumerated() {
                let left = 20 + 12 + CGFloat(i % columns) * pitch
                XCTAssertEqual(box.minX - 1, left, accuracy: 0.5, "\(width): preset \(i + 1)'s start")
                XCTAssertEqual(box.width, 30, accuracy: 0.5, "\(width): preset \(i + 1)")
                XCTAssertEqual(box.height, 30, accuracy: 0.5, "\(width): preset \(i + 1)")
                XCTAssertEqual(box.minY, found[0].minY + CGFloat(i / columns) * 44, accuracy: 0.5, "\(width): preset \(i + 1)'s row")
            }
            func corner(_ box: CGRect, _ inset: CGFloat) -> Ink { drawn.color(at: CGPoint(x: box.minX - 1 + inset, y: box.minY - 1 + inset)) }
            XCTAssertTrue(Self.near(corner(found[0], 1.7), (255, 255, 255), 12), "\(width): a corner tighter than 8, \(corner(found[0], 1.7))")
            XCTAssertFalse(Self.near(corner(found[0], 3), (255, 255, 255), 60), "\(width): a corner rounder than 8, \(corner(found[0], 3))")

            let chosen = try await draw(KozmosColorPicker(value: .constant(presets[2]), presets: presets, defaultOpen: true), width: width, height: 800, page: .white)
            let theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: .light)
            let isTheme = { (r: UInt8, g: UInt8, b: UInt8) in Self.near((r, g, b), (theme.r, theme.g, theme.b), 12) }
            let swatch = found[2].insetBy(dx: -1, dy: -1)
            let ring = try XCTUnwrap(chosen.boundingBox(in: swatch.insetBy(dx: -6, dy: -6), where: isTheme), "\(width): no ring")
            print("MEASURE ring at \(width): \(ring) round \(swatch)")
            XCTAssertEqual(ring.width, 40, accuracy: 0.5); XCTAssertEqual(ring.height, 40, accuracy: 0.5)
            XCTAssertEqual(ring.midX, swatch.midX, accuracy: 0.5); XCTAssertEqual(ring.midY, swatch.midY, accuracy: 0.5)
            let on = chosen.color(at: CGPoint(x: ring.minX + 4.3, y: ring.minY + 4.3)), out = chosen.color(at: CGPoint(x: ring.minX + 2.8, y: ring.minY + 2.8))
            XCTAssertTrue(isTheme(on.r, on.g, on.b), "\(width): the ring's corner is not 12, \(on)")
            XCTAssertTrue(Self.near(out, (255, 255, 255), 12), "\(width): the ring's corner is tighter than 12, \(out)")
        }
    }

    // MARK: The picker's value boxes

    /// Each value is in the middle of its box, both ways, and the boxes are 36
    /// tall on one line.
    @MainActor func testEachValueIsInTheMiddleOfItsBox() async throws {
        for (width, format, count) in [(390, .hsl, 5), (390, .rgb, 5), (390, .hex, 3)] as [(CGFloat, KozmosColorPickerFormat, Int)] {
            let drawn = try await draw(KozmosColorPicker(value: .constant("#1051E8"), alpha: .constant(100), presets: [], format: format, defaultOpen: true),
                                       width: width, height: 640, page: .white)
            let line = try DrawnPixels.resolved(KozmosColors.semanticsBorderInput, in: .light)
            let isLine = { (r: UInt8, g: UInt8, b: UInt8) in Self.near((r, g, b), (line.r, line.g, line.b), 24) }
            let shapes: [CGRect] = drawn.shapes(in: CGRect(x: 0, y: 240, width: width + 40, height: 400), where: isLine)
            let boxes: [CGRect] = shapes.filter { $0.height > 30 && $0.height < 39 && $0.width > 40 }.sorted { $0.minX < $1.minX }
            XCTAssertEqual(boxes.count, count, "\(format): \(boxes)")
            for (i, box) in boxes.enumerated() {
                // Inside the box's round corners, whose line is as dark as a word.
                let words = try XCTUnwrap(drawn.boundingBox(in: box.insetBy(dx: 6, dy: 9)) { r, _, _ in r < 150 }, "\(format) \(i)")
                print("MEASURE box \(format) \(i): \(box), words off its middle by \(words.midX - box.midX), \(words.midY - box.midY)")
                XCTAssertEqual(box.height, 36, accuracy: 0.34, "\(format) \(i)")
                XCTAssertEqual(box.minY, boxes[0].minY, accuracy: 0.34, "\(format) \(i)")
                XCTAssertEqual(words.midX, box.midX, accuracy: 1, "\(format) \(i)")
                XCTAssertEqual(words.midY, box.midY, accuracy: 1, "\(format) \(i)")
            }
        }
    }
}
#endif
