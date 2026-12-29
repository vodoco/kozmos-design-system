import SwiftUI

/// A field's chips and its typing line, in rows: the typing line follows the
/// last chip, and both go on to a new row when the field is full, as in
/// React's MultiSelect and ChipInput. The typing line is the last subview,
/// takes the rest of its row, and starts a row of its own where less than
/// `leastTyping` is left beside the last chip.
///
/// A row is as tall as its chips. The typing line is laid out taller, the
/// field's whole 44, and reaches out of its row into the field's padding over
/// and under it, so it is as easy to touch as any field: `reach` is that
/// padding.
struct KozmosChipFieldLayout: Layout {
    var spacing: CGFloat = KozmosDimensions.primitivesLayoutSpacing75
    var leastTyping: CGFloat = 48
    var reach: CGFloat = Self.padding
    /// Off where nothing can be typed: the typing line then stays beside the
    /// last chip, however little is left there, as a row of its own would
    /// stand empty. It keeps `leastLocked`, so VoiceOver still finds it.
    var typingWraps = true
    private static var leastLocked: CGFloat { 8 }

    /// The chips from the field's edge, over, under and beside them.
    static var padding: CGFloat { KozmosDimensions.primitivesLayoutSpacing100 }
    /// The typing line from the last chip's gap, or from the field's padding
    /// while there is none: its words start 12 in, as every field's do.
    static var typingInset: CGFloat { KozmosDimensions.primitivesLayoutSpacing50 }

    private struct Row {
        var frames: [(index: Int, x: CGFloat, size: CGSize)] = []
        var width: CGFloat = 0
        var height: CGFloat = 0
    }

    private func rows(_ width: CGFloat, _ subviews: Subviews) -> [Row] {
        var rows = [Row()]
        for index in subviews.indices {
            let typing = index == subviews.indices.last
            // A chip wider than the field is cut to it, its words shortened.
            var size = subviews[index].sizeThatFits(ProposedViewSize(width: width, height: nil))
            size.width = min(size.width, width)
            let start = rows[rows.count - 1].width == 0 ? 0 : rows[rows.count - 1].width + spacing
            let stays = typing && !typingWraps
            let fits = stays || start + (typing ? leastTyping : size.width) <= width
            if !fits, rows[rows.count - 1].width > 0 { rows.append(Row()) }
            let x = stays ? min(start, max(0, width - Self.leastLocked)) : fits ? start : 0
            if typing {
                size.width = width - x
                rows[rows.count - 1].height = max(rows[rows.count - 1].height, size.height - 2 * reach)
            } else {
                rows[rows.count - 1].height = max(rows[rows.count - 1].height, size.height)
            }
            rows[rows.count - 1].frames.append((index, x, size))
            rows[rows.count - 1].width = x + size.width
        }
        return rows
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        // Asked for its ideal width, one row of everything.
        let width = proposal.width.flatMap { $0.isFinite ? $0 : nil }
            ?? subviews.dropLast().reduce(leastTyping) { $0 + $1.sizeThatFits(.unspecified).width + spacing }
        let rows = rows(width, subviews)
        return CGSize(width: width, height: rows.map(\.height).reduce(0, +) + spacing * CGFloat(rows.count - 1))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var top = bounds.minY
        for row in rows(bounds.width, subviews) {
            for (index, x, size) in row.frames {
                subviews[index].place(at: CGPoint(x: bounds.minX + x, y: top + row.height / 2), anchor: .leading,
                                      proposal: ProposedViewSize(size))
            }
            top += row.height + spacing
        }
    }
}
