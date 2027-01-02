#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// GAP-404: the shell told how to place its panel, what to keep out of and
/// which parts of it are whole, and what it tells the app of where it put the
/// map and the panel. Each slot reports its own frame in the shell's space.
final class KozmosMapShellLayoutTests: XCTestCase {
    private static let phone = CGSize(width: 390, height: 844)
    private static let tablet = CGSize(width: 1024, height: 768)

    // MARK: The grip's words

    @MainActor func testTheGripIsCalledWhatTheAppCallsIt() async throws {
        func shell(_ words: Bool) -> some View {
            let detent = Binding.constant(KozmosMapPanelDetent.medium)
            return Group {
                if words {
                    KozmosAdaptiveMapShell(panelDetent: detent, panelHandleLabel: "Panelhöhe", panelDetentLabel: { $0 == .medium ? "Halb" : "Ganz" },
                                           panelHandleHint: "Nach oben wischen", map: { Color.clear }, panel: { Text("Details") })
                } else {
                    KozmosAdaptiveMapShell(panelDetent: detent, map: { Color.clear }, panel: { Text("Details") })
                }
            }
            .environment(\.horizontalSizeClass, .compact)
        }
        try await inspectAccessibility(shell(true)) { window in
            let grip = try self.accessibilityElement(named: "Panelhöhe", in: window)
            XCTAssertEqual(grip.accessibilityValue, "Halb")
            XCTAssertEqual(grip.accessibilityHint, "Nach oben wischen")
        }
        try await inspectAccessibility(shell(false)) { window in
            let grip = try self.accessibilityElement(named: "Panel height", in: window)
            XCTAssertEqual(grip.accessibilityValue, KozmosMapPanelDetent.medium.accessibilityDescription)
            XCTAssertEqual(grip.accessibilityHint, "Swipe up or down to resize the panel")
        }
    }

    // MARK: How the panel is placed

    /// Beside the map in a phone's width, 42% of it; the logo rests at the
    /// map's edge, not over a sheet, and the camera is told of a side. The logo
    /// is a phone's still, alone: its credits are in the map's information.
    @MainActor func testASidePanelInAPhonesWidth() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let read = try await host(Self.phone, direction: direction) { Slots(log: $0, presentation: .side) }
            let panel = try XCTUnwrap(read.last?.panelBounds, "\(direction): no panel told")
            let map = CGRect(origin: .zero, size: Self.phone)
            XCTAssertEqual(read.last?.presentation, .side)
            XCTAssertEqual(read.last?.mapBounds, map)
            XCTAssertEqual(panel.width, Self.phone.width * 0.42, accuracy: 0.5)
            XCTAssertEqual(direction == .leftToRight ? panel.minX : map.maxX - panel.maxX, 16, accuracy: 0.5)
            XCTAssertEqual(panel.minY, 16, accuracy: 0.5)
            expect(read["panel"], sits: CGRect(x: panel.minX, y: panel.minY + 16, width: panel.width, height: 200), "\(direction): the panel's content")
            XCTAssertEqual(try XCTUnwrap(read["logo"]).maxY, map.maxY - 16, accuracy: 0.5, "\(direction): the logo")
            let insets = try XCTUnwrap(read.insets)
            XCTAssertEqual(direction == .leftToRight ? insets.left : insets.right, panel.width + 32, accuracy: 0.5)
            XCTAssertEqual(read.sheet, true, "\(direction): the logo is not told it is on a phone")
        }
    }

    /// A sheet in a tablet's width: 402 in its middle (decision 337), on its
    /// bottom edge, with a grip.
    @MainActor func testASheetInATabletsWidth() async throws {
        let read = try await host(Self.tablet, regular: true) { Slots(log: $0, presentation: .bottom) }
        XCTAssertEqual(read.last?.presentation, .bottom)
        let panel = try XCTUnwrap(read.last?.panelBounds)
        XCTAssertEqual(panel.width, 402)
        XCTAssertEqual(panel.midX, Self.tablet.width / 2, accuracy: 0.5)
        XCTAssertEqual(panel.maxY, Self.tablet.height)
        XCTAssertEqual(try XCTUnwrap(read["panel"]).minY, panel.minY + 16, accuracy: 0.5, "no grip over what the sheet holds")
        XCTAssertEqual(try XCTUnwrap(read["logo"]).maxY, panel.minY - 16, accuracy: 0.5)
        XCTAssertEqual(try XCTUnwrap(read.insets).left, 0)
        XCTAssertEqual(read.sheet, true)
    }

    /// An app that asks for neither has a sheet on a phone and on a tablet
    /// (decision 337), across the one and 402 in the middle of the other.
    @MainActor func testUnaskedAPhoneAndATabletHaveASheet() async throws {
        let phone = try await host(Self.phone) { Slots(log: $0) }
        XCTAssertEqual(phone.last?.presentation, .bottom)
        XCTAssertEqual(phone.last?.panelBounds, CGRect(x: 0, y: 844 - KozmosMapPanelDetent.medium.height(in: 844), width: 390,
                                                       height: KozmosMapPanelDetent.medium.height(in: 844)))
        let tablet = try await host(Self.tablet, regular: true) { Slots(log: $0) }
        XCTAssertEqual(tablet.last?.presentation, .bottom)
        let height = KozmosMapPanelDetent.medium.height(in: 768)
        expect(tablet.last?.panelBounds, sits: CGRect(x: 311, y: 768 - height, width: 402, height: height), "the tablet's sheet")
    }

    // MARK: What it keeps out of

    /// Map, sheet, logo, corners, column and status are all laid out in what
    /// the strip leaves, the device's safe areas inside it, and the camera's
    /// insets are the map's own.
    @MainActor func testAStripIsKeptClearByEverything() async throws {
        let strip = KozmosMapCollisionInsets(top: 60, right: 12, bottom: 40, left: 30)
        let safe = UIEdgeInsets(top: 59, left: 0, bottom: 34, right: 0)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for regular in [false, true] {
                let size = regular ? Self.tablet : Self.phone
                let left = CGRect(x: 30, y: 60, width: size.width - 42, height: size.height - 100)
                let read = try await host(size, regular: regular, direction: direction, safeArea: safe) { Slots(log: $0, strip: strip) }
                let state = "\(direction), \(regular ? "wide" : "phone")"
                XCTAssertEqual(read.last?.mapBounds, left, state)
                expect(read["map"], sits: left, "\(state): the map")
                let inside = CGRect(x: left.minX, y: left.minY + 59, width: left.width, height: left.height - 59)
                for slot in ["logo", "start", "end", "column", "top end", "status", "panel"] {
                    let frame = try XCTUnwrap(read[slot], "\(state): no \(slot)")
                    XCTAssertTrue(inside.insetBy(dx: -0.5, dy: -0.5).contains(frame), "\(state): the \(slot) \(frame) is outside \(inside)")
                }
                XCTAssertEqual(try XCTUnwrap(read["logo"]).midX, left.midX, accuracy: 0.5, "\(state): the logo is off the map's centre")
                // The same shell with no strip, as big as what the strip left.
                let alone = try await host(left.size, regular: regular, direction: direction, safeArea: safe) { Slots(log: $0) }
                XCTAssertEqual(read.insets, alone.insets, "\(state): the camera's insets are not the map's own")
                for slot in ["logo", "start", "end", "column", "top end", "status", "panel"] {
                    expect(read[slot], sits: alone[slot]?.offsetBy(dx: 30, dy: 60), "\(state): the \(slot)")
                }
            }
        }
    }

    // MARK: The parts that are whole

    @MainActor func testEitherSideOfAHingeTheMapAndThePanelHaveOneEach() async throws {
        let size = CGSize(width: 800, height: 700)
        let left = CGRect(x: 0, y: 0, width: 390, height: 700), right = CGRect(x: 410, y: 0, width: 390, height: 700)
        let safe = UIEdgeInsets(top: 24, left: 0, bottom: 20, right: 0)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for regular in [false, true] {
                let read = try await host(size, regular: regular, direction: direction, safeArea: safe) { Slots(log: $0, usable: [left, right]) }
                let state = "\(direction), regular \(regular)"
                let map = direction == .leftToRight ? right : left, panel = direction == .leftToRight ? left : right
                XCTAssertEqual(read.last, KozmosAdaptiveMapLayout(mapBounds: map, panelBounds: panel, presentation: .separated, screen: .tablet), state)
                expect(read["map"], sits: map, "\(state): the map")
                // 16 under the safe area, and no grip: it is not dragged.
                expect(read["panel"], sits: CGRect(x: panel.minX, y: 24 + 16, width: panel.width, height: 200), "\(state): the panel")
                XCTAssertEqual(try XCTUnwrap(read["logo"]).midX, map.midX, accuracy: 0.5, state)
                XCTAssertEqual(try XCTUnwrap(read["logo"]).maxY, map.maxY - 20 - 16, accuracy: 0.5, state)
                // Nothing but the logo and the column covers the map.
                let insets = try XCTUnwrap(read.insets)
                XCTAssertEqual(max(insets.left, insets.right), 44 + 32, accuracy: 0.5, state)
                XCTAssertEqual(min(insets.left, insets.right), 0, state)
                XCTAssertEqual(read.sheet, false, state)
            }
        }
    }

    /// Bent like a book on a table: the map above and the panel, whole, below.
    @MainActor func testOneAboveTheOtherTheMapStandsAbove() async throws {
        let above = CGRect(x: 0, y: 0, width: 390, height: 410), below = CGRect(x: 0, y: 434, width: 390, height: 410)
        let read = try await host(Self.phone) { Slots(log: $0, usable: [below, above]) }
        XCTAssertEqual(read.last, KozmosAdaptiveMapLayout(mapBounds: above, panelBounds: below, presentation: .separated))
        expect(read["map"], sits: above, "the map")
        expect(read["panel"], sits: CGRect(x: 0, y: 434 + 16, width: 390, height: 200), "the panel")
        let grips = try await labels(Slots(log: Read(), usable: [below, above]), size: Self.phone)
        XCTAssertFalse(grips.contains("Panel height"), "a panel in its own region has a grip")
    }

    /// The panel is drawn to its region's edges, corners all round, and the
    /// strip between the two is the shell's ground, not the map's.
    @MainActor func testAPanelFillsItsRegionAndNothingIsDrawnBetweenTheTwo() async throws {
        let size = CGSize(width: 800, height: 700)
        let view = KozmosAdaptiveMapShell(
            usableRegions: [CGRect(x: 0, y: 0, width: 390, height: 700), CGRect(x: 410, y: 0, width: 390, height: 700)],
            map: { Self.red.frame(width: 2000, height: 2000) }, panel: { Color(red: 0, green: 1, blue: 0) })
            .environment(\.horizontalSizeClass, .regular).environment(\.colorScheme, .light)
        let pixels = try await RenderedPixels.render(view, size: size)
        let map = try XCTUnwrap(pixels.boundingBox(in: CGRect(origin: .zero, size: size)) { r, g, b in r > 200 && g < 60 && b < 60 })
        XCTAssertEqual(map, CGRect(x: 410, y: 0, width: 390, height: 700), "the map is drawn outside its region")
        let panel = try XCTUnwrap(pixels.boundingBox(in: CGRect(origin: .zero, size: size)) { r, g, b in r < 60 && g > 200 && b < 60 })
        // What it holds is inside its line, and ends 16 above its edge.
        XCTAssertEqual(panel, CGRect(x: 1, y: 16, width: 388, height: 668))
        let foot = CGRect(x: 100, y: 686, width: 190, height: 12), between = CGRect(x: 391, y: 0, width: 18, height: 700)
        let isSurface = { (r: UInt8, g: UInt8, b: UInt8) in r == 255 && g == 255 && b == 255 }
        XCTAssertEqual(pixels.boundingBox(in: foot, where: isSurface), foot, "the panel ends above its region's edge")
        XCTAssertNil(pixels.boundingBox(in: between, where: isSurface), "the panel runs past its region")
    }

    /// One region, or two of which one is too small: all of it in the largest,
    /// where a tablet's sheet is in the middle of what there is.
    @MainActor func testInOneRegionAllOfItIsInThatOne() async throws {
        let left = CGRect(x: 0, y: 0, width: 590, height: 700)
        let read = try await host(CGSize(width: 800, height: 700), regular: true) { Slots(log: $0, usable: [left, CGRect(x: 610, y: 0, width: 190, height: 700)]) }
        XCTAssertEqual(read.last?.presentation, .bottom)
        XCTAssertEqual(read.last?.mapBounds, left)
        let panel = try XCTUnwrap(read.last?.panelBounds)
        XCTAssertEqual(CGRect(x: panel.minX, y: panel.maxY, width: panel.width, height: 0), CGRect(x: 94, y: 700, width: 402, height: 0))
        let wide = CGRect(x: 0, y: 0, width: 600, height: 700)
        let alone = try await host(CGSize(width: 800, height: 700), regular: true) { Slots(log: $0, usable: [wide]) }
        XCTAssertEqual(alone.last?.presentation, .bottom)
        XCTAssertEqual(alone.last?.mapBounds, wide)
        XCTAssertEqual(try XCTUnwrap(alone.last?.panelBounds).midX, 300, accuracy: 0.5)
    }

    /// With none of it usable nothing is drawn, read or pressed, and what the
    /// slots hold is kept for when there is.
    @MainActor func testWithNoneOfItUsableNothingIsDrawnAndAllOfItIsKept() async throws {
        final class Model: ObservableObject { @Published var regions: [CGRect]? }
        struct Counter: View {
            static var made = 0
            @State private var number: Int = { made += 1; return made }()
            var body: some View { Text(verbatim: "Details \(number)") }
        }
        struct Host: View {
            @ObservedObject var model: Model
            var body: some View {
                KozmosAdaptiveMapShell(usableRegions: model.regions, map: { KozmosMapShellLayoutTests.red }, panel: { Counter() })
                    .environment(\.horizontalSizeClass, .compact)
            }
        }
        let model = Model()
        try await inspectAccessibility(Host(model: model)) { window in
            @MainActor func words() -> [String] { self.accessibilityElements(window).compactMap(\.accessibilityLabel).filter { $0.hasPrefix("Details") } }
            let first = words()
            XCTAssertEqual(first.count, 1, self.describeAccessibility(window))
            @MainActor func map() throws -> CGRect? {
                let image = UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) }
                return try RenderedPixels(image, pointWidth: window.bounds.width).boundingBox(in: window.bounds) { r, g, b in r > 200 && g < 60 && b < 60 }
            }
            XCTAssertNotNil(try map(), "the map is not drawn at first, so nothing here is proven")
            model.regions = []
            try await Task.sleep(nanoseconds: 300_000_000)
            XCTAssertEqual(words(), [], "what is not drawn is read")
            XCTAssertNil(try map(), "the map is drawn")
            model.regions = nil
            try await Task.sleep(nanoseconds: 300_000_000)
            XCTAssertEqual(words(), first, "what the panel held was made again")
        }
    }

    /// From a sheet to a region of its own, and back, the panel's content is
    /// the same one, on a tablet and on a phone, at a detent and fitted.
    @MainActor func testUnfoldingKeepsWhatThePanelHolds() async throws {
        final class Model: ObservableObject { @Published var regions: [CGRect]? }
        final class Count { var appeared = 0 }
        struct Host: View {
            @ObservedObject var model: Model
            let count: Count, detents: [KozmosMapPanelDetent]
            var body: some View {
                KozmosAdaptiveMapShell(panelDetents: detents, usableRegions: model.regions, map: { Color.clear },
                                       panel: { Color.clear.frame(height: 200).onAppear { count.appeared += 1 } })
            }
        }
        for size in [Self.tablet, Self.phone] {
            for detents in [[KozmosMapPanelDetent.collapsed, .medium, .large], [.content]] {
                let model = Model(), count = Count()
                let window = try await show(Host(model: model, count: count, detents: detents), size: size)
                defer { window.isHidden = true }
                let half = size.height / 2 - 12
                for regions in [[CGRect(x: 0, y: 0, width: size.width, height: half), CGRect(x: 0, y: half + 24, width: size.width, height: half)], nil] {
                    model.regions = regions
                    try await Task.sleep(nanoseconds: 200_000_000)
                }
                XCTAssertEqual(count.appeared, 1, "\(size), \(detents)")
            }
        }
    }

    // MARK: What the app is told

    /// Once as it is laid out, its sheet measured, then once for each change,
    /// and nothing for a redraw that moves nothing.
    @MainActor func testTheAppIsToldOnceAndThenOnceForEachChange() async throws {
        for fitted in [false, true] {
            let model = Told()
            model.detent = fitted ? .content : .medium
            let window = try await show(Teller(model: model, fitted: fitted), size: Self.phone)
            defer { window.isHidden = true }
            let height = fitted ? 16 + 200 + 16 : KozmosMapPanelDetent.medium.height(in: 844)
            XCTAssertEqual(model.told.map { $0.panelBounds?.height ?? 0 }, [height], "fitted \(fitted): at first")
            model.redraws += 1
            try await Task.sleep(nanoseconds: 200_000_000)
            XCTAssertEqual(model.told.count, 1, "fitted \(fitted): told of a redraw")
            model.detent = .large
            try await Task.sleep(nanoseconds: 600_000_000)
            XCTAssertEqual(model.told.count, 2, "fitted \(fitted): a detent: \(model.told)")
            XCTAssertEqual(try XCTUnwrap(model.told.last?.panelBounds).height, KozmosMapPanelDetent.large.height(in: 844), accuracy: 0.5)
            model.presentation = .side
            try await Task.sleep(nanoseconds: 600_000_000)
            XCTAssertEqual(model.told.count, 3, "fitted \(fitted): beside the map: \(model.told)")
            XCTAssertEqual(model.told.last?.presentation, .side)
            model.presentation = .auto
            model.strip = 60
            try await Task.sleep(nanoseconds: 600_000_000)
            XCTAssertEqual(model.told.count, 4, "fitted \(fitted): two changes in one turn: \(model.told)")
            XCTAssertEqual(model.told.last?.mapBounds, CGRect(x: 0, y: 60, width: 390, height: 784))
            model.regions = []
            try await Task.sleep(nanoseconds: 300_000_000)
            XCTAssertEqual(model.told.count, 5)
            XCTAssertNil(try XCTUnwrap(model.told.last).panelBounds)
            XCTAssertEqual(model.told.last?.mapBounds.size, .zero)
        }
    }

    /// A shell with no panel tells of its map alone, and a turn of the screen
    /// is one change.
    @MainActor func testATurnOfTheScreenIsOneChange() async throws {
        let model = Told()
        model.bare = true
        let window = try await show(Teller(model: model, fitted: false), size: Self.phone)
        defer { window.isHidden = true }
        XCTAssertEqual(model.told, [KozmosAdaptiveMapLayout(mapBounds: CGRect(x: 0, y: 0, width: 390, height: 844), panelBounds: nil, presentation: .bottom)])
        window.frame = CGRect(x: 0, y: 0, width: 844, height: 390)
        try await Task.sleep(nanoseconds: 400_000_000)
        XCTAssertEqual(model.told.count, 2, "\(model.told)")
        XCTAssertEqual(model.told.last?.mapBounds, CGRect(x: 0, y: 0, width: 844, height: 390))
    }

    /// A corner's popup beside a side panel is told the room under the panel,
    /// where there is enough, and else the room beside it. The panel was read
    /// as 0 tall, so the room under it ran up behind it.
    @MainActor func testACornersPopupIsToldTheRoomUnderThePanel() async throws {
        struct Region: View {
            let read: (CGRect) -> Void
            @Environment(\.kozmosMapPopupRegion) private var region
            var body: some View {
                Color.clear.frame(width: 44, height: 44)
                    .onAppear { if let region { read(region.bounds) } }
                    .onChange(of: region?.bounds) { if let bounds = $0 { read(bounds) } }
            }
        }
        for (height, below) in [(CGFloat(200), true), (600, false)] {
            var bounds = CGRect.zero
            let window = try await show(KozmosAdaptiveMapShell(
                panelPresentation: .side,
                controlsBottomStart: { Region { bounds = $0 } },
                map: { Color.clear }, panel: { Color.clear.frame(height: height) })
                .environment(\.horizontalSizeClass, .regular), size: Self.tablet)
            window.isHidden = true
            if below {
                XCTAssertEqual(bounds.minY, 16 + 16 + height + 16 + 16, accuracy: 0.5, "the popup's room is behind the panel")
                XCTAssertEqual(bounds.minX, 16, accuracy: 0.5)
            } else {
                XCTAssertGreaterThanOrEqual(bounds.minX, 16 + 416 + 16, "the popup's room is behind the panel: \(bounds)")
            }
        }
    }

    // MARK: A column too tall for its room (GAP-548)

    /// Never past the 16 at the map's edge: whole while it fits, and else not
    /// drawn, with a logo or without. One that fills its room is drawn in it.
    @MainActor func testAColumnTooTallForItsRoomIsNotDrawn() async throws {
        let size = CGSize(width: 844, height: 390)
        for logo in [false, true] {
            for bottom in [false, true] {
                for (height, drawn) in [(CGFloat(358), true), (359, false), (700, false), (0, true)] {
                    let view = KozmosAdaptiveMapShell(
                        controlsPlacement: bottom ? .bottom : .top,
                        attribution: logo ? AnyView(Color.clear.frame(width: 100, height: 20)) : nil,
                        map: { Color.red }, mapStatusContent: { EmptyView() },
                        controls: { Color(red: 0, green: 1, blue: 0).frame(width: 44).frame(height: height > 0 ? height : nil) },
                        panel: { EmptyView() })
                        .environment(\.horizontalSizeClass, .compact).environment(\.colorScheme, .light)
                    let pixels = try await RenderedPixels.render(view, size: size)
                    let column = pixels.boundingBox(in: CGRect(origin: .zero, size: size)) { r, g, b in r < 60 && g > 200 && b < 60 }
                    let state = "\(height) tall, logo \(logo), at the bottom \(bottom)"
                    XCTAssertEqual(column != nil, drawn, state)
                    if let column {
                        XCTAssertGreaterThanOrEqual(column.minY, 16 - 0.5, state)
                        XCTAssertLessThanOrEqual(column.maxY, size.height - 16 + 0.5, state)
                    }
                }
            }
        }
    }

    // MARK: - Fixtures

    private static let red = Color(red: 1, green: 0, blue: 0)

    private final class Told: ObservableObject {
        @Published var detent = KozmosMapPanelDetent.medium
        @Published var presentation = KozmosMapPanelPresentation.auto
        @Published var strip = 0.0
        @Published var regions: [CGRect]?
        @Published var redraws = 0
        var bare = false
        var told: [KozmosAdaptiveMapLayout] = []
    }

    private struct Teller: View {
        @ObservedObject var model: Told
        let fitted: Bool

        var body: some View {
            if model.bare {
                KozmosAdaptiveMapShell(onLayoutChange: { model.told.append($0) }, map: { Color.clear }, panel: { EmptyView() })
                    .environment(\.horizontalSizeClass, .compact)
            } else {
                KozmosAdaptiveMapShell(
                    panelDetent: $model.detent, panelDetents: fitted ? [.content, .large] : [.medium, .large],
                    panelPresentation: model.presentation,
                    safeAreaInsets: KozmosMapCollisionInsets(top: model.strip, right: 0, bottom: 0, left: 0),
                    usableRegions: model.regions, onLayoutChange: { model.told.append($0) },
                    map: { Text(verbatim: "\(model.redraws)") }, panel: { Color.clear.frame(height: 200) })
                    .environment(\.horizontalSizeClass, .compact)
            }
        }
    }

    /// What a hosted shell laid out and told.
    private final class Read {
        var frames: [String: CGRect] = [:]
        var layouts: [KozmosAdaptiveMapLayout] = []
        var insets: KozmosMapCollisionInsets?
        var sheet: Bool?
        var last: KozmosAdaptiveMapLayout? { layouts.last }
        subscript(_ slot: String) -> CGRect? { frames[slot] }
    }

    private struct Placed: PreferenceKey {
        static var defaultValue: [String: CGRect] = [:]
        static func reduce(value: inout [String: CGRect], nextValue: () -> [String: CGRect]) { value.merge(nextValue()) { $1 } }
    }

    private struct Mark: View {
        let id: String
        var body: some View {
            GeometryReader { Color.clear.preference(key: Placed.self, value: [id: $0.frame(in: .global)]) }
        }
    }

    private struct Logo: View {
        let log: Read
        @Environment(\.kozmosMapShellBottomSheet) private var sheet
        var body: some View {
            Color.clear.frame(width: 120, height: 24).background(Mark(id: "logo"))
                .onAppear { log.sheet = sheet }.onChange(of: sheet) { log.sheet = $0 }
        }
    }

    /// A shell with something in every slot.
    private struct Slots: View {
        let log: Read
        var presentation = KozmosMapPanelPresentation.auto
        var strip = KozmosMapCollisionInsets.zero
        var usable: [CGRect]?

        var body: some View {
            KozmosAdaptiveMapShell(
                onCollisionInsetsChange: { log.insets = $0 },
                attribution: AnyView(Logo(log: log)),
                panelPresentation: presentation, safeAreaInsets: strip, usableRegions: usable,
                onLayoutChange: { log.layouts.append($0) },
                controlsBottomStart: { Color.clear.frame(width: 44, height: 44).background(Mark(id: "start")) },
                controlsBottomEnd: { Color.clear.frame(width: 44, height: 44).background(Mark(id: "end")) },
                status: { Color.clear.frame(width: 60, height: 32).background(Mark(id: "status")) },
                controlsTopEnd: { Color.clear.frame(width: 44, height: 44).background(Mark(id: "top end")) },
                map: { Color.clear.background(Mark(id: "map")) }, mapStatusContent: { EmptyView() },
                controls: { Color.clear.frame(width: 44, height: 44).background(Mark(id: "column")) },
                panel: { Color.clear.frame(height: 200).background(Mark(id: "panel")) })
        }
    }

    private final class Window: UIWindow { override var safeAreaInsets: UIEdgeInsets { .zero } }

    @MainActor private func host<V: View>(
        _ size: CGSize, regular: Bool = false, direction: LayoutDirection = .leftToRight, safeArea: UIEdgeInsets = .zero,
        @ViewBuilder _ view: (Read) -> V
    ) async throws -> Read {
        let log = Read()
        let window = try await show(
            view(log)
                .environment(\.horizontalSizeClass, regular ? .regular : .compact)
                .environment(\.layoutDirection, direction)
                .onPreferenceChange(Placed.self) { log.frames = $0 },
            size: size, safeArea: safeArea)
        window.isHidden = true
        return log
    }

    @MainActor private func show<V: View>(_ view: V, size: CGSize, safeArea: UIEdgeInsets = .zero) async throws -> UIWindow {
        let window = Window(frame: CGRect(origin: .zero, size: size))
        let controller = UIHostingController(rootView: view)
        controller.additionalSafeAreaInsets = safeArea
        window.rootViewController = controller
        window.makeKeyAndVisible()
        try await Task.sleep(nanoseconds: 350_000_000)
        return window
    }

    @MainActor private func labels<V: View>(_ view: V, size: CGSize) async throws -> [String] {
        var found: [String] = []
        try await inspectAccessibility(view.environment(\.horizontalSizeClass, .compact), size: size) { window in
            found = self.accessibilityElements(window).compactMap(\.accessibilityLabel)
        }
        return found
    }

    private func expect(_ frame: CGRect?, sits place: CGRect?, _ what: String, file: StaticString = #filePath, line: UInt = #line) {
        guard let frame, let place else { return XCTFail("\(what): \(String(describing: frame)) against \(String(describing: place))", file: file, line: line) }
        let far = [frame.minX - place.minX, frame.minY - place.minY, frame.width - place.width, frame.height - place.height].map { abs($0) }.max() ?? 0
        XCTAssertLessThanOrEqual(far, 0.5, "\(what): \(frame) against \(place)", file: file, line: line)
    }
}
#endif
