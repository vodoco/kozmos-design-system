import SwiftUI

/// Rows of `KozmosListItem`. By default it is the system's list, in its plain
/// style: it scrolls by itself, fills the height it is given and draws the
/// system's separators. With `scrolls: false` it stands in a page that
/// scrolls, as tall as its rows, in React's frame: the subtle border with the
/// control radius, a line between two rows, and each row at least 48 tall.
///
/// With a `marker` it is a list of words in place of a list of rows (GAP-502):
/// steps in their order, or things in none.
///
/// ```swift
/// KozmosList(marker: .number) {
///     KozmosListItem("Choose the second floor on the map.")
///     KozmosListItem("Press a desk that is free. You can ask for:") {
///         KozmosList(marker: .bullet) {
///             KozmosListItem("a window seat;")
///             KozmosListItem("two screens.")
///         }
///     }
///     KozmosListItem("Press Book.")
/// }
/// ```
public struct KozmosList<Content: View>: View {
    let scrolls: Bool
    let marker: KozmosListMarker?
    let start: Int
    let content: Content

    public init(@ViewBuilder content: () -> Content) {
        self.init(scrolls: true, content: content)
    }

    /// - Parameter scrolls: Whether the list scrolls by itself. `false` in a
    ///   page, a card or a sheet that scrolls, where the list is as tall as
    ///   its rows.
    public init(scrolls: Bool, @ViewBuilder content: () -> Content) {
        self.scrolls = scrolls
        self.marker = nil
        self.start = 1
        self.content = content()
    }

    /// A list of words, numbered or bulleted: no frame, no row height and no
    /// scrolling of its own, at 14 on 20 in the colour of the text around it.
    /// The numbers stand dot under dot to 99, and a wrapped line hangs under
    /// its words; right to left they stand on the right. All of it grows with
    /// the reader's text size.
    ///
    /// VoiceOver reads a number with its item, "2. Press Book.", and no
    /// bullet. Never type the number into the words.
    ///
    /// - Parameters:
    ///   - marker: What stands before each item.
    ///   - start: The first number, for steps that go on after a picture or a
    ///     sentence. A bulleted list has none.
    ///   - content: A `KozmosListItem` for each item. One that holds a list
    ///     of its own takes it at its end.
    public init(marker: KozmosListMarker, start: Int = 1, @ViewBuilder content: () -> Content) {
        self.scrolls = false
        self.marker = marker
        self.start = start
        self.content = content()
    }

    public var body: some View {
        if let marker {
            KozmosListOfWords(marker: marker, start: start, content: content)
        } else if scrolls {
            List { content }
                .listStyle(PlainListStyle())
        } else {
            VStack(spacing: KozmosDimensions.primitivesLayoutSpacing0) { content }
                .environment(\.kozmosListIsFramed, true)
                .frame(maxWidth: .infinity)
                .padding(1)
                .background(KozmosColors.primitivesColorsBackground0)
                .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
                .overlay {
                    RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                        .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
                }
                .accessibilityElement(children: .contain)
        }
    }
}

private struct KozmosListIsFramedKey: EnvironmentKey {
    static let defaultValue = false
}

private extension EnvironmentValues {
    /// Whether a row is in a list that draws its own frame, and so keeps its
    /// own room and line: the system's list gives a row both.
    var kozmosListIsFramed: Bool {
        get { self[KozmosListIsFramedKey.self] }
        set { self[KozmosListIsFramedKey.self] = newValue }
    }
}

/// A row of a `KozmosList`. Its text alone, or, with any of its slots
/// (GAP-195, decision 135), React's ListItem filled in: a mark at the start,
/// centred on the title's line; the title with something beside it, a
/// description and a meta line under it; one control at the end. The
/// checklist row and the settings row are this row.
///
/// ```swift
/// KozmosListItem("Explore the map", description: "Pan, zoom and change levels.", meta: "2 min")
///     .leading { KozmosListItemStatus(.done) }
///     .titleAddon { KozmosTag("Viewer", variant: .secondary) }
///     .trailing { KozmosButton("Replay", size: .sm) {} }
/// ```
///
/// VoiceOver reads the slots in their order, so a status at the start is
/// heard before the title. `selected` tints the row theme 0, as a ticked
/// persona's row is; it is drawn only: the row's control says it is checked.
///
/// In a list with a `marker` it is an item of words: its text after its number
/// or its bullet, with a list of its own under it where it has one.
public struct KozmosListItem: View {
    let text: String
    let descriptionText: String?
    let metaText: String?
    let selected: Bool
    var leadingView: AnyView?
    var titleAddonView: AnyView?
    var metaView: AnyView?
    var trailingView: AnyView?
    /// Under the row's words: a list of its own.
    var contentView: AnyView?
    /// The title in the muted grey: a disabled setting's name.
    var titleMuted = false
    /// Whether the leading status is running: its title is semibold then
    /// (decision 244). The status says so through a preference.
    @State private var leadingRunning = false
    @Environment(\.kozmosListIsFramed) private var framed
    /// The list of words it is an item of, and which of them it is.
    @Environment(\.kozmosListOfWords) private var list
    @State private var item = UUID()
    /// One line of the title, at the reader's text size.
    @ScaledMetric(wrappedValue: KozmosTextStep.small.line, relativeTo: KozmosTextStep.small.curve) private var titleLine: CGFloat

    /// - Parameters:
    ///   - text: The row's text, or its title once it has slots.
    ///   - description: Under the title, in the muted colour.
    ///   - meta: Under the description, smaller, in the muted colour.
    ///   - selected: Tinted, theme 0: a row whose box is ticked.
    public init(
        _ text: String,
        description: String? = nil,
        meta: String? = nil,
        selected: Bool = false
    ) {
        self.text = text
        self.descriptionText = description
        self.metaText = meta
        self.selected = selected
    }

    /// An item with a list of its own, 4 under its words.
    ///
    /// - Parameter content: What stands under the words, a
    ///   `KozmosList(marker:)`.
    public init<V: View>(_ text: String, @ViewBuilder content: () -> V) {
        self.init(text)
        self.contentView = AnyView(content())
    }

    /// At the start, centred on the title's line: a `KozmosListItemStatus`,
    /// an icon, a persona's mark.
    public func leading<V: View>(@ViewBuilder _ content: () -> V) -> KozmosListItem {
        var copy = self
        copy.leadingView = AnyView(content())
        return copy
    }

    /// Beside the title: a role tag, an info button, a setting's state.
    public func titleAddon<V: View>(@ViewBuilder _ content: () -> V) -> KozmosListItem {
        var copy = self
        copy.titleAddonView = AnyView(content())
        return copy
    }

    /// Under the description, in place of `meta`'s words: a line of views.
    public func metaContent<V: View>(@ViewBuilder _ content: () -> V) -> KozmosListItem {
        var copy = self
        copy.metaView = AnyView(content())
        return copy
    }

    /// At the end, centred on the row: the row's one control.
    public func trailing<V: View>(@ViewBuilder _ content: () -> V) -> KozmosListItem {
        var copy = self
        copy.trailingView = AnyView(content())
        return copy
    }

    /// Whether the row draws its slots rather than its text alone.
    var isSlotted: Bool {
        descriptionText != nil || metaText != nil || selected || leadingView != nil
            || titleAddonView != nil || metaView != nil || trailingView != nil
    }

    public var body: some View {
        if list == nil, framed {
            row
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
                .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing150)
                .frame(minHeight: 48)
                .background(tint)
                // The line over the row, in the last point of the row above
                // it. The first row's lies on the frame.
                .overlay(alignment: .top) { KozmosSeparator().offset(y: -1) }
        } else {
            row
        }
    }

    @ViewBuilder private var row: some View {
        if let contentView {
            VStack(alignment: .leading, spacing: KozmosListOfWordsLook.between) {
                ownRow
                // Its rows are not this list's: only a list of words inside
                // gives them a mark, and only a framed one a frame.
                contentView
                    .environment(\.kozmosListOfWords, nil)
                    .environment(\.kozmosListIsFramed, false)
            }
        } else {
            ownRow
        }
    }

    @ViewBuilder private var ownRow: some View {
        if isSlotted {
            slotted
        } else if list != nil {
            Text(text)
                .kozmosFont(.small)
                .fixedSize(horizontal: false, vertical: true)
                .modifier(KozmosSaysItsPlace(list: list, item: item, words: text))
        } else {
            Text(text).kozmosFont(.small)
        }
    }

    /// A title over or beside a slot is medium, or semibold while it runs;
    /// a row that is its text alone is regular, tinted or not.
    private var titleWeight: Font.Weight {
        if leadingRunning { return .semibold }
        let alone = descriptionText == nil && metaText == nil && leadingView == nil && titleAddonView == nil
            && metaView == nil && trailingView == nil
        return alone ? .regular : .medium
    }

    /// React's tint: theme 0, CardHeader's subtle strip.
    private var tint: Color { selected ? KozmosColors.primitivesColorsTheme0 : Color.clear }

    private var slotted: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            if let leadingView {
                KozmosListItemMarkLayout(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                    leadingView
                        .onPreferenceChange(KozmosListItemStatusRunningKey.self) { running in
                            leadingRunning = running
                        }
                    words.frame(maxWidth: .infinity, alignment: .leading)
                }
            } else {
                words.frame(maxWidth: .infinity, alignment: .leading)
                    .fixedSize(horizontal: false, vertical: true)
            }
            if let trailingView { trailingView }
        }
        .background(tint)
        .listRowBackground(selected ? KozmosColors.primitivesColorsTheme0 : nil)
    }

    private var title: some View {
        Text(text)
            .kozmosFont(.small, weight: titleWeight)
            .foregroundColor(titleMuted ? KozmosColors.primitivesColorsForeground400 : KozmosInk.default)
            .fixedSize(horizontal: false, vertical: true)
            .modifier(KozmosSaysItsPlace(list: list, item: item, words: text))
            // Where the mark at the row's start stands.
            .alignmentGuide(.kozmosTitleLine) { _ in titleLine / 2 }
    }

    private var words: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing25) {
            if let titleAddonView {
                // What stands beside the title goes under it where the two do
                // not fit in one row, as the web's.
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) { title; titleAddonView }
                    VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) { title; titleAddonView }
                }
            } else {
                title
            }
            if let descriptionText {
                Text(descriptionText)
                    .kozmosFont(.small)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .fixedSize(horizontal: false, vertical: true)
            }
            if let metaView {
                metaView
                    .kozmosFont(.caption, lineBox: false)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .padding(.top, KozmosDimensions.primitivesLayoutSpacing25)
            } else if let metaText {
                // 4 under what is over it, as the web's.
                Text(metaText)
                    .kozmosFont(.caption)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .padding(.top, KozmosDimensions.primitivesLayoutSpacing25)
            }
        }
    }
}

private extension VerticalAlignment {
    private enum KozmosTitleLine: AlignmentID {
        static func defaultValue(in context: ViewDimensions) -> CGFloat { context[VerticalAlignment.center] }
    }

    /// The middle of a row's title's first line, wherever what stands beside
    /// the title puts it: a tag's 24 or a button's 44 makes that line taller.
    static let kozmosTitleLine = VerticalAlignment(KozmosTitleLine.self)
}

/// A row's mark and its words: the mark centred on the title's first line, and
/// where it is taller than that allows, both from the row's top, words shorter
/// than the mark centred on it.
private struct KozmosListItemMarkLayout: Layout {
    let spacing: CGFloat

    private struct Row { var mark: CGSize, words: CGSize, markTop: CGFloat, wordsTop: CGFloat }

    private func row(_ width: CGFloat?, _ subviews: Subviews) -> Row {
        let mark = subviews[0].sizeThatFits(.unspecified)
        let words = subviews[1].dimensions(in: ProposedViewSize(width: width.map { max(0, $0 - mark.width - spacing) }, height: nil))
        return Row(mark: mark, words: CGSize(width: words.width, height: words.height),
                   markTop: max(0, words[.kozmosTitleLine] - mark.height / 2),
                   wordsTop: max(0, (mark.height - words.height) / 2))
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let row = row(proposal.width, subviews)
        return CGSize(width: row.mark.width + spacing + row.words.width,
                      height: max(row.markTop + row.mark.height, row.wordsTop + row.words.height))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let row = row(bounds.width, subviews)
        subviews[0].place(at: CGPoint(x: bounds.minX, y: bounds.minY + row.markTop), proposal: ProposedViewSize(row.mark))
        subviews[1].place(at: CGPoint(x: bounds.minX + row.mark.width + spacing, y: bounds.minY + row.wordsTop),
                          proposal: ProposedViewSize(width: max(0, bounds.width - row.mark.width - spacing), height: row.words.height))
    }
}

/// A step's status (GAP-195; decision 244 added running, failed and
/// skipped): not started, in progress (a step someone has started), running
/// (work the system is doing), done, failed or skipped.
public enum KozmosListItemStatusValue: Equatable, CaseIterable {
    case todo, inProgress, running, done, failed, skipped

    /// What VoiceOver reads by default, in English.
    public var defaultLabel: String {
        switch self {
        case .todo: return "Not started"
        case .inProgress: return "In progress"
        case .running: return "Running"
        case .done: return "Done"
        case .failed: return "Failed"
        case .skipped: return "Skipped"
        }
    }
}

/// Whether a row's leading status is running, read by `KozmosListItem` to
/// set its title semibold (decision 244).
struct KozmosListItemStatusRunningKey: PreferenceKey {
    static let defaultValue = false
    static func reduce(value: inout Bool, nextValue: () -> Bool) {
        value = value || nextValue()
    }
}

/// A step's status mark, for `KozmosListItem.leading`: Stepper's step marks
/// at 20, as React's ListItemStatus draws them. Done is the theme fill with
/// a check; in progress a 2pt theme ring round an 8pt dot; running the
/// theme's turning arc, at rest under Reduce Motion, its row's title
/// semibold; failed the danger alert circle; skipped a 1pt ring in
/// foreground 500 with an 8 by 2 dash; not started that ring alone. Only
/// the mark is coloured. One element, read by its words, "Done" by default:
/// first in the row, so the status is heard with the title.
public struct KozmosListItemStatus: View {
    let status: KozmosListItemStatusValue
    let label: String?

    public init(_ status: KozmosListItemStatusValue, label: String? = nil) {
        self.status = status
        self.label = label
    }

    var spokenLabel: String { label ?? status.defaultLabel }

    public var body: some View {
        ZStack {
            switch status {
            case .done:
                Circle().fill(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle)
                KozmosPartMark("check", size: 12)
                    .foregroundColor(KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle)
            case .inProgress:
                Circle().strokeBorder(KozmosColors.primitivesColorsTheme600, lineWidth: 2)
                Circle()
                    .fill(KozmosColors.primitivesColorsTheme600)
                    .frame(width: 8, height: 8)
            case .running:
                // Spinner's own arc: it turns as every Kozmos spinner does,
                // and rests under Reduce Motion. Its label is the mark's.
                KozmosSpinner(diameter: 20, color: KozmosColors.primitivesColorsTheme600, label: spokenLabel)
            case .failed:
                // Icon's alert-circle, the danger emotion's mark.
                KozmosIcon("alert-circle", size: .md)
                    .environment(\.kozmosIconHostInk, KozmosColors.semanticsEmotionDangerText)
            case .skipped:
                Circle().strokeBorder(KozmosColors.primitivesColorsForeground500, lineWidth: 1)
                Capsule()
                    .fill(KozmosColors.primitivesColorsForeground500)
                    .frame(width: 8, height: 2)
            case .todo:
                Circle().strokeBorder(KozmosColors.primitivesColorsForeground500, lineWidth: 1)
            }
        }
        .frame(width: 20, height: 20)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: spokenLabel))
        .preference(key: KozmosListItemStatusRunningKey.self, value: status == .running)
    }
}
