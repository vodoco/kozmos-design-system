import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// The result a list is to bring into view (GAP-442).
struct KozmosPOIResultAim: Equatable {
    /// The selected result.
    var poiId: String?
    /// The row that holds it: its own, or its group's. Nil while the list has
    /// no such result.
    var rowId: String?
    /// How far down the list that row is, from 0 to 1.
    var depth = 0.0
    var count = 0
    /// Off, the list leaves scrolling to the product.
    var isOn: Bool
}

/// How a list brings its selected result into view, as React's
/// `scrollSelectedIntoView` (row 70): once for each selection, when the list
/// has its result, by the least distance, with 12 beside it, and only in what
/// the list itself scrolls in.
///
/// It waits while a finger is on the list or the list still moves, and a
/// finger that comes down on the way ends it. It moves on
/// `KozmosMotion.standard`'s curve and time, frame by frame, and reads where
/// the result is on each: a card just selected opens its actions on the way,
/// and rows not drawn before change the length of the list as they are.
@MainActor
final class KozmosPOIResultListReveal: ObservableObject {
    /// Has SwiftUI scroll to a row that is not drawn yet, by its id: a lazy
    /// stack alone knows where that one is.
    var bring: ((String, UnitPoint?) -> Void)?
    /// The selection last brought into view.
    private var revealed: String?
    private var aim = KozmosPOIResultAim(isOn: false)
    private var reduceMotion = false

    func take(_ next: KozmosPOIResultAim, reduceMotion: Bool) {
        aim = next
        self.reduceMotion = reduceMotion
        // Nothing selected, or its result has left the list: one that comes
        // back is brought in again.
        guard let poiId = next.poiId, next.rowId != nil else {
            revealed = nil
            return stop()
        }
        guard next.isOn else { return stop() }
        guard poiId != revealed else { return }
        revealed = poiId
        start()
    }

    #if canImport(UIKit)
    /// Room left beside a result: the gap between two.
    private static let margin: CGFloat = 12

    /// The list's own view, the selected result's, and the view of the group
    /// that holds it, each as it was last drawn.
    private weak var list: UIView?
    private var row: (id: String, view: Weak)?
    private var group: (id: String, view: Weak, scroll: KozmosPOIResultGroupScroll)?
    /// Has SwiftUI scroll to the member in its group, and how far down that it
    /// is, from 0 to 1.
    private var inGroup: (id: String, depth: Double, count: Int, bring: (UnitPoint?) -> Void)?

    private struct Weak { weak var view: UIView? }

    private enum Stage { case waits, moves, rests }
    private var stage = Stage.waits
    private var link: CADisplayLink?
    /// Not begun, for want of a window to be in.
    private var isPending = false
    /// Whether the list has come to the group, and what is left is in there.
    private var isInGroup = false
    /// Whether it has begun to move.
    private var isUnderWay = false
    /// Where what scrolls was a frame ago, and for how many it has been there.
    private var last = CGFloat.nan
    private var still = 0
    /// The row SwiftUI was asked to bring.
    private var asked: String?
    /// When it began to move, and how far along it is.
    private var began: CFTimeInterval?
    private var along = 0.0
    /// When it stops, whatever is left.
    private var until: CFTimeInterval = 0
    private static let longest: CFTimeInterval = 3
    /// How tall the result and the list were when it got there.
    private var seen = Heights(target: 0, list: 0)
    private struct Heights: Equatable { let target, list: CGFloat }

    func drew(list view: UIView) {
        list = view
        if isPending { start() }
    }

    func drew(row view: UIView, of id: String) { row = (id, Weak(view: view)) }

    func drew(group view: UIView, holding id: String, scroll: KozmosPOIResultGroupScroll) {
        group = (id, Weak(view: view), scroll)
    }

    func drew(member id: String, at depth: Double, of count: Int, broughtBy bring: @escaping (UnitPoint?) -> Void) {
        inGroup = (id, depth, count, bring)
    }

    private func start() {
        stage = .waits
        last = .nan
        still = 0
        isInGroup = false
        forget()
        isPending = list?.window == nil
        guard !isPending, link == nil else { return }
        let link = CADisplayLink(target: Frames(self), selector: #selector(Frames.frame(_:)))
        link.add(to: .main, forMode: .common)
        self.link = link
    }

    private func stop() {
        isPending = false
        link?.invalidate()
        link = nil
    }

    /// Holds the list weakly: a display link keeps its target.
    private final class Frames: NSObject {
        private weak var reveal: KozmosPOIResultListReveal?
        init(_ reveal: KozmosPOIResultListReveal) { self.reveal = reveal }

        @objc func frame(_ link: CADisplayLink) {
            guard let reveal else { return link.invalidate() }
            MainActor.assumeIsolated { reveal.step(link.targetTimestamp) }
        }
    }

    /// The group that holds the result, while it is drawn.
    private var holder: (view: UIView, scroll: KozmosPOIResultGroupScroll)? {
        guard let group, group.id == revealed, let view = group.view.view, view.window != nil else { return nil }
        return (view, group.scroll)
    }

    /// What is to be in view in the list, and the room beside it, or nil while
    /// it is not drawn: the result, or the group that keeps it folded away; or
    /// a group that scrolls inside itself, which is as tall as the list shows
    /// and so has nothing beside it.
    private var target: (view: UIView, margin: CGFloat)? {
        if let holder, holder.scroll.scrolls { return (holder.view, 0) }
        if let drawn = drawnRow { return (drawn, Self.margin) }
        if let holder, !holder.scroll.unfolded { return (holder.view, Self.margin) }
        return nil
    }

    private var drawnRow: UIView? {
        guard let row, row.id == revealed, let view = row.view.view, view.window != nil else { return nil }
        return view
    }

    private func step(_ now: CFTimeInterval) {
        guard let revealed, let rowId = aim.rowId, let own = list, let list = KozmosPOIResultGroupScroll.scroller(of: own) else { return stop() }
        guard list.window != nil else {
            // Out of the window with what holds it: from there, once it is back.
            stop()
            return isPending = true
        }
        // In the list, then in the group, where that scrolls inside itself: a
        // group out of view has no row to go to.
        let inside = holder.flatMap { $0.scroll.scrolls ? $0.scroll.members : nil }
        let scroller = isInGroup ? inside : list
        guard let scroller else { return stop() }
        if Self.isMovedByHand(list) || inside.map(Self.isMovedByHand) == true {
            // It is the finger's: once this has begun, for good.
            if stage != .waits { return stop() }
            still = 0
            return
        }
        still = abs(scroller.contentOffset.y - last) < 0.5 ? still + 1 : 0
        last = scroller.contentOffset.y

        if stage == .waits {
            // Drawn with its result selected, and at rest.
            guard still >= 2, holder?.scroll.isMoving != true else { return }
            stage = .moves
            until = now + Self.longest
        }
        guard now < until else { return stop() }

        guard let target = isInGroup ? drawnRow.map({ (view: $0, margin: Self.margin) }) : target else {
            guard stage == .moves else { return stop() }
            // In a group that is open and drawn, it is the member's own row.
            let id = holder == nil ? rowId : revealed
            guard asked != id else { return }
            asked = id
            still = 0
            isUnderWay = true
            if isInGroup, let inGroup, inGroup.id == revealed {
                inGroup.bring(anchor(at: inGroup.depth, of: inGroup.count, in: CGRect(origin: .zero, size: scroller.contentSize), of: scroller))
            } else {
                bring?(id, anchor(at: aim.depth, of: aim.count, in: own.convert(own.bounds, to: list), of: list))
            }
            return
        }
        // SwiftUI's own scroll to it comes to its end first.
        guard asked == nil || still >= 2 else { return }

        let heights = Heights(target: target.view.bounds.height, list: list.bounds.height)
        if stage == .rests {
            guard heights != seen else { return }
            stage = .moves
            until = now + Self.longest
        }
        let left = end(for: target.view, margin: target.margin, in: scroller) - scroller.contentOffset.y
        if abs(left) < 1 {
            forget()
            if !isInGroup, inside != nil {
                isInGroup = true
                last = .nan
            } else {
                // There. What it grows by in the next moment is brought in too.
                stage = .rests
                seen = heights
                until = now + KozmosMotion.semanticsMotionDurationStandard
            }
            return
        }
        isUnderWay = true
        if reduceMotion {
            scroller.contentOffset.y += left
        } else {
            let began = began ?? now
            self.began = began
            let next = KozmosMotion.semanticsMotionEasingStandard.value(at: (now - began) / KozmosMotion.semanticsMotionDurationStandard)
            scroller.contentOffset.y += along < 1 ? left * (next - along) / (1 - along) : left
            along = next
        }
        last = scroller.contentOffset.y
    }

    /// Forgets one way it went, for the next.
    private func forget() {
        asked = nil
        began = nil
        along = 0
        isUnderWay = false
    }

    /// Where a row that is not drawn is to stand: 12 from the edge it comes in
    /// by, as near as its height can be guessed.
    private func anchor(at depth: Double, of count: Int, in box: CGRect, of scroller: UIScrollView) -> UnitPoint? {
        guard count > 0 else { return nil }
        let insets = scroller.adjustedContentInset
        let shown = scroller.bounds.height - insets.top - insets.bottom
        let room = shown - box.height / CGFloat(count)
        guard room > 2 * Self.margin else { return nil }
        let isBelow = box.minY + box.height * CGFloat(depth) > scroller.contentOffset.y + insets.top + shown / 2
        return UnitPoint(x: 0.5, y: isBelow ? 1 - Self.margin / room : Self.margin / room)
    }

    private static func isMovedByHand(_ scroller: UIScrollView) -> Bool {
        scroller.isTracking || scroller.isDragging || scroller.isDecelerating
    }

    /// Where the scroller is to be: the least it can move for all of `view` to
    /// show, or its top where it is taller than that. One in view stays, and
    /// one on its way in goes on to where it has its margin.
    private func end(for view: UIView, margin: CGFloat, in scroller: UIScrollView) -> CGFloat {
        let insets = scroller.adjustedContentInset
        let shown = scroller.bounds.height - insets.top - insets.bottom
        let top = scroller.contentOffset.y + insets.top
        let box = view.convert(view.bounds, to: scroller), least = isUnderWay ? margin : 0
        var end = top
        if box.minY < top + least {
            end = box.minY - margin
        } else if box.maxY > top + shown - least {
            end = min(box.maxY - shown + margin, box.minY - margin)
        }
        return min(max(0, end), max(0, scroller.contentSize.height - shown)) - insets.top
    }
    #else
    /// On a Mac SwiftUI brings it, by the least distance.
    private func start() {
        guard let poiId = revealed else { return }
        let rowId = aim.rowId
        DispatchQueue.main.async { [weak self] in
            if let rowId { self?.bring?(rowId, nil) }
            if rowId != poiId { self?.bring?(poiId, nil) }
        }
    }

    private func stop() {}
    #endif
}

private struct KozmosPOIResultListRevealKey: EnvironmentKey {
    static let defaultValue: KozmosPOIResultListReveal? = nil
}

extension EnvironmentValues {
    /// Set by a list that brings its selected result into view itself: a group
    /// in it then leaves the list alone.
    var kozmosPOIResultListReveal: KozmosPOIResultListReveal? {
        get { self[KozmosPOIResultListRevealKey.self] }
        set { self[KozmosPOIResultListRevealKey.self] = newValue }
    }
}

/// Has a place made anew for another result. Not the result's own id, which
/// is its row's: SwiftUI would scroll to the place for it.
struct KozmosPOIResultPlaceID: Hashable { let poiId: String }

/// Tells the list where the selected result is drawn.
struct KozmosPOIResultRowPlace: ViewModifier {
    let id: String
    let isSelected: Bool
    @Environment(\.kozmosPOIResultListReveal) private var reveal

    func body(content: Content) -> some View {
        #if canImport(UIKit)
        content.background {
            if isSelected, let reveal {
                KozmosPOIResultGroupPlace { view, _ in reveal.drew(row: view, of: id) }.id(KozmosPOIResultPlaceID(poiId: id))
            }
        }
        #else
        content
        #endif
    }
}
