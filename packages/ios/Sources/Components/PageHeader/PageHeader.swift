import SwiftUI

/// Whether a page header paints its band, as React's PageHeader `tone`.
public enum KozmosPageHeaderTone: Sendable, Hashable, CaseIterable {
    /// The band in the pale theme tint, theme 0, the tint of CardHeader's
    /// subtle strip (decision 135): the default.
    case subtle
    /// No band: the header sits on the screen's own background.
    case `default`
}

/// How large a page header's title is drawn, as React's PageHeader `size`.
/// Either way the title is the screen's heading.
public enum KozmosPageHeaderSize: Sendable, Hashable, CaseIterable {
    /// Heading 3's 24 (on a 32 line): a page within a section, such as
    /// Settings. The default.
    case md
    /// Heading 2's 30 (on a 36 line): a landing page, such as Home.
    case lg

    var level: KozmosHeadingLevel {
        switch self {
        case .md: return .h3
        case .lg: return .h2
        }
    }
}

/// The top of a page (GAP-036, decision 135): where it is (a breadcrumb), its
/// title with an info button beside it, a line that says what it is for, and
/// its actions, on a band across the screen. Its content sits in a
/// `KozmosContainer` with the block inset (GAP-116), 32 above and 24 below, so
/// it lines up with a container under it.
///
/// The breadcrumb is 8 above the title; the info button 8 after it, centred
/// on its first line; the description 4 under it, in the muted small text;
/// the actions 16 after the text, 8 apart, at the trailing end and centred on
/// the title's first line, so a 44 button makes the header no taller. Right
/// to left, the actions are at the left. VoiceOver reads the breadcrumb, the
/// title (a heading), the info button, the description, then the actions.
/// A mark before the title, a client's logo or a `KozmosAvatar`, is `leading`.
/// A slot left out draws nothing and takes no space.
public struct KozmosPageHeader<Breadcrumb: View, Info: View, Actions: View>: View {
    /// The title's line at the reader's text size.
    @ScaledMetric private var line: CGFloat
    let title: String
    let description: String?
    let tone: KozmosPageHeaderTone
    let size: KozmosPageHeaderSize
    let inset: KozmosContainerInset
    let breadcrumb: Breadcrumb
    let info: Info
    let actions: Actions
    var titleAddonView: AnyView?
    private(set) var leadingView: AnyView?

    public init(
        _ title: String,
        description: String? = nil,
        tone: KozmosPageHeaderTone = .subtle,
        size: KozmosPageHeaderSize = .md,
        inset: KozmosContainerInset = .window,
        @ViewBuilder breadcrumb: () -> Breadcrumb = { EmptyView() },
        @ViewBuilder info: () -> Info = { EmptyView() },
        @ViewBuilder actions: () -> Actions = { EmptyView() }
    ) {
        self.title = title
        self.description = description
        self.tone = tone
        self.size = size
        self.inset = inset
        self.breadcrumb = breadcrumb()
        self.info = info()
        self.actions = actions()
        _line = ScaledMetric(wrappedValue: size.level.step.line, relativeTo: size.level.step.curve)
    }

    /// The header with the page's mark before its title (GAP-327): a client's
    /// logo, or a `KozmosAvatar` of its initials. It is 12 before the title,
    /// its middle on the middle of the title's first line, which grows to hold
    /// a taller one, so it never touches the description; the actions stay on
    /// that middle. It is no wider than half the text's width. VoiceOver reads
    /// it before the title and outside its heading: hide one that shows only
    /// what the title says, with `.accessibilityHidden(true)`.
    @_disfavoredOverload
    public init<Leading: View>(
        _ title: String,
        description: String? = nil,
        tone: KozmosPageHeaderTone = .subtle,
        size: KozmosPageHeaderSize = .md,
        inset: KozmosContainerInset = .window,
        @ViewBuilder leading: () -> Leading,
        @ViewBuilder breadcrumb: () -> Breadcrumb = { EmptyView() },
        @ViewBuilder info: () -> Info = { EmptyView() },
        @ViewBuilder actions: () -> Actions = { EmptyView() }
    ) {
        self.init(title, description: description, tone: tone, size: size, inset: inset,
                  breadcrumb: breadcrumb, info: info, actions: actions)
        leadingView = AnyView(leading())
    }

    /// Beside the title, before the info button: a status `KozmosTag`, as
    /// `KozmosListItem`'s `titleAddon` (decision 210). It is not part of the
    /// heading, and where the title's line has no room it wraps under it.
    public func titleAddon<V: View>(@ViewBuilder _ content: () -> V) -> Self {
        var copy = self
        copy.titleAddonView = AnyView(content())
        return copy
    }

    private var hasInfo: Bool { Info.self != EmptyView.self }
    private var hasActions: Bool { Actions.self != EmptyView.self }

    public var body: some View {
        KozmosContainer(inset: inset, block: .init(start: .lg, end: .md)) {
            // A stack's spacing skips a child that draws nothing, so a
            // breadcrumb left out, or one an `if` leaves out, takes no space.
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                breadcrumb
                row
            }
        }
        .frame(maxWidth: .infinity, alignment: .topLeading)
        .background(tone == .subtle ? KozmosColors.primitivesColorsTheme0 : Color.clear)
    }

    @ViewBuilder private var row: some View {
        if hasActions {
            KozmosPageHeaderRow {
                text
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .accessibilityElement(children: .contain)
                    .accessibilitySortPriority(1)
                HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                    actions
                }
                .fixedSize()
            }
            // On the title's line the actions sit above the description, so
            // VoiceOver, which reads by position, read them before it: the
            // text goes first, then the actions.
            .accessibilityElement(children: .contain)
        } else {
            text
                .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private var text: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
            if let leadingView {
                KozmosPageHeaderLead {
                    // A stack, so that one an `if` leaves out is still a
                    // subview, of no size.
                    HStack(spacing: 0) { leadingView }
                        .accessibilityElement(children: .contain)
                    titleLine
                }
                .accessibilityElement(children: .contain)
            } else {
                titleLine
            }
            if let description {
                Text(description)
                    .kozmosFont(.small)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    @ViewBuilder private var titleLine: some View {
        let heading = Text(title)
            .kozmosFont(size.level.step, weight: .bold)
            .foregroundColor(KozmosInk.default)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityAddTraits(.isHeader)
            .accessibilityHeading(.h1)
            // The centre of the title's first line.
            .alignmentGuide(.kozmosPageHeaderTitleLine) { _ in line / 2 }
        if let titleAddonView {
            // Title, addon, info: the addon and the info button centred on
            // the title's first line, and the addon under the title where
            // the line has no room for it, as React's wrapping title line.
            KozmosPageHeaderTitleLine {
                heading
                titleAddonView
                    .fixedSize()
                    .accessibilityElement(children: .contain)
                if hasInfo {
                    info.fixedSize()
                }
            }
        } else if hasInfo {
            HStack(alignment: .kozmosPageHeaderTitleLine, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                heading
                info
                    .fixedSize()
                    .frame(height: 0)
                    .alignmentGuide(.kozmosPageHeaderTitleLine) { dimensions in
                        dimensions[VerticalAlignment.center]
                    }
            }
        } else {
            heading
        }
    }
}

/// The page header's row, as React's: the text and the actions 16 apart,
/// the actions at the end of the title's line, centred on it and making the
/// row no taller, where the text's 256 (React's `flex: 1 1 16rem`), the 16
/// and the actions fit; under the text, 16 below it and at its start, where
/// they don't (React's `flex-wrap`). Actions that draw nothing (an `if` that
/// leaves its button out) take no room and no gap. Right to left, SwiftUI
/// mirrors the placements: the actions are at the left, and wrapped, at the
/// right.
struct KozmosPageHeaderRow: Layout {
    /// The text column's least width beside the actions: React's 16rem.
    static let textBasis: CGFloat = 256
    static let gap: CGFloat = KozmosDimensions.primitivesLayoutSpacing200

    private struct Arrangement {
        var textWidth: CGFloat?
        var actions: CGSize
        var wraps: Bool
        var empty: Bool { actions.width <= 0 || actions.height <= 0 }
    }

    private func arrange(width: CGFloat?, subviews: Subviews) -> Arrangement {
        let actions = subviews.count > 1 ? subviews[1].sizeThatFits(.unspecified) : .zero
        var arrangement = Arrangement(textWidth: width, actions: actions, wraps: false)
        guard !arrangement.empty else { return arrangement }
        guard let width else {
            // Offered no width: the text at its ideal width, the actions beside it.
            arrangement.textWidth = nil
            return arrangement
        }
        if width >= Self.textBasis + Self.gap + actions.width {
            arrangement.textWidth = width - Self.gap - actions.width
        } else {
            arrangement.wraps = true
        }
        return arrangement
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let text = subviews.first else { return .zero }
        let arrangement = arrange(width: proposal.width, subviews: subviews)
        let textSize = text.sizeThatFits(ProposedViewSize(width: arrangement.textWidth, height: nil))
        if arrangement.empty { return CGSize(width: proposal.width ?? textSize.width, height: textSize.height) }
        if arrangement.wraps {
            return CGSize(
                width: proposal.width ?? max(textSize.width, arrangement.actions.width),
                height: textSize.height + Self.gap + arrangement.actions.height
            )
        }
        return CGSize(
            width: proposal.width ?? textSize.width + Self.gap + arrangement.actions.width,
            height: textSize.height
        )
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard let text = subviews.first else { return }
        let arrangement = arrange(width: bounds.width, subviews: subviews)
        let textProposal = ProposedViewSize(width: arrangement.textWidth, height: nil)
        text.place(at: bounds.origin, anchor: .topLeading, proposal: textProposal)
        guard subviews.count > 1 else { return }
        let actions = subviews[1]
        if arrangement.empty {
            actions.place(at: bounds.origin, anchor: .topLeading, proposal: .zero)
            return
        }
        let textSize = text.sizeThatFits(textProposal)
        if arrangement.wraps {
            actions.place(
                at: CGPoint(x: bounds.minX, y: bounds.minY + textSize.height + Self.gap),
                anchor: .topLeading,
                proposal: ProposedViewSize(arrangement.actions)
            )
        } else {
            // Centred on the title's first line, which the text gives as
            // .kozmosPageHeaderTitleLine.
            let line = text.dimensions(in: textProposal)[.kozmosPageHeaderTitleLine]
            actions.place(
                at: CGPoint(x: bounds.maxX, y: bounds.minY + line),
                anchor: .trailing,
                proposal: ProposedViewSize(arrangement.actions)
            )
        }
    }
}

/// A page header's title line with a mark before it (GAP-327): the mark, then
/// the line 12 after it, the mark's middle on the middle of the title's first
/// line, both inside the height taken. The mark is at most half the width. One
/// that draws nothing takes no room and no gap. The title's line is given on,
/// so the actions stay centred on it. Right to left SwiftUI mirrors them.
struct KozmosPageHeaderLead: Layout {
    static let gap: CGFloat = KozmosDimensions.primitivesLayoutSpacing150

    private struct Arrangement {
        var mark = CGSize.zero
        var titleStart: CGFloat = 0
        var titleWidth: CGFloat?
        /// How far down the title line starts, and the middle they share.
        var titleTop: CGFloat = 0
        var middle: CGFloat = 0
        var size = CGSize.zero
    }

    private func arrange(width: CGFloat?, subviews: Subviews) -> Arrangement {
        var arrangement = Arrangement()
        let most = width.map { $0 / 2 } ?? .infinity
        var mark = subviews[0].sizeThatFits(.unspecified)
        if mark.width > most {
            mark = subviews[0].sizeThatFits(ProposedViewSize(width: most, height: nil))
            mark.width = min(mark.width, most)
        }
        if mark.width <= 0 || mark.height <= 0 { mark = .zero }
        arrangement.mark = mark
        arrangement.titleStart = mark == .zero ? 0 : mark.width + Self.gap
        arrangement.titleWidth = width.map { max(0, $0 - arrangement.titleStart) }
        let title = subviews[1].dimensions(in: ProposedViewSize(width: arrangement.titleWidth, height: nil))
        let line = title[.kozmosPageHeaderTitleLine]
        arrangement.titleTop = max(0, mark.height / 2 - line)
        arrangement.middle = arrangement.titleTop + line
        arrangement.size = CGSize(width: width ?? arrangement.titleStart + title.width,
                                  height: max(arrangement.titleTop + title.height, arrangement.middle + mark.height / 2))
        return arrangement
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        arrange(width: proposal.width, subviews: subviews).size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let arrangement = arrange(width: bounds.width, subviews: subviews)
        subviews[0].place(at: CGPoint(x: bounds.minX, y: bounds.minY + arrangement.middle), anchor: .leading,
                          proposal: ProposedViewSize(arrangement.mark))
        subviews[1].place(at: CGPoint(x: bounds.minX + arrangement.titleStart, y: bounds.minY + arrangement.titleTop),
                          anchor: .topLeading, proposal: ProposedViewSize(width: arrangement.titleWidth, height: nil))
    }

    func explicitAlignment(of guide: VerticalAlignment, in bounds: CGRect, proposal: ProposedViewSize,
                           subviews: Subviews, cache: inout ()) -> CGFloat? {
        guard guide == .kozmosPageHeaderTitleLine else { return nil }
        return bounds.minY + arrange(width: bounds.width, subviews: subviews).middle
    }
}

/// A page header's title line with an addon (decision 210): the title, then
/// the addon 8 after it, then any info button 8 after that, both centred on
/// the title's first line and making the line no taller, where the title's
/// own width and both fit; otherwise the title takes the line (with the info
/// button still after it) and the addon goes under it, 8 below, at its start.
/// The title's line is given on as `.kozmosPageHeaderTitleLine`, so the
/// actions stay centred on it. Right to left SwiftUI mirrors the placements.
struct KozmosPageHeaderTitleLine: Layout {
    static let gap: CGFloat = KozmosDimensions.primitivesLayoutSpacing100

    private struct Arrangement {
        var titleWidth: CGFloat?
        var addon: CGSize
        var info: CGSize
        var wraps: Bool
    }

    private func arrange(width: CGFloat?, subviews: Subviews) -> Arrangement {
        let addon = subviews.count > 1 ? subviews[1].sizeThatFits(.unspecified) : .zero
        let info = subviews.count > 2 ? subviews[2].sizeThatFits(.unspecified) : .zero
        let infoRun = info.width > 0 ? Self.gap + info.width : 0
        guard let width, let title = subviews.first else {
            return Arrangement(titleWidth: nil, addon: addon, info: info, wraps: false)
        }
        let ideal = title.sizeThatFits(.unspecified).width
        let addonRun = addon.width > 0 ? Self.gap + addon.width : 0
        if ideal + addonRun + infoRun <= width {
            return Arrangement(titleWidth: ideal, addon: addon, info: info, wraps: false)
        }
        return Arrangement(titleWidth: max(0, width - infoRun), addon: addon, info: info, wraps: true)
    }

    private func titleSize(_ arrangement: Arrangement, _ subviews: Subviews) -> CGSize {
        subviews[0].sizeThatFits(ProposedViewSize(width: arrangement.titleWidth, height: nil))
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard !subviews.isEmpty else { return .zero }
        let arrangement = arrange(width: proposal.width, subviews: subviews)
        let title = titleSize(arrangement, subviews)
        let infoRun = arrangement.info.width > 0 ? Self.gap + arrangement.info.width : 0
        if arrangement.wraps {
            return CGSize(width: proposal.width ?? max(title.width + infoRun, arrangement.addon.width),
                          height: title.height + Self.gap + arrangement.addon.height)
        }
        let addonRun = arrangement.addon.width > 0 ? Self.gap + arrangement.addon.width : 0
        return CGSize(width: proposal.width ?? title.width + addonRun + infoRun, height: title.height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard !subviews.isEmpty else { return }
        let arrangement = arrange(width: bounds.width, subviews: subviews)
        let titleProposal = ProposedViewSize(width: arrangement.titleWidth, height: nil)
        subviews[0].place(at: bounds.origin, anchor: .topLeading, proposal: titleProposal)
        let title = subviews[0].sizeThatFits(titleProposal)
        let line = bounds.minY + subviews[0].dimensions(in: titleProposal)[.kozmosPageHeaderTitleLine]
        var x = bounds.minX + title.width + Self.gap
        if subviews.count > 1 {
            if arrangement.wraps {
                subviews[1].place(at: CGPoint(x: bounds.minX, y: bounds.minY + title.height + Self.gap),
                                  anchor: .topLeading, proposal: ProposedViewSize(arrangement.addon))
            } else {
                subviews[1].place(at: CGPoint(x: x, y: line), anchor: .leading, proposal: ProposedViewSize(arrangement.addon))
                if arrangement.addon.width > 0 { x += arrangement.addon.width + Self.gap }
            }
        }
        if subviews.count > 2 {
            subviews[2].place(at: CGPoint(x: x, y: line), anchor: .leading, proposal: ProposedViewSize(arrangement.info))
        }
    }

    func explicitAlignment(of guide: VerticalAlignment, in bounds: CGRect, proposal: ProposedViewSize,
                           subviews: Subviews, cache: inout ()) -> CGFloat? {
        guard guide == .kozmosPageHeaderTitleLine, let title = subviews.first else { return nil }
        let arrangement = arrange(width: bounds.width, subviews: subviews)
        return bounds.minY + title.dimensions(in: ProposedViewSize(width: arrangement.titleWidth, height: nil))[guide]
    }
}

extension VerticalAlignment {
    /// The centre of a page header title's first line, which its info button
    /// and actions are centred on.
    private enum KozmosPageHeaderTitleLine: AlignmentID {
        static func defaultValue(in dimensions: ViewDimensions) -> CGFloat {
            dimensions[VerticalAlignment.center]
        }
    }

    static let kozmosPageHeaderTitleLine = VerticalAlignment(KozmosPageHeaderTitleLine.self)
}
