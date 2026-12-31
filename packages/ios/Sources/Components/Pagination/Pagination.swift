import SwiftUI

public struct KozmosPagination<Content: View>: View {
    let label: String
    let content: Content

    /// - Parameter label: The navigation's name, "pagination" by default, as
    ///   React's `aria-label` names its `<nav>` (decision 271): the
    ///   pages are one container of that name.
    public init(label: String = "pagination", @ViewBuilder content: () -> Content) {
        self.label = label
        self.content = content()
    }
    
    /// One row that wraps, as React's `flex-wrap` row does: Code Connect's
    /// Ellipsis composition is 385pt with 44pt links, wider than the 370pt
    /// column of a 402pt phone, and a row that cannot wrap squeezed
    /// "Previous" until its word broke.
    public var body: some View {
        KozmosPaginationRowLayout(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
            content
        }
        // In the middle of the room it is given, as React's.
        .frame(maxWidth: .infinity)
        .kozmosNamedRegion(label)
    }
}

/// React's PaginationContent, `flex flex-row flex-wrap justify-center
/// items-center gap-1`: each part keeps the size it asks for, a part that
/// would pass the end of the row starts the next one, and each row is
/// centred, its parts on its middle line, `spacing` apart both ways. A part
/// wider than the whole row is offered the row's width. Placement is
/// logical; SwiftUI mirrors it right to left.
struct KozmosPaginationRowLayout: Layout {
    var spacing: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let rows = arrange(width: proposal.width, subviews).1
        let height = rows.map(\.height).reduce(0, +) + spacing * CGFloat(max(rows.count - 1, 0))
        return CGSize(width: rows.map(\.width).max() ?? 0, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        // Arranged for the width offered, as the size was, so both passes
        // come out the same by construction: the bounds are the widest row's
        // width rounded to the screen's pixels, and arranged again for them
        // a part alone on that row could be measured narrower than it asks
        // to be, or the last part of a row pushed onto the next. With no
        // width offered the size was one row, and so is this. The bounds
        // give only the origin and the centre.
        let (sizes, rows) = arrange(width: proposal.width, subviews)
        var y = bounds.minY
        for row in rows {
            var x = bounds.minX + (bounds.width - row.width) / 2
            for index in row.indices {
                let size = sizes[index]
                subviews[index].place(at: CGPoint(x: x, y: y + (row.height - size.height) / 2),
                                      proposal: ProposedViewSize(size))
                x += size.width + spacing
            }
            y += row.height + spacing
        }
    }

    private struct Row {
        var indices: [Int] = []
        var width: CGFloat = 0
        var height: CGFloat = 0
    }

    /// Each part's size and the rows they make, for a width offered (none,
    /// or an infinite one, is one row).
    private func arrange(width: CGFloat?, _ subviews: Subviews) -> ([CGSize], [Row]) {
        let offered = width.flatMap { $0.isFinite ? $0 : nil }
        let sizes = measure(subviews, width: offered)
        return (sizes, rows(sizes, width: offered))
    }

    /// Each part's own size, or, for one wider than `width`, its size at `width`.
    private func measure(_ subviews: Subviews, width: CGFloat?) -> [CGSize] {
        subviews.map { subview in
            let ideal = subview.sizeThatFits(.unspecified)
            guard let width, ideal.width > width + 0.25 else { return ideal }
            return subview.sizeThatFits(ProposedViewSize(width: width, height: nil))
        }
    }

    private func rows(_ sizes: [CGSize], width: CGFloat?) -> [Row] {
        var rows: [Row] = []
        var current = Row()
        for (index, size) in sizes.enumerated() {
            let extended = current.indices.isEmpty ? size.width : current.width + spacing + size.width
            // A quarter point of slack: the row's own width, rounded to the
            // screen's pixels, comes back as its bounds.
            if let width, extended > width + 0.25, !current.indices.isEmpty {
                rows.append(current)
                current = Row(indices: [index], width: size.width, height: size.height)
            } else {
                current.indices.append(index)
                current.width = extended
                current.height = max(current.height, size.height)
            }
        }
        if !current.indices.isEmpty { rows.append(current) }
        return rows
    }
}

public struct KozmosPaginationLink: View {
    let isActive: Bool
    let text: String
    let action: () -> Void
    @Environment(\.kozmosAnalytics) var trackEvent
    @Environment(\.isEnabled) private var isEnabled
    
    public init(text: String, isActive: Bool = false, action: @escaping () -> Void) {
        self.text = text
        self.isActive = isActive
        self.action = action
    }

    private var shape: RoundedRectangle { RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl) }

    public var body: some View {
        Button(action: {
            trackEvent(KozmosAnalyticsEvent(eventName: "page_changed", component: "Pagination"))
            action()
        }) {
            // 44pt square, as React's touch link (Button's icon size), and
            // all of it hittable: a plain button's frame adds nothing without
            // a content shape, and an inactive link took a tap only on its
            // digit.
            Text(text)
                .kozmosFont(.small, weight: .medium)
                .frame(minWidth: 44, minHeight: 44)
                // A page's words are black, and the current one's theme 600,
                // with a line of it round the page's own ground (decision 308).
                .foregroundColor(!isEnabled ? KozmosDisabledLook.ink : isActive ? KozmosColors.primitivesColorsTheme600 : KozmosInk.default)
                .background(shape.fill(!isEnabled ? KozmosDisabledLook.fill : isActive ? KozmosColors.primitivesColorsBackground0 : Color.clear))
                .overlay(
                    shape.strokeBorder(!isActive ? Color.clear : isEnabled ? KozmosColors.primitivesColorsTheme600 : KozmosDisabledLook.edge, lineWidth: 1)
                )
                .contentShape(shape)
        }
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: shape))
    }
}

private extension View {
    /// The room at the ends of Previous and Next, as React's: 10 beside the
    /// chevron, which has clear room of its own in its box, and 16 beside the
    /// word.
    func kozmosPageStepRoom(chevronAt edge: HorizontalEdge) -> some View {
        padding(.leading, edge == .leading ? 10 : KozmosDimensions.primitivesLayoutSpacing200)
            .padding(.trailing, edge == .trailing ? 10 : KozmosDimensions.primitivesLayoutSpacing200)
    }
}

public struct KozmosPaginationPrevious: View {
    let label: String
    let action: () -> Void
    @Environment(\.isEnabled) private var isEnabled
    
    /// `label` is the word drawn beside the chevron, and what VoiceOver says:
    /// "Previous" by default, as React's; a product that translates passes
    /// its own. Before `action`, so a trailing closure still compiles.
    public init(label: String = "Previous", action: @escaping () -> Void) {
        self.label = label
        self.action = action
    }
    
    public var body: some View {
        Button(action: action) {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                KozmosPartMark("chevron-left", size: 16, growsWith: .caption, mirrored: true)
                Text(label)
                    .kozmosFont(.small, weight: .medium)
            }
            .kozmosPageStepRoom(chevronAt: .leading)
            // As tall as the page links, 44pt, as React's are (decision 82).
            // The borderless style takes a tap across the whole label.
            .frame(minHeight: 44)
            .foregroundColor(isEnabled ? KozmosInk.default : KozmosDisabledLook.ink)
            // Disabled, on the disabled fill, as a ghost Button is.
            .background(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl).fill(isEnabled ? Color.clear : KozmosDisabledLook.fill))
        }
        .kozmosBorderlessButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
    }
}

public struct KozmosPaginationNext: View {
    let label: String
    let action: () -> Void
    @Environment(\.isEnabled) private var isEnabled
    
    /// `label` is the word drawn beside the chevron, and what VoiceOver says:
    /// "Next" by default, as React's; a product that translates passes its
    /// own. Before `action`, so a trailing closure still compiles.
    public init(label: String = "Next", action: @escaping () -> Void) {
        self.label = label
        self.action = action
    }
    
    public var body: some View {
        Button(action: action) {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                Text(label)
                    .kozmosFont(.small, weight: .medium)
                KozmosPartMark("chevron-right", size: 16, growsWith: .caption, mirrored: true)
            }
            .kozmosPageStepRoom(chevronAt: .trailing)
            .frame(minHeight: 44)
            .foregroundColor(isEnabled ? KozmosInk.default : KozmosDisabledLook.ink)
            // Disabled, on the disabled fill, as a ghost Button is.
            .background(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl).fill(isEnabled ? Color.clear : KozmosDisabledLook.fill))
        }
        .kozmosBorderlessButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
    }
}

public struct KozmosPaginationEllipsis: View {
    public init() {}
    
    public var body: some View {
        KozmosPartMark(part: "DotsHorizontal", size: 16, growsWith: .body, upTo: KozmosPartMark.boxLimit)
            // Never drawn: VoiceOver reads the system's word for it, "More",
            // in the phone's language, as it did when the dots were a symbol.
            .accessibilityRepresentation { Image(systemName: "ellipsis") }
            .foregroundColor(KozmosColors.primitivesColorsForeground400)
            .frame(width: 36, height: 36)
    }
}
