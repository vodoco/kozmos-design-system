import SwiftUI

/// The island's sizes, Apple's (decision 240, 9 Dec 2026: GAP-343,
/// GAP-346): the HIG's Live Activities > Specifications > iOS dimensions,
/// in points, as React, Vue, Compose and Figma draw them.
enum KozmosDynamicIslandMetrics {
    /// Apple gives the compact regions' widths (52.33 and 62.33), not a
    /// total, so the capsule keeps 240.
    static let compactWidth: CGFloat = 240
    static let compactHeight: CGFloat = 36.67
    static let minimalMinWidth: CGFloat = 36.67
    static let minimalMaxWidth: CGFloat = 45
    static let minimalHeight: CGFloat = 36.67
    /// The expanded card is its container less 11 at each side: 371 on a
    /// 393 window, at most 408.
    static let expandedInset: CGFloat = 11
    static let expandedMaxWidth: CGFloat = 408
    static let expandedMinHeight: CGFloat = 84
    static let expandedMaxHeight: CGFloat = 160
    static let expandedRadius: CGFloat = 32
    /// What the expanded content and the compact ends keep from the edge.
    static let padding: CGFloat = 16
    /// Between the expanded regions' rows, and between the two ends.
    static let regionSpacing: CGFloat = 8
    /// A 16 glyph that starts the compact leading slot is concentric with
    /// the capsule's round end: (36.67 - 16) / 2 from it (decision 238,
    /// GAP-341).
    static let compactGlyphInset: CGFloat = (compactHeight - 16) / 2
}

/// Abstract shape bridging the native ActivityKit Dynamic Island constraints.
public struct KozmosDynamicIsland<Expanded: View, CompactLeading: View, CompactTrailing: View, Minimal: View>: View {
    public enum IslandState {
        case compact
        case expanded
        case minimal
    }
    
    public let state: IslandState
    /// Whether a new state is said to VoiceOver (GAP-333).
    let live: Bool
    public let expandedContent: () -> Expanded
    public let compactLeading: () -> CompactLeading
    public let compactTrailing: () -> CompactTrailing
    public let minimalContent: () -> Minimal
    /// Whether the compact leading slot is the island's own 16 icon, drawn
    /// from `compactLeadingIcon`, rather than a view of the caller's.
    let compactLeadingIsIcon: Bool

    /// GAP-344: under Reduce Motion the island changes state at once.
    @KozmosReduceMotion private var reduceMotion
    /// On the elements of the state that comes in, while its words are read.
    @State private var mark: String?

    /// `live`, on by default, has VoiceOver say a new state's words, politely
    /// and once: the island stands away from its focus. Words that change
    /// while the state stays, a distance counting down, are not said. Pass
    /// false where the app says its turns itself, with
    /// `KozmosNavigationAnnouncer`, so nothing is said twice: React's
    /// `aria-live="off"`.
    public init(
        state: IslandState = .compact,
        live: Bool = true,
        @ViewBuilder expandedContent: @escaping () -> Expanded,
        @ViewBuilder compactLeading: @escaping () -> CompactLeading,
        @ViewBuilder compactTrailing: @escaping () -> CompactTrailing,
        @ViewBuilder minimalContent: @escaping () -> Minimal
    ) {
        self.state = state
        self.live = live
        self.expandedContent = expandedContent
        self.compactLeading = compactLeading
        self.compactTrailing = compactTrailing
        self.minimalContent = minimalContent
        self.compactLeadingIsIcon = false
    }

    /// The motion between states: a spring, or none under Reduce Motion
    /// (GAP-344), as the web stops under `prefers-reduced-motion`.
    static func stateAnimation(reduceMotion: Bool) -> Animation? {
        reduceMotion ? nil : .spring(response: 0.3, dampingFraction: 0.7, blendDuration: 0)
    }
    
    public var body: some View {
        let m = KozmosDynamicIslandMetrics.self
        ZStack {
            // Expanded: the container less 11 at each side, at most 408, and
            // as tall as its content, from 84 to 160; content beyond 160 is
            // clipped, as iOS clips it. The content keeps 16 from the edge.
            if state == .expanded {
                expandedContent()
                    .kozmosDynamicIslandMark(mark)
                    .padding(m.padding)
                    .frame(maxWidth: .infinity, alignment: .topLeading)
                    // The content at its own height for the card's width…
                    .fixedSize(horizontal: false, vertical: true)
                    // …held between 84 and 160, top first: asked for no
                    // height, the frame takes its content's, clamped.
                    .frame(minHeight: m.expandedMinHeight, maxHeight: m.expandedMaxHeight, alignment: .top)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: m.expandedMaxWidth)
                    .background(Color.black)
                    .clipShape(RoundedRectangle(cornerRadius: m.expandedRadius, style: .continuous))
                    .padding(.horizontal, m.expandedInset)
                    .transition(.scale.combined(with: .opacity))
            }
            
            // Compact Mode: a 240 × 36.67 capsule (decision 240), as React
            // and Compose draw it. It was 44 tall until 9 Dec 2026, and 36
            // high and as wide as its container until 2026-09-22.
            if state == .compact {
                HStack(spacing: m.regionSpacing) {
                    compactLeading()
                    Spacer()
                    compactTrailing()
                }
                .kozmosDynamicIslandMark(mark)
                // An icon at the start, `compactLeadingIcon`, is concentric
                // with the capsule's round end, (36.67 - 16) / 2 from it
                // (GAP-341, decision 238). A view of the caller's may be
                // words, which keep 16, as the trailing slot's do.
                .padding(.leading, compactLeadingIsIcon ? m.compactGlyphInset : m.padding)
                .padding(.trailing, m.padding)
                .frame(width: m.compactWidth, height: m.compactHeight)
                .background(Color.black)
                .clipShape(Capsule())
                .transition(.scale.combined(with: .opacity))
            }
            
            // Minimal Mode: 36.67 tall, and as wide as its content from
            // 36.67, a circle, to 45, an oval; clipped beyond (decision 240).
            // It was a 56 circle until 9 Dec 2026.
            if state == .minimal {
                minimalContent()
                    .kozmosDynamicIslandMark(mark)
                    .fixedSize()
                    .frame(minWidth: m.minimalMinWidth, maxWidth: m.minimalMaxWidth)
                    .fixedSize(horizontal: true, vertical: false)
                    .frame(height: m.minimalHeight)
                    .background(Color.black)
                    .clipShape(Capsule())
                    .transition(.scale.combined(with: .opacity))
            }
        }
        .animation(Self.stateAnimation(reduceMotion: reduceMotion), value: state)
        .modifier(KozmosDynamicIslandSaid(state: state, live: live, mark: $mark))
        // The island is black in both themes, so what sits in it reads from
        // the dark scheme. Scoped through the environment: until 2026-09-22
        // this was `.preferredColorScheme(.dark)`, which sets the scheme of
        // the whole window the island is in, not the island's.
        .environment(\.colorScheme, .dark)
    }
}

/// The expanded island's regions, as ActivityKit's
/// `DynamicIslandExpandedRegion`s (decision 240): leading and trailing at the
/// two ends of a top row, center under them, and bottom across the full
/// width, last, 8 apart. A region given as `EmptyView` is left out, and the
/// top row with it when both its ends are.
public struct KozmosDynamicIslandExpandedRegions<Leading: View, Trailing: View, Center: View, Bottom: View>: View {
    let leading: () -> Leading
    let trailing: () -> Trailing
    let center: () -> Center
    let bottom: () -> Bottom

    public init(
        @ViewBuilder leading: @escaping () -> Leading,
        @ViewBuilder trailing: @escaping () -> Trailing,
        @ViewBuilder center: @escaping () -> Center,
        @ViewBuilder bottom: @escaping () -> Bottom
    ) {
        self.leading = leading
        self.trailing = trailing
        self.center = center
        self.bottom = bottom
    }

    public var body: some View {
        let spacing = KozmosDynamicIslandMetrics.regionSpacing
        VStack(alignment: .leading, spacing: spacing) {
            if Leading.self != EmptyView.self || Trailing.self != EmptyView.self {
                HStack(spacing: spacing) {
                    leading()
                    Spacer(minLength: 0)
                    trailing()
                }
            }
            if Center.self != EmptyView.self {
                center()
                    .frame(maxWidth: .infinity, alignment: .center)
            }
            if Bottom.self != EmptyView.self {
                bottom()
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
    }
}

extension KozmosDynamicIsland {
    /// An island whose expanded content is ActivityKit's four regions
    /// (decision 240): `expandedLeading` and `expandedTrailing` at the ends
    /// of a top row, `expandedCenter` under them, `expandedBottom` across the
    /// width, last. Pass `{ EmptyView() }` for a region you leave out.
    public init<Leading: View, Trailing: View, Center: View, Bottom: View>(
        state: IslandState = .compact,
        live: Bool = true,
        @ViewBuilder expandedLeading: @escaping () -> Leading,
        @ViewBuilder expandedTrailing: @escaping () -> Trailing,
        @ViewBuilder expandedCenter: @escaping () -> Center,
        @ViewBuilder expandedBottom: @escaping () -> Bottom,
        @ViewBuilder compactLeading: @escaping () -> CompactLeading,
        @ViewBuilder compactTrailing: @escaping () -> CompactTrailing,
        @ViewBuilder minimalContent: @escaping () -> Minimal
    ) where Expanded == KozmosDynamicIslandExpandedRegions<Leading, Trailing, Center, Bottom> {
        self.init(
            state: state,
            live: live,
            expandedContent: {
                KozmosDynamicIslandExpandedRegions(
                    leading: expandedLeading,
                    trailing: expandedTrailing,
                    center: expandedCenter,
                    bottom: expandedBottom)
            },
            compactLeading: compactLeading,
            compactTrailing: compactTrailing,
            minimalContent: minimalContent)
    }
}

extension KozmosDynamicIsland where CompactLeading == KozmosIcon {
    /// A compact island that starts with a Kozmos icon, drawn at 16 and
    /// concentric with the capsule's round end, (36.67 - 16) / 2 from it
    /// (GAP-341). The web tells an icon from words by itself; a view here
    /// cannot be read, so an icon is named instead.
    public init(
        state: IslandState = .compact,
        compactLeadingIcon: String,
        live: Bool = true,
        @ViewBuilder expandedContent: @escaping () -> Expanded,
        @ViewBuilder compactTrailing: @escaping () -> CompactTrailing,
        @ViewBuilder minimalContent: @escaping () -> Minimal
    ) {
        self.state = state
        self.live = live
        self.expandedContent = expandedContent
        self.compactLeading = { KozmosIcon(compactLeadingIcon, size: .sm) }
        self.compactTrailing = compactTrailing
        self.minimalContent = minimalContent
        self.compactLeadingIsIcon = true
    }

    /// The expanded regions with a named compact leading icon.
    public init<Leading: View, Trailing: View, Center: View, Bottom: View>(
        state: IslandState = .compact,
        compactLeadingIcon: String,
        live: Bool = true,
        @ViewBuilder expandedLeading: @escaping () -> Leading,
        @ViewBuilder expandedTrailing: @escaping () -> Trailing,
        @ViewBuilder expandedCenter: @escaping () -> Center,
        @ViewBuilder expandedBottom: @escaping () -> Bottom,
        @ViewBuilder compactTrailing: @escaping () -> CompactTrailing,
        @ViewBuilder minimalContent: @escaping () -> Minimal
    ) where Expanded == KozmosDynamicIslandExpandedRegions<Leading, Trailing, Center, Bottom> {
        self.init(
            state: state,
            compactLeadingIcon: compactLeadingIcon,
            live: live,
            expandedContent: {
                KozmosDynamicIslandExpandedRegions(
                    leading: expandedLeading,
                    trailing: expandedTrailing,
                    center: expandedCenter,
                    bottom: expandedBottom)
            },
            compactTrailing: compactTrailing,
            minimalContent: minimalContent)
    }
}
