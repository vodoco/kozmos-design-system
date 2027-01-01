import SwiftUI

/// Where a thing stood before it was moved, beside its pin (GAP-249): a dashed
/// ring of 26 on the old point, and a dashed line from it to the new one.
///
/// Put it in the canvas the pins stand in and before them, so a pin is drawn
/// over the line's end:
///
/// ```swift
/// ZStack {
///     KozmosLocationPinMove(from: old, to: now, label: "Beacon 7, its old place")
///     KozmosLocationPin(label: "Beacon 7, moved", number: 7).kozmosLocationPinAt(now)
/// }
/// ```
///
/// It takes no touch: a pan that starts on it is the map's. It isn't mirrored
/// right to left, as the map isn't.
public struct KozmosLocationPinMove: View {
    private let from: CGPoint
    private let to: CGPoint
    private let label: String

    /// - Parameters:
    ///   - from: Where it stood: the ring's centre. Both are the canvas's
    ///     points, from its top left in either direction, as your map projects
    ///     them. Give them again when the map moves.
    ///   - to: Where it is now: the point its pin stands on, where the line
    ///     ends.
    ///   - label: The ring's name, which says what stood there: "Beacon 7, its
    ///     old place". The line isn't read.
    public init(from: CGPoint, to: CGPoint, label: String) {
        self.from = from
        self.to = to
        self.label = label
    }

    public var body: some View {
        let colour = KozmosEmotion.themed.text
        return ZStack {
            if let line = Self.line(from: from, to: to) {
                line.stroke(colour, style: StrokeStyle(lineWidth: Metrics.edge, dash: [Metrics.dash]))
                    .accessibilityHidden(true)
            }
            Circle()
                .fill(KozmosColors.semanticsSurface0)
                .overlay { edge.foregroundColor(colour) }
                .frame(width: Metrics.ring, height: Metrics.ring)
                .accessibilityElement()
                .accessibilityLabel(label)
                .accessibilityAddTraits(.isImage)
                .position(from)
        }
        .environment(\.layoutDirection, .leftToRight)
        .allowsHitTesting(false)
    }

    /// The ring's edge: seven dashes of 6, as a browser draws a dashed border
    /// this size, the first from the top.
    private var edge: some View {
        let radius = (Metrics.ring - Metrics.edge) / 2
        let round = 2 * CGFloat.pi * radius / CGFloat(Metrics.edgeDashes)
        let style = StrokeStyle(lineWidth: Metrics.edge, dash: [Metrics.edgeDash, round - Metrics.edgeDash])
        return Circle()
            .inset(by: Metrics.edge / 2)
            .stroke(style: style)
            .rotationEffect(.degrees(-90))
    }

    enum Metrics {
        /// Smaller than a pin, which it is not.
        static let ring: CGFloat = 26
        static let edge: CGFloat = 2
        static let edgeDashes = 7
        static let edgeDash: CGFloat = 6
        /// The line's dashes, and the gaps between them.
        static let dash: CGFloat = 4
    }

    /// The line from the ring's edge to the new point; none where the ring
    /// covers that.
    static func line(from: CGPoint, to: CGPoint) -> KozmosLocationPinMoveLine? {
        let (x, y) = (to.x - from.x, to.y - from.y)
        let out = Metrics.ring / 2 / hypot(x, y)
        guard out < 1 else { return nil }
        return KozmosLocationPinMoveLine(start: CGPoint(x: from.x + x * out, y: from.y + y * out), end: to)
    }
}

/// Between two of the map's points, which a map doesn't mirror.
struct KozmosLocationPinMoveLine: Shape, Equatable {
    let start: CGPoint
    let end: CGPoint

    func path(in rect: CGRect) -> Path {
        Path { path in
            path.move(to: start)
            path.addLine(to: end)
        }
    }

    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}
