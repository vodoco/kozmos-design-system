import SwiftUI

public enum KozmosRouteLocationStatus: String, CaseIterable, Sendable {
    case idle, loading, ready, empty, error
}
public enum KozmosRouteLocationFilterMode: Sendable { case local, host }

/// A resolved place is separate from editable search text. The host owns search, identity and focus.
public struct KozmosRouteLocationField: View {
    private let label: String
    private let location: KozmosListboxOption?
    private let query: String
    private let options: [KozmosListboxOption]
    private let status: KozmosRouteLocationStatus
    private let statusText: String?
    private let placeholder: String
    private let clearLabel: String
    private let clearSearchLabel: String
    private let openLabel: String
    private let closeLabel: String
    private let mapLabel: String
    private let emptyText: String
    private let disabled: Bool
    private let filterMode: KozmosRouteLocationFilterMode
    private let onQueryChange: (String) -> Void
    private let onSelect: (KozmosListboxOption) -> Void
    private let onClear: () -> Void
    private let onChooseMap: (() -> Void)?
    private let onEdit: (() -> Void)?
    private let changeLabel: String
    private let onCancelEdit: (() -> Void)?
    private let cancelEditLabel: String
    private let currentPosition: KozmosListboxOption?
    private let currentPositionLabel: String

    /// `clearLabel` is the words that take a chosen place away, and
    /// `clearSearchLabel` those that empty what is being typed, as React's
    /// props of the same names. Both call `onClear`.
    ///
    /// Retains the original trailing map-action closure binding.
    public init(label: String, location: KozmosListboxOption?, query: String, options: [KozmosListboxOption],
                status: KozmosRouteLocationStatus = .idle, statusText: String? = nil,
                placeholder: String = "Search for a place", clearLabel: String = "Clear location",
                clearSearchLabel: String = "Clear search",
                openLabel: String = "Open options", closeLabel: String = "Close options",
                mapLabel: String = "Select from the map", emptyText: String = "No locations found", disabled: Bool = false,
                filterMode: KozmosRouteLocationFilterMode = .local,
                currentPosition: KozmosListboxOption? = nil, currentPositionLabel: String = "Current position",
                onQueryChange: @escaping (String) -> Void, onSelect: @escaping (KozmosListboxOption) -> Void,
                onClear: @escaping () -> Void, onChooseMap: (() -> Void)? = nil) {
        self.init(label: label, location: location, query: query, options: options, status: status,
            statusText: statusText, placeholder: placeholder, clearLabel: clearLabel, clearSearchLabel: clearSearchLabel, openLabel: openLabel,
            closeLabel: closeLabel, mapLabel: mapLabel, emptyText: emptyText, disabled: disabled,
            filterMode: filterMode, currentPosition: currentPosition, currentPositionLabel: currentPositionLabel,
            onQueryChange: onQueryChange, onSelect: onSelect, onClear: onClear,
            onChooseMap: onChooseMap, onEdit: nil)
    }

    /// Host-controlled edit mode. Pass nil explicitly to add only a cancel action.
    public init(label: String, location: KozmosListboxOption?, query: String, options: [KozmosListboxOption],
                status: KozmosRouteLocationStatus = .idle, statusText: String? = nil,
                placeholder: String = "Search for a place", clearLabel: String = "Clear location",
                clearSearchLabel: String = "Clear search",
                openLabel: String = "Open options", closeLabel: String = "Close options",
                mapLabel: String = "Select from the map", emptyText: String = "No locations found", disabled: Bool = false,
                filterMode: KozmosRouteLocationFilterMode = .local,
                currentPosition: KozmosListboxOption? = nil, currentPositionLabel: String = "Current position",
                onQueryChange: @escaping (String) -> Void, onSelect: @escaping (KozmosListboxOption) -> Void,
                onClear: @escaping () -> Void, onChooseMap: (() -> Void)? = nil,
                onEdit: (() -> Void)?, changeLabel: String = "Change",
                onCancelEdit: (() -> Void)? = nil, cancelEditLabel: String = "Cancel") {
        self.label = label; self.location = location; self.query = query; self.options = options
        self.status = status; self.statusText = statusText; self.placeholder = placeholder; self.clearLabel = clearLabel
        self.clearSearchLabel = clearSearchLabel
        self.mapLabel = mapLabel; self.emptyText = emptyText; self.disabled = disabled
        self.openLabel = openLabel; self.closeLabel = closeLabel
        self.filterMode = filterMode
        self.onQueryChange = onQueryChange; self.onSelect = onSelect; self.onClear = onClear; self.onChooseMap = onChooseMap
        self.onEdit = onEdit; self.changeLabel = changeLabel
        self.onCancelEdit = onCancelEdit; self.cancelEditLabel = cancelEditLabel
        self.currentPosition = currentPosition; self.currentPositionLabel = currentPositionLabel
    }

    private var popupActions: [KozmosPickerAction] {
        var result: [KozmosPickerAction] = []
        if let currentPosition, !currentPosition.disabled,
           !currentPosition.value.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            result.append(.init(id: "current-position", label: currentPositionLabel) { onSelect(currentPosition) })
        }
        if let onChooseMap { result.append(.init(id: "choose-map", label: mapLabel, iconName: "marker-pin-01", action: onChooseMap)) }
        return result
    }

    private var suggestions: [KozmosListboxOption] {
        guard status == .idle || status == .ready else { return [] }
        let counts = Dictionary(grouping: options, by: \.value).mapValues(\.count)
        return options.filter { !$0.value.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && counts[$0.value] == 1 }
    }
    private var message: String? {
        if let statusText { return statusText }
        switch status {
        case .loading: return "Searching locations…"
        case .error: return "Locations are unavailable"
        case .empty: return emptyText
        default: return nil
        }
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            if let location {
                Group {
                    if let onEdit {
                        // Change beside both, in their middle.
                        KozmosSideButtonRow {
                            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                                caption
                                name(location)
                            }
                            KozmosButton(changeLabel, variant: .ghost, isDisabled: disabled, action: onEdit)
                                .accessibilityLabel("\(changeLabel) \(label)")
                        }
                    } else {
                        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                            KozmosSideButtonRow { caption; KozmosButton(clearLabel, variant: .ghost, isDisabled: disabled, action: onClear) }
                            name(location)
                        }
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                // 12 inside its line, which is drawn inside its frame.
                .padding(KozmosDimensions.primitivesLayoutSpacing150 + 1)
                .overlay(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl).strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
            } else {
                KozmosLabelRow {
                    // The field carries this name; heard here too, it is said twice.
                    caption.accessibilityHidden(true)
                    if !query.isEmpty || onCancelEdit != nil {
                        // On two lines, their targets of 44 meet.
                        FlowLayout(spacing: KozmosDimensions.primitivesLayoutSpacing100, lineSpacing: KozmosDimensions.primitivesLayoutSpacing300) {
                            if !query.isEmpty { KozmosButton(clearSearchLabel, variant: .ghost, isDisabled: disabled, action: onClear).onALabelsLine() }
                            if let onCancelEdit { KozmosButton(cancelEditLabel, variant: .ghost, isDisabled: disabled, action: onCancelEdit).onALabelsLine() }
                        }
                    }
                }
                KozmosCombobox(value: Binding(get: { "" }, set: { id in
                    if !disabled, let option = suggestions.first(where: { $0.value == id && !$0.disabled }) { onSelect(option) }
                }), inputValue: Binding(get: { query }, set: onQueryChange), options: suggestions,
                    label: label, placeholder: placeholder, disabled: disabled, status: status == .error ? .error : .default,
                    helperText: message, emptyText: message ?? emptyText, clearable: false,
                    openLabel: openLabel, closeLabel: closeLabel, filterLocally: filterMode == .local,
                    popupActions: popupActions)
                    .labelledByPart()
                    .keepingTheChoiceFromAnalytics()
            }
        }.foregroundColor(KozmosInk.default).frame(maxWidth: .infinity, alignment: .leading)
    }

    private var caption: some View {
        Text(label).kozmosFont(.small).kozmosMutedText().fixedSize(horizontal: false, vertical: true)
    }

    private func name(_ location: KozmosListboxOption) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(location.label).kozmosFont(.body, weight: .semibold)
            if let description = location.description, !description.isEmpty {
                Text(description).kozmosFont(.small).kozmosMutedText()
            }
        }
        .fixedSize(horizontal: false, vertical: true)
    }
}

/// Words, and a button at their end, in their middle, 12 apart: the button is
/// at most half the row, where its own words then take more lines.
private struct KozmosSideButtonRow: Layout {
    private var gap: CGFloat { KozmosDimensions.primitivesLayoutSpacing150 }

    private func sizes(_ width: CGFloat?, _ subviews: Subviews) -> [CGSize] {
        guard subviews.count == 2 else { return subviews.map { $0.sizeThatFits(.unspecified) } }
        guard let width, width.isFinite else { return subviews.map { $0.sizeThatFits(.unspecified) } }
        let whole = subviews[1].sizeThatFits(.unspecified)
        let button = whole.width <= width / 2 ? whole : subviews[1].sizeThatFits(ProposedViewSize(width: width / 2, height: nil))
        return [subviews[0].sizeThatFits(ProposedViewSize(width: max(0, width - gap - button.width), height: nil)), button]
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let sizes = sizes(proposal.width, subviews), own = sizes.map(\.width).reduce(0, +) + gap
        let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? own
        return CGSize(width: width, height: sizes.map(\.height).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let sizes = sizes(bounds.width, subviews)
        guard sizes.count == 2 else { return }
        subviews[0].place(at: CGPoint(x: bounds.minX, y: bounds.midY), anchor: .leading, proposal: ProposedViewSize(sizes[0]))
        subviews[1].place(at: CGPoint(x: bounds.maxX, y: bounds.midY), anchor: .trailing, proposal: ProposedViewSize(sizes[1]))
    }
}

/// A field's label and, at the end of the same line, its buttons. Where the
/// two have no room there, the buttons are under it, from its start.
private struct KozmosLabelRow: Layout {
    private var gap: CGFloat { KozmosDimensions.primitivesLayoutSpacing100 }

    private func sizes(_ width: CGFloat?, _ subviews: Subviews) -> (each: [CGSize], together: Bool) {
        let whole = subviews.map { $0.sizeThatFits(.unspecified) }
        let together = whole.map(\.width).reduce(0, +) + gap * CGFloat(max(0, whole.count - 1))
        guard let width, together > width else { return (whole, true) }
        return (subviews.map { $0.sizeThatFits(ProposedViewSize(width: width, height: nil)) }, subviews.count < 2)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let (each, together) = sizes(proposal.width, subviews), widths = each.map(\.width), heights = each.map(\.height)
        let own = together ? widths.reduce(0, +) + gap : widths.max() ?? 0
        return CGSize(width: proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? own,
                      height: together ? heights.max() ?? 0 : heights.reduce(0, +) + gap)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let (each, together) = sizes(bounds.width, subviews)
        guard let label = subviews.first else { return }
        label.place(at: CGPoint(x: bounds.minX, y: together ? bounds.midY : bounds.minY), anchor: together ? .leading : .topLeading, proposal: ProposedViewSize(each[0]))
        guard subviews.count > 1 else { return }
        if together {
            subviews[1].place(at: CGPoint(x: bounds.maxX, y: bounds.midY), anchor: .trailing, proposal: ProposedViewSize(each[1]))
        } else {
            subviews[1].place(at: CGPoint(x: bounds.minX, y: bounds.maxY), anchor: .bottomLeading, proposal: ProposedViewSize(each[1]))
        }
    }
}
