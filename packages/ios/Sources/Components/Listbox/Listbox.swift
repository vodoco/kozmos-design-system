import SwiftUI

/// A picker command, never a selectable option or query value. IDs must be unique.
public struct KozmosPickerAction: Identifiable {
    public let id: String
    public let label: String
    public let disabled: Bool
    /// An icon before the label, 16, by a name `KozmosIcon` takes. Decoration:
    /// the label is the command's name.
    public let iconName: String?
    public let action: () -> Void
    public init(id: String, label: String, disabled: Bool = false, iconName: String? = nil, action: @escaping () -> Void) {
        self.id = id; self.label = label; self.disabled = disabled; self.iconName = iconName; self.action = action
    }
}

extension KozmosPickerAction {
    /// Its row's key in a list, apart from every option's value.
    var rowKey: String { "action:\(id)" }
}

func validPickerActions(_ actions: [KozmosPickerAction]) -> [KozmosPickerAction] {
    let counts = Dictionary(grouping: actions, by: \.id).mapValues(\.count)
    return actions.filter { !$0.id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && counts[$0.id] == 1 }
}

/// An option's leading Avatar (decision 215, GAP-282), as React's
/// `ComboboxOption.media`: its image, or its initials when it has none or
/// until it loads (by default the label's first letters).
public struct KozmosOptionMedia: Hashable {
    public let imageURL: URL?
    public let initials: String?

    public init(imageURL: URL? = nil, initials: String? = nil) {
        self.imageURL = imageURL
        self.initials = initials
    }

    /// A label's initials: the first letter of its first two words, "PC"
    /// for "Pointr Cloud", as React's.
    static func initials(of label: String) -> String {
        label.split(whereSeparator: \.isWhitespace).prefix(2)
            .compactMap { $0.first.map(String.init) }.joined().uppercased()
    }
}

public struct KozmosListboxOption: Identifiable, Hashable {
    public let id: String
    public let value: String
    public let label: String
    public let description: String?
    public let disabled: Bool
    /// A leading Avatar, drawn before the label (decision 215). Decoration:
    /// the label stays the option's name.
    public let media: KozmosOptionMedia?
    /// What the option shows at its end, before the check (GAP-260): a
    /// property's type. Muted, and said as the option's hint.
    public let trailing: String?
    /// The heading the option is listed under (GAP-192), in every list that
    /// takes these: options with none come first, then each group in the order
    /// it first appears. A blank one is no group.
    public let group: String?

    public init(
        value: String,
        label: String,
        description: String? = nil,
        disabled: Bool = false,
        media: KozmosOptionMedia? = nil,
        trailing: String? = nil,
        group: String? = nil
    ) {
        self.id = value
        self.value = value
        self.label = label
        self.description = description
        self.disabled = disabled
        self.media = media
        self.trailing = trailing
        self.group = group
    }
}

extension KozmosListboxOption {
    /// The group's name as it is drawn, or nil for none.
    private var heading: String? {
        let name = group?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        return name.isEmpty ? nil : name
    }

    /// Options as they are drawn, React's `orderByGroup`: those with no group
    /// first, then each group's together, in the order the groups first appear
    /// in `all`, so filtering never reorders them.
    static func byGroup(_ options: [KozmosListboxOption], all: [KozmosListboxOption]? = nil) -> [KozmosListboxOption] {
        var groups: [String] = []
        for name in (all ?? options).compactMap(\.heading) where !groups.contains(name) { groups.append(name) }
        guard !groups.isEmpty else { return options }
        let held = Dictionary(grouping: options, by: \.heading)
        return (held[nil] ?? []) + groups.flatMap { held[$0] ?? [] }
    }

    /// A list's rows: an option, or the heading over a group of them.
    enum Row: Identifiable {
        case heading(String)
        case option(KozmosListboxOption)

        var id: String {
            switch self {
            case .heading(let name): return "group:\(name)"
            case .option(let option): return option.id
            }
        }
    }

    static func rows(_ options: [KozmosListboxOption]) -> [Row] {
        var rows: [Row] = [], under: String?
        for option in byGroup(options) {
            if let heading = option.heading, heading != under { rows.append(.heading(heading)) }
            under = option.heading
            rows.append(.option(option))
        }
        return rows
    }
}

public struct KozmosListbox: View {
    @State private var contentHeight: CGFloat?
    @Environment(\.isEnabled) private var isEnabled
    public let options: [KozmosListboxOption]
    @Binding public var selectedValues: [String]
    public let multiple: Bool
    public let disabled: Bool
    public let maxHeight: CGFloat
    public let onValueChange: (([String], KozmosListboxOption) -> Void)?
    public let actions: [KozmosPickerAction]
    public let emptyText: String?
    /// Inside a Dialog, a Popover or a Card (GAP-271): the list draws no box
    /// of its own, so it is not a box inside the container's box.
    public let embedded: Bool
    /// The active option's value (GAP-260), for a product that moves it, as
    /// a search field driving the list with a hardware keyboard does: drawn
    /// with the hover fill, as React's active row. Nil, none.
    public let activeValue: String?
    /// Internal: a field opened it, set by `openedByField()`.
    private var inField = false

    /// - Parameter activeValue: The option the product has made active
    ///   (GAP-260), drawn with the hover fill; a chosen row keeps its own.
    /// - Parameter embedded: No box of its own (GAP-271): no surface, no
    ///   edge, no corners and no padding round the rows, for a list inside a
    ///   Dialog, a Popover or a Card, as Switch client's list of clients. The
    ///   rows are drawn as in every list. `false` by default.
    public init(
        options: [KozmosListboxOption],
        selectedValues: Binding<[String]> = .constant([]),
        multiple: Bool = false,
        disabled: Bool = false,
        maxHeight: CGFloat = 256,
        actions: [KozmosPickerAction] = [],
        emptyText: String? = nil,
        embedded: Bool = false,
        activeValue: String? = nil,
        onValueChange: (([String], KozmosListboxOption) -> Void)? = nil
    ) {
        self.activeValue = activeValue
        self.options = options
        self._selectedValues = selectedValues
        self.multiple = multiple
        self.disabled = disabled
        self.maxHeight = maxHeight
        self.onValueChange = onValueChange
        self.actions = actions; self.emptyText = emptyText
        self.embedded = embedded
    }

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    /// The panel's surface: the popover's background, or none embedded.
    var surface: Color { embedded ? Color.clear : KozmosColors.primitivesColorsBackground0 }
    /// The panel's edge: 1 in the subtle border role, or none embedded.
    var edgeWidth: CGFloat { embedded ? 0 : 1 }
    /// The panel's corners: the control radius, or none embedded.
    var cornerRadius: CGFloat { embedded ? 0 : KozmosDimensions.semanticsRadiusControl }
    /// The room round the rows: 12, or none embedded.
    var contentPadding: CGFloat { embedded ? 0 : KozmosOptionPanel.inset }
    /// Between two rows: 4, and 2 in the list a field opens.
    var rowsApart: CGFloat { inField ? KozmosOptionPanel.apart : KozmosOptionPanel.apartAlone }

    /// The list Combobox and MultiSelect open: its rows are 2 apart, as the
    /// web's are, where a list of its own keeps 4.
    func openedByField() -> Self {
        var list = self
        list.inField = true
        return list
    }

    private func words(_ option: KozmosListboxOption) -> Color {
        KozmosFieldLook.words(disabled: drawsDisabled || option.disabled)
    }

    private func muted(_ option: KozmosListboxOption) -> Color {
        KozmosFieldLook.muted(disabled: drawsDisabled || option.disabled)
    }

    public var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: rowsApart) {
                if options.isEmpty, let emptyText {
                    Text(emptyText).kozmosFont(.small)
                        .foregroundColor(KozmosColors.primitivesColorsForeground400)
                        .padding(KozmosDimensions.primitivesLayoutSpacing150)
                }
                ForEach(KozmosListboxOption.rows(options)) { row in
                    switch row {
                    case .heading(let name): heading(name)
                    case .option(let option): self.row(option)
                    }
                }
                let commands = validPickerActions(actions)
                ForEach(commands) { command($0, isFirst: $0.id == commands.first?.id).id($0.rowKey) }
            }
            .padding(.horizontal, contentPadding)
            .background(GeometryReader { proxy in
                Color.clear.preference(key: KozmosListboxContentHeightKey.self, value: proxy.size.height + 2 * contentPadding)
            })
        }
        .kozmosOptionRoom(contentPadding)
        .modifier(KozmosStartsAtChosen(row: inField && !multiple ? options.first { selectedValues.contains($0.value) }?.id : nil))
        .frame(maxWidth: .infinity, maxHeight: min(contentHeight ?? maxHeight, maxHeight), alignment: .topLeading)
        .onPreferenceChange(KozmosListboxContentHeightKey.self) { contentHeight = $0 }
        .background(surface)
        .clipShape(RoundedRectangle(cornerRadius: cornerRadius))
        .overlay(
            RoundedRectangle(cornerRadius: cornerRadius)
                .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: edgeWidth)
        )
        .kozmosElevation(embedded ? KozmosShadowToken(color: .clear, radius: 0, x: 0, y: 0) : KozmosShadows.semanticsElevationOverlay)
    }

    /// A group's name over its options, as the web's: 14 on 20 semibold, 6
    /// over and under and 12 at the sides.
    private func heading(_ name: String) -> some View {
        Text(name)
            .kozmosFont(.small, weight: .semibold)
            .foregroundColor(KozmosInk.default)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
            .padding(.vertical, 6)
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityAddTraits(.isHeader)
    }

    /// An option's row.
    private func row(_ option: KozmosListboxOption) -> some View {
        Button(action: { commit(option) }) {
            // The row's parts sit on its middle line, beside one
            // line of words or two. An Avatar is the sm one, 24
            // (decision 221), so the row keeps its height.
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                if let media = option.media {
                    KozmosAvatar(imageURL: media.imageURL, fallbackText: media.initials ?? KozmosOptionMedia.initials(of: option.label), size: .sm)
                        .accessibilityHidden(true)
                }
                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing25) {
                    // Three lines, and the trailing words stay at the
                    // row's end (decision 352).
                    Text(option.label)
                        .kozmosFont(.small)
                        .foregroundColor(words(option))
                        .kozmosLines(3)

                    if let description = option.description, !description.isEmpty {
                        // Muted; on a disabled option, the disabled
                        // label's colour, never darker than it.
                        Text(description)
                            .kozmosFont(.caption)
                            .foregroundColor(muted(option))
                            .kozmosLines()
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                if let trailing = option.trailing, !trailing.isEmpty {
                    Text(trailing)
                        .kozmosFont(.caption)
                        .foregroundColor(muted(option))
                        .lineLimit(1)
                        .fixedSize()
                }

                if selectedValues.contains(option.value) {
                    // An icon on the row: theme 600 (decision 59);
                    // on a disabled option, its label's colour.
                    KozmosPartMark("check", size: 16, growsWith: .subheadline)
                        .foregroundColor(drawsDisabled || option.disabled ? KozmosDisabledLook.ink : KozmosColors.primitivesColorsTheme600)
                        .frame(minWidth: 20, minHeight: 20)
                }
            }
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100)
            // 44pt tall at least, as React's rows are (decision 115),
            // and all of the row takes a tap: on its clear fill an
            // unselected row took one only on its words.
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .background(rowBackground(for: option))
            .clipShape(KozmosOptionPanel.row)
            .contentShape(KozmosOptionPanel.row)
        }
        // A disabled option, or any in a disabled list, is drawn
        // in the disabled colours: the plain style drew them at
        // half again.
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: KozmosOptionPanel.row))
        .disabled(disabled || option.disabled)
        .accessibilityLabel(Self.accessibilityLabel(for: option))
        .accessibilityAddTraits(selectedValues.contains(option.value) ? .isSelected : [])
        // The trailing words describe the option, as React's
        // aria-describedby: its name stays the label.
        .accessibilityHint(Self.accessibilityHint(for: option))
    }

    /// A command's row, drawn as an option's is, the first under a line.
    private func command(_ action: KozmosPickerAction, isFirst: Bool) -> some View {
        Button {
            guard !drawsDisabled, !action.disabled else { return }
            action.action()
        } label: {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                if let iconName = action.iconName {
                    KozmosGivenMark(iconName, size: 16, growsWith: .subheadline).accessibilityHidden(true)
                }
                Text(action.label)
                    .kozmosFont(.small, weight: .medium)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            .foregroundColor(KozmosFieldLook.words(disabled: drawsDisabled || action.disabled))
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100)
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .background(KozmosOptionPanel.row.fill(marks(action) ? KozmosColors.semanticsHoverFill : Color.clear))
            .overlay(alignment: .top) { if isFirst { KozmosHairline() } }
            .contentShape(Rectangle())
        }
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: KozmosOptionPanel.row))
        .disabled(drawsDisabled || action.disabled)
    }

    /// Whether a command is the active row: a field's list, whose arrows go
    /// through its commands too, names it by its `rowKey`.
    func marks(_ action: KozmosPickerAction) -> Bool {
        action.rowKey == activeValue && !drawsDisabled && !action.disabled
    }

    private func commit(_ option: KozmosListboxOption) {
        guard !drawsDisabled, !option.disabled else { return }

        let nextValues: [String]
        if multiple {
            if selectedValues.contains(option.value) {
                nextValues = selectedValues.filter { $0 != option.value }
            } else {
                nextValues = selectedValues + [option.value]
            }
        } else {
            nextValues = [option.value]
        }

        selectedValues = nextValues
        onValueChange?(nextValues, option)
    }

    /// A row's name: its label, then its description. The Avatar is not in
    /// it (decision 215): the label names the option.
    static func accessibilityLabel(for option: KozmosListboxOption) -> String {
        [option.label, option.description].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ", ")
    }

    /// A row's hint: its trailing words (GAP-260), as React's aria-describedby.
    static func accessibilityHint(for option: KozmosListboxOption) -> String {
        option.trailing ?? ""
    }

    /// Which fill a row takes: chosen, active (GAP-260) or none.
    enum RowFill { case none, chosen, active }

    func rowFill(for option: KozmosListboxOption) -> RowFill {
        if selectedValues.contains(option.value) { return .chosen }
        // The active row, as React's: a chosen row keeps its own fill.
        if option.value == activeValue, !option.disabled { return .active }
        return .none
    }

    private func rowBackground(for option: KozmosListboxOption) -> Color {
        switch rowFill(for: option) {
        case .chosen:
            return drawsDisabled || option.disabled ? KozmosDisabledLook.fill : KozmosColors.primitivesColorsBackground100
        case .active: return KozmosColors.semanticsHoverFill
        case .none: return Color.clear
        }
    }
}

/// Measure the content, not the viewport: short lists hug their rows and long
/// lists retain the caller's height cap and scrolling, including after filtering.
private struct KozmosListboxContentHeightKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) {
        value = max(value, nextValue())
    }
}

/// A field's list opens with its chosen row in view, moved the least that
/// shows it, as the web's (GAP-588). Where the reader then is, is theirs.
private struct KozmosStartsAtChosen: ViewModifier {
    let row: String?

    func body(content: Content) -> some View {
        ScrollViewReader { rows in
            content.task { if let row { rows.scrollTo(row) } }
        }
    }
}
