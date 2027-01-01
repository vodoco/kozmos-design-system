import SwiftUI

/// The way to a page: its titles in order, the last one the page itself. A
/// trail wider than its room goes on to a new row, so the page the visitor is
/// on is always there to read.
public struct KozmosBreadcrumb: View {
    let items: [String]
    let onSelect: (Int) -> Void
    let separator: AnyView?
    /// A row's height, at the reader's text size: a chevron stands on the
    /// middle of the words beside it.
    @ScaledMetric(wrappedValue: KozmosTextStep.small.line, relativeTo: KozmosTextStep.small.curve) private var line: CGFloat
    /// The chevron's size, and a `KozmosIcon`'s in its place, whatever size
    /// that was asked for, as the web's CSS holds one.
    private static let markSize: CGFloat = 14
    @ScaledMetric(wrappedValue: markSize, relativeTo: .caption) private var mark: CGFloat

    public init(items: [String], onSelect: @escaping (Int) -> Void) {
        self.items = items
        self.onSelect = onSelect
        self.separator = nil
    }

    /// The same, with a `separator` of your own between the titles in place
    /// of the chevron (GAP-410): a slash, or a `KozmosIcon`, which takes the
    /// chevron's size. It is decoration, in the muted colour, foreground/400.
    /// A mark that points is yours to turn right to left.
    public init<Separator: View>(items: [String], onSelect: @escaping (Int) -> Void, @ViewBuilder separator: () -> Separator) {
        self.items = items
        self.onSelect = onSelect
        self.separator = AnyView(separator())
    }

    public var body: some View {
        FlowLayout(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            ForEach(0..<items.count, id: \.self) { index in
                Button(action: {
                    onSelect(index)
                }) {
                    Text(items[index])
                        .kozmosFont(.small)
                        .foregroundColor(index == items.count - 1 ? KozmosInk.default : KozmosColors.primitivesColorsForeground400)
                }
                .kozmosBorderlessButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusMarker))
                .disabled(index == items.count - 1)
                // The page the visitor is on, as React's `aria-current="page"`:
                // selected is the platform's word for the current item of a
                // set, as the bottom navigation's current tab is.
                .accessibilityAddTraits(index == items.count - 1 ? .isSelected : [])
                
                if index < items.count - 1 {
                    // Decoration, as React's aria-hidden separator.
                    Group {
                        if let separator {
                            separator
                                .kozmosFont(.small)
                                .environment(\.kozmosIconHostInk, KozmosColors.primitivesColorsForeground400)
                                .environment(\.kozmosIconHostSize, mark.rounded())
                                .accessibilityHidden(true)
                        } else {
                            KozmosPartMark("chevron-right", size: Self.markSize, growsWith: .caption, mirrored: true)
                        }
                    }
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .frame(height: line)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
