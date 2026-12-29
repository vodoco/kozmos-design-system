import SwiftUI

/// A button in a card's corner follows the card's curve (decision 313): the
/// same gap over it and beside it, and that gap is the card's corner less the
/// button's, so the two curves run parallel. A card with such a button takes
/// the panel corner, its contents stand 16 in, and its title's first line is
/// level with the button.
///
/// This is the one place that says it, as `owned-corner.css` is on the web:
/// Dialog, Drawer, TourStep, WayfindingCard, RouteSetupPanel, RouteSummary,
/// SaveLocationCard and POIDetailPanel read it.
enum KozmosCorner {
    /// The card's corner, 24.
    static var card: CGFloat { KozmosDimensions.semanticsRadiusPanel }
    /// The button's corner, 16.
    static var button: CGFloat { KozmosDimensions.semanticsRadiusControl }
    /// From the button to the card's edge, over it and beside it: 8.
    static var gap: CGFloat { card - button }
    /// The card's line, drawn inside its frame. The gap and the contents' 16
    /// are measured from its inner side, as the web's border puts them.
    static var edge: CGFloat { 1 }
    /// From that line to the contents: 16.
    static var inset: CGFloat { KozmosDimensions.primitivesLayoutSpacing200 }
    /// The contents from the card's frame.
    static var padding: CGFloat { edge + inset }
    /// The button's side.
    static var target: CGFloat { 44 }
    /// Between the words and the button.
    static var spacing: CGFloat { KozmosDimensions.primitivesLayoutSpacing150 }
    /// What words keep clear at their end for a button laid over their row:
    /// the button, and `spacing` before it.
    static var room: CGFloat { gap + target + spacing - inset }

    /// Over a first line this tall, so its middle is the button's: 0 over 28,
    /// 2 over 24, 6 over 16. A line taller than 28, at a larger text size,
    /// starts higher than the contents' 16, up to the button's own top.
    static func lead(over line: CGFloat) -> CGFloat {
        gap - inset + max(0, (target - line) / 2)
    }

    /// Over the button beside a first line this tall: 0 until the line is
    /// taller than the button, at the accessibility sizes, and then what keeps
    /// the two level.
    static func drop(beside line: CGFloat) -> CGFloat { max(0, (line - target) / 2) }
}

extension View {
    /// The first text in a card with a button in its corner: level with the
    /// button. The card's contents are `KozmosCorner.padding` from its frame.
    /// `level` false leaves the text where the contents start: a part whose
    /// first line moves only for its button passes whether it draws one.
    func kozmosCornerTitle(_ step: KozmosTextStep, level: Bool = true) -> some View {
        modifier(KozmosCornerTitle(step, level: level))
    }

    /// A button, or a row of them, at the end of the card's first row: it
    /// reaches out of the contents' 16 into the card's corner. `step` is the
    /// title's beside it; nil with none.
    func kozmosCornerButton(beside step: KozmosTextStep?) -> some View {
        modifier(KozmosCornerButton(step))
    }
}

private struct KozmosCornerTitle: ViewModifier {
    @ScaledMetric private var line: CGFloat
    private let level: Bool

    init(_ step: KozmosTextStep, level: Bool) {
        _line = ScaledMetric(wrappedValue: step.line, relativeTo: step.curve)
        self.level = level
    }

    func body(content: Content) -> some View {
        content.padding(.top, level ? KozmosCorner.lead(over: line) : 0)
    }
}

private struct KozmosCornerButton: ViewModifier {
    @ScaledMetric private var line: CGFloat

    init(_ step: KozmosTextStep?) {
        _line = ScaledMetric(wrappedValue: step?.line ?? 0, relativeTo: step?.curve ?? .body)
    }

    func body(content: Content) -> some View {
        content
            .padding(.top, KozmosCorner.gap - KozmosCorner.inset + KozmosCorner.drop(beside: line))
            .padding(.trailing, KozmosCorner.gap - KozmosCorner.inset)
    }
}
