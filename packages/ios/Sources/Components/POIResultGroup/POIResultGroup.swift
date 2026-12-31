import SwiftUI

/// Product-ordered branches with independent selection and expansion. Never reorders or renumbers.
///
/// Open, it is at most as tall as what its list scrolls in shows: its members
/// scroll between its top and Hide, which Show turns into (decision 293). It
/// eases open and closed, once the value has changed when the product holds
/// `expanded`. Its members are drawn as they come into view. VoiceOver and
/// Full Keyboard Access fold it from any member, by the action named
/// `hideLabel`.
public struct KozmosPOIResultGroup: View {
    private let items: [KozmosPOIResultListItem]
    private let label: String?
    private let collapsedCount: Int
    private let expanded: Bool?
    private let onExpandedChange: ((Bool) -> Void)?
    private let showMoreLabel: (Int) -> String
    private let hideLabel: String
    private let expandedLabel: String
    private let collapsedLabel: String
    private let selectedPoiId: String?
    private let numbered: Bool
    private let featuredLabel: String
    private let languageNotListedLabel: String
    private let actionsLabel: String
    private let currentFloorId: String?
    private let travelTimeBandLabels: [KozmosTravelTimeBand: String]
    private let presentationStyle: KozmosPOIResultPresentationStyle
    private let onSelect: (String) -> Void
    private let onAction: ((KozmosPOIResultAction, String) -> Void)?
    /// A double tap on a branch opens its details: the card's `onOpen` (decision 72).
    private let onOpen: ((String) -> Void)?
    private let openLabel: String
    /// Runs one of the product's own actions, a member's `hostActions`: the card's `onHostAction`.
    private let onHostAction: ((String, String) -> Void)?
    @State private var uncontrolledExpanded: Bool
    @State private var hovered = false
    @StateObject private var scroll: KozmosPOIResultGroupScroll
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.kozmosPanelScrollEnabled) private var scrollEnabled
    /// The list it is in, where that brings the selected result into view
    /// itself.
    @Environment(\.kozmosPOIResultListReveal) private var listReveal

    public init(items: [KozmosPOIResultListItem], label: String? = nil,
                collapsedCount: Int = 1, defaultExpanded: Bool = false, expanded: Bool? = nil,
                onExpandedChange: ((Bool) -> Void)? = nil,
                showMoreLabel: @escaping (Int) -> String = { "Show \($0) more" }, hideLabel: String = "Hide",
                expandedLabel: String = "Expanded", collapsedLabel: String = "Collapsed",
                selectedPoiId: String? = nil, numbered: Bool = false, featuredLabel: String = "Featured",
                languageNotListedLabel: String = "Language not listed", actionsLabel: String = "Actions for this result",
                currentFloorId: String? = nil, travelTimeBandLabels: [KozmosTravelTimeBand: String] = [:],
                presentationStyle: KozmosPOIResultPresentationStyle = .sdk,
                onSelect: @escaping (String) -> Void, onAction: ((KozmosPOIResultAction, String) -> Void)? = nil,
                onOpen: ((String) -> Void)? = nil, openLabel: String = "Open details",
                onHostAction: ((String, String) -> Void)? = nil) {
        self.items = items
        self.label = label
        self.collapsedCount = max(0, min(collapsedCount, items.count))
        self.expanded = expanded
        self.onExpandedChange = onExpandedChange
        self.showMoreLabel = showMoreLabel
        self.hideLabel = hideLabel
        self.expandedLabel = expandedLabel
        self.collapsedLabel = collapsedLabel
        self.selectedPoiId = selectedPoiId
        self.numbered = numbered
        self.featuredLabel = featuredLabel
        self.languageNotListedLabel = languageNotListedLabel
        self.actionsLabel = actionsLabel
        self.currentFloorId = currentFloorId
        self.travelTimeBandLabels = travelTimeBandLabels
        self.presentationStyle = presentationStyle
        self.onSelect = onSelect
        self.onAction = onAction
        self.onOpen = onOpen
        self.openLabel = openLabel
        self.onHostAction = onHostAction
        self._uncontrolledExpanded = State(initialValue: defaultExpanded)
        self._scroll = StateObject(wrappedValue: KozmosPOIResultGroupScroll(open: expanded ?? defaultExpanded))
    }

    var open: Bool { expanded ?? uncontrolledExpanded }
    var hiddenCount: Int { items.count - collapsedCount }
    var shownItems: [KozmosPOIResultListItem] { open ? items : Array(items.prefix(collapsedCount)) }

    func card(for item: KozmosPOIResultListItem) -> KozmosPOIResultCard {
        KozmosPOIResultCard(poi: item.poi, result: item.result.selecting(selectedPoiId), featuredLabel: featuredLabel,
            currentFloorId: currentFloorId, actionsLabel: actionsLabel, travelTimeBandLabels: travelTimeBandLabels,
            numbered: numbered, onSelect: onSelect, onAction: onAction, languageNotListedLabel: languageNotListedLabel,
            presentationStyle: presentationStyle, appearance: .row, onOpen: onOpen, openLabel: openLabel,
            onHostAction: onHostAction)
    }

    private func toggle() {
        let next = !open
        if expanded == nil { uncontrolledExpanded = next }
        onExpandedChange?(next)
    }

    /// One member, with the line above it.
    private func row(_ index: Int) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            if index > 0 { KozmosSeparator() }
            card(for: items[index])
                .modifier(KozmosPOIResultRowPlace(id: items[index].id, isSelected: items[index].id == selectedPoiId))
        }
    }

    /// The members it shows closed, which it keeps open or closed.
    private var keptRows: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(items.prefix(collapsedCount).enumerated()), id: \.element.id) { index, _ in
                if index == 0 { row(index).kozmosGroupPart(.first, of: scroll) } else { row(index) }
            }
        }
        .kozmosGroupPart(.kept, of: scroll)
    }

    /// Every member, each drawn as it comes into view.
    private var allRows: some View {
        LazyVStack(alignment: .leading, spacing: 0) {
            keptRows
            ForEach(Array(items.enumerated().dropFirst(collapsedCount)), id: \.element.id) { index, _ in
                if index == 0 { row(index).kozmosGroupPart(.first, of: scroll) } else { row(index) }
            }
        }
        .kozmosGroupPart(.all, of: scroll)
    }

    @ViewBuilder private var members: some View {
        if hiddenCount > 0, open || scroll.unfolded {
            if let box = scroll.box {
                ScrollViewReader { proxy in
                    ScrollView(.vertical) {
                        allRows.kozmosGroupMembersPlace(scroll)
                            .background { membersPlace(in: proxy) }
                    }
                    .frame(height: box)
                    .scrollDisabled(!scroll.scrolls || !scrollEnabled)
                    .onChange(of: selectedPoiId) { reveal($0, in: proxy) }
                }
                .transition(.identity)
            } else {
                allRows
                    .onChange(of: selectedPoiId) { reveal($0, in: nil) }
                    .transition(.identity)
            }
        } else {
            keptRows
                .onChange(of: selectedPoiId) { reveal($0, in: nil) }
                .transition(.identity)
        }
    }

    /// A member newly selected comes into view: in the group, and the group in
    /// its list.
    private func reveal(_ id: String?, in proxy: ScrollViewProxy?) {
        guard listReveal == nil, let id, let index = items.firstIndex(where: { $0.id == id }) else { return }
        // Once it is drawn selected, with the actions that makes room for.
        DispatchQueue.main.async {
            scroll.reveal(isKept: index < collapsedCount, reduceMotion: reduceMotion) {
                withAnimation(reduceMotion ? nil : KozmosMotion.standard) { proxy?.scrollTo(id) }
            }
        }
    }

    /// Tells its list how to bring a member into view in here, and below where
    /// the group is, while the selected result is one of its members.
    @ViewBuilder private func membersPlace(in proxy: ScrollViewProxy) -> some View {
        #if canImport(UIKit)
        if let listReveal, let selectedPoiId, let index = items.firstIndex(where: { $0.id == selectedPoiId }) {
            KozmosPOIResultGroupPlace { _, _ in
                listReveal.drew(member: selectedPoiId, at: (Double(index) + 0.5) / Double(items.count), of: items.count) { [reduceMotion] anchor in
                    withAnimation(reduceMotion ? nil : KozmosMotion.standard) { proxy.scrollTo(selectedPoiId, anchor: anchor) }
                }
            }
            .id(KozmosPOIResultPlaceID(poiId: selectedPoiId))
        }
        #endif
    }

    @ViewBuilder private var listPlace: some View {
        #if canImport(UIKit)
        if let listReveal, let selectedPoiId, items.contains(where: { $0.id == selectedPoiId }) {
            KozmosPOIResultGroupPlace { view, _ in listReveal.drew(group: view, holding: selectedPoiId, scroll: scroll) }
                .id(KozmosPOIResultPlaceID(poiId: selectedPoiId))
        }
        #endif
    }

    private var foot: some View {
        VStack(alignment: .leading, spacing: 0) {
            KozmosSeparator()
            Button(action: toggle) {
                HStack(spacing: 6) {
                    Text(open ? hideLabel : showMoreLabel(hiddenCount))
                        .kozmosFont(.small, weight: .medium)
                        .fixedSize(horizontal: false, vertical: true)
                    KozmosPOIResultGroupChevron(movement: scroll.movement)
                }
                .kozmosInk(KozmosColors.primitivesColorsForeground400)
                .padding(.horizontal, 16).padding(.vertical, 12)
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(Rectangle())
            }
            .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
            .background(hovered ? KozmosColors.semanticsResultHoverSurface : KozmosColors.semanticsResultSelectedSurface)
            .onHover { hovered = $0 }
            .accessibilityValue(open ? expandedLabel : collapsedLabel)
        }
        .kozmosGroupPart(.foot, of: scroll)
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            members
                .modifier(KozmosPOIResultGroupHeight(movement: scroll.movement))
                .environment(\.kozmosPOIResultGroupHide, open && hiddenCount > 0
                    ? KozmosSpokenAction(name: hideLabel, perform: toggle) : nil)
            if hiddenCount > 0 { foot }
        }
        // Inside its edge, which its height counts.
        .padding(KozmosPOIResultGroupScroll.edge)
        .background(KozmosColors.primitivesColorsBackground0)
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
            .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
        .kozmosGroupPlace(scroll)
        .background { listPlace }
        .onChange(of: open) { scroll.draw(open: $0, foldable: hiddenCount > 0, reduceMotion: reduceMotion) }
        .onChange(of: hiddenCount) { scroll.draw(open: open, foldable: $0 > 0, reduceMotion: reduceMotion) }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label ?? "")
    }
}
