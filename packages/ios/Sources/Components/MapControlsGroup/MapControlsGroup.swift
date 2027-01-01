import SwiftUI

public struct KozmosMapControlsGroup: View {
    /// The SDK's 48 square (decision 40), the width the group reports. 44
    /// stays the floor of every target; this is above it.
    private static let controlSize: CGFloat = KozmosDimensions.primitivesLayoutSizing600

    /// A map control's mark, 24 in its 48, as the web's.
    private static let glyphSize: CGFloat = KozmosDimensions.primitivesLayoutSizing300

    @Environment(\.kozmosAnalytics) private var trackEvent
    @KozmosGenericClick private var tellClick

    /// One box for every mark the location control can draw, so a labelled
    /// control's text does not move when the pointer changes its shape. Scaled
    /// with the type, as an app's own symbol in it is.
    @ScaledMetric(relativeTo: .body) private var markSize: CGFloat = KozmosDimensions.primitivesLayoutSizing300

    private let compassBearing: Double
    private let onZoomIn: (() -> Void)?
    private let onZoomOut: (() -> Void)?
    private let onCompassReset: (() -> Void)?
    private let onMyLocation: (() -> Void)?
    let zoomInLabel: String
    let zoomOutLabel: String
    let compassResetLabel: String
    private let locationState: KozmosUserLocationState
    private let locationIcons: [KozmosUserLocationState: Image]
    private let locationPresentation: KozmosMapControlButtonPresentation
    private let locationLabel: String
    private let locationStateLabel: String?
    private let locationHeadingDescription: String
    private let locationHeadingPausedDescription: String
    private let locationRevealOnChange: Bool
    private let locationLabelPlacement: KozmosMapControlButtonLabelPlacement
    private let onStepFreeChange: ((Bool) -> Void)?
    private let stepFree: Bool
    private let stepFreeLabel: String
    private let stepFreeOnLabel: String
    private let stepFreeOffLabel: String
    private let stepFreeIcon: Image?
    private let label: String

    /// - Parameters:
    ///   - zoomInLabel: What each control is called, for a visitor who cannot
    ///     see it. Hard-coded English until row 67: a German or Japanese device
    ///     announced "Zoom in" whatever else the product had translated. The
    ///     defaults stay English because a design system has no locale of its
    ///     own — the product has one, and now has somewhere to put it.
    ///   - locationState: The mode the location control shows (row 77): a mark
    ///     for each, pressed only while the map follows the visitor, and the
    ///     system's arc while it is locating. Pair it with a localized
    ///     `locationStateLabel` — the mark alone tells a screen reader nothing.
    ///   - locationStateLabel: The state the control shows under its name: "Off",
    ///     "On". The SDK reads heading "On", as it reads following (decision
    ///     40). With no position (`.unavailable`, `.permissionDenied`) the
    ///     control draws this alone, on one line — the SDK's "No Location" —
    ///     and its name still starts what VoiceOver hears.
    ///   - locationHeadingDescription: What heading adds to the name for
    ///     VoiceOver, after the words it shows: heading reads "On" as following
    ///     does, and only its mark tells the two apart on screen. The product
    ///     translates it.
    ///   - locationHeadingPausedDescription: What a paused heading adds to the
    ///     name for VoiceOver, after the words it shows: `.headingPaused` reads
    ///     "Off", as off does, and the next press brings the turning map back
    ///     (decision 45). The product translates it.
    ///   - locationIcons: The mark for any mode, in place of the group's own.
    ///     Pass the modes you have artwork for; the others keep the group's
    ///     marks. Drawn in the control's colour.
    ///   - locationRevealOnChange: Let the location control widen to say its
    ///     new mode for a moment, then collapse — `KozmosMapControlButton`'s
    ///     `revealOnChange`, which widens when the control's pressed state or
    ///     its state words change. It widens from off to following and from
    ///     heading to off, but not from following to heading: the words stay
    ///     "On" and the control stays pressed, so only its mark changes
    ///     (decision 135, GAP-117); a product that wants that change said shows
    ///     a toast. With `locationLabelPlacement: .stacked` this is how the
    ///     SDK's control reads: icon-only over the map, "Focus / On" for a
    ///     moment. Both are off by default, so a product that relies on a fixed
    ///     presentation sees nothing move.
    ///   - onStepFreeChange: While a route is shown, a step-free toggle takes
    ///     the location control's place: passing this draws it, and the
    ///     location control is not drawn. Called with the setting the visitor
    ///     asked for. Pass it only while the route is shown (Olcay, 2026-09-27).
    ///     It follows the location control's presentation, reveal and label
    ///     placement, so the corner reads the same either way.
    ///   - stepFree: Whether the route is step-free now. Set it once the route
    ///     it describes is the one on the map — a control that says "On" over a
    ///     route with stairs is worse than one that is a moment late.
    ///   - label: The group's name, "Map controls" by default, as React's
    ///     `label` names its `role="group"` (decision 271): the controls are
    ///     one container of that name.
    public init(
        compassBearing: Double = 0,
        onZoomIn: (() -> Void)? = nil,
        onZoomOut: (() -> Void)? = nil,
        onCompassReset: (() -> Void)? = nil,
        onMyLocation: (() -> Void)? = nil,
        zoomInLabel: String = "Zoom in",
        zoomOutLabel: String = "Zoom out",
        compassResetLabel: String = "Reset bearing",
        locationState: KozmosUserLocationState = .off,
        locationIcons: [KozmosUserLocationState: Image] = [:],
        locationPresentation: KozmosMapControlButtonPresentation = .iconOnly,
        locationLabel: String = "Locate me",
        locationStateLabel: String? = nil,
        locationHeadingDescription: String = "map turns with you",
        locationHeadingPausedDescription: String = "press to turn the map with you again",
        locationRevealOnChange: Bool = false,
        locationLabelPlacement: KozmosMapControlButtonLabelPlacement = .inline,
        onStepFreeChange: ((Bool) -> Void)? = nil,
        stepFree: Bool = false,
        stepFreeLabel: String = "Step-free",
        stepFreeOnLabel: String = "On",
        stepFreeOffLabel: String = "Off",
        stepFreeIcon: Image? = nil,
        label: String = "Map controls"
    ) {
        self.compassBearing = compassBearing
        self.onZoomIn = onZoomIn
        self.onZoomOut = onZoomOut
        self.onCompassReset = onCompassReset
        self.onMyLocation = onMyLocation
        self.zoomInLabel = zoomInLabel
        self.zoomOutLabel = zoomOutLabel
        self.compassResetLabel = compassResetLabel
        self.locationState = locationState
        self.locationIcons = locationIcons
        self.locationPresentation = locationPresentation
        self.locationLabel = locationLabel
        self.locationStateLabel = locationStateLabel
        self.locationHeadingDescription = locationHeadingDescription
        self.locationHeadingPausedDescription = locationHeadingPausedDescription
        self.locationRevealOnChange = locationRevealOnChange
        self.locationLabelPlacement = locationLabelPlacement
        self.onStepFreeChange = onStepFreeChange
        self.stepFree = stepFree
        self.stepFreeLabel = stepFreeLabel
        self.stepFreeOnLabel = stepFreeOnLabel
        self.stepFreeOffLabel = stepFreeOffLabel
        self.stepFreeIcon = stepFreeIcon
        self.label = label
    }

    public var body: some View {
        // A control with words is wider than the others: they all end at the
        // group's end, on the map's edge.
        VStack(alignment: .trailing, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            // Zoom: one surface, its two controls its segments — the map
            // controls' surface, corner and shadows, and no edge round it. A
            // control with nothing to call is not drawn, as on the web.
            if onZoomIn != nil || onZoomOut != nil {
                VStack(spacing: 0) {
                    if let onZoomIn {
                        controlButton(
                            mark: "plus",
                            accessibilityLabel: zoomInLabel,
                            eventName: "zoom_in",
                            action: onZoomIn
                        )
                    }

                    // A `Divider` here would stretch the whole group across the
                    // map: it is horizontally greedy, and nothing else in the
                    // stack constrains the width. The hairline is the container
                    // edge's role, as React's and Compose's are.
                    if onZoomIn != nil, onZoomOut != nil {
                        Rectangle()
                            .fill(KozmosColors.semanticsBorderSubtle)
                            .frame(width: Self.controlSize, height: 1)
                    }

                    if let onZoomOut {
                        controlButton(
                            mark: "minus",
                            accessibilityLabel: zoomOutLabel,
                            eventName: "zoom_out",
                            action: onZoomOut
                        )
                    }
                }
                .background(surfaceColor)
                .clipShape(controlShape)
                .kozmosElevation(KozmosShadows.semanticsElevationMapControl, in: controlShape, fill: surfaceColor)
            }

            if let onCompassReset {
                controlButton(
                    mark: "compass-01",
                    accessibilityLabel: compassResetLabel,
                    eventName: "compass_reset",
                    action: onCompassReset
                )
                .rotationEffect(.degrees(compassBearing))
                // The map's bearing, the same in every language, as Compose's
                // rotate() is: right to left, SwiftUI turns a rotation the
                // other way, and the compass turned against the map.
                .environment(\.layoutDirection, .leftToRight)
                .background(surfaceColor)
                .clipShape(controlShape)
                .kozmosElevation(KozmosShadows.semanticsElevationMapControl, in: controlShape, fill: surfaceColor)
            }

            if let control = modeControl {
                KozmosMapControlButton(
                    label: control.label,
                    stateLabel: control.stateLabel,
                    stateDescription: control.stateDescription,
                    showsLabel: control.showsLabel,
                    presentation: control.presentation,
                    labelPlacement: control.labelPlacement,
                    revealOnChange: control.revealOnChange,
                    pressed: control.pressed,
                    isLoading: control.isLoading
                ) {
                    trackEvent(
                        KozmosAnalyticsEvent(
                            eventName: control.eventName,
                            component: "MapControlsGroup",
                            properties: control.eventProperties
                        )
                    )
                    control.action()
                } icon: {
                    modeMark(control.icon)
                }
                // Step-free arriving in the location control's place is a new
                // control, not the old one changing state, so it never reveals
                // on arrival — as on Compose, where the two are separate calls.
                .id(control.kind)
            }
        }
        // One group named by `label`, as React's `role="group"` is
        // (decision 271).
        .kozmosNamedRegion(label)
    }

    /// The page's own surface, opaque, as the SDK's is. It was 88% of it.
    private var surfaceColor: Color {
        KozmosColors.primitivesColorsBackground0
    }

    /// The Control corner, the SDK's 16. The zoom pair and the compass wore
    /// the Container's 20.
    private var controlShape: RoundedRectangle {
        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
    }

    /// Kozmos's own mark, or the app's image in the same box. Kozmos's grows
    /// with the text size to 32, 8 clear at each side of the control.
    @ViewBuilder
    private func modeMark(_ mark: ModeControl.Mark) -> some View {
        let side = min(markSize, 32)
        switch mark {
        case .given(let image):
            image.frame(width: markSize, height: markSize)
        case .named(let name):
            KozmosPartMark(name, size: side)
        case .part(let component):
            KozmosPartMark(part: component, size: side)
        case .following, .heading:
            // A pointer the size of the others', on a canvas half as wide
            // again for the tint behind it: past its box on every side, as on
            // the web, where it is drawn over the control's padding.
            (mark == .following ? KozmosLayeredGlyph.locationFollowing : .locationHeading)
                .painted(size: side * 1.5)
                .frame(width: side, height: side)
        }
    }

    private func controlButton(
        mark: String,
        accessibilityLabel: String,
        eventName: String,
        action: (() -> Void)?
    ) -> some View {
        Button {
            tellClick("ghost")
            trackEvent(KozmosAnalyticsEvent(eventName: eventName, component: "MapControlsGroup"))
            action?()
        } label: {
            KozmosPartMark(mark, size: Self.glyphSize)
                .frame(width: Self.controlSize, height: Self.controlSize)
                .kozmosInk(KozmosInk.default)
                .contentShape(Rectangle())
        }
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
        .accessibilityLabel(accessibilityLabel)
    }
}

extension KozmosMapControlsGroup {
    /// The toggle at the foot of the group, decided before any of it is drawn.
    ///
    /// Kept apart from the view, as `KozmosMapControlButtonAppearance` is,
    /// because this is what row 77 changed and it can be tested without
    /// rendering: which control stands there — step-free while a route is
    /// shown, the location control otherwise — what it is called, which mark
    /// it draws, and whether it reads as on.
    struct ModeControl {
        enum Kind: Hashable {
            case location
            case stepFree
        }

        /// What the control draws: the app's own image, or Kozmos's mark, an
        /// icon by its name or by its export's, or one of the two pointers
        /// with a tint behind them.
        enum Mark: Equatable {
            case given(Image)
            case named(String)
            case part(String)
            case following
            case heading
        }

        let kind: Kind
        let label: String
        let stateLabel: String?
        /// What heading adds to the name for VoiceOver; nil otherwise.
        let stateDescription: String?
        /// Off with no position: the SDK's "No Location" reads alone.
        let showsLabel: Bool
        let icon: Mark
        let pressed: Bool
        let isLoading: Bool
        let presentation: KozmosMapControlButtonPresentation
        let labelPlacement: KozmosMapControlButtonLabelPlacement
        let revealOnChange: Bool
        let eventName: String
        let eventProperties: [String: Any]?
        let action: () -> Void
    }

    /// The location control's mark for each mode, the ones React's group
    /// draws, from the Location Tracking Buttons revamp (Figma
    /// `ce7phRJR1sCkH6zT8EMH8I`, `1:237`):
    ///
    /// - the outline pointer while the map is not following: off, and stale,
    ///   whose last-known fix is not following anything. Locating keeps it
    ///   too, under the button's spinner;
    /// - the solid pointer in a ring of its own tint while the map follows;
    /// - the solid pointer, upright under a turning arc, while the map turns
    ///   with the visitor, and the upright outline while heading is paused,
    ///   the revamp's rotational Off (decision 45);
    /// - the pointer struck through when there is no position to show.
    static func locationMark(for state: KozmosUserLocationState) -> ModeControl.Mark {
        switch state {
        case .off, .locating, .stale: return .named("navigation-pointer-01")
        case .following: return .following
        case .heading: return .heading
        case .headingPaused: return .part("NavigationPointer02")
        case .permissionDenied, .unavailable: return .part("NavigationPointerOff01")
        }
    }

    /// The wheelchair `KozmosRouteOptionCard` draws for a step-free route.
    static let stepFreeMark = ModeControl.Mark.named("accessibility")

    var modeControl: ModeControl? {
        if let onStepFreeChange {
            let stepFree = stepFree
            return ModeControl(
                kind: .stepFree,
                label: stepFreeLabel,
                stateLabel: stepFree ? stepFreeOnLabel : stepFreeOffLabel,
                stateDescription: nil,
                showsLabel: true,
                icon: stepFreeIcon.map(ModeControl.Mark.given) ?? Self.stepFreeMark,
                pressed: stepFree,
                isLoading: false,
                presentation: locationPresentation,
                labelPlacement: locationLabelPlacement,
                revealOnChange: locationRevealOnChange,
                eventName: "step_free_toggled",
                eventProperties: ["stepFree": !stepFree],
                action: { onStepFreeChange(!stepFree) }
            )
        }

        guard let onMyLocation else { return nil }
        return ModeControl(
            kind: .location,
            label: locationLabel,
            stateLabel: locationStateLabel,
            // Heading reads "On", as following does and as the SDK's control
            // does (decision 40); its mark tells them apart on screen, and
            // this after the words tells VoiceOver. A paused heading reads
            // "Off", as off does, and says the next press brings it back
            // (decision 45).
            stateDescription: locationState == .heading
                ? locationHeadingDescription
                : locationState == .headingPaused ? locationHeadingPausedDescription : nil,
            // With no position the SDK reads "No Location" alone, on one line.
            showsLabel: !(locationState == .unavailable || locationState == .permissionDenied),
            icon: locationIcons[locationState].map(ModeControl.Mark.given) ?? Self.locationMark(for: locationState),
            // It was pressed whatever the state until row 77, so a map that was
            // not following at all drew a control that said it was.
            pressed: locationState == .following || locationState == .heading,
            isLoading: locationState == .locating,
            presentation: locationPresentation,
            labelPlacement: locationLabelPlacement,
            revealOnChange: locationRevealOnChange,
            eventName: "my_location_triggered",
            eventProperties: nil,
            action: onMyLocation
        )
    }
}
