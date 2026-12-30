import SwiftUI
import XCTest
@testable import Kozmos

/// The standard curve, moved frame by frame, is the token's.
final class KozmosMotionCurveTests: XCTestCase {
    func testTheStandardCurveStartsEndsAndEasesBothWays() {
        let curve = KozmosMotion.semanticsMotionEasingStandard
        XCTAssertEqual(curve.value(at: -1), 0)
        XCTAssertEqual(curve.value(at: 0), 0)
        XCTAssertEqual(curve.value(at: 1), 1)
        XCTAssertEqual(curve.value(at: 2), 1)
        // cubic-bezier(0.4, 0, 0.2, 1), as a browser draws it.
        XCTAssertEqual(curve.value(at: 0.25), 0.2366, accuracy: 0.002)
        XCTAssertEqual(curve.value(at: 0.5), 0.7756, accuracy: 0.002)
        XCTAssertEqual(curve.value(at: 0.75), 0.9594, accuracy: 0.002)
    }
}

/// What a panel fitted to its content can show, as its layout says it.
final class KozmosPanelRoomTests: XCTestCase {
    /// SwiftUI's `Layout` promises no thread: a room written off the main one
    /// is taken, and ends nothing.
    func testTheRoomIsTakenFromALayoutOffTheMainThread() async {
        let room = KozmosPanelRoom()
        let wasMain = await withCheckedContinuation { done in
            Thread.detachNewThread {
                room.offer(420)
                // Only a room with an end is one to fill.
                room.offer(nil)
                room.offer(.infinity)
                done.resume(returning: Thread.isMainThread)
            }
        }
        XCTAssertFalse(wasMain)
        XCTAssertEqual(room.most, 420)
    }
}

#if os(iOS)
import UIKit

/// An open group scrolls inside itself (decision 293), measured in a list that
/// scrolls: its height, the list's place and its members', frame by frame.
@MainActor
final class KozmosPOIResultGroupScrollTests: XCTestCase {
    /// Opened, it is as tall as the list shows: its top at the list's, Hide at
    /// its foot, and its members scroll between them. The others wait below.
    func testAnOpenGroupFillsWhatItsListShowsAndScrollsInside() async throws {
        let scene = Scene([12, 250, 12], reduceMotion: true)
        let host = await Host(scene)
        defer { host.close() }
        let closed = host.group(1)
        XCTAssertGreaterThan(closed.minY, 100)
        scene.open = [1]
        await host.settle()
        XCTAssertEqual(host.group(1).minY, 0, accuracy: 1, "its top is at the list's")
        XCTAssertEqual(host.group(1).height, 700, accuracy: 1.5, "it is as tall as the list shows")
        let members = try XCTUnwrap(host.members(1))
        XCTAssertGreaterThan(members.contentSize.height, 700 * 10)
        members.contentOffset.y = 900
        await host.settle()
        XCTAssertEqual(host.group(1).minY, 0, accuracy: 1, "scrolling its members moves neither it nor its list")
        XCTAssertEqual(members.contentOffset.y, 900, accuracy: 1)

        scene.open = []
        await host.settle()
        XCTAssertEqual(host.group(1).height, closed.height, accuracy: 1, "closed as it was")
        XCTAssertGreaterThanOrEqual(host.group(1).minY, -1)
        XCTAssertLessThan(host.group(2).maxY, 701, "the group below is in view")
        scene.open = [1]
        await host.settle()
        XCTAssertEqual(try XCTUnwrap(host.members(1)).contentOffset.y, 0, accuracy: 1, "from its first member again")
    }

    /// One that needs less takes less, and does not scroll.
    func testAGroupThatNeedsLessTakesLess() async throws {
        let scene = Scene([3, 3, 3], reduceMotion: true)
        let host = await Host(scene)
        defer { host.close() }
        let row = host.group(0).height
        scene.open = [0]
        await host.settle()
        XCTAssertGreaterThan(host.group(0).height, row * 1.8)
        XCTAssertLessThan(host.group(0).height, 420)
        let members = try XCTUnwrap(host.members(0))
        XCTAssertFalse(members.isScrollEnabled)
        XCTAssertEqual(members.bounds.height, members.contentSize.height, accuracy: 1)
    }

    /// Where one whole member and Hide do not fit, it opens in full and the
    /// list alone scrolls; and it is sized again as soon as they do.
    func testWhereNoMemberFitsItOpensInFullAndFollowsTheListsSize() async throws {
        let scene = Scene([12, 12], reduceMotion: true)
        scene.height = 110
        let host = await Host(scene)
        defer { host.close() }
        scene.open = [0]
        await host.settle()
        XCTAssertGreaterThan(host.group(0).height, 12 * 60)
        XCTAssertNil(host.members(0))
        scene.height = 500
        await host.settle()
        XCTAssertEqual(host.group(0).height, 500, accuracy: 1.5)
        scene.height = 640
        await host.settle()
        XCTAssertEqual(host.group(0).height, 640, accuracy: 1.5)
        scene.height = 110
        await host.settle()
        XCTAssertGreaterThan(host.group(0).height, 12 * 60)
    }

    /// The shell's sheet folded away shows no whole member: its open group
    /// keeps its members where they were, for when the sheet is up again.
    func testAFoldedSheetKeepsItsGroupsPlace() async throws {
        let scene = Scene([250, 12], reduceMotion: true)
        let host = await Host(scene, inner: KozmosPanelInnerScrolls())
        defer { host.close() }
        scene.open = [0]
        await host.settle()
        let members = try XCTUnwrap(host.members(0))
        members.contentOffset.y = 900
        for height in [400, 200, 90, 40] as [CGFloat] {
            scene.height = height
            await host.settle()
        }
        XCTAssertLessThan(host.group(0).height, 210, "a sheet folded away unfolded the group")
        scene.height = 700
        await host.settle()
        XCTAssertEqual(host.group(0).height, 700, accuracy: 1.5)
        XCTAssertEqual(try XCTUnwrap(host.members(0)).contentOffset.y, 900, accuracy: 1)
    }

    /// Until `done`, or for 5 s: a runner may be slow, and what follows says
    /// what was not.
    private func eventually(_ done: () -> Bool) async {
        for _ in 0..<100 where !done() { try? await Task.sleep(nanoseconds: 50_000_000) }
    }

    /// Its height and the list's move to it are one movement on the standard
    /// curve, both ways; closing keeps its members drawn until it ends.
    func testItOpensAndClosesInOneMovement() async throws {
        // A list that scrolls already, so it can follow from the first frame.
        let scene = Scene([12, 250, 12, 12, 12, 12, 12], reduceMotion: false)
        let host = await Host(scene)
        defer { host.close() }
        for opening in [true, false] {
            let before = host.group(1)
            let frames = await host.watch(1) { scene.open = opening ? [1] : [] }
            let after = host.group(1)
            let way = "\(opening ? "opening" : "closing") from \(before) to \(after)"
            XCTAssertGreaterThan(abs(after.height - before.height), 400, way)
            let moving = frames.filter { abs($0.height - before.height) > 1 && abs($0.height - after.height) > 1 }
            XCTAssertGreaterThanOrEqual(moving.count, 4, "\(way): \(frames.count) frames, \(moving.count) on the way")
            for (a, b) in zip(moving, moving.dropFirst()) {
                XCTAssertGreaterThanOrEqual((b.height - a.height) * (opening ? 1 : -1), -0.5, "\(way): it only ever goes on")
            }
            guard opening else { continue }
            // The list has come as far as the height has, on every frame.
            for frame in moving {
                let grown = (frame.height - before.height) / (after.height - before.height)
                let come = (before.minY - frame.minY) / (before.minY - after.minY)
                XCTAssertEqual(grown, come, accuracy: 0.04, "\(way): the height is \(grown) of the way and the list \(come)")
            }
        }
    }

    /// The last group of a list that did not scroll: the list follows as soon
    /// as there is anything to scroll, and the group ends in view.
    func testTheLastGroupOfAShortListEndsInView() async throws {
        let scene = Scene([12, 12, 250], reduceMotion: false)
        let host = await Host(scene)
        defer { host.close() }
        let closed = host.group(2)
        let frames = await host.watch(2) { scene.open = [2] }
        XCTAssertGreaterThanOrEqual(frames.filter { $0.height > closed.height + 1 && $0.height < 690 }.count, 4)
        XCTAssertEqual(host.group(2).minY, 0, accuracy: 1)
        XCTAssertEqual(host.group(2).height, 700, accuracy: 1.5)
        scene.open = []
        await host.settle()
        XCTAssertEqual(host.group(2), closed)
    }

    /// Under Reduce Motion it is at its end at once.
    func testReduceMotionJumps() async {
        let scene = Scene([12, 250, 12], reduceMotion: true)
        let host = await Host(scene)
        defer { host.close() }
        for open in [[1], []] as [Set<Int>] {
            let before = host.group(1)
            let frames = await host.watch(1) { scene.open = open }
            let after = host.group(1)
            XCTAssertGreaterThan(abs(after.height - before.height), 400)
            let moving = frames.filter { abs($0.height - before.height) > 1 && abs($0.height - after.height) > 1 }
            XCTAssertEqual(moving.map(\.height), [], "drawn on the way")
        }
    }

    /// Pressed again on its way, it turns back from where it is.
    func testPressedAgainItTurnsBackFromWhereItIs() async throws {
        let scene = Scene([12, 250, 12], reduceMotion: false)
        let host = await Host(scene)
        defer { host.close() }
        let closed = host.group(1)
        var turned: CGFloat?
        let frames = await host.watch(1, each: { frame in
            if turned == nil, frame.height > closed.height + 150 { turned = frame.height; scene.open = [] }
        }) { scene.open = [1] }
        let peak = try XCTUnwrap(frames.map(\.height).max())
        XCTAssertLessThan(peak, try XCTUnwrap(turned) + 160, "it went on to its end first")
        XCTAssertEqual(host.group(1).height, closed.height, accuracy: 1)
        let falling = frames.drop { $0.height < peak }.map(\.height)
        for (a, b) in zip(falling, falling.dropFirst()) { XCTAssertLessThan(a - b, 260, "it jumped from \(a) to \(b)") }
    }

    /// A product that scrolls the list on the way has it where it put it, and
    /// the group still opens in full.
    func testAProductThatScrollsTheListWins() async throws {
        let scene = Scene([12, 250, 12, 12, 12, 12, 12, 12], reduceMotion: false)
        let host = await Host(scene)
        defer { host.close() }
        let closed = host.group(1)
        var did = false
        _ = await host.watch(1, each: { frame in
            if !did, frame.height > closed.height + 60 { did = true; host.list.contentOffset.y = 20 }
        }) { scene.open = [1] }
        XCTAssertTrue(did)
        XCTAssertEqual(host.list.contentOffset.y, 20, accuracy: 1)
        XCTAssertEqual(host.group(1).height, 700, accuracy: 1.5)
    }

    /// A member newly selected comes into view in its group, and the group in
    /// its list.
    func testASelectedMemberComesIntoViewInItsGroupAndTheGroupInItsList() async throws {
        let scene = Scene([12, 250, 12, 12, 12, 12, 12, 12], reduceMotion: true)
        let host = await Host(scene)
        defer { host.close() }
        scene.open = [1]
        await host.settle()
        host.list.contentOffset.y = 0
        await host.settle()
        XCTAssertGreaterThan(host.group(1).minY, 50)
        scene.selected = "1-120"
        await host.settle()
        XCTAssertEqual(host.group(1).minY, 0, accuracy: 1)
        let members = try XCTUnwrap(host.members(1))
        XCTAssertGreaterThan(members.contentOffset.y, 60 * 100)
        let row = try XCTUnwrap(scene.rows["1-120"])
        XCTAssertGreaterThanOrEqual(row.minY, -1)
        XCTAssertLessThanOrEqual(row.maxY, 700)
    }

    /// VoiceOver folds it from any member, by an action with Hide's own words;
    /// a closed group's member has none. In no list: a unit test is given no
    /// tree of what a scroll view holds.
    func testEveryMemberOfAnOpenGroupTakesHideAsAnAction() async throws {
        for tagged in [false, true] {
            let items = (0..<6).map { index in
                KozmosPOIResultListItem(poi: KozmosPOIPresentation(id: "\(index)", name: "Phone Pod \(index)"),
                                        result: KozmosPOIResultPresentation(poiId: "\(index)", resultIndex: index + 1, nameLanguage: tagged ? "ja" : nil))
            }
            var changes: [Bool] = []
            let group = KozmosPOIResultGroup(items: items, onExpandedChange: { changes.append($0) }, hideLabel: "Einklappen", onSelect: { _ in })
            try await inspectAccessibility(group, size: CGSize(width: 390, height: 700)) { window in
                @MainActor func members() -> [NSObject] { accessibilityElements(window).filter { $0.accessibilityLabel?.hasPrefix("Phone Pod") == true } }
                @MainActor func hides() -> [UIAccessibilityCustomAction] { members().flatMap { $0.accessibilityCustomActions ?? [] }.filter { $0.name == "Einklappen" } }
                await eventually { members().count == 1 }
                XCTAssertEqual(members().count, 1, describeAccessibility(window))
                XCTAssertEqual(hides().count, 0)
                let show = try accessibilityElement(named: "Show 5 more", in: window)
                XCTAssertTrue(show.accessibilityActivate())
                await eventually { hides().count == 6 }
                XCTAssertEqual(hides().count, 6, "tagged \(tagged):\n\(describeAccessibility(window))")
                let fourth = try XCTUnwrap(hides().dropFirst(3).first)
                if let handler = fourth.actionHandler {
                    XCTAssertTrue(handler(fourth))
                } else {
                    _ = (fourth.target as? NSObject)?.perform(fourth.selector, with: fourth)
                }
                await eventually { members().count == 1 }
                XCTAssertEqual(members().count, 1)
                XCTAssertEqual(changes, [true, false])
            }
        }
    }

    /// The shell asks what scrolls inside its list, by where a drag starts.
    func testTheShellReadsHowFarTheGroupUnderADragHasScrolled() async throws {
        let scene = Scene([12, 250, 12, 12, 12], reduceMotion: true)
        let inner = KozmosPanelInnerScrolls()
        let host = await Host(scene, inner: inner)
        defer { host.close() }
        scene.open = [1]
        await host.settle()
        inner.sheet = host.window
        XCTAssertEqual(inner.offset(at: CGPoint(x: 100, y: 300)), 0)
        try XCTUnwrap(host.members(1)).contentOffset.y = 400
        XCTAssertEqual(inner.offset(at: CGPoint(x: 100, y: 300)), 400, accuracy: 1)
        // On Hide, and on what is around it, there is none.
        XCTAssertEqual(inner.offset(at: CGPoint(x: 100, y: 690)), 0)
        host.list.contentOffset.y = 0
        await host.settle()
        XCTAssertEqual(inner.offset(at: CGPoint(x: 100, y: 20)), 0)
    }

    /// Beside the map the panel is as tall as what it holds: an open group
    /// fills all it can be, not what it was.
    func testInAPanelFittedToItsContentItFillsTheMostThatCanShow() async throws {
        let scene = Scene([30], reduceMotion: true)
        scene.fitted = true
        let host = await Host(scene)
        defer { host.close() }
        XCTAssertLessThan(host.list.bounds.height, 250)
        scene.open = [0]
        await host.settle()
        XCTAssertEqual(host.list.bounds.height, 700, accuracy: 1)
        XCTAssertEqual(host.group(0).height, 700, accuracy: 1.5)
    }
}

/// What a test shows and changes: groups of so many members, in a list.
@MainActor
private final class Scene: ObservableObject {
    let counts: [Int]
    let reduceMotion: Bool
    @Published var open: Set<Int> = []
    @Published var selected: String?
    @Published var height: CGFloat = 700
    var fitted = false
    /// Where each group and row was last drawn, in the list's view.
    var groups: [Int: CGRect] = [:]
    var rows: [String: CGRect] = [:]

    init(_ counts: [Int], reduceMotion: Bool) {
        self.counts = counts
        self.reduceMotion = reduceMotion
    }

    func items(_ group: Int) -> [KozmosPOIResultListItem] {
        (0..<counts[group]).map { index in
            let id = "\(group)-\(index)"
            return KozmosPOIResultListItem(poi: KozmosPOIPresentation(id: id, name: "Phone Pod \(id)"),
                                           result: KozmosPOIResultPresentation(poiId: id, resultIndex: index + 1))
        }
    }
}

private struct SceneView: View {
    @ObservedObject var scene: Scene
    var inner: KozmosPanelInnerScrolls?

    private var groups: some View {
        VStack(spacing: 12) {
            ForEach(scene.counts.indices, id: \.self) { group in
                KozmosPOIResultGroup(items: scene.items(group), expanded: scene.open.contains(group),
                                     onExpandedChange: { if $0 { scene.open.insert(group) } else { scene.open.remove(group) } },
                                     selectedPoiId: scene.selected, numbered: true, onSelect: { scene.selected = $0 })
                    .background(GeometryReader { proxy in
                        let frame = proxy.frame(in: .named("list"))
                        Color.clear.onAppear { scene.groups[group] = frame }.onChange(of: frame) { scene.groups[group] = $0 }
                    })
            }
        }
    }

    var body: some View {
        Group {
            if scene.fitted {
                KozmosPanelScrollView { groups }.environment(\.kozmosPanelFitsContent, true)
            } else {
                ScrollView { groups }
            }
        }
        .coordinateSpace(name: "list")
        .frame(width: 390, height: scene.height, alignment: .top)
        .frame(maxHeight: .infinity, alignment: .top)
        .environment(\._accessibilityReduceMotion, scene.reduceMotion)
        .environment(\.kozmosPanelInnerScrolls, inner)
    }
}

/// A window of 390 by 700 with a scene in it, and what UIKit drew.
@MainActor
private final class Host {
    let window: UIWindow
    private let scene: Scene
    private(set) var list: UIScrollView!

    init(_ scene: Scene, inner: KozmosPanelInnerScrolls? = nil) async {
        self.scene = scene
        window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 700))
        let controller = UIHostingController(rootView: SceneView(scene: scene, inner: inner))
        controller._disableSafeArea = true
        window.rootViewController = controller
        window.makeKeyAndVisible()
        await settle()
        list = scrollViews(window).first
    }

    func close() { window.isHidden = true }

    private func scrollViews(_ view: UIView) -> [UIScrollView] {
        view.subviews.flatMap { ($0 as? UIScrollView).map { [$0] } ?? [] + scrollViews($0) }
    }

    /// A group as it is drawn, from the top of what the list shows.
    func group(_ index: Int) -> CGRect { scene.groups[index] ?? .null }

    /// What the group's members scroll in, if they do.
    func members(_ index: Int) -> UIScrollView? {
        let box = group(index)
        return scrollViews(list).first { inner in
            let frame = inner.convert(inner.bounds, to: list).offsetBy(dx: 0, dy: -list.contentOffset.y)
            return abs(frame.minY - box.minY) < 1.5 // inside the group's edge
        }
    }

    /// Until nothing has moved for a tenth of a second.
    func settle() async {
        var last: [CGRect] = [], still = 0
        for _ in 0..<150 where still < 6 {
            try? await Task.sleep(nanoseconds: 20_000_000)
            let now = scene.groups.sorted { $0.key < $1.key }.map(\.value)
            still = now == last ? still + 1 : 0
            last = now
        }
        guard let selected = scene.selected, let members = list.flatMap({ scrollViews($0).first }) else { return }
        scene.rows[selected] = accessibilityFrame(of: selected, in: members)
    }

    private func accessibilityFrame(of id: String, in members: UIScrollView) -> CGRect? {
        // Rows are 80 tall and a line apart; the 120th of its group is there.
        let index = CGFloat(Int(id.split(separator: "-")[1])!)
        let height = members.contentSize.height / CGFloat(scene.counts[Int(id.split(separator: "-")[0])!])
        return CGRect(x: 0, y: index * height - members.contentOffset.y, width: 390, height: height)
    }

    /// Every frame a group was drawn in, from `change` until it is still.
    func watch(_ index: Int, each: @escaping (CGRect) -> Void = { _ in }, _ change: () -> Void) async -> [CGRect] {
        let watcher = Watcher { [scene] in
            let frame = scene.groups[index] ?? .null
            each(frame)
            return frame
        }
        change()
        try? await Task.sleep(nanoseconds: 200_000_000)
        await settle()
        return watcher.stop()
    }

    private final class Watcher: NSObject {
        private var frames: [CGRect] = []
        private var link: CADisplayLink?
        private let read: @MainActor () -> CGRect

        init(_ read: @escaping @MainActor () -> CGRect) {
            self.read = read
            super.init()
            link = CADisplayLink(target: self, selector: #selector(frame))
            link?.add(to: .main, forMode: .common)
        }

        @objc private func frame() { frames.append(MainActor.assumeIsolated(read)) }

        func stop() -> [CGRect] {
            link?.invalidate()
            return frames
        }
    }
}
#endif
