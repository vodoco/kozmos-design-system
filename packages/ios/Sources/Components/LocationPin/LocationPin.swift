import SwiftUI

/// Where the marker's `externalLabel` sits relative to the marker.
public enum KozmosLocationPinLabelPlacement: String, CaseIterable, Sendable {
    case top
    case right
    case bottom
    case left
}

/// A point of a route (decision 350), marked as the web's list of its points
/// marks it. Its label says which it is in words.
public enum KozmosLocationPinRoute: String, CaseIterable, Sendable {
    /// Where it starts: a ring in the theme's colour.
    case start
    /// A stop on its way: a smaller ring, grey.
    case stop
    /// Where it ends: a pin in the theme's colour.
    case end
}

/// What a marker that isn't a search result says of its place (decision 280,
/// GAP-240), such as a beacon's. Its label says it in words.
public enum KozmosLocationPinStatus: String, CaseIterable, Sendable {
    /// Passed over: a skip.
    case neutral
    /// Done, and good: a check.
    case success
    /// Done and not kept yet, such as installed but not saved: a cloud struck
    /// through.
    case alert
    /// Something is wrong with it: a struck circle.
    case danger

    private var emotion: KozmosEmotion {
        switch self {
        case .neutral: return .neutral
        case .success: return .success
        case .alert: return .alert
        case .danger: return .danger
        }
    }

    var surface: Color { emotion.surface }

    /// The emotion's text on its surface, or the surface's own ink where the
    /// text is too pale on it, as the web's.
    var ink: Color {
        switch self {
        case .success, .danger: return emotion.text
        case .neutral, .alert: return emotion.onSurface
        }
    }

    func glyph(size: CGFloat) -> KozmosPartMark {
        switch self {
        case .neutral: return KozmosPartMark(part: "SkipForward", size: size)
        case .success: return KozmosPartMark("check", size: size)
        case .alert: return KozmosPartMark(part: "CloudOff", size: size)
        case .danger: return KozmosPartMark(part: "SlashCircle01", size: size)
        }
    }
}

/// A map marker for a result or a place: the SDK's map result markers
/// (decisions 79–81, GAP-120), a thing with a state, and a point of a route.
///
/// It draws one of five markers:
///
/// - **Result**, the default: a 32pt pill, at least 32 wide, with the result's
///   `number` 8 in from each side, or an 8pt dot with no number, and a 12 × 7
///   pointer whose tip is 6 below the pill. At rest it is background/0 inside
///   a theme-600 border with the number in theme 600; `selected` fills it with
///   theme 600 and draws the number in foreground/1000. It fills; it does not
///   grow.
/// - **Featured** (`featured`): the place's logo, `markerContent`, scaled to
///   fit inside a 44pt tile (52 selected) with a 3pt foreground/0 rim, over a
///   6pt dot 4 below. No number, no accent colour; with no logo the tile is
///   empty.
/// - **Place** (`place`): a place on its own, its details open — a 40pt green
///   teardrop (emotional success 800) with a background/0 disc, over a 6pt dot
///   6 below. It is the only marker shown, and it wins over `featured` and
///   `number`; `selected` changes nothing.
/// - **Status** (`status`): a thing with a state, such as a beacon that is
///   installed or not heard — a disc of 28 in the state's tone with a glyph of
///   16, in a ring of 2 of surface/0, its centre the point. `selected`, it is
///   the numbered pin, with a dot where it has no number. `place` wins over it.
/// - **Route** (`route`): a point of a route, with no letter and no number — a
///   ring of 20 in theme 500 where it starts, a grey one of 16 at a stop, each
///   with its centre on the point, and a pin of 32 in theme 500 whose tip is on
///   it where it ends, all in a rim of 2 of surface/0. `selected`, it is the
///   numbered pin, and `place` wins over it, as over a state.
///
/// Each but the state's disc casts the md shadow (`semanticsElevationFloating`) from
/// its body — the pill and its pointer, the tile, the teardrop, the route's
/// mark — and never from its dot.
///
/// **Production markers come from the map style.** In a product the map
/// draws these markers itself, from the map style's sprite sheet, and a
/// featured tile with its logo from a featured sprite Pointr's back end
/// generates. Kozmos draws the same markers for prototypes and boards.
///
/// **Placing it.** The marker's anchor, the point it marks, is the pointer's
/// tip on a result, the dot's centre on a featured tile or a place, a state's
/// disc's own centre, and a route's ring's centre or its pin's tip. The
/// marker lays itself out with that anchor at the centre of its frame
/// (`KozmosLocationPin.anchor`), so an annotation view that centres its
/// content on a coordinate needs no offset. In a map canvas of your own, place
/// it with `.kozmosLocationPinAt(point)`, which puts the anchor on the map's
/// point in either direction: `.position(point)` measures from the leading
/// edge, so in right-to-left it lands on the mirrored point, where a map's
/// points don't mirror. The frame is taller than what is drawn: the space
/// below the anchor balances the body above it.
/// `externalLabel` is drawn outside the frame and never moves the anchor.
///
/// **Naming it.** `label` is the marker's whole spoken name, as the product
/// writes it, its number included ("Result 3, Burger King"), and is never
/// drawn. Kozmos adds nothing to it but `featuredLabel` on a featured tile.
/// The words drawn beside the marker are `externalLabel`, at
/// `labelPlacement`.
///
/// **Pressing it.** It is a button when it has an action — `onSelect` or
/// `onOpen` — and an image otherwise. Its target is at least 44pt square,
/// centred on the body. A tap selects (`onSelect`). With `onOpen`, a second
/// tap within the double-tap time opens the place's details instead of
/// selecting again (decision 71), as a result card's does
/// (`KozmosDoubleTapGate`), and VoiceOver offers an action named `openLabel`
/// that opens them; VoiceOver's own double tap is one activation, which
/// selects. A disabled marker is drawn in grey and takes no touch; with an
/// action, VoiceOver hears it as a dimmed button.
public struct KozmosLocationPin: View {
    /// The point of the marker's frame that its anchor — the pointer's tip,
    /// or the dot's or the disc's centre — sits on: the centre.
    /// `.kozmosLocationPinAt(point)` puts the anchor on `point`.
    public static let anchor: UnitPoint = .center

    private let label: String?
    private let number: Int?
    private let externalLabel: String?
    private let labelPlacement: KozmosLocationPinLabelPlacement
    private let selected: Bool
    private let featured: Bool
    private let place: Bool
    private let isDisabled: Bool
    private let onSelect: (() -> Void)?
    /// Said after the label on a featured tile (decision 67). Pass it
    /// translated.
    private let featuredLabel: String
    /// The featured tile's logo (decision 68), normally a resizable image. It
    /// is scaled to fit inside the rim, never cropped, and clipped to the
    /// rim's inner corners. A word or a template image takes foreground/0.
    /// Ignored on a result and a place.
    private let markerContent: AnyView?
    /// The state of a thing that isn't a result, and what is drawn in place of
    /// its tone's glyph.
    private let status: KozmosLocationPinStatus?
    private let icon: AnyView?
    /// The point of a route it marks.
    private let route: KozmosLocationPinRoute?
    /// Opens the place's details: the second of two quick taps on the marker
    /// (decision 71), and VoiceOver's `openLabel` action.
    let onOpen: (() -> Void)?
    /// What VoiceOver calls the action that opens the place's details, as the
    /// result card calls its own.
    let openLabel: String
    /// Tells the second of two quick taps from a new one.
    @State private var doubleTap = KozmosDoubleTapGate()
    @State private var touchClock = KozmosTouchClock()
    /// The product's analytics: the same events React's pin sends.
    @Environment(\.kozmosAnalytics) private var trackEvent

    /// - Parameters:
    ///   - label: What VoiceOver calls the marker: its whole name, as the
    ///     product writes it, number included ("Result 3, Burger King").
    ///     Never drawn.
    ///   - number: The result's number, as its card's number tab shows it.
    ///     Without one a result draws a dot. Not spoken: put it in `label`.
    ///   - externalLabel: Words drawn beside the marker, at `labelPlacement`,
    ///     4pt from it. Not spoken: `label` names the marker.
    ///   - selected: Fills a result and grows a featured tile to 52.
    ///   - featured: Draws the featured tile, with `markerContent` as its logo.
    ///   - place: Draws the place's green pin, over `featured` and `number`.
    ///   - featuredLabel: Said after `label` on a featured tile; "Featured"
    ///     until the product passes its own words.
    ///   - markerContent: The featured tile's logo.
    ///   - onOpen: Opens the place's details, on a double tap or VoiceOver's
    ///     `openLabel` action. Without it every tap selects.
    ///   - openLabel: The name of VoiceOver's action that calls `onOpen`.
    public init(
        label: String? = nil,
        number: Int? = nil,
        externalLabel: String? = nil,
        labelPlacement: KozmosLocationPinLabelPlacement = .bottom,
        selected: Bool = false,
        featured: Bool = false,
        place: Bool = false,
        isDisabled: Bool = false,
        onSelect: (() -> Void)? = nil,
        featuredLabel: String = "Featured",
        markerContent: AnyView? = nil,
        onOpen: (() -> Void)? = nil,
        openLabel: String = "Open details"
    ) {
        self.label = label
        self.number = number
        self.externalLabel = externalLabel
        self.labelPlacement = labelPlacement
        self.selected = selected
        self.featured = featured
        self.place = place
        self.isDisabled = isDisabled
        self.onSelect = onSelect
        self.featuredLabel = featuredLabel
        self.markerContent = markerContent
        self.status = nil
        self.icon = nil
        self.route = nil
        self.onOpen = onOpen
        self.openLabel = openLabel
    }

    /// A thing with a state, in place of a result: `status` is drawn as a disc
    /// in its tone. A tone and a glyph say nothing to somebody who can't see
    /// them, so this form doesn't compile without a `label`.
    ///
    /// - Parameters:
    ///   - label: What VoiceOver calls the marker, which must say its state in
    ///     words: "Beacon 12, installed". Never drawn.
    ///   - status: The state's tone and its glyph.
    ///   - number: Drawn while it is `selected`, when it is the numbered pin.
    ///   - place: Draws the place's green pin, over `status`.
    ///
    /// The rest are as on any pin.
    public init(
        label: String,
        status: KozmosLocationPinStatus,
        number: Int? = nil,
        externalLabel: String? = nil,
        labelPlacement: KozmosLocationPinLabelPlacement = .bottom,
        selected: Bool = false,
        place: Bool = false,
        isDisabled: Bool = false,
        onSelect: (() -> Void)? = nil,
        onOpen: (() -> Void)? = nil,
        openLabel: String = "Open details"
    ) {
        self.init(label: label, status: status, drawing: nil, route: nil, number: number, externalLabel: externalLabel,
                  labelPlacement: labelPlacement, selected: selected, place: place, isDisabled: isDisabled,
                  onSelect: onSelect, onOpen: onOpen, openLabel: openLabel)
    }

    /// A thing with a state the four glyphs don't tell apart: `icon` is drawn
    /// in place of the tone's, at 16 and in its ink. Give it a `KozmosIcon`, or
    /// an image that is resizable.
    public init<Icon: View>(
        label: String,
        status: KozmosLocationPinStatus,
        number: Int? = nil,
        externalLabel: String? = nil,
        labelPlacement: KozmosLocationPinLabelPlacement = .bottom,
        selected: Bool = false,
        place: Bool = false,
        isDisabled: Bool = false,
        onSelect: (() -> Void)? = nil,
        onOpen: (() -> Void)? = nil,
        openLabel: String = "Open details",
        @ViewBuilder icon: () -> Icon
    ) {
        self.init(label: label, status: status, drawing: AnyView(icon()), route: nil, number: number, externalLabel: externalLabel,
                  labelPlacement: labelPlacement, selected: selected, place: place, isDisabled: isDisabled,
                  onSelect: onSelect, onOpen: onOpen, openLabel: openLabel)
    }

    /// A point of a route (decision 350), in the mark the list of its points
    /// gives it. A ring says nothing to somebody who can't see it, so this form
    /// doesn't compile without a `label`.
    ///
    /// - Parameters:
    ///   - label: What VoiceOver calls the marker, which must say which point
    ///     it is and where: "Start, Door 6". Never drawn.
    ///   - route: Where the route starts, a stop on its way, or its end.
    ///   - number: Drawn while it is `selected`, when it is the numbered pin.
    ///   - place: Draws the place's green pin, over `route`.
    ///
    /// The rest are as on any pin. Draw the route's line yourself, under it.
    public init(
        label: String,
        route: KozmosLocationPinRoute,
        number: Int? = nil,
        externalLabel: String? = nil,
        labelPlacement: KozmosLocationPinLabelPlacement = .bottom,
        selected: Bool = false,
        place: Bool = false,
        isDisabled: Bool = false,
        onSelect: (() -> Void)? = nil,
        onOpen: (() -> Void)? = nil,
        openLabel: String = "Open details"
    ) {
        self.init(label: label, status: nil, drawing: nil, route: route, number: number, externalLabel: externalLabel,
                  labelPlacement: labelPlacement, selected: selected, place: place, isDisabled: isDisabled,
                  onSelect: onSelect, onOpen: onOpen, openLabel: openLabel)
    }

    private init(
        label: String, status: KozmosLocationPinStatus?, drawing icon: AnyView?, route: KozmosLocationPinRoute?,
        number: Int?, externalLabel: String?, labelPlacement: KozmosLocationPinLabelPlacement,
        selected: Bool, place: Bool, isDisabled: Bool, onSelect: (() -> Void)?, onOpen: (() -> Void)?, openLabel: String
    ) {
        self.label = label
        self.number = number
        self.externalLabel = externalLabel
        self.labelPlacement = labelPlacement
        self.selected = selected
        self.featured = false
        self.place = place
        self.isDisabled = isDisabled
        self.onSelect = onSelect
        self.featuredLabel = ""
        self.markerContent = nil
        self.status = status
        self.icon = icon
        self.route = route
        self.onOpen = onOpen
        self.openLabel = openLabel
    }

    /// Which of the five markers is drawn. A place wins over the rest, and a
    /// route's point and a state, until it is chosen, over a number.
    enum Kind: Equatable {
        case result
        case featured
        case place
        case status
        case route
    }

    var kind: Kind {
        if place { return .place }
        if route != nil { return selected ? .result : .route }
        if status != nil { return selected ? .result : .status }
        return featured ? .featured : .result
    }

    /// What VoiceOver says (Olcay, 15 Oct 2026): `label`, the product's whole
    /// name for the marker, with nothing added, except on a featured tile,
    /// which adds the product's word for Featured (decision 67). A place says
    /// its label alone.
    var accessibilityDescription: String {
        switch kind {
        case .result, .place, .status, .route:
            return label ?? ""
        case .featured:
            return [label, featuredLabel].compactMap { $0 }.joined(separator: ", ")
        }
    }

    /// Whether the marker has something to do when pressed.
    private var hasAction: Bool { onSelect != nil || onOpen != nil }

    /// Whether a tap or VoiceOver can press the marker now.
    private var pressable: Bool { !isDisabled && hasAction }

    /// A button when it has an action, disabled or not (a disabled one is
    /// dimmed, below), otherwise an image; selected when selected, and a
    /// place always (its details are open).
    private var accessibilityTraits: AccessibilityTraits {
        let role: AccessibilityTraits = hasAction ? .isButton : .isImage
        return selected || place ? [role, .isSelected] : role
    }

    public var body: some View {
        let plan = Plan(kind: kind, selected: selected, route: route)
        return drawing
            .frame(height: plan.height, alignment: .top)
            .modifier(PlacedLabel(label: externalLabel, placement: labelPlacement, plan: plan, disabled: isDisabled))
            // The target: at least 44 square, centred on the body. The
            // drawing overflows it below, to its dot.
            .offset(y: -plan.targetTop)
            .frame(minWidth: Metrics.target)
            .frame(height: plan.targetHeight, alignment: .top)
            .contentShape(Rectangle())
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(accessibilityDescription)
            .accessibilityAddTraits(accessibilityTraits)
            .modifier(Actions(pressable: pressable, dimmed: isDisabled && hasAction, tap: handleTap, select: select,
                              open: onOpen == nil ? nil : open, openLabel: openLabel))
            .readsTouches(with: touchClock, when: pressable && onOpen != nil)
            // The anchor at the centre of the frame.
            .padding(.top, plan.paddingTop)
            .padding(.bottom, plan.paddingBottom)
    }

    // MARK: Pressing

    /// A tap. Without `onOpen` it selects, every time. With it, the first tap
    /// selects at once and a second within the double-tap time opens the
    /// place's details instead of selecting again; a third quick tap does
    /// nothing (`KozmosDoubleTapGate`).
    private func handleTap() {
        guard pressable else { return }
        guard onOpen != nil else { return select() }
        switch doubleTap.press("pin", at: touchClock.time()) {
        case .select: select()
        case .open: open()
        case .ignore: break
        }
    }

    private func select() {
        guard pressable else { return }
        trackEvent(KozmosAnalyticsEvent(eventName: "location_pin_clicked", component: "LocationPin",
                                        properties: analyticsProperties(["selected": selected])))
        onSelect?()
    }

    private func open() {
        guard pressable else { return }
        trackEvent(KozmosAnalyticsEvent(eventName: "location_pin_opened", component: "LocationPin",
                                        properties: analyticsProperties([:])))
        onOpen?()
    }

    /// React's payload: the marker's kind, and its number when it has one.
    private func analyticsProperties(_ extra: [String: Any]) -> [String: Any] {
        var properties = extra
        properties["kind"] = "\(kind)"
        if let number { properties["number"] = number }
        return properties
    }

    // MARK: Drawing

    @ViewBuilder
    private var drawing: some View {
        switch kind {
        case .result: resultMarker
        case .featured: featuredMarker
        case .place: placeMarker
        case .status: statusMarker
        case .route: routeMarker
        }
    }

    /// What the marker is outlined and pointed in, a dot under it too: its
    /// own colour, or the pale edge while it is disabled (decision 301).
    private func line(_ enabled: Color) -> Color { isDisabled ? KozmosDisabledLook.edge : enabled }

    /// The number, or the dot standing for it: theme 600 at rest,
    /// foreground/1000 on the selected fill.
    private var ink: Color {
        if isDisabled { return KozmosDisabledLook.ink }
        return selected ? KozmosColors.primitivesColorsForeground1000 : KozmosColors.primitivesColorsTheme600
    }

    private var resultMarker: some View {
        ZStack(alignment: .top) {
            pill
            // Its top 1 inside the pill's bottom border, its tip 6 below it.
            Pointer()
                .fill(line(KozmosColors.primitivesColorsTheme600))
                .frame(width: Metrics.pointerWidth, height: Metrics.pointerHeight)
                .offset(y: Metrics.pointerTop)
        }
        .frame(height: Metrics.pointerTop + Metrics.pointerHeight, alignment: .top)
        .compositingGroup()
        .kozmosElevation(KozmosShadows.semanticsElevationFloating)
    }

    private var pill: some View {
        Group {
            if let number {
                // Written as the result card's tab writes it, so the two match.
                Text(verbatim: "\(number)")
                    .font(.system(size: Metrics.numberSize, weight: .semibold))
                    .monospacedDigit()
                    .foregroundStyle(ink)
                    .lineLimit(1)
                    .fixedSize()
            } else {
                Circle()
                    .fill(ink)
                    .frame(width: Metrics.resultDot, height: Metrics.resultDot)
            }
        }
        .padding(.horizontal, Metrics.pillPadding)
        .frame(minWidth: Metrics.pillHeight, minHeight: Metrics.pillHeight, maxHeight: Metrics.pillHeight)
        .background(
            Capsule().fill(!selected ? KozmosColors.primitivesColorsBackground0 : isDisabled ? KozmosDisabledLook.fill : KozmosColors.primitivesColorsTheme600)
        )
        .overlay(Capsule().strokeBorder(line(KozmosColors.primitivesColorsTheme600), lineWidth: Metrics.pillBorder))
    }

    private var featuredMarker: some View {
        let side = Metrics.tile(selected: selected)
        let inner = side - 2 * Metrics.rim
        return VStack(spacing: Metrics.featuredDotGap) {
            ZStack {
                RoundedRectangle(cornerRadius: Metrics.tileRadius)
                    .fill(KozmosColors.primitivesColorsBackground0)
                if let markerContent {
                    markerContent
                        .font(.system(size: Metrics.numberSize, weight: .semibold))
                        .foregroundStyle(KozmosFieldLook.words(disabled: isDisabled))
                        .environment(\.kozmosIconHostInk, KozmosFieldLook.words(disabled: isDisabled))
                        // The logo is a picture: it has no grey of Kozmos's.
                        .kozmosPicture(disabled: isDisabled)
                        .scaledToFit()
                        .frame(width: inner, height: inner)
                        .clipShape(RoundedRectangle(cornerRadius: Metrics.tileRadius - Metrics.rim))
                        .accessibilityHidden(true)
                }
                RoundedRectangle(cornerRadius: Metrics.tileRadius)
                    .strokeBorder(line(KozmosColors.primitivesColorsForeground0), lineWidth: Metrics.rim)
            }
            .frame(width: side, height: side)
            .compositingGroup()
            .kozmosElevation(KozmosShadows.semanticsElevationFloating)
            Circle()
                .fill(line(KozmosColors.primitivesColorsForeground0))
                .frame(width: Metrics.anchorDot, height: Metrics.anchorDot)
        }
    }

    private var placeMarker: some View {
        let green = line(KozmosColors.primitivesColorsEmotionalSuccess800)
        return ZStack(alignment: .top) {
            ZStack(alignment: .top) {
                Teardrop().fill(green)
                Circle()
                    .fill(KozmosColors.primitivesColorsBackground0)
                    .frame(width: Metrics.placeDisc, height: Metrics.placeDisc)
                    .offset(y: (Metrics.placeCircle - Metrics.placeDisc) / 2)
            }
            .frame(width: Metrics.placeCircle, height: Metrics.placeTip, alignment: .top)
            .compositingGroup()
            .kozmosElevation(KozmosShadows.semanticsElevationFloating)
            Circle()
                .fill(green)
                .frame(width: Metrics.anchorDot, height: Metrics.anchorDot)
                .offset(y: Metrics.placeCircle + Metrics.placeDotGap)
        }
        .frame(width: Metrics.placeCircle, alignment: .top)
    }

    /// The result's pill with no pointer, in the state's colours: its 2 border
    /// is the ring. Disabled, it keeps its glyph and is in the greys.
    private var statusMarker: some View {
        let status = status ?? .neutral
        let ink = isDisabled ? KozmosDisabledLook.ink : status.ink
        let fill = isDisabled ? KozmosColors.primitivesColorsBackground0 : status.surface
        return Group {
            if let icon {
                icon.scaledToFit()
            } else {
                status.glyph(size: Metrics.glyph)
            }
        }
        .font(.system(size: Metrics.numberSize))
        .foregroundColor(ink)
        .environment(\.kozmosIconHostInk, ink)
        .environment(\.kozmosIconHostSize, Metrics.glyph)
        .frame(width: Metrics.glyph, height: Metrics.glyph)
        .frame(width: Metrics.pillHeight, height: Metrics.pillHeight)
        // Under half the ring, so none of it shows outside.
        .background(Circle().inset(by: Metrics.pillBorder / 2).fill(fill))
        .overlay(Circle().strokeBorder(line(KozmosColors.semanticsSurface0), lineWidth: Metrics.pillBorder))
    }

    /// A route's mark: one shape with a hole in it, in a rim of surface/0 that
    /// keeps it off the line and the map under it.
    private var routeMarker: some View {
        let route = route ?? .stop
        let across = Metrics.routeMark(route)
        let hole = Metrics.routeHole(route)
        let ground = KozmosColors.semanticsSurface0
        let colour = line(route == .stop ? KozmosColors.primitivesColorsForeground400 : KozmosColors.primitivesColorsTheme500)
        return ZStack(alignment: .top) {
            if route == .end {
                // The rim is the outer half of a stroke under the fill.
                Teardrop().stroke(ground, style: StrokeStyle(lineWidth: Metrics.routeRim * 2, lineJoin: .round))
                Teardrop().fill(colour)
            } else {
                Circle().inset(by: -Metrics.routeRim).fill(ground)
                Circle().fill(colour)
            }
            Circle()
                .fill(ground)
                .frame(width: hole, height: hole)
                .offset(y: (across - hole) / 2)
        }
        .frame(width: across, height: route == .end ? Metrics.routeTip : across, alignment: .top)
        .padding(Metrics.routeRim)
        .compositingGroup()
        .kozmosElevation(KozmosShadows.semanticsElevationFloating)
    }

    // MARK: The label

    /// `externalLabel` beside the drawing, 4 from it: below the dot or the
    /// tip, above the body, or level with the pill's, tile's or circle's
    /// middle. It is written as the map writes its own names, words in the
    /// theme's ink with a thin outline of the ground's colour at 80 %: white
    /// by day, near black at night (decision 305).
    private struct PlacedLabel: ViewModifier {
        let label: String?
        let placement: KozmosLocationPinLabelPlacement
        let plan: Plan
        let disabled: Bool
        @Environment(\.layoutDirection) private var layoutDirection

        /// Left and right are the map's, in every language (Olcay, 16 Oct): a
        /// map doesn't mirror, and MapLibre places a symbol's text physically.
        /// SwiftUI mirrors leading and trailing in right-to-left, so there the
        /// map's left is the trailing side.
        private var onLeading: Bool {
            let rtl = layoutDirection == .rightToLeft
            return placement == (rtl ? .right : .left)
        }

        private var onTrailing: Bool {
            let rtl = layoutDirection == .rightToLeft
            return placement == (rtl ? .left : .right)
        }

        private var alignment: Alignment {
            switch placement {
            case .top: return .top
            case .bottom: return .bottom
            case .left, .right: return onLeading ? .leading : .trailing
            }
        }

        func body(content: Content) -> some View {
            if let label {
                let gap = KozmosDimensions.primitivesLayoutSpacing50
                let beside = placement == .left || placement == .right
                let leading = onLeading
                let trailing = onTrailing
                // Every guide set, each for its own placement: an alignment
                // guide set inside a conditional view is lost.
                content.overlay(alignment: alignment) {
                    KozmosOutlinedText(
                        text: Text(label), step: .caption, weight: .medium,
                        ink: KozmosFieldLook.words(disabled: disabled),
                        outline: KozmosColors.primitivesColorsBackground0, strength: 0.8
                    )
                        .lineLimit(1)
                        .fixedSize()
                        .alignmentGuide(.top) { placement == .top ? $0[.bottom] + gap : $0[.top] }
                        .alignmentGuide(.bottom) { placement == .bottom ? $0[.top] - gap : $0[.bottom] }
                        .alignmentGuide(.leading) { leading ? $0[.trailing] + gap : $0[.leading] }
                        .alignmentGuide(.trailing) { trailing ? $0[.leading] - gap : $0[.trailing] }
                        .offset(y: beside ? plan.shapeMiddle - plan.height / 2 : 0)
                }
            } else {
                content
            }
        }
    }
}

// MARK: - Geometry

extension KozmosLocationPin {
    /// The markers' measurements, from the boards' references (MAP-474).
    enum Metrics {
        /// The smallest target, each way.
        static let target: CGFloat = 44

        static let pillHeight: CGFloat = 32
        static let pillPadding: CGFloat = 8
        static let pillBorder: CGFloat = 2
        static let pointerWidth: CGFloat = 12
        static let pointerHeight: CGFloat = 7
        /// The pointer's top: 1 inside the pill's 2 bottom border.
        static let pointerTop: CGFloat = 31
        static let numberSize: CGFloat = 14
        static let resultDot: CGFloat = 8
        /// A state's glyph, whatever size the icon it is given has.
        static let glyph: CGFloat = 16

        static func tile(selected: Bool) -> CGFloat { selected ? 52 : 44 }
        static let tileRadius: CGFloat = 16
        static let rim: CGFloat = 3
        static let featuredDotGap: CGFloat = 4

        static let placeCircle: CGFloat = 40
        static let placeDisc: CGFloat = 20
        static let placeDotGap: CGFloat = 6
        /// The teardrop's point below the circle's top: the corner of a
        /// square drawn round the circle, turned 45°, r × (1 + √2).
        static let placeTip: CGFloat = placeCircle / 2 * (1 + 2.squareRoot())

        /// A route's mark, across: the ring where it starts, the smaller one
        /// at a stop, and the pin where it ends.
        static func routeMark(_ route: KozmosLocationPinRoute) -> CGFloat {
            switch route {
            case .start: return 20
            case .stop: return 16
            case .end: return 32
            }
        }

        /// The hole in it: half of a ring, and two fifths of the pin.
        static func routeHole(_ route: KozmosLocationPinRoute) -> CGFloat { routeMark(route) * (route == .end ? 0.4 : 0.5) }
        static let routeRim: CGFloat = 2
        /// The end's tip below its circle's top, as the place's is.
        static let routeTip: CGFloat = routeMark(.end) / 2 * (1 + 2.squareRoot())

        /// A featured tile's or a place's dot, whose centre is the anchor.
        static let anchorDot: CGFloat = 6
    }

    /// One marker's layout top to bottom, in points from the top of its body.
    struct Plan: Equatable {
        /// The drawing's height, its dot included.
        let height: CGFloat
        /// The body's height: the pill and its pointer, the tile, the
        /// teardrop, the disc, the route's mark in its rim.
        let bodyHeight: CGFloat
        /// The anchor's depth: the pointer's or the route's pin's tip, or the
        /// dot's, the disc's or the ring's centre.
        let anchor: CGFloat
        /// The middle of the pill, the tile, the circle or the disc, which a label
        /// beside the marker is level with.
        let shapeMiddle: CGFloat

        init(kind: Kind, selected: Bool, route: KozmosLocationPinRoute? = nil) {
            switch kind {
            case .result:
                bodyHeight = Metrics.pointerTop + Metrics.pointerHeight
                height = bodyHeight
                anchor = bodyHeight
                shapeMiddle = Metrics.pillHeight / 2
            case .featured:
                let side = Metrics.tile(selected: selected)
                bodyHeight = side
                height = side + Metrics.featuredDotGap + Metrics.anchorDot
                anchor = side + Metrics.featuredDotGap + Metrics.anchorDot / 2
                shapeMiddle = side / 2
            case .place:
                bodyHeight = Metrics.placeTip
                height = Metrics.placeCircle + Metrics.placeDotGap + Metrics.anchorDot
                anchor = Metrics.placeCircle + Metrics.placeDotGap + Metrics.anchorDot / 2
                shapeMiddle = Metrics.placeCircle / 2
            case .status:
                bodyHeight = Metrics.pillHeight
                height = bodyHeight
                anchor = bodyHeight / 2
                shapeMiddle = anchor
            case .route:
                let route = route ?? .stop
                let across = Metrics.routeMark(route)
                shapeMiddle = Metrics.routeRim + across / 2
                anchor = route == .end ? Metrics.routeRim + Metrics.routeTip : shapeMiddle
                bodyHeight = Metrics.routeRim * 2 + (route == .end ? Metrics.routeTip : across)
                height = bodyHeight
            }
        }

        /// The target's height: the body's, and at least 44.
        var targetHeight: CGFloat { max(Metrics.target, bodyHeight) }
        /// The target's top, centred on the body: above the body's top when
        /// the body is shorter than 44.
        var targetTop: CGFloat { (bodyHeight - targetHeight) / 2 }

        /// Half the frame's height: as far as the farther of the target's top
        /// and the drawing's or the target's bottom lies from the anchor.
        private var half: CGFloat {
            max(anchor - targetTop, max(height, targetTop + targetHeight) - anchor)
        }

        /// Space above the target and below it that puts the anchor at the
        /// centre of the frame.
        var paddingTop: CGFloat { half - (anchor - targetTop) }
        var paddingBottom: CGFloat { 2 * half - paddingTop - targetHeight }
    }

    /// The result's pointer: a triangle pointing down.
    private struct Pointer: Shape {
        func path(in rect: CGRect) -> Path {
            var path = Path()
            path.move(to: CGPoint(x: rect.minX, y: rect.minY))
            path.addLine(to: CGPoint(x: rect.maxX, y: rect.minY))
            path.addLine(to: CGPoint(x: rect.midX, y: rect.maxY))
            path.closeSubpath()
            return path
        }
    }

    /// The place's teardrop, and a route's end: a circle as wide as the rect, coming to a point
    /// below it where two tangents meet, as the reference's three quarter-arcs
    /// and square corner turned −45° draw it.
    private struct Teardrop: Shape {
        func path(in rect: CGRect) -> Path {
            let radius = rect.width / 2
            let centre = CGPoint(x: rect.midX, y: rect.minY + radius)
            let reach = radius / 2.squareRoot()
            var path = Path()
            path.move(to: CGPoint(x: centre.x, y: centre.y + radius * 2.squareRoot()))
            path.addLine(to: CGPoint(x: centre.x - reach, y: centre.y + reach))
            // From lower left, over the top, to lower right.
            path.addRelativeArc(center: centre, radius: radius, startAngle: .degrees(135), delta: .degrees(270))
            path.closeSubpath()
            return path
        }
    }

    /// What pressing does, only when the marker can be pressed: a static or
    /// disabled marker takes no touch, so a map's gestures under it still
    /// run, and VoiceOver is offered no action. A disabled marker with an
    /// action is a disabled button, which VoiceOver hears as dimmed, as
    /// React's aria-disabled button and Compose's disabled Role.Button are.
    private struct Actions: ViewModifier {
        let pressable: Bool
        let dimmed: Bool
        let tap: () -> Void
        let select: () -> Void
        let open: (() -> Void)?
        let openLabel: String

        func body(content: Content) -> some View {
            if pressable {
                content
                    .onTapGesture(perform: tap)
                    // VoiceOver's double tap is one activation: it selects.
                    .accessibilityAction { select() }
                    .accessibilityActions {
                        if let open {
                            Button(openLabel, action: open)
                        }
                    }
            } else {
                content
                    .allowsHitTesting(false)
                    .disabled(dimmed)
            }
        }
    }
}

// MARK: - Placing it on a map

public extension View {
    /// Puts a `KozmosLocationPin`'s anchor on a map's point, from the canvas's
    /// top left in either direction, as Compose's `kozmosLocationPinAt` does.
    /// A map's points don't mirror in right-to-left, but `.position` measures
    /// from the leading edge, so this positions in a left-to-right space and
    /// gives the pin back the app's direction for what it draws.
    func kozmosLocationPinAt(_ point: CGPoint) -> some View {
        modifier(KozmosLocationPinPosition(point: point))
    }
}

private struct KozmosLocationPinPosition: ViewModifier {
    let point: CGPoint
    @Environment(\.layoutDirection) private var layoutDirection

    func body(content: Content) -> some View {
        content
            .environment(\.layoutDirection, layoutDirection)
            .position(point)
            .environment(\.layoutDirection, .leftToRight)
    }
}
