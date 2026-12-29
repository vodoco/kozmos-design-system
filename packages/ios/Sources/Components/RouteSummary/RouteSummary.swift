import SwiftUI

public enum KozmosRouteSummaryState {
    case active
    case preview
}

public struct KozmosRouteSummary<TransportModeIcon: View>: View {
    private let etaText: String
    private let distanceText: String?
    private let state: KozmosRouteSummaryState
    /// Nil draws no End.
    private let onEndRoute: (() -> Void)?
    private let onStartNavigation: (() -> Void)?
    private let transportModeIcon: TransportModeIcon
    private let showsTransportModeIcon: Bool
    // The navigation layout, when a destination is given: its name with End
    // beside it, the time, distance and arrival on one row, and the caller's
    // progress below. Mirrors the product prototype's navigation sheet.
    private let destination: String?
    private let durationText: String?
    private let arrivalText: String?
    private let endLabel: String
    private let progress: AnyView?
    /// The journey's actions, laid out in equal columns; nil without any.
    private var actions: AnyView? = nil
    private var locationText: String? = nil
    /// The destination's live status (decision 241, GAP-349), under its name.
    private var destinationStatus: KozmosLiveStatusPresentation? = nil
    /// The estimate layout's words, as React's `endRouteLabel` and
    /// `startNavigationLabel`: End's accessible name and Start's label.
    private var endRouteLabel = "End route"
    private var startNavigationLabel = "Start Navigation"
    private let surface: KozmosSurfaceStyle
    /// Nil follows where the summary is: hosted in the map shell's panel,
    /// standalone elsewhere (decision 43).
    private var presentation: KozmosRoutePresentation? = nil
    private var destinationImage: String? = nil
    @Environment(\.kozmosPanelSurface) private var panelSurface

    /// The estimate layout: the time over the distance, Start while the route
    /// is previewed, and End, an icon in the middle of the card's height,
    /// only with `onEndRoute` and only while the route is active (decision
    /// 314). `endRouteLabel` names
    /// the End icon button and `startNavigationLabel` is Start's label, as
    /// React's props of the same names; both come before the trailing
    /// `transportModeIcon`.
    public init(
        etaText: String,
        distanceText: String,
        state: KozmosRouteSummaryState = .active,
        onEndRoute: (() -> Void)? = nil,
        onStartNavigation: (() -> Void)? = nil,
        surface: KozmosSurfaceStyle = .solid,
        endRouteLabel: String = "End route",
        startNavigationLabel: String = "Start Navigation",
        @ViewBuilder transportModeIcon: () -> TransportModeIcon
    ) {
        self.etaText = etaText
        self.distanceText = distanceText
        self.state = state
        self.onEndRoute = onEndRoute
        self.onStartNavigation = onStartNavigation
        let icon = transportModeIcon()
        self.transportModeIcon = icon
        // An empty slot is no transport mode: the words start the row.
        self.showsTransportModeIcon = !(icon is EmptyView)
        self.endRouteLabel = endRouteLabel
        self.startNavigationLabel = startNavigationLabel
        self.destination = nil
        self.durationText = nil
        self.arrivalText = nil
        self.endLabel = "End"
        self.progress = nil
        self.surface = surface
    }

    /// The navigation layout: the destination's name with End beside it in
    /// the danger outline; `durationText`, `distanceText` and `arrivalText`
    /// on one row; `progress` — a `KozmosRouteProgressRail` in the products —
    /// below, and `actions` after it. In the map shell's panel it is hosted,
    /// with no surface, radius, shadow or padding of its own, and standalone
    /// elsewhere, unless `presentation` says which.
    ///
    /// `actions` are the journey's: Previous and Next in static wayfinding,
    /// Go and Details in the route preview. They are laid out in equal
    /// columns in reading order, as tall as the tallest, and a KozmosButton
    /// there fills its column, its label wrapping. The host owns what they
    /// do, when they are disabled, and announcing the new step.
    ///
    /// Without `onEndRoute` there is no End: the route preview, where
    /// `locationText` is the place's line under the destination, muted. The
    /// preview has no progress: pass `progress: { EmptyView() }`.
    ///
    /// `destinationStatus` is the destination's live status (decision 241,
    /// GAP-349), on the line under its name, before `locationText`: its words
    /// in its emotion, Available green, Busy red, Status unknown orange, and
    /// out of date grey with its time, "Busy · As of 09:36". The place's
    /// `liveStatus`, passed as it is; nil, as once it has expired, draws
    /// nothing. React's prop of the same name.
    public init<Actions: View>(
        destination: String,
        locationText: String? = nil,
        destinationStatus: KozmosLiveStatusPresentation? = nil,
        durationText: String? = nil,
        distanceText: String? = nil,
        arrivalText: String? = nil,
        endLabel: String = "End",
        surface: KozmosSurfaceStyle = .solid,
        presentation: KozmosRoutePresentation? = nil,
        destinationImage: String? = nil,
        onEndRoute: (() -> Void)? = nil,
        @ViewBuilder progress: () -> some View,
        @ViewBuilder actions: () -> Actions = { EmptyView() }
    ) where TransportModeIcon == EmptyView {
        self.etaText = durationText ?? ""
        self.distanceText = distanceText
        self.state = .active
        self.onEndRoute = onEndRoute
        self.onStartNavigation = nil
        self.transportModeIcon = EmptyView()
        self.showsTransportModeIcon = false
        self.destination = destination
        self.durationText = durationText
        self.arrivalText = arrivalText
        self.endLabel = endLabel
        self.progress = AnyView(progress())
        // Laid out here, where the actions' own type is known: an AnyView
        // between them and the layout would hide how many there are.
        self.actions = Actions.self == EmptyView.self ? nil : AnyView(
            KozmosEqualColumnsLayout(spacing: KozmosDimensions.primitivesLayoutSpacing100) { actions() }
                .environment(\.kozmosButtonFillsCell, true)
        )
        self.locationText = locationText
        self.destinationStatus = destinationStatus
        self.surface = surface
        self.presentation = presentation
        self.destinationImage = destinationImage
    }

    public var body: some View {
        if let destination {
            navigation(destination: destination)
        } else {
            summary
        }
    }

    private var resolvedPresentation: KozmosRoutePresentation {
        presentation ?? (panelSurface == nil ? .standalone : .hosted)
    }

    /// On its own the summary is the card, and End is in its corner, level
    /// with the name (decision 313). Hosted, the corner is the host's.
    private var endsInCorner: Bool { onEndRoute != nil && resolvedPresentation == .standalone }

    private func navigation(destination: String) -> some View {
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            HStack(alignment: endsInCorner ? .top : .center, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                if let destinationImage, !destinationImage.isEmpty { KozmosDestinationImage(source: destinationImage) }
                if !(locationText ?? "").isEmpty || destinationStatus?.text != nil {
                    VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing25) {
                        title(destination)
                        if let destinationStatus, destinationStatus.text != nil {
                            KozmosLiveStatusText(status: destinationStatus, step: .small)
                                .fixedSize(horizontal: false, vertical: true)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                        if let locationText, !locationText.isEmpty {
                            // Muted, and on glass the foreground colour (decision 48).
                            Text(locationText)
                                .kozmosFont(.small)
                                .kozmosMutedText()
                                .fixedSize(horizontal: false, vertical: true)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                    }
                } else {
                    title(destination)
                }
                if let onEndRoute {
                    let end = KozmosButton(endLabel, variant: .outline, emotion: .danger, size: .sm, action: onEndRoute)
                    if endsInCorner { end.kozmosCornerButton(beside: .compactInstruction) } else { end }
                }
            }
            if [durationText, distanceText, arrivalText].contains(where: { !($0 ?? "").isEmpty }) {
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .firstTextBaseline, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                        navigationMetrics
                        if let arrivalText, !arrivalText.isEmpty {
                            Spacer(minLength: KozmosDimensions.primitivesLayoutSpacing150)
                            Text(arrivalText).kozmosFont(.route).fixedSize()
                        }
                    }
                    VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                        navigationMetrics
                        if let arrivalText, !arrivalText.isEmpty { Text(arrivalText).kozmosFont(.route) }
                    }
                }
                .foregroundColor(KozmosInk.default)
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityElement(children: .combine)
            }
            if let progress {
                progress
            }
            if let actions {
                actions
            }
        }
        .modifier(KozmosRoutePanelSurface(presentation: resolvedPresentation, surface: surface, cornerButton: endsInCorner))
    }

    private func title(_ destination: String) -> some View {
        Text(destination)
            .kozmosFont(.compactInstruction, weight: .semibold)
            .foregroundColor(KozmosInk.default)
            .fixedSize(horizontal: false, vertical: true)
            .kozmosCornerTitle(.compactInstruction, level: endsInCorner)
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityAddTraits(.isHeader)
    }

    @ViewBuilder private var navigationMetrics: some View {
        if let durationText, !durationText.isEmpty {
            Text(durationText).kozmosFont(.route, weight: .semibold)
                .foregroundColor(KozmosInk.default)
        }
        if let distanceText, !distanceText.isEmpty {
            Text(distanceText).kozmosFont(.route).foregroundColor(KozmosInk.default)
        }
    }

    /// The estimate's End is drawn: the card is then one row, its button in
    /// the middle of its height and as far from the top and the foot as from
    /// the side (decision 314).
    private var endsInRow: Bool { state == .active && onEndRoute != nil }
    /// The transport mode's circle, and End's square.
    private static var markSide: CGFloat { 40 }
    private static var endSide: CGFloat { 48 }

    /// From the card's line to what the row starts with: the words 16; the
    /// circle as far from the side as from the top, 12.
    private var rowStart: CGFloat {
        showsTransportModeIcon ? KozmosCorner.gap + (Self.endSide - Self.markSide) / 2 : KozmosCorner.inset
    }

    private var summary: some View {
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing200) {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                if showsTransportModeIcon {
                    transportModeIcon
                        .frame(width: Self.markSide, height: Self.markSide)
                        // A theme-coloured icon on its quiet tint: theme 600
                        // for both, as React's (decision 59).
                        .foregroundColor(KozmosColors.primitivesColorsTheme600)
                        .background(KozmosColors.primitivesColorsTheme600.opacity(0.12))
                        .clipShape(Circle())
                        // The words beside it carry the meaning.
                        .accessibilityHidden(true)
                }

                // Beside End the two lines are as tall as it is, 48.
                VStack(alignment: .leading, spacing: endsInRow ? 0 : KozmosDimensions.primitivesLayoutSpacing25) {
                    Text(etaText)
                        .kozmosFont(.title, weight: .bold)
                        .foregroundColor(KozmosInk.default)

                    // Muted, and on glass the foreground colour (decision
                    // 48): the card's surface says which.
                    Text(distanceText ?? "")
                        .kozmosFont(.small, weight: .medium)
                        .kozmosMutedText()
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                if endsInRow, let onEndRoute {
                    // Pointr's x-close at 20, as the web's (decision 253).
                    KozmosIconButton(closeMarkSize: 20, variant: .destructive, size: .lg, action: onEndRoute)
                        .followingCardCorner()
                        .accessibilityLabel(endRouteLabel)
                }
            }

            if state == .preview, let onStartNavigation {
                KozmosButton(startNavigationLabel, size: .lg, fillsWidth: true, leadingIconName: "navigation-pointer-01", action: onStartNavigation)
                    .labelled(.body, weight: .semibold)
            }
        }
        .padding(.leading, endsInRow ? rowStart - KozmosCorner.gap : 0)
        .padding(endsInRow ? KozmosCorner.edge + KozmosCorner.gap : KozmosDimensions.primitivesLayoutSpacing200)
        .kozmosSurface(RoundedRectangle(cornerRadius: KozmosCorner.card, style: .continuous), style: surface)
        .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
    }
}

public extension KozmosRouteSummary where TransportModeIcon == EmptyView {
    /// The estimate layout with no transport mode; `onEndRoute`,
    /// `endRouteLabel` and `startNavigationLabel` as in the init that takes
    /// one.
    init(
        etaText: String,
        distanceText: String,
        state: KozmosRouteSummaryState = .active,
        onEndRoute: (() -> Void)? = nil,
        onStartNavigation: (() -> Void)? = nil,
        surface: KozmosSurfaceStyle = .solid,
        endRouteLabel: String = "End route",
        startNavigationLabel: String = "Start Navigation"
    ) {
        self.etaText = etaText
        self.distanceText = distanceText
        self.state = state
        self.onEndRoute = onEndRoute
        self.onStartNavigation = onStartNavigation
        self.transportModeIcon = EmptyView()
        self.showsTransportModeIcon = false
        self.endRouteLabel = endRouteLabel
        self.startNavigationLabel = startNavigationLabel
        self.destination = nil
        self.durationText = nil
        self.arrivalText = nil
        self.endLabel = "End"
        self.progress = nil
        self.surface = surface
    }
}
