import SwiftUI
import XCTest
@testable import Kozmos

/// The rules on their own, with nothing laid out (decisions 336 and 337).
final class KozmosMapSheetStandTests: XCTestCase {
    func testAPhoneIsOneEitherWayUpAndATabletIsTheRest() {
        for (width, height, screen) in [(390, 844, KozmosMapScreen.phone), (844, 390, .phone), (599, 1200, .phone), (600, 480, .tablet), (1023, 479, .phone),
                                        (1024, 479, .tablet), (834, 1194, .tablet), (1600, 1000, .tablet), (0, 0, .phone)] {
            XCTAssertEqual(KozmosMapScreen(CGSize(width: width, height: height)), screen, "\(width) by \(height)")
        }
    }

    func testAColumnKeepsClearOfTheDevicesOwnEdge() {
        func column(_ leading: CGFloat, _ trailing: CGFloat, atEnd: Bool) -> KozmosMapSheetAcross {
            KozmosMapSheetStand.column.across(844, safeArea: EdgeInsets(top: 0, leading: leading, bottom: 21, trailing: trailing), atEnd: atEnd)
        }
        XCTAssertEqual(column(0, 0, atEnd: false), .init(start: 48, width: 353))
        XCTAssertEqual(column(47, 47, atEnd: false), .init(start: 48, width: 353))
        XCTAssertEqual(column(62, 0, atEnd: false), .init(start: 62, width: 353), "a phone's camera is on that side")
        XCTAssertEqual(column(62, 0, atEnd: true), .init(start: 844 - 48 - 353, width: 353), "and not on this one")
        XCTAssertEqual(column(0, 62, atEnd: true), .init(start: 844 - 62 - 353, width: 353))
    }

    /// The keyboard takes height and not width: a window of 790 by 834 is no
    /// phone on its side while someone types in it.
    func testTheKeyboardMakesNoOtherScreen() {
        let box = KozmosMapShellBox(safeArea: EdgeInsets(), size: CGSize(width: 790, height: 834))
        XCTAssertEqual(box.whole(CGSize(width: 790, height: 430)), CGSize(width: 790, height: 834))
        XCTAssertEqual(box.whole(CGSize(width: 834, height: 790)), CGSize(width: 834, height: 790), "turned since")
    }

    /// An app that makes a layout itself, in a test or a preview, still can.
    func testALayoutMadeWithNoScreenHasItsMaps() {
        let phone = KozmosAdaptiveMapLayout(mapBounds: CGRect(x: 0, y: 0, width: 390, height: 844), panelBounds: nil, presentation: .bottom)
        XCTAssertEqual(phone.screen, .phone)
        XCTAssertEqual(KozmosAdaptiveMapLayout(mapBounds: phone.mapBounds, panelBounds: nil, presentation: .bottom, screen: .tablet).screen, .tablet)
    }
}

#if os(iOS)
import UIKit

/// What stands where round a sheet in its column, on a phone on its side, and
/// round one in the middle of a tablet: every thing read from a laid-out shell.
final class KozmosMapShellSheetStandsTests: XCTestCase {
    private static let side = CGSize(width: 874, height: 402), upright = CGSize(width: 834, height: 1194), onItsSide = CGSize(width: 1194, height: 834)

    // MARK: A phone on its side

    @MainActor func testOnAPhoneOnItsSideAllElseKeepsToTheMapBesideTheColumn() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for atEnd in [false, true] {
                let state = "\(direction), panel at the \(atEnd ? "end" : "start")"
                let read = try await host(Self.side, direction: direction) { $0.atEnd = atEnd; $0.padsCamera = true }
                // The column is on the left in one of the two, and mirrored in the other.
                let onLeft = atEnd != (direction == .leftToRight)
                func x(_ frame: CGRect) -> CGFloat { onLeft ? frame.minX : Self.side.width - frame.maxX }
                let sheet = try read("sheet"), turn = try read("turn")
                XCTAssertEqual([x(sheet), sheet.minY, sheet.width, sheet.height], [48, 152, 353, 250], state)
                XCTAssertEqual([x(turn), turn.minY, turn.width], [48, 16, 353], state)
                // Beside it there are 441 of the map, from 417.
                for name in ["top start", "bottom start", "top end", "bottom end", "status", "logo"] {
                    let frame = try read(name)
                    XCTAssertGreaterThanOrEqual(x(frame), 417 - 0.5, "\(state): \(name)")
                    XCTAssertLessThanOrEqual(x(frame) + frame.width, 858 + 0.5, "\(state): \(name)")
                }
                let corners = try ["top start", "top end", "bottom start", "bottom end"].map(read.callAsFunction)
                XCTAssertEqual(Set(corners.map { x($0).rounded() }), [417, 810], state)
                XCTAssertEqual(corners.map { $0.minY.rounded() }, [16, 16, 338, 338], "\(state): at the map's own top and foot")
                XCTAssertEqual(try x(read("status")) + 60, 637.5, accuracy: 0.5, state)
                XCTAssertEqual(try x(read("logo")) + 49, 637.5, accuracy: 0.5, state)
                XCTAssertEqual(try [read("status").maxY, read("logo").maxY], [386, 386], state)
                XCTAssertEqual(read.insets, KozmosMapCollisionInsets(top: 0, right: onLeft ? 0 : 401, bottom: 64, left: onLeft ? 401 : 0), state)
            }
        }
    }

    /// With the device's own safe areas the column starts at its edge, 59 in,
    /// where that is more than 48; the sheet still meets the foot, and the turn
    /// does not go under the status bar.
    @MainActor func testTheColumnStartsWhereTheDevicesEdgeEnds() async throws {
        let size = CGSize(width: 844, height: 390)
        let read = try await host(size, safe: UIEdgeInsets(top: 0, left: 59, bottom: 21, right: 59)) { $0.padsCamera = true }
        let sheet = try read("sheet")
        XCTAssertEqual(sheet, CGRect(x: 59, y: 390 - 250 - 21, width: 353, height: 271), "its content ends over the home indicator")
        XCTAssertEqual(try read("turn").minX, 59)
        XCTAssertEqual(try [read("bottom start").minX, read("bottom end").maxX], [428, 769])
        XCTAssertEqual(try read("logo").midX, (428 + 769) / 2, accuracy: 0.5)
        XCTAssertEqual(read.insets, KozmosMapCollisionInsets(top: 0, right: 59, bottom: 85, left: 412))
    }

    /// The logo stands in the same place with a sheet of any height or none,
    /// with a toast, with a turn and with controls (decisions 296 and 349).
    @MainActor func testOnAPhoneOnItsSideTheLogoNeverMoves() async throws {
        let frames = try await [
            host(Self.side), host(Self.side) { $0.panel = nil }, host(Self.side) { $0.status = false }, host(Self.side) { $0.turn = false },
            host(Self.side) { $0.panel = nil; $0.turn = false; $0.corners = false; $0.status = false },
            host(Self.side) { $0.detents = [.collapsed, .large]; $0.detent = .collapsed }, host(Self.side) { $0.detents = [.collapsed, .large]; $0.detent = .large },
        ].map { try $0("logo") }
        XCTAssertEqual(Set(frames.map { "\($0)" }).count, 1, "\(frames)")
        XCTAssertEqual(frames[0].midX, 637.5, accuracy: 0.5)
    }

    /// With no sheet under it the turn keeps its column: the top corners stand
    /// beside it, where the one at its side was over it, and the foot is theirs.
    @MainActor func testWithNoSheetTheTopCornersStandBesideTheTurn() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for atEnd in [false, true] {
                let state = "\(direction), panel at the \(atEnd ? "end" : "start")"
                let read = try await host(Self.side, direction: direction) { $0.panel = nil; $0.atEnd = atEnd }
                let onLeft = atEnd != (direction == .leftToRight)
                func x(_ frame: CGRect) -> CGFloat { (onLeft ? frame.minX : Self.side.width - frame.maxX).rounded() }
                XCTAssertEqual(try x(read("turn")), 48, state)
                XCTAssertEqual(try Set(["top start", "top end"].map { try x(read($0)) }), [417, 810], state)
                XCTAssertEqual(try Set(["bottom start", "bottom end"].map { try x(read($0)) }), [16, 810], state)
            }
        }
    }

    /// Pulled up, the sheet takes the turn's place: not drawn there, and not in
    /// VoiceOver's tree, and back as the sheet goes down. The corners beside
    /// the column stay on offer.
    @MainActor func testASheetPulledUpCoversTheTurn() async throws {
        for (detent, covered) in [(KozmosMapPanelDetent.collapsed, false), (.content, false), (.large, true)] {
            let read = try await host(Self.side) { $0.detents = [.collapsed, .content, .large]; $0.detent = detent }
            XCTAssertEqual(read.heard.contains("Turn left"), !covered, "\(detent): \(read.heard)")
            XCTAssertTrue(["Top start", "Top end", "Bottom start", "Bottom end"].allSatisfy(read.heard.contains), "\(detent): \(read.heard)")
            if covered { XCTAssertEqual(try read("sheet").height, 402 * 0.94, accuracy: 0.5) }
        }
    }

    /// The same as it is pulled up and put away on the screen, where the turn
    /// goes only once the sheet has slid over it.
    @MainActor func testTheTurnGoesAndComesBackAsTheSheetMoves() async throws {
        final class Model: ObservableObject { @Published var detent = KozmosMapPanelDetent.collapsed }
        struct Screen: View {
            @ObservedObject var model: Model
            var body: some View {
                KozmosAdaptiveMapShell(
                    panelDetent: $model.detent, panelDetents: [.collapsed, .large], map: { Color.gray }, mapStatusContent: { EmptyView() }, controls: { EmptyView() },
                    topBar: { KozmosManoeuvreCard(type: .left, instruction: "Turn left", isExpanded: false, onToggle: {}) { Text("Steps") } },
                    panel: { KozmosPanelScrollView { Text("Summary").frame(height: 300) } })
            }
        }
        let model = Model()
        try await inspectAccessibility(Screen(model: model), size: Self.side) { window in
            for (detent, heard) in [(KozmosMapPanelDetent.collapsed, true), (.large, false), (.collapsed, true)] {
                withAnimation(KozmosMotion.standard) { model.detent = detent }
                try await Task.sleep(nanoseconds: 800_000_000)
                XCTAssertEqual(self.accessibilityElements(window).contains { $0.accessibilityLabel == "Turn left" }, heard, "\(detent)\n\(self.describeAccessibility(window))")
            }
        }
    }

    /// Two heights are one to the point, whichever is less: a tablet's fifth is
    /// 238.8, and a content read at 239 lost its own stop to it, which stretched
    /// what the sheet holds. In whichever order an app gives them.
    func testOfTwoHeightsAlikeTheContentsOwnIsKept() {
        func stops(_ content: CGFloat) -> [[KozmosMapPanelDetent]] {
            [[.content, .collapsed], [.collapsed, .content]].map { (detents: [KozmosMapPanelDetent]) in
                KozmosSheetStops(detents, keeping: .content) { $0 == .content ? content : $0.height(in: 1194) }.detents
            }
        }
        for content in [238.6, 238.8, 239, 239.4] as [CGFloat] { XCTAssertEqual(stops(content), [[.content], [.content]], "\(content)") }
        XCTAssertEqual(stops(241), [[.collapsed, .content], [.collapsed, .content]])
        // With none to keep, the lower.
        for detents in [[.height(300.4), .height(299.6)], [.height(299.6), .height(300.4)]] as [[KozmosMapPanelDetent]] {
            XCTAssertEqual(KozmosSheetStops(detents) { $0.height(in: 1194) }.detents, [.height(299.6)])
        }
    }

    /// A header an app gives only some of its pages is no header on the others,
    /// as React's undefined one is: the page's own top is under the grip.
    @MainActor func testAHeaderThatIsNotThereIsNoHeader() {
        func top(_ header: Bool) -> [CGFloat] {
            let shell = KozmosAdaptiveMapShell(
                panelDetents: [.collapsed, .large], map: { Color.gray }, mapStatusContent: { EmptyView() }, controls: { EmptyView() },
                topBar: { EmptyView() }, panel: { Text("Steps") }, panelHeader: { if header { Text("Summary") } })
            return [shell.panelHeaderTop(isRegularWidth: false), shell.panelContentTop(isRegularWidth: false).inset]
        }
        let without = KozmosAdaptiveMapShell(
            panelDetents: [.collapsed, .large], map: { Color.gray }, mapStatusContent: { EmptyView() }, controls: { EmptyView() },
            topBar: { EmptyView() }, panel: { Text("Steps") })
        XCTAssertEqual(top(false), [without.panelHeaderTop(isRegularWidth: false), without.panelContentTop(isRegularWidth: false).inset])
        XCTAssertNotEqual(top(true), top(false))
    }

    /// A route's summary in the header has its End in the sheet's corner, 8 from
    /// its top and its side, as in the content with no header (decision 316), and
    /// as on the web. On an upright phone it stays where the contents start.
    @MainActor func testAHeadersButtonStandsInTheSheetsCorner() async throws {
        for (size, end, under) in [(Self.side, 48 + 353 - 8, 8), (CGSize(width: 834, height: 1194), (834 + 402) / 2 - 8, 8), (CGSize(width: 402, height: 874), 402 - 16, 20)] as [(CGSize, CGFloat, CGFloat)] {
            let shell = KozmosAdaptiveMapShell(
                panelDetent: .constant(.large), panelDetents: [.collapsed, .large], map: { Color.gray }, mapStatusContent: { EmptyView() },
                controls: { EmptyView() }, topBar: { EmptyView() }, panel: { KozmosPanelScrollView { Text("Steps").frame(height: 900) } },
                panelHeader: {
                    KozmosRouteSummary(destination: "Dining Hall", durationText: "3 min", distanceText: "134 m", presentation: .hosted, onEndRoute: {}) { Color.blue.frame(height: 24) }
                        .padding(.horizontal, 16)
                })
            try await inspectAccessibility(shell, size: size) { window in
                try await Task.sleep(nanoseconds: 400_000_000)
                let elements = self.accessibilityElements(window)
                let button = try XCTUnwrap(elements.first { $0.accessibilityLabel?.hasPrefix("End") ?? false }, self.describeAccessibility(window)).accessibilityFrame
                let grip = try XCTUnwrap(elements.first { $0.accessibilityLabel == "Panel height" }).accessibilityFrame
                let left = window.convert(CGPoint.zero, to: nil).x + (window.bounds.width - size.width) / 2
                XCTAssertEqual(button.maxX - max(0, left), end, accuracy: 0.5, "\(size)")
                XCTAssertEqual(button.minY - grip.minY, under, accuracy: 0.5, "\(size)")
            }
        }
    }

    /// A bar that is no turn, an app's notice, is across the map beside the
    /// column, with the corners under it.
    @MainActor func testAnyOtherBarStandsBesideTheColumn() async throws {
        let read = try await host(Self.side) { $0.turn = false; $0.bar = true }
        let bar = try read("bar")
        XCTAssertEqual([bar.minX, bar.minY, bar.width], [417, 16, 441])
        XCTAssertEqual(try [read("top start").minY, read("top end").minY], [16 + 60 + 16, 16 + 60 + 16])
        XCTAssertEqual(read.insets?.top, 76)
    }

    /// Where the corners leave a status less than 128, as on a small phone, it
    /// stands over them and not between them.
    @MainActor func testOnASmallPhoneOnItsSideAStatusIsOverTheCorners() async throws {
        let read = try await host(CGSize(width: 667, height: 375)) { $0.cornerWidth = 60 }
        XCTAssertEqual(try read("status").maxY, 375 - 16 - 48 - 16, accuracy: 0.5)
        XCTAssertEqual(try read("status").midX, (417 + 651) / 2, accuracy: 0.5)
        XCTAssertEqual(try read("logo").maxY, 375 - 16, accuracy: 0.5, "the logo is where it always is")
    }

    // MARK: A tablet

    @MainActor func testOnATabletTheCornersStandBesideTheSheetInTheMiddle() async throws {
        for size in [Self.upright, Self.onItsSide] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                for atEnd in [false, true] {
                    let state = "\(size), \(direction), \(atEnd)"
                    let read = try await host(size, direction: direction) { $0.atEnd = atEnd; $0.padsCamera = true }
                    let foot = size.height - 16, middle = size.width / 2
                    let sheet = try read("sheet"), turn = try read("turn")
                    XCTAssertEqual([sheet.midX, sheet.width, sheet.maxY], [middle, 402, size.height], state)
                    XCTAssertEqual([turn.midX, turn.width, turn.minY], [middle, 402, 16], state)
                    let ltr = direction == .leftToRight
                    for (name, atStart, top) in [("top start", true, true), ("top end", false, true), ("bottom start", true, false), ("bottom end", false, false)] {
                        let frame = try read(name)
                        XCTAssertEqual(atStart == ltr ? frame.minX : size.width - frame.maxX, 16, accuracy: 0.5, "\(state): \(name)")
                        XCTAssertEqual(top ? frame.minY - 16 : foot - frame.maxY, 0, accuracy: 0.5, "\(state): \(name)")
                    }
                    for name in ["status", "logo"] {
                        let frame = try read(name)
                        XCTAssertEqual([frame.midX, frame.maxY], [middle, sheet.minY - 16], "\(state): \(name) is not on the sheet")
                    }
                    XCTAssertEqual(read.insets, KozmosMapCollisionInsets(top: 108, right: 0, bottom: 250 + 24 + 16, left: 0), state)
                    XCTAssertEqual(read.layout?.presentation, .bottom, state)
                }
            }
        }
    }

    /// The controls column too, at the reading direction's end whatever the
    /// product says of the panel: the sheet has no side.
    @MainActor func testOnATabletTheControlsColumnIsAtTheEnd() async throws {
        for atEnd in [false, true] {
            let controls = try await host(Self.upright) { $0.controls = true; $0.atEnd = atEnd }("controls")
            XCTAssertEqual([controls.maxX, controls.minY], [834 - 16, 16 + 48 + 16], "panel at the \(atEnd ? "end" : "start")")
        }
    }

    /// In a narrower window with a wider corner they have no room beside it,
    /// and stand over it, under the turn, as on an upright phone.
    @MainActor func testWithNoRoomBesideTheSheetTheCornersStandOverIt() async throws {
        let size = CGSize(width: 669, height: 951)
        let beside = try await host(size), over = try await host(size) { $0.cornerWidth = 120 }
        XCTAssertEqual(try beside("bottom start").maxY, 951 - 16, accuracy: 0.5)
        XCTAssertEqual(try over("bottom start").maxY, 951 - 250 - 16, accuracy: 0.5)
        XCTAssertEqual(try over("top end").minY, 16 + 92 + 16, accuracy: 0.5)
    }

    /// At its tallest the sheet leaves the turn and the logo their room.
    @MainActor func testOnATabletTheTallestSheetKeepsClearOfTheTurnAndTheLogo() async throws {
        let read = try await host(Self.onItsSide) { $0.detents = [.collapsed, .large]; $0.detent = .large }
        // 32 under a bar, and 16 over the logo and under it.
        XCTAssertEqual(try read("logo").minY, 16 + 92 + 32, accuracy: 0.5)
        XCTAssertEqual(try read("sheet").minY, 16 + 92 + 32 + 24 + 16, accuracy: 0.5)
        XCTAssertTrue(read.heard.contains("Turn left"))
        let bare = try await host(Self.onItsSide) { $0.detents = [.collapsed, .large]; $0.detent = .large; $0.logo = false }
        XCTAssertEqual(try bare("sheet").minY, 16 + 92 + 16, accuracy: 0.5, "with no logo")
    }

    /// An app that asks for a side panel still has one, 416 wide at most.
    @MainActor func testASidePanelIsThereForTheAsking() async throws {
        for size in [Self.upright, Self.onItsSide] {
            let read = try await host(size) { $0.presentation = .side }
            XCTAssertEqual(read.layout?.presentation, .side)
            XCTAssertEqual(try read("sheet").minX, 16)
            XCTAssertEqual(try read("sheet").width, min(416, size.width * 0.42), accuracy: 0.01)
            XCTAssertEqual(try read("logo").midX, size.width / 2, accuracy: 0.5)
        }
    }

    /// A tablet's sheet is never taller than what it holds. What is less than
    /// it would be put away to leaves one height, and no grip; more has both.
    @MainActor func testATabletsSheetHugsWhatItHolds() async throws {
        let putAway = 1194 * 0.2
        for detent in [KozmosMapPanelDetent.content, .collapsed] {
            for (content, height, grip) in [(CGFloat(150), CGFloat(150), false), (300, detent == .content ? 300 : putAway, true)] {
                let read = try await host(Self.upright) { $0.detents = [.collapsed, .content]; $0.detent = detent; $0.panel = content }
                XCTAssertEqual(try read("sheet").height, height, accuracy: 0.5, "\(detent), \(content)")
                XCTAssertEqual(read.heard.contains("Panel height"), grip, "\(detent), \(content): \(read.heard)")
            }
        }
        // On a phone on its side the grip goes by what is on offer, as upright.
        let phone = try await host(Self.side) { $0.detents = [.collapsed, .content]; $0.detent = .content }
        XCTAssertTrue(phone.heard.contains("Panel height"))
    }

    /// What it holds changes while it is put away, and it goes with it.
    @MainActor func testAPutAwaySheetFollowsWhatItHolds() async throws {
        final class Model: ObservableObject { @Published var height: CGFloat = 300 }
        struct Screen: View {
            @ObservedObject var model: Model
            let told: (KozmosAdaptiveMapLayout) -> Void
            var body: some View {
                KozmosAdaptiveMapShell(panelDetent: .constant(.collapsed), panelDetents: [.collapsed, .content], onLayoutChange: told,
                                       map: { Color.clear }, panel: { Color.clear.frame(height: model.height - 32) })
            }
        }
        let model = Model()
        var heights: [CGFloat] = []
        let window = Window(frame: CGRect(origin: .zero, size: Self.upright))
        window.rootViewController = UIHostingController(rootView: Screen(model: model) { heights.append($0.panelBounds?.height ?? 0) })
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        for height in [CGFloat(300), 150, 90, 400, 200] {
            model.height = height
            try await Task.sleep(nanoseconds: 250_000_000)
            XCTAssertEqual(try XCTUnwrap(heights.last), min(height, 1194 * 0.2), accuracy: 0.5, "holding \(height)")
        }
    }

    // MARK: - Fixtures

    private struct Slots {
        var turn = true, bar = false, corners = true, status = true, logo = true, controls = false
        /// How tall the sheet is at its content, its own room round it counted; nil for no panel.
        var panel: CGFloat? = 250
        var cornerWidth: CGFloat = 48
        var atEnd = false, padsCamera = false
        var detents: [KozmosMapPanelDetent] = [.content]
        var detent = KozmosMapPanelDetent.content
        var presentation = KozmosMapPanelPresentation.auto
    }

    private final class Read {
        var frames: [String: CGRect] = [:], layout: KozmosAdaptiveMapLayout?, insets: KozmosMapCollisionInsets?, heard: [String] = []
        func callAsFunction(_ name: String) throws -> CGRect { try XCTUnwrap(frames[name], "no \(name)") }
    }

    private struct Placed: PreferenceKey {
        static var defaultValue: [String: CGRect] = [:]
        static func reduce(value: inout [String: CGRect], nextValue: () -> [String: CGRect]) { value.merge(nextValue()) { $1 } }
    }

    /// A box of a known size that VoiceOver names.
    private struct Box: View {
        let id: String
        var width: CGFloat?, height: CGFloat?
        var body: some View {
            Color.clear.frame(width: width, height: height)
                .background(GeometryReader { Color.clear.preference(key: Placed.self, value: [id: $0.frame(in: .global)]) })
                .accessibilityElement()
                .accessibilityLabel(id.prefix(1).uppercased() + id.dropFirst())
        }
    }

    private final class Window: UIWindow { override var safeAreaInsets: UIEdgeInsets { .zero } }

    @MainActor private func host(
        _ size: CGSize, direction: LayoutDirection = .leftToRight, safe: UIEdgeInsets = .zero, _ change: (inout Slots) -> Void = { _ in }
    ) async throws -> Read {
        var slots = Slots()
        change(&slots)
        let read = Read()
        let view = shell(slots, read).environment(\.layoutDirection, direction)
            .onPreferenceChange(Placed.self) { read.frames = $0 }
        try await inspectAccessibility(Color.clear) { _ in
            let window = Window(frame: CGRect(origin: .zero, size: size))
            let controller = UIHostingController(rootView: view)
            controller.additionalSafeAreaInsets = safe
            window.rootViewController = controller
            window.makeKeyAndVisible()
            defer { window.isHidden = true }
            try await Task.sleep(nanoseconds: 300_000_000)
            read.frames["sheet"] = read.layout?.panelBounds
            read.heard = self.accessibilityElements(window).compactMap(\.accessibilityLabel)
        }
        return read
    }

    /// A panel or controls of `EmptyView` is how the shell knows there are none.
    @MainActor private func shell(_ slots: Slots, _ read: Read) -> AnyView {
        func build<Panel: View>(_ panel: Panel) -> AnyView {
            slots.controls ? build(panel, Box(id: "controls", width: 48, height: 48)) : build(panel, EmptyView())
        }
        func build<Panel: View, Controls: View>(_ panel: Panel, _ controls: Controls) -> AnyView {
            AnyView(KozmosAdaptiveMapShell(
                panelPlacement: slots.atEnd ? .end : .start, panelDetent: .constant(slots.detent), panelDetents: slots.detents,
                onCollisionInsetsChange: { read.insets = $0 }, bottomControlsPadCamera: slots.padsCamera,
                attribution: slots.logo ? AnyView(Box(id: "logo", width: 98, height: 24)) : nil,
                panelPresentation: slots.presentation, onLayoutChange: { read.layout = $0 },
                controlsBottomStart: { if slots.corners { Box(id: "bottom start", width: slots.cornerWidth, height: 48) } },
                controlsBottomEnd: { if slots.corners { Box(id: "bottom end", width: slots.cornerWidth, height: 48) } },
                status: { if slots.status { Box(id: "status", width: 120, height: 40) } },
                controlsTopStart: { if slots.corners { Box(id: "top start", width: 48, height: 48) } },
                controlsTopEnd: { if slots.corners { Box(id: "top end", width: 48, height: 48) } },
                map: { Color.clear }, mapStatusContent: { EmptyView() },
                controls: { controls },
                topBar: {
                    if slots.turn { Box(id: "turn left", height: 92).background(Box(id: "turn")).preference(key: KozmosMapShellTurnKey.self, value: true) }
                    if slots.bar { Box(id: "bar", height: 60) }
                },
                panel: { panel }))
        }
        guard let height = slots.panel else { return build(EmptyView()) }
        // The shell's 16 over the content and under it are the sheet's too.
        return build(Color.clear.frame(height: height - 32))
    }

    /// A sheet put away to its peek anchor comes to rest in a shell of any
    /// height, a whole number of pixels or not: each move of the sheet rounds
    /// the anchor's own place to a pixel, and a sheet that followed the
    /// rounding never stopped. It would hang here, so it stops by itself.
    @MainActor func testASheetAtItsAnchorComesToRestAtAnyHeight() async throws {
        final class Moves { var count = 0 }
        for (width, height) in [(CGFloat(844), CGFloat(393.5)), (390, 700.17), (834, 1180.25)] {
            for step in 0..<6 {
                let moves = Moves()
                let window = UIWindow(frame: CGRect(x: 0, y: 0, width: width, height: 1300))
                window.rootViewController = UIHostingController(rootView: VStack(spacing: CGFloat(step) / 6) {
                    Color.clear.frame(height: 0)
                    KozmosAdaptiveMapShell(panelDetent: .constant(.collapsed), panelDetents: [.collapsed, .large]) { Color.gray } panel: {
                        KozmosPanelScrollView {
                            VStack(spacing: 0) {
                                Color.blue.frame(height: 132 + CGFloat(step) / 6).kozmosPanelPeekAnchor()
                                    .background(GeometryReader { box -> Color in
                                        _ = box.frame(in: .global)
                                        moves.count += 1
                                        if moves.count > 2000 { fatalError("the sheet never comes to rest, \(width) by \(height)") }
                                        return .clear
                                    })
                                Color.blue.frame(height: 400)
                            }
                        }
                    }.frame(height: height)
                })
                window.makeKeyAndVisible()
                try await Task.sleep(nanoseconds: 200_000_000)
                window.isHidden = true
                XCTAssertLessThan(moves.count, 100, "\(width) by \(height)")
            }
        }
    }
}
#endif
