import SwiftUI

/// The rail's width, its edge included. KozmosNavbar's `logoInset` column reads
/// it too (GAP-208), so the two can't part.
let kozmosRailWidth: CGFloat = 96

public enum KozmosSidebarVariant {
    case expanded
    case rail
}

/// The room above `KozmosSidebar`'s first slot, as React's `inset` (GAP-199).
public enum KozmosSidebarInset: Sendable, Hashable, CaseIterable {
    /// The top padded as the bottom is: 24.
    case `default`
    /// No room above the first slot, so it starts at the sidebar's top edge:
    /// a rail's first item flush under a fixed header, as Pointr Cloud draws
    /// its side menu. The bottom keeps its 24.
    case flush
}

public struct KozmosSidebar<Content: View>: View {
    let variant: KozmosSidebarVariant
    let inset: KozmosSidebarInset
    let collapsible: Bool
    let header: AnyView?
    let content: Content
    let tools: AnyView?
    let footer: AnyView?

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    /// - Parameter collapsible: The width moves as `variant` changes between
    ///   expanded and the rail (GAP-453), in 0.15 s, and at once where Reduce
    ///   Motion is on. Only the width moves: what is inside takes its new form
    ///   at once. False leaves the change to your own `withAnimation`, if any.
    public init(
        variant: KozmosSidebarVariant = .expanded,
        inset: KozmosSidebarInset = .default,
        collapsible: Bool = false,
        @ViewBuilder content: () -> Content
    ) {
        self.variant = variant
        self.inset = inset
        self.collapsible = collapsible
        self.header = nil
        self.content = content()
        self.tools = nil
        self.footer = nil
    }

    /// - Parameter collapsible: The width moves as `variant` changes, as above.
    public init<Header: View, Tools: View, Footer: View>(
        variant: KozmosSidebarVariant = .expanded,
        inset: KozmosSidebarInset = .default,
        collapsible: Bool = false,
        @ViewBuilder header: () -> Header,
        @ViewBuilder navigation: () -> Content,
        @ViewBuilder tools: () -> Tools,
        @ViewBuilder footer: () -> Footer
    ) {
        self.variant = variant
        self.inset = inset
        self.collapsible = collapsible
        self.header = AnyView(header())
        self.content = navigation()
        self.tools = AnyView(tools())
        self.footer = AnyView(footer())
    }

    public var body: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing0) {
            VStack(alignment: stackAlignment, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
                if let header = header {
                    header
                        .frame(maxWidth: .infinity, alignment: contentAlignment)
                }

                ScrollView {
                    content
                        .frame(maxWidth: .infinity, alignment: contentAlignment)
                }
                .frame(maxHeight: .infinity)

                if let tools = tools {
                    tools
                        .frame(maxWidth: .infinity, alignment: contentAlignment)
                }

                if let footer = footer {
                    footer
                        .frame(maxWidth: .infinity, alignment: contentAlignment)
                }
            }
            .padding(.horizontal, horizontalPadding)
            // Flush, the first slot starts at the top edge (GAP-199). React
            // drops its navigation's own 16 there too, on a rail with no
            // header; this navigation has none, so the 24 is all there is.
            .padding(.top, inset == .flush ? 0 : KozmosDimensions.primitivesLayoutSpacing300)
            .padding(.bottom, KozmosDimensions.primitivesLayoutSpacing300)
            // The edge is inside the width, as a CSS border is, so what the
            // sidebar holds ends where the edge begins.
            .padding(.trailing, 1)
            // What is inside takes its new form at once, as the web's does,
            // and the width alone moves to it.
            .animation(nil, value: moves)
            .frame(width: collapsible ? nil : width)
            .modifier(KozmosSidebarWidth(width: collapsible ? width : nil))
            .animation(reduceMotion ? nil : KozmosMotion.quick, value: moves)
            .frame(maxHeight: .infinity)
            .background(KozmosColors.semanticsSurface0)
            // Its 1pt edge, in the border role, at the trailing side: the
            // right, and the left in a right-to-left layout.
            .overlay(
                Rectangle()
                    .frame(width: 1)
                    .foregroundColor(KozmosColors.semanticsBorderSubtle),
                alignment: .trailing
            )

            Spacer()
        }
    }

    /// What the width moves on: the variant, and nothing that ever changes in a
    /// sidebar that is not `collapsible`, whose caller's animation stands.
    private var moves: KozmosSidebarVariant? { collapsible ? variant : nil }

    /// The rail is 96pt, its edge included, and its KozmosNavigationItems
    /// fill it (decision 42), so it has no horizontal padding.
    private var width: CGFloat {
        variant == .rail ? kozmosRailWidth : 256
    }

    private var horizontalPadding: CGFloat {
        variant == .rail ? 0 : KozmosDimensions.primitivesLayoutSpacing200
    }

    private var stackAlignment: HorizontalAlignment {
        variant == .rail ? .center : .leading
    }

    private var contentAlignment: Alignment {
        variant == .rail ? .center : .leading
    }
}

/// A width that is laid out at every step of the way, as the web's transition
/// is, so what stands beside the sidebar moves with its edge. A plain `frame`
/// is laid out at its last width at once, and only what is drawn in it moves.
private struct KozmosSidebarWidth: ViewModifier, Animatable {
    /// Nil sets none.
    var width: CGFloat?

    var animatableData: CGFloat {
        get { width ?? 0 }
        set { if width != nil { width = newValue } }
    }

    func body(content: Content) -> some View {
        content.frame(width: width)
    }
}
