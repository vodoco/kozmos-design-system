import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// What moves while a group opens or closes: apart from the group's own
/// state, so a frame of it redraws the height and the chevron, not a group
/// of 250.
@MainActor
final class KozmosPOIResultGroupMovement: ObservableObject {
    /// How tall its members are drawn. Nil: as tall as they are.
    @Published fileprivate(set) var height: CGFloat?
    /// The chevron's turn: 0 closed, 1 open.
    @Published fileprivate(set) var turn: Double

    init(turn: Double) { self.turn = turn }
}

/// How a group opens, scrolls inside itself and closes (decision 293), as
/// React's `recipes/poi-result-scroll.ts`.
///
/// Open, it is at most as tall as what its list scrolls in shows, so its
/// members scroll between its top and its Hide. A group that needs less takes
/// less. Where one whole member and Hide do not fit together (enlarged words,
/// a phone on its side), and where nothing scrolls the list, it is as tall as
/// it needs.
///
/// It opens and closes on `KozmosMotion.standard`'s curve and time, its height
/// and the list's move to it as one: an animation of SwiftUI's and one of
/// UIKit's would each keep their own time, so both are set here, frame by
/// frame. Only a change of `open` moves it. Its first drawing, and a change of
/// the room it has, are at once.
///
/// UIKit's scroll views answer what SwiftUI on iOS 16 does not ask: which one
/// the group is in, how much of it shows, and where it is. On a Mac there is
/// none to ask, and a group opens in full, at once.
@MainActor
final class KozmosPOIResultGroupScroll: ObservableObject {
    /// The height of the box its members scroll in. Nil: they do not.
    @Published private(set) var box: CGFloat?
    /// Whether there is more in that box than it shows.
    @Published private(set) var scrolls = false
    /// Whether every member is drawn: until it has closed, too.
    @Published private(set) var unfolded: Bool
    let movement: KozmosPOIResultGroupMovement

    private var open: Bool
    private var foldable = true
    /// The heights as they were last laid out: its first member, the members
    /// it shows closed, all of them, and Hide with the line above it and the
    /// group's own edge, which is round both.
    private var first: CGFloat = 0
    private var kept: CGFloat = 0
    private var natural: CGFloat = 0
    private var foot: CGFloat = 0

    init(open: Bool) {
        self.open = open
        unfolded = open
        movement = KozmosPOIResultGroupMovement(turn: open ? 1 : 0)
    }

    enum Part { case first, kept, all, foot }

    /// The group's edge: what it holds is inside it.
    static let edge: CGFloat = 1

    func measured(_ part: Part, _ height: CGFloat) {
        switch part {
        case .first: first = height
        case .kept: kept = height
        case .all: natural = height
        case .foot: foot = height + 2 * Self.edge
        }
        resized()
    }

    #if canImport(UIKit)
    /// The group's own view, to find what it scrolls in and where it is.
    private weak var group: UIView?
    /// What its list scrolls in.
    private weak var list: UIScrollView?
    /// What its members scroll in.
    private(set) weak var members: UIScrollView?
    /// The most the shell's panel can show, where it is fitted to its content.
    private var panel: KozmosPanelRoom?
    /// Whether its list is in the shell's panel, and the room it last had
    /// there with the first member and Hide it was for.
    private var inPanel = false
    private var fitted: (room: CGFloat, first: CGFloat, foot: CGFloat)?
    private var watching: [NSKeyValueObservation] = []
    private var walk: Walk?
    private var link: CADisplayLink?
    /// Waits for it to be sized and still.
    private var still: (() -> Void)?

    /// One opening or closing, from what is drawn now.
    private struct Walk {
        let from: CGFloat
        let turn: Double
        let reduceMotion: Bool
        /// Where the list is, and where this last put it.
        let start: CGFloat
        var left: CGFloat
        /// False once the product, or a finger, has moved the list.
        var mine = true
        var to: CGFloat?
        var end: CGFloat = 0
        var began: CFTimeInterval?
    }

    func placed(group view: UIView, panel: KozmosPanelRoom?) {
        group = view
        self.panel = panel
        let found = Self.scroller(of: view)
        guard found !== list else { return resized() }
        list = found
        watching = found.map { list in
            // SwiftUI sizes it by its layer, which its own bounds do not say.
            [list.layer.observe(\.bounds) { [weak self] _, _ in Self.next { self?.resized() } },
             list.observe(\.bounds) { [weak self] _, _ in Self.next { self?.resized() } },
             list.observe(\.safeAreaInsets) { [weak self] _, _ in Self.next { self?.resized() } },
             list.observe(\.contentInset) { [weak self] _, _ in Self.next { self?.resized() } }]
        } ?? []
        resized()
    }

    func placed(members view: UIView, in panel: KozmosPanelInnerScrolls?) {
        inPanel = panel != nil
        guard let found = Self.scroller(of: view), found !== members else { return }
        members = found
        panel?.add(found)
    }

    /// The nearest view that scrolls round `view`.
    static func scroller(of view: UIView) -> UIScrollView? {
        var above = view.superview
        while let candidate = above {
            if let found = candidate as? UIScrollView { return found }
            above = candidate.superview
        }
        return nil
    }

    /// A scroll view can say it has changed while SwiftUI lays it out, when
    /// nothing may be published.
    private nonisolated static func next(_ body: @escaping @MainActor () -> Void) {
        DispatchQueue.main.async { MainActor.assumeIsolated(body) }
    }

    /// How much of the list shows: inside its insets, the sheet's bottom safe
    /// area among them. A side panel grows with what it holds, up to its cap.
    private var view: CGFloat? {
        guard let list else { return nil }
        let insets = list.adjustedContentInset
        return max(list.bounds.height, panel?.most ?? 0) - insets.top - insets.bottom
    }

    /// The room its members have above Hide, or nil where one whole member and
    /// Hide do not fit.
    private var room: CGFloat? {
        guard foldable, let view else { return nil }
        let room = (view - foot).rounded(.down)
        guard first > 0 else { return nil }
        if first <= room {
            fitted = (room, first, foot)
            return room
        }
        // A sheet folded away shows neither, for a while: the group stays as it
        // was, its members where they were scrolled to.
        if inPanel, let fitted, fitted.first == first, fitted.foot == foot { return fitted.room }
        return nil
    }

    /// Sizes an open group to the room there is.
    private func fit() {
        if let room {
            let height = natural > 0 ? min(natural, room) : room
            set(box: height, scrolls: natural > room)
        } else {
            set(box: nil, scrolls: false)
        }
        if movement.height != nil { movement.height = nil }
    }

    private func set(box: CGFloat?, scrolls: Bool) {
        if self.box != box { self.box = box }
        if self.scrolls != scrolls { self.scrolls = scrolls }
    }

    private func resized() {
        guard walk == nil, open, unfolded else { return }
        fit()
    }

    /// Follows a drawing that changed whether it is open, or whether it has
    /// members to fold away.
    func draw(open next: Bool, foldable: Bool, reduceMotion: Bool) {
        self.foldable = foldable
        guard next != open else { return resized() }
        open = next
        // As tall as it is drawn now, part of the way or not.
        let from = movement.height ?? box ?? (next ? kept : natural)
        if next, !unfolded { unfolded = true }
        guard foldable, group?.window != nil else {
            finish()
            return
        }
        if next, walk == nil {
            // Drawn to be measured: the rows that fill it, and no more.
            set(box: room, scrolls: false)
        } else if !next {
            members?.setContentOffset(CGPoint(x: 0, y: -(members?.adjustedContentInset.top ?? 0)), animated: false)
        }
        movement.height = from
        let at = list?.contentOffset.y ?? 0
        walk = Walk(from: from, turn: movement.turn, reduceMotion: reduceMotion, start: at, left: at)
        if link == nil {
            let link = CADisplayLink(target: Frames(self), selector: #selector(Frames.frame(_:)))
            link.add(to: .main, forMode: .common)
            self.link = link
        }
    }

    /// Holds the group weakly: a display link keeps its target.
    private final class Frames: NSObject {
        private weak var scroll: KozmosPOIResultGroupScroll?
        init(_ scroll: KozmosPOIResultGroupScroll) { self.scroll = scroll }

        @objc func frame(_ link: CADisplayLink) {
            guard let scroll else { return link.invalidate() }
            MainActor.assumeIsolated { scroll.step(link.targetTimestamp) }
        }
    }

    private func step(_ now: CFTimeInterval) {
        guard var walk else { return finish() }
        guard let to = walk.to else {
            // Laid out as it will be: both ends are measured, then walked
            // between.
            guard !open || natural > 0 else { return }
            let to = open ? min(natural, room ?? .infinity) : kept
            if open { set(box: room.map { min(natural, $0) }, scrolls: natural > (room ?? .infinity)) }
            walk.to = to
            walk.end = end(for: to)
            self.walk = walk
            if walk.reduceMotion || (abs(to - walk.from) < 1 && abs(walk.end - walk.start) < 1) { land() }
            return
        }
        let began = walk.began ?? now
        walk.began = began
        let progress = min(1, (now - began) / KozmosMotion.semanticsMotionDurationStandard)
        self.walk = walk
        if progress == 1 { return land() }
        let eased = KozmosMotion.semanticsMotionEasingStandard.value(at: progress)
        movement.height = walk.from + (to - walk.from) * eased
        movement.turn = walk.turn + ((open ? 1 : 0) - walk.turn) * eased
        moveList(to: walk.start + (walk.end - walk.start) * eased)
    }

    /// Where the list is to be with the members `height` tall: the group's top
    /// at the top of the list opened, and the closed group in view. As far as
    /// the list will scroll, and no further.
    private func end(for height: CGFloat) -> CGFloat {
        guard let list, let group, let view else { return 0 }
        let insets = list.adjustedContentInset
        let box = group.convert(group.bounds, to: list)
        let top = list.contentOffset.y + insets.top
        let tall = height + foot
        var end = top
        if open {
            // One the room cannot hold stays where it is.
            if tall <= view + 1 { end = box.minY }
        } else if box.minY < top + 1 {
            end = box.minY
        } else if box.minY + tall > top + view {
            end = min(box.minY, box.minY + tall - view)
        }
        let content = list.contentSize.height + tall - box.height
        return min(max(0, end), max(0, content - view)) - insets.top
    }

    private func moveList(to offset: CGFloat) {
        guard let left = walk?.left, walk?.mine == true, let list else { return }
        // It goes no further than what it holds yet, which grows with this.
        let insets = list.adjustedContentInset
        let most = max(-insets.top, list.contentSize.height + insets.bottom - list.bounds.height)
        let at = list.contentOffset.y
        // The list is the product's, and a finger's.
        guard !list.isDragging, !list.isDecelerating, abs(at - left) < 1 || (at < left && abs(at - most) < 1) else {
            walk?.mine = false
            return
        }
        list.contentOffset.y = offset
        walk?.left = offset
    }

    /// The end: its last height, and what follows.
    private func land() {
        moveList(to: walk?.end ?? 0)
        finish()
    }

    private func finish() {
        link?.invalidate()
        link = nil
        walk = nil
        movement.turn = open ? 1 : 0
        if open {
            fit()
        } else {
            unfolded = false
            set(box: nil, scrolls: false)
            movement.height = nil
        }
        let still = still
        self.still = nil
        still?()
    }

    /// On its way from open to closed, or back.
    var isMoving: Bool { walk != nil }

    /// Brings a member into view in the group, by `inside`, and the group in
    /// its list, by the least distance. While it opens or closes, that waits.
    func reveal(isKept: Bool, reduceMotion: Bool, inside: @escaping () -> Void) {
        guard walk == nil else {
            still = { [weak self] in self?.reveal(isKept: isKept, reduceMotion: reduceMotion, inside: inside) }
            return
        }
        guard open || isKept else { return }
        if scrolls { inside() }
        guard let list, let group, let view else { return }
        let insets = list.adjustedContentInset
        let box = group.convert(group.bounds, to: list)
        let top = list.contentOffset.y + insets.top
        // One taller than the list shows is the list's own to scroll.
        guard box.height <= view + 1 else { return }
        let end = box.minY < top ? box.minY : max(top, box.maxY - view)
        guard abs(end - top) >= 1 else { return }
        list.setContentOffset(CGPoint(x: list.contentOffset.x, y: end - insets.top), animated: !reduceMotion)
    }
    #else
    private func resized() {}

    func draw(open next: Bool, foldable: Bool, reduceMotion: Bool) {
        self.foldable = foldable
        open = next
        unfolded = next
        movement.turn = next ? 1 : 0
    }

    func reveal(isKept: Bool, reduceMotion: Bool, inside: @escaping () -> Void) {}
    #endif
}

extension KozmosCubicBezierToken {
    /// The curve's height at `time`, both from 0 to 1, for what is moved frame
    /// by frame.
    func value(at time: Double) -> Double {
        func along(_ a: CGFloat, _ b: CGFloat, _ t: Double) -> Double {
            let rest = 1 - t
            return 3 * rest * rest * t * Double(a) + 3 * rest * t * t * Double(b) + t * t * t
        }
        guard time > 0 else { return 0 }
        guard time < 1 else { return 1 }
        // Its x only ever grows, so halving finds the point.
        var low = 0.0, high = 1.0
        for _ in 0..<24 {
            let middle = (low + high) / 2
            if along(x1, x2, middle) < time { low = middle } else { high = middle }
        }
        return along(y1, y2, (low + high) / 2)
    }
}

/// The members, as tall as the movement draws them.
struct KozmosPOIResultGroupHeight: ViewModifier {
    @ObservedObject var movement: KozmosPOIResultGroupMovement

    func body(content: Content) -> some View {
        content
            .frame(height: movement.height, alignment: .top)
            .clipped()
    }
}

/// Show's chevron, turned over while the group is open.
struct KozmosPOIResultGroupChevron: View {
    @ObservedObject var movement: KozmosPOIResultGroupMovement

    var body: some View {
        KozmosPartMark("chevron-down", size: 16, growsWith: .subheadline)
            .rotationEffect(.degrees(180 * movement.turn))
    }
}

extension View {
    /// Says this part's height, as it is drawn and as it changes.
    func kozmosGroupPart(_ part: KozmosPOIResultGroupScroll.Part, of scroll: KozmosPOIResultGroupScroll) -> some View {
        background(GeometryReader { proxy in
            Color.clear
                .onAppear { scroll.measured(part, proxy.size.height) }
                .onChange(of: proxy.size.height) { scroll.measured(part, $0) }
        })
    }

    /// Finds the scroll view the group is in.
    @ViewBuilder func kozmosGroupPlace(_ scroll: KozmosPOIResultGroupScroll) -> some View {
        #if canImport(UIKit)
        background(KozmosPOIResultGroupPlace { view, environment in
            scroll.placed(group: view, panel: environment.kozmosPanelRoom)
        })
        #else
        self
        #endif
    }

    /// Finds the scroll view the group's members are in.
    @ViewBuilder func kozmosGroupMembersPlace(_ scroll: KozmosPOIResultGroupScroll) -> some View {
        #if canImport(UIKit)
        background(KozmosPOIResultGroupPlace { view, environment in
            scroll.placed(members: view, in: environment.kozmosPanelInnerScrolls)
        })
        #else
        self
        #endif
    }
}

#if canImport(UIKit)
/// A view of UIKit's, to say where in its views a part of SwiftUI's is.
struct KozmosPOIResultGroupPlace: UIViewRepresentable {
    let placed: @MainActor (UIView, EnvironmentValues) -> Void

    final class Place: UIView {
        var placed: ((UIView) -> Void)?

        override func didMoveToWindow() {
            super.didMoveToWindow()
            guard window != nil else { return }
            // Once SwiftUI has finished with this drawing.
            DispatchQueue.main.async { [weak self] in
                guard let self, self.window != nil else { return }
                self.placed?(self)
            }
        }
    }

    func makeUIView(context: Context) -> Place {
        let view = Place()
        view.isUserInteractionEnabled = false
        view.accessibilityElementsHidden = true
        view.backgroundColor = .clear
        return view
    }

    func updateUIView(_ view: Place, context: Context) {
        let environment = context.environment
        view.placed = { placed($0, environment) }
    }
}
#endif
