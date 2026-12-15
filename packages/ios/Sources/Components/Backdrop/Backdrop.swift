import SwiftUI

public struct KozmosBackdrop: View {
    public var visible: Bool
    /// What to light (GAP-189), as React's `target`: a rect in the backdrop's
    /// own coordinates, as a `GeometryReader` laid out where the backdrop is
    /// reads it (`proxy[anchor]`, or `frame(in:)` of a named space). The dim
    /// covers everything else, the cut-out is ringed 2 in the theme's 600, and
    /// a tap inside it reaches what it shows. Nil, the one scrim it always was.
    public var target: CGRect?
    /// Room between the target and the cut-out's edge: layout.spacing.100, 8.
    public var targetPadding: CGFloat
    /// The cut-out's corner radius: radius.control, 16.
    public var targetRadius: CGFloat
    public var onTap: () -> Void

    public init(
        visible: Bool = true,
        target: CGRect? = nil,
        targetPadding: CGFloat = KozmosDimensions.primitivesLayoutSpacing100,
        targetRadius: CGFloat = KozmosDimensions.semanticsRadiusControl,
        onTap: @escaping () -> Void = {}
    ) {
        self.visible = visible
        self.target = target
        self.targetPadding = targetPadding
        self.targetRadius = targetRadius
        self.onTap = onTap
    }

    /// The ring round the cut-out, outside it, as React's 2px border.
    static let ringWidth: CGFloat = 2

    /// The cut-out for a target: the target grown by the padding, its corners
    /// no rounder than half its shorter side, as React's recipe draws it.
    static func hole(for target: CGRect, padding: CGFloat, radius: CGFloat) -> (rect: CGRect, radius: CGFloat) {
        let rect = target.insetBy(dx: -padding, dy: -padding)
        return (rect, max(0, min(radius, rect.width / 2, rect.height / 2)))
    }

    public var body: some View {
        if visible {
            if let target {
                cutout(target)
            } else {
                // The scrim role, as React, Figma, the dialog and the drawer draw
                // it: black at half, in both themes. It was background/900 at 40 %
                // until 2026-09-22, which turns light in dark mode and lifted the
                // page instead of dimming it.
                KozmosColors.semanticsOverlayScrim
                    .edgesIgnoringSafeArea(.all)
                    .onTapGesture {
                        onTap()
                    }
            }
        }
    }

    /// The dim with a hole in it. Drawn left to right whatever the reader's
    /// direction, so the rect it is given is where it is on the screen, and
    /// over the safe area, as the scrim is. The hole moves by as far as the dim
    /// grew up and to the left, measured: where the backdrop is laid out
    /// against where the dim is, in the window. The insets the dim reads are
    /// not that: under a bar in `safeAreaInset`, they read none.
    private func cutout(_ target: CGRect) -> some View {
        GeometryReader { laidOut in
            let mine = laidOut.frame(in: .global).origin
            GeometryReader { proxy in
                let grown = proxy.frame(in: .global).origin
                let lit = Self.hole(
                    for: target.offsetBy(dx: mine.x - grown.x, dy: mine.y - grown.y),
                    padding: targetPadding, radius: targetRadius)
                dim(lit, in: proxy.size)
            }
            .edgesIgnoringSafeArea(.all)
        }
        .environment(\.layoutDirection, .leftToRight)
        // The dim is no element: VoiceOver passes over it to the page and to
        // what it lights, as a reader passes over React's plain div.
        .accessibilityHidden(true)
    }

    private func dim(_ lit: (rect: CGRect, radius: CGFloat), in size: CGSize) -> some View {
        let dim = KozmosBackdropCutout(hole: lit.rect, radius: lit.radius)
        return ZStack(alignment: .topLeading) {
            dim
                .fill(KozmosColors.semanticsOverlayScrim, style: FillStyle(eoFill: true))
                // Only the dim takes a tap: one inside the cut-out reaches
                // the control it lights.
                .contentShape(dim, eoFill: true)
                .onTapGesture { onTap() }
            RoundedRectangle(cornerRadius: lit.radius + Self.ringWidth, style: .continuous)
                .strokeBorder(KozmosColors.primitivesColorsTheme600, lineWidth: Self.ringWidth)
                .frame(width: lit.rect.width + 2 * Self.ringWidth, height: lit.rect.height + 2 * Self.ringWidth)
                .offset(x: lit.rect.minX - Self.ringWidth, y: lit.rect.minY - Self.ringWidth)
                .allowsHitTesting(false)
        }
        .frame(width: size.width, height: size.height, alignment: .topLeading)
    }
}

/// The dim's outline: the whole box, and the cut-out's rounded rect in it,
/// filled even-odd so the cut-out stays clear.
struct KozmosBackdropCutout: Shape {
    var hole: CGRect
    var radius: CGFloat

    func path(in rect: CGRect) -> Path {
        var path = Path(rect)
        path.addRoundedRect(in: hole, cornerSize: CGSize(width: radius, height: radius), style: .continuous)
        return path
    }

    /// The hole is where the target is on the screen, in a left-to-right
    /// layer: never mirrored.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}
