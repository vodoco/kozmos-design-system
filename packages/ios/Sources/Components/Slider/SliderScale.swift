import CoreGraphics
import Foundation

/// A slider's arithmetic, away from what draws it: where on its track a value
/// stands, which value a place on it is, and how far one of several may go.
struct KozmosSliderScale: Equatable {
    let range: ClosedRange<Double>
    /// Nil where it moves freely: none given, or one that is no step.
    let step: Double?
    let minStepsBetweenThumbs: Int

    init(range: ClosedRange<Double>, step: Double? = nil, minStepsBetweenThumbs: Int = 0) {
        self.range = range
        self.step = step.flatMap { $0.isFinite && $0 > 0 ? $0 : nil }
        self.minStepsBetweenThumbs = max(0, minStepsBetweenThumbs)
    }

    private var span: Double { range.upperBound - range.lowerBound }

    /// What an arrow moves it by, and what the thumbs' least distance is
    /// counted in. With no step, a hundredth of the range: React's 1 of 100.
    var keyStep: Double { step ?? span / 100 }

    /// What VoiceOver moves it by. With no step, a tenth of the range, as
    /// the system's slider.
    var spokenStep: Double { step ?? span / 10 }

    /// Where `value` stands, from 0 to 1. One past an end is at that end.
    func fraction(_ value: Double) -> Double {
        guard value.isFinite, span > 0 else { return value == .infinity && span > 0 ? 1 : 0 }
        return min(max((value - range.lowerBound) / span, 0), 1)
    }

    /// The value at `fraction` of the track, on a step where it has them.
    func value(at fraction: Double) -> Double {
        snapped(range.lowerBound + min(max(fraction, 0), 1) * span)
    }

    /// `value` on the nearest step, counted from the range's lower end as the
    /// web counts them, and inside the range.
    func snapped(_ value: Double) -> Double {
        guard let step else { return held(value) }
        return held(Self.clean(range.lowerBound + ((value - range.lowerBound) / step).rounded() * step))
    }

    /// `values` with the one at `index` as near `target` as its neighbours
    /// let it come: a thumb stops at the next one, short of it by the least
    /// distance. The others stay as they were given.
    func moving(_ values: [Double], at index: Int, to target: Double) -> [Double] {
        guard values.indices.contains(index) else { return values }
        let gap = Double(minStepsBetweenThumbs) * keyStep
        // An app's value past an end holds its neighbour as it is drawn.
        let least = index > 0 ? Self.clean(held(values[index - 1]) + gap) : range.lowerBound
        let most = index < values.count - 1 ? Self.clean(held(values[index + 1]) - gap) : range.upperBound
        guard least <= most else { return values }
        var next = min(max(snapped(target), least), most)
        if let step, next != snapped(next), index > 0 || index < values.count - 1 {
            // Its neighbour is between two steps: the last one short of it.
            let count = (next - range.lowerBound) / step
            next = Self.clean(range.lowerBound + (next == least ? count.rounded(.up) : count.rounded(.down)) * step)
            guard next >= least, next <= most else { return values }
        }
        var moved = values
        moved[index] = next
        return moved
    }

    /// `values` with the one at `index` moved by `count` of `unit`.
    func stepping(_ values: [Double], at index: Int, by count: Double, of unit: Double) -> [Double] {
        guard values.indices.contains(index) else { return values }
        return moving(values, at: index, to: Self.clean(held(values[index]) + count * unit))
    }

    private func held(_ value: Double) -> Double {
        value.isNaN ? range.lowerBound : min(max(value, range.lowerBound), range.upperBound)
    }

    /// Without the last digit's noise a sum of fractions has: 0.3 and not
    /// 0.30000000000000004. Fifteen digits are what a Double keeps.
    static func clean(_ value: Double) -> Double {
        value.isFinite ? Double(String(format: "%.15g", value)) ?? value : value
    }
}

/// How a slider lies on the screen: how wide its track is and which way it
/// runs. A thumb stands wholly on the track at either end, so its middle goes
/// from half a thumb in to half a thumb short of the far end.
struct KozmosSliderLane: Equatable {
    static let thumb: CGFloat = 20
    /// How far from a thumb's middle a finger has it, as wide as it is tall.
    static let reach: CGFloat = 22

    let width: CGFloat
    /// Whether the least value is at the left: so in a language read from
    /// the left, and turned once by `inverted`.
    let fromLeft: Bool

    private var travel: CGFloat { max(0, width - Self.thumb) }

    /// The middle of a thumb at `fraction`, from the left edge.
    func middle(_ fraction: Double) -> CGFloat {
        Self.thumb / 2 + travel * CGFloat(fromLeft ? fraction : 1 - fraction)
    }

    /// The place on the scale whose thumb would have its middle at `x`. Not
    /// kept to 0 to 1: how far past an end a finger is says which way it goes.
    func fraction(at x: CGFloat) -> Double {
        guard travel > 0 else { return 0 }
        let along = Double((x - Self.thumb / 2) / travel)
        return fromLeft ? along : 1 - along
    }

    /// The filled part, from one place on the scale to another, inside the
    /// track's line of 1. By the whole track, as the web's: at the ends its
    /// edge is under the thumb.
    func filled(from start: Double, to end: Double) -> (x: CGFloat, width: CGFloat) {
        let inner = max(0, width - 2)
        return (1 + inner * CGFloat(fromLeft ? start : 1 - end), inner * CGFloat(max(0, end - start)))
    }
}
