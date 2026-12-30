import SwiftUI

/// Controlled state for a single POI action button.
public struct KozmosPOIActionState: Sendable, Hashable {
    public enum MessageTone: Sendable, Hashable {
        case status
        case error
    }

    public let disabled: Bool
    public let loading: Bool
    public let pressed: Bool
    public let message: String?
    public let messageTone: MessageTone
    /// What the action is waiting for while `loading`, in the product's
    /// words (decision 248). After a tap on Go the SDK waits for a position
    /// on the site, then calculates the route; explain the wait in two
    /// phases, changing the words between them: "Finding your location…",
    /// then "Finding your route…". "Calculating" tells a visitor nothing they
    /// can use, and "Reviewing your route options…" suggests a choice of
    /// routes the card never offers.
    ///
    /// Go draws them under its label, in its estimate's type and place, and
    /// is 56 tall with them or without them (decision 249); its spinner takes
    /// its arrow's place, and it keeps its colours and takes no touch
    /// (decision 197). Every action, the header's toggles too, says them as
    /// its value, in place of the panel's `loadingLabel`, and VoiceOver hears
    /// each phase as it changes: the focused action reads its value again,
    /// and one VoiceOver is not on is announced politely. Nil or blank (empty
    /// or white space), a loading Go draws its estimate and says the panel's
    /// `loadingLabel`, as before. With no
    /// position, the product goes on to ask for a starting point
    /// (`KozmosRouteSetupPanel`); where no indoor position arrives in hybrid
    /// mode, it stops the wait and says so in `message`, `.error`.
    public let loadingLabel: String?

    public init(
        disabled: Bool = false,
        loading: Bool = false,
        pressed: Bool = false,
        message: String? = nil,
        messageTone: MessageTone = .status,
        loadingLabel: String? = nil
    ) {
        self.disabled = disabled
        self.loading = loading
        self.pressed = pressed
        self.message = message
        self.messageTone = messageTone
        self.loadingLabel = loadingLabel
    }
}

/// Native POI card. Presentation is controlled by the product; no SDK objects or
/// taxonomy lookups are embedded in this view. Existing basic callers still work.
///
/// In its sheet presentation, which paints no surface of its own, the card is
/// the top of the map shell's panel: its header tops its top padding up to
/// what the panel already leaves above it (`kozmosPanelInsetTop`) rather than
/// adding to it, so its close button sits as far from the panel's top as from
/// its side (GAP-083), 16 and 16 under a grabber. Where its quick buttons
/// would then meet the grabber's target — three of them on a card under 338
/// points wide — its first row keeps the grabber's clearance
/// (`kozmosPanelClearanceTop`) too, 20 and 16 (decision 51). The panel and
/// inline presentations draw their own bordered card and keep their padding
/// inside it. Those two are as tall as what they hold, up to the room they are
/// given, and scroll past it.
///
/// While Go waits after a tap, the SDK finding a position and then the
/// route, Go says so on its second line (decision 248): set Go's state to
/// `loading` with the product's words as its `loadingLabel`, "Finding your
/// location…" and then "Finding your route…" (`KozmosPOIActionState` says
/// why these).
public struct KozmosPOIDetailPanel: View {
    public enum Presentation { case inline, sheet, panel }
    public enum TitleLevel {
        case h2, h3
        var accessibilityHeadingLevel: AccessibilityHeadingLevel { self == .h2 ? .h2 : .h3 }
    }

    private let poi: KozmosPOIPresentation
    private let details: KozmosPOIDetailsPresentation
    private let actionLabels: [KozmosPOIAction: String]
    private let actionStates: [KozmosPOIAction: KozmosPOIActionState]
    private let supplementaryActionStates: [String: KozmosPOIActionState]
    /// A host action's state, by its `id`, as a supplementary action's.
    private let hostActionStates: [String: KozmosPOIActionState]
    private let closeLabel: String
    private let mediaLabel: String
    private let mediaPositionLabel: (Int, Int) -> String
    private let mediaPreviousLabel: String
    private let mediaNextLabel: String
    private let mediaUnavailableLabel: String
    private let mediaControlsLabel: String?
    private let mediaRetryHint: String
    private let accessRestrictionsHeading: String
    private let servicesHeading: String
    private let readMoreLabel: String
    private let readLessLabel: String
    private let tagsLabel: String
    private let loadingLabel: String
    /// The action strip's name, "Place actions" by default, as React's
    /// `actionsLabel` names its group (decision 271).
    private let actionsLabel: String
    private let presentation: Presentation
    private let titleLevel: TitleLevel
    private let onAction: (KozmosPOIAction, String) -> Void
    private let onSupplementaryAction: ((String, String) -> Void)?
    /// Runs one of the product's own actions, `details.hostActions`
    /// (GAP-130), told its `id` and the POI's ID. They are drawn after the
    /// supplementary actions in the same strip; without it, disabled.
    private let onHostAction: ((String, String) -> Void)?
    private let onClose: (() -> Void)?
    /// The product's own content, drawn at the end of the body (GAP-131).
    private let content: AnyView?
    @Environment(\.kozmosPanelInsetTop) private var panelInsetTop
    @Environment(\.kozmosPanelClearanceTop) private var panelClearanceTop
    @Environment(\.kozmosPanelInsetBottom) private var panelInsetBottom
    @Environment(\.kozmosSurfaceStyle) private var surfaceStyle
    /// Which action VoiceOver is on, if any: one that is reads its wait's new
    /// words itself, and is not told them again (decision 248). Kept here,
    /// not on the action: `ImageRenderer` on iOS draws nothing of a view that
    /// carries an `@AccessibilityFocusState` binding, and an action is drawn
    /// on its own.
    @AccessibilityFocusState private var focusedAction: POIDetailActionFocus?

    /// The surface the card's text sits on: in the sheet presentation the
    /// one under the card, the panel's, and in the panel and inline
    /// presentations the card's own, a solid one (decision 48).
    private var textSurface: KozmosSurfaceStyle? { presentation == .sheet ? surfaceStyle : .solid }

    public init(
        poi: KozmosPOIPresentation,
        actionLabels: [KozmosPOIAction: String],
        onAction: @escaping (KozmosPOIAction, String) -> Void,
        actionStates: [KozmosPOIAction: KozmosPOIActionState] = [:],
        onClose: (() -> Void)? = nil,
        closeLabel: String = "Close details",
        mediaLabel: String? = nil,
        mediaPositionLabel: @escaping (Int, Int) -> String = { "Image \($0) of \($1)" },
        mediaPreviousLabel: String = "Previous image",
        mediaNextLabel: String = "Next image",
        mediaUnavailableLabel: String = "Image unavailable",
        mediaControlsLabel: String? = nil,
        mediaRetryHint: String = "Double-tap to try again",
        accessRestrictionsHeading: String = "Access restrictions",
        servicesHeading: String = "Service options",
        presentation: Presentation = .inline,
        titleLevel: TitleLevel = .h2,
        details: KozmosPOIDetailsPresentation = .init(),
        supplementaryActionStates: [String: KozmosPOIActionState] = [:],
        onSupplementaryAction: ((String, String) -> Void)? = nil,
        readMoreLabel: String = "Read more",
        readLessLabel: String = "Read less",
        tagsLabel: String = "Tags",
        loadingLabel: String = "Loading",
        hostActionStates: [String: KozmosPOIActionState] = [:],
        onHostAction: ((String, String) -> Void)? = nil,
        actionsLabel: String = "Place actions",
        /// The product's own content, drawn last in the body, inside the
        /// card's padding and its scroll (GAP-131): a place's QR code on a
        /// desktop or kiosk. None by default.
        @ViewBuilder content: () -> some View = { EmptyView() }
    ) {
        self.poi = poi; self.details = details; self.actionLabels = actionLabels
        self.onAction = onAction; self.actionStates = actionStates; self.onClose = onClose
        self.closeLabel = closeLabel; self.mediaLabel = mediaLabel ?? "\(poi.name) photos"
        self.mediaPositionLabel = mediaPositionLabel
        self.mediaPreviousLabel = mediaPreviousLabel; self.mediaNextLabel = mediaNextLabel
        self.mediaUnavailableLabel = mediaUnavailableLabel; self.mediaControlsLabel = mediaControlsLabel
        self.mediaRetryHint = mediaRetryHint
        self.accessRestrictionsHeading = accessRestrictionsHeading; self.servicesHeading = servicesHeading
        self.presentation = presentation; self.titleLevel = titleLevel
        self.supplementaryActionStates = supplementaryActionStates
        self.onSupplementaryAction = onSupplementaryAction
        self.readMoreLabel = readMoreLabel; self.readLessLabel = readLessLabel; self.tagsLabel = tagsLabel
        self.loadingLabel = loadingLabel
        self.actionsLabel = actionsLabel
        self.hostActionStates = hostActionStates
        self.onHostAction = onHostAction
        let built = content()
        self.content = built is EmptyView ? nil : AnyView(built)
    }

    private var quickActions: [KozmosPOIAction] {
        poi.actions.filter { $0 == .favourite || $0 == .bookmark }
    }
    private var stripActions: [KozmosPOIAction] {
        poi.actions.filter { $0 != .favourite && $0 != .bookmark }
    }

    public var body: some View {
        // Yields to the shell's sheet: scrolls only at its largest detent, and
        // hands a downward drag back to the sheet once at its top.
        KozmosPanelScrollView {
            VStack(alignment: .leading, spacing: 0) {
                header
                    .padding([.horizontal, .bottom], KozmosDimensions.primitivesLayoutSpacing200)
                    .padding(.top, headerTopPadding)
                if let description = poi.description, !description.isEmpty {
                    Text(description)
                        .kozmosFont(.small)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.horizontal, 16).padding(.bottom, 16)
                }
                if !stripActions.isEmpty || !details.supplementaryActions.isEmpty || !details.hostActions.isEmpty {
                    // The sheet's smallest detent rests on this row: the
                    // prototype's place card peeks at its header and Go.
                    actionButtons.padding(.bottom, 16).kozmosPanelPeekAnchor()
                }
                if let estimateBreakdown {
                    // What Navigate's estimate includes (GAP-047), in the
                    // card's muted colour, as the level line is: half the
                    // strip's padding above it, the strip's own below. Said
                    // with Go's time, so hidden here rather than heard twice.
                    Text(estimateBreakdown)
                        .kozmosFont(.small)
                        .foregroundColor(kozmosMutedForeground(on: textSurface))
                        .fixedSize(horizontal: false, vertical: true)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.horizontal, 16).padding(.top, -8).padding(.bottom, 16)
                        .accessibilityHidden(true)
                        .accessibilityIdentifier("poi-estimate-breakdown")
                }
                messages
                if !details.visibleSummary.isEmpty {
                    POIDetailSummary(items: details.visibleSummary)
                }
                if hasBody {
                  VStack(alignment: .leading, spacing: 20) {
                    if let label = restrictionLabel {
                        Text(label).kozmosFont(.small)
                            .padding(12).frame(maxWidth: .infinity, alignment: .leading)
                            .background(insetSurface)
                            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
                            .accessibilityLabel("\(accessRestrictionsHeading), \(label)")
                    }
                    KozmosPOIMediaGallery(
                        surface: insetSurface,
                        media: poi.media, label: mediaLabel, positionLabel: mediaPositionLabel,
                        previousLabel: mediaPreviousLabel, nextLabel: mediaNextLabel,
                        controlsLabel: mediaControlsLabel, unavailableLabel: mediaUnavailableLabel,
                        loadingLabel: loadingLabel, retryHint: mediaRetryHint)
                    if let services = poi.services, !services.isEmpty {
                        VStack(alignment: .leading, spacing: 8) {
                            Text(servicesHeading).kozmosFont(.small)
                                .foregroundColor(kozmosMutedForeground(on: textSurface))
                                .accessibilityAddTraits(.isHeader)
                            POIDetailTags(items: services.map(KozmosPOIDetailTag.init(service:)))
                        }
                    }
                    // Nothing in it is not nothing: it would space itself.
                    if details.hasExtendedContent {
                        POIDetailExtendedContent(details: details, readMoreLabel: readMoreLabel,
                                                 readLessLabel: readLessLabel, tagsLabel: tagsLabel)
                    }
                    // The product's own content (GAP-131), a place's QR code:
                    // last in the body, inside its padding and its scroll.
                    if let content { content }
                  }
                  .padding([.horizontal, .top], 16)
                  .padding(.bottom, bottomPadding)
                }
            }
            .padding(.bottom, hasBody ? 0 : bottomPadding - lastRowPadding)
        }
        // A card that draws its own surface ends at its last row, up to the
        // room it gets, and scrolls past that; in a sheet, the sheet decides.
        .transformEnvironment(\.kozmosPanelFitsContent) { fits in
            if presentation != .sheet { fits = true }
        }
        // Reset scroll/disclosure state only when selecting a different place.
        .id(poi.id)
        // What the card holds is on the panel's surface in the sheet
        // presentation, and on the card's own in the others: its summaries,
        // sections and gallery draw their muted text for it (decision 48).
        .environment(\.kozmosSurfaceStyle, textSurface)
        .foregroundColor(KozmosInk.default)
        // Inside the card's own line; in a sheet it draws none.
        .padding(isCard ? KozmosCorner.edge : 0)
        // In a sheet the panel paints no surface of its own: it sits on the
        // sheet's, as the browse panel does, with no border and no card.
        .background(presentation == .sheet ? Color.clear : KozmosColors.primitivesColorsBackground0)
        .clipShape(panelShape)
        .overlay(panelShape.strokeBorder(presentation == .sheet ? Color.clear : KozmosColors.semanticsBorderSubtle, lineWidth: 1))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(poi.name)
    }

    /// The header's top padding. In the sheet presentation the card paints no
    /// surface of its own, so the space the shell's panel leaves above it is
    /// the card's own top: the header tops it up to 16 rather than adding 16
    /// to it, and under a grabber sits flush under the grabber's row — the
    /// close button as far from the sheet's top as from its side, 16 and 16.
    /// It sat 32 and 16 (GAP-083), then 20 and 16; where its buttons would
    /// meet the grabber's target, its first row still keeps the grabber's
    /// clearance (`grabberReach`, decision 51). The panel and inline
    /// presentations draw their own bordered card, and that space lies
    /// outside the border: they keep their 16 inside it, or the header meets
    /// the card's own top edge.
    private var headerTopPadding: CGFloat {
        let padding = KozmosDimensions.primitivesLayoutSpacing200
        guard presentation == .sheet else { return padding }
        return max(0, padding - panelInsetTop)
    }

    /// The card's bottom padding, the header's rule at the other end
    /// (GAP-085): in the sheet presentation the space the shell's panel
    /// leaves below it (`kozmosPanelInsetBottom`) is the card's own bottom,
    /// so it tops 16 up to it rather than adding 16 to it. The panel and
    /// inline presentations keep their 16 inside their border.
    private var bottomPadding: CGFloat {
        let padding = KozmosDimensions.primitivesLayoutSpacing200
        guard presentation == .sheet else { return padding }
        return max(0, padding - panelInsetBottom)
    }

    private var restrictionLabel: String? {
        guard let restriction = poi.accessRestrictions, restriction != KozmosPOIAccessRestrictions.none else { return nil }
        return poi.accessRestrictionsLabel
    }

    /// Whether anything stands under the rows. With nothing there the card
    /// ends at its last row (GAP-546), the level line's included, 16 from its
    /// own edge or the panel's; it left an empty body's padding there too.
    private var hasBody: Bool {
        restrictionLabel != nil || !poi.media.isEmpty || !(poi.services ?? []).isEmpty
            || details.hasExtendedContent || content != nil
    }

    /// What the last row over the body leaves below itself already.
    private var lastRowPadding: CGFloat {
        if !details.visibleSummary.isEmpty { return 0 }
        return allMessages.contains { $0.1.message != nil } ? 12 : 16
    }

    /// How far from the middle of the header's first row its quick buttons
    /// must start to stay out of the grabber's target, flush under its row
    /// (decision 51); 0 with no grabber. The grabber's row is an undersized
    /// target, and WCAG 2.5.8 keeps a 24-point circle on its centre clear of
    /// every other target. The shell's clearance is how far below the row
    /// that circle reaches, so its radius is half the row and the clearance;
    /// flush, the buttons' top edge is half the row under its centre, and
    /// the button nearest the middle must start √(12² − 8²) ≈ 8.9 past it,
    /// rounded up to 9 as the web rounds it. The row is centred under the
    /// grabber, as the card spans the sheet.
    private var grabberReach: CGFloat {
        guard presentation == .sheet, panelClearanceTop > 0 else { return 0 }
        let radius = panelInsetTop / 2 + panelClearanceTop
        let depth = panelInsetTop / 2 + headerTopPadding
        guard depth < radius else { return 0 }
        return (radius * radius - depth * depth).squareRoot().rounded(.up)
    }

    /// An inset block's surface: the muted grey on the panel's own white, and
    /// white on a sheet, whose surface is that grey.
    private var insetSurface: Color {
        presentation == .sheet ? KozmosColors.primitivesColorsBackground0 : KozmosColors.primitivesColorsBackground100
    }

    /// Whether the panel draws a card of its own: its buttons are then in that
    /// card's corner (decision 313). In a sheet the corner is the sheet's.
    private var isCard: Bool { presentation != .sheet }

    private var panelShape: KozmosPanelShape {
        KozmosPanelShape(radius: isCard ? KozmosCorner.card : KozmosDimensions.semanticsRadiusControl, roundsBottom: isCard)
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 12) {
            // The name and the quick buttons share one row whatever the name's
            // length: a long name wraps beside them, three lines at most, and
            // never pushes them under it. Under a grabber the row keeps the
            // grabber's clearance only where its buttons need it.
            POIDetailHeaderRow(spacing: isCard ? KozmosCorner.spacing : 8,
                               clearance: grabberReach > 0 ? panelClearanceTop : 0, reach: grabberReach) {
                identity
                if isCard, onClose != nil || !quickActions.isEmpty {
                    quickButtons.kozmosCornerButton(beside: .title)
                } else {
                    quickButtons
                }
            }
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    location; Spacer(minLength: 4); availability
                }
                VStack(alignment: .leading, spacing: 4) { location; availability }
            }
        }
    }

    private var identity: some View {
        HStack(alignment: .top, spacing: 8) {
            if let logo = poi.logo {
                AsyncImage(url: POIDetailIcon.remoteURL(logo.src)) { phase in
                    if let image = phase.image {
                        image.resizable().scaledToFit()
                    } else {
                        Text(poi.logoFallbackInitial).kozmosFont(.body, weight: .semibold, lineBox: false, shrinksToFit: true)
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .background(insetSurface)
                    }
                }
                .frame(width: 48, height: 48)
                .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
                .accessibilityLabel(logo.alt)
            }
            Text(poi.name).kozmosFont(.title, weight: .semibold)
                .lineLimit(3)
                .fixedSize(horizontal: false, vertical: true)
                .kozmosCornerTitle(.title, level: isCard)
                .accessibilityAddTraits(.isHeader)
                .accessibilityHeading(titleLevel.accessibilityHeadingLevel)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var location: some View {
        Text(poi.locationLabel).kozmosFont(.small)
            .foregroundColor(kozmosMutedForeground(on: textSurface))
            .fixedSize(horizontal: false, vertical: true)
    }

    /// "Open"'s colour: the success text role, as React's `text-success-text`
    /// is; it was the success Button's fill, words at 3.95:1. Nil, the muted
    /// words'.
    static func availabilityTone(_ availability: KozmosPOIAvailability?) -> Color? {
        availability == .open ? KozmosColors.semanticsEmotionSuccessText : nil
    }

    /// An action's message's colour: an error is the danger text role, as
    /// React's is; it was raw danger 600, 4.09:1 on the inset.
    static func messageColor(_ tone: KozmosPOIActionState.MessageTone) -> Color {
        tone == .error ? KozmosColors.semanticsEmotionDangerText : KozmosInk.default
    }

    @ViewBuilder private var availability: some View {
        if let label = poi.availabilityLabel {
            Text(label).kozmosFont(.caption, weight: .semibold)
                .foregroundColor(Self.availabilityTone(poi.availability) ?? kozmosMutedForeground(on: textSurface))
                .fixedSize(horizontal: false, vertical: true)
        }
    }

    private var quickButtons: some View {
        HStack(spacing: 6) {
            ForEach(quickActions, id: \.self) { action in
                POIDetailActionButton(label: actionLabels[action] ?? action.rawValue,
                                     iconName: action == .bookmark ? "bookmark" : "heart", iconSize: .md, iconGrows: true, iconOnly: true,
                                     loadingLabel: loadingLabel,
                                     state: actionStates[action] ?? .init()) { onAction(action, poi.id) }
                    .modifier(POIDetailWaitAnnouncer(focus: $focusedAction, action: .core(action),
                                                     state: actionStates[action]))
                    .accessibilityIdentifier("poi-action-\(action.rawValue)")
            }
            if let onClose {
                // Pointr's x-close at 20, as the web's (decision 253).
                POIDetailActionButton(label: closeLabel, iconName: "x-close", iconSize: .md,
                                      iconOnly: true, action: onClose)
                    .accessibilityIdentifier("poi-close")
            }
        }
    }

    /// What Navigate's estimate includes, "Includes security (about 8 min)"
    /// (GAP-047): only when Navigate carries the estimate. Nil otherwise, and
    /// then nothing more is drawn.
    var estimateBreakdown: String? {
        guard stripActions.contains(.navigate) else { return nil }
        return details.travelEstimate?.breakdownLabel
    }

    private var actionButtons: some View {
        ScrollView(.horizontal) {
            HStack(spacing: 8) {
                ForEach(stripActions, id: \.self) { action in
                    POIDetailActionButton(
                        label: actionLabels[action] ?? action.rawValue,
                        iconName: action == .navigate ? "navigation-pointer-01" : nil,
                        estimate: action == .navigate ? details.travelEstimate.map {
                            [$0.durationLabel, $0.distanceLabel].compactMap { $0 }.joined(separator: " · ")
                        } : nil,
                        estimateDetail: action == .navigate ? estimateBreakdown : nil,
                        primary: action == .navigate,
                        loadingLabel: loadingLabel,
                        state: actionStates[action] ?? .init()
                    ) { onAction(action, poi.id) }
                    .modifier(POIDetailWaitAnnouncer(focus: $focusedAction, action: .core(action),
                                                     state: actionStates[action]))
                    .accessibilityIdentifier("poi-action-\(action.rawValue)")
                }
                ForEach(details.supplementaryActions) { item in
                    POIDetailActionButton(label: item.label,
                                         loadingLabel: loadingLabel,
                                         state: supplementaryActionStates[item.action] ?? .init(disabled: onSupplementaryAction == nil)) {
                        onSupplementaryAction?(item.action, poi.id)
                    }
                    .disabled(onSupplementaryAction == nil)
                    .modifier(POIDetailWaitAnnouncer(focus: $focusedAction, action: .supplementary(item.action),
                                                     state: supplementaryActionStates[item.action]))
                    .accessibilityIdentifier("poi-action-\(item.action)")
                }
                // The product's own, last, with their own words and icons.
                ForEach(details.hostActions) { item in
                    let state = hostActionStates[item.id] ?? .init()
                    POIDetailActionButton(label: item.label,
                                         iconName: item.iconName.flatMap { KozmosIcon.drawsArtwork(for: $0) ? $0 : nil },
                                         loadingLabel: loadingLabel,
                                         state: KozmosPOIActionState(
                                            disabled: state.disabled || item.disabled || onHostAction == nil,
                                            loading: state.loading, pressed: state.pressed,
                                            message: state.message, messageTone: state.messageTone,
                                            loadingLabel: state.loadingLabel)) {
                        onHostAction?(item.id, poi.id)
                    }
                    .modifier(POIDetailWaitAnnouncer(focus: $focusedAction, action: .host(item.id), state: state))
                    .accessibilityIdentifier("poi-host-action-\(item.id)")
                }
            }
            .padding(.horizontal, 16).padding(.vertical, 2)
        }
        // One group named as React's is (decision 271).
        .kozmosNamedRegion(actionsLabel)
        .accessibilityIdentifier("poi-actions")
    }

    private var allMessages: [(String, KozmosPOIActionState)] {
        poi.actions.compactMap { action in actionStates[action].map { ("core:\(action.rawValue)", $0) } }
        + details.supplementaryActions.compactMap { item in supplementaryActionStates[item.action].map { ("supplementary:\(item.action)", $0) } }
        + details.hostActions.compactMap { item in hostActionStates[item.id].map { ("host:\(item.id)", $0) } }
    }

    private var messages: some View {
        ForEach(allMessages.filter { $0.1.message != nil }, id: \.0) { _, state in
            if let message = state.message {
                Text(message).kozmosFont(.small)
                    .foregroundColor(Self.messageColor(state.messageTone))
                    .padding(12).frame(maxWidth: .infinity, alignment: .leading)
                    .background(insetSurface)
                    .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
                    .padding(.horizontal, 16).padding(.bottom, 12)
                    .accessibilityAddTraits(.updatesFrequently)
            }
        }
    }
}

struct POIDetailActionButton: View {
    let label: String
    /// A name `KozmosIcon` draws, or none.
    var iconName: String? = nil
    /// The size `iconName` is drawn at: 24, and 20 for the header's favourite,
    /// bookmark and close, as the web's.
    var iconSize: KozmosIconSize = .lg
    /// The favourite and the bookmark grow with the text size, and their button
    /// with them; the close keeps its size (decision 253).
    var iconGrows = false
    var estimate: String? = nil
    /// Said after the estimate, not drawn in the button: what it includes
    /// (GAP-047), drawn under the strip.
    var estimateDetail: String? = nil
    var primary = false
    var iconOnly = false
    var loadingLabel = "Loading"
    var state = KozmosPOIActionState()
    let action: () -> Void
    /// False under a `.disabled` set round the action: a supplementary one
    /// with no handler. Drawn as `state.disabled` is.
    @Environment(\.isEnabled) private var isEnabled

    private var filled: Bool { primary || state.pressed }
    /// Disabled, the action is drawn from the disabled pair, as a disabled
    /// KozmosButton is (decision 197): the disabled fill under the disabled
    /// foreground, or an outline in the disabled foreground. Loading alone
    /// is busy, not unavailable: it takes no touch and keeps its colours.
    private var drawsDisabled: Bool { state.disabled || !isEnabled }
    /// What a loading action waits for, in the product's words (decision
    /// 248). Blank words, empty or white space, are none, as on the web.
    static func wait(of state: KozmosPOIActionState?) -> String? {
        guard let state, state.loading, let words = state.loadingLabel,
              !words.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return nil }
        return words
    }
    private var wait: String? { Self.wait(of: state) }
    /// Go's second line: the estimate, or while Go waits, the wait's words
    /// in its place, in its type. Go is 56 tall with it or without it.
    var secondLine: String? { primary ? (wait ?? estimate) : estimate }
    /// The estimate as VoiceOver says it: the time and distance, then what
    /// the time includes. Without a detail, the estimate as before.
    var spokenEstimate: String {
        [estimate, estimateDetail].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ", ")
    }
    /// The action's value: while it loads, what it waits for in the
    /// estimate's place, or the panel's word for loading; else the estimate.
    var spokenValue: String { state.loading ? wait ?? loadingLabel : spokenEstimate }

    private var foreground: Color {
        if drawsDisabled { return KozmosDisabledLook.ink }
        return filled ? KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle
                      : KozmosColors.primitivesColorsForeground100
    }
    private var fill: Color {
        guard filled else { return .clear }
        return drawsDisabled ? KozmosDisabledLook.fill : KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
    }
    private var edge: Color {
        guard !filled else { return .clear }
        return drawsDisabled ? KozmosDisabledLook.ink : KozmosColors.semanticsBorderSubtle
    }

    var body: some View {
        Button(action: action) {
            HStack(spacing: 8) {
                if state.loading {
                    // The system's arc, as KozmosButton draws it, in the
                    // icon's place: never beside it.
                    KozmosSpinner(size: .sm, color: foreground)
                        .accessibilityHidden(true)
                } else if let iconName {
                    KozmosPartMark(iconName, size: iconSize.pointSize, growsWith: iconGrows ? .body : nil)
                }
                if !iconOnly {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(label).kozmosFont(primary ? .body : .small, weight: primary ? .semibold : .medium)
                        if let secondLine { Text(secondLine).kozmosFont(.tiny) }
                    }
                }
            }
            .foregroundColor(foreground)
            .padding(.horizontal, iconOnly ? 0 : 16).padding(.vertical, 8)
            // Go is 56 with or without a second line, its label alone
            // centred in it (decision 249): it never jumps from 44 to 56 as
            // its wait's words appear, and is never Share's 44.
            .frame(minWidth: 44, minHeight: primary ? 56 : 44)
            .background(fill)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            // Inside the frame, as the web's border and Compose's BorderStroke
            // are: a stroke on the frame's edge put half of it outside, and
            // under a grabber, with the header flush under its row (decision
            // 51), the sheet's scroll view cut that half off the top edge.
            .overlay(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                .strokeBorder(edge, lineWidth: 1))
        }
        // The plain style's press and hover, with no disabled look of its
        // own: it drew a disabled or loading action at half, where a
        // disabled one now draws the disabled pair and a loading one keeps
        // its colours (decision 197). Both still take no touch, and
        // VoiceOver hears them dimmed.
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)))
        .disabled(state.disabled || state.loading)
        .accessibilityLabel(label)
        // VoiceOver reads each phase of a wait again as it changes while it
        // is on the action (decision 248); `.updatesFrequently` has it poll
        // the focused element's value, and only that one.
        .accessibilityValue(Text(spokenValue))
        .accessibilityAddTraits(state.pressed ? [.isSelected] : [])
        .accessibilityAddTraits(wait != nil ? [.updatesFrequently] : [])
        // VoiceOver's focus on it, and the announcement of a wait's words
        // while VoiceOver is elsewhere, are the panel's: `POIDetailWaitAnnouncer`.
    }
}

/// Which of the card's actions VoiceOver is on: a place's action, a
/// supplementary one by its `action`, or the product's own by its `id`.
enum POIDetailActionFocus: Hashable {
    case core(KozmosPOIAction)
    case supplementary(String)
    case host(String)
}

/// Put by the panel on each of its actions: VoiceOver's focus on the action,
/// and each new phase of its wait told to VoiceOver, politely, while
/// VoiceOver is elsewhere (decision 248). On the panel, never inside
/// `POIDetailActionButton`: `ImageRenderer` on iOS draws nothing of a view
/// that carries an `@AccessibilityFocusState` binding.
struct POIDetailWaitAnnouncer: ViewModifier {
    let focus: AccessibilityFocusState<POIDetailActionFocus?>.Binding
    let action: POIDetailActionFocus
    let state: KozmosPOIActionState?

    func body(content: Content) -> some View {
        content
            .accessibilityFocused(focus, equals: action)
            .onChange(of: POIDetailActionButton.wait(of: state)) { new in
                if let announcement = Self.waitAnnouncement(to: new, focused: focus.wrappedValue == action) {
                    Self.post(announcement)
                }
            }
    }

    /// What VoiceOver is told when a waiting action's words change (decision
    /// 248), the first phase's included: the new words, queued behind what
    /// it is saying, as the web's polite status region and Compose's polite
    /// live region say them. Nothing when VoiceOver is on the action, which
    /// reads its own value again (`.updatesFrequently`), so it is not told
    /// twice; and nothing when the wait ends, as on the web.
    static func waitAnnouncement(to new: String?, focused: Bool) -> KozmosPOIWaitAnnouncement? {
        guard let new, !focused else { return nil }
        return KozmosPOIWaitAnnouncement(message: new, queued: true)
    }

    /// Where the announcement goes: VoiceOver, or a test's record of it.
    @MainActor static var post: (KozmosPOIWaitAnnouncement) -> Void = { announcement in
        #if canImport(UIKit)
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

/// What VoiceOver is told as a waiting action's words change (decision 248).
struct KozmosPOIWaitAnnouncement: Equatable {
    let message: String
    /// Behind what VoiceOver is saying, not over it: polite.
    let queued: Bool
}

/// The details header's first row: the name, taking what the quick buttons
/// leave, and the quick buttons at its end, both from its top — as
/// `HStack(alignment: .top, spacing:)` lays them out. Under a grabber
/// (decision 51) it also keeps the buttons out of the grabber's target: where
/// their start edge would come within `reach` of the row's middle, which is
/// under the grabber's centre, the whole row starts `clearance` lower. It
/// measures its buttons, which grow with the text size, rather than counting
/// them: at the largest sizes they reach the circle on wider phones too.
struct POIDetailHeaderRow: Layout {
    var spacing: CGFloat
    var clearance: CGFloat = 0
    var reach: CGFloat = 0

    private func arrange(width proposed: CGFloat?, subviews: Subviews)
        -> (width: CGFloat, name: CGSize, buttons: CGSize, drop: CGFloat) {
        let buttons = subviews[1].sizeThatFits(.unspecified)
        let width: CGFloat
        if let proposed, proposed.isFinite {
            width = proposed
        } else {
            width = subviews[0].sizeThatFits(.unspecified).width + spacing + buttons.width
        }
        let name = subviews[0].sizeThatFits(ProposedViewSize(width: max(0, width - spacing - buttons.width), height: nil))
        let meets = clearance > 0 && buttons.width > 0 && width / 2 - buttons.width < reach
        return (width, name, buttons, meets ? clearance : 0)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let row = arrange(width: proposal.width, subviews: subviews)
        return CGSize(width: row.width, height: row.drop + max(row.name.height, row.buttons.height))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let row = arrange(width: bounds.width, subviews: subviews)
        subviews[0].place(at: CGPoint(x: bounds.minX, y: bounds.minY + row.drop), anchor: .topLeading,
                          proposal: ProposedViewSize(width: max(0, bounds.width - spacing - row.buttons.width), height: nil))
        subviews[1].place(at: CGPoint(x: bounds.maxX, y: bounds.minY + row.drop), anchor: .topTrailing,
                          proposal: .unspecified)
    }
}

/// Panel outline that can drop its bottom corners for sheet presentation.
///
/// `UnevenRoundedRectangle` would express this directly but is iOS 17+, and the
/// package deploys to iOS 16.
struct KozmosPanelShape: InsettableShape {
    var radius: CGFloat
    var roundsBottom: Bool
    var insetAmount: CGFloat = 0

    func inset(by amount: CGFloat) -> KozmosPanelShape {
        var shape = self
        shape.insetAmount += amount
        return shape
    }

    func path(in outer: CGRect) -> Path {
        let rect = outer.insetBy(dx: insetAmount, dy: insetAmount)
        // An inset outline keeps the corners' centres, so its line is as thick
        // round them as down the sides.
        let r = max(0, min(radius - insetAmount, min(rect.width, rect.height) / 2))
        let bottomR = roundsBottom ? r : 0

        var path = Path()
        path.move(to: CGPoint(x: rect.minX, y: rect.minY + r))
        path.addArc(
            center: CGPoint(x: rect.minX + r, y: rect.minY + r),
            radius: r,
            startAngle: .degrees(180),
            endAngle: .degrees(270),
            clockwise: false
        )
        path.addLine(to: CGPoint(x: rect.maxX - r, y: rect.minY))
        path.addArc(
            center: CGPoint(x: rect.maxX - r, y: rect.minY + r),
            radius: r,
            startAngle: .degrees(270),
            endAngle: .degrees(0),
            clockwise: false
        )
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY - bottomR))

        if bottomR > 0 {
            path.addArc(
                center: CGPoint(x: rect.maxX - bottomR, y: rect.maxY - bottomR),
                radius: bottomR,
                startAngle: .degrees(0),
                endAngle: .degrees(90),
                clockwise: false
            )
        }

        path.addLine(to: CGPoint(x: rect.minX + bottomR, y: rect.maxY))

        if bottomR > 0 {
            path.addArc(
                center: CGPoint(x: rect.minX + bottomR, y: rect.maxY - bottomR),
                radius: bottomR,
                startAngle: .degrees(90),
                endAngle: .degrees(180),
                clockwise: false
            )
        }

        path.closeSubpath()
        return path
    }
}

/// Wrapping layout for property/service chips (actions scroll horizontally).
///
/// SwiftUI has no built-in flow container, and these rows must wrap rather than
/// clip when localized labels or Dynamic Type make them wide.
struct FlowLayout: Layout {
    var spacing: CGFloat
    /// Between two rows; `spacing` unless given.
    var lineSpacing: CGFloat
    /// The least from one row's middle to the next's, for a row whose touch
    /// reaches past what it draws.
    var rowPitch: CGFloat

    init(spacing: CGFloat = 8, lineSpacing: CGFloat? = nil, rowPitch: CGFloat = 0) {
        self.spacing = spacing
        self.lineSpacing = lineSpacing ?? spacing
        self.rowPitch = rowPitch
    }

    private func gap(_ row: Row, _ next: Row) -> CGFloat {
        max(lineSpacing, rowPitch - (row.height + next.height) / 2)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let maxWidth = proposal.width ?? .infinity
        let rows = layoutRows(maxWidth: maxWidth, subviews: subviews)
        let height = rows.reduce(into: CGFloat.zero) { total, row in
            total += row.height
        } + zip(rows, rows.dropFirst()).reduce(into: CGFloat.zero) { $0 += gap($1.0, $1.1) }
        let width = rows.map(\.width).max() ?? 0
        return CGSize(width: min(width, maxWidth), height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let rows = layoutRows(maxWidth: bounds.width, subviews: subviews)
        var y = bounds.minY

        for (number, row) in rows.enumerated() {
            var x = bounds.minX
            for index in row.indices {
                let size = subviews[index].sizeThatFits(.init(width: bounds.width, height: nil))
                subviews[index].place(
                    at: CGPoint(x: x, y: y),
                    proposal: ProposedViewSize(size)
                )
                x += size.width + spacing
            }
            if number + 1 < rows.count { y += row.height + gap(row, rows[number + 1]) }
        }
    }

    private struct Row {
        var indices: [Int] = []
        var width: CGFloat = 0
        var height: CGFloat = 0
    }

    private func layoutRows(maxWidth: CGFloat, subviews: Subviews) -> [Row] {
        var rows: [Row] = []
        var current = Row()

        for index in subviews.indices {
            let size = subviews[index].sizeThatFits(.init(width: maxWidth.isFinite ? maxWidth : nil, height: nil))
            let projected = current.indices.isEmpty ? size.width : current.width + spacing + size.width

            if projected > maxWidth, !current.indices.isEmpty {
                rows.append(current)
                current = Row()
                current.indices = [index]
                current.width = size.width
                current.height = size.height
            } else {
                current.indices.append(index)
                current.width = projected
                current.height = max(current.height, size.height)
            }
        }

        if !current.indices.isEmpty { rows.append(current) }
        return rows
    }
}
