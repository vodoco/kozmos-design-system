import SwiftUI

/// Abstract shape bridging the native ActivityKit Dynamic Island constraints.
public struct KozmosDynamicIsland<Expanded: View, CompactLeading: View, CompactTrailing: View, Minimal: View>: View {
    public enum IslandState {
        case compact
        case expanded
        case minimal
    }
    
    public let state: IslandState
    public let expandedContent: () -> Expanded
    public let compactLeading: () -> CompactLeading
    public let compactTrailing: () -> CompactTrailing
    public let minimalContent: () -> Minimal
    /// Whether the compact leading slot is the island's own 16 icon, drawn
    /// from `compactLeadingIcon`, rather than a view of the caller's.
    let compactLeadingIsIcon: Bool
    
    public init(
        state: IslandState = .compact,
        @ViewBuilder expandedContent: @escaping () -> Expanded,
        @ViewBuilder compactLeading: @escaping () -> CompactLeading,
        @ViewBuilder compactTrailing: @escaping () -> CompactTrailing,
        @ViewBuilder minimalContent: @escaping () -> Minimal
    ) {
        self.state = state
        self.expandedContent = expandedContent
        self.compactLeading = compactLeading
        self.compactTrailing = compactTrailing
        self.minimalContent = minimalContent
        self.compactLeadingIsIcon = false
    }
    
    public var body: some View {
        ZStack {
            // Expanded
            if state == .expanded {
                expandedContent()
                    .padding()
                    .frame(width: 360, height: 160)
                    .background(Color.black)
                    .clipShape(RoundedRectangle(cornerRadius: 32, style: .continuous))
                    .transition(.scale.combined(with: .opacity))
            }
            
            // Compact Mode: a 240 × 44 capsule, as React and Compose draw it.
            // It was 36 high and as wide as its container until 2026-09-22.
            if state == .compact {
                HStack(spacing: 8) {
                    compactLeading()
                    Spacer()
                    compactTrailing()
                }
                // An icon at the start, `compactLeadingIcon`, is concentric
                // with the capsule's round end, (44 - 16) / 2 = 14 from it
                // (GAP-341, decision 238). A view of the caller's may be
                // words, which keep 16, as the trailing slot's do.
                .padding(.leading, compactLeadingIsIcon ? 14 : 16)
                .padding(.trailing, 16)
                .frame(width: 240, height: 44)
                .background(Color.black)
                .clipShape(Capsule())
                .transition(.scale.combined(with: .opacity))
            }
            
            // Minimal Mode: a 56 circle, as React and Compose draw it (48
            // until 2026-09-22).
            if state == .minimal {
                minimalContent()
                    .frame(width: 56, height: 56)
                    .background(Color.black)
                    .clipShape(Circle())
                    .transition(.scale.combined(with: .opacity))
            }
        }
        .animation(.spring(response: 0.3, dampingFraction: 0.7, blendDuration: 0), value: state)
        // The island is black in both themes, so what sits in it reads from
        // the dark scheme. Scoped through the environment: until 2026-09-22
        // this was `.preferredColorScheme(.dark)`, which sets the scheme of
        // the whole window the island is in, not the island's.
        .environment(\.colorScheme, .dark)
    }
}

extension KozmosDynamicIsland where CompactLeading == KozmosIcon {
    /// A compact island that starts with a Kozmos icon, drawn at 16 and
    /// concentric with the capsule's round end, 14 from it (GAP-341). The web
    /// tells an icon from words by itself; a view here cannot be read, so an
    /// icon is named instead.
    public init(
        state: IslandState = .compact,
        compactLeadingIcon: String,
        @ViewBuilder expandedContent: @escaping () -> Expanded,
        @ViewBuilder compactTrailing: @escaping () -> CompactTrailing,
        @ViewBuilder minimalContent: @escaping () -> Minimal
    ) {
        self.state = state
        self.expandedContent = expandedContent
        self.compactLeading = { KozmosIcon(compactLeadingIcon, size: .sm) }
        self.compactTrailing = compactTrailing
        self.minimalContent = minimalContent
        self.compactLeadingIsIcon = true
    }
}
