import SwiftUI

public enum KozmosTimelineDensity {
    case `default`
    case compact

    var contentSpacing: CGFloat {
        switch self {
        case .default:
            return KozmosDimensions.primitivesLayoutSpacing50
        case .compact:
            return KozmosDimensions.primitivesLayoutSpacing25
        }
    }

    var itemBottomPadding: CGFloat {
        switch self {
        case .default:
            return KozmosDimensions.primitivesLayoutSpacing400
        case .compact:
            return KozmosDimensions.primitivesLayoutSpacing200
        }
    }
}

private struct KozmosTimelineDensityKey: EnvironmentKey {
    static let defaultValue: KozmosTimelineDensity = .default
}

private extension EnvironmentValues {
    var kozmosTimelineDensity: KozmosTimelineDensity {
        get { self[KozmosTimelineDensityKey.self] }
        set { self[KozmosTimelineDensityKey.self] = newValue }
    }
}

public struct KozmosTimelineEntry: Identifiable {
    public let id = UUID()
    public let time: String
    public let title: String
    public let description: String
    
    public init(time: String, title: String, description: String) {
        self.time = time
        self.title = title
        self.description = description
    }
}

public struct KozmosTimeline<Content: View>: View {
    let content: Content
    let density: KozmosTimelineDensity
    
    public init(
        density: KozmosTimelineDensity = .default,
        @ViewBuilder content: () -> Content
    ) {
        self.density = density
        self.content = content()
    }
    
    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing0) {
            content
        }
        .environment(\.kozmosTimelineDensity, density)
    }
}

public struct KozmosTimelineItem<Content: View>: View {
    @Environment(\.kozmosTimelineDensity) private var density

    let content: Content
    let isLast: Bool
    
    public init(isLast: Bool = false, @ViewBuilder content: () -> Content) {
        self.isLast = isLast
        self.content = content()
    }
    
    public var body: some View {
        VStack(alignment: .leading, spacing: density.contentSpacing) {
            content
        }
        .padding(.leading, 36)
        .padding(.bottom, !isLast ? density.itemBottomPadding : KozmosDimensions.primitivesLayoutSpacing0)
        .fixedSize(horizontal: false, vertical: true)
        .overlayPreferenceValue(KozmosTimelineFirstLine.self) { line in
            GeometryReader { room in
                marks(at: line.map { room[$0.bounds].minY + $0.height / 2 } ?? KozmosTextStep.small.line / 2, in: room.size.height)
            }
        }
    }

    /// A dot of 10 on the `middle` of the entry's first line, 14 in from the
    /// start, and a line of 2 to the next entry's, 4 clear of each (decision
    /// 309). The next dot is as far down its entry as this one: the line runs
    /// out of this entry to it.
    private func marks(at middle: CGFloat, in height: CGFloat) -> some View {
        let dot: CGFloat = 10, inset: CGFloat = 14
        let clear = dot / 2 + KozmosDimensions.primitivesLayoutSpacing50
        return ZStack(alignment: .topLeading) {
            Circle()
                .fill(KozmosColors.primitivesColorsTheme600)
                .frame(width: dot, height: dot)
                .padding(.leading, inset - dot / 2)
                .padding(.top, middle - dot / 2)
            if !isLast {
                Capsule()
                    .fill(KozmosColors.semanticsBorderSubtle)
                    .frame(width: 2, height: max(0, height - 2 * clear))
                    .padding(.leading, inset - 1)
                    .padding(.top, middle + clear)
            }
        }
    }
}

/// The first line of an entry's words, which its dot is on the middle of: the
/// time's, or the title's where there is no time. Words of an app's own are
/// taken for a line of 20.
private struct KozmosTimelineFirstLine: PreferenceKey {
    struct Line {
        let bounds: Anchor<CGRect>
        let height: CGFloat
    }
    static var defaultValue: Line? { nil }
    static func reduce(value: inout Line?, nextValue: () -> Line?) { value = value ?? nextValue() }
}

/// Words that a dot can stand on the first line of.
private struct KozmosTimelineWords: ViewModifier {
    @ScaledMetric private var line: CGFloat

    init(_ step: KozmosTextStep) {
        _line = ScaledMetric(wrappedValue: step.line, relativeTo: step.curve)
    }

    func body(content: Content) -> some View {
        content.anchorPreference(key: KozmosTimelineFirstLine.self, value: .bounds) { .init(bounds: $0, height: line) }
    }
}

public struct KozmosTimelineTime: View {
    let time: String
    
    public init(_ time: String) {
        self.time = time
    }
    
    public var body: some View {
        Text(time)
            .kozmosFont(.small)
            .foregroundColor(KozmosColors.primitivesColorsForeground400)
            .modifier(KozmosTimelineWords(.small))
    }
}

public struct KozmosTimelineTitle: View {
    let title: String
    
    public init(_ title: String) {
        self.title = title
    }
    
    public var body: some View {
        Text(title)
            .kozmosFont(.body, weight: .semibold)
            .foregroundColor(KozmosInk.default)
            .modifier(KozmosTimelineWords(.body))
    }
}

public struct KozmosTimelineDescription: View {
    let description: String
    
    public init(_ description: String) {
        self.description = description
    }
    
    public var body: some View {
        Text(description)
            .kozmosFont(.small)
            .foregroundColor(KozmosColors.primitivesColorsForeground400)
            .fixedSize(horizontal: false, vertical: true)
            .modifier(KozmosTimelineWords(.small))
    }
}

/// The timeline entry's name before decision 274 (the owner's ruling of 20
/// Dec 2026): every public type takes the Kozmos prefix, and
/// `KozmosTimelineItem` is the item's view, so the entry is
/// `KozmosTimelineEntry`. Kept for one minor release.
@available(*, deprecated, renamed: "KozmosTimelineEntry")
public typealias TimelineItem = KozmosTimelineEntry
