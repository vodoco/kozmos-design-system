import SwiftUI

/// How roomy a table's rows are, as React's `density` (GAP-503).
public enum KozmosTableDensity: Sendable, Hashable, CaseIterable {
    /// 16 above and below a cell's words: a row of one line is 52.
    case `default`
    /// 8 above and below them: a row of one line is 36. A row with a checkbox
    /// is as tall as its target, 44, and so is the row of the columns' names.
    /// The words keep their size, and the columns their 16 at each side.
    case compact

    /// A cell's padding above and below its words; nil is SwiftUI's own, 16.
    var cellPadding: CGFloat? { self == .compact ? KozmosDimensions.primitivesLayoutSpacing100 : nil }
    /// The least the row of the columns' names is, as the web's on touch.
    var headerHeight: CGFloat? { self == .compact ? 44 : nil }
}

/// The density of the table a row is in, which the app builds the row for.
private struct KozmosTableDensityKey: EnvironmentKey {
    static let defaultValue: KozmosTableDensity = .default
}

extension EnvironmentValues {
    var kozmosTableDensity: KozmosTableDensity {
        get { self[KozmosTableDensityKey.self] }
        set { self[KozmosTableDensityKey.self] = newValue }
    }
}

/// Rows of data in columns, in a frame. `header`, last, names the columns: a
/// `KozmosTableRow` of `KozmosTableHeaderCell`s, with as many cells as a row.
///
/// ```swift
/// KozmosTable(places) { place in
///     KozmosTableRow { KozmosTableCell(place.name); KozmosTableCell(place.floor) }
/// } header: {
///     KozmosTableRow { KozmosTableHeaderCell("Place"); KozmosTableHeaderCell("Floor") }
/// }
/// ```
public struct KozmosTable<Data: RandomAccessCollection, RowContent: View>: View where Data.Element: Identifiable {
    let data: Data
    let rowContent: (Data.Element) -> RowContent
    /// The columns' names, else nil.
    let header: AnyView?
    /// A selectable table's selection (GAP-171), else nil.
    let selection: Binding<Set<Data.Element.ID>>?
    let selectAllLabel: String
    let rowSelectLabel: (Data.Element) -> String
    let selectionAnnouncement: (Int, Int) -> String
    let density: KozmosTableDensity
    /// The rows whose checkbox is disabled (GAP-458).
    let rowSelectDisabled: (Data.Element) -> Bool
    let selectAllDisabled: Bool

    /// - Parameter density: How roomy the rows are (GAP-503): `.compact` pads a
    ///   cell by 8 above and below its words, not 16.
    public init(
        _ data: Data,
        density: KozmosTableDensity = .default,
        @ViewBuilder rowContent: @escaping (Data.Element) -> RowContent
    ) {
        self.init(data, header: nil, density: density, rowContent: rowContent)
    }

    /// A table whose columns have names: `header` is its first row.
    public init<Header: View>(
        _ data: Data,
        density: KozmosTableDensity = .default,
        @ViewBuilder rowContent: @escaping (Data.Element) -> RowContent,
        @ViewBuilder header: () -> Header
    ) {
        self.init(data, header: AnyView(header()), density: density, rowContent: rowContent)
    }

    private init(_ data: Data, header: AnyView?, density: KozmosTableDensity, rowContent: @escaping (Data.Element) -> RowContent) {
        self.data = data
        self.rowContent = rowContent
        self.header = header
        self.selection = nil
        self.selectAllLabel = ""
        self.rowSelectLabel = { _ in "" }
        self.selectionAnnouncement = KozmosTableSelection.announcement
        self.density = density
        self.rowSelectDisabled = { _ in false }
        self.selectAllDisabled = false
    }

    /// A table whose rows can be selected (GAP-171), React's `selectable`
    /// Table. Each row starts with a checkbox that selects it, named by
    /// `rowSelectLabel` (pass the row's own words: "Select Ada Lovelace");
    /// a first row holds a checkbox, `selectAllLabel`, that selects every
    /// row, mixed while some are, and clears them all when they all are. A
    /// selected row is drawn on the hover fill with no divider under it
    /// (decision 207). VoiceOver hears the count as the select-all box's
    /// value, and is told it when it changes: `selectionAnnouncement`, given
    /// the count and the rows, "No rows selected", "1 row selected" and "3
    /// rows selected" by default.
    ///
    /// `selection` holds the selected rows' ids. Selecting all adds this
    /// table's rows to it and clearing takes them out, so ids of rows it no
    /// longer draws are kept, as React's are.
    ///
    /// `rowSelectDisabled` says which rows' checkboxes are disabled (GAP-458),
    /// as React's `TableRowSelect`'s: the box alone is, and the row's words
    /// keep their ink. `selectAllDisabled` disables the box that selects every
    /// row, which with no rows is disabled as it was. A press on it takes every
    /// row, one whose own box is disabled too, as the web's does.
    public init(
        _ data: Data,
        selection: Binding<Set<Data.Element.ID>>,
        selectAllLabel: String = "Select all rows",
        rowSelectLabel: @escaping (Data.Element) -> String = { _ in "Select row" },
        selectionAnnouncement: @escaping (Int, Int) -> String = KozmosTableSelection.announcement,
        density: KozmosTableDensity = .default,
        rowSelectDisabled: @escaping (Data.Element) -> Bool = { _ in false },
        selectAllDisabled: Bool = false,
        @ViewBuilder rowContent: @escaping (Data.Element) -> RowContent
    ) {
        self.init(data, header: nil, selection: selection, selectAllLabel: selectAllLabel, rowSelectLabel: rowSelectLabel,
                  selectionAnnouncement: selectionAnnouncement, density: density, rowSelectDisabled: rowSelectDisabled,
                  selectAllDisabled: selectAllDisabled, rowContent: rowContent)
    }

    /// A table whose rows can be selected and whose columns have names: the
    /// box that selects every row is the header's first, and `selectAllLabel`
    /// is heard, not drawn, as React's `TableSelectAll`.
    public init<Header: View>(
        _ data: Data,
        selection: Binding<Set<Data.Element.ID>>,
        selectAllLabel: String = "Select all rows",
        rowSelectLabel: @escaping (Data.Element) -> String = { _ in "Select row" },
        selectionAnnouncement: @escaping (Int, Int) -> String = KozmosTableSelection.announcement,
        density: KozmosTableDensity = .default,
        rowSelectDisabled: @escaping (Data.Element) -> Bool = { _ in false },
        selectAllDisabled: Bool = false,
        @ViewBuilder rowContent: @escaping (Data.Element) -> RowContent,
        @ViewBuilder header: () -> Header
    ) {
        self.init(data, header: AnyView(header()), selection: selection, selectAllLabel: selectAllLabel, rowSelectLabel: rowSelectLabel,
                  selectionAnnouncement: selectionAnnouncement, density: density, rowSelectDisabled: rowSelectDisabled,
                  selectAllDisabled: selectAllDisabled, rowContent: rowContent)
    }

    private init(
        _ data: Data,
        header: AnyView?,
        selection: Binding<Set<Data.Element.ID>>,
        selectAllLabel: String,
        rowSelectLabel: @escaping (Data.Element) -> String,
        selectionAnnouncement: @escaping (Int, Int) -> String,
        density: KozmosTableDensity,
        rowSelectDisabled: @escaping (Data.Element) -> Bool,
        selectAllDisabled: Bool,
        rowContent: @escaping (Data.Element) -> RowContent
    ) {
        self.data = data
        self.rowContent = rowContent
        self.header = header
        self.selection = selection
        self.selectAllLabel = selectAllLabel
        self.rowSelectLabel = rowSelectLabel
        self.selectionAnnouncement = selectionAnnouncement
        self.density = density
        self.rowSelectDisabled = rowSelectDisabled
        self.selectAllDisabled = selectAllDisabled
    }

    private var rowIds: [Data.Element.ID] { data.map(\.id) }

    public var body: some View {
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing0) {
            if let selection {
                selectAllRow(selection)
            } else if let header {
                header
                    .frame(minHeight: density.headerHeight)
                KozmosSeparator()
            }
            ForEach(data) { item in
                if let selection {
                    selectableRow(item, selection)
                } else {
                    VStack(spacing: KozmosDimensions.primitivesLayoutSpacing0) {
                        rowContent(item)
                        KozmosSeparator()
                    }
                }
            }
        }
        .environment(\.kozmosTableDensity, density)
        .background(KozmosColors.primitivesColorsBackground0)
        .cornerRadius(KozmosDimensions.semanticsRadiusControl)
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
        )
    }

    /// The first row: the checkbox that selects every row, its state from
    /// how many are, and the count as its value.
    @ViewBuilder
    private func selectAllRow(_ selection: Binding<Set<Data.Element.ID>>) -> some View {
        let ids = rowIds
        let count = ids.filter { selection.wrappedValue.contains($0) }.count
        let words = selectionAnnouncement(selection.wrappedValue.count, ids.count)
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing0) {
            let state = Binding<KozmosCheckboxState>(
                get: { KozmosTableSelection.headerState(selected: count, total: ids.count) },
                set: { next in
                    selection.wrappedValue = KozmosTableSelection.selectingAll(
                        next == .checked, rows: ids, in: selection.wrappedValue)
                }
            )
            if let header {
                // Laid out as a row is, so the columns stand under their names.
                HStack(spacing: KozmosDimensions.primitivesLayoutSpacing0) {
                    KozmosCheckbox(checked: state, disabled: ids.isEmpty || selectAllDisabled)
                        .target(leading: KozmosTableSelection.edge, trailing: KozmosTableSelection.edge)
                        .accessibilityLabel(Text(verbatim: selectAllLabel))
                        .accessibilityValue(Text(verbatim: words))
                        .padding(.trailing, -KozmosTableSelection.edge)
                        .zIndex(1)
                    header
                }
            } else {
                HStack {
                    KozmosCheckbox(checked: state, label: selectAllLabel, disabled: ids.isEmpty || selectAllDisabled)
                        .accessibilityValue(Text(verbatim: words))
                    Spacer(minLength: 0)
                }
                .padding(.horizontal)
            }
            KozmosSeparator()
        }
        .onChange(of: selection.wrappedValue.count) { _ in
            KozmosTableSelection.announce(selectionAnnouncement(selection.wrappedValue.count, ids.count))
        }
    }

    /// A row with its checkbox first, on the hover fill while selected, with
    /// no divider under it then (decision 207); its 1pt stays, clear, so no
    /// row moves when the selection does. The box is 16 in and the first words
    /// 16 after it (GAP-601), as on the web and on Compose; its target is all
    /// that is before them, over the row's own padding.
    @ViewBuilder
    private func selectableRow(_ item: Data.Element, _ selection: Binding<Set<Data.Element.ID>>) -> some View {
        let selected = selection.wrappedValue.contains(item.id)
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing0) {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing0) {
                KozmosCheckbox(
                    checked: Binding(
                        get: { selection.wrappedValue.contains(item.id) },
                        set: { on in
                            if on { selection.wrappedValue.insert(item.id) } else { selection.wrappedValue.remove(item.id) }
                        }
                    ),
                    disabled: rowSelectDisabled(item)
                )
                .target(leading: KozmosTableSelection.edge, trailing: KozmosTableSelection.edge)
                .accessibilityLabel(Text(verbatim: rowSelectLabel(item)))
                .padding(.trailing, -KozmosTableSelection.edge)
                .zIndex(1)
                rowContent(item)
            }
            .background(KozmosTableSelection.fill(selected: selected))
            KozmosSeparator()
                .opacity(KozmosTableSelection.dividerOpacity(selected: selected))
        }
    }
}

/// A selectable table's rules (GAP-171), as React's Table keeps them.
public enum KozmosTableSelection {
    /// From the row's edge to a checkbox, and from the box to the first words.
    static let edge = KozmosDimensions.primitivesLayoutSpacing200

    /// What VoiceOver is told when the selection changes, by default:
    /// "No rows selected", "1 row selected", "3 rows selected".
    public static func announcement(count: Int, total: Int) -> String {
        switch count {
        case 0: return "No rows selected"
        case 1: return "1 row selected"
        default: return "\(count) rows selected"
        }
    }

    /// The select-all box: unchecked with none of the rows selected, checked
    /// with all of them, mixed between.
    public static func headerState(selected: Int, total: Int) -> KozmosCheckboxState {
        if selected == 0 || total == 0 { return .unchecked }
        return selected >= total ? .checked : .indeterminate
    }

    /// The selection after the select-all box is set: every row added, or
    /// every row taken out, and any other ids kept.
    public static func selectingAll<ID: Hashable>(_ on: Bool, rows: [ID], in selection: Set<ID>) -> Set<ID> {
        on ? selection.union(rows) : selection.subtracting(rows)
    }

    /// A row's fill: the hover fill while selected, as React's
    /// `data-state=selected` row's `bg-hover-fill`.
    static func fill(selected: Bool) -> Color {
        selected ? KozmosColors.semanticsHoverFill : Color.clear
    }

    /// The divider under a row: none under a selected one (decision 207),
    /// whose fill is the divider's own colour in dark.
    static func dividerOpacity(selected: Bool) -> Double {
        selected ? 0 : 1
    }

    static func announce(_ words: String) {
        #if canImport(UIKit)
        UIAccessibility.post(notification: .announcement, argument: words)
        #endif
    }
}

/// A row's highlight (GAP-276): `.new`, a row just added.
public enum KozmosTableRowHighlight: Hashable, Sendable {
    /// A row just added, so the eye finds it: the informative surface, held
    /// three deliberate durations and faded over a fourth.
    case new

    /// How long the tint holds, and how long it fades, in seconds: 3 × and
    /// 1 × `KozmosMotion`'s deliberate duration, 1.84 s in all. Under Reduce
    /// Motion it holds the whole 1.84 s and clears with no fade.
    func timing(reduceMotion: Bool) -> (hold: TimeInterval, fade: TimeInterval) {
        let deliberate = KozmosMotion.semanticsMotionDurationDeliberate
        return reduceMotion ? (deliberate * 4, 0) : (deliberate * 3, deliberate)
    }
}

public struct KozmosTableRow<Content: View>: View {
    let highlight: KozmosTableRowHighlight?
    let content: Content
    @State private var tinted = false
    @Environment(\.kozmosTableDensity) private var density
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    public init(@ViewBuilder content: () -> Content) {
        self.init(highlight: nil, content: content)
    }

    /// - Parameter highlight: `.new` for a row just added (GAP-276): it tints
    ///   in the informative surface when it appears and fades back, so the
    ///   eye finds it. `nil`, the default, draws the row as before.
    public init(highlight: KozmosTableRowHighlight?, @ViewBuilder content: () -> Content) {
        self.highlight = highlight
        self.content = content()
    }

    /// The row's fill: the informative surface while a highlight is shown,
    /// else none.
    static func fill(highlight: KozmosTableRowHighlight?, shown: Bool) -> Color {
        highlight != nil && shown ? KozmosColors.semanticsEmotionInformativeSurface : Color.clear
    }

    public var body: some View {
        KozmosTableColumns {
            content
        }
        .padding(.horizontal)
        .padding(.vertical, density.cellPadding)
        .background(Self.fill(highlight: highlight, shown: tinted))
        .task(id: highlight) { await run() }
    }

    /// Shows the tint, holds it, then fades it with the standard curve, or,
    /// under Reduce Motion, clears it at once.
    @MainActor private func run() async {
        guard let highlight else {
            tinted = false
            return
        }
        let timing = highlight.timing(reduceMotion: reduceMotion)
        tinted = true
        try? await Task.sleep(nanoseconds: UInt64(timing.hold * 1_000_000_000))
        guard !Task.isCancelled else { return }
        if timing.fade > 0 {
            withAnimation(KozmosMotion.semanticsMotionEasingStandard.animation(duration: timing.fade)) { tinted = false }
        } else {
            tinted = false
        }
    }
}

/// Whether a cell's words stand at its end, for the row that lays it out.
private struct KozmosTableNumericKey: LayoutValueKey {
    static let defaultValue = false
}

/// A row's cells in their columns: an `HStack`, but that a number stands 32
/// before the words of the column after it, as the web's padding of 16 at each
/// side of a cell leaves it, where a stack leaves 8. The last column's number ends on the row's edge. A row with no
/// numeric cell is the stack's own.
private struct KozmosTableColumns: Layout {
    private let stack = AnyLayout(HStackLayout())
    private let room = KozmosDimensions.primitivesLayoutSpacing400

    /// What stands in a row is told it is in a horizontal stack: a `Divider`
    /// stands up in it. `HStackLayout`'s own properties do not say so.
    static var layoutProperties: LayoutProperties {
        var properties = LayoutProperties()
        properties.stackOrientation = .horizontal
        return properties
    }

    func makeCache(subviews: Subviews) -> AnyLayout.Cache { stack.makeCache(subviews: subviews) }
    func updateCache(_ cache: inout AnyLayout.Cache, subviews: Subviews) { stack.updateCache(&cache, subviews: subviews) }
    func spacing(subviews: Subviews, cache: inout AnyLayout.Cache) -> ViewSpacing { stack.spacing(subviews: subviews, cache: &cache) }

    func explicitAlignment(of guide: HorizontalAlignment, in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews,
                           cache: inout AnyLayout.Cache) -> CGFloat? {
        stack.explicitAlignment(of: guide, in: bounds, proposal: proposal, subviews: subviews, cache: &cache)
    }

    func explicitAlignment(of guide: VerticalAlignment, in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews,
                           cache: inout AnyLayout.Cache) -> CGFloat? {
        stack.explicitAlignment(of: guide, in: bounds, proposal: proposal, subviews: subviews, cache: &cache)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout AnyLayout.Cache) -> CGSize {
        let size = stack.sizeThatFits(proposal: proposal, subviews: subviews, cache: &cache)
        guard hasNumbers(subviews), proposal.width != nil else { return size }
        let columns = columns(in: size.width, height: proposal.height, subviews)
        return CGSize(width: size.width, height: columns.map(\.size.height).max() ?? size.height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout AnyLayout.Cache) {
        guard hasNumbers(subviews) else {
            stack.placeSubviews(in: bounds, proposal: proposal, subviews: subviews, cache: &cache)
            return
        }
        for (column, subview) in zip(columns(in: bounds.width, height: bounds.height, subviews), subviews) {
            subview.place(at: CGPoint(x: bounds.minX + column.x, y: bounds.midY), anchor: .leading,
                          proposal: ProposedViewSize(width: column.size.width, height: bounds.height))
        }
    }

    private func hasNumbers(_ subviews: Subviews) -> Bool { subviews.contains { $0[KozmosTableNumericKey.self] } }

    /// The columns' starts and sizes, shared out as a stack shares them: what
    /// stretches least first, and what is left between the rest.
    private func columns(in width: CGFloat, height: CGFloat?, _ subviews: Subviews) -> [(x: CGFloat, size: CGSize)] {
        let gaps = subviews.indices.map { i in
            i + 1 < subviews.endIndex ? subviews[i].spacing.distance(to: subviews[i + 1].spacing, along: .horizontal) : 0
        }
        let stretch = subviews.map { $0.sizeThatFits(ProposedViewSize(width: .infinity, height: height)).width
            - $0.sizeThatFits(ProposedViewSize(width: 0, height: height)).width }
        let order = subviews.indices.sorted { (-subviews[$0].priority, stretch[$0], $0) < (-subviews[$1].priority, stretch[$1], $1) }
        var left = max(width - gaps.reduce(0, +), 0)
        var sizes = [CGSize](repeating: .zero, count: subviews.count)
        for (done, i) in order.enumerated() {
            let share = left / CGFloat(order.count - done)
            sizes[i] = subviews[i].sizeThatFits(ProposedViewSize(width: share, height: height))
            left = max(left - sizes[i].width, 0)
        }
        var x: CGFloat = 0
        return subviews.indices.map { i in
            let start = x
            x += sizes[i].width + gaps[i]
            guard subviews[i][KozmosTableNumericKey.self], i + 1 < subviews.endIndex else { return (start, sizes[i]) }
            // The number is never cut or broken for its room: the room goes first.
            let whole = subviews[i].sizeThatFits(.unspecified).width
            let kept = min(max(sizes[i].width - max(room - gaps[i], 0), whole), sizes[i].width)
            return (start, subviews[i].sizeThatFits(ProposedViewSize(width: kept, height: height)))
        }
    }
}

public struct KozmosTableCell: View {
    let text: String
    let numeric: Bool

    public init(_ text: String) {
        self.init(text, numeric: false)
    }

    /// - Parameter numeric: A count, a percentage or a size (GAP-458): at the
    ///   cell's end, in figures of one width, so a column of them lines up.
    ///   Give its column's name the same.
    public init(_ text: String, numeric: Bool) {
        self.text = text
        self.numeric = numeric
    }

    public var body: some View {
        Text(text)
            .kozmosFont(.small)
            .modifier(KozmosTableFigures(numeric: numeric))
    }
}

/// A cell's side and figures.
private struct KozmosTableFigures: ViewModifier {
    let numeric: Bool

    func body(content: Content) -> some View {
        (numeric ? AnyView(content.monospacedDigit().multilineTextAlignment(.trailing)) : AnyView(content))
            .frame(maxWidth: .infinity, alignment: numeric ? .trailing : .leading)
            .layoutValue(key: KozmosTableNumericKey.self, value: numeric)
    }
}

/// How a column is sorted (GAP-458), as React's `sortDirection`.
public enum KozmosTableSortDirection: String, CaseIterable, Sendable {
    /// Smallest, first or oldest at the top: an arrow up.
    case ascending
    /// The other way: an arrow down.
    case descending
    /// It can be sorted and is not: an arrow both ways, dimmed.
    case none

    /// What VoiceOver hears after the column's name, by default.
    public static func label(_ direction: KozmosTableSortDirection) -> String {
        switch direction {
        case .ascending: return "Sorted ascending"
        case .descending: return "Sorted descending"
        case .none: return "Not sorted"
        }
    }

    /// The web's marks.
    var mark: String {
        switch self {
        case .ascending: return "arrow-up"
        case .descending: return "arrow-down"
        case .none: return "switch-vertical-01"
        }
    }
}

/// A column's name, in the table's `header`: 12 on 16, medium, in the muted
/// grey. VoiceOver hears it as a heading.
public struct KozmosTableHeaderCell: View {
    let text: String
    let numeric: Bool
    let sortDirection: KozmosTableSortDirection
    let sortLabel: (KozmosTableSortDirection) -> String
    let onSort: (() -> Void)?

    public init(_ text: String) {
        self.init(text, numeric: false)
    }

    /// - Parameters:
    ///   - numeric: Over a column of numeric cells: at the cell's end, as they
    ///     are.
    ///   - sortDirection: How the column is sorted, drawn as an arrow after the
    ///     name (before it, `numeric`). Read only with `onSort`.
    ///   - sortLabel: What VoiceOver hears of it after the name: "Sorted
    ///     ascending", "Sorted descending" and "Not sorted" unless you say.
    ///   - onSort: Makes the name a button that asks for the column to be
    ///     sorted (GAP-458). Sorting the rows is yours: pass the new direction,
    ///     and the rows in their new order.
    public init(
        _ text: String,
        numeric: Bool = false,
        sortDirection: KozmosTableSortDirection = .none,
        sortLabel: @escaping (KozmosTableSortDirection) -> String = KozmosTableSortDirection.label,
        onSort: (() -> Void)? = nil
    ) {
        self.text = text
        self.numeric = numeric
        self.sortDirection = sortDirection
        self.sortLabel = sortLabel
        self.onSort = onSort
    }

    public var body: some View {
        if let onSort {
            Button(action: onSort) {
                HStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                    if numeric { arrow }
                    words
                    if !numeric { arrow }
                }
            }
            .buttonStyle(KozmosTableSortButtonStyle(sorted: sortDirection != .none, numeric: numeric))
            .accessibilityLabel(Text(verbatim: text))
            .accessibilityValue(Text(verbatim: sortLabel(sortDirection)))
            .accessibilityAddTraits(.isHeader)
            .modifier(KozmosTableFigures(numeric: numeric))
        } else {
            words
                .foregroundColor(KozmosColors.primitivesColorsForeground400)
                .modifier(KozmosTableFigures(numeric: numeric))
                .accessibilityAddTraits(.isHeader)
        }
    }

    private var words: some View {
        Text(text)
            .kozmosFont(.caption, weight: .medium)
    }

    private var arrow: some View {
        KozmosPartMark(sortDirection.mark, size: 16, growsWith: .caption)
            .opacity(sortDirection == .none ? 0.6 : 1)
            .accessibilityHidden(true)
    }
}

/// A sortable column's name: full ink once sorted, or while it is pressed, on
/// the hover fill, 32 tall and 8 past the words at each side. Its target is 44
/// each way and takes no room in the header for it.
private struct KozmosTableSortButtonStyle: ButtonStyle {
    let sorted: Bool
    let numeric: Bool

    func makeBody(configuration: Configuration) -> some View {
        let shape = RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
        let past = KozmosDimensions.primitivesLayoutSpacing100
        configuration.label
            .foregroundColor(sorted || configuration.isPressed ? KozmosInk.default : KozmosColors.primitivesColorsForeground400)
            .padding(.horizontal, past)
            .frame(minHeight: 32)
            .background(shape.fill(configuration.isPressed ? KozmosColors.semanticsHoverFill : Color.clear))
            .kozmosPointerHover(shape)
            .frame(minWidth: 44, minHeight: 44, alignment: numeric ? .trailing : .leading)
            .contentShape(Rectangle())
            .padding(.horizontal, -past)
            .padding(.vertical, -14)
    }
}
