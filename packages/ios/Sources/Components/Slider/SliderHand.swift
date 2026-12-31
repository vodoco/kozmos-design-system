import SwiftUI
#if os(iOS)
import UIKit
#endif

/// What a slider holds and how it is told: read afresh each time it is moved.
struct KozmosSliderGrip {
    let lane: KozmosSliderLane
    let scale: KozmosSliderScale
    let values: Binding<[Double]>
    /// Told the values once a move is over, when it changed them.
    let commit: ([Double]) -> Void
    /// Told after that as a drag ends, whether it changed them or not.
    var lifted: () -> Void = {}

    fileprivate func middle(_ index: Int) -> CGFloat { lane.middle(scale.fraction(values.wrappedValue[index])) }

    /// The thumb nearest `x`, and how far `x` is from its middle.
    fileprivate func nearest(to x: CGFloat) -> (index: Int, away: CGFloat)? {
        values.wrappedValue.indices.map { (index: $0, away: x - middle($0)) }.min { abs($0.away) < abs($1.away) }
    }

    /// Of the thumbs that stand where the one at `index` does, the one that
    /// can go to `target`, a place on the scale: the first goes to less, the
    /// last to more.
    fileprivate func free(_ index: Int, for target: Double) -> Int {
        let place = middle(index)
        let there = values.wrappedValue.indices.filter { abs(middle($0) - place) < 0.01 }
        return (target < scale.fraction(values.wrappedValue[index]) ? there.first : there.last) ?? index
    }

    /// Has the values be `next`; true if they were others.
    @discardableResult
    fileprivate func set(_ next: [Double], told: Bool = false) -> Bool {
        guard next != values.wrappedValue else { return false }
        values.wrappedValue = next
        // What was set, and not what is read back: inside a key's own event a
        // `State` still reads as it did before.
        if told { commit(next) }
        return true
    }

    /// Moves one thumb by `count` of `unit` and tells it at once: a key, or
    /// VoiceOver's adjust.
    func step(_ index: Int, by count: Double, of unit: Double) {
        set(scale.stepping(values.wrappedValue, at: index, by: count, of: unit), told: true)
    }
}

/// A finger, or a pointer, on a slider, whatever tells of it: which thumb it
/// has, how far from the thumb's middle, and what the values were.
///
/// A finger that comes down within 22 of a thumb's middle and is dragged
/// keeps its distance from it, so the thumb does not jump; one further off
/// has the nearest thumb come to it. A press that is not dragged brings the
/// nearest thumb, unless it is on that thumb as it is drawn.
@MainActor
final class KozmosSliderHand: ObservableObject {
    /// The thumb a finger is on, which shows its value.
    @Published private(set) var thumb: Int?

    private var down: CGFloat?
    private var before: [Double]?
    private var offset: CGFloat = 0
    private var held: Int?
    private let feel = KozmosSliderFeel()

    var isDragging: Bool { before != nil }

    /// A finger comes down at `x`. Nothing moves yet: it may be a scroll.
    func touch(at x: CGFloat, _ grip: KozmosSliderGrip) {
        down = x
        guard let near = grip.nearest(to: x) else { return }
        thumb = abs(near.away) <= KozmosSliderLane.reach ? near.index : nil
    }

    /// It is dragged, and is at `x` now.
    func drag(to x: CGFloat, _ grip: KozmosSliderGrip) {
        if before == nil {
            before = grip.values.wrappedValue
            if let near = grip.nearest(to: down ?? x) {
                offset = abs(near.away) <= KozmosSliderLane.reach ? near.away : 0
                held = grip.free(near.index, for: grip.lane.fraction(at: x - offset))
            }
            feel.ready()
        }
        guard let held, grip.values.wrappedValue.indices.contains(held) else { return }
        if thumb != held { thumb = held }
        let next = grip.scale.moving(grip.values.wrappedValue, at: held, to: grip.scale.value(at: grip.lane.fraction(at: x - offset)))
        if grip.set(next) { feel.moved(to: next[held], on: grip) }
    }

    /// The finger lifts, or the system takes the drag: it ends where it is.
    func lift(_ grip: KozmosSliderGrip) {
        let start = before, now = grip.values.wrappedValue
        release()
        if let start, now != start { grip.commit(now) }
        grip.lifted()
    }

    /// A press at `x` that was not dragged.
    func press(at x: CGFloat, _ grip: KozmosSliderGrip) {
        release()
        guard let near = grip.nearest(to: x), abs(near.away) > KozmosSliderLane.thumb / 2 else { return }
        let target = grip.lane.fraction(at: x)
        grip.set(grip.scale.moving(grip.values.wrappedValue, at: grip.free(near.index, for: target), to: grip.scale.value(at: target)), told: true)
    }

    /// The finger is gone: lifted, or it was a scroll.
    func release() {
        down = nil
        before = nil
        held = nil
        offset = 0
        if thumb != nil { thumb = nil }
    }
}

/// What a drag feels like: a tick on each step, where the steps are far
/// enough apart to be told apart, and a tap at either end, as the system's
/// slider gives.
@MainActor
private final class KozmosSliderFeel {
    #if os(iOS)
    private let tick = UISelectionFeedbackGenerator()
    private let end = UIImpactFeedbackGenerator(style: .light)
    #endif

    func ready() {
        #if os(iOS)
        tick.prepare()
        end.prepare()
        #endif
    }

    func moved(to value: Double, on grip: KozmosSliderGrip) {
        #if os(iOS)
        let range = grip.scale.range
        if value == range.lowerBound || value == range.upperBound {
            end.impactOccurred()
        } else if let step = grip.scale.step,
                  abs(grip.lane.middle(grip.scale.fraction(range.lowerBound + step)) - grip.lane.middle(0)) >= 4 {
            tick.selectionChanged()
        }
        #endif
    }
}
