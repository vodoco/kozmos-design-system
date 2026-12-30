import SwiftUI
import XCTest
@testable import Kozmos

private func result(_ id: String, name: String? = nil, actions: Bool = false) -> KozmosPOIResultListItem {
    KozmosPOIResultListItem(
        poi: KozmosPOIPresentation(id: id, name: name ?? "Phone Pod \(id)"),
        result: KozmosPOIResultPresentation(poiId: id, resultIndex: 1,
                                            actions: actions ? [.init(action: .navigate, label: "Go", primary: true)] : []))
}

/// GAP-442: a list's header, and groups among its rows.
final class KozmosPOIResultListOptionsTests: XCTestCase {
    private static func isRed(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 200 && r > 200 && g < 60 && b < 60 }
    private static let red = Color(red: 1, green: 0, blue: 0)

    @MainActor private func bytes<V: View>(_ view: V, height: CGFloat = 600) throws -> Data {
        let renderer = ImageRenderer(content: view.frame(width: 360).frame(height: height, alignment: .top))
        renderer.scale = 2
        let image = try XCTUnwrap(renderer.cgImage)
        return try XCTUnwrap(image.dataProvider?.data as Data?)
    }

    /// 12 over the first result and over the empty state, and under a sheet's
    /// grip the first thing itself.
    @MainActor func testAHeaderStandsTwelveOverWhatTheListHolds() throws {
        for items in [[result("a")], []] {
            let without = KozmosPOIResultList(items: items, resultCountLabel: "", onSelect: { _ in }) { Text("No places") }
            let with = KozmosPOIResultList(items: items, resultCountLabel: "", onSelect: { _ in }, header: { Self.red.frame(height: 20) }) { Text("No places") }
            assertDrawnAlike(try bytes(with.environment(\.kozmosPanelClearanceTop, 4)),
                             try bytes(VStack(spacing: 0) { Self.red.frame(height: 20).padding(.top, 4); without.padding(.top, 12) }), "\(items.count) results")
        }
    }

    /// A header with nothing to say takes no room.
    @MainActor func testAHeaderThatDrawsNothingTakesNoRoom() throws {
        let says = false
        let plain = KozmosPOIResultList(items: [result("a")], resultCountLabel: "", onSelect: { _ in })
        let quiet = KozmosPOIResultList(items: [result("a")], resultCountLabel: "", onSelect: { _ in }, header: { if says { Text("A notice") } })
        assertDrawnAlike(try bytes(quiet), try bytes(plain))
    }

    /// A group is the group's own part, 12 from what is beside it, and a list
    /// of results alone is drawn as it was, whichever way it is given.
    @MainActor func testGroupsStandAmongTheResults() throws {
        let members = (0..<3).map { result("m\($0)") }
        let group = KozmosPOIResultListGroup(id: "g", items: members, label: "Pods, 3 results", defaultExpanded: true)
        let list = KozmosPOIResultList(items: [.result(result("a")), .group(group), .result(result("b"))], resultCountLabel: "",
                                       selectedPoiId: "m1", numbered: true, onSelect: { _ in })
        let card = { (id: String) in KozmosPOIResultCard(poi: result(id).poi, result: result(id).result, numbered: true, onSelect: { _ in }) }
        let parts = VStack(spacing: 12) {
            card("a")
            KozmosPOIResultGroup(items: members, expanded: true, selectedPoiId: "m1", numbered: true, onSelect: { _ in })
            card("b")
        }
        assertDrawnAlike(try bytes(list), try bytes(parts))
        let items = [result("a"), result("b")]
        assertDrawnAlike(try bytes(KozmosPOIResultList(items: items.map { .result($0) }, resultCountLabel: "", selectedPoiId: "b", onSelect: { _ in })),
                         try bytes(KozmosPOIResultList(items: items, resultCountLabel: "", selectedPoiId: "b", onSelect: { _ in })))
    }

    #if os(iOS)
    /// The count, then the header, then the results.
    @MainActor func testTheHeaderIsReadAfterTheCountAndBeforeTheResults() async throws {
        let list = KozmosPOIResultList(items: [result("a", name: "Atrium")], resultCountLabel: "1 result", onSelect: { _ in }, header: { Text("Hours may differ today.") })
        try await inspectAccessibility(list) { window in
            let said = self.accessibilityElements(window).compactMap(\.accessibilityLabel)
            XCTAssertEqual(Array(said.prefix(2)), ["1 result", "Hours may differ today."], self.describeAccessibility(window))
            XCTAssertTrue(said.dropFirst(2).first?.contains("Atrium") == true, "\(said)")
        }
    }

    /// Its two words are the product's; one the product holds asks, and stays,
    /// and one it does not opens and folds itself.
    @MainActor func testAGroupSaysItsWordsAndIsToldOf() async throws {
        for held in [false, true] {
            var told: [String] = []
            let group = KozmosPOIResultListGroup(id: "pods", items: (0..<3).map { result("m\($0)") }, label: "Telefonzellen", expanded: held ? false : nil)
            let list = KozmosPOIResultList(items: [.result(result("a")), .group(group)], resultCountLabel: "4", onSelect: { _ in },
                                           showMoreLabel: { "\($0) weitere" }, hideLabel: "Weniger", onGroupExpandedChange: { told.append("\($0) \($1)") })
            try await inspectAccessibility(list, size: CGSize(width: 390, height: 700)) { window in
                XCTAssertTrue(self.describeAccessibility(window).contains("Telefonzellen"))
                XCTAssertTrue(try self.accessibilityElement(named: "2 weitere", in: window).accessibilityActivate())
                try await Task.sleep(nanoseconds: 600_000_000)
                XCTAssertEqual(told, ["pods true"], "held \(held)")
                guard !held else {
                    _ = try self.accessibilityElement(named: "2 weitere", in: window)
                    return
                }
                XCTAssertTrue(try self.accessibilityElement(named: "Weniger", in: window).accessibilityActivate())
                try await Task.sleep(nanoseconds: 600_000_000)
                XCTAssertEqual(told, ["pods true", "pods false"])
                _ = try self.accessibilityElement(named: "2 weitere", in: window)
            }
        }
    }
    #endif
}

#if os(iOS)
import UIKit

/// GAP-442: `scrollSelectedIntoView`, measured in a list that scrolls.
/// SwiftUI's own animated scroll never moves in a hosted window, so a row
/// that is not drawn is proved here under Reduce Motion, and with a finger and
/// in motion by the UI test host.
@MainActor
final class KozmosPOIResultListScrollTests: XCTestCase {
    /// Off, which it is unless asked for, a selection moves nothing.
    func testUnaskedTheListLeavesScrollingToTheProduct() async throws {
        let scene = ListScene(results: 40, scrolls: nil)
        let host = await ListHost(scene)
        defer { host.close() }
        scene.selected = "30"
        await host.settle()
        XCTAssertEqual(host.list.contentOffset.y, 0)
    }

    /// The least there is to move, with 12 beside it: from below to the foot
    /// of what shows, from above to its top; and one in view stays.
    func testTheSelectedResultComesInByTheLeastDistance() async throws {
        let scene = ListScene(results: 40)
        let host = await ListHost(scene)
        defer { host.close() }
        scene.selected = "30"
        await host.settle()
        XCTAssertEqual(host.row("30").maxY, 500 - 12, accuracy: 1, "from below")
        let there = host.list.contentOffset.y
        scene.selected = "28"
        await host.settle()
        XCTAssertEqual(host.list.contentOffset.y, there, accuracy: 1, "in view")
        scene.selected = "4"
        await host.settle()
        XCTAssertEqual(host.row("4").minY, 12, accuracy: 1, "from above")
        scene.selected = "39"
        await host.settle()
        XCTAssertEqual(host.row("39").maxY, 500, accuracy: 1, "the last has nothing under it")
        scene.selected = "0"
        await host.settle()
        XCTAssertEqual(host.list.contentOffset.y, 0, accuracy: 1, "the first has nothing over it")
    }

    /// On its way it is on the standard curve, never back.
    func testInMotionItGoesOneWay() async throws {
        let scene = ListScene(results: 40, reduceMotion: false)
        let host = await ListHost(scene)
        defer { host.close() }
        var seen: [CGFloat] = []
        let watch = host.list.observe(\.contentOffset) { list, _ in MainActor.assumeIsolated { seen.append(list.contentOffset.y) } }
        scene.selected = "5" // Drawn, and in part below what shows.
        await host.settle()
        watch.invalidate()
        XCTAssertEqual(host.row("5").maxY, 500 - 12, accuracy: 1)
        XCTAssertGreaterThanOrEqual(Set(seen).count, 4, "\(seen)")
        XCTAssertEqual(seen, seen.sorted())
    }

    /// Chosen by a tap on it near the foot, it is in view with its actions.
    func testItsActionsAreInViewToo() async throws {
        let scene = ListScene(results: 40, actions: true)
        let host = await ListHost(scene)
        defer { host.close() }
        let near = try XCTUnwrap((0..<12).last { host.row("\($0)").maxY <= 500 })
        let closed = host.row("\(near)")
        scene.selected = "\(near)"
        await host.settle()
        XCTAssertGreaterThan(host.row("\(near)").height, closed.height + 40, "its actions are open")
        XCTAssertEqual(host.row("\(near)").maxY, 500 - 12, accuracy: 1)
    }

    /// A list that appears with a result chosen, the pin's tap that opened it.
    func testAListThatAppearsWithAResultChosenBringsItIn() async throws {
        for (id, results) in [("5", 40), ("150", 250)] {
            let scene = ListScene(results: results)
            scene.selected = id
            let host = await ListHost(scene)
            defer { host.close() }
            await host.settle()
            XCTAssertEqual(host.row(id).maxY, 500 - 12, accuracy: 1, id)
        }
    }

    /// Chosen before its results have come, it waits for them; and it is
    /// brought in once: the same results given again, or the list scrolled
    /// away by hand, move nothing. Gone and back, it is brought in again.
    func testEachIsBroughtInOnceWhenTheListHasIt() async throws {
        let scene = ListScene(results: 10)
        let host = await ListHost(scene)
        defer { host.close() }
        scene.selected = "30"
        await host.settle()
        XCTAssertEqual(host.list.contentOffset.y, 0)
        scene.results = 40
        await host.settle()
        XCTAssertEqual(host.row("30").maxY, 500 - 12, accuracy: 1)
        host.list.contentOffset.y = 100
        await host.settle()
        scene.results = 41
        await host.settle()
        XCTAssertEqual(host.list.contentOffset.y, 100, accuracy: 1, "again")
        scene.results = 20
        await host.settle()
        scene.results = 40
        await host.settle()
        XCTAssertEqual(host.row("30").maxY, 500 - 12, accuracy: 1, "gone and back")
    }

    /// One chosen while it was off waits to be turned on.
    func testTurnedOnItBringsInTheOneItHasNot() async throws {
        let scene = ListScene(results: 40, scrolls: false)
        let host = await ListHost(scene)
        defer { host.close() }
        scene.selected = "30"
        await host.settle()
        XCTAssertEqual(host.list.contentOffset.y, 0)
        scene.scrolls = true
        await host.settle()
        XCTAssertEqual(host.row("30").maxY, 500 - 12, accuracy: 1)
    }

    /// Taller than there is room for, it shows its top.
    func testOneTallerThanTheRoomShowsItsTop() async throws {
        let scene = ListScene(results: 40, actions: true)
        scene.height = 90
        let host = await ListHost(scene)
        defer { host.close() }
        scene.selected = "20"
        await host.settle()
        XCTAssertGreaterThan(host.row("20").height, 90)
        XCTAssertEqual(try host.drawn("20").minY, 12, accuracy: 1)
    }

    /// Of what scrolls round the list, the nearest moves and nothing else.
    func testNothingFurtherOutMoves() async throws {
        let scene = ListScene(results: 250)
        scene.isInAPage = true
        let host = await ListHost(scene)
        defer { host.close() }
        XCTAssertNotIdentical(host.page, host.list)
        for id in ["200", "3", "6"] {
            scene.selected = id
            await host.settle()
            XCTAssertEqual(host.page.contentOffset.y, 0, id)
            XCTAssertGreaterThanOrEqual(host.row(id).minY, 0, id)
            XCTAssertLessThanOrEqual(host.row(id).maxY, 500, id)
        }
    }

    /// A folded group's member brings its group; in an open one that scrolls
    /// inside itself, the member comes into view in the group and the group
    /// in the list.
    func testAMemberBringsItsGroup() async throws {
        let scene = ListScene(results: 30)
        scene.group = (at: 20, of: 60)
        let host = await ListHost(scene)
        defer { host.close() }
        scene.selected = "m40"
        await host.settle()
        let folded = try host.group()
        XCTAssertLessThan(folded.height, 200)
        XCTAssertEqual(folded.maxY, 500 - 12, accuracy: 1, "folded")

        scene.selected = nil
        scene.open = true
        await host.settle()
        host.list.contentOffset.y = 0
        await host.settle()
        scene.selected = "m41"
        await host.settle()
        XCTAssertEqual(try host.group().height, 500, accuracy: 1.5)
        XCTAssertEqual(try host.group().minY, 0, accuracy: 1, "open")
        let row = try host.member(41)
        XCTAssertEqual(row.maxY, 500 - 46 - 12, accuracy: 2, "12 over Hide, and the line and the edge round it")
    }

    /// In the shell's sheet at half its height, where no finger scrolls it.
    func testInASheetAtHalfItsHeight() async throws {
        let scene = ListScene(results: 40)
        scene.isInAShell = true
        let host = await ListHost(scene)
        defer { host.close() }
        scene.selected = "30"
        await host.settle()
        let row = try host.drawn("30"), shown = host.list.bounds.height - host.list.adjustedContentInset.bottom
        XCTAssertLessThan(host.list.convert(host.list.bounds, to: nil).height, 420)
        XCTAssertEqual(row.maxY, shown - 12, accuracy: 1)
        XCTAssertLessThanOrEqual(host.list.convert(CGPoint(x: 0, y: row.maxY + host.list.contentOffset.y), to: nil).y, 700)
    }
}

/// GAP-442: whose the list is, a finger's or the selection's. A scroll view
/// that says a finger is on it when the test does.
@MainActor
final class KozmosPOIResultListFingerTests: XCTestCase {
    private final class HeldScrollView: UIScrollView {
        var held = false, flung = false
        override var isTracking: Bool { held }
        override var isDecelerating: Bool { flung }
    }

    @MainActor private struct Drawn {
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 300, height: 500))
        let list = HeldScrollView(frame: CGRect(x: 0, y: 0, width: 300, height: 500))
        let reveal = KozmosPOIResultListReveal()

        /// Forty rows of 100, the thirtieth of them drawn and selected.
        init() {
            window.addSubview(list)
            window.isHidden = false
            list.contentInsetAdjustmentBehavior = .never
            list.contentSize = CGSize(width: 300, height: 4000)
            let all = UIView(frame: CGRect(x: 0, y: 0, width: 300, height: 4000)), row = UIView(frame: CGRect(x: 0, y: 3000, width: 300, height: 100))
            list.addSubview(all)
            all.addSubview(row)
            reveal.drew(list: all)
            reveal.drew(row: row, of: "30")
        }

        func select() { reveal.take(KozmosPOIResultAim(poiId: "30", rowId: "30", depth: 0.75, count: 40, isOn: true), reduceMotion: false) }
    }

    private func wait(_ seconds: Double) async { try? await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000)) }
    private let end: CGFloat = 3100 - 500 + 12

    func testAFingerOnTheListAndAListInMotionAreWaitedFor() async {
        for flung in [false, true] {
            let drawn = Drawn()
            defer { drawn.window.isHidden = true }
            drawn.list.held = !flung
            drawn.list.flung = flung
            drawn.select()
            await wait(0.6)
            XCTAssertEqual(drawn.list.contentOffset.y, 0, "flung \(flung)")
            drawn.list.held = false
            drawn.list.flung = false
            await wait(1.2)
            XCTAssertEqual(drawn.list.contentOffset.y, end, accuracy: 1, "flung \(flung)")
        }
    }

    /// Taken off the screen before it is there, as under another tab.
    func testAListTakenOffTheScreenGoesOnOnceItIsBack() async {
        let drawn = Drawn()
        defer { drawn.window.isHidden = true }
        drawn.list.held = true
        drawn.select()
        await wait(0.2)
        drawn.list.removeFromSuperview()
        drawn.list.held = false
        await wait(0.8)
        XCTAssertEqual(drawn.list.contentOffset.y, 0, "it moved where no one sees it")
        drawn.window.addSubview(drawn.list)
        drawn.reveal.drew(list: drawn.list.subviews[0])
        await wait(1.2)
        XCTAssertEqual(drawn.list.contentOffset.y, end, accuracy: 1)
    }

    /// A list that has gone keeps nothing of itself, its closures included.
    func testAListThatHasGoneLetsGoOfItsScroll() async {
        final class Seen { weak var reveal: KozmosPOIResultListReveal? }
        struct Peek: View {
            @Environment(\.kozmosPOIResultListReveal) private var reveal
            let seen: Seen
            var body: some View { Text("Notice").onAppear { seen.reveal = reveal } }
        }
        let seen = Seen()
        let results = (0..<4).map { KozmosPOIResultListItem(poi: .init(id: "\($0)", name: "Pod \($0)"), result: .init(poiId: "\($0)", resultIndex: $0 + 1)) }
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 300, height: 500))
        window.rootViewController = UIHostingController(rootView: ScrollView {
            KozmosPOIResultList(items: [.group(.init(id: "g", items: results, defaultExpanded: true))], resultCountLabel: "4 results", selectedPoiId: "3",
                                onSelect: { _ in }, scrollSelectedIntoView: true, header: { Peek(seen: seen) })
        })
        window.isHidden = false
        await wait(0.6)
        XCTAssertNotNil(seen.reveal)
        window.rootViewController = UIViewController()
        await wait(0.6)
        XCTAssertNil(seen.reveal)
        window.isHidden = true
    }

    func testAFingerThatComesDownOnTheWayEndsIt() async throws {
        let drawn = Drawn()
        defer { drawn.window.isHidden = true }
        let watch = drawn.list.observe(\.contentOffset) { list, _ in MainActor.assumeIsolated { if list.contentOffset.y > 40 { drawn.list.held = true } } }
        drawn.select()
        await wait(0.8)
        watch.invalidate()
        let there = drawn.list.contentOffset.y
        XCTAssertGreaterThan(there, 40)
        XCTAssertLessThan(there, end - 1)
        drawn.list.held = false
        await wait(0.8)
        XCTAssertEqual(drawn.list.contentOffset.y, there, accuracy: 0.5, "it went on once the finger was gone")
    }
}

@MainActor
private final class ListScene: ObservableObject {
    @Published var results: Int
    @Published var selected: String?
    @Published var scrolls: Bool?
    @Published var open = false
    @Published var height: CGFloat = 500
    let actions: Bool
    let reduceMotion: Bool
    var group: (at: Int, of: Int)?
    var isInAPage = false
    var isInAShell = false

    init(results: Int, scrolls: Bool? = true, actions: Bool = false, reduceMotion: Bool = true) {
        self.results = results
        self.scrolls = scrolls
        self.actions = actions
        self.reduceMotion = reduceMotion
    }

    var entries: [KozmosPOIResultListEntry] {
        (0..<results).map { index in
            guard let group, group.at == index else { return .result(result("\(index)", actions: actions)) }
            return .group(.init(id: "group", items: (0..<group.of).map { result("m\($0)") }, expanded: open))
        }
    }
}

private struct ListSceneView: View {
    @ObservedObject var scene: ListScene
    @State private var detent = KozmosMapPanelDetent.medium

    @ViewBuilder private var results: some View {
        if let scrolls = scene.scrolls {
            KozmosPOIResultList(items: scene.entries, resultCountLabel: "", selectedPoiId: scene.selected, onSelect: { _ in }, scrollSelectedIntoView: scrolls)
        } else {
            KozmosPOIResultList(items: scene.entries, resultCountLabel: "", selectedPoiId: scene.selected, onSelect: { _ in })
        }
    }

    var body: some View {
        Group {
            if scene.isInAShell {
                KozmosAdaptiveMapShell(panelDetent: $detent, map: { Color.gray }, panel: { KozmosPanelScrollView { results } })
            } else if scene.isInAPage {
                ScrollView {
                    VStack {
                        ScrollView { results }.frame(height: 500)
                        Color.gray.frame(height: 900)
                    }
                }
            } else {
                ScrollView { results }.frame(height: scene.height).frame(maxHeight: .infinity, alignment: .top)
            }
        }
        .frame(width: 390)
        .environment(\._accessibilityReduceMotion, scene.reduceMotion)
    }
}

@MainActor
private final class ListHost {
    let window: UIWindow
    let scene: ListScene
    private(set) var page: UIScrollView!
    /// What the list scrolls in.
    private(set) var list: UIScrollView!

    init(_ scene: ListScene) async {
        self.scene = scene
        window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 700))
        let controller = UIHostingController(rootView: ListSceneView(scene: scene))
        controller._disableSafeArea = true
        window.rootViewController = controller
        window.makeKeyAndVisible()
        await settle()
        let all = scrollViews(window)
        page = all.first
        list = scene.isInAPage ? all.dropFirst().first : all.first
    }

    func close() { window.isHidden = true }

    private func scrollViews(_ view: UIView) -> [UIScrollView] {
        view.subviews.flatMap { (($0 as? UIScrollView).map { [$0] } ?? []) + scrollViews($0) }
    }

    private func height<V: View>(_ view: V) -> CGFloat {
        UIHostingController(rootView: view.environment(\._accessibilityReduceMotion, true)).sizeThatFits(in: CGSize(width: list.bounds.width, height: 9000)).height
    }

    /// How tall a result is: they are alike, but for the one selected.
    private lazy var closed = height(card(selected: false))
    private lazy var chosen = height(card(selected: true))
    private func card(selected: Bool) -> some View {
        let item = result("0", actions: scene.actions)
        return KozmosPOIResultCard(poi: item.poi, result: item.result.selecting(selected ? "0" : "none"), onSelect: { _ in })
    }

    /// Where a row stands, from the top of what the list shows: by the heights
    /// of those over it, each 12 from the next, and never by what the list
    /// itself measured.
    func row(_ id: String) -> CGRect {
        CGRect(x: 0, y: CGFloat(Int(id)!) * (closed + 12) - list.contentOffset.y - list.adjustedContentInset.top,
               width: list.bounds.width, height: scene.selected == id ? chosen : closed)
    }

    /// The selected result as SwiftUI placed it, where a taller one over it has
    /// the lazy stack guess at the rest.
    func drawn(_ id: String) throws -> CGRect {
        func places(_ view: UIView) -> [UIView] { view.subviews.flatMap { [$0] + places($0) } }
        let place = try XCTUnwrap(places(list).first { "\(type(of: $0))" == "Place" && abs($0.bounds.height - row(id).height) < 0.5 })
        return place.convert(place.bounds, to: list).offsetBy(dx: 0, dy: -list.contentOffset.y - list.adjustedContentInset.top)
    }

    /// The group, folded or, open, what its members scroll in and Hide.
    func group() throws -> CGRect {
        let at = try XCTUnwrap(scene.group)
        var box = row("\(at.at)")
        guard scene.open else {
            box.size.height = height(KozmosPOIResultGroup(items: (0..<at.of).map { result("m\($0)") }, onSelect: { _ in }))
            return box
        }
        let members = try XCTUnwrap(self.members)
        let inside = members.convert(members.bounds, to: list).offsetBy(dx: 0, dy: -list.contentOffset.y)
        XCTAssertEqual(inside.minY - 1, box.minY, accuracy: 1)
        box.size.height = inside.height + 45 + 2
        return box
    }

    private var members: UIScrollView? { scrollViews(list).first }

    /// A member of the open group, from the top of what the list shows.
    func member(_ index: Int) throws -> CGRect {
        let members = try XCTUnwrap(self.members), count = CGFloat(try XCTUnwrap(scene.group).of)
        let each = members.contentSize.height / count
        return members.convert(CGRect(x: 0, y: CGFloat(index) * each, width: 10, height: each), to: list).offsetBy(dx: 0, dy: -list.contentOffset.y)
    }

    /// Until the list has been still for a quarter of a second.
    func settle() async {
        try? await Task.sleep(nanoseconds: 150_000_000)
        var last = CGPoint(x: -1, y: -1), still = 0
        for _ in 0..<200 where still < 12 {
            try? await Task.sleep(nanoseconds: 20_000_000)
            let now = list?.contentOffset ?? .zero
            still = now == last ? still + 1 : 0
            last = now
        }
    }
}
#endif
