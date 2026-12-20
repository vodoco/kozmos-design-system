import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// What a notice says about the risk or result it carries, React's
/// `NoticeTone` (GAP-160): `success` joins warning, info and critical.
public enum KozmosNoticeTone: String, CaseIterable, Sendable {
    case warning
    case info
    case critical
    case success

    /// The tone's own mark, Toast's for the same four tones: a triangle, an
    /// info circle, an alert circle, a check.
    public var markName: String {
        switch self {
        case .warning: return "alert-triangle"
        case .info: return "info-circle"
        case .critical: return "alert-circle"
        case .success: return "check"
        }
    }

    /// The edge and the 5% wash: React's `border-<tone>/50 bg-<tone>/5`, the
    /// emotion's fill step.
    var fill: Color {
        switch self {
        case .warning: return KozmosColors.primitivesColorsEmotionalAlert800
        case .info: return KozmosColors.primitivesColorsEmotionalInfo700
        case .critical: return KozmosColors.primitivesColorsEmotionalDanger600
        case .success: return KozmosColors.primitivesColorsEmotionalSuccess800
        }
    }

    /// The edge's strength: half the fill, critical's 60%, as React's.
    var edgeOpacity: Double { self == .critical ? 0.6 : 0.5 }

    /// The wash's strength, React's `/5`.
    static let washOpacity: Double = 0.05

    /// The words and marks: the emotion's text role, 4.5:1 on the page.
    var ink: Color {
        switch self {
        case .warning: return KozmosColors.semanticsEmotionAlertText
        case .info: return KozmosColors.semanticsEmotionInformativeText
        case .critical: return KozmosColors.semanticsEmotionDangerText
        case .success: return KozmosColors.semanticsEmotionSuccessText
        }
    }
}

/// Where the work the notice reports on has got, React's `NoticeStatus`
/// (GAP-160). Left out (`nil`), the notice reports no work.
public enum KozmosNoticeStatus: String, CaseIterable, Sendable {
    /// The system's loading arc turns where the mark is. It rests under
    /// Reduce Motion. The notice is not marked busy: that would hold back
    /// the words that say what is running ("Saving the geometry").
    case progress
    /// A check at the summary's inline end, in the tone's colour, in place of
    /// the mark at its start: "Geometry is set".
    case done
}

/// The mark at the summary's start, React's `icon`.
public enum KozmosNoticeIcon {
    /// The tone's own mark.
    case tone
    /// None, and no empty column: the detail and the action start where the
    /// summary does (GAP-118).
    case none
    /// A Kozmos icon by name, in the tone's colour.
    case named(String)
}

/// Where the mark sits beside the summary, React's `iconAlign`.
public enum KozmosNoticeIconAlign: String, CaseIterable, Sendable {
    /// On the summary's first line, for a summary that wraps.
    case start
    /// Centred on a one-line summary that holds a control (GAP-118).
    case center
}

/// How loudly the notice announces itself, React's `NoticeLiveness`.
public enum KozmosNoticeLive: String, CaseIterable, Sendable {
    case off
    /// Queued behind what VoiceOver is saying, React's `role="status"`.
    case polite
    /// Said at once, over it, React's `role="alert"`: an emergency only.
    case assertive
}

/// What a notice draws, resolved before anything is drawn, so the rules can
/// be tested without a window.
struct KozmosNoticeAppearance: Equatable {
    enum Lead: Equatable { case none, toneMark(String), named(String), spinner }

    let lead: Lead
    let trailingCheck: Bool

    init(lead: Lead, trailingCheck: Bool) {
        self.lead = lead
        self.trailingCheck = trailingCheck
    }

    init(tone: KozmosNoticeTone, status: KozmosNoticeStatus?, icon: KozmosNoticeIcon) {
        switch status {
        case .progress:
            self.init(lead: .spinner, trailingCheck: false)
        case .done:
            // The check moves to the end; a mark of the product's stays.
            if case .named(let name) = icon {
                self.init(lead: .named(name), trailingCheck: true)
            } else {
                self.init(lead: .none, trailingCheck: true)
            }
        case nil:
            switch icon {
            case .tone: self.init(lead: .toneMark(tone.markName), trailingCheck: false)
            case .none: self.init(lead: .none, trailingCheck: false)
            case .named(let name): self.init(lead: .named(name), trailingCheck: false)
            }
        }
    }

    /// Whether a column is kept for the mark, so the detail and the action
    /// line up under the summary.
    var drawsLead: Bool { lead != .none }

    /// What follows the summary on its row, in order: the done check, then
    /// "More" when there is detail to open, then the close when the notice
    /// can be dismissed (decision 243), as React draws them. The close is
    /// last, so it sits at the row's top end in either direction.
    enum Trailing: Hashable { case check, more, dismiss }

    func trailing(hasMore: Bool, dismissible: Bool = false) -> [Trailing] {
        (trailingCheck ? [.check] : []) + (hasMore ? [.more] : []) + (dismissible ? [.dismiss] : [])
    }

    /// The traits the notice adds: none in any state. `.updatesFrequently`
    /// (React's aria-busy, which it no longer sets) would let VoiceOver hold
    /// back the words of a notice in progress.
    var traits: AccessibilityTraits { [] }
}

/// What VoiceOver is told when the notice appears or its words change.
struct KozmosNoticeAnnouncement: Equatable {
    let message: String
    let queued: Bool
}

/// A target round what a small control draws (decision 243), as its content
/// shape, so it takes presses past the row without moving anything: at least
/// `side` tall, centred on the drawing top to bottom, and across, `left` and
/// `right` past it, in the drawing's own space, which runs left to right in
/// either direction. A side left nil takes what the drawing lacks of `side`
/// across, half each when both are.
struct KozmosNoticeTarget: Shape {
    var side: CGFloat
    var left: CGFloat? = nil
    var right: CGFloat? = nil

    func path(in rect: CGRect) -> Path {
        Path(frame(round: rect))
    }

    func frame(round rect: CGRect) -> CGRect {
        let lacking = max(0, side - rect.width)
        let pastLeft = left ?? right.map { max(0, lacking - $0) } ?? lacking / 2
        let pastRight = right ?? left.map { max(0, lacking - $0) } ?? lacking / 2
        let height = max(rect.height, side)
        return CGRect(x: rect.minX - pastLeft, y: rect.midY - height / 2,
                      width: rect.width + pastLeft + pastRight, height: height)
    }

    /// Placed by the notice for the layout direction already (`moreTarget`
    /// and `closeTarget`), so drawn as it is in either direction.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}

/// A short notice that opens for the long version, React's `Notice`
/// (GAP-142, GAP-160).
///
/// One line: a mark, a sentence worth reading on its own, and, when there is
/// more, a "More" disclosure that reveals the detail in place. Tones are
/// warning, info, critical and success, each on a 5% wash of its colour with
/// a half-strength edge, the container corner, 12 at the sides and 8 above
/// and below. `status` reports work: `.progress` turns the loading arc where
/// the mark is, `.done` ends the summary in a check. `action` is a control
/// under the text, as "Call 112" on the emergency notice or "Set Building
/// Boundary" (GAP-033, MAP-587's Alert action).
///
/// VoiceOver reads the summary, then the detail when it shows; the marks are
/// hidden, as the words say what happened. It is announced politely when its
/// summary changes while it is on screen, unless `live` says otherwise; a
/// notice that appears already holding its words is read where it is, not
/// announced, as React's and Compose's live regions are (GAP-226).
///
/// The summary is words, or a view for a summary that holds a control on its
/// line ("Not finding it? [Search with AI]", GAP-118), with `spokenSummary`
/// as the words announced when it changes.
///
/// With `onDismiss` the visitor can dismiss it (decision 243, GAP-356): a
/// close (×) at the top end of its first row, in the tone's colour, with a
/// 44 target, named by `dismissLabel` ("Dismiss notice"). Pressed, it calls
/// `onDismiss` and the product takes the notice away. No swipe: the notice
/// sits in a sheet a visitor drags. The map's status pills take no close.
///
/// VoiceOver's cursor was on the close, and it goes with the notice: once
/// the notice is gone, move it to what follows where the notice was (the
/// next control, or the sheet's heading) with `@AccessibilityFocusState`, so
/// the visitor keeps their place, as a dialog hands focus back when it closes.
public struct KozmosNotice<Action: View>: View {
    private let summary: String
    private let summaryView: AnyView?
    private let detail: String?
    private let tone: KozmosNoticeTone
    private let status: KozmosNoticeStatus?
    private let icon: KozmosNoticeIcon
    private let iconAlign: KozmosNoticeIconAlign
    private let collapsible: Bool
    private let expandLabel: String
    private let expandedLabel: String
    private let collapsedLabel: String
    private let live: KozmosNoticeLive
    private let dismissLabel: String
    private let onDismiss: (() -> Void)?
    private let isExpanded: Binding<Bool>?
    private let action: Action?
    @State private var uncontrolled: Bool
    @Environment(\.layoutDirection) private var layoutDirection
    @State private var heard: String?
    /// A part's own glyph in place of the tone's mark or a named one, by its
    /// `@kozmos-ds/icons` export: TourStep's pointer, `Cursor02`, a UI glyph
    /// no name draws (decision 121). Internal: set by `partMark(_:)`.
    private var partMark: String?

    /// - Parameters:
    ///   - summary: The one line that is always visible, informative alone.
    ///   - detail: The full wording, revealed on tap.
    ///   - tone: What the notice says about the risk or result.
    ///   - status: Where the work it reports on has got, or nil for none.
    ///   - icon: The mark at the start: the tone's, none, or one by name.
    ///   - iconAlign: On the first line, or centred on a one-line summary.
    ///   - collapsible: Whether the detail hides behind "More". An emergency
    ///     sets this false, so nothing has to be discovered.
    ///   - defaultExpanded: The starting state when `isExpanded` is nil.
    ///   - isExpanded: Controlled state, for a product that remembers it.
    ///   - expandLabel: The disclosure's words, "More" by default.
    ///   - expandedLabel: The disclosure's state when open, "Expanded".
    ///   - collapsedLabel: The disclosure's state when closed, "Collapsed".
    ///   - live: How loudly it announces itself.
    ///   - dismissLabel: The close's name, "Dismiss notice" by default.
    ///   - onDismiss: Given, a close at the top end calls it (decision 243).
    ///     Take the notice away, then move VoiceOver's focus to what follows
    ///     it with `@AccessibilityFocusState`: the close's focus goes with it.
    ///   - action: A control under the text.
    public init(
        _ summary: String,
        detail: String? = nil,
        tone: KozmosNoticeTone = .warning,
        status: KozmosNoticeStatus? = nil,
        icon: KozmosNoticeIcon = .tone,
        iconAlign: KozmosNoticeIconAlign = .start,
        collapsible: Bool = true,
        defaultExpanded: Bool = false,
        isExpanded: Binding<Bool>? = nil,
        expandLabel: String = "More",
        expandedLabel: String = "Expanded",
        collapsedLabel: String = "Collapsed",
        live: KozmosNoticeLive = .polite,
        dismissLabel: String = "Dismiss notice",
        onDismiss: (() -> Void)? = nil,
        @ViewBuilder action: () -> Action
    ) {
        self.init(
            spokenSummary: summary, summaryView: nil, detail: detail, tone: tone, status: status,
            icon: icon, iconAlign: iconAlign, collapsible: collapsible, defaultExpanded: defaultExpanded,
            isExpanded: isExpanded, expandLabel: expandLabel, expandedLabel: expandedLabel,
            collapsedLabel: collapsedLabel, live: live, dismissLabel: dismissLabel,
            onDismiss: onDismiss, action: action()
        )
    }

    /// A notice whose summary is a view: a line that holds a control, as
    /// "Not finding it? [Search with AI]" does (GAP-118), with `iconAlign:
    /// .center` to centre the mark on it. `spokenSummary` is what is
    /// announced when it changes; VoiceOver reads the view itself in place.
    public init<Summary: View>(
        spokenSummary: String = "",
        detail: String? = nil,
        tone: KozmosNoticeTone = .warning,
        status: KozmosNoticeStatus? = nil,
        icon: KozmosNoticeIcon = .tone,
        iconAlign: KozmosNoticeIconAlign = .start,
        collapsible: Bool = true,
        defaultExpanded: Bool = false,
        isExpanded: Binding<Bool>? = nil,
        expandLabel: String = "More",
        expandedLabel: String = "Expanded",
        collapsedLabel: String = "Collapsed",
        live: KozmosNoticeLive = .polite,
        dismissLabel: String = "Dismiss notice",
        onDismiss: (() -> Void)? = nil,
        @ViewBuilder summary: () -> Summary,
        @ViewBuilder action: () -> Action
    ) {
        self.init(
            spokenSummary: spokenSummary, summaryView: AnyView(summary()), detail: detail, tone: tone,
            status: status, icon: icon, iconAlign: iconAlign, collapsible: collapsible,
            defaultExpanded: defaultExpanded, isExpanded: isExpanded, expandLabel: expandLabel,
            expandedLabel: expandedLabel, collapsedLabel: collapsedLabel, live: live,
            dismissLabel: dismissLabel, onDismiss: onDismiss, action: action()
        )
    }

    private init(
        spokenSummary summary: String,
        summaryView: AnyView?,
        detail: String?,
        tone: KozmosNoticeTone,
        status: KozmosNoticeStatus?,
        icon: KozmosNoticeIcon,
        iconAlign: KozmosNoticeIconAlign,
        collapsible: Bool,
        defaultExpanded: Bool,
        isExpanded: Binding<Bool>?,
        expandLabel: String,
        expandedLabel: String,
        collapsedLabel: String,
        live: KozmosNoticeLive,
        dismissLabel: String,
        onDismiss: (() -> Void)?,
        action: Action
    ) {
        self.summary = summary
        self.summaryView = summaryView
        self.detail = detail
        self.tone = tone
        self.status = status
        self.icon = icon
        self.iconAlign = iconAlign
        self.collapsible = collapsible
        self.expandLabel = expandLabel
        self.expandedLabel = expandedLabel
        self.collapsedLabel = collapsedLabel
        self.live = live
        self.dismissLabel = dismissLabel
        self.onDismiss = onDismiss
        self.isExpanded = isExpanded
        self.action = action
        self._uncontrolled = State(initialValue: defaultExpanded)
    }

    /// What to announce when the summary goes from `old` to `new`. A notice
    /// that appears (`old` nil) says nothing: it mounts holding its words,
    /// which VoiceOver reads in place (GAP-226). A change of words while it
    /// is on screen is announced, unless `live` is off.
    static func announcement(from old: String?, to new: String, live: KozmosNoticeLive) -> KozmosNoticeAnnouncement? {
        guard let old, old != new, !new.isEmpty, live != .off else { return nil }
        return KozmosNoticeAnnouncement(message: new, queued: live == .polite)
    }

    var appearance: KozmosNoticeAppearance {
        KozmosNoticeAppearance(tone: tone, status: status, icon: icon)
    }

    private var hasDetail: Bool { !(detail ?? "").isEmpty }
    private var open: Bool { isExpanded?.wrappedValue ?? uncontrolled }
    /// Not collapsible means always shown.
    private var detailVisible: Bool { hasDetail && (!collapsible || open) }

    private func toggle() {
        let next = !open
        if let isExpanded {
            isExpanded.wrappedValue = next
        } else {
            uncontrolled = next
        }
    }

    private static var markSize: CGFloat { KozmosIconSize.sm.pointSize }
    private static var gap: CGFloat { KozmosDimensions.primitivesLayoutSpacing100 }
    /// Half the spacing scale's 4: a 16 mark centred on the summary's first line.
    private static var firstLineInset: CGFloat { KozmosDimensions.primitivesLayoutSpacing50 / 2 }
    /// The mark's column and its gap: the detail and the action start here.
    private static var leadInset: CGFloat { markSize + gap }
    /// The least a target is each way, Apple's 44 (decision 243).
    static var target: CGFloat { 44 }
    /// From More's box to the ×: the row's spacing and the close's own gap,
    /// React's `ms-2`.
    static var dismissGap: CGFloat { gap * 2 }

    /// More's target: 44 tall round its one-line box, and 44 wide where its
    /// words are narrower. With a close after it, it ends at More's own end
    /// and takes what it lacks towards the start, so it meets the close's
    /// target there and never overlaps it.
    static func moreTarget(beforeClose: Bool, _ direction: LayoutDirection) -> KozmosNoticeTarget {
        guard beforeClose else { return KozmosNoticeTarget(side: target) }
        return direction == .leftToRight
            ? KozmosNoticeTarget(side: target, right: 0)
            : KozmosNoticeTarget(side: target, left: 0)
    }

    /// The close's target: 44 square round its 16 ×, 14 past it each way,
    /// and towards a More before it as far as the gap, to More's edge, where
    /// More's target ends.
    static func closeTarget(afterMore: Bool, _ direction: LayoutDirection) -> KozmosNoticeTarget {
        let reach = (target - markSize) / 2
        let towardsMore = afterMore ? dismissGap : reach
        return direction == .leftToRight
            ? KozmosNoticeTarget(side: target, left: towardsMore, right: reach)
            : KozmosNoticeTarget(side: target, left: reach, right: towardsMore)
    }

    @ViewBuilder
    private var lead: some View {
        switch appearance.lead {
        case .none:
            EmptyView()
        case .spinner:
            KozmosSpinner(diameter: Self.markSize, color: tone.ink)
        case .toneMark(let name), .named(let name):
            if let partMark, let glyph = Self.partGlyph(partMark) {
                glyph
                    .stroke(style: KozmosPointrGlyph.style(size: Self.markSize))
                    .frame(width: Self.markSize, height: Self.markSize)
            } else {
                KozmosIcon(name, size: .sm)
            }
        }
    }

    /// The notice with a part's glyph for its mark, in the tone's colour:
    /// TourStep draws its instruction's pointer so.
    func partMark(_ component: String?) -> Self {
        var notice = self
        notice.partMark = component
        return notice
    }

    private static func partGlyph(_ component: String) -> KozmosPointrGlyph? {
        KozmosPointrIconPaths.part(component).flatMap { KozmosPointrGlyph.outline($0.joined(separator: " ")) }
    }

    private var summaryRow: some View {
        HStack(alignment: iconAlign == .center ? .center : .top, spacing: Self.gap) {
            if appearance.drawsLead {
                lead
                    .frame(width: Self.markSize, height: Self.markSize)
                    // On the first line, as React's mt-0.5.
                    .padding(.top, iconAlign == .start ? Self.firstLineInset : 0)
                    .foregroundColor(tone.ink)
                    .environment(\.kozmosIconHostInk, tone.ink)
                    .accessibilityHidden(true)
            }
            summaryContent
                .font(KozmosTypography.subheadline.weight(.semibold))
                .foregroundColor(tone.ink)
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
            // Summary, then the done check, then More: React's order.
            ForEach(appearance.trailing(hasMore: hasDetail && collapsible, dismissible: onDismiss != nil), id: \.self) { part in
                switch part {
                case .check:
                    KozmosIcon("check", size: .sm)
                        .padding(.top, iconAlign == .start ? Self.firstLineInset : 0)
                        .environment(\.kozmosIconHostInk, tone.ink)
                        .foregroundColor(tone.ink)
                        .accessibilityHidden(true)
                case .more:
                    Button(action: toggle) {
                        // React's More: its words and chevron 4 in from the
                        // start (`px-1`, its `-mr-1` taking the end's 4 back),
                        // centred on the summary's first line. Its box is one
                        // summary line tall, held by an empty line in the
                        // summary's font, so it never makes the row taller
                        // whatever the fonts measure; its target reaches past
                        // the row instead (moreTarget), and
                        // testNoticeMoreAndCloseTake44PointTargets taps it.
                        ZStack {
                            Text(verbatim: " ")
                                .font(KozmosTypography.subheadline.weight(.semibold))
                                .hidden()
                                .accessibilityHidden(true)
                            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                                Text(expandLabel)
                                    .font(KozmosTypography.caption.weight(.semibold))
                                KozmosIcon("chevron-down", size: .xs)
                                    .rotationEffect(.degrees(open ? 180 : 0))
                            }
                            .padding(.leading, KozmosDimensions.primitivesLayoutSpacing50)
                        }
                        .contentShape(Self.moreTarget(beforeClose: onDismiss != nil, layoutDirection))
                        .foregroundColor(tone.ink)
                        .environment(\.kozmosIconHostInk, tone.ink)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(expandLabel)
                    .accessibilityValue(open ? expandedLabel : collapsedLabel)
                case .dismiss:
                    // React's ms-2 and its 20 box round the ×: the × centres
                    // on the first line as the mark does, laid out at 16 so
                    // the row keeps its height. Its target reaches past the
                    // row instead (closeTarget), and
                    // testNoticeMoreAndCloseTake44PointTargets taps it.
                    Button(action: { onDismiss?() }) {
                        // By its name, x-close: KozmosIcon draws Pointr's,
                        // at 16, as the web's (decision 253).
                        KozmosIcon("x-close", size: .sm)
                            .frame(width: Self.markSize, height: Self.markSize)
                            .contentShape(Self.closeTarget(afterMore: hasDetail && collapsible, layoutDirection))
                            .foregroundColor(tone.ink)
                            .environment(\.kozmosIconHostInk, tone.ink)
                    }
                    .buttonStyle(.plain)
                    .padding(.top, iconAlign == .start ? Self.firstLineInset : 0)
                    .padding(.leading, Self.gap)
                    .accessibilityLabel(dismissLabel)
                }
            }
        }
    }

    @ViewBuilder
    private var summaryContent: some View {
        if let summaryView {
            summaryView
        } else {
            Text(summary)
        }
    }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)
        VStack(alignment: .leading, spacing: 0) {
            summaryRow
            if detailVisible, let detail {
                Text(detail)
                    .font(KozmosTypography.subheadline)
                    .foregroundColor(tone.ink)
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.leading, appearance.drawsLead ? Self.leadInset : 0)
                    .padding(.top, KozmosDimensions.primitivesLayoutSpacing75)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            if let action, Action.self != EmptyView.self {
                action
                    .padding(.leading, appearance.drawsLead ? Self.leadInset : 0)
                    .padding(.top, KozmosDimensions.primitivesLayoutSpacing150)
            }
        }
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(tone.fill.opacity(KozmosNoticeTone.washOpacity), in: shape)
        .overlay(shape.strokeBorder(tone.fill.opacity(tone.edgeOpacity), lineWidth: 1))
        .accessibilityElement(children: .contain)
        .accessibilityAddTraits(appearance.traits)
        // Its words as they were when it appeared, or last changed: it
        // appears saying nothing, and a change after that is announced.
        .onAppear { if heard == nil { heard = summary } }
        .onChange(of: summary) { new in
            post(Self.announcement(from: heard, to: new, live: live))
            heard = new
        }
    }

    private func post(_ announcement: KozmosNoticeAnnouncement?) {
        #if canImport(UIKit)
        guard let announcement else { return }
        UIAccessibility.post(
            notification: .announcement,
            argument: NSAttributedString(
                string: announcement.message,
                attributes: [.accessibilitySpeechQueueAnnouncement: announcement.queued]
            )
        )
        #endif
    }
}

extension KozmosNotice where Action == EmptyView {
    /// A notice with no control under its text.
    public init(
        _ summary: String,
        detail: String? = nil,
        tone: KozmosNoticeTone = .warning,
        status: KozmosNoticeStatus? = nil,
        icon: KozmosNoticeIcon = .tone,
        iconAlign: KozmosNoticeIconAlign = .start,
        collapsible: Bool = true,
        defaultExpanded: Bool = false,
        isExpanded: Binding<Bool>? = nil,
        expandLabel: String = "More",
        expandedLabel: String = "Expanded",
        collapsedLabel: String = "Collapsed",
        live: KozmosNoticeLive = .polite,
        dismissLabel: String = "Dismiss notice",
        onDismiss: (() -> Void)? = nil
    ) {
        self.init(
            summary, detail: detail, tone: tone, status: status, icon: icon,
            iconAlign: iconAlign, collapsible: collapsible, defaultExpanded: defaultExpanded,
            isExpanded: isExpanded, expandLabel: expandLabel, expandedLabel: expandedLabel,
            collapsedLabel: collapsedLabel, live: live, dismissLabel: dismissLabel,
            onDismiss: onDismiss
        ) { EmptyView() }
    }

    /// A notice whose summary is a view, with no control under its text.
    public init<Summary: View>(
        spokenSummary: String = "",
        detail: String? = nil,
        tone: KozmosNoticeTone = .warning,
        status: KozmosNoticeStatus? = nil,
        icon: KozmosNoticeIcon = .tone,
        iconAlign: KozmosNoticeIconAlign = .start,
        collapsible: Bool = true,
        defaultExpanded: Bool = false,
        isExpanded: Binding<Bool>? = nil,
        expandLabel: String = "More",
        expandedLabel: String = "Expanded",
        collapsedLabel: String = "Collapsed",
        live: KozmosNoticeLive = .polite,
        dismissLabel: String = "Dismiss notice",
        onDismiss: (() -> Void)? = nil,
        @ViewBuilder summary: () -> Summary
    ) {
        self.init(
            spokenSummary: spokenSummary, detail: detail, tone: tone, status: status, icon: icon,
            iconAlign: iconAlign, collapsible: collapsible, defaultExpanded: defaultExpanded,
            isExpanded: isExpanded, expandLabel: expandLabel, expandedLabel: expandedLabel,
            collapsedLabel: collapsedLabel, live: live, dismissLabel: dismissLabel,
            onDismiss: onDismiss, summary: summary
        ) { EmptyView() }
    }
}
