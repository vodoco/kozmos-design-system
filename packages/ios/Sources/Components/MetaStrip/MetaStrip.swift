import SwiftUI

/// One fact in a `KozmosMetaStrip`: a label and the value it describes.
///
/// The label is not optional even when it is not drawn. A tile reading `$$$$`
/// or `4.5` is clear to someone looking at it and meaningless to someone
/// listening, so the label always reaches VoiceOver.
public struct KozmosMetaStripItem: Identifiable {
    public let id: String
    public let label: String
    public let value: String
    public let showLabel: Bool
    public let systemImage: String?
    let icon: AnyView?

    public init(
        id: String? = nil,
        label: String,
        value: String,
        showLabel: Bool = false,
        systemImage: String? = nil
    ) {
        self.id = id ?? label
        self.label = label
        self.value = value
        self.showLabel = showLabel
        self.systemImage = systemImage
        self.icon = nil
    }

    /// The same, with an `icon` before the value, in its colour (GAP-438):
    /// pass a `KozmosIcon`. It is decoration: the label says what it shows.
    /// `systemImage` is for a symbol of the system's instead.
    public init<Icon: View>(
        id: String? = nil,
        label: String,
        value: String,
        showLabel: Bool = false,
        @ViewBuilder icon: () -> Icon
    ) {
        self.id = id ?? label
        self.label = label
        self.value = value
        self.showLabel = showLabel
        self.systemImage = nil
        // An empty slot is no icon, and leaves no room for one.
        let icon = icon()
        self.icon = icon is EmptyView ? nil : AnyView(icon)
    }
}

/// A row of small facts about one thing, each a label and a value.
///
/// Measured from the SDK's POI detail card (`HbFSXhCPxKUy2fWa5x9TKO`, node
/// `241:4772`, 2026-09-14): a 64-tall strip of bordered tiles. It scrolls
/// rather than wrapping, because a fact tile on a second row reads as a
/// different kind of thing. Facts that fit share its width between them.
///
/// Domain-neutral: it knows about facts, not about places.
public struct KozmosMetaStrip: View {
    private let items: [KozmosMetaStripItem]
    private let accessibilityLabel: String

    public init(_ accessibilityLabel: String, items: [KozmosMetaStripItem]) {
        self.accessibilityLabel = accessibilityLabel
        self.items = items
    }

    public var body: some View {
        ViewThatFits(in: .horizontal) {
            facts
            ScrollView(.horizontal, showsIndicators: false) { facts }
        }
        .fixedSize(horizontal: false, vertical: true)
        .background(KozmosColors.primitivesColorsBackground0)
        .overlay(alignment: .top) { divider }
        .overlay(alignment: .bottom) { divider }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(accessibilityLabel)
    }

    private var facts: some View {
        KozmosMetaStripLayout {
            ForEach(items) { tile($0) }
            ForEach(items.dropFirst()) { _ in Rectangle().fill(KozmosColors.semanticsBorderSubtle) }
        }
    }

    private var divider: some View {
        Rectangle()
            .fill(KozmosColors.semanticsBorderSubtle)
            .frame(height: 1)
    }

    func tile(_ item: KozmosMetaStripItem) -> some View {
        VStack(spacing: 2) {
            HStack(spacing: 4) {
                if let icon = item.icon {
                    icon
                        .foregroundColor(KozmosInk.default)
                        .environment(\.kozmosIconHostInk, KozmosInk.default)
                        .accessibilityHidden(true)
                }
                if let systemImage = item.systemImage {
                    Image(systemName: systemImage)
                        .font(.system(size: 16))
                        .accessibilityHidden(true)
                }
                Text(item.value)
                    .kozmosFont(.body, weight: .medium)
                    .foregroundColor(KozmosInk.default)
            }
            if item.showLabel {
                Text(item.label)
                    .kozmosFont(.caption)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
            }
        }
        .padding(.horizontal, 16)
        .frame(minWidth: Self.minTileWidth, maxWidth: .infinity, minHeight: Self.height, maxHeight: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(item.label)
        .accessibilityValue(item.value)
    }

    private static let height: CGFloat = 64
    private static let minTileWidth: CGFloat = 128
}

/// The facts side by side with a line between them, each as tall as the
/// tallest: large text makes the strip taller, and the lines still reach from
/// edge to edge. They share a strip with room to spare, as the web's do; with
/// none each keeps its own width. The lines come after the facts.
private struct KozmosMetaStripLayout: Layout {
    private static let line: CGFloat = 1

    /// Equal shares of `room`, but for a fact that needs more than its share,
    /// which keeps its own width. With no room to spare, each its own.
    private func widths(_ facts: Subviews.SubSequence, _ width: CGFloat?) -> [CGFloat] {
        let own = facts.map { $0.sizeThatFits(.unspecified).width }
        let room = (width.flatMap { $0.isFinite ? $0 : nil } ?? 0) - Self.line * CGFloat(max(0, own.count - 1))
        guard !own.isEmpty, own.reduce(0, +) < room else { return own }
        var sharing = Array(own.indices), left = room
        while true {
            let share = left / CGFloat(sharing.count), wide = sharing.filter { own[$0] > share }
            if wide.isEmpty { return own.indices.map { sharing.contains($0) ? share : own[$0] } }
            left -= wide.reduce(0) { $0 + own[$1] }
            sharing.removeAll(where: wide.contains)
        }
    }

    private func facts(_ subviews: Subviews) -> Subviews.SubSequence { subviews.prefix((subviews.count + 1) / 2) }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let facts = facts(subviews), widths = widths(facts, proposal.width)
        let height = zip(facts, widths).map { $0.sizeThatFits(ProposedViewSize(width: $1, height: nil)).height }.max() ?? 0
        return CGSize(width: widths.reduce(0, +) + Self.line * CGFloat(max(0, widths.count - 1)), height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let facts = facts(subviews), lines = Array(subviews.dropFirst(facts.count))
        var x = bounds.minX
        for (index, width) in widths(facts, bounds.width).enumerated() {
            facts[facts.startIndex + index].place(at: CGPoint(x: x, y: bounds.minY), proposal: ProposedViewSize(width: width, height: bounds.height))
            x += width
            guard index < lines.count else { continue }
            lines[index].place(at: CGPoint(x: x, y: bounds.minY), proposal: ProposedViewSize(width: Self.line, height: bounds.height))
            x += Self.line
        }
    }
}
