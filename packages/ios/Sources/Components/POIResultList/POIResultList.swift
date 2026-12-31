import SwiftUI

/// One row of a POI result list, pairing a POI with its result metadata.
public struct KozmosPOIResultListItem: Identifiable, Hashable {
    public let poi: KozmosPOIPresentation
    public let result: KozmosPOIResultPresentation

    public var id: String { poi.id }

    public init(poi: KozmosPOIPresentation, result: KozmosPOIResultPresentation) {
        self.poi = poi
        self.result = result
    }
}

/// Several results that are one place to a visitor, five Starbucks in an
/// airport: a list draws them as a `KozmosPOIResultGroup`, one representative
/// and the rest behind a count.
public struct KozmosPOIResultListGroup: Identifiable, Hashable {
    /// The group's own, the same from one drawing to the next.
    public let id: String
    /// Its members, the representative first. The list does not reorder them.
    public let items: [KozmosPOIResultListItem]
    /// Names the group for VoiceOver: "Starbucks, 9 results".
    public let label: String?
    /// How many show while it is folded.
    public let collapsedCount: Int
    public let defaultExpanded: Bool
    /// Whether it is open. Give it to hold the group open yourself, and follow
    /// `onGroupExpandedChange`; nil, the list keeps it.
    public let expanded: Bool?

    public init(id: String, items: [KozmosPOIResultListItem], label: String? = nil, collapsedCount: Int = 1,
                defaultExpanded: Bool = false, expanded: Bool? = nil) {
        self.id = id
        self.items = items
        self.label = label
        self.collapsedCount = collapsedCount
        self.defaultExpanded = defaultExpanded
        self.expanded = expanded
    }
}

/// One row of a result list that holds groups: a result, or a group of them.
public enum KozmosPOIResultListEntry: Identifiable, Hashable {
    case result(KozmosPOIResultListItem)
    case group(KozmosPOIResultListGroup)

    public var id: String {
        switch self {
        case .result(let item): return item.id
        case .group(let group): return group.id
        }
    }

    /// The id of a group; nil for a result.
    var groupId: String? {
        if case .group(let group) = self { return group.id } else { return nil }
    }

    func holds(_ poiId: String) -> Bool {
        switch self {
        case .result(let item): return item.id == poiId
        case .group(let group): return group.items.contains { $0.id == poiId }
        }
    }
}

/// A list of POI search results.
///
/// Mirrors the React `POIResultList`. When `selectedPoiId` is supplied it wins
/// over each result's own `selected` flag, so marker and list selection stay
/// derived from a single canonical ID.
///
/// The selected result shows the actions its `result.actions` carries; one
/// pressed reaches `onAction` with the action and the POI's ID, and never
/// selects. Without `onAction` those actions are drawn disabled, as
/// POIDetailPanel draws a supplementary action it has no handler for.
///
/// `items` may hold groups (`KozmosPOIResultListEntry`), and `header` is
/// drawn above the results, inside the list: a notice about them goes with
/// them. `scrollSelectedIntoView` has the list bring the result of
/// `selectedPoiId` into view, in what the list itself scrolls in.
public struct KozmosPOIResultList<EmptyStateContent: View>: View {
    private let entries: [KozmosPOIResultListEntry]
    private let label: String
    private let resultCountLabel: String
    private let selectedPoiId: String?
    private let featuredLabel: String
    private let languageNotListedLabel: String
    private let currentFloorId: String?
    /// Names each result's action row for VoiceOver: the card's.
    private let actionsLabel: String
    /// Each result's words for a walk shown as a band: the card's.
    private let travelTimeBandLabels: [KozmosTravelTimeBand: String]
    /// Number every result with its `resultIndex`, the number its pin shows:
    /// the card's `numbered`, given to every card. Off unless the product
    /// turns it on, for a list whose pins are numbered, as quick access's
    /// are. The list never renumbers; SDK presentation retains the supplied
    /// number alongside Featured or a badge. Legacy retains its old precedence.
    private let numbered: Bool
    private let presentationStyle: KozmosPOIResultPresentationStyle
    private let onSelect: (String) -> Void
    /// Runs an action from the selected result's action row, told which
    /// action and the POI's ID.
    private let onAction: ((KozmosPOIResultAction, String) -> Void)?
    /// Opens a result's details on a double tap, told the POI's ID: the
    /// card's `onOpen`, given to every card (decision 72, GAP-143).
    private let onOpen: ((String) -> Void)?
    /// What VoiceOver calls the action that opens a result's details: the card's.
    private let openLabel: String
    /// Runs one of the product's own actions, a result's `hostActions`, told
    /// its `id` and the POI's ID: the card's `onHostAction`, given to every card.
    private let onHostAction: ((String, String) -> Void)?
    /// The groups' two words, in the visitor's language: the same for every group.
    private let showMoreLabel: (Int) -> String
    private let hideLabel: String
    /// Told which group, so one handler can hold several open.
    private let onGroupExpandedChange: ((String, Bool) -> Void)?
    /// Bring the selected result into view when `selectedPoiId` changes, and
    /// when a list appears with one: once for each, by the least distance, 12
    /// beside it, in what the list scrolls in and nothing further out. A
    /// result in a folded group brings its group. Off, scrolling is the
    /// product's; a group still shows its own selected member.
    private let scrollSelectedIntoView: Bool
    private let header: AnyView?
    private let emptyState: EmptyStateContent
    /// Which groups are open, of those the product does not hold.
    @State private var openGroups: [String: Bool] = [:]
    @StateObject private var reveal = KozmosPOIResultListReveal()
    @Environment(\.kozmosPanelClearanceTop) private var panelClearanceTop
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    public init(
        items: [KozmosPOIResultListItem],
        resultCountLabel: String,
        label: String = "Points of interest",
        selectedPoiId: String? = nil,
        featuredLabel: String = "Featured",
        currentFloorId: String? = nil,
        actionsLabel: String = "Actions for this result",
        travelTimeBandLabels: [KozmosTravelTimeBand: String] = [:],
        numbered: Bool = false,
        onSelect: @escaping (String) -> Void,
        onAction: ((KozmosPOIResultAction, String) -> Void)? = nil,
        languageNotListedLabel: String = "Language not listed",
        presentationStyle: KozmosPOIResultPresentationStyle = .sdk,
        onOpen: ((String) -> Void)? = nil,
        openLabel: String = "Open details",
        onHostAction: ((String, String) -> Void)? = nil,
        scrollSelectedIntoView: Bool = false,
        @ViewBuilder emptyState: () -> EmptyStateContent
    ) {
        self.init(
            items: items.map { .result($0) },
            resultCountLabel: resultCountLabel,
            label: label,
            selectedPoiId: selectedPoiId,
            featuredLabel: featuredLabel,
            currentFloorId: currentFloorId,
            actionsLabel: actionsLabel,
            travelTimeBandLabels: travelTimeBandLabels,
            numbered: numbered,
            onSelect: onSelect,
            onAction: onAction,
            languageNotListedLabel: languageNotListedLabel,
            presentationStyle: presentationStyle,
            onOpen: onOpen,
            openLabel: openLabel,
            onHostAction: onHostAction,
            scrollSelectedIntoView: scrollSelectedIntoView,
            header: { EmptyView() },
            emptyState: emptyState
        )
    }

    /// With a `header`: a notice about the results, first in the list, 12 over
    /// them or over the empty state. It is withheld with them, and read after
    /// the count and before the results.
    public init<Header: View>(
        items: [KozmosPOIResultListItem],
        resultCountLabel: String,
        label: String = "Points of interest",
        selectedPoiId: String? = nil,
        featuredLabel: String = "Featured",
        currentFloorId: String? = nil,
        actionsLabel: String = "Actions for this result",
        travelTimeBandLabels: [KozmosTravelTimeBand: String] = [:],
        numbered: Bool = false,
        onSelect: @escaping (String) -> Void,
        onAction: ((KozmosPOIResultAction, String) -> Void)? = nil,
        languageNotListedLabel: String = "Language not listed",
        presentationStyle: KozmosPOIResultPresentationStyle = .sdk,
        onOpen: ((String) -> Void)? = nil,
        openLabel: String = "Open details",
        onHostAction: ((String, String) -> Void)? = nil,
        scrollSelectedIntoView: Bool = false,
        @ViewBuilder header: () -> Header,
        @ViewBuilder emptyState: () -> EmptyStateContent
    ) {
        self.init(
            items: items.map { .result($0) },
            resultCountLabel: resultCountLabel,
            label: label,
            selectedPoiId: selectedPoiId,
            featuredLabel: featuredLabel,
            currentFloorId: currentFloorId,
            actionsLabel: actionsLabel,
            travelTimeBandLabels: travelTimeBandLabels,
            numbered: numbered,
            onSelect: onSelect,
            onAction: onAction,
            languageNotListedLabel: languageNotListedLabel,
            presentationStyle: presentationStyle,
            onOpen: onOpen,
            openLabel: openLabel,
            onHostAction: onHostAction,
            scrollSelectedIntoView: scrollSelectedIntoView,
            header: header,
            emptyState: emptyState
        )
    }

    /// With groups among its rows: each is `KozmosPOIResultGroup`'s, given the
    /// list's words, selection and handlers as every result is.
    public init<Header: View>(
        items: [KozmosPOIResultListEntry],
        resultCountLabel: String,
        label: String = "Points of interest",
        selectedPoiId: String? = nil,
        featuredLabel: String = "Featured",
        currentFloorId: String? = nil,
        actionsLabel: String = "Actions for this result",
        travelTimeBandLabels: [KozmosTravelTimeBand: String] = [:],
        numbered: Bool = false,
        onSelect: @escaping (String) -> Void,
        onAction: ((KozmosPOIResultAction, String) -> Void)? = nil,
        languageNotListedLabel: String = "Language not listed",
        presentationStyle: KozmosPOIResultPresentationStyle = .sdk,
        onOpen: ((String) -> Void)? = nil,
        openLabel: String = "Open details",
        onHostAction: ((String, String) -> Void)? = nil,
        showMoreLabel: @escaping (Int) -> String = { "Show \($0) more" },
        hideLabel: String = "Hide",
        onGroupExpandedChange: ((String, Bool) -> Void)? = nil,
        scrollSelectedIntoView: Bool = false,
        @ViewBuilder header: () -> Header = { EmptyView() },
        @ViewBuilder emptyState: () -> EmptyStateContent
    ) {
        entries = items
        self.resultCountLabel = resultCountLabel
        self.label = label
        self.selectedPoiId = selectedPoiId
        self.featuredLabel = featuredLabel
        self.languageNotListedLabel = languageNotListedLabel
        self.currentFloorId = currentFloorId
        self.actionsLabel = actionsLabel
        self.travelTimeBandLabels = travelTimeBandLabels
        self.numbered = numbered
        self.presentationStyle = presentationStyle
        self.onSelect = onSelect
        self.onAction = onAction
        self.onOpen = onOpen
        self.openLabel = openLabel
        self.onHostAction = onHostAction
        self.showMoreLabel = showMoreLabel
        self.hideLabel = hideLabel
        self.onGroupExpandedChange = onGroupExpandedChange
        self.scrollSelectedIntoView = scrollSelectedIntoView
        let header = header()
        self.header = header is EmptyView ? nil : AnyView(KozmosPOIResultListHeaderLayout { header })
        self.emptyState = emptyState()
    }

    /// The card a row draws, with the list's words, its one selection and
    /// its handlers: an action pressed on the selected result reaches
    /// `onAction`, as React's list hands its `onAction` to every card.
    func card(for item: KozmosPOIResultListItem) -> KozmosPOIResultCard {
        KozmosPOIResultCard(
            poi: item.poi,
            result: item.result.selecting(selectedPoiId),
            featuredLabel: featuredLabel,
            currentFloorId: currentFloorId,
            actionsLabel: actionsLabel,
            travelTimeBandLabels: travelTimeBandLabels,
            numbered: numbered,
            onSelect: onSelect,
            onAction: onAction,
            languageNotListedLabel: languageNotListedLabel,
            presentationStyle: presentationStyle,
            onOpen: onOpen,
            openLabel: openLabel,
            onHostAction: onHostAction
        )
    }

    /// The group a row draws, with the list's words, selection and handlers,
    /// as every card has them.
    func group(for group: KozmosPOIResultListGroup) -> KozmosPOIResultGroup {
        KozmosPOIResultGroup(
            items: group.items,
            label: group.label,
            collapsedCount: group.collapsedCount,
            expanded: group.expanded ?? openGroups[group.id] ?? group.defaultExpanded,
            onExpandedChange: { open in
                if group.expanded == nil { openGroups[group.id] = open }
                onGroupExpandedChange?(group.id, open)
            },
            showMoreLabel: showMoreLabel,
            hideLabel: hideLabel,
            selectedPoiId: selectedPoiId,
            numbered: numbered,
            featuredLabel: featuredLabel,
            languageNotListedLabel: languageNotListedLabel,
            actionsLabel: actionsLabel,
            currentFloorId: currentFloorId,
            travelTimeBandLabels: travelTimeBandLabels,
            presentationStyle: presentationStyle,
            onSelect: onSelect,
            onAction: onAction,
            onOpen: onOpen,
            openLabel: openLabel,
            onHostAction: onHostAction
        )
    }

    public var body: some View {
        // No spacing: the announcement takes no room of its own, and a gap
        // under it started every list 12 lower.
        VStack(alignment: .leading, spacing: 0) {
            // Announced by VoiceOver without occupying layout space, matching the
            // web implementation's visually hidden live region.
            Color.clear
                .frame(width: 0, height: 0)
                .accessibilityElement()
                .accessibilityLabel(resultCountLabel)
                .accessibilityAddTraits(.updatesFrequently)

            if let header { header }

            if entries.isEmpty {
                // The box gives words alone their room; a `KozmosEmptyState`
                // brings its own, and is compact here, as the web's.
                emptyState
                    .environment(\.kozmosEmptyStateCompact, true)
                    .frame(maxWidth: .infinity)
                    .padding(emptyState is KozmosPadsItself ? 0 : KozmosDimensions.primitivesLayoutSpacing300)
                    .background(KozmosColors.primitivesColorsBackground100.opacity(0.4))
                    .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)
                            .strokeBorder(
                                KozmosColors.semanticsBorderSubtle,
                                style: StrokeStyle(lineWidth: 1, dash: [4, 4])
                            )
                    )
            } else {
                if scrollSelectedIntoView {
                    ScrollViewReader { proxy in
                        rows.onAppear {
                            // Not the list itself, which holds the reveal.
                            reveal.bring = { [reduceMotion] id, anchor in
                                withAnimation(reduceMotion ? nil : KozmosMotion.standard) { proxy.scrollTo(id, anchor: anchor) }
                            }
                        }
                    }
                } else {
                    rows
                }
            }
        }
        // Under a sheet's grabber the first result keeps clear of its circle,
        // as every part at the panel's top does; 0 everywhere else.
        .padding(.top, panelClearanceTop)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
        .background { listPlace }
        .environment(\.kozmosPOIResultListReveal, scrollSelectedIntoView ? reveal : nil)
        .onAppear { reveal.take(aim, reduceMotion: reduceMotion) }
        .onChange(of: aim) { reveal.take($0, reduceMotion: reduceMotion) }
        .onChange(of: entries.compactMap(\.groupId)) { left in openGroups = openGroups.filter { left.contains($0.key) } }
    }

    private var rows: some View {
        LazyVStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            ForEach(entries) { entry in
                switch entry {
                case .result(let item):
                    card(for: item)
                        .modifier(KozmosPOIResultRowPlace(id: item.id, isSelected: item.id == selectedPoiId))
                case .group(let group):
                    self.group(for: group)
                }
            }
        }
    }

    /// Where the list is, to find what it scrolls in.
    @ViewBuilder private var listPlace: some View {
        #if canImport(UIKit)
        if scrollSelectedIntoView {
            KozmosPOIResultGroupPlace { view, _ in reveal.drew(list: view) }
        }
        #endif
    }

    private var aim: KozmosPOIResultAim {
        var aim = KozmosPOIResultAim(poiId: selectedPoiId, isOn: scrollSelectedIntoView)
        if let selectedPoiId, let index = entries.firstIndex(where: { $0.holds(selectedPoiId) }) {
            aim.rowId = entries[index].id
            aim.depth = (Double(index) + 0.5) / Double(entries.count)
            aim.count = entries.count
        }
        return aim
    }
}

public extension KozmosPOIResultList where EmptyStateContent == EmptyView {
    /// A list with no empty state of its own. It takes everything the full
    /// initialiser does apart from the empty state: `currentFloorId` too,
    /// which it used to drop.
    init(
        items: [KozmosPOIResultListItem],
        resultCountLabel: String,
        label: String = "Points of interest",
        selectedPoiId: String? = nil,
        featuredLabel: String = "Featured",
        currentFloorId: String? = nil,
        actionsLabel: String = "Actions for this result",
        travelTimeBandLabels: [KozmosTravelTimeBand: String] = [:],
        numbered: Bool = false,
        onSelect: @escaping (String) -> Void,
        onAction: ((KozmosPOIResultAction, String) -> Void)? = nil,
        languageNotListedLabel: String = "Language not listed",
        presentationStyle: KozmosPOIResultPresentationStyle = .sdk,
        onOpen: ((String) -> Void)? = nil,
        openLabel: String = "Open details",
        onHostAction: ((String, String) -> Void)? = nil,
        scrollSelectedIntoView: Bool = false
    ) {
        self.init(
            items: items,
            resultCountLabel: resultCountLabel,
            label: label,
            selectedPoiId: selectedPoiId,
            featuredLabel: featuredLabel,
            currentFloorId: currentFloorId,
            actionsLabel: actionsLabel,
            travelTimeBandLabels: travelTimeBandLabels,
            numbered: numbered,
            onSelect: onSelect,
            onAction: onAction,
            languageNotListedLabel: languageNotListedLabel,
            presentationStyle: presentationStyle,
            onOpen: onOpen,
            openLabel: openLabel,
            onHostAction: onHostAction,
            scrollSelectedIntoView: scrollSelectedIntoView
        ) {
            EmptyView()
        }
    }

    init<Header: View>(
        items: [KozmosPOIResultListItem],
        resultCountLabel: String,
        label: String = "Points of interest",
        selectedPoiId: String? = nil,
        featuredLabel: String = "Featured",
        currentFloorId: String? = nil,
        actionsLabel: String = "Actions for this result",
        travelTimeBandLabels: [KozmosTravelTimeBand: String] = [:],
        numbered: Bool = false,
        onSelect: @escaping (String) -> Void,
        onAction: ((KozmosPOIResultAction, String) -> Void)? = nil,
        languageNotListedLabel: String = "Language not listed",
        presentationStyle: KozmosPOIResultPresentationStyle = .sdk,
        onOpen: ((String) -> Void)? = nil,
        openLabel: String = "Open details",
        onHostAction: ((String, String) -> Void)? = nil,
        scrollSelectedIntoView: Bool = false,
        @ViewBuilder header: () -> Header
    ) {
        self.init(
            items: items,
            resultCountLabel: resultCountLabel,
            label: label,
            selectedPoiId: selectedPoiId,
            featuredLabel: featuredLabel,
            currentFloorId: currentFloorId,
            actionsLabel: actionsLabel,
            travelTimeBandLabels: travelTimeBandLabels,
            numbered: numbered,
            onSelect: onSelect,
            onAction: onAction,
            languageNotListedLabel: languageNotListedLabel,
            presentationStyle: presentationStyle,
            onOpen: onOpen,
            openLabel: openLabel,
            onHostAction: onHostAction,
            scrollSelectedIntoView: scrollSelectedIntoView,
            header: header
        ) {
            EmptyView()
        }
    }

    init<Header: View>(
        items: [KozmosPOIResultListEntry],
        resultCountLabel: String,
        label: String = "Points of interest",
        selectedPoiId: String? = nil,
        featuredLabel: String = "Featured",
        currentFloorId: String? = nil,
        actionsLabel: String = "Actions for this result",
        travelTimeBandLabels: [KozmosTravelTimeBand: String] = [:],
        numbered: Bool = false,
        onSelect: @escaping (String) -> Void,
        onAction: ((KozmosPOIResultAction, String) -> Void)? = nil,
        languageNotListedLabel: String = "Language not listed",
        presentationStyle: KozmosPOIResultPresentationStyle = .sdk,
        onOpen: ((String) -> Void)? = nil,
        openLabel: String = "Open details",
        onHostAction: ((String, String) -> Void)? = nil,
        showMoreLabel: @escaping (Int) -> String = { "Show \($0) more" },
        hideLabel: String = "Hide",
        onGroupExpandedChange: ((String, Bool) -> Void)? = nil,
        scrollSelectedIntoView: Bool = false,
        @ViewBuilder header: () -> Header = { EmptyView() }
    ) {
        self.init(
            items: items,
            resultCountLabel: resultCountLabel,
            label: label,
            selectedPoiId: selectedPoiId,
            featuredLabel: featuredLabel,
            currentFloorId: currentFloorId,
            actionsLabel: actionsLabel,
            travelTimeBandLabels: travelTimeBandLabels,
            numbered: numbered,
            onSelect: onSelect,
            onAction: onAction,
            languageNotListedLabel: languageNotListedLabel,
            presentationStyle: presentationStyle,
            onOpen: onOpen,
            openLabel: openLabel,
            onHostAction: onHostAction,
            showMoreLabel: showMoreLabel,
            hideLabel: hideLabel,
            onGroupExpandedChange: onGroupExpandedChange,
            scrollSelectedIntoView: scrollSelectedIntoView,
            header: header
        ) {
            EmptyView()
        }
    }
}

/// What a list's header takes: its own height, and 12 under it. Nothing at all
/// while it draws nothing.
private struct KozmosPOIResultListHeaderLayout: Layout {
    private static let gap = KozmosDimensions.primitivesLayoutSpacing150

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard !subviews.isEmpty else { return .zero }
        let sizes = subviews.map { $0.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil)) }
        return CGSize(width: proposal.width ?? sizes.map(\.width).max() ?? 0, height: sizes.map(\.height).reduce(Self.gap, +))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for view in subviews {
            let offer = ProposedViewSize(width: bounds.width, height: nil)
            view.place(at: CGPoint(x: bounds.minX, y: y), proposal: offer)
            y += view.sizeThatFits(offer).height
        }
    }
}
