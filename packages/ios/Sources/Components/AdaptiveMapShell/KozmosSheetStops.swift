import SwiftUI

/// The heights a sheet rests at, the smallest first, and which of them a drag,
/// a press on the grip and VoiceOver take it to. The map shell's panel and the
/// bottom sheet each have their own detents, and this one rule.
struct KozmosSheetStops<Detent: Hashable> {
    private let stops: [(detent: Detent, height: CGFloat)]

    /// Of two as tall as each other, the first is kept.
    init(_ detents: some Sequence<Detent>, height: (Detent) -> CGFloat) {
        var seen = Set<CGFloat>()
        stops = detents.map { ($0, height($0)) }
            .sorted { $0.1 < $1.1 }
            .filter { seen.insert($0.1.rounded()).inserted }
            .map { (detent: $0.0, height: $0.1) }
    }

    var detents: [Detent] { stops.map(\.detent) }
    var smallest: CGFloat? { stops.first?.height }
    var largest: CGFloat? { stops.last?.height }

    /// The one closest to a height: where a drag that ends there comes to rest.
    func nearest(to height: CGFloat) -> Detent? {
        stops.min { abs($0.height - height) < abs($1.height - height) }?.detent
    }

    /// Where `detent`, this tall, is among them: itself, or the closest where
    /// it is not one of them, or the grip goes dead.
    private func index(of detent: Detent, height: CGFloat) -> Int? {
        if let exact = stops.firstIndex(where: { $0.detent == detent }) { return exact }
        guard let nearest = nearest(to: height) else { return nil }
        return stops.firstIndex { $0.detent == nearest }
    }

    /// The next one up, and from the tallest the smallest: a press on the grip.
    func cycled(from detent: Detent, height: CGFloat) -> Detent {
        guard let index = index(of: detent, height: height) else { return detent }
        return stops[(index + 1) % stops.count].detent
    }

    /// `step` up or down, and no further than the ends: VoiceOver's.
    func stepped(from detent: Detent, height: CGFloat, by step: Int) -> Detent {
        guard let index = index(of: detent, height: height) else { return detent }
        return stops[min(max(index + step, 0), stops.count - 1)].detent
    }

    /// How tall a drag from `height` leaves the sheet once the finger is gone:
    /// a fling goes on for 120 ms, so a short fast one still lands on the
    /// height it was aiming for. Down is positive.
    static func landing(from height: CGFloat, translation: CGFloat, velocity: CGFloat) -> CGFloat {
        height - translation - velocity * 0.12
    }
}
