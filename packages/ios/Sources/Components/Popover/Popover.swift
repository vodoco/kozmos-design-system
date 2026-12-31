import SwiftUI

/// The side of its anchor the popover opens on, as React's `side`: physical,
/// so `left` is the left whichever way the view runs (Radix). Where it has no
/// room there and more on the opposite side, it opens on that one.
public enum KozmosPopoverSide: String, CaseIterable {
    case top
    case right
    case bottom
    case left

    /// The edge SwiftUI's `popover(arrowEdge:)` is given for this side, which
    /// names a different thing on each platform (GAP-384). On a Mac it is
    /// NSPopover's preferred edge, the anchor's edge the popover opens by,
    /// and leading and trailing stay left and right whichever way the view
    /// runs. On iOS it is the edge of the popover its arrow is on: `top`
    /// gives an arrow pointing up, so a popover below its anchor, and leading
    /// and trailing follow the layout direction, leading an arrow pointing
    /// left when the view runs left to right and right when it runs right to
    /// left. From iOS 18.1 the popover keeps to the one side asked.
    func arrowEdge(in direction: LayoutDirection) -> Edge {
        #if os(iOS)
        let rightToLeft = direction == .rightToLeft
        switch self {
        case .top: return .bottom
        case .right: return rightToLeft ? .trailing : .leading
        case .bottom: return .top
        case .left: return rightToLeft ? .leading : .trailing
        }
        #else
        switch self {
        case .top: return .top
        case .right: return .trailing
        case .bottom: return .bottom
        case .left: return .leading
        }
        #endif
    }
}

public struct KozmosPopover<PopoverContent: View>: ViewModifier {
    @Binding var isPresented: Bool
    let side: KozmosPopoverSide
    let title: String?
    let description: String?
    let popoverContent: () -> PopoverContent
    /// False refuses every dismissal but the caller's own (decision 273): a
    /// tap outside leaves the popover open, as the system's
    /// `interactiveDismissDisabled` makes it, and the caller's `isPresented`
    /// still closes it. True writes nothing, so a caller's own
    /// `interactiveDismissDisabled` in the content still holds.
    let dismissible: Bool
    /// On iOS, on whichever side UIKit has room for it (`kozmosPanelPopover`).
    var anySide = false
    @Environment(\.layoutDirection) private var layoutDirection
    #if os(iOS)
    @Environment(\.self) private var environment
    @State private var place = KozmosPopoverPlace()
    /// Turned once the anchor of a popover that is open as it appears has a
    /// place: opened before, it could not tell which side has room.
    @State private var isPlaced = false
    #endif

    public init(
        isPresented: Binding<Bool>,
        side: KozmosPopoverSide = .top,
        dismissible: Bool = true,
        @ViewBuilder content: @escaping () -> PopoverContent
    ) {
        self._isPresented = isPresented
        self.side = side
        self.title = nil
        self.description = nil
        self.dismissible = dismissible
        self.popoverContent = content
    }

    public init(
        isPresented: Binding<Bool>,
        side: KozmosPopoverSide = .top,
        title: String,
        description: String? = nil,
        dismissible: Bool = true
    ) where PopoverContent == EmptyView {
        self._isPresented = isPresented
        self.side = side
        self.title = title
        self.description = description
        self.dismissible = dismissible
        self.popoverContent = { EmptyView() }
    }
    
    public func body(content: Content) -> some View {
        content
            #if os(iOS)
            .background(GeometryReader { geometry in
                let frame = geometry.frame(in: .global)
                Color.clear
                    .onAppear {
                        place.anchor = frame
                        if isPresented { isPlaced = true }
                    }
                    .onChange(of: frame) { place.anchor = $0 }
            })
            #endif
            .popover(isPresented: presented, arrowEdge: arrowEdge) {
                if #available(iOS 16.4, macOS 13.3, *) {
                    popoverBody
                        .presentationCompactAdaptation(.popover)
                        .kozmosRefusesInteractiveDismiss(!dismissible)
                } else {
                    popoverBody
                        .kozmosRefusesInteractiveDismiss(!dismissible)
                }
            }
    }

    private var presented: Binding<Bool> {
        #if os(iOS)
        let isPlaced = isPlaced || place.anchor != nil
        return Binding(get: { isPresented && isPlaced }, set: { isPresented = $0 })
        #else
        return $isPresented
        #endif
    }

    private var arrowEdge: Edge? {
        #if os(iOS)
        if anySide { return nil }
        let side = place.side(side, isPresented: isPresented) { popoverBody.environment(\.self, environment) }
        #endif
        return side.arrowEdge(in: layoutDirection)
    }

    @ViewBuilder
    var popoverBody: some View {
        if let title {
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                Text(title)
                    .kozmosFont(.small, weight: .medium)
                    .foregroundColor(KozmosInk.default)

                if let description {
                    Text(description)
                        .kozmosFont(.small)
                        .foregroundColor(KozmosColors.primitivesColorsForeground400)
                }
            }
            // As tall as its words: offered less, they were cut in a popover
            // with room to spare.
            .fixedSize(horizontal: false, vertical: true)
            .padding(KozmosDimensions.primitivesLayoutSpacing200)
            .frame(width: 288, alignment: .leading)
            .background(KozmosColors.semanticsSurface0)
        } else {
            popoverContent()
        }
    }
}

extension View {
    /// A picker's panel (decision 258) in Kozmos's Popover: below its field
    /// on a Mac, and on iOS on whichever side UIKit has room for it, as
    /// React's Popover flips to the side with room. From iOS 18.1 SwiftUI
    /// keeps a popover given an arrow edge on that one side, however little
    /// room it has: with the bottom edge's arrow, above the field, so a field
    /// near the top of the screen opened a sliver of its calendar. On iOS it
    /// names no edge.
    func kozmosPanelPopover<Content: View>(
        isPresented: Binding<Bool>,
        @ViewBuilder content: @escaping () -> Content
    ) -> some View {
        var popover = KozmosPopover(isPresented: isPresented, side: .bottom, content: content)
        popover.anySide = true
        return modifier(popover)
    }
}

public extension View {
    func kozmosPopover<Content: View>(
        isPresented: Binding<Bool>,
        side: KozmosPopoverSide = .top,
        dismissible: Bool = true,
        @ViewBuilder content: @escaping () -> Content
    ) -> some View {
        self.modifier(KozmosPopover(isPresented: isPresented, side: side, dismissible: dismissible, content: content))
    }

    func kozmosPopover(
        isPresented: Binding<Bool>,
        side: KozmosPopoverSide = .top,
        title: String,
        description: String? = nil,
        dismissible: Bool = true
    ) -> some View {
        self.modifier(
            KozmosPopover<EmptyView>(
                isPresented: isPresented,
                side: side,
                title: title,
                description: description,
                dismissible: dismissible
            )
        )
    }
}
