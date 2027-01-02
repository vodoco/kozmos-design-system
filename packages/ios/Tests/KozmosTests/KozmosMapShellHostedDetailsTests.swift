import SwiftUI
import XCTest
@testable import Kozmos

/// What the shell tells its panel's content it leaves above it (GAP-083), by
/// the rule itself. Runs in `swift test`, where every shell would float its
/// panel beside the map, so the width class is an argument.
final class KozmosMapShellPanelContentTopTests: XCTestCase {
    private func shell<Header: View>(
        detents: [KozmosMapPanelDetent] = [.collapsed, .medium, .large],
        @ViewBuilder header: () -> Header = { EmptyView() }
    ) -> KozmosAdaptiveMapShell<Color, EmptyView, EmptyView, Color, EmptyView> {
        KozmosAdaptiveMapShell(panelDetents: detents, map: { Color.red }, panel: { Color.green }, panelHeader: header)
    }

    /// Under a grabber: its 16-point row, and 4 more for its target's spacing.
    func testUnderAGrabberTheContentIsToldTheRowAndItsClearance() {
        let top = shell().panelContentTop(isRegularWidth: false)
        XCTAssertTrue(shell().drawsGrabber(isRegularWidth: false), "three detents draw no grabber")
        XCTAssertEqual(top.inset, 16, accuracy: 0.001)
        XCTAssertEqual(top.clearance, 4, accuracy: 0.001)
    }

    /// The shell supplies its own top inset or a gap under the header.
    func testWithNoGrabberUnderAHeaderOrBesideTheMapTheContentIsToldSixteen() {
        let cases: [(String, (inset: CGFloat, clearance: CGFloat))] = [
            ("a single detent", shell(detents: [.medium]).panelContentTop(isRegularWidth: false)),
            ("under a panel header", shell { Color.blue.frame(height: 60) }.panelContentTop(isRegularWidth: false)),
            ("beside the map", shell().panelContentTop(isRegularWidth: true)),
        ]
        for (name, top) in cases {
            XCTAssertEqual(top.inset, 16, accuracy: 0.001, "\(name): the content is told \(top.inset) is left above it")
            XCTAssertEqual(top.clearance, 0, accuracy: 0.001, "\(name): the content is asked to keep \(top.clearance) clear")
        }
        XCTAssertFalse(shell(detents: [.medium]).drawsGrabber(isRegularWidth: false), "a single detent draws a grabber")
    }
}

#if os(iOS)
/// GAP-083 (row 82), found on the MAP-474 boards: hosted in the map shell's
/// panel, the details card's close button sat further from the panel's top
/// than from its side. The card's header pads 16 on every side, and a sheet
/// that draws a grabber already leaves the grabber's 16-point row above its
/// content: 32 down and 16 in. Each case is drawn, and the button found where
/// it was drawn — the one outline in the panel's top trailing corner — and
/// measured against the panel's edges, themselves found where they were drawn.
final class KozmosMapShellHostedDetailsTests: XCTestCase {
    private let phone = CGSize(width: 390, height: 800)

    private let poi = KozmosPOIPresentation(
        id: "harbour-coffee", name: "Harbour Coffee Co.", floorId: "2", floorLabel: "Level 2",
        actions: [.favourite, .bookmark]
    )

    /// The card as a product hosts it: favourite and save, or `toggles`,
    /// beside its close button.
    private func card(_ presentation: KozmosPOIDetailPanel.Presentation,
                      toggles: [KozmosPOIAction] = [.favourite, .bookmark],
                      name: String? = nil) -> KozmosPOIDetailPanel {
        KozmosPOIDetailPanel(
            poi: KozmosPOIPresentation(id: poi.id, name: name ?? poi.name, floorId: poi.floorId,
                                       floorLabel: poi.floorLabel, actions: toggles),
            actionLabels: [.favourite: "Favourite", .bookmark: "Save"],
            onAction: { _, _ in }, onClose: {}, presentation: presentation
        )
    }

    /// The shell on a phone with the card as its panel, left to right unless
    /// told otherwise, at the default text size unless told otherwise, and
    /// in the light theme whatever the simulator's own settings.
    private func sheet<Header: View>(
        detent: KozmosMapPanelDetent = .medium,
        detents: [KozmosMapPanelDetent] = [.collapsed, .medium, .large],
        presentation: KozmosPOIDetailPanel.Presentation = .sheet,
        toggles: [KozmosPOIAction] = [.favourite, .bookmark],
        name: String? = nil,
        direction: LayoutDirection = .leftToRight,
        textSize: DynamicTypeSize = .large,
        @ViewBuilder header: () -> Header = { EmptyView() }
    ) -> some View {
        KozmosAdaptiveMapShell(
            panelDetent: .constant(detent), panelDetents: detents,
            map: { Color.red }, panel: { card(presentation, toggles: toggles, name: name) }, panelHeader: header
        )
        .environment(\.horizontalSizeClass, .compact)
        .environment(\.layoutDirection, direction)
        .environment(\.colorScheme, .light)
        .environment(\.dynamicTypeSize, textSize)
    }

    /// The panel's surface and its border, as against the map's red and the
    /// shadow the panel casts on it.
    private static func isLight(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r > 150 && g > 150 && b > 150 }
    private static func isGreen(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { g > 150 && r < 120 && b < 140 }

    /// The panel as drawn: how far the light pixels reach across a row and
    /// down a column through `point`, which is inside it. The map around it
    /// is red, so nothing else there is light.
    private func panel(in pixels: RenderedPixels, size: CGSize, through point: CGPoint) throws -> CGRect {
        let row = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 0, y: point.y, width: size.width, height: 1), where: Self.isLight),
                                "no panel drawn across y = \(point.y)")
        let column = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: point.x, y: 0, width: 1, height: size.height), where: Self.isLight),
                                   "no panel drawn down x = \(point.x)")
        return CGRect(x: row.minX, y: column.minY, width: row.width, height: column.maxY - column.minY)
    }

    /// The docked sheet as drawn: the phone's whole width, its top where the
    /// light starts down a column clear of its rounded corners.
    private func sheetPanel(in pixels: RenderedPixels, size: CGSize) throws -> CGRect {
        let panel = try panel(in: pixels, size: size, through: CGPoint(x: 40, y: size.height - 10))
        XCTAssertEqual(panel.width, size.width, accuracy: 1, "not the docked sheet: \(panel)")
        return panel
    }

    /// Whether anything is drawn in the grabber's row at the sheet's middle:
    /// the grabber, where the sheet draws one, and otherwise nothing — unless
    /// the content has been pushed up into the row.
    private func drawsInGrabberRow(_ pixels: RenderedPixels, on panel: CGRect) -> Bool {
        pixels.boundingBox(in: CGRect(x: panel.midX - 30, y: panel.minY + 2, width: 60, height: 12), where: RenderedPixels.isInk) != nil
    }

    /// Where a bordered card's top edge is drawn under the grabber's row: its
    /// 1-point border, down a column clear of its rounded corners, where
    /// nothing else is drawn between the row and the card's header.
    private func cardTopBorder(in pixels: RenderedPixels, on panel: CGRect) throws -> CGFloat {
        let border = try XCTUnwrap(
            pixels.boundingBox(in: CGRect(x: 40, y: panel.minY + 2, width: 1, height: 16), where: RenderedPixels.isInk),
            "no card border drawn under the grabber's row")
        return border.midY
    }

    /// The close button's frame: its outline, a 1-point border inside the
    /// frame as the web's is, in the panel's top trailing corner from `top`
    /// down. It is the shape there nearest 44 square: a bordered card's own
    /// round corner runs beside it, 8 away (decision 313), and the map shows
    /// past the panel's.
    private func closeButton(in pixels: RenderedPixels, from top: CGFloat, end: CGFloat,
                             rightToLeft: Bool = false) throws -> CGRect {
        let region = CGRect(x: rightToLeft ? end : end - 62, y: top, width: 62, height: 70)
        func off(_ box: CGRect) -> CGFloat { abs(box.width - 44) + abs(box.height - 44) }
        let frame = try XCTUnwrap(pixels.shapes(in: region, where: RenderedPixels.isInk).min { off($0) < off($1) },
                                  "nothing drawn in the panel's top \(rightToLeft ? "left" : "right") corner")
        XCTAssertEqual(frame.width, 44, accuracy: 1, "not the close button's 44-point outline: \(frame)")
        XCTAssertEqual(frame.height, 44, accuracy: 1, "not the close button's 44-point outline: \(frame)")
        return frame
    }

    // MARK: A sheet

    /// The card starts at the sheet's top and its buttons stand in the
    /// sheet's corner beside the grabber, 8 from the top and 8 from the side
    /// (decision 316), at medium and fitted to the content, which the shell
    /// lays out apart. Decision 51 had them 16 and 16, under the grabber's
    /// row.
    @MainActor func testUnderAGrabberOnAPhoneTheCloseButtonSitsAsFarDownAsIn() async throws {
        for width in [390, 430] as [CGFloat] {
            let size = CGSize(width: width, height: 800)
            for detent in [KozmosMapPanelDetent.medium, .content] {
                let pixels = try await RenderedPixels.render(sheet(detent: detent, detents: [.collapsed, detent, .large]), size: size)
                let attachment = XCTAttachment(image: pixels.image)
                attachment.name = "decision-316-sheet-with-grabber-\(Int(width))-\(detent)"
                attachment.lifetime = .keepAlways
                add(attachment)
                let panel = try sheetPanel(in: pixels, size: size)
                XCTAssertTrue(drawsInGrabberRow(pixels, on: panel), "\(width), \(detent): the sheet draws no grabber")
                let close = try closeButton(in: pixels, from: panel.minY + 4, end: panel.maxX)
                let down = close.minY - panel.minY, inward = panel.maxX - close.maxX
                XCTAssertEqual(down, 8, accuracy: 1,
                               "\(width), \(detent): the close button is \(down) from the sheet's top and \(inward) from its side")
                XCTAssertEqual(inward, 8, accuracy: 1, "\(width), \(detent): the close button is \(inward) from the sheet's side")
                // Over the top of the contents' room, the outline is whole:
                // its top edge as thick as its bottom edge, one pixel column
                // down the middle, clear of the cross.
                let topEdge = pixels.count(in: CGRect(x: close.midX, y: close.minY - 2, width: 0.34, height: 4), where: RenderedPixels.isInk)
                let bottomEdge = pixels.count(in: CGRect(x: close.midX, y: close.maxY - 2, width: 0.34, height: 4), where: RenderedPixels.isInk)
                XCTAssertEqual(topEdge, bottomEdge, "\(width), \(detent): the outline's top edge is \(topEdge) pixels thick, its bottom \(bottomEdge)")
            }
        }
    }

    /// The header's `count` buttons as drawn, close first: 44-point outlines
    /// 6 apart, the last `inset` in from the panel's end edge (the left, right
    /// to left), each found in its own slot from `top` down, so the name beside
    /// them — which stops 8 short — is never taken for one. The outline is a
    /// 1-point border inside the frame.
    private func headerButtons(in pixels: RenderedPixels, on panel: CGRect, count: Int, from top: CGFloat, inset: CGFloat,
                               rightToLeft: Bool = false) throws -> [CGRect] {
        try (0..<count).map { slot in
            let offset = inset + CGFloat(slot) * 50
            let minX = rightToLeft ? panel.minX + offset : panel.maxX - offset - 44
            let region = CGRect(x: minX - 3, y: top, width: 50, height: 70)
            // The sheet's round corner and the grabber are in reach of it.
            func off(_ box: CGRect) -> CGFloat { abs(box.width - 44) + abs(box.height - 44) }
            let frame = try XCTUnwrap(pixels.shapes(in: region, where: RenderedPixels.isInk).min { off($0) < off($1) },
                                      "no header button drawn in slot \(slot) from the end, \(region)")
            XCTAssertEqual(frame.width, 44, accuracy: 1, "slot \(slot): not a 44-point button outline: \(frame)")
            XCTAssertEqual(frame.height, 44, accuracy: 1, "slot \(slot): not a 44-point button outline: \(frame)")
            return frame
        }
    }

    /// How far a drawn box is clear of the grabber's target of 44 across, at
    /// the sheet's middle; under it, how far down from the grabber's row.
    private func clearOfGrabber(_ box: CGRect, on panel: CGRect) -> CGFloat {
        max(box.minX - (panel.midX + 22), panel.midX - 22 - box.maxX, box.minY - (panel.minY + 16))
    }

    /// Decision 316's rule, from what is drawn at each width: the buttons
    /// stand beside the grabber, 8 and 8, wherever the row of them ends 24 or
    /// more from the sheet's middle, and under it, 20 down and 16 in, wherever
    /// it does not. At every width no button is on the grabber's target.
    @MainActor func testTheHeadersButtonsStandBesideTheGrabberWhereTheyClearIt() async throws {
        for (width, beside) in [(320, false), (337, false), (351, false), (352, true), (375, true), (402, true), (440, true)] as [(CGFloat, Bool)] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let size = CGSize(width: width, height: 800), name = "\(width) wide, \(direction)", rightToLeft = direction == .rightToLeft
                let pixels = try await RenderedPixels.render(sheet(direction: direction), size: size)
                let panel = try sheetPanel(in: pixels, size: size)
                XCTAssertTrue(drawsInGrabberRow(pixels, on: panel), "\(name): the sheet draws no grabber")
                let buttons = try headerButtons(in: pixels, on: panel, count: 3, from: panel.minY + 4, inset: beside ? 8 : 16, rightToLeft: rightToLeft)
                XCTAssertEqual(buttons[0].minY - panel.minY, beside ? 8 : 20, accuracy: 1, "\(name): from the sheet's top")
                XCTAssertEqual(rightToLeft ? buttons[0].minX - panel.minX : panel.maxX - buttons[0].maxX, beside ? 8 : 16, accuracy: 1, "\(name): from its side")
                for (slot, box) in buttons.enumerated() {
                    XCTAssertGreaterThanOrEqual(clearOfGrabber(box, on: panel), 1.5, "\(name): button \(slot) from the end, \(box), is on the grabber's target")
                }
            }
        }
    }

    /// Fewer buttons fit beside the grabber on narrower sheets: a toggle and
    /// close from 252 wide, close alone from 152. The header follows its own
    /// buttons, not a phone's width.
    @MainActor func testWithFewerButtonsTheHeaderStaysBesideTheGrabberOnNarrowerSheets() async throws {
        let cases: [(toggles: [KozmosPOIAction], width: CGFloat, beside: Bool)] = [([.favourite], 251, false), ([.favourite], 252, true), ([], 151, false), ([], 152, true)]
        for (toggles, width, beside) in cases {
            let size = CGSize(width: width, height: 800), name = "\(toggles.count + 1) buttons, \(width) wide"
            let pixels = try await RenderedPixels.render(sheet(toggles: toggles, name: "Spa"), size: size)
            let panel = try sheetPanel(in: pixels, size: size)
            XCTAssertTrue(drawsInGrabberRow(pixels, on: panel), "\(name): the sheet draws no grabber")
            let buttons = try headerButtons(in: pixels, on: panel, count: toggles.count + 1, from: panel.minY + 4, inset: beside ? 8 : 16)
            XCTAssertEqual(buttons[0].minY - panel.minY, beside ? 8 : 20, accuracy: 1, "\(name): from the sheet's top")
            for box in buttons { XCTAssertGreaterThanOrEqual(clearOfGrabber(box, on: panel), 1.5, "\(name): \(box) is on the grabber's target") }
        }
    }

    /// At the largest text size the buttons keep their 44, their icons grown to
    /// 28 inside them, so they stand beside the grabber on the same sheets as at
    /// the default size. The name's first line is taller than they are, and they
    /// come down to its middle. Each is found as its outline, the one shape in
    /// the header's end that encloses another (its glyph), with a one-letter
    /// name that stops far from them.
    @MainActor func testAtTheLargestTextSizeTheHeadersButtonsKeepTheirPlace() async throws {
        for (width, beside) in [(338, false), (351, false), (352, true), (390, true), (440, true)] as [(CGFloat, Bool)] {
            let size = CGSize(width: width, height: 900)
            let pixels = try await RenderedPixels.render(sheet(name: "A", textSize: .accessibility5), size: size)
            let attachment = XCTAttachment(image: pixels.image)
            attachment.name = "decision-316-largest-text-\(Int(width))"
            attachment.lifetime = .keepAlways
            add(attachment)
            let panel = try sheetPanel(in: pixels, size: size)
            XCTAssertTrue(drawsInGrabberRow(pixels, on: panel), "\(width): the sheet draws no grabber")
            let end = CGRect(x: panel.midX - 100, y: panel.minY + 4, width: panel.maxX - 4 - (panel.midX - 100), height: 110)
            let shapes = pixels.shapes(in: end, where: RenderedPixels.isInk)
            let buttons = shapes.filter { $0.width >= 30 && $0.height >= 30 }
                .filter { shape in shapes.contains { other in other != shape && shape.contains(other) } }
                .sorted { $0.minX < $1.minX }
            XCTAssertEqual(buttons.count, 3, "\(width): not three button outlines: \(buttons)")
            for box in buttons {
                XCTAssertEqual(box.width, 44, accuracy: 1, "\(width)")
                XCTAssertEqual(box.height, 44, accuracy: 1, "\(width)")
                XCTAssertGreaterThanOrEqual(clearOfGrabber(box, on: panel), 1.5, "\(width) wide: \(box) is on the grabber's target")
                // 8 clear of its icon, whose line reaches a little less far.
                let glyph = shapes.filter { box.insetBy(dx: 1, dy: 1).contains($0) }.reduce(CGRect.null) { $0.union($1) }
                XCTAssertGreaterThanOrEqual(glyph.minX - box.minX, 7.5, "\(width): \(glyph) in \(box)")
            }
            guard let close = buttons.last else { continue }
            // Half of what a line of 28 at this size is over 44.
            let line = UIFontMetrics(forTextStyle: .title3).scaledValue(for: 28, compatibleWith: UITraitCollection(preferredContentSizeCategory: .accessibilityExtraExtraExtraLarge))
            XCTAssertEqual(close.minY - panel.minY, (beside ? 8 : 20) + (line - 44) / 2, accuracy: 1.5, "\(width)")
            XCTAssertEqual(panel.maxX - close.maxX, beside ? 8 : 16, accuracy: 1, "\(width): the close button's side")
        }
    }

    /// A single detent draws no grabber; the card's buttons are in the
    /// sheet's corner all the same, 8 and 8.
    @MainActor func testASingleDetentSheetDrawsNoGrabberAndTheButtonsStandInItsCorner() async throws {
        let pixels = try await RenderedPixels.render(sheet(detents: [.medium]), size: phone)
        let panel = try sheetPanel(in: pixels, size: phone)
        XCTAssertFalse(drawsInGrabberRow(pixels, on: panel),
                       "something is drawn in the grabber's row: a grabber, or the card pushed up into its place")
        let close = try closeButton(in: pixels, from: panel.minY + 4, end: panel.maxX)
        let down = close.minY - panel.minY, inward = panel.maxX - close.maxX
        XCTAssertEqual(down, inward, accuracy: 1, "the close button is \(down) from the sheet's top and \(inward) from its side")
        XCTAssertEqual(inward, 8, accuracy: 1, "the close button is \(inward) from the sheet's side")
    }

    /// Under a panel header the space above the card is the header, not
    /// empty, so the card keeps its own 16 under it.
    @MainActor func testUnderAPanelHeaderTheCardKeepsItsOwnPadding() async throws {
        let pixels = try await RenderedPixels.render(sheet(detent: .large) { Color.green.frame(height: 60) }, size: phone)
        let panel = try sheetPanel(in: pixels, size: phone)
        XCTAssertTrue(drawsInGrabberRow(pixels, on: panel), "the sheet draws no grabber")
        let header = try XCTUnwrap(pixels.boundingBox(in: panel, where: Self.isGreen), "the panel header is not drawn")
        let close = try closeButton(in: pixels, from: header.maxY + 4, end: panel.maxX)
        let down = close.minY - header.maxY, inward = panel.maxX - close.maxX
        print("GAP-083 iOS, under a panel header: the close button \(down) under the header, \(inward) from the side")
        XCTAssertEqual(down, 16, accuracy: 1, "the close button is \(down) under the panel header")
        XCTAssertEqual(inward, 16, accuracy: 1, "the close button is \(inward) from the sheet's side")
    }

    /// An inline card keeps its own corner wherever it is placed: in the
    /// sheet, its button is 8 inside the card's 1 edge at the top and the side
    /// (decision 313), under the grabber's 16 — the presentation for a card
    /// lower in the panel than its top.
    @MainActor func testAnInlineCardKeepsItsOwnPaddingUnderTheGrabber() async throws {
        let pixels = try await RenderedPixels.render(sheet(presentation: .inline), size: phone)
        let panel = try sheetPanel(in: pixels, size: phone)
        XCTAssertTrue(drawsInGrabberRow(pixels, on: panel), "the sheet draws no grabber")
        // Below the inline card's own top border, 16 down.
        let close = try closeButton(in: pixels, from: panel.minY + 18, end: panel.maxX)
        let down = close.minY - panel.minY, inward = panel.maxX - close.maxX
        print("GAP-083 iOS, inline card under a grabber: the close button \(down) from the top, \(inward) from the side")
        XCTAssertEqual(down, 16 + 1 + 8, accuracy: 1, "the inline card's close button is \(down) from the sheet's top")
        XCTAssertEqual(inward, 1 + 8, accuracy: 1, "the inline card's close button is \(inward) from the sheet's side")
    }

    /// A card in its panel presentation draws its own bordered surface, so
    /// the grabber's row lies outside its border, not inside it. Topped up
    /// to the row, its header met its own top border — the buttons 4 under
    /// the line; the web's visual review caught the same at 0, in a side
    /// panel. It keeps its own room inside the border, as the inline card does:
    /// the button 8 under the card's top edge, which is under the row, and 8
    /// from its side (decision 313).
    @MainActor func testUnderAGrabberABorderedPanelCardKeepsItsPaddingInsideItsBorder() async throws {
        let pixels = try await RenderedPixels.render(sheet(presentation: .panel), size: phone)
        let attachment = XCTAttachment(image: pixels.image)
        attachment.name = "gap-083-panel-card-under-grabber"
        attachment.lifetime = .keepAlways
        add(attachment)
        let panel = try sheetPanel(in: pixels, size: phone)
        XCTAssertTrue(drawsInGrabberRow(pixels, on: panel), "the sheet draws no grabber")
        let border = try cardTopBorder(in: pixels, on: panel)
        XCTAssertEqual(border - panel.minY, 16, accuracy: 1, "the card's top border is not under the grabber's row: \(border - panel.minY)")
        let close = try closeButton(in: pixels, from: border + 2, end: panel.maxX)
        let down = close.minY - border, inward = panel.maxX - close.maxX
        print("GAP-083 iOS, panel card under a grabber: the close button \(down) under the card's top border, \(inward) from the side")
        XCTAssertEqual(down, 8, accuracy: 1, "the panel card's close button is \(down) under its own top border")
        XCTAssertEqual(inward, 1 + 8, accuracy: 1, "the panel card's close button is \(inward) from the sheet's side")
    }

    // MARK: Beside the map

    /// A surfaceless card's buttons are 8 from the panel's own corner
    /// (decision 316); a bordered card keeps its button 8 inside its own
    /// border (decision 313), below the shell's inset, in both directions.
    @MainActor func testInASidePanelCardsRespectShellAndInternalInsets() async throws {
        let wide = CGSize(width: 1024, height: 700)
        for presentation in [KozmosPOIDetailPanel.Presentation.panel, .sheet] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let view = KozmosAdaptiveMapShell(panelPresentation: .side, map: { Color.red }, panel: { card(presentation) })
                    .environment(\.horizontalSizeClass, .regular)
                    .environment(\.layoutDirection, direction)
                    .environment(\.colorScheme, .light)
                let pixels = try await RenderedPixels.render(view, size: wide)
                let rightToLeft = direction == .rightToLeft
                let name = "\(presentation) card, \(direction)"
                // Sample inside the header: a short side panel now hugs its
                // content rather than extending to the map's vertical centre.
                let panel = try panel(in: pixels, size: wide, through: CGPoint(x: rightToLeft ? 800 : 224, y: 80))
                XCTAssertEqual(panel.width, 416, accuracy: 1.5, "\(name): not the side panel: \(panel)")
                let borderedInset: CGFloat = presentation == .panel ? 16 : 0
                let close = try closeButton(in: pixels, from: panel.minY + (presentation == .panel ? borderedInset + 2 : 4), end: rightToLeft ? panel.minX : panel.maxX,
                                            rightToLeft: rightToLeft)
                let down = close.minY - panel.minY
                let inward = rightToLeft ? close.minX - panel.minX : panel.maxX - close.maxX
                print("GAP-083 iOS, side panel, \(name): the close button \(down) from the top, \(inward) from the end")
                XCTAssertEqual(down, inward + borderedInset, accuracy: 1, "\(name): shell and internal card insets must not be conflated")
                XCTAssertEqual(inward, presentation == .panel ? 1 + 8 : 8, accuracy: 1, "\(name): the close button is \(inward) from the panel's end")
            }
        }
    }
}
#endif
