import SwiftUI

/// The pointer of a tooltip's bubble and a tour step's card: a triangle from
/// its two ends on the bubble to its tip. It is filled with the bubble's own
/// edge, and over it a smaller one with the surface, `line` in from the two
/// free sides, so the bubble's thin line runs round the whole shape, as the
/// web's does (GAP-665). Without it the pointer, on a page of the bubble's own
/// colour, was only a gap in the line: in the dark it was not to be seen at
/// all. The two share the side that meets the bubble, over its edge, so no
/// line runs across there.
func kozmosBubblePointer(from start: CGPoint, to end: CGPoint, tip: CGPoint, line: CGFloat = 0) -> Path {
    let middle = CGPoint(x: (start.x + end.x) / 2, y: (start.y + end.y) / 2)
    let half = hypot(end.x - start.x, end.y - start.y) / 2
    let deep = hypot(tip.x - middle.x, tip.y - middle.y)
    // How much of the triangle is left with `line` taken off its free sides:
    // the same share along the bubble as from the tip.
    let side = hypot(half, deep)
    let left = half > 0 && deep > 0 ? max(1 - line * side / (half * deep), 0) : 0
    func drawn(_ point: CGPoint) -> CGPoint {
        CGPoint(x: middle.x + (point.x - middle.x) * left, y: middle.y + (point.y - middle.y) * left)
    }
    return Path { path in
        path.move(to: drawn(start))
        path.addLine(to: drawn(tip))
        path.addLine(to: drawn(end))
        path.closeSubpath()
    }
}
