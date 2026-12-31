import SwiftUI

public enum KozmosOverlayPosition {
    case topLeft, topRight, bottomLeft, bottomRight, topCenter, bottomCenter
    /// Logical corners: start/end follow the interface direction.
    case topStart, topEnd, bottomStart, bottomEnd

    func alignment(in direction: LayoutDirection) -> Alignment {
        let rtl = direction == .rightToLeft
        switch self {
        case .topLeft: return rtl ? .topTrailing : .topLeading
        case .topRight: return rtl ? .topLeading : .topTrailing
        case .bottomLeft: return rtl ? .bottomTrailing : .bottomLeading
        case .bottomRight: return rtl ? .bottomLeading : .bottomTrailing
        case .topStart: return .topLeading
        case .topEnd: return .topTrailing
        case .bottomStart: return .bottomLeading
        case .bottomEnd: return .bottomTrailing
        case .topCenter: return .top
        case .bottomCenter: return .bottom
        }
    }
}

/// What floats over the map in one of its corners or on an edge, 16 from the
/// map's edges and inside the safe area, and at most 352 wide.
///
/// `collisionInsets` is more room for what stands at the map's edges, the map
/// engine's compass or its credits: each physical edge is added to the 16. In
/// the middle the content stays centred on the map, and is narrower by both
/// sides'.
public struct KozmosMapOverlay<Content: View>: View {
    public var position: KozmosOverlayPosition
    public var collisionInsets: KozmosMapCollisionInsets
    public var content: () -> Content
    @Environment(\.layoutDirection) private var layoutDirection

    public init(
        position: KozmosOverlayPosition = .topLeft,
        collisionInsets: KozmosMapCollisionInsets = .zero,
        @ViewBuilder content: @escaping () -> Content
    ) {
        self.position = position
        self.collisionInsets = collisionInsets
        self.content = content
    }

    public var body: some View {
        let alignment = position.alignment(in: layoutDirection)
        let clearance = clearance

        // ZStack mathematically mimics `absolute z-50` bounds natively isolating domain components
        ZStack(alignment: alignment) {
            KozmosColors.primitivesColorsBackground0.opacity(0.0001) // Transparent hit box forcing strict ZStack global projection coordinates 
                .ignoresSafeArea()
                .allowsHitTesting(false) // CRITICAL: Ensures the projection layer DOES NOT intercept map gestures!
            
            content()
                // 16 from the map on every side, inside the safe area, as the
                // web's: it was 48 from the bottom.
                .padding(KozmosDimensions.primitivesLayoutSpacing200)
                .padding(clearance)
                // `md:w-96` analog limits. The frame takes the width it is
                // offered up to them, so it holds content of its own width in
                // the overlay's corner, not in its own middle (GAP-553).
                .frame(maxWidth: 384 + clearance.leading + clearance.trailing, alignment: alignment)
        }
    }

    /// `collisionInsets` from the reading direction's start and end. Less than
    /// 0, or no number, is none.
    private var clearance: EdgeInsets {
        func length(_ value: Double) -> CGFloat { value.isFinite ? CGFloat(max(0, value)) : 0 }
        var left = length(collisionInsets.left), right = length(collisionInsets.right)
        if position == .topCenter || position == .bottomCenter {
            left = (left + right) / 2
            right = left
        }
        let rtl = layoutDirection == .rightToLeft
        return EdgeInsets(top: length(collisionInsets.top), leading: rtl ? right : left,
                          bottom: length(collisionInsets.bottom), trailing: rtl ? left : right)
    }
}
