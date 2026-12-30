import SwiftUI

public struct KozmosTabs<Content: View>: View {
    @Binding var selection: String
    let content: Content
    
    public init(selection: Binding<String>, @ViewBuilder content: () -> Content) {
        self._selection = selection
        self.content = content()
    }
    
    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing0) {
            content
        }
    }
}

/// How far a tab's segment sits inside the list's track, on every side: the
/// track's 4pt padding, React's `p-1`. The segment's corner is the track's
/// less this, so the two curves stay the same distance apart all the way
/// round (decision 65).
enum KozmosTabsMetrics {
    static let inset = KozmosDimensions.primitivesLayoutSpacing50
    static let trackRadius = KozmosDimensions.semanticsRadiusControl
    static let segmentRadius = trackRadius - inset
    /// The segment's least height: 36, in a 44pt track, the minimum touch
    /// target. React's list is 40; Figma's is 44, as here.
    static let segmentMinHeight: CGFloat = 36
}

/// The tabs' track: background/100 with the control radius, React's
/// `TabsList` (`bg-muted p-1 rounded-control`). Each trigger draws its own
/// segment 4pt inside it, so the track pads only its ends here.
///
/// In a list that fits its space the tabs are one width and fill the track,
/// and a tab whose words need more takes what they need (`KozmosTabsRow`).
/// One wider than its space (GAP-254, decision 182) scrolls
/// sideways inside its own track, with no scroll indicator (decision 75):
/// the track keeps the width of the space and is the scroll view, its 4pt
/// ends inside the scrolled content, and each tab keeps its natural width,
/// its title never cut short. The selected tab is scrolled into view, by the
/// least distance, when the list is first shown and whenever the selection
/// changes, animated unless Reduce Motion is on. Right to left it starts at
/// the right and scrolls mirrored.
///
/// VoiceOver reads it as React's `tablist`: a container whose tabs stay
/// elements of their own and, from iOS 17, a tab bar, so VoiceOver knows
/// the tabs as one set and each tab's place in it.
public struct KozmosTabsList<Content: View>: View {
    let content: Content
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// The selected tab's value, as its trigger reports it.
    @State private var selected: String?
    /// Whether the scrolling list has shown its selected tab once: the first
    /// time is at once, every later one animated.
    @State private var revealed = false

    public init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    private var track: some View {
        RoundedRectangle(cornerRadius: KozmosTabsMetrics.trackRadius)
            .fill(KozmosColors.primitivesColorsBackground100)
    }

    /// The tabs in a row as tall as its tallest tab, each filling it
    /// (decision 3): once one tab has an icon, every tab takes the stacked
    /// height, so the raised segment fills the track whichever tab is
    /// chosen. With no icon anywhere the tallest is 44, as before. Only a tab
    /// in a list fills its row; one standing alone keeps its own height, as
    /// Compose's `LocalTabsFillTrack`.
    private var row: some View {
        KozmosTabsRow { content }
        .environment(\.kozmosTabsFillTrack, true)
        .fixedSize(horizontal: false, vertical: true)
        .padding(.horizontal, KozmosTabsMetrics.inset)
    }

    public var body: some View {
        // The row whose ideal width fits is today's list; otherwise the
        // scrolling one. Both children are always views, never EmptyView,
        // which a ViewThatFits cannot hold.
        ViewThatFits(in: .horizontal) {
            row
                .background(track)
            ScrollViewReader { proxy in
                ScrollView(.horizontal, showsIndicators: false) {
                    // In a scroll view a tab is proposed no width, so each
                    // takes its natural one.
                    row
                        .onPreferenceChange(KozmosTabsSelectionKey.self) { selected = $0 }
                }
                .fixedSize(horizontal: false, vertical: true)
                .onAppear {
                    // Once the row is laid out.
                    DispatchQueue.main.async { reveal(selected, proxy) }
                }
                .onChange(of: selected) { value in reveal(value, proxy) }
            }
            .background(track)
            // The scrolled tabs pass under the track's rounded ends.
            .clipShape(RoundedRectangle(cornerRadius: KozmosTabsMetrics.trackRadius))
        }
        .accessibilityElement(children: .contain)
        .modifier(KozmosTabBarTrait())
    }

    /// Scrolls the least distance that shows the tab, if any: a tab already
    /// in view leaves the list where it is.
    private func reveal(_ value: String?, _ proxy: ScrollViewProxy) {
        guard let value else { return }
        let animation = revealed && !reduceMotion ? KozmosMotion.standard : nil
        revealed = true
        withAnimation(animation) { proxy.scrollTo(value, anchor: nil) }
    }
}

/// Tabs side by side, one width each, as the web's on a phone: none is narrower
/// than its words, and the others share what a wider one leaves. Given no
/// width, as in a scroll view, each is as wide as its words.
struct KozmosTabsRow: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let widths = widths(in: proposal.width, subviews)
        let heights = zip(subviews, widths).map { $0.sizeThatFits(ProposedViewSize(width: $1, height: nil)).height }
        return CGSize(width: widths.reduce(0, +), height: heights.max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX
        for (tab, width) in zip(subviews, widths(in: bounds.width, subviews)) {
            tab.place(at: CGPoint(x: x, y: bounds.minY), proposal: ProposedViewSize(width: width, height: bounds.height))
            x += width
        }
    }

    private func widths(in room: CGFloat?, _ subviews: Subviews) -> [CGFloat] {
        let words = subviews.map { $0.sizeThatFits(.unspecified).width }
        guard let room, room.isFinite, room >= words.reduce(0, +) else { return words }
        return Self.shares(of: room, words: words)
    }

    /// `room` shared out evenly, but for the tabs whose words need more.
    static func shares(of room: CGFloat, words: [CGFloat]) -> [CGFloat] {
        var wide: Set<Int> = [], share = room / CGFloat(max(words.count, 1))
        while let next = words.indices.first(where: { !wide.contains($0) && words[$0] > share }) {
            wide.insert(next)
            let left = room - wide.reduce(0) { $0 + words[$1] }
            share = left / CGFloat(max(words.count - wide.count, 1))
        }
        return words.indices.map { wide.contains($0) ? words[$0] : share }
    }
}

/// The selected tab's value, reported by its trigger to the list it is in.
struct KozmosTabsSelectionKey: PreferenceKey {
    static let defaultValue: String? = nil
    static func reduce(value: inout String?, nextValue: () -> String?) {
        value = value ?? nextValue()
    }
}

private struct KozmosTabsFillTrackKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// Whether a tab is in a `KozmosTabsList`, whose row it fills: false
    /// outside one.
    fileprivate var kozmosTabsFillTrack: Bool {
        get { self[KozmosTabsFillTrackKey.self] }
        set { self[KozmosTabsFillTrackKey.self] = newValue }
    }
}

/// Marks the list a tab bar where SwiftUI can name one, iOS 17 and macOS 14.
/// Before them the list is a plain container, and each tab still says
/// whether it is selected.
private struct KozmosTabBarTrait: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, tvOS 17.0, watchOS 10.0, *) {
            content.accessibilityAddTraits(.isTabBar)
        } else {
            content
        }
    }
}

/// One tab. Selected, it is React's raised segment (decision 65): a
/// background/0 segment 4pt inside the track, its corner concentric with the
/// track's, lifted by the raised elevation, with foreground/0 words. The
/// other tabs' words are foreground/400 on the track. Nothing on tabs is the
/// theme's colour. Disabled, its words are foreground/500 (decision 301).
///
/// The whole 44pt height of the track is the tab's target, the segment's 4pt
/// inset included.
///
/// With an `icon` (GAP-152), the icon sits 20pt square, 4pt over the title,
/// both centred, in the title's colour, and the track grows to hold the
/// taller segment. Every tab in that list takes the same height (decision
/// 3), so a tab with only words centres its title and its segment still
/// fills the track. The tab is still named by its title alone: the icon is
/// hidden from VoiceOver.
public struct KozmosTabsTrigger: View {
    let value: String
    let title: String
    @Binding var selection: String
    private let icon: AnyView?
    @Environment(\.kozmosAnalytics) var trackEvent
    @Environment(\.kozmosTabsFillTrack) private var fillsTrack
    
    public init(value: String, title: String, selection: Binding<String>) {
        self.value = value
        self.title = title
        self._selection = selection
        self.icon = nil
    }

    public init<Icon: View>(
        value: String,
        title: String,
        selection: Binding<String>,
        @ViewBuilder icon: () -> Icon
    ) {
        self.value = value
        self.title = title
        self._selection = selection
        self.icon = AnyView(icon())
    }
    
    private var isSelected: Bool { selection == value }

    @Environment(\.isEnabled) private var isEnabled

    private var ink: Color {
        // A tab rests in the disabled grey's own shade, so disabled it takes
        // the next paler one (decision 301).
        if !isEnabled { return KozmosDisabledLook.quietInk }
        return isSelected ? KozmosInk.default : KozmosColors.primitivesColorsForeground400
    }

    public var body: some View {
        Button(action: {
            trackEvent(KozmosAnalyticsEvent(eventName: "tab_switched", component: "Tabs", properties: ["value": value]))
            selection = value
        }) {
            VStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                if let icon {
                    icon
                        // The slot's size, whatever the icon's own is, as
                        // React's and Figma's.
                        .environment(\.kozmosIconHostSize, KozmosIconSize.md.pointSize)
                        .frame(width: KozmosIconSize.md.pointSize, height: KozmosIconSize.md.pointSize)
                        // The title names the tab; an icon's own name would
                        // be read before it.
                        .accessibilityHidden(true)
                }
                Text(title)
                    .kozmosFont(.small, weight: .medium)
                    // One line, as React's `whitespace-nowrap`.
                    .lineLimit(1)
            }
                .foregroundColor(ink)
                // A KozmosIcon at `.default` takes the title's colour, as
                // React's icon is currentColor.
                .environment(\.kozmosIconHostInk, ink)
                .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
                .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing75)
                // In a list, `maxHeight` fills the list's row, whose height
                // is its tallest tab's: a tab with only words centres its
                // title in the height an icon tab beside it needs. A tab
                // standing alone keeps its own height in any frame.
                .frame(
                    maxWidth: .infinity,
                    minHeight: KozmosTabsMetrics.segmentMinHeight,
                    maxHeight: fillsTrack ? .infinity : nil
                )
                .background {
                    if isSelected {
                        RoundedRectangle(cornerRadius: KozmosTabsMetrics.segmentRadius)
                            .fill(KozmosColors.primitivesColorsBackground0)
                            .kozmosElevation(KozmosShadows.semanticsElevationRaised)
                    }
                }
                .padding(.vertical, KozmosTabsMetrics.inset)
                .contentShape(Rectangle())
        }
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosTabsMetrics.segmentRadius)))
        // A list too wide for its space scrolls to the selected tab by its
        // value (GAP-254).
        .id(value)
        .preference(key: KozmosTabsSelectionKey.self, value: isSelected ? value : nil)
        // React's `aria-selected`: VoiceOver says "Selected" on this tab
        // alone. It stays a button, so a double tap still chooses it.
        .accessibilityAddTraits(isSelected ? [.isSelected] : [])
    }
}

public struct KozmosTabsContent<Content: View>: View {
    let value: String
    @Binding var selection: String
    let content: Content
    
    public init(value: String, selection: Binding<String>, @ViewBuilder content: () -> Content) {
        self.value = value
        self._selection = selection
        self.content = content()
    }
    
    public var body: some View {
        if selection == value {
            content
                .padding(.top, KozmosDimensions.primitivesLayoutSpacing100)
        }
    }
}
