import SwiftUI
import XCTest
@testable import Kozmos

/// The open colour picker's format row — the format's list, the value boxes
/// and the opacity box — at a phone's widths: one line that fills the panel,
/// the format 72 and the rest sharing what is left, 8 apart, as the web's
/// does. At the largest text sizes what does not fit fills the next line.
///
/// The format's box and the palette's are lists, which an iPhone draws only in
/// a window: there they are read from one. The colour is #FF0000, so the
/// square holds no bluish grey for the boxes' border to be mistaken for, and
/// there are no presets, so the palette is the panel's last box.
final class KozmosColorPickerFormatRowTests: XCTestCase {
    private static let margin: CGFloat = 16

    private struct Box: CustomStringConvertible {
        /// Left and right edges, top and bottom, in points.
        let minX: CGFloat, maxX: CGFloat, minY: CGFloat, maxY: CGFloat
        var width: CGFloat { maxX - minX }
        var height: CGFloat { maxY - minY }
        var description: String {
            String(format: "%.1f–%.1f (%.1f wide, %.1f tall)", minX, maxX, width, height)
        }
    }

    private struct Row: CustomStringConvertible {
        /// The panel's left and right edges, in points.
        let panelMinX: CGFloat, panelMaxX: CGFloat
        /// The boxes, a line of them at a time, top to bottom, each line left to right.
        let lines: [[Box]]
        var description: String {
            String(format: "panel %.1f–%.1f; ", panelMinX, panelMaxX)
                + lines.enumerated().map { "line \($0.offset + 1): \($0.element)" }.joined(separator: "; ")
        }
    }

    @MainActor private static func picker(
        width: CGFloat, format: KozmosColorPickerFormat = .hsl, rtl: Bool = false,
        textSize: DynamicTypeSize = .large
    ) -> some View {
        // The swatches at the top left are the boxes' border colour and the
        // panel's as drawn, for their outlines to be found by.
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 0) {
                KozmosColors.semanticsBorderInput.frame(width: 8, height: 8)
                KozmosColors.semanticsBorderSubtle.frame(width: 8, height: 8)
            }
            KozmosColorPicker(value: .constant("#FF0000"), presets: [], format: format, defaultOpen: true)
                .frame(width: width)
                .padding(.horizontal, margin)
                .padding(.vertical, 8)
                .environment(\.layoutDirection, rtl ? .rightToLeft : .leftToRight)
        }
        // A green no part of the picker draws, and no shade of the border.
        .background(Color(.sRGB, red: 0, green: 0.6, blue: 0, opacity: 1))
        .environment(\.colorScheme, .light)
        .environment(\.dynamicTypeSize, textSize)
    }

    #if os(iOS)
    @MainActor private static func draw<V: View>(_ picker: V, width: CGFloat) async throws -> RenderedPixels {
        try await RenderedPixels.render(picker.frame(maxHeight: .infinity, alignment: .top), size: CGSize(width: width + 2 * margin, height: 1100))
    }
    #else
    @MainActor private static func draw<V: View>(_ picker: V, width: CGFloat) async throws -> DrawnPixels {
        try DrawnPixels.draw(picker, scale: 3)
    }
    #endif

    /// Reads the panel's edges and the format row's boxes off the drawing:
    /// the boxes are the bands of pixel rows, above the palette field, that
    /// cross vertical lines in the boxes' border colour; the panel's own two
    /// are in its own.
    @MainActor private func row(
        width: CGFloat, format: KozmosColorPickerFormat = .hsl, rtl: Bool = false,
        textSize: DynamicTypeSize = .large
    ) async throws -> Row {
        let pixels = try await Self.draw(Self.picker(width: width, format: format, rtl: rtl, textSize: textSize), width: width), scale = pixels.scale
        let boxLine = pixels.color(at: CGPoint(x: 4, y: 4)), panelLine = pixels.color(at: CGPoint(x: 12, y: 4))
        func matches(_ line: (r: UInt8, g: UInt8, b: UInt8), _ x: Int, _ y: Int) -> Bool {
            let p = pixels.color(at: CGPoint(x: (CGFloat(x) + 0.5) / scale, y: (CGFloat(y) + 0.5) / scale))
            return abs(Int(p.r) - Int(line.r)) <= 10 && abs(Int(p.g) - Int(line.g)) <= 10 && abs(Int(p.b) - Int(line.b)) <= 10
        }
        let isBorder: (Int, Int) -> Bool = { matches(boxLine, $0, $1) }
        // Each pixel row's runs of a border, as pixel columns.
        func runs(_ y: Int, _ isBorder: (Int, Int) -> Bool) -> [ClosedRange<Int>] {
            var found: [ClosedRange<Int>] = []
            var start: Int?
            for x in 0...pixels.width {
                let hit = x < pixels.width && isBorder(x, y)
                if hit, start == nil { start = x }
                if !hit, let s = start {
                    if let last = found.last, s - last.upperBound <= 2 {
                        found[found.count - 1] = last.lowerBound...(x - 1)
                    } else {
                        found.append(s...(x - 1))
                    }
                    start = nil
                }
            }
            return found
        }
        let rowRuns = (0..<pixels.height).map { runs($0, isBorder) }
        var bands: [ClosedRange<Int>] = []
        for y in rowRuns.indices where rowRuns[y].count >= 2 {
            if let last = bands.last, last.upperBound == y - 1 { bands[bands.count - 1] = last.lowerBound...y } else { bands.append(y...y) }
        }
        // The palette field is the last band and the format row's last line
        // the band above it; the lines above that are 8pt apart, closer than
        // the 16pt between the row and the opacity slider.
        let palette = try XCTUnwrap(bands.last, "no palette field")
        var lineBands: [ClosedRange<Int>] = []
        for band in bands.dropLast().reversed() {
            if let below = lineBands.first, CGFloat(below.lowerBound - band.upperBound) / scale >= 10 { break }
            lineBands.insert(band, at: 0)
        }
        XCTAssertFalse(lineBands.isEmpty, "no format row above the palette field")
        let middleOfPalette = runs((palette.lowerBound + palette.upperBound) / 2) { matches(panelLine, $0, $1) }
        // A box's edge is drawn inside its frame, so the frame is where the
        // line starts on one side and where it ends on the other.
        let start: (ClosedRange<Int>) -> CGFloat = { CGFloat($0.lowerBound) / scale }
        let end: (ClosedRange<Int>) -> CGFloat = { CGFloat($0.upperBound + 1) / scale }
        let lines: [[Box]] = lineBands.map { band in
            let middle = (band.lowerBound + band.upperBound) / 2
            // A side is straight for a while; the list's chevron, in the same
            // colour, is not.
            let sides = rowRuns[middle].filter { run in
                [-4, 4].allSatisfy { up in run.contains { isBorder($0, middle + Int(CGFloat(up) * scale)) } }
            }
            return stride(from: 0, to: sides.count - 1, by: 2).map { i in
                let minX = start(sides[i]), maxX = end(sides[i + 1])
                // The box's top and bottom borders, straight up and down from
                // its middle. A line of one box starts its band below its top
                // border, where its sides part, so look a little past it.
                let column = Int((minX + maxX) / 2 * scale)
                let reach = Int(4 * scale)
                var top = middle, bottom = middle
                while top > band.lowerBound - reach, !isBorder(column, top) { top -= 1 }
                while bottom < band.upperBound + reach, !isBorder(column, bottom) { bottom += 1 }
                // Out through the line.
                while top > 0, isBorder(column, top - 1) { top -= 1 }
                while bottom < pixels.height - 1, isBorder(column, bottom + 1) { bottom += 1 }
                return Box(minX: minX, maxX: maxX, minY: CGFloat(top) / scale, maxY: CGFloat(bottom + 1) / scale)
            }
        }
        return Row(
            panelMinX: start(try XCTUnwrap(middleOfPalette.first)),
            panelMaxX: end(try XCTUnwrap(middleOfPalette.last)),
            lines: lines
        )
    }

    private static let phoneWidths: [CGFloat] = [320, 343, 359, 390]

    @MainActor private func laidOutWidth<V: View>(_ view: V, width: CGFloat) -> CGFloat {
        let offered = CGSize(width: width, height: 10_000)
        #if canImport(UIKit)
        return UIHostingController(rootView: view).sizeThatFits(in: offered).width
        #else
        return NSHostingController(rootView: view).sizeThatFits(in: offered).width
        #endif
    }

    /// Offered a phone's width, the open picker takes no more of it, in
    /// every format and reading direction.
    @MainActor func testTheOpenPickerIsNoWiderThanTheWidthItIsGiven() {
        for width in Self.phoneWidths {
            for format in [KozmosColorPickerFormat.hsl, .rgb, .hex] {
                for rtl in [false, true] {
                    let picker = KozmosColorPicker(value: .constant("#135BEC"), format: format, defaultOpen: true)
                        .environment(\.layoutDirection, rtl ? .rightToLeft : .leftToRight)
                    XCTAssertLessThanOrEqual(laidOutWidth(picker, width: width), width + 0.01,
                                             "\(format) at \(width)\(rtl ? ", right to left" : "")")
                }
            }
        }
    }

    /// Every box is drawn inside the panel's 12pt padding, none over another,
    /// in both reading directions. In RGB, #FF0000's channels are 255, 0 and
    /// 0: two boxes say the same, and both are drawn.
    @MainActor func testEveryBoxIsDrawnInsideThePanel() async throws {
        for width in Self.phoneWidths {
            for format in [KozmosColorPickerFormat.hsl, .rgb, .hex] {
                for rtl in [false, true] {
                    let row = try await row(width: width, format: format, rtl: rtl)
                    let state = "\(format) at \(width)\(rtl ? ", right to left" : ""): \(row)"
                    XCTAssertEqual(row.panelMinX, Self.margin, accuracy: 0.5, state)
                    XCTAssertEqual(row.panelMaxX, Self.margin + width, accuracy: 0.5, state)
                    XCTAssertEqual(row.lines.flatMap { $0 }.count, format == .hex ? 3 : 5, state)
                    for line in row.lines {
                        for box in line {
                            XCTAssertGreaterThanOrEqual(box.minX, row.panelMinX + 12 - 0.5, state)
                            XCTAssertLessThanOrEqual(box.maxX, row.panelMaxX - 12 + 0.5, state)
                        }
                        for (left, right) in zip(line, line.dropFirst()) {
                            XCTAssertGreaterThanOrEqual(right.minX - left.maxX, 8 - 0.5, state)
                        }
                    }
                }
            }
        }
    }

    /// On every phone one line, from edge to edge of the panel's contents:
    /// the format 72 and the values sharing the rest, HEX's one taking 52 more
    /// than the opacity's.
    @MainActor func testTheRowFillsThePanelOnEveryPhone() async throws {
        for (width, value, hex, opacity): (CGFloat, CGFloat, CGFloat, CGFloat) in [
            (320, 48, 130, 78), (343, 53.75, 141.5, 89.5), (359, 57.75, 149.5, 97.5), (390, 65.5, 165, 113),
        ] {
            for (format, widths) in [(KozmosColorPickerFormat.hsl, [72, value, value, value, value]), (.hex, [72, hex, opacity])] {
                for rtl in [false, true] {
                    let row = try await row(width: width, format: format, rtl: rtl)
                    let state = "\(format) at \(width)\(rtl ? ", right to left" : ""): \(row)"
                    XCTAssertEqual(row.lines.count, 1, state)
                    let boxes = try XCTUnwrap(row.lines.first)
                    guard boxes.count == widths.count else { return XCTFail(state) }
                    for (box, expected) in zip(rtl ? boxes.reversed() : boxes, widths) {
                        XCTAssertEqual(box.width, expected, accuracy: 0.5, state)
                        XCTAssertEqual(box.height, 36, accuracy: 0.5, state)
                    }
                    for (left, right) in zip(boxes, boxes.dropFirst()) { XCTAssertEqual(right.minX - left.maxX, 8, accuracy: 0.5, state) }
                    XCTAssertEqual(boxes[0].minX, row.panelMinX + 12, accuracy: 0.5, state)
                    XCTAssertEqual(boxes[boxes.count - 1].maxX, row.panelMaxX - 12, accuracy: 0.5, state)
                }
            }
        }
    }

    #if os(iOS)
    /// At the largest text sizes the row still fits the width, and wraps
    /// rather than squeezing a box's text: every box on a line is as tall as
    /// the others, one line of its text. The value boxes used to stop at
    /// 72pt, so at accessibility sizes their digits stood one above another,
    /// the menu's label became an ellipsis and the opacity broke across lines,
    /// even at 390.
    @MainActor func testAtLargeTextSizesTheRowWrapsRatherThanSqueezingItsText() async throws {
        for textSize in [DynamicTypeSize.xxxLarge, .accessibility1, .accessibility3, .accessibility5] {
            for width in [CGFloat(343), 390] {
                for format in [KozmosColorPickerFormat.hsl, .hex] {
                    let state = "\(format) at \(width), \(textSize)"
                    let picker = KozmosColorPicker(value: .constant("#135BEC"), format: format, defaultOpen: true)
                        .environment(\.dynamicTypeSize, textSize)
                    XCTAssertLessThanOrEqual(laidOutWidth(picker, width: width), width + 0.01, state)
                    let row = try await row(width: width, format: format, textSize: textSize)
                    for line in row.lines {
                        let heights = line.map(\.height)
                        XCTAssertLessThanOrEqual((heights.max() ?? 0) - (heights.min() ?? 0), 1, "\(state): \(row)")
                    }
                }
            }
        }
    }
    #endif
}

#if !os(iOS)
private extension DrawnPixels {
    func color(at point: CGPoint) -> (r: UInt8, g: UInt8, b: UInt8) {
        let found = pixel(at: point)
        return (found.r, found.g, found.b)
    }
}
#endif
