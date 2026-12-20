import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// The parts of the manoeuvre card VoiceOver can be on.
enum KozmosManoeuvreCardPart: Hashable {
    case instruction, itinerary, bar
}

/// The current manoeuvre, floating over the map during navigation: its arrow,
/// the instruction, how far and how long, and a grab bar that opens the full
/// itinerary in its place. Theme-filled by default, with contrasting instruction
/// and detail text. A `surface:` named with no `appearance:` is the neutral
/// solid or glass surface it names, as a 0.5.0 call got (D6); an `appearance:`
/// named wins, `.background` on `surface` or solid. The 36 × 5 grab bar sits
/// 12 points under the content and 4 above the card's bottom edge, a row no
/// taller than itself; its 44-point activation area reaches up from the
/// card's edge over the instruction row's foot, or, open, over a 23-point
/// space under the itinerary. On the theme fill it is drawn quieter than the
/// instruction (decision 74).
///
/// The card owns the toggle and what VoiceOver hears of it. The itinerary it
/// opens into is the caller's — `KozmosItinerary`, in the products — so the
/// card never decides what a route is made of. Open, the card is as tall as
/// the itinerary up to `maxItineraryHeight`, past which the itinerary scrolls:
/// a long route must not cover the map.
///
/// The card sizes itself by its own width, not by the device (decision 235,
/// 2 Dec 2026): from 343 points wide — a 375-point phone's card, with 16 at
/// each side — it is large, the instruction 24 points medium on a 30-point
/// line, the detail 17 on 22 and the arrow 40 in a 40 box; below that it is
/// compact, the web's compact card on every platform (GAP-339): the
/// instruction 20 semibold on a 25 line, the detail 14 on 20, and the arrow
/// 24 in a 32 box. The width read is the card's own outer width, so a
/// split screen or a narrow column gets the size its card has room for. Both
/// sizes grow with Dynamic Type.
///
/// The instruction shows whole, and the card grows with it (GAP-094): two
/// lines cut ordinary instructions short of the level, the side, or in German
/// the turn itself. A product that wants a limit passes `instructionLines`.
///
/// VoiceOver's focus goes with the disclosure (review T4): opening takes the
/// instruction away and closing hides the grab bar, so focus that was on the
/// part that went moves to the one that took its place — the itinerary on
/// opening, the instruction on closing. Focus anywhere else is left alone,
/// whether the change came from the card or from the product.
public struct KozmosManoeuvreCard<Itinerary: View>: View {
    let type: KozmosDirectionKind
    let instructionParts: [KozmosInstructionPart]
    var instruction: String { instructionParts.map(\.text).joined() }
    let detail: String?
    let instructionLines: Int?
    let isExpanded: Bool
    let onToggle: () -> Void
    let expandLabel: String
    let collapseLabel: String
    let manoeuvreLabel: String
    /// The open itinerary's name, "Itinerary" by default, as React's
    /// `itineraryLabel` names its region (decision 271).
    let itineraryLabel: String
    let surface: KozmosSurfaceStyle
    let appearance: KozmosManoeuvreAppearance
    let maxItineraryHeight: CGFloat
    let itinerary: Itinerary

    typealias FocusedPart = KozmosManoeuvreCardPart

    /// Which part VoiceOver is on, and where it goes as the card opens or closes.
    @AccessibilityFocusState private var voiceOverFocus: FocusedPart?
    /// Where VoiceOver goes once the card's own toggle has opened or closed
    /// it, decided as the toggle is pressed: VoiceOver is on the part then.
    @State private var focusAfterToggle: FocusedPart?
    /// Whether the card is the large one: its own width read back after it
    /// is laid out (`largeFromWidth`). Its sizes change its height and never
    /// its width, so what it reads never moves with what it draws. Until it
    /// has been laid out it is what the card is in the common case
    /// (`isLargeBeforeLayout`), so a phone's card is drawn large from its
    /// first frame and does not grow a frame later.
    @State private var isLarge: Bool
    /// The large instruction's 24 points at the reader's text size, along
    /// title 3's curve as the compact instruction grows.
    @ScaledMetric(relativeTo: .title3) private var largeInstructionSize = KozmosTypography.manoeuvreLargeInstructionSize
    /// The compact instruction's 20 points at the reader's text size, along
    /// title 3's curve, as when it was title 3 (GAP-339).
    @ScaledMetric(relativeTo: .title3) private var compactInstructionSize = KozmosTypography.manoeuvreCompactInstructionSize
    /// The compact detail's 14 points at the reader's text size, along the
    /// subheadline's curve, as when it was the subheadline (GAP-339).
    @ScaledMetric(relativeTo: .subheadline) private var compactDetailSize = KozmosTypography.manoeuvreCompactDetailSize

    /// - Parameter instructionLines: The most lines the instruction is drawn
    ///   in before it ends in an ellipsis. Nil, the default, shows the whole
    ///   instruction; so does a value under one. VoiceOver hears the whole
    ///   instruction either way.
    public init(
        type: KozmosDirectionKind,
        instruction: String,
        detail: String? = nil,
        instructionLines: Int? = nil,
        isExpanded: Bool,
        onToggle: @escaping () -> Void,
        expandLabel: String = "Show itinerary",
        collapseLabel: String = "Hide itinerary",
        manoeuvreLabel: String = "Current manoeuvre",
        itineraryLabel: String = "Itinerary",
        surface: KozmosSurfaceStyle? = nil,
        maxItineraryHeight: CGFloat = 320,
        appearance: KozmosManoeuvreAppearance? = nil,
        @ViewBuilder itinerary: () -> Itinerary
    ) {
        self.init(type: type, instruction: [KozmosInstructionPart(text: instruction)], detail: detail,
                  instructionLines: instructionLines, isExpanded: isExpanded, onToggle: onToggle,
                  expandLabel: expandLabel, collapseLabel: collapseLabel, manoeuvreLabel: manoeuvreLabel,
                  itineraryLabel: itineraryLabel, surface: surface, maxItineraryHeight: maxItineraryHeight, appearance: appearance, itinerary: itinerary)
    }

    public init(
        type: KozmosDirectionKind,
        instruction: [KozmosInstructionPart],
        detail: String? = nil,
        instructionLines: Int? = nil,
        isExpanded: Bool,
        onToggle: @escaping () -> Void,
        expandLabel: String = "Show itinerary",
        collapseLabel: String = "Hide itinerary",
        manoeuvreLabel: String = "Current manoeuvre",
        itineraryLabel: String = "Itinerary",
        surface: KozmosSurfaceStyle? = nil,
        maxItineraryHeight: CGFloat = 320,
        appearance: KozmosManoeuvreAppearance? = nil,
        @ViewBuilder itinerary: () -> Itinerary
    ) {
        self.type = type
        self.instructionParts = instruction
        self.detail = detail
        self.instructionLines = instructionLines
        self.isExpanded = isExpanded
        self.onToggle = onToggle
        self.expandLabel = expandLabel
        self.collapseLabel = collapseLabel
        self.manoeuvreLabel = manoeuvreLabel
        self.itineraryLabel = itineraryLabel
        // Nil is what the caller left out: only a surface named turns the theme fill off.
        self.surface = surface ?? .solid
        self.appearance = appearance ?? (surface == nil ? .theme : .background)
        self.maxItineraryHeight = maxItineraryHeight
        self.itinerary = itinerary()
        _isLarge = State(initialValue: Self.isLargeBeforeLayout(windowWidth: Self.windowWidth()))
    }

    /// What VoiceOver reads for the closed card: the instruction, then the
    /// detail. The arrow says nothing the instruction does not.
    static func accessibilityDescription(instruction: String, detail: String?) -> String {
        [instruction, detail].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ", ")
    }

    /// The lines the instruction is cut at: none, unless the product asks
    /// for one line or more.
    static func instructionLineLimit(_ lines: Int?) -> Int? {
        guard let lines, lines >= 1 else { return nil }
        return lines
    }

    /// Where VoiceOver goes as the card opens or closes, from the part it was
    /// on: nil leaves it where it is. Opening takes away the instruction, so
    /// focus on it moves to the itinerary that took its place; closing takes
    /// away the itinerary and silences the grab bar, so focus on either moves
    /// to the instruction. Focus anywhere else was not in what changed.
    static func voiceOverFocus(afterExpanding expanded: Bool, from part: FocusedPart?) -> FocusedPart? {
        switch (expanded, part) {
        case (true, .instruction): return .itinerary
        case (false, .itinerary), (false, .bar): return .instruction
        default: return nil
        }
    }

    /// From this outer width the card is the large one (decision 235): a
    /// 375-point phone's card, 16 in from each side. The web reads the same
    /// threshold on the card's content box, 311, 16 less at each side.
    static var largeFromWidth: CGFloat { 343 }

    /// Whether the card is large before it has been laid out: at full width
    /// in a window `windowWidth` wide, 16 in from each side as the shell
    /// places it. With no window to read, compact. A card in a narrower
    /// column is put right as it is laid out.
    static func isLargeBeforeLayout(windowWidth: CGFloat?) -> Bool {
        guard let windowWidth else { return false }
        return windowWidth - 2 * KozmosDimensions.primitivesLayoutSpacing200 >= largeFromWidth
    }

    /// The width of the window the app is drawn in, as best it can be read
    /// before the card is in one: the foreground scene's key window, else
    /// its first window, else its screen; on iPad in split view, the app's
    /// part of it; with no scene, the screen. Nil on a Mac.
    @MainActor static func windowWidth() -> CGFloat? {
        #if canImport(UIKit) && !os(watchOS)
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        guard let scene = scenes.first(where: { $0.activationState == .foregroundActive }) ?? scenes.first else {
            // No scene yet, as in a test bundle with no app: the device's screen.
            return UIScreen.main.bounds.width
        }
        let window = scene.windows.first(where: \.isKeyWindow) ?? scene.windows.first
        return window?.bounds.width ?? scene.screen.bounds.width
        #else
        return nil
        #endif
    }

    /// The arrow's box: 40 for the large card, 32 for the compact.
    static func glyphBox(large: Bool) -> CGFloat {
        large ? KozmosDimensions.primitivesLayoutSizing500 : KozmosDimensions.primitivesLayoutSizing400
    }

    /// The arrow in its box: 40, the whole box, for the large card; 24 in the
    /// compact card's 32, as the web's and Compose's (GAP-339). It was 22.
    static func glyphSize(large: Bool) -> CGFloat {
        large ? KozmosDimensions.primitivesLayoutSizing500 : KozmosDimensions.primitivesLayoutSizing300
    }

    /// The grab bar's grip, and all of its row: the card is laid out with
    /// the content, its 12, the grip and its 4 to the edge, 21 below the
    /// instruction row, and open 23 more below the itinerary (decision 74,
    /// GAP-140). Its row was 44 tall, the content 60 above the edge with
    /// about 50 empty above the grip.
    static var gripHeight: CGFloat { 5 }

    /// The bar's activation area, reaching up from the card's bottom edge.
    static var barTargetHeight: CGFloat { 44 }

    /// How far the bar's activation area reaches above the 12 over the grip:
    /// 44 less the card's 4 below the grip, the grip and the 12, 23. Closed,
    /// that is the foot of the instruction row, which opens the card too.
    /// Open, a fixed space this tall lies under the itinerary, outside its
    /// scroll view, so the area never covers any of the itinerary at any
    /// scroll position.
    static var barTargetOverlap: CGFloat {
        barTargetHeight - KozmosDimensions.primitivesLayoutSpacing50 - gripHeight
            - KozmosDimensions.primitivesLayoutSpacing150
    }

    /// The grab bar's colour (decision 74, GAP-140). On the theme fill, the
    /// guidance foreground at 62%: quieter than the instruction, whose white
    /// reads 5.6:1 on `#135BEC`, and still 3.09:1, over WCAG 1.4.11's 3:1 for
    /// a control's only visual (60% reads 2.99:1). On a surface,
    /// background/300 at full strength, as before: already quiet, and dimming
    /// it would only lower its contrast.
    static func grabBarColor(_ appearance: KozmosManoeuvreAppearance) -> Color {
        appearance == .theme
            ? KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle.opacity(0.62)
            : KozmosColors.primitivesColorsBackground300
    }

    /// The card's own toggle: it decides where VoiceOver goes while VoiceOver
    /// is still on the part that was pressed, then asks the product to flip.
    private func toggle() {
        focusAfterToggle = Self.voiceOverFocus(afterExpanding: !isExpanded, from: voiceOverFocus)
        onToggle()
    }

    public var body: some View {
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            if isExpanded {
                // The itinerary as it is when it fits the cap, in a scroll
                // view when it does not: decided in one layout pass, so the
                // card never shows a frame at the wrong height. A scroll view
                // alone would take the whole cap for a route of three steps,
                // and so would `.frame(maxHeight:)`, which takes all of the
                // proposal up to its maximum; the layout below proposes the
                // cap and is only as tall as what it holds.
                KozmosCappedHeightLayout(cap: maxItineraryHeight) {
                    ViewThatFits(in: .vertical) {
                        itinerary
                            .frame(maxWidth: .infinity, alignment: .leading)
                        ScrollView {
                            itinerary
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                    }
                }
                // Where VoiceOver is sent as the card opens: the itinerary,
                // one container around whatever the product put in it,
                // named as React's region is (decision 271).
                .accessibilityElement(children: .contain)
                .accessibilityLabel(itineraryLabel)
                .kozmosVoiceOverFocus($voiceOverFocus, .itinerary)
                // The bar's activation area reaches 23 above the 12 over the
                // grip: a fixed space under the itinerary's viewport, outside
                // its scroll view, so no row is ever under the area, at any
                // scroll position, and a tap or a drag low in the list (a
                // destination's Change button) reaches the itinerary.
                .padding(.bottom, Self.barTargetOverlap)
            } else {
                // The instruction row is the button: a tap anywhere on it opens
                // the itinerary, and VoiceOver hears the manoeuvre with that hint.
                Button(action: toggle) {
                    HStack(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                        KozmosDirectionGlyph(type: type, size: Self.glyphSize(large: isLarge))
                            // On the theme fill, the theme foreground; on a surface, theme
                            // 600, the theme's text role (decision 59).
                            .foregroundColor(appearance == .theme ? KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle : KozmosColors.primitivesColorsTheme600)
                            .frame(width: Self.glyphBox(large: isLarge), height: Self.glyphBox(large: isLarge))
                        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing25) {
                            // Whole unless the product asks for a limit (GAP-094).
                            instructionText
                                .foregroundColor(appearance == .theme ? KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle : KozmosColors.primitivesColorsForeground100)
                                .lineLimit(Self.instructionLineLimit(instructionLines))
                                .fixedSize(horizontal: false, vertical: true)
                            if let detail, !detail.isEmpty {
                                // Muted, and on glass the foreground colour
                                // (decision 48): the card's surface says which.
                                detailText(detail)
                                    .kozmosMutedText()
                            }
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .kozmosInstructionAccessibility(instructionParts, suffix: [detail].compactMap { $0 },
                                                hint: expandLabel, activate: toggle)
                .kozmosVoiceOverFocus($voiceOverFocus, .instruction)
            }
            // The grab bar's row: the grip's 5, 12 under the content and 4
            // above the card's edge. The bar itself, grip and activation
            // area, lies over the card's foot (`grabBar`).
            Color.clear
                .frame(height: Self.gripHeight)
                .accessibilityHidden(true)
        }
        // Opened or closed, by the card's toggle or by the product: focus
        // that was on the part that went follows to the part in its place.
        // The toggle decided while VoiceOver was still on what it pressed;
        // a change from the product reads where VoiceOver is now.
        .onChange(of: isExpanded) { expanded in
            let target = focusAfterToggle ?? Self.voiceOverFocus(afterExpanding: expanded, from: voiceOverFocus)
            focusAfterToggle = nil
            if let target { voiceOverFocus = target }
        }
        .padding(.top, KozmosDimensions.primitivesLayoutSpacing200)
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
        .padding(.bottom, KozmosDimensions.primitivesLayoutSpacing50)
        .frame(maxWidth: .infinity)
        // The card's own width decides its size (decision 235).
        .onGeometryChange(for: Bool.self) { $0.size.width >= Self.largeFromWidth } action: { isLarge = $0 }
        // Over the content, so its activation area wins where it reaches
        // over the content's foot.
        .overlay(alignment: .bottom) { grabBar }
        .modifier(KozmosGuidanceSurface(appearance: appearance, surface: surface))
        .kozmosElevation(KozmosShadows.semanticsElevationFloating)
        .accessibilityElement(children: .contain)
        // Keep the card named even when custom itinerary content has no
        // container of its own. Contain, rather than combine, its controls.
        .accessibilityLabel(manoeuvreLabel)
    }

    /// The instruction in the card's size. Large, 24 medium on a 30 line
    /// (decision 235), off the type scale as the web's is; compact, 20
    /// semibold on a 25 line, the web's and Compose's (GAP-339).
    @ViewBuilder private var instructionText: some View {
        if isLarge {
            KozmosInstructionText(parts: instructionParts)
                .font(.system(size: largeInstructionSize, weight: .medium))
                .lineSpacing(KozmosTypography.manoeuvreLargeInstructionLineSpacing)
        } else {
            KozmosInstructionText(parts: instructionParts)
                .font(.system(size: compactInstructionSize, weight: .semibold))
                .lineSpacing(KozmosTypography.manoeuvreCompactInstructionLineSpacing)
        }
    }

    /// The detail in the card's size. Large, the body's 17 on 22; compact,
    /// 14 on a 20 line, the web's and Compose's (GAP-339), where it was the
    /// subheadline's 15.
    @ViewBuilder private func detailText(_ detail: String) -> some View {
        if isLarge {
            Text(detail)
                .font(KozmosTypography.body)
        } else {
            Text(detail)
                .font(.system(size: compactDetailSize))
                .lineSpacing(KozmosTypography.manoeuvreCompactDetailLineSpacing)
        }
    }

    /// The grab bar: the sign that the card opens, and the way to close it.
    /// The grip sits 4 above the card's bottom edge, as an iOS sheet's
    /// grabber does, at the foot of a 44-point activation area that reaches
    /// up from the edge over the card's 4, the grip, the 12 above it and 23
    /// more (decision 74, GAP-140): closed, the instruction row's foot; open,
    /// the space under the itinerary. It lies over the card, so it changes
    /// nothing of the layout.
    private var grabBar: some View {
        Button(action: toggle) {
            Capsule()
                .fill(Self.grabBarColor(appearance))
                .frame(width: 36, height: Self.gripHeight)
                .padding(.bottom, KozmosDimensions.primitivesLayoutSpacing50)
                .frame(maxWidth: .infinity, minHeight: Self.barTargetHeight, alignment: .bottom)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
        .accessibilityLabel(isExpanded ? collapseLabel : expandLabel)
        // Closed, the instruction row already offers the way in.
        .accessibilityHidden(!isExpanded)
        .kozmosVoiceOverFocus($voiceOverFocus, .bar)
    }
}

private extension View {
    /// Binds VoiceOver's focus on this view to `part`. iOS only, as
    /// FloorSelector's is: on a Mac `ImageRenderer` draws nothing of a view
    /// that carries it (FloorSelector measured it), and VoiceOver on a Mac is
    /// not what the card is for.
    @ViewBuilder
    func kozmosVoiceOverFocus(
        _ focus: AccessibilityFocusState<KozmosManoeuvreCardPart?>.Binding,
        _ part: KozmosManoeuvreCardPart
    ) -> some View {
        #if os(iOS)
        accessibilityFocused(focus, equals: part)
        #else
        self
        #endif
    }
}

#Preview("Compact and large") {
    VStack(alignment: .leading, spacing: 24) {
        // Narrower than 343: the compact size, 20pt semibold on 25.
        KozmosManoeuvreCard(type: .right, instruction: "Turn right at the lifts towards Gate 12",
                            detail: "40 m · Level 1", isExpanded: false, onToggle: {}) { EmptyView() }
            .frame(width: 288)
        // 343 and wider: the large size.
        KozmosManoeuvreCard(type: .right, instruction: "Turn right at the lifts towards Gate 12",
                            detail: "40 m · Level 1", isExpanded: false, onToggle: {}) { EmptyView() }
            .frame(width: 408)
    }
    .padding()
}
