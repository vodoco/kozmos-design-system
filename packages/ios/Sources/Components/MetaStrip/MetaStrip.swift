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
/// different kind of thing.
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
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 0) {
                ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                    if index > 0 {
                        Rectangle()
                            .fill(KozmosColors.semanticsBorderSubtle)
                            .frame(width: 1)
                    }
                    tile(item)
                }
            }
            // As tall as the tallest tile, so that the rules between them
            // reach from edge to edge when large text makes the strip taller.
            .fixedSize(horizontal: false, vertical: true)
        }
        .fixedSize(horizontal: false, vertical: true)
        .background(KozmosColors.primitivesColorsBackground0)
        .overlay(alignment: .top) { divider }
        .overlay(alignment: .bottom) { divider }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(accessibilityLabel)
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
        .frame(minWidth: Self.minTileWidth, minHeight: Self.height, maxHeight: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(item.label)
        .accessibilityValue(item.value)
    }

    private static let height: CGFloat = 64
    private static let minTileWidth: CGFloat = 128
}
