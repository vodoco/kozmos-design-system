import SwiftUI

public enum KozmosButtonVariant {
    case `default`
    case destructive
    case outline
    case secondary
    case ghost
    case link
    case glass
    /// A pale fill of its own token tier, theme 0 under the theme's words
    /// (GAP-200, decision 135); with `emotion: .danger`, the destructive
    /// tone of Pointr Cloud's Delete Feature (decision 139).
    case subtle
    /// For what calls the assistant: Summarise, Write it for me (GAP-532).
    /// AISearchButton's colours, still, as an edge 2 wide inside the button
    /// and on its icon, with the words in the ordinary ink on no fill. It takes
    /// no emotion. For one or two actions on a screen, and not over a map,
    /// where it has nothing behind it: use `KozmosAISearchButton` there.
    case ai
}

public enum KozmosButtonSize {
    case `default`
    case sm
    case lg
    case icon
}

public enum KozmosButtonEmotion {
    case themed
    case neutral
    case success
    case danger
    case informative
    case alert
}

/// Which token tier a variant's shape belongs to. Primary is filled,
/// Secondary is bordered or text; `glass` is an effect and takes no emotion.
enum KozmosButtonTier {
    case primary
    case secondary
    case subtle
}

public struct KozmosButton: View {
    let label: String
    let variant: KozmosButtonVariant
    let emotion: KozmosButtonEmotion?
    let size: KozmosButtonSize
    let isDisabled: Bool
    let isLoading: Bool
    let fillsWidth: Bool
    let leadingIconName: String?
    let leadingIconSize: KozmosIconSize
    let action: () -> Void
    /// A part's own Pointr glyph before the label, in place of a named icon,
    /// at the part's size: FileUpload's upload-01 at 16, as React's.
    /// Internal: set by `leadingMark(_:size:)`.
    private var leadingMark: (glyph: KozmosPointrGlyph, size: CGFloat)?
    /// Internal: set by `startsWithText()`.
    private var linesUpWithText = false
    @Environment(\.kozmosButtonFillsCell) private var fillsCell
    @Environment(\.kozmosPlaceButtons) private var placeButtons
    /// False under a `.disabled` set round the button, as SwiftUI disables
    /// any control: drawn as `isDisabled` is.
    @Environment(\.isEnabled) private var isEnabled
    @KozmosGenericClick private var tellClick

    /// A labelled action. `leadingIconName` is a decorative KozmosIcon name. Loading
    /// puts the spinner before it; at the `.icon` size the spinner takes its place.
    /// `leadingIconSize` is that icon's size, 20 unless you say (GAP-399).
    public init(
        _ label: String,
        variant: KozmosButtonVariant = .default,
        emotion: KozmosButtonEmotion? = nil,
        size: KozmosButtonSize = .default,
        isDisabled: Bool = false,
        isLoading: Bool = false,
        fillsWidth: Bool = false,
        leadingIconName: String? = nil,
        leadingIconSize: KozmosIconSize = .md,
        action: @escaping () -> Void
    ) {
        self.label = label
        self.variant = variant
        self.emotion = emotion
        self.size = size
        self.isDisabled = isDisabled
        self.isLoading = isLoading
        self.fillsWidth = fillsWidth
        self.leadingIconName = leadingIconName
        self.leadingIconSize = leadingIconSize
        self.action = action
    }
    
    /// See `onALabelsLine()`: how far the target reaches past what is drawn.
    private var isOnALabelsLine = false
    private var reach: EdgeInsets { isOnALabelsLine ? EdgeInsets(top: 12, leading: 0, bottom: 4, trailing: 0) : EdgeInsets() }
    private var hoverShape: KozmosReachedShape { KozmosReachedShape(reach: reach) }

    public var body: some View {
        Button {
            tellClick("\(variant)", emotion)
            action()
        } label: {
            KozmosButtonInteractionReader { isPressed, isFocused in
                let foregroundColor = self.foregroundColor(isPressed: isPressed, isFocused: isFocused)
                HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                    if isLoading {
                        // The system's arc at the small size, not `ProgressView`:
                        // one drawing on all four platforms (2026-09-22). Hidden
                        // from assistive technology — the button is already
                        // disabled and named, and a second live region for one
                        // wait is a defect.
                        KozmosSpinner(size: .sm, color: foregroundColor)
                            .accessibilityHidden(true)
                    }
                    // The icon stays beside the spinner, as on the web and on
                    // Android. A button that is an icon alone has room for one
                    // of them, and shows the spinner (GAP-594).
                    if !isLoading || size != .icon {
                        leadingIcon(foregroundColor)
                    }
                    Text(label)
                        .kozmosFont(.small, weight: .medium)
                        .multilineTextAlignment(linesUpWithText ? .leading : .center)
                        .fixedSize(horizontal: false, vertical: true)
                }
                .padding(linesUpWithText ? EdgeInsets() : padding)
                .frame(minWidth: linesUpWithText ? 44 : nil, alignment: .leading)
                .padding(.vertical, size == .icon ? 0 : isOnALabelsLine ? KozmosDimensions.primitivesLayoutSpacing50 : KozmosDimensions.primitivesLayoutSpacing100)
                .foregroundColor(foregroundColor)
                .frame(
                    minWidth: size == .icon ? 44 : nil,
                    maxWidth: fillsWidth || fillsCell && size != .icon ? .infinity : nil,
                    minHeight: 44 - reach.top - reach.bottom,
                    maxHeight: fillsCell && size != .icon ? .infinity : nil
                )
                .kozmosButtonSurface(
                    variant == .glass ? .glass : nil,
                    fill: backgroundColor(isPressed: isPressed, isFocused: isFocused),
                    stroke: borderColor,
                    strokeWidth: variant == .outline ? 1 : 0,
                    // The corner the button always had; a continuous one would move every baseline.
                    shape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl),
                    wearsAIColors: look.wearsAIColors(disabled: drawsDisabled)
                )
                .padding(reach)
            }
        }
        .disabled(isDisabled || isLoading)
        // Disabled, it is drawn from the disabled pair (decision 197), not at
        // half: no opacity, here or in the style, which dims nothing.
        // Loading, it takes no touch but keeps its variant's look: it is
        // busy, not unavailable.
        .kozmosFillButtonStyle(fillEmotion, hoverShape: hoverShape)
        // On a label's line it takes the room of its words and no more.
        .padding(.top, isOnALabelsLine ? -reach.top - KozmosDimensions.primitivesLayoutSpacing50 : 0)
        .padding(.bottom, isOnALabelsLine ? -reach.bottom - KozmosDimensions.primitivesLayoutSpacing50 : 0)
    }

    /// What stands before the words: a part's own mark, or the icon named.
    @ViewBuilder private func leadingIcon(_ foregroundColor: Color) -> some View {
        if let leadingMark {
            leadingMark.glyph
                .stroke(style: KozmosPointrGlyph.style(size: leadingMark.size))
                .frame(width: leadingMark.size, height: leadingMark.size)
                .foregroundColor(foregroundColor)
                .accessibilityHidden(true)
        } else if let leadingIconName {
            KozmosIcon(leadingIconName, size: leadingIconSize)
                .environment(\.kozmosIconHostInk, foregroundColor)
                .environment(\.kozmosIconTakesAIColors, look.wearsAIColors(disabled: drawsDisabled))
                .fixedSize()
                .accessibilityHidden(true)
        }
    }

    /// A link a part places under its own text, as a place card's Read more
    /// and a tour step's dismiss: its words start where the text above them
    /// does, with no padding beside them, in a target of at least 44 by 44.
    func startsWithText() -> Self {
        var button = self
        button.linesUpWithText = true
        return button
    }

    /// An action beside a field's label, as RouteLocationField's Clear search
    /// and Cancel (decision 321): 28 tall round its words, and no taller in its
    /// row than they are, so the field under it does not move when it comes.
    /// Its target is 44: 16 over the words, and 8 under them, to the field.
    func onALabelsLine() -> Self {
        var button = self
        button.isOnALabelsLine = true
        return button
    }

    /// The button with a part's Pointr glyph before its label, stroked at
    /// `size` in the label's colour, as a part React draws by component
    /// draws it: FileUpload's upload-01.
    func leadingMark(_ glyph: KozmosPointrGlyph, size: CGFloat) -> Self {
        var button = self
        button.leadingMark = (glyph, size)
        return button
    }

    /// The same, by a name `KozmosIcon` draws.
    func leadingMark(_ name: String, size: CGFloat) -> Self {
        KozmosPointrGlyph.named(name).map { leadingMark($0, size: size) } ?? self
    }

    private var padding: EdgeInsets {
        switch size {
        case .default: return EdgeInsets(top: 0, leading: KozmosDimensions.primitivesLayoutSpacing200, bottom: 0, trailing: KozmosDimensions.primitivesLayoutSpacing200)
        case .sm: return EdgeInsets(top: 0, leading: KozmosDimensions.primitivesLayoutSpacing150, bottom: 0, trailing: KozmosDimensions.primitivesLayoutSpacing150)
        case .lg: return EdgeInsets(top: 0, leading: KozmosDimensions.primitivesLayoutSpacing400, bottom: 0, trailing: KozmosDimensions.primitivesLayoutSpacing400)
        case .icon: return EdgeInsets(top: 0, leading: 0, bottom: 0, trailing: 0)
        }
    }
    
    /// Disabled, or disabled from outside: drawn from the disabled pair,
    /// Semantics.Disabled (decision 197, GAP-218), as React's and Compose's
    /// are. At half, a white label on the theme fill read 2.24:1 on a white
    /// card. Loading alone is busy, not unavailable: the button takes no
    /// touch but keeps its variant's fill, edge and words, the spinner in
    /// the words' colour. Disabled and loading, it draws the pair.
    var drawsDisabled: Bool { isDisabled || !isEnabled }

    /// A neutral outline among a place's actions, which has a look of its own
    /// (decision 303).
    private var isPlaceButton: Bool { placeButtons && variant == .outline && emotion == .neutral }

    private var look: KozmosButtonLook { KozmosButtonLook(variant: variant, emotion: emotion) }

    /// The emotion that fills the button, or nil when it is not a fill.
    var fillEmotion: KozmosButtonEmotion? { look.fillEmotion }

    private func backgroundColor(isPressed: Bool, isFocused: Bool) -> Color {
        isPlaceButton ? KozmosPlaceButtonLook.fill(disabled: drawsDisabled)
            : look.background(disabled: drawsDisabled, isPressed: isPressed, isFocused: isFocused)
    }

    private func foregroundColor(isPressed: Bool, isFocused: Bool) -> Color {
        isPlaceButton ? KozmosPlaceButtonLook.ink(disabled: drawsDisabled)
            : look.foreground(disabled: drawsDisabled, isPressed: isPressed, isFocused: isFocused)
    }

    private var borderColor: Color {
        isPlaceButton ? KozmosPlaceButtonLook.edge(disabled: drawsDisabled) : look.edge(disabled: drawsDisabled)
    }
}

/// What a button is drawn in, by its variant and its emotion, for what is
/// drawn as a button is: KozmosButton itself, a split button's halves and an
/// icon button's emotion.
struct KozmosButtonLook {
    let variant: KozmosButtonVariant
    var emotion: KozmosButtonEmotion?

    /// The emotion whose Primary Buttons tokens fill the button at rest,
    /// pressed and focused, or nil when it is not a fill. A filled variant
    /// takes its emotion; unset, the default variant is the theme fill, the
    /// destructive the danger and the secondary the neutral, as React and
    /// Compose read them. Outline, ghost, link and glass are borderless
    /// (`kozmosBorderlessButtonStyle`): iOS's own press, and no bezel on a Mac.
    var fillEmotion: KozmosButtonEmotion? {
        switch variant {
        case .default, .subtle: return emotion ?? .themed
        case .destructive: return emotion ?? .danger
        case .secondary: return emotion ?? .neutral
        case .outline, .ghost, .link, .glass, .ai: return nil
        }
    }

    /// Whether the assistant's colours go round it and on its icon: an `.ai`
    /// button's, until it is disabled.
    func wearsAIColors(disabled: Bool) -> Bool { variant == .ai && !disabled }

    /// The tier this variant reads, or nil when the variant is an effect.
    private var tier: KozmosButtonTier? {
        switch variant {
        case .default, .secondary, .destructive: return .primary
        case .outline, .ghost, .link: return .secondary
        case .subtle: return .subtle
        case .glass, .ai: return nil
        }
    }

    private static func emotionBackground(_ tier: KozmosButtonTier, _ emotion: KozmosButtonEmotion) -> Color {
        switch (tier, emotion) {
        case (.primary, .themed): return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
        case (.primary, .neutral): return KozmosColors.componentsPrimaryButtonsNeutralButtonBackgroundIdle
        case (.primary, .success): return KozmosColors.componentsPrimaryButtonsSuccessButtonBackgroundIdle
        case (.primary, .danger): return KozmosColors.componentsPrimaryButtonsDangerButtonBackgroundIdle
        case (.primary, .informative): return KozmosColors.componentsPrimaryButtonsInformativeButtonBackgroundIdle
        case (.primary, .alert): return KozmosColors.componentsPrimaryButtonsAlertButtonBackgroundIdle
        case (.secondary, .themed): return KozmosColors.componentsSecondaryButtonsThemedButtonBackgroundIdle
        case (.secondary, .neutral): return KozmosColors.componentsSecondaryButtonsNeutralButtonBackgroundIdle
        case (.secondary, .success): return KozmosColors.componentsSecondaryButtonsSuccessButtonBackgroundIdle
        case (.secondary, .danger): return KozmosColors.componentsSecondaryButtonsDangerButtonBackgroundIdle
        case (.secondary, .informative): return KozmosColors.componentsSecondaryButtonsInformativeButtonBackgroundIdle
        case (.secondary, .alert): return KozmosColors.componentsSecondaryButtonsAlertButtonBackgroundIdle
        case (.subtle, _): return KozmosFillStates.subtleBackground(emotion, isPressed: false, isFocused: false)
        }
    }

    static func emotionForeground(_ tier: KozmosButtonTier, _ emotion: KozmosButtonEmotion) -> Color {
        switch (tier, emotion) {
        case (.primary, .themed): return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        case (.primary, .neutral): return KozmosColors.componentsPrimaryButtonsNeutralButtonForegroundContentIdle
        case (.primary, .success): return KozmosColors.componentsPrimaryButtonsSuccessButtonForegroundContentIdle
        case (.primary, .danger): return KozmosColors.componentsPrimaryButtonsDangerButtonForegroundContentIdle
        case (.primary, .informative): return KozmosColors.componentsPrimaryButtonsInformativeButtonForegroundContentIdle
        case (.primary, .alert): return KozmosColors.componentsPrimaryButtonsAlertButtonForegroundContentIdle
        case (.secondary, .themed): return KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle
        case (.secondary, .neutral): return KozmosColors.componentsSecondaryButtonsNeutralButtonForegroundContentIdle
        case (.secondary, .success): return KozmosColors.componentsSecondaryButtonsSuccessButtonForegroundContentIdle
        case (.secondary, .danger): return KozmosColors.componentsSecondaryButtonsDangerButtonForegroundContentIdle
        case (.secondary, .informative): return KozmosColors.componentsSecondaryButtonsInformativeButtonForegroundContentIdle
        case (.secondary, .alert): return KozmosColors.componentsSecondaryButtonsAlertButtonForegroundContentIdle
        case (.subtle, _): return KozmosFillStates.subtleForeground(emotion, isPressed: false, isFocused: false)
        }
    }

    func background(disabled: Bool, isPressed: Bool = false, isFocused: Bool = false) -> Color {
        // A filled variant, an emotion's fill included, takes the pair's
        // fill, and so does ghost, so it never reads as an enabled grey
        // ghost. Outline keeps the page's fill; link gains no fill (its
        // enabled words are the theme's, so grey already differs); glass
        // keeps the glass, which is its surface, not this fill. The
        // assistant's is a ghost in this.
        if disabled {
            if variant == .ai { return KozmosDisabledLook.fill }
            return fillEmotion != nil || variant == .ghost ? KozmosDisabledLook.fill : idleBackground
        }
        guard let fillEmotion else { return idleBackground }
        if variant == .subtle {
            return KozmosFillStates.subtleBackground(fillEmotion, isPressed: isPressed, isFocused: isFocused)
        }
        return KozmosFillStates.background(fillEmotion, isPressed: isPressed, isFocused: isFocused)
    }

    /// The fill's own ink in each state: the secondary variant with no
    /// emotion is the neutral fill and draws the neutral ink, black in light
    /// and white in dark, as React and Compose do (decision 61; Olcay,
    /// 2026-10-08). It drew foreground/100, #17191C and #E8E6E3.
    func foreground(disabled: Bool, isPressed: Bool = false, isFocused: Bool = false) -> Color {
        // Every variant and emotion: the words, the icon and the spinner.
        if disabled { return KozmosDisabledLook.ink }
        guard let fillEmotion else { return idleForeground }
        if variant == .subtle {
            return KozmosFillStates.subtleForeground(fillEmotion, isPressed: isPressed, isFocused: isFocused)
        }
        return KozmosFillStates.foreground(fillEmotion, isPressed: isPressed, isFocused: isFocused)
    }

    private var idleBackground: Color {
        if let emotion, let tier {
            // Only a filled button takes the emotion's background: a bordered
            // one keeps the page's, and a text one its transparent ground.
            switch variant {
            case .outline: return KozmosColors.primitivesColorsBackground0
            case .ghost, .link: return Color.clear
            default: return Self.emotionBackground(tier, emotion)
            }
        }
        switch variant {
        case .default: return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle // Used specific component token
        case .destructive: return KozmosColors.componentsPrimaryButtonsDangerButtonBackgroundIdle
        // The page's colour, whatever the button stands on, as the web's.
        case .outline: return KozmosColors.primitivesColorsBackground0
        case .ghost, .ai: return Color.clear
        case .secondary: return KozmosColors.componentsPrimaryButtonsNeutralButtonBackgroundIdle
        case .subtle: return KozmosColors.componentsSubtleButtonsThemedButtonBackgroundIdle
        case .link: return Color.clear
        // The glass variant is the glass surface; the fill is the surface's.
        case .glass: return Color.clear
        }
    }

    private var idleForeground: Color {
        if let emotion, let tier {
            return Self.emotionForeground(tier, emotion)
        }
        switch variant {
        case .default: return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle // Semantic Token
        case .destructive: return KozmosColors.componentsPrimaryButtonsDangerButtonForegroundContentIdle
        // Decision 59: the secondary tier's words, as React and Compose draw them.
        case .outline, .ghost, .link: return KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle
        // Decision 61: the neutral fill's own ink.
        case .secondary: return KozmosColors.componentsPrimaryButtonsNeutralButtonForegroundContentIdle
        case .subtle: return KozmosColors.componentsSubtleButtonsThemedButtonForegroundContentIdle
        case .glass, .ai: return KozmosInk.default
        }
    }

    /// The outline's line, 1 wide; clear in every other variant.
    func edge(disabled: Bool) -> Color {
        // The outline's edge takes the foreground too, so the shape stays.
        if disabled, variant == .outline { return KozmosDisabledLook.ink }
        if let emotion, let tier, variant == .outline {
            return Self.emotionForeground(tier, emotion)
        }
        switch variant {
        // The words' own colour, as React's edge (GAP-561).
        case .outline: return KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle
        default: return Color.clear
        }
    }
}

/// A button's own shape, inside a target that reaches past it.
struct KozmosReachedShape: Shape {
    let reach: EdgeInsets
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }

    func path(in rect: CGRect) -> Path {
        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
            .path(in: CGRect(x: rect.minX, y: rect.minY + reach.top, width: rect.width, height: max(0, rect.height - reach.top - reach.bottom)))
    }
}

private struct KozmosButtonFillsCellKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// Set by a Kozmos layout that owns its buttons' cells — RouteSummary's
    /// actions, in `KozmosEqualColumnsLayout` — so a labelled KozmosButton
    /// fills the cell it is offered, across and down, as the web's grid
    /// stretches it. An icon button keeps its 44 square.
    var kozmosButtonFillsCell: Bool {
        get { self[KozmosButtonFillsCellKey.self] }
        set { self[KozmosButtonFillsCellKey.self] = newValue }
    }
}

extension View {
    /// A button's surface: the glass surface role for the glass variant —
    /// composed from `Semantics.Effect.glass`, as every glass surface is —
    /// or the variant's own fill and edge, the assistant's colours for one.
    @ViewBuilder
    func kozmosButtonSurface<S: InsettableShape>(
        _ style: KozmosSurfaceStyle?,
        fill: Color,
        stroke: Color,
        strokeWidth: CGFloat,
        shape: S,
        wearsAIColors: Bool = false
    ) -> some View {
        if let style {
            kozmosSurface(shape, style: style)
        } else if wearsAIColors {
            background(fill)
                .clipShape(shape)
                .overlay(KozmosAIEdge(shape: shape))
        } else {
            background(fill)
                .clipShape(shape)
                .overlay(shape.strokeBorder(stroke, lineWidth: strokeWidth))
        }
    }
}
