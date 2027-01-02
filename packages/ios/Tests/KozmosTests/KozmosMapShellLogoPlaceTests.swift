#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// Decisions 296 and 297. The map's logo and credits never move: they stand
/// centred at the bottom of the map, or 16 above the sheet and move with it,
/// in one box with and without controls and a status, which are drawn over
/// them. Every control keeps the place it has with no logo. And a side panel
/// opens at the start unless the product says otherwise.
///
/// Each case hosts three shells of one size: the logo alone, the logo with
/// every control, and the controls with no logo; what each lays out is read
/// in its own shell's space and compared.
final class KozmosMapShellLogoPlaceTests: XCTestCase {
    private static let credits: [KozmosMapAttributionCredit] = [
        .init(id: "indoor", label: "© Pointr indoor maps", href: "https://example.com/indoor"),
        .init(id: "outdoor", label: "© OpenStreetMap contributors", href: "https://example.com/osm"),
    ]

    private struct Case: CustomStringConvertible {
        var size: CGSize
        var detent: KozmosMapPanelDetent = .medium
        var corner: CGFloat = 44
        var cornerHeight: CGFloat = 44
        var direction: LayoutDirection = .leftToRight
        /// The bottom-sheet layout, a phone's; else beside a side panel.
        var phone = true
        var description: String {
            "\(phone ? "phone" : "wide") \(Int(size.width)) × \(Int(size.height)), \(detent), corners \(Int(corner)) × \(Int(cornerHeight)), \(direction)"
        }
    }

    private static let phones: [Case] = [320, 360, 390, 430].flatMap { width in
        [KozmosMapPanelDetent.collapsed, .medium, .large].flatMap { detent in
            [(CGFloat(44), CGFloat(44)), (104, 48), (200, 44), (60, 140)].map { corner, height in
                Case(size: CGSize(width: width, height: 800), detent: detent, corner: corner, cornerHeight: height)
            }
        }
    } + [Case(size: CGSize(width: 320, height: 800), corner: 200, direction: .rightToLeft)]

    private static let tablets: [Case] = [(744, 1133), (1024, 768), (1194, 834)].flatMap { width, height in
        [(CGFloat(44), CGFloat(44)), (200, 44), (360, 48), (60, 140)].map { corner, cornerHeight in
            Case(size: CGSize(width: width, height: height), corner: corner, cornerHeight: cornerHeight, phone: false)
        }
    } + [Case(size: CGSize(width: 1024, height: 768), corner: 360, direction: .rightToLeft, phone: false)]

    // MARK: The logo and credits never move

    /// On a phone: one box alone and with the top corners, a controls column,
    /// both bottom corners and a status, at every width and detent, centred on
    /// the map with its bottom 16 above the sheet.
    @MainActor func testOnAPhoneTheLogoKeepsItsPlaceWithControlsAndAStatus() async throws {
        for test in Self.phones { try await expectTheLogoToKeepItsPlace(test) }
    }

    /// Beside a side panel, where the credits show under it: the same.
    @MainActor func testBesideASidePanelTheCreditsKeepTheirPlaceWithControlsAndAStatus() async throws {
        for test in Self.tablets { try await expectTheLogoToKeepItsPlace(test) }
    }

    @MainActor private func expectTheLogoToKeepItsPlace(_ test: Case) async throws {
        let read = try await host(test)
        let alone = try XCTUnwrap(read["alone/logo"], "\(test): no logo alone")
        let among = try XCTUnwrap(read["both/logo"], "\(test): no logo among the controls")
        expectEqual(alone, among, "\(test): the logo moved for the controls and the status")
        XCTAssertEqual(among.midX, test.size.width / 2, accuracy: 0.5, "\(test): the logo is off the map's centre")
        let edge = test.phone ? try XCTUnwrap(read["both/panel"], "\(test): no sheet").minY - 16 : test.size.height
        XCTAssertEqual(among.maxY, edge - 16, accuracy: 0.5, "\(test): the logo is not 16 above the \(test.phone ? "sheet" : "map's edge")")
    }

    /// The credits have the map's whole width: a line too long for the room
    /// between two wide corners is whole, where it scrolled between them.
    @MainActor func testControlsNoLongerCutTheCreditsLine() async throws {
        let size = CGSize(width: 1024, height: 768)
        let long = (1...4).map { KozmosMapAttributionCredit(id: "\($0)", label: "© Contributor number \($0) of the map", href: nil) }
        for corner in [CGFloat(44), 300, 420] {
            let view = KozmosAdaptiveMapShell(
                attribution: AnyView(KozmosMapAttribution(credits: long)),
                controlsBottomStart: { Color.blue.frame(width: corner, height: 48) },
                controlsBottomEnd: { Color.blue.frame(width: corner, height: 48) },
                map: { Color.clear }, panel: { EmptyView() }
            )
            .environment(\.horizontalSizeClass, .regular)
            let window = try await show(view, size: size)
            defer { window.isHidden = true }
            let line = try XCTUnwrap(scrollViews(in: window).first, "corners \(corner): no credits line")
            XCTAssertGreaterThan(line.contentSize.width, 600, "corners \(corner): the line is too short to prove anything")
            XCTAssertLessThanOrEqual(line.contentSize.width, line.bounds.width + 1, "corners \(corner): the credits are cut to \(line.bounds.width)")
        }
    }

    /// Their row spans the map, and what is beside the credits is the map's:
    /// the line that scrolls is only as wide as they are, and centred.
    @MainActor func testTheCreditsLineIsOnlyAsWideAsTheCredits() async throws {
        let size = CGSize(width: 1024, height: 768)
        let view = KozmosAdaptiveMapShell(
            attribution: AnyView(KozmosMapAttribution(credits: Self.credits)),
            map: { Color.clear }, panel: { EmptyView() }
        )
        .environment(\.horizontalSizeClass, .regular)
        let window = try await show(view, size: size)
        defer { window.isHidden = true }
        let line = try XCTUnwrap(scrollViews(in: window).first, "no credits line")
        let frame = line.convert(line.bounds, to: window)
        // Two short credits: about 290, in a row of 976.
        XCTAssertLessThan(frame.width, 400, "the line takes the map's presses beside the credits: \(frame)")
        XCTAssertGreaterThanOrEqual(frame.width + 0.5, line.contentSize.width, "the credits are cut")
        XCTAssertEqual(frame.midX, size.width / 2, accuracy: 1)
    }

    /// A line longer than the map still scrolls sideways in the map's width,
    /// centred there and resting at its start.
    @MainActor func testCreditsWiderThanTheMapStillScroll() async throws {
        let size = CGSize(width: 744, height: 700)
        let long = (1...6).map { KozmosMapAttributionCredit(id: "\($0)", label: "© Contributor number \($0) of the map", href: nil) }
        let view = KozmosAdaptiveMapShell(
            attribution: AnyView(KozmosMapAttribution(credits: long)),
            map: { Color.clear }, panel: { EmptyView() }
        )
        .environment(\.horizontalSizeClass, .regular)
        let window = try await show(view, size: size)
        defer { window.isHidden = true }
        let line = try XCTUnwrap(scrollViews(in: window).first, "no credits line")
        let frame = line.convert(line.bounds, to: window)
        XCTAssertGreaterThan(line.contentSize.width, line.bounds.width + 40, "the credits do not overflow, so nothing here is proven")
        XCTAssertEqual(frame.midX, size.width / 2, accuracy: 1)
        XCTAssertEqual(frame.width, size.width - 32 - 16, accuracy: 1, "the line has less than the map's width: \(frame)")
        XCTAssertEqual(line.contentOffset.x, 0, accuracy: 0.5)
        XCTAssertTrue(line.isScrollEnabled)
    }

    // MARK: Every control keeps its place

    /// The top corners, the column, both bottom corners and the status stand
    /// where they do with no logo, and the corners are on offer as they are
    /// there. At a detent the logo keeps the sheet from reaching (the largest)
    /// the sheet's own edge differs, so it is left out.
    @MainActor func testEveryControlStandsWhereItDoesWithNoLogo() async throws {
        for test in Self.phones where test.detent != .large { try await expectTheControlsToKeepTheirPlace(test) }
        for test in Self.tablets { try await expectTheControlsToKeepTheirPlace(test) }
    }

    @MainActor private func expectTheControlsToKeepTheirPlace(_ test: Case) async throws {
        let read = try await host(test)
        if test.phone {
            XCTAssertEqual(try XCTUnwrap(read["both/panel"]).minY, try XCTUnwrap(read["none/panel"]).minY, accuracy: 0.5,
                           "\(test): the sheets differ, so nothing else here is comparable")
        }
        for id in ["top start", "top end", "column", "start", "end", "status"] {
            expectEqual(try XCTUnwrap(read["none/\(id)"], "\(test): no \(id)"),
                        try XCTUnwrap(read["both/\(id)"], "\(test): no \(id) with the logo"),
                        "\(test): the logo moved the \(id)")
        }
        XCTAssertEqual(read["both/start available"] != nil, read["none/start available"] != nil, "\(test): the logo hid the corners")
        XCTAssertNotNil(read["both/start available"], "\(test): the corners have room and are not on offer")
    }

    /// The top corners, the status and the column take the logo's room too:
    /// they leave for want of height alone. In 100 the top corners' 44 fits
    /// its 68 with no logo, in 130 the status's 32 the 38 under them, and in
    /// 200 a column of 80 the 108 there.
    @MainActor func testTheLogoTakesNoRoomFromTheControlsOrTheStatus() async throws {
        for (height, colour, what) in [(CGFloat(100), Self.isGreen, "top corners"), (130, Self.isMagenta, "status"), (200, Self.isBlack, "column")] {
            for logo in [false, true] {
                let size = CGSize(width: 390, height: height)
                let pixels = try await RenderedPixels.render(blocks(logo: logo, column: what == "column" ? 80 : 0), size: size)
                XCTAssertNotNil(pixels.boundingBox(in: CGRect(origin: .zero, size: size), where: colour),
                                "\(height) tall, logo \(logo): the \(what) has room and is not drawn")
            }
        }
    }

    // MARK: What is over what

    /// Where they meet, the corner and the status are what is drawn, whole.
    @MainActor func testTheCornersAndTheStatusAreDrawnOverTheLogo() async throws {
        let size = CGSize(width: 320, height: 600)
        let whole = CGRect(origin: .zero, size: size)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let wide = try await RenderedPixels.render(blocks(logo: true, start: 200, status: false, direction: direction), size: size)
            let corner = try XCTUnwrap(wide.boundingBox(in: whole, where: Self.isYellow), "\(direction): no corner")
            attach(wide, "296-corner-over-logo-\(direction)")
            XCTAssertEqual(wide.count(in: CGRect(x: direction == .leftToRight ? 16 : 104, y: 540, width: 200, height: 44), where: Self.isYellow),
                           Int(200 * 44 * wide.scale * wide.scale), "\(direction): the logo is drawn over the corner \(corner)")
            // The logo is 280 × 60 at the bottom of the map: whole beside the
            // corner and above it, so the two do meet.
            XCTAssertEqual(wide.count(in: CGRect(x: direction == .leftToRight ? 216 : 20, y: 524, width: 84, height: 60), where: Self.isCyan),
                           Int(84 * 60 * wide.scale * wide.scale), "\(direction): the logo is not under the corner")
        }
        let status = try await RenderedPixels.render(blocks(logo: true), size: size)
        attach(status, "296-status-over-logo")
        let pill = try XCTUnwrap(status.boundingBox(in: whole, where: Self.isMagenta), "no status")
        XCTAssertEqual(pill, CGRect(x: 80, y: 552, width: 160, height: 32), "the status is not whole over the logo")
        XCTAssertEqual(status.count(in: pill, where: Self.isMagenta), Int(160 * 32 * status.scale * status.scale), "the logo shows through the status")
        XCTAssertEqual(status.count(in: CGRect(x: 80, y: 524, width: 160, height: 28), where: Self.isCyan),
                       Int(160 * 28 * status.scale * status.scale), "the logo is not under the status")
    }

    /// A status keeps its shadow: what it draws past its own box, 24 here, is
    /// whole above it, below it and at both sides. With no room for it, none
    /// of it is drawn.
    @MainActor func testAStatusKeepsItsShadow() async throws {
        let size = CGSize(width: 320, height: 600)
        let shown = try await RenderedPixels.render(blocks(logo: false, shadow: 24), size: size)
        attach(shown, "296-status-shadow")
        for (side, box) in [
            ("above", CGRect(x: 80, y: 528, width: 160, height: 24)), ("below", CGRect(x: 80, y: 584, width: 160, height: 16)),
            ("at the left", CGRect(x: 62, y: 552, width: 18, height: 32)), ("at the right", CGRect(x: 240, y: 552, width: 24, height: 32)),
        ] {
            XCTAssertEqual(shown.count(in: box, where: Self.isBlue), Int(box.width * box.height * shown.scale * shown.scale),
                           "the shadow is cut \(side)")
        }
        let short = CGSize(width: 320, height: 110)
        let without = try await RenderedPixels.render(blocks(logo: false, shadow: 24), size: short)
        attach(without, "296-status-no-room")
        for (what, matches) in [("the status", Self.isMagenta), ("its shadow", Self.isBlue)] {
            XCTAssertNil(without.boundingBox(in: CGRect(origin: .zero, size: short), where: matches), "\(what) is drawn with no room")
        }
    }

    // MARK: The camera

    /// The camera is padded for the logo where it stands: the same with a
    /// status and with corners that meet it as with neither.
    @MainActor func testTheCameraIsPaddedForTheLogoAloneWhateverIsOverIt() async throws {
        for test in Self.phones + Self.tablets {
            let read = try await host(test)
            let alone = try XCTUnwrap(read["alone/insets"], "\(test)"), among = try XCTUnwrap(read["both/insets"], "\(test)")
            XCTAssertEqual(alone.maxY, among.maxY, accuracy: 0.5, "\(test): what is over the logo moved the camera's bottom")
            let logo = try XCTUnwrap(read["both/logo"])
            XCTAssertEqual(among.maxY, test.size.height - logo.minY, accuracy: 0.5, "\(test): the camera is not padded to the logo's top")
        }
    }

    // MARK: Settling

    /// The logo gives way for want of height alone, under a tall top bar: the
    /// same with corners over it as with none, step for step, and it holds
    /// still. A choice that fed back on itself would go on changing. (Drawn
    /// for the first time a hair from the limit it may go and come back once:
    /// its credits' row starts from a guessed height.)
    @MainActor func testTheLogoGivesWayForHeightAloneAndSettles() async throws {
        var gave = [Bool: CGFloat](), steps = [Bool: [[Bool]]]()
        for controls in [false, true] {
            for bar in stride(from: CGFloat(440), through: 680, by: 7.25) {
                let log = Log()
                let view = KozmosAdaptiveMapShell(
                    panelDetent: .constant(.collapsed),
                    attribution: AnyView(ZStack {
                        KozmosMapAttribution(credits: Self.credits, showCredits: true)
                        CompactProbe(log: log)
                    }),
                    controlsBottomStart: { if controls { Color.blue.frame(width: 200, height: 44) } },
                    controlsBottomEnd: { if controls { Color.blue.frame(width: 44, height: 44) } },
                    map: { Color.clear }, mapStatusContent: { EmptyView() }, controls: { EmptyView() },
                    topBar: { Color.clear.frame(height: bar) }, panel: { Text("Details").frame(height: 120) }
                )
                .environment(\.horizontalSizeClass, .compact)
                let window = try await show(view, size: CGSize(width: 360, height: 800))
                defer { window.isHidden = true }
                let settled = log.drawn.count
                try await Task.sleep(nanoseconds: 120_000_000)
                XCTAssertEqual(log.drawn.count, settled, "bar \(bar), controls \(controls): the logo never settles, \(log.drawn)")
                steps[controls, default: []].append(log.drawn)
                if log.drawn.last == false, gave[controls] == nil { gave[controls] = bar }
            }
        }
        XCTAssertNotNil(gave[false], "the sweep never reached a bar the logo gives way to")
        XCTAssertEqual(gave[false], gave[true], "the corners decided when the logo gives way")
        XCTAssertEqual(steps[false], steps[true], "the corners changed the logo's mind")
    }

    // MARK: VoiceOver

    /// VoiceOver walks the logo where it did: after the map's controls, before
    /// the panel, with a status and a corner over it.
    @MainActor func testVoiceOverStillReadsTheLogoUnderWhatCoversIt() async throws {
        let view = KozmosAdaptiveMapShell(
            attribution: AnyView(KozmosMapAttribution(credits: Self.credits)),
            controlsBottomStart: { Button("Avenue of the long corner") {}.frame(width: 200, height: 44) },
            map: { Color.clear }, mapStatusContent: { EmptyView() }, controls: { Button("Locate") {} },
            panel: { Text("Details").frame(height: 120) }
        )
        .environment(\.horizontalSizeClass, .compact)
        try await inspectAccessibility(view, size: CGSize(width: 320, height: 700)) { window in
            let read = accessibilityElements(window).compactMap(\.accessibilityLabel)
            XCTAssertEqual(read.filter { $0 == "Pointr" }.count, 1, "the covered logo is not read once: \(read)")
            let logo = try XCTUnwrap(read.firstIndex(of: "Pointr"))
            XCTAssertGreaterThan(logo, try XCTUnwrap(read.firstIndex(of: "Locate")), "\(read)")
            XCTAssertLessThan(logo, try XCTUnwrap(read.firstIndex(of: "Details")), "\(read)")
        }
    }

    // MARK: The side panel's side (decision 297)

    /// Unasked, the start: the left, and right to left the right; the controls
    /// column and the camera's padding across from it. `.end` is the way back.
    @MainActor func testASidePanelOpensAtTheStartUnlessAskedForTheEnd() async throws {
        let size = CGSize(width: 1024, height: 700)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for asked in [false, true] {
                var insets = KozmosMapCollisionInsets.zero
                let view = asked
                    ? AnyView(sides(placement: .end, .side) { insets = $0 })
                    : AnyView(KozmosAdaptiveMapShell(
                        onCollisionInsetsChange: { insets = $0 }, panelPresentation: .side,
                        map: { Color.red }, mapStatusContent: { EmptyView() },
                        controls: { Self.black.frame(width: 44, height: 88) }, panel: { Self.green.frame(height: 200) }))
                let pixels = try await RenderedPixels.render(
                    view.environment(\.horizontalSizeClass, .regular).environment(\.layoutDirection, direction)
                        .environment(\.colorScheme, .light), size: size)
                let state = "\(direction), \(asked ? "asked for the end" : "unasked")"
                let whole = CGRect(origin: .zero, size: size)
                let panel = try XCTUnwrap(pixels.boundingBox(in: whole, where: Self.isGreen), "\(state): no panel")
                let column = try XCTUnwrap(pixels.boundingBox(in: whole, where: Self.isBlack), "\(state): no controls")
                let left = asked == (direction == .rightToLeft)
                XCTAssertEqual(left ? panel.minX : size.width - panel.maxX, 16, accuracy: 1, "\(state): the panel is at the wrong side, \(panel)")
                XCTAssertEqual(left ? size.width - column.maxX : column.minX, 16, accuracy: 1, "\(state): the controls are not across from the panel, \(column)")
                XCTAssertEqual(left ? insets.left : insets.right, 416 + 32, accuracy: 0.5, "\(state): the camera is not padded for the panel, \(insets)")
            }
        }
    }

    /// Over a sheet the panel has no side, and the `controls` column still
    /// stands across from the one named: unasked it is at the end, as the web
    /// always draws it, and with `.end` at the start, as it was before
    /// decision 297. The camera is padded where the column stands.
    @MainActor func testOverASheetTheColumnStandsAtTheEndUnlessTheEndIsAskedFor() async throws {
        let size = CGSize(width: 390, height: 800)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for asked in [false, true] {
                var insets = KozmosMapCollisionInsets.zero
                let view = asked
                    ? AnyView(sides(placement: .end) { insets = $0 })
                    : AnyView(KozmosAdaptiveMapShell(
                        onCollisionInsetsChange: { insets = $0 },
                        map: { Color.red }, mapStatusContent: { EmptyView() },
                        controls: { Self.black.frame(width: 44, height: 88) }, panel: { Self.green.frame(height: 200) }))
                let pixels = try await RenderedPixels.render(
                    view.environment(\.horizontalSizeClass, .compact).environment(\.layoutDirection, direction)
                        .environment(\.colorScheme, .light), size: size)
                let state = "\(direction), \(asked ? "asked for the end" : "unasked")"
                let column = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 0, y: 0, width: 390, height: 200), where: Self.isBlack), "\(state): no controls")
                let right = asked == (direction == .rightToLeft)
                XCTAssertEqual(right ? size.width - column.maxX : column.minX, 16, accuracy: 1, "\(state): the column is at the wrong side, \(column)")
                XCTAssertEqual(right ? insets.right : insets.left, 44 + 32, accuracy: 0.5, "\(state): \(insets)")
                XCTAssertEqual(right ? insets.left : insets.right, 0, accuracy: 0.5, "\(state): \(insets)")
            }
        }
    }

    private func sides(
        placement: KozmosAdaptiveMapShell<Color, AnyView, EmptyView, AnyView, EmptyView>.PanelPlacement,
        _ presentation: KozmosMapPanelPresentation = .auto,
        insets: @escaping (KozmosMapCollisionInsets) -> Void
    ) -> KozmosAdaptiveMapShell<Color, AnyView, EmptyView, AnyView, EmptyView> {
        KozmosAdaptiveMapShell(
            panelPlacement: placement, onCollisionInsetsChange: insets, panelPresentation: presentation,
            map: { Color.red }, mapStatusContent: { EmptyView() },
            controls: { AnyView(Self.black.frame(width: 44, height: 88)) }, panel: { AnyView(Self.green.frame(height: 200)) })
    }

    /// The top end takes a column of two, Exit building above the map's
    /// information, their ends level and clear of a side panel.
    @MainActor func testTheTopEndHoldsExitAboveInformation() async throws {
        for (size, sizeClass) in [(CGSize(width: 390, height: 800), UserInterfaceSizeClass.compact), (CGSize(width: 1024, height: 768), .regular)] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let view = KozmosAdaptiveMapShell(
                    panelPresentation: sizeClass == .regular ? .side : .auto,
                    controlsTopEnd: {
                        VStack(alignment: .trailing, spacing: 16) {
                            Self.green.frame(width: 160, height: 44)
                            Self.blue.frame(width: 44, height: 44)
                        }
                    },
                    map: { Color.red }, panel: { Color.white.frame(height: 200) }
                )
                .environment(\.horizontalSizeClass, sizeClass).environment(\.layoutDirection, direction)
                .environment(\.colorScheme, .light)
                let pixels = try await RenderedPixels.render(view, size: size)
                let whole = CGRect(origin: .zero, size: size)
                let exit = try XCTUnwrap(pixels.boundingBox(in: whole, where: Self.isGreen), "no exit")
                let information = try XCTUnwrap(pixels.boundingBox(in: whole, where: Self.isBlue), "no information")
                let state = "\(size), \(direction): \(exit) \(information)"
                XCTAssertEqual(exit.minY, 16, accuracy: 1, state)
                XCTAssertEqual(information.minY, 76, accuracy: 1, state)
                for box in [exit, information] {
                    XCTAssertEqual(direction == .leftToRight ? size.width - box.maxX : box.minX, 16, accuracy: 1, state)
                }
            }
        }
    }

    // MARK: - Fixtures

    private static let magenta = Color(red: 1, green: 0, blue: 1)
    private static let green = Color(red: 0, green: 1, blue: 0)
    private static let blue = Color(red: 0, green: 0, blue: 1)
    private static let yellow = Color(red: 1, green: 1, blue: 0)
    private static let black = Color(red: 0, green: 0, blue: 0)
    private static func isMagenta(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r > 200 && g < 60 && b > 200 }
    private static func isGreen(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r < 60 && g > 200 && b < 60 }
    private static func isBlue(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r < 60 && g < 60 && b > 200 }
    private static func isYellow(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r > 200 && g > 200 && b < 60 }
    private static func isCyan(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r < 60 && g > 200 && b > 200 }
    private static func isBlack(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r < 30 && g < 30 && b < 30 }

    /// A phone's shell with no panel, each slot a block of its own colour, the
    /// logo a cyan one 280 × 60 that any corner of 200 and any status meets.
    private func blocks(
        logo: Bool, start: CGFloat = 44, status: Bool = true, column: CGFloat = 0, direction: LayoutDirection = .leftToRight,
        shadow: CGFloat = 0
    ) -> some View {
        KozmosAdaptiveMapShell(
            attribution: logo ? AnyView(Color(red: 0, green: 1, blue: 1).frame(width: 280, height: 60)) : nil,
            controlsBottomStart: { Self.yellow.frame(width: start, height: 44) },
            status: { if status { Self.magenta.frame(width: 160, height: 32).background(Self.blue.padding(-shadow)) } },
            controlsTopStart: { Self.green.frame(width: 120, height: 44) },
            map: { Color.red }, mapStatusContent: { EmptyView() },
            controls: { if column > 0 { Self.black.frame(width: 44, height: column) } }, panel: { EmptyView() }
        )
        .environment(\.horizontalSizeClass, .compact)
        .environment(\.layoutDirection, direction)
        .environment(\.colorScheme, .light)
    }

    /// The three shells of a case, one over the other, each reporting what it
    /// lays out in its own space: "alone/logo", "both/start", "none/start".
    /// "insets" is the camera's: its top as y and its bottom as the far edge.
    @MainActor private func host(_ test: Case) async throws -> [String: CGRect] {
        let log = Frames()
        let view = ZStack(alignment: .topLeading) {
            shell(test, "alone", logo: true, controls: false, log: log)
            shell(test, "both", logo: true, controls: true, log: log)
            shell(test, "none", logo: false, controls: true, log: log)
        }
        .onPreferenceChange(Placed.self) { log.frames = $0 }
        let window = try await show(view, size: test.size)
        window.isHidden = true
        return log.frames.merging(log.insets) { $1 }
    }

    @ViewBuilder private func shell(_ test: Case, _ name: String, logo: Bool, controls: Bool, log: Frames) -> some View {
        let mark = { (id: String) in Mark(id: "\(name)/\(id)", space: name) }
        KozmosAdaptiveMapShell(
            panelDetent: .constant(test.detent),
            onCollisionInsetsChange: { log.insets["\(name)/insets"] = CGRect(x: $0.left, y: $0.top, width: $0.right, height: $0.bottom - $0.top) },
            attribution: logo ? AnyView(KozmosMapAttribution(credits: Self.credits).background(mark("logo"))) : nil,
            panelPresentation: test.phone ? .auto : .side,
            controlsBottomStart: {
                if controls { Color.blue.frame(width: test.corner, height: test.cornerHeight).background(mark("start")).background(OnOffer(id: "\(name)/start available")) }
            },
            controlsBottomEnd: { if controls { Color.blue.frame(width: 44, height: test.cornerHeight).background(mark("end")) } },
            status: { if controls { Color.blue.frame(width: 110, height: 48).background(mark("status")) } },
            controlsTopStart: { if controls { Color.blue.frame(width: 120, height: 44).background(mark("top start")) } },
            controlsTopEnd: { if controls { Color.blue.frame(width: 44, height: 44).background(mark("top end")) } },
            map: { Color.clear }, mapStatusContent: { EmptyView() },
            controls: { if controls { Color.blue.frame(width: 44, height: 44).background(mark("column")) } },
            // The sheet's content fills it, so its top is the sheet's, a grabber down.
            panel: { Color.clear.frame(maxWidth: .infinity).frame(height: test.phone ? nil : 200).background(mark("panel")) }
        )
        .environment(\.horizontalSizeClass, test.phone ? .compact : .regular)
        .environment(\.layoutDirection, test.direction)
        .frame(width: test.size.width, height: test.size.height)
        .coordinateSpace(name: name)
    }

    private final class Frames { var frames: [String: CGRect] = [:]; var insets: [String: CGRect] = [:] }

    private struct Placed: PreferenceKey {
        static var defaultValue: [String: CGRect] = [:]
        static func reduce(value: inout [String: CGRect], nextValue: () -> [String: CGRect]) { value.merge(nextValue()) { $1 } }
    }

    private struct Mark: View {
        let id: String, space: String
        /// The unseen copy the shell measures while the logo has given way is not what is drawn.
        var body: some View {
            GeometryReader { Color.clear.preference(key: Placed.self, value: [id: $0.frame(in: .named(space))]) }
        }
    }

    /// Reports itself while the shell offers its bottom corners to a popup,
    /// which is while it draws them.
    private struct OnOffer: View {
        let id: String
        @Environment(\.kozmosMapPopupRegion) private var region
        var body: some View { Color.clear.preference(key: Placed.self, value: region?.available == true ? [id: .zero] : [:]) }
    }

    /// Whether the logo shows, each time that changes: it starts shown. The
    /// shell's unseen measuring copy is told once and never changes, so it is
    /// not in here.
    private final class Log {
        var drawn: [Bool] = []
    }
    private struct CompactProbe: View {
        let log: Log
        @Environment(\.kozmosMapAttributionCompact) private var compact
        var body: some View {
            Color.clear.frame(height: 0).onChange(of: compact) { log.drawn.append(!$0) }
        }
    }

    private final class Window: UIWindow { override var safeAreaInsets: UIEdgeInsets { .zero } }

    @MainActor private func show<V: View>(_ view: V, size: CGSize) async throws -> UIWindow {
        let window = Window(frame: CGRect(origin: .zero, size: size))
        window.rootViewController = UIHostingController(rootView: view.frame(width: size.width, height: size.height))
        window.makeKeyAndVisible()
        try await Task.sleep(nanoseconds: 250_000_000)
        return window
    }

    @MainActor private func scrollViews(in view: UIView) -> [UIScrollView] {
        ((view as? UIScrollView).map { [$0] } ?? []) + view.subviews.flatMap { scrollViews(in: $0) }
    }

    private func attach(_ pixels: RenderedPixels, _ name: String) {
        let attachment = XCTAttachment(image: pixels.image)
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    private func expectEqual(_ a: CGRect, _ b: CGRect, _ message: String, file: StaticString = #filePath, line: UInt = #line) {
        let far = [a.minX - b.minX, a.minY - b.minY, a.width - b.width, a.height - b.height].map { abs($0) }.max() ?? 0
        XCTAssertLessThanOrEqual(far, 0.5, "\(message): \(a) against \(b)", file: file, line: line)
    }
}
#endif
