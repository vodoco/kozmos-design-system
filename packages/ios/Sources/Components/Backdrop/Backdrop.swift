import SwiftUI

public struct KozmosBackdrop: View {
    public var visible: Bool
    /// What to light (GAP-189), as React's `target`: a rect in the backdrop's
    /// own coordinates, as a `GeometryReader` laid out where the backdrop is
    /// reads it (`proxy[anchor]`, or `frame(in:)` of a named space). The dim
    /// covers everything else, the cut-out is ringed 2 in the theme's 600, and
    /// a tap inside it reaches what it shows. Nil, the one scrim it always was.
    public var target: CGRect?
    /// More to light, as React's `target` list: the cut-out is the one box
    /// round `target` and all of these, a rect of no size a point in it.
    public var targets: [CGRect]
    /// Room between the target and the cut-out's edge: layout.spacing.100, 8.
    public var targetPadding: CGFloat
    /// The cut-out's corner radius: radius.control, 16.
    public var targetRadius: CGFloat
    public var onTap: () -> Void
    /// How the cut-out moves when `glideKey` changes: a tour step's glide
    /// from one target to the next. Rects given by a caller are followed, as
    /// React follows them, never glided.
    var glide: Animation?
    var glideKey: AnyHashable?
    /// Told the cut-out each time it is drawn: a test's eye.
    var drawn: (@Sendable (CGRect) -> Void)?

    public init(
        visible: Bool = true,
        target: CGRect? = nil,
        targets: [CGRect] = [],
        targetPadding: CGFloat = KozmosDimensions.primitivesLayoutSpacing100,
        targetRadius: CGFloat = KozmosDimensions.semanticsRadiusControl,
        onTap: @escaping () -> Void = {}
    ) {
        self.visible = visible
        self.target = target
        self.targets = targets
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

    /// The one box round them all, as React's union of its targets' boxes: a
    /// rect of no size is a point in it. Nil for none.
    static func union(_ rects: [CGRect]) -> CGRect? {
        guard let first = rects.first else { return nil }
        return rects.dropFirst().reduce(first) { united, rect in
            let minX = min(united.minX, rect.minX)
            let minY = min(united.minY, rect.minY)
            return CGRect(x: minX, y: minY, width: max(united.maxX, rect.maxX) - minX, height: max(united.maxY, rect.maxY) - minY)
        }
    }

    /// Where the dim takes a tap round `hole`, in a box `size` big: above
    /// it, below it, and to its left and right, the full height, each kept
    /// inside the box, so a hole partly or wholly off it (a target scrolled
    /// away) leaves no band reaching past the dim. In the hole's box itself
    /// the dim is only what its rounded corners leave: `slivers`.
    static func bands(around hole: CGRect, in size: CGSize) -> [CGRect] {
        let top = min(max(hole.minY, 0), size.height)
        let bottom = min(max(hole.maxY, 0), size.height)
        let left = min(max(hole.minX, 0), size.width)
        let right = min(max(hole.maxX, 0), size.width)
        return [CGRect(x: 0, y: 0, width: size.width, height: top),
                CGRect(x: 0, y: bottom, width: size.width, height: size.height - bottom),
                CGRect(x: 0, y: 0, width: left, height: size.height),
                CGRect(x: right, y: 0, width: size.width - right, height: size.height)]
    }

    /// The dim between the hole's rounded corners and its box, one outline
    /// for each corner that has any in a box `size` big: a quarter of the
    /// hole's box less the hole as it is drawn, whose continuous corners run
    /// further along its edges than their radius (GAP-383).
    static func slivers(around hole: (rect: CGRect, radius: CGFloat), in size: CGSize) -> [CGPath] {
        guard hole.radius > 0 else { return [] }
        let drawn = RoundedRectangle(cornerRadius: hole.radius, style: .continuous).path(in: hole.rect).cgPath
        let half = CGSize(width: hole.rect.width / 2, height: hole.rect.height / 2)
        return [(hole.rect.minX, hole.rect.minY), (hole.rect.midX, hole.rect.minY),
                (hole.rect.minX, hole.rect.midY), (hole.rect.midX, hole.rect.midY)].compactMap { x, y in
            let quarter = CGRect(origin: CGPoint(x: x, y: y), size: half).intersection(CGRect(origin: .zero, size: size))
            guard !quarter.isEmpty else { return nil }
            let sliver = CGPath(rect: quarter, transform: nil).subtracting(drawn)
            return sliver.isEmpty ? nil : sliver
        }
    }

    /// What is lit: `target` and `targets`, as one box.
    var lit: CGRect? { Self.union((target.map { [$0] } ?? []) + targets) }

    public var body: some View {
        if visible {
            if let lit {
                cutout(lit)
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
        let dim = KozmosBackdropCutout(hole: lit.rect, radius: lit.radius, drawn: drawn)
        return ZStack(alignment: .topLeading) {
            dim
                .fill(KozmosColors.semanticsOverlayScrim, style: FillStyle(eoFill: true))
                .allowsHitTesting(false)
            // Only the dim takes a tap: one inside the cut-out reaches the
            // control it lights. Four plain bands round the cut-out and a
            // sliver in each of its corners, not the even-odd outline: macOS 26 hit-tests that
            // outline as if it had no hole, and right to left with the hole
            // where left to right would draw it (CI, 15 Dec 2026). iOS 26 and
            // macOS 27 keep the hole, but the bands need no such luck.
            ForEach(Array(Self.bands(around: lit.rect, in: size).enumerated()), id: \.offset) { _, band in
                Color.clear
                    .frame(width: band.width, height: band.height)
                    .contentShape(Rectangle())
                    .offset(x: band.minX, y: band.minY)
                    .onTapGesture { onTap() }
            }
            ForEach(Array(Self.slivers(around: lit, in: size).enumerated()), id: \.offset) { _, sliver in
                Color.clear
                    .contentShape(KozmosBackdropSliver(outline: sliver))
                    .onTapGesture { onTap() }
            }
            RoundedRectangle(cornerRadius: lit.radius + Self.ringWidth, style: .continuous)
                .strokeBorder(KozmosColors.primitivesColorsTheme600, lineWidth: Self.ringWidth)
                .frame(width: lit.rect.width + 2 * Self.ringWidth, height: lit.rect.height + 2 * Self.ringWidth)
                .offset(x: lit.rect.minX - Self.ringWidth, y: lit.rect.minY - Self.ringWidth)
                .allowsHitTesting(false)
        }
        .frame(width: size.width, height: size.height, alignment: .topLeading)
        // The dim and its ring cover their box and no more, as React's: a
        // hole off the box (a target scrolled away) is otherwise filled
        // even-odd where it lies, ringed, over what is not dimmed.
        .clipped()
        // Only a change of `glideKey` glides: a moving target is followed.
        .animation(glide, value: glideKey)
    }
}

/// A corner's sliver of the dim, where it is on the screen: never mirrored.
private struct KozmosBackdropSliver: Shape {
    let outline: CGPath

    func path(in rect: CGRect) -> Path { Path(outline) }

    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}

/// The dim's outline: the whole box, and the cut-out's rounded rect in it,
/// filled even-odd so the cut-out stays clear.
struct KozmosBackdropCutout: Shape {
    var hole: CGRect
    var radius: CGFloat
    var drawn: (@Sendable (CGRect) -> Void)? = nil

    /// The hole's place, size and corners, which a glide mixes, as React's
    /// cut-out mixes its x, y, w, h and r.
    var animatableData: AnimatablePair<AnimatablePair<CGFloat, CGFloat>, AnimatablePair<AnimatablePair<CGFloat, CGFloat>, CGFloat>> {
        get { AnimatablePair(AnimatablePair(hole.minX, hole.minY), AnimatablePair(AnimatablePair(hole.width, hole.height), radius)) }
        set {
            hole = CGRect(x: newValue.first.first, y: newValue.first.second,
                          width: newValue.second.first.first, height: newValue.second.first.second)
            radius = newValue.second.second
        }
    }

    func path(in rect: CGRect) -> Path {
        drawn?(hole)
        // Its corners no rounder than half its shorter side, mid-glide too.
        let corner = max(0, min(radius, hole.width / 2, hole.height / 2))
        var path = Path(rect)
        path.addRoundedRect(in: hole, cornerSize: CGSize(width: corner, height: corner), style: .continuous)
        return path
    }

    /// The hole is where the target is on the screen, in a left-to-right
    /// layer: never mirrored.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}
