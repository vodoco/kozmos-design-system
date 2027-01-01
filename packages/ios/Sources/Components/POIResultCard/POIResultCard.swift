import SwiftUI

/// SDK is the default; legacy supports staged migration without changing product data.
public enum KozmosPOIResultPresentationStyle: Sendable { case legacy, sdk }
/// A group owns its border and outer corners; interior rows supply only content.
public enum KozmosPOIResultAppearance: Sendable { case card, row }

/// The card supplies the outside corner. This path supplies only the inside
/// bottom-end corner and mirrors logically, including the quiet tab's edge.
private struct POIResultTabShape: Shape {
    var rightToLeft: Bool
    var edgeOnly = false
    var radius: CGFloat = KozmosDimensions.primitivesLayoutSpacing100 - 1

    func path(in rect: CGRect) -> Path {
        let inset: CGFloat = edgeOnly ? 0.5 : 0
        let end = rect.maxX - inset
        let bottom = rect.maxY - inset
        let radius = min(radius, min(rect.width, rect.height))
        var path = Path()
        path.move(to: CGPoint(x: end, y: rect.minY))
        path.addLine(to: CGPoint(x: end, y: bottom - radius))
        path.addArc(center: CGPoint(x: end - radius, y: bottom - radius), radius: radius,
                    startAngle: .zero, endAngle: .degrees(90), clockwise: false)
        path.addLine(to: CGPoint(x: rect.minX, y: bottom))
        if !edgeOnly {
            path.addLine(to: CGPoint(x: rect.minX, y: rect.minY))
            path.closeSubpath()
        }
        return rightToLeft ? path.applying(CGAffineTransform(a: -1, b: 0, c: 0, d: 1, tx: rect.minX + rect.maxX, ty: 0)) : path
    }

    /// The tab mirrors itself, above, so SwiftUI must not mirror it again.
    /// Unset, a shape mirrors itself in a right-to-left layout in an app that
    /// deploys to iOS 17 or later and not in one that deploys to iOS 16, so
    /// in the first the tab was mirrored twice: its start corner rounded and
    /// its end corner square.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}

/// Characters `encodeURIComponent` leaves untouched. Matching the web escaping
/// exactly keeps the identifier identical on all three platforms.
private let kozmosPOIResultIdentifierAllowed = CharacterSet(
    charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.!~*'()"
)

/// Stable identifier for a POI result, shared with map markers so a pin and its
/// list row can be kept in sync from one selection ID.
///
/// Produces the same value as the web `getPOIResultDomId`.
public func kozmosPOIResultIdentifier(_ poiId: String) -> String {
    let encoded = poiId
        .addingPercentEncoding(withAllowedCharacters: kozmosPOIResultIdentifierAllowed) ?? poiId
    return "poi-result-\(encoded)"
}

/// A POI search/list result row.
///
/// Mirrors the React `POIResultCard`. Selection is reported upward only; the
/// card renders exactly the state described by `poi` and `result`.
///
/// What it says keeps to its four corners (decision 359): the name at the top,
/// the logo in the top end corner, and the lines after the name and the time at
/// the foot. `KozmosPOIResultPresentationStyle.legacy` has them in the middle.
public struct KozmosPOIResultCard: View {
    @Environment(\.kozmosAnalytics) private var trackEvent
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.isEnabled) private var isEnabled
    @ScaledMetric(relativeTo: .caption2) private var tabHeight = KozmosDimensions.primitivesLayoutSizing200
    @State private var hovered = false

    private let poi: KozmosPOIPresentation
    private let result: KozmosPOIResultPresentation
    private let featuredLabel: String
    private let languageNotListedLabel: String
    private let selectionLabel: String?
    /// The floor the map shows: a result on it carries a dot before its floor.
    private let currentFloorId: String?
    private let actionsLabel: String
    /// The words for a walk shown as a band, when `result.travelEstimate.band`
    /// is set (decision 50). English until the product gives its own, for one
    /// band or all five.
    private let travelTimeBandLabels: [KozmosTravelTimeBand: String]
    /// Draw the result's number, `result.resultIndex`, in its tab: the number
    /// its pin shows on the map. Off unless the product turns it on, for a
    /// list whose pins are numbered, as quick access's are. The card draws
    /// the number it is given and never renumbers. SDK tabs combine the number
    /// with Featured or a badge. Only legacy presentation hides Featured's
    /// number and lets a number replace a badge. The number leads what VoiceOver
    /// says ("2, Burger King"); a `selectionLabel` replaces all of it.
    let numbered: Bool
    let presentationStyle: KozmosPOIResultPresentationStyle
    let appearance: KozmosPOIResultAppearance
    private var sdk: Bool { presentationStyle == .sdk }
    private let onSelect: (String) -> Void
    /// Runs an action from the selected result's row, told which action and
    /// the POI's ID. Without it the row's actions are drawn disabled.
    private let onAction: ((KozmosPOIResultAction, String) -> Void)?
    /// Runs one of the product's own actions, `result.hostActions`
    /// (GAP-028), told its `id` and the POI's ID. They are drawn after
    /// `result.actions` in the same row; without it they are drawn disabled.
    let onHostAction: ((String, String) -> Void)?
    /// Opens the result's details, told the POI's ID: a double tap on the
    /// result, selected or not (decision 72, GAP-143), and VoiceOver's
    /// `openLabel` action. Without it every tap selects, as before.
    let onOpen: ((String) -> Void)?
    /// What VoiceOver calls the action that opens the result's details: a
    /// VoiceOver double tap is one activation, which selects.
    let openLabel: String
    /// Tells the second of two quick taps from a new one.
    @State private var doubleTap = KozmosDoubleTapGate()
    @State private var touchClock = KozmosTouchClock()

    public init(
        poi: KozmosPOIPresentation,
        result: KozmosPOIResultPresentation,
        featuredLabel: String = "Featured",
        selectionLabel: String? = nil,
        currentFloorId: String? = nil,
        actionsLabel: String = "Actions for this result",
        travelTimeBandLabels: [KozmosTravelTimeBand: String] = [:],
        numbered: Bool = false,
        onSelect: @escaping (String) -> Void,
        onAction: ((KozmosPOIResultAction, String) -> Void)? = nil,
        languageNotListedLabel: String = "Language not listed",
        presentationStyle: KozmosPOIResultPresentationStyle = .sdk,
        appearance: KozmosPOIResultAppearance = .card,
        onOpen: ((String) -> Void)? = nil,
        openLabel: String = "Open details",
        onHostAction: ((String, String) -> Void)? = nil
    ) {
        self.poi = poi
        self.result = result
        self.featuredLabel = featuredLabel
        self.languageNotListedLabel = languageNotListedLabel
        self.selectionLabel = selectionLabel
        self.currentFloorId = currentFloorId
        self.actionsLabel = actionsLabel
        self.travelTimeBandLabels = travelTimeBandLabels
        self.numbered = numbered
        self.presentationStyle = presentationStyle
        self.appearance = appearance
        self.onSelect = onSelect
        self.onAction = onAction
        self.onOpen = onOpen
        self.openLabel = openLabel
        self.onHostAction = onHostAction
    }

    /// The card's one tab, and what it says decides how it looks. Featured
    /// is the CMS's word and the map acts on it too (its pin draws the logo),
    /// so it wins; then the number, which pairs the result with its pin; then
    /// the badge, which only says why the result is in the list.
    enum Tab: Equatable {
        case featured
        case number(String)
        case badge(String)

        var isNumber: Bool {
            if case .number = self { return true }
            return false
        }
    }

    /// The number drawn, when the list is numbered and the result is not
    /// featured: `resultIndex` as given.
    var numberText: String? {
        numbered && (sdk || !result.featured) ? "\(result.resultIndex)" : nil
    }

    var tab: Tab? {
        if result.featured { return .featured }
        if sdk, let badge = result.badge { return .badge(badge.label) }
        if let numberText { return .number(numberText) }
        if let badge = result.badge { return .badge(badge.label) }
        return nil
    }

    /// The tab's fill, words and edge (GAP-054). Featured is the accent under
    /// its own ink, for its words and its star: the SDK's bright amber,
    /// #FAB735, under black unless the client sets its accent (decision 68;
    /// it was the alert fill pair, decided 2026-09-29). A number is quiet at
    /// rest, the card's own fill outlined in the container edge with muted
    /// words, and when the result is selected filled as its pin is (decision
    /// 55): the theme fill, with the theme foreground, white in both themes
    /// (decision 59). A badge is quiet: the muted fill and muted words, with
    /// no star. Each pair reads at 4.5:1 or more in both themes, as on the web.
    struct TabPaint {
        let fill: Color
        let ink: Color
        let edge: Color?
    }

    var tabPaint: TabPaint? {
        if tab != nil, drawsDisabled {
            return TabPaint(fill: KozmosDisabledLook.fill, ink: KozmosDisabledLook.ink, edge: KozmosDisabledLook.edge)
        }
        switch tab {
        case .featured:
            return TabPaint(
                fill: KozmosColors.semanticsAccentFill,
                ink: KozmosColors.semanticsAccentOnfill,
                edge: nil
            )
        case .number:
            return result.selected
                ? TabPaint(
                    fill: KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle,
                    ink: KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle,
                    edge: nil
                )
                : TabPaint(
                    fill: KozmosColors.primitivesColorsBackground0,
                    ink: KozmosColors.primitivesColorsForeground400,
                    edge: KozmosColors.semanticsBorderSubtle
                )
        case .badge:
            return TabPaint(
                fill: KozmosColors.primitivesColorsBackground100,
                ink: KozmosColors.primitivesColorsForeground400,
                edge: nil
            )
        case nil:
            return nil
        }
    }

    /// What the result says about the walk: the band's words when the
    /// product set a band (decision 50), the exact minutes when it did not.
    var travelTimeText: String? {
        guard let estimate = result.travelEstimate else { return nil }
        guard let band = estimate.band else { return estimate.durationLabel }
        return travelTimeBandLabels[band] ?? Self.englishLabel(band)
    }

    /// What the time includes, "Includes security (about 8 min)", from the
    /// estimate's breakdown (GAP-047): drawn under the time and said after
    /// it. Nil when there is none, and then nothing more is drawn.
    var breakdownText: String? {
        result.travelEstimate?.breakdownLabel
    }

    /// Nearby in the success emotion's Text role, which reads at 4.5:1 or
    /// more on the card in both themes; every other band, and the exact
    /// minutes, in the card's text colour. The word is Nearby, so the colour
    /// is never the only signal.
    /// It cannot be chosen, by its own argument or from outside the card: its
    /// words, its tab and its attributes are grey (decision 301).
    private var drawsDisabled: Bool { !available || !isEnabled }

    /// `enabled`, or the disabled grey.
    private func ink(_ enabled: Color) -> Color { drawsDisabled ? KozmosDisabledLook.ink : enabled }

    private var travelTimeColor: Color {
        if drawsDisabled { return KozmosDisabledLook.ink }
        switch result.travelEstimate?.band?.tone {
        case .success:
            return KozmosColors.semanticsEmotionSuccessText
        case .neutral, nil:
            return KozmosInk.default
        }
    }

    /// The bands' words, and the only English the card holds for them.
    static func englishLabel(_ band: KozmosTravelTimeBand) -> String {
        switch band {
        case .nearby: return "Nearby"
        case .oneToTwoMinutes: return "1–2 min"
        case .twoToFiveMinutes: return "2–5 min"
        case .fiveToTenMinutes: return "5–10 min"
        case .moreThanTenMinutes: return "More than 10 min"
        }
    }

    private func handleAction(_ action: KozmosPOIResultAction) {
        trackEvent(
            KozmosAnalyticsEvent(
                eventName: "poi_result_action",
                component: "POIResultCard",
                properties: [
                    "poiId": poi.id,
                    "resultIndex": result.resultIndex,
                    "action": action.rawValue
                ]
            )
        )
        onAction?(action, poi.id)
    }

    /// The product's own action reports as `host`, with its id, so one event
    /// counts every action pressed on a result.
    private func handleHostAction(_ entry: KozmosPOIHostActionPresentation) {
        guard !entry.disabled, let onHostAction else { return }
        trackEvent(
            KozmosAnalyticsEvent(
                eventName: "poi_result_action",
                component: "POIResultCard",
                properties: [
                    "poiId": poi.id,
                    "resultIndex": result.resultIndex,
                    "action": "host",
                    "hostActionId": entry.id
                ]
            )
        )
        onHostAction(entry.id, poi.id)
    }

    /// Shown only on the selected result: an action row on every card would
    /// be a wall of buttons, and the tap that selects is the tap that asks.
    private var visibleActions: [KozmosPOIResultActionPresentation] {
        guard result.selected, available else { return [] }
        return result.actions
    }

    /// The product's own actions, shown when the card's are: after them.
    var visibleHostActions: [KozmosPOIHostActionPresentation] {
        guard result.selected, available else { return [] }
        return result.hostActions
    }

    /// An action runs only when it is enabled and something handles it.
    /// Without `onAction` the card still draws what the product offers, but
    /// disabled — the rule POIDetailPanel's supplementary actions follow —
    /// never an enabled button that does nothing.
    private func canRun(_ entry: KozmosPOIResultActionPresentation) -> Bool {
        !entry.disabled && onAction != nil
    }

    var onCurrentFloor: Bool { currentFloorId != nil && result.floorId == currentFloorId }

    private var available: Bool { result.isAvailable }

    /// Three tones, not two. "Closing soon" is a reason to hurry, so it cannot
    /// look like open; the place is still open, so it is not closed either.
    /// The emotions' text roles in every presentation, as React's are: the
    /// legacy one drew the success and alert Buttons' fills, words at 3.95:1
    /// and 3.59:1.
    private var availabilityTone: Color {
        if drawsDisabled { return KozmosDisabledLook.ink }
        switch poi.availability {
        case .open:
            return KozmosColors.semanticsEmotionSuccessText
        case .openingSoon, .closingSoon:
            return KozmosColors.semanticsEmotionAlertText
        default:
            return KozmosColors.primitivesColorsForeground400
        }
    }

    /// The place's live status, apart from its opening hours (decision 241):
    /// the result's, else the place's. Nil draws nothing.
    var liveStatus: KozmosLiveStatusPresentation? {
        result.liveStatus ?? poi.liveStatus
    }

    /// One generated line about this result, or nil: an empty one is none.
    var summaryText: String? {
        guard let summary = result.summary, !summary.isEmpty else { return nil }
        return summary
    }

    /// A unit is narrower than a floor and a visitor is told both, so it
    /// leads the line: "Unit 214 · Level 2 · Terminal 2" (GAP-022).
    var locationText: String {
        [result.unitLabel, poi.locationLabel].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " · ")
    }

    /// The place's restriction and services. The restriction arrives as its
    /// own labelled field, so it is put first here and marked as what it is.
    var attributes: [KozmosPOIServicePresentation] {
        var all = poi.services ?? []
        if poi.accessRestrictions == .present, let label = poi.accessRestrictionsLabel, !label.isEmpty {
            all.insert(.init(id: "\(poi.id)-restriction", label: label, kind: .restriction), at: 0)
        }
        return all
    }

    /// One attribute's pill: muted, or the alert emotion's for a restriction,
    /// which is a reason not to go. Said with the row, not on its own.
    private func attributeChip(_ attribute: KozmosPOIServicePresentation) -> some View {
        let restricts = attribute.kind == .restriction && !drawsDisabled
        let alert = KozmosColors.primitivesColorsEmotionalAlert800
        return HStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
            if attribute.iconUrl != nil {
                POIDetailIcon(systemImage: nil, url: attribute.iconUrl, monochrome: attribute.iconMonochrome, size: .xs)
                    // One in its own colours is a picture; one in the words'
                    // is grey with them.
                    .kozmosPicture(disabled: drawsDisabled && !attribute.iconMonochrome, at: KozmosDisabledLook.resultPicture)
            }
            Text(attribute.label)
                .kozmosFont(.caption, weight: .medium)
                .lineLimit(1)
        }
        .foregroundColor(restricts ? KozmosColors.semanticsEmotionAlertText : KozmosFieldLook.muted(disabled: drawsDisabled))
        // 8 and 2 inside the edge.
        .padding(.horizontal, 9)
        .padding(.vertical, 3)
        .background(Capsule().fill(restricts ? alert.opacity(0.1) : drawsDisabled ? KozmosDisabledLook.fill : KozmosColors.primitivesColorsBackground100))
        .overlay(Capsule().strokeBorder(restricts ? alert.opacity(0.5) : KozmosColors.semanticsBorderSubtle, lineWidth: 1))
    }

    /// What VoiceOver says for the select row, phrase by phrase, in the web's
    /// order. The name is in the language it is authored in and the summary
    /// in the query's, which may not be the interface's (GAP-004, GAP-125).
    var accessibilityPhrases: [KozmosSpokenPhrase] {
        if let selectionLabel {
            return [selectionLabel, languageDisclosure].compactMap { $0 }.map { KozmosSpokenPhrase($0) }
        }
        let plain: (String?) -> KozmosSpokenPhrase? = { $0.map { KozmosSpokenPhrase($0) } }
        var phrases = [
            plain(!sdk && result.featured ? featuredLabel : nil),
            // The number leads the name, "2, Burger King": the tab that draws
            // it is hidden from VoiceOver, so it is heard once.
            plain(numberText),
            plain(sdk && result.featured ? featuredLabel : nil),
            plain(sdk && !result.featured ? result.badge?.label : nil),
            KozmosSpokenPhrase(poi.name, lang: result.nameLanguage),
            plain(poi.categoryLabel),
            plain(locationText),
            summaryText.map { KozmosSpokenPhrase($0, lang: result.summaryLanguage) }
        ]
        phrases += attributes.map { plain($0.label) }
        phrases += [
            plain(poi.availabilityLabel),
            // Its words, and out of date its time with them (decision 241).
            plain(liveStatus?.text),
            plain(travelTimeText),
            plain(breakdownText),
            plain(available ? nil : result.unavailableReason),
            plain(languageDisclosure)
        ]
        return phrases.compactMap { $0 }.filter { !$0.text.isEmpty }
    }

    var accessibilityDescription: String {
        kozmosSpokenDescription(accessibilityPhrases)
    }

    var languageDisclosure: String? {
        result.languageNotListed == true ? languageNotListedLabel : nil
    }

    /// An unavailable result is still readable, but must not be announced as an
    /// actionable button. `.isSelected` only applies to a selectable card.
    private var accessibilityTraits: AccessibilityTraits {
        guard available else { return [] }
        return result.selected ? [.isButton, .isSelected] : .isButton
    }

    private func handleSelect() {
        guard available else { return }
        trackEvent(
            KozmosAnalyticsEvent(
                eventName: "poi_result_selected",
                component: "POIResultCard",
                properties: [
                    "poiId": poi.id,
                    "resultIndex": result.resultIndex,
                    "featured": result.featured
                ]
            )
        )
        onSelect(poi.id)
    }

    /// A tap on the select row. Without `onOpen` it selects, every time. With
    /// it, the first tap selects at once and a second on this result within
    /// the double-tap time opens it instead of selecting again; a third quick
    /// tap does nothing (`KozmosDoubleTapGate`).
    private func handleTap() {
        guard available else { return }
        guard onOpen != nil else { return handleSelect() }
        switch doubleTap.press(poi.id, at: touchClock.time()) {
        case .select: handleSelect()
        case .open: handleOpen()
        case .ignore: break
        }
    }

    /// Opens the result's details: the second of two quick taps, or
    /// VoiceOver's action.
    private func handleOpen() {
        guard available, let onOpen else { return }
        trackEvent(
            KozmosAnalyticsEvent(
                eventName: "poi_result_opened",
                component: "POIResultCard",
                properties: [
                    "poiId": poi.id,
                    "resultIndex": result.resultIndex
                ]
            )
        )
        onOpen(poi.id)
    }

    private var name: some View {
        Text(poi.name)
            .kozmosFont(.resultName)
            .foregroundColor(ink(KozmosInk.default))
            .lineLimit(sdk ? nil : 1)
            .fixedSize(horizontal: false, vertical: true)
    }

    /// Everything the result says after its name.
    private var lines: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing25) {
            if let categoryLabel = poi.categoryLabel {
                Text(categoryLabel)
                    .kozmosFont(.small)
                    .foregroundColor(ink(KozmosColors.primitivesColorsForeground400))
                    .kozmosLines()
            }

            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing75) {
                // A dot before the floor when it is the one the map
                // shows: a mark on the card, theme 600, as React's.
                if onCurrentFloor {
                    Circle()
                        .fill(ink(KozmosColors.primitivesColorsTheme600))
                        .frame(width: KozmosDimensions.primitivesLayoutSpacing75, height: KozmosDimensions.primitivesLayoutSpacing75)
                        .accessibilityHidden(true)
                }
                Text(locationText)
                    .kozmosFont(.small)
                    .kozmosLines()
            }
            .foregroundColor(ink(KozmosColors.primitivesColorsForeground400))

            if let summaryText {
                // One generated line about this result, as on the
                // web: two lines at most, since a summary that
                // grows moves the results below it (GAP-029).
                Text(summaryText)
                    .kozmosFont(.small)
                    .foregroundColor(ink(KozmosColors.primitivesColorsForeground400))
                    .kozmosLines(2)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.top, KozmosDimensions.primitivesLayoutSpacing25)
            }

            if !attributes.isEmpty {
                FlowLayout(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                    ForEach(attributes) { attributeChip($0) }
                }
                // 6 under the line above, with the column's 2.
                .padding(.top, KozmosDimensions.primitivesLayoutSpacing50)
            }

            if let availabilityLabel = poi.availabilityLabel {
                Text(availabilityLabel)
                    .kozmosFont(.caption, weight: .semibold)
                    .foregroundColor(availabilityTone)
                    // 4 under the line above, with the column's 2.
                    .padding(.top, KozmosDimensions.primitivesLayoutSpacing25)
            }

            if let liveStatus, liveStatus.text != nil {
                // In words with its emotion, as React's, under
                // the opening hours (decision 241).
                KozmosLiveStatusText(status: liveStatus, step: .caption)
                    // 4 under the line above, with the column's 2.
                    .padding(.top, KozmosDimensions.primitivesLayoutSpacing25)
            }
        }
    }

    /// The walk, and what it includes 2 under it.
    private var time: some View {
        VStack(alignment: .trailing, spacing: KozmosDimensions.primitivesLayoutSpacing25) {
            if let travelTimeText {
                Text(travelTimeText)
                    .kozmosFont(.small)
                    .foregroundColor(travelTimeColor)
                    .multilineTextAlignment(sdk ? .trailing : .leading)
            }

            if let breakdownText {
                // Secondary text, as the location line is, kept
                // narrow so the name keeps the row: longer words
                // wrap, at the end, as on the web (GAP-047).
                // As wide as its words up to that: a `maxWidth`
                // frame took all 128 for any words (GAP-554).
                KozmosCappedWidthLayout(cap: KozmosDimensions.primitivesLayoutSpacing1000) {
                    Text(breakdownText)
                        .kozmosFont(.caption)
                        .foregroundColor(ink(KozmosColors.primitivesColorsForeground400))
                        .multilineTextAlignment(.trailing)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
    }

    private var hasTime: Bool { travelTimeText != nil || breakdownText != nil }

    /// The SDK's row, what it says in its four corners (decision 359).
    private var corners: some View {
        POIResultCorners {
            if let tab, let paint = tabPaint {
                tabView(tab, paint)
                    .allowsHitTesting(false)
                    .layoutValue(key: POIResultCorners.Part.self, value: .tab)
            }
            name.layoutValue(key: POIResultCorners.Part.self, value: .name)
            lines.layoutValue(key: POIResultCorners.Part.self, value: .lines)
            if logoURL != nil {
                logo
                    .kozmosPicture(disabled: drawsDisabled, at: KozmosDisabledLook.resultPicture)
                    .layoutValue(key: POIResultCorners.Part.self, value: .logo)
            }
            if hasTime {
                time.layoutValue(key: POIResultCorners.Part.self, value: .time)
            }
        }
    }

    /// The older look's row: its words, and its logo and time in the middle.
    private var olderRow: some View {
        HStack(alignment: .center, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing25) {
                name
                lines
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            VStack(alignment: .trailing, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                logo
                    .kozmosPicture(disabled: drawsDisabled, at: KozmosDisabledLook.resultPicture)
                if hasTime { time }
            }
        }
        // 80 tall: the prototype's row.
        .frame(minHeight: KozmosDimensions.primitivesLayoutSizing1000 - KozmosDimensions.primitivesLayoutSpacing150 * 2)
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
        .padding(.top, tab == nil ? KozmosDimensions.primitivesLayoutSpacing150 : tabHeight + KozmosDimensions.primitivesLayoutSpacing100)
        .padding(.bottom, KozmosDimensions.primitivesLayoutSpacing150)
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Button(action: handleTap) {
                Group {
                    if sdk { corners } else { olderRow }
                }
                // The row has no fill of its own, so without an explicit hit
                // shape only the text and the logo are tappable and the gaps
                // between them swallow taps.
                .contentShape(Rectangle())
            }
            // An unavailable result is grey, and one disabled from outside the
            // card is drawn, and heard, the same: the plain style drew either
            // at half.
            .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
            // The collapse belongs to the SELECT ROW, not the card.
            //
            // It used to sit on the outer VStack, which flattened everything
            // inside it into one element - fine while the card was only a row,
            // and the exact SwiftUI counterpart of the nested <button> the web
            // card had: any action button added below would have been drawn on
            // screen and unreachable to VoiceOver.
            .modifier(SelectRowAccessibility(
                phrases: accessibilityPhrases, traits: accessibilityTraits,
                available: available && isEnabled, selected: result.selected,
                identifier: kozmosPOIResultIdentifier(poi.id), select: handleSelect,
                open: onOpen != nil && available ? KozmosSpokenAction(name: openLabel, perform: handleOpen) : nil))
            // Outside the row's element, so that element is the one heard as
            // dimmed, as the web's disabled button is. Inside it, VoiceOver
            // heard an unavailable result as an enabled button (measured
            // 2026-09-29).
            .disabled(!available)
            .readsTouches(with: touchClock, when: onOpen != nil && available)

            if let languageDisclosure {
                Text(languageDisclosure)
                    .kozmosFont(.small)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
                    .padding(.bottom, KozmosDimensions.primitivesLayoutSpacing150)
                    // The select row already announces this, including custom names.
                    .accessibilityHidden(true)
            }

            if !visibleActions.isEmpty || !visibleHostActions.isEmpty {
                KozmosSeparator()

                ViewThatFits(in: .horizontal) {
                    HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                        actionButtons
                    }
                    .fixedSize(horizontal: true, vertical: false)
                    VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                        actionButtons
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
                .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing150)
                // Black in the subtle edge, but for a blue primary one
                // (decision 303).
                .environment(\.kozmosPlaceButtons, true)
                .accessibilityElement(children: .contain)
                .accessibilityLabel(actionsLabel)
            }

            if !available, let unavailableReason = result.unavailableReason {
                KozmosSeparator()

                Text(unavailableReason)
                    .kozmosFont(.caption)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
                    .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100)
            }
        }
        // Inside the card's line, as on the web; a row in a group has none.
        .padding(appearance == .row ? 0 : 1)
        .background(surfaceColor)
        .onHover { hovered = $0 }
        .overlay(alignment: .topLeading) {
            if !sdk, let tab, let paint = tabPaint {
                tabView(tab, paint)
                    .allowsHitTesting(false)
            }
        }
        .clipShape(RoundedRectangle(cornerRadius: appearance == .row ? 0 : KozmosDimensions.semanticsRadiusControl, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
                .strokeBorder(appearance == .row ? .clear : edgeColor, lineWidth: result.selected && !sdk ? 2 : 1)
        )
        .accessibilityIdentifier(kozmosPOIResultIdentifier(poi.id))
        // A result is an opaque card of its own, in a list and as a group's
        // row, as `KozmosCard` and React's `.kozmos-poi-result-card` are:
        // what it holds doesn't read the glass around it. An out-of-date live
        // status is the card's grey, as its category and level lines are,
        // and a current one its emotion's Text role (decision 241).
        .environment(\.kozmosSurfaceStyle, .solid)
        .environment(\.kozmosGuidanceForeground, nil)
    }

    /// The card's edge. Selected, the theme's 600 at 2pt — an edge on a
    /// surface (decision 59) — whatever else the card is: the web says
    /// selection with a ring beside the edge, and a native card has only its
    /// edge to say it with. Otherwise a featured card
    /// takes its tab's accent (Olcay, 2026-09-29; the accent since decision
    /// 68), and every other card the container edge: a number and a badge
    /// never recolour it.
    var edgeColor: Color {
        if result.selected && !sdk { return KozmosColors.primitivesColorsTheme600 }
        if tab == .featured { return KozmosColors.semanticsAccentFill }
        return KozmosColors.semanticsBorderSubtle
    }

    var surfaceColor: Color {
        guard sdk else { return KozmosColors.primitivesColorsBackground0 }
        if result.selected { return KozmosColors.semanticsResultSelectedSurface }
        if hovered && available && isEnabled { return KozmosColors.semanticsResultHoverSurface }
        return KozmosColors.primitivesColorsBackground0
    }

    /// The one tab, at the card's leading edge. Featured and a badge are read
    /// as their words, as they always were; a number is hidden, because it
    /// leads the result's own description.
    ///
    /// Inside the top-start corner, sharing the card's outer clip and border.
    /// Only the inner bottom-end corner rounds. The one-point inner outline
    /// closes a quiet number without duplicating the card's top/start edge.
    /// Its height and the clearance before the name scale with Dynamic Type.
    @ViewBuilder
    private func tabView(_ tab: Tab, _ paint: TabPaint) -> some View {
        let radius = sdk ? KozmosDimensions.semanticsRadiusControl : KozmosDimensions.primitivesLayoutSpacing100 - 1
        let shape = POIResultTabShape(rightToLeft: layoutDirection == .rightToLeft, radius: radius)
        let words: String = {
            switch tab {
            case .featured: return featuredLabel
            case .number(let number): return number
            case .badge(let label): return label
            }
        }()
        HStack(spacing: sdk ? 7 : KozmosDimensions.primitivesLayoutSpacing50) {
            if sdk, let numberText, !tab.isNumber {
                Text(numberText).monospacedDigit().kozmosFont(.tab).fixedSize()
            }
            if tab == .featured {
                KozmosPartMark(part: "Star01", size: 10, growsWith: .caption2, filled: true)
            }
            Text(words)
                .kozmosFont(.tab)
                .lineLimit(sdk ? nil : 1)
                .fixedSize(horizontal: false, vertical: true)
        }
        .foregroundColor(paint.ink)
        .padding(.horizontal, sdk ? 10 : KozmosDimensions.primitivesLayoutSpacing75)
        .padding(.vertical, sdk ? 1 : 0)
        .frame(minHeight: sdk ? tabHeight * 1.25 : tabHeight)
        .background(paint.fill)
        .clipShape(shape)
        .overlay(POIResultTabShape(rightToLeft: layoutDirection == .rightToLeft, edgeOnly: true, radius: radius)
            .stroke(paint.edge ?? .clear, lineWidth: 1))
        .accessibilityHidden(sdk || tab.isNumber)
    }

    @ViewBuilder
    private var actionButtons: some View {
        ForEach(visibleActions) { entry in
            KozmosPOIResultActionButton(entry: entry, enabled: canRun(entry), showsNavigationIcon: sdk && entry.action == .navigate) {
                guard canRun(entry) else { return }
                handleAction(entry.action)
            }
        }
        ForEach(visibleHostActions) { entry in
            KozmosPOIResultHostActionButton(entry: entry, enabled: !entry.disabled && onHostAction != nil) {
                handleHostAction(entry)
            }
        }
    }

    private var logoURL: URL? { poi.logo.flatMap { URL(string: $0.src) } }

    /// The logo when there is one, 48 at radius Control; nothing otherwise.
    @ViewBuilder
    private var logo: some View {
        if let logo = poi.logo, let url = logoURL {
            AsyncImage(url: url) { image in
                image.resizable().aspectRatio(contentMode: .fit)
            } placeholder: {
                KozmosColors.primitivesColorsBackground100
            }
            .frame(width: KozmosDimensions.primitivesLayoutSizing600, height: KozmosDimensions.primitivesLayoutSizing600)
            .clipShape(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
            )
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
                    .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
            )
            .accessibilityLabel(logo.alt)
        }
    }
}

/// The SDK's row: what it says keeps to its four corners (decision 359), as
/// React's and Compose's do. The name is 4 under the tab, or 12 from the top
/// with no tab; the logo is 16 from the top and from the end, whatever the
/// tab; the lines after the name and the time end 12 from the foot. 80 tall at
/// least, the tab included.
///
/// The logo and the time take the width they need, up to half the row, and
/// the tab and the words have the rest: all of it when there is neither.
private struct POIResultCorners: Layout {
    enum Part: LayoutValueKey {
        case tab, name, lines, logo, time
        static let defaultValue = Part.lines
    }

    private let side = KozmosDimensions.primitivesLayoutSpacing200
    private let edge = KozmosDimensions.primitivesLayoutSpacing150

    private struct Places {
        var height: CGFloat = 0
        var parts: [(index: Int, at: CGRect, room: ProposedViewSize)] = []
    }

    /// Where each part stands in a row `width` wide and, if it is given more,
    /// `tall`.
    private func places(_ subviews: Subviews, width: CGFloat, tall: CGFloat = 0) -> Places {
        func measured(_ part: Part, in width: CGFloat?) -> (index: Int, size: CGSize, room: ProposedViewSize)? {
            guard let index = subviews.firstIndex(where: { $0[Part.self] == part }) else { return nil }
            let room = ProposedViewSize(width: width.map { max(0, $0) }, height: nil)
            return (index, subviews[index].sizeThatFits(room), room)
        }
        let logo = measured(.logo, in: nil)
        let time = measured(.time, in: width / 2 - side)
        let end = max(logo?.size.width ?? 0, time?.size.width ?? 0)
        // Up to the gap before the logo and the time, or the row's own end.
        let column = end > 0 ? width - side - end - edge : width
        let words = column - side - (end > 0 ? 0 : side)
        let tab = measured(.tab, in: column)
        let name = measured(.name, in: words)
        let lines = measured(.lines, in: words)

        let top = tab.map { $0.size.height + KozmosDimensions.primitivesLayoutSpacing50 } ?? edge
        let start = top + (name?.size.height ?? 0) + KozmosDimensions.primitivesLayoutSpacing25 + (lines?.size.height ?? 0) + edge
        let under = logo == nil || time == nil ? 0 : KozmosDimensions.primitivesLayoutSpacing100
        let ends = side + (logo?.size.height ?? 0) + under + (time?.size.height ?? 0) + edge
        let height = max(KozmosDimensions.primitivesLayoutSizing1000, start, end > 0 ? ends : 0, tall)

        var places = Places(height: height)
        func place(_ part: (index: Int, size: CGSize, room: ProposedViewSize)?, _ corner: (CGSize) -> CGPoint) {
            guard let part else { return }
            places.parts.append((part.index, CGRect(origin: corner(part.size), size: part.size), part.room))
        }
        place(tab) { _ in .zero }
        place(name) { _ in CGPoint(x: side, y: top) }
        place(lines) { CGPoint(x: side, y: height - edge - $0.height) }
        place(logo) { CGPoint(x: width - side - $0.width, y: side) }
        place(time) { CGPoint(x: width - side - $0.width, y: height - edge - $0.height) }
        return places
    }

    /// As wide as it is given, or as its parts on one line each.
    private func width(_ proposal: ProposedViewSize, _ subviews: Subviews) -> CGFloat {
        if let width = proposal.width { return width }
        func ideal(_ parts: Part...) -> CGFloat {
            subviews.filter { parts.contains($0[Part.self]) }.map { $0.sizeThatFits(.unspecified).width }.max() ?? 0
        }
        let end = ideal(.logo, .time), column = max(ideal(.tab), side + ideal(.name, .lines))
        guard end > 0 else { return max(ideal(.tab), side + ideal(.name, .lines) + side) }
        return max(column + edge + end + side, 2 * (end + side))
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = width(proposal, subviews)
        return CGSize(width: width, height: places(subviews, width: width).height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for part in places(subviews, width: bounds.width, tall: bounds.height).parts {
            subviews[part.index].place(
                at: CGPoint(x: bounds.minX + part.at.minX, y: bounds.minY + part.at.minY), anchor: .topLeading, proposal: part.room)
        }
    }
}

/// The select row as VoiceOver's one element for the result.
///
/// SwiftUI's label is one string, said in the interface's voice. When the
/// result's name or summary is in another language (GAP-004, GAP-125), a
/// UIKit element lies over the row and says the same words with each
/// phrase's speech language, as an instruction's parts are said
/// (SpeechLanguage.swift). Same words, same traits, same action, same
/// identifier: only the voice changes.
private struct SelectRowAccessibility: ViewModifier {
    /// Folds the open group this result is a member of.
    @Environment(\.kozmosPOIResultGroupHide) private var hide
    let phrases: [KozmosSpokenPhrase]
    let traits: AccessibilityTraits
    let available: Bool
    let selected: Bool
    /// The card's identifier, which the row carries untagged. Tagged, the
    /// row's accessibility is replaced by nothing, so the identifier reaches
    /// no element through the row: the element carries it instead, and a UI
    /// test finds every row by it.
    let identifier: String
    /// What VoiceOver's activation runs: a VoiceOver double tap is one
    /// activation, so it selects, never opens.
    let select: () -> Void
    /// The named action that opens the result's details, when the product
    /// can open them (`onOpen`) and the result is available.
    let open: KozmosSpokenAction?

    @ViewBuilder
    func body(content: Content) -> some View {
        #if os(iOS)
            if phrases.contains(where: \.hasLanguage) {
                content.kozmosSpeechLanguageElement(
                    kozmosSpokenText(phrases),
                    // What SwiftUI gives the row, measured: a button, selected
                    // when it is, and a dimmed button when the result is
                    // unavailable, as the web's disabled button is heard.
                    traits: UIAccessibilityTraits.button.union(
                        available ? (selected ? .selected : []) : .notEnabled),
                    identifier: identifier,
                    activate: available ? select : nil,
                    actions: [open, hide].compactMap { $0 })
            } else {
                plain(content)
            }
        #else
            plain(content)
        #endif
    }

    private func plain(_ content: Content) -> some View {
        content
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(kozmosSpokenDescription(phrases))
            .accessibilityAddTraits(traits)
            .accessibilityAction {
                // No-ops when unavailable; the traits above already withhold
                // the button affordance so VoiceOver does not offer the action.
                select()
            }
            .accessibilityActions {
                if let open {
                    Button(open.name, action: open.perform)
                }
                if let hide {
                    Button(hide.name, action: hide.perform)
                }
            }
    }
}

/// One of the product's own actions on a selected result (GAP-028): an
/// outlined button with its words and, where Kozmos draws the name, its
/// icon before them. A name Kozmos does not know draws no icon.
private struct KozmosPOIResultHostActionButton: View {
    let entry: KozmosPOIHostActionPresentation
    let enabled: Bool
    let action: () -> Void

    var body: some View {
        KozmosButton(entry.label,
            variant: .outline,
            emotion: .neutral,
            isDisabled: !enabled,
            leadingIconName: entry.iconName.flatMap { KozmosIcon.drawsArtwork(for: $0) ? $0 : nil },
            action: action)
            .kozmosWithoutGenericClick()
            .accessibilityIdentifier("poi-result-host-action-\(entry.id)")
    }
}

/// One action on a selected result.
///
/// Its own View rather than an inline chain: SwiftUI's type checker gave up on
/// the styling when it lived inside the card's body, and splitting the
/// expression is the fix the compiler itself asks for.
private struct KozmosPOIResultActionButton: View {
    let entry: KozmosPOIResultActionPresentation
    /// False for a disabled action, and for any action the card has no
    /// handler for.
    let enabled: Bool
    let showsNavigationIcon: Bool
    let action: () -> Void

    var body: some View {
        KozmosButton(entry.label,
            variant: entry.primary ? .default : .outline,
            emotion: entry.primary ? .themed : .neutral,
            isDisabled: !enabled,
            leadingIconName: showsNavigationIcon ? "navigation-pointer-01" : nil,
            action: action)
            .kozmosWithoutGenericClick()
            // Each action its own target, in a list row too: KozmosButton
            // sets its own style, the fill's or the borderless one, never
            // the plain one, which would draw a disabled Button, drawn from
            // the disabled pair (decision 197), at half.
    }
}
