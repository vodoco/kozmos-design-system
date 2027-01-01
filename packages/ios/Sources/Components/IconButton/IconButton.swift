import SwiftUI

public enum KozmosIconButtonVariant {
    case `default`
    case destructive
    case outline
    case secondary
    case ghost
    case link
    case glass
    /// For what calls the assistant (GAP-532), as `KozmosButtonVariant.ai`:
    /// AISearchButton's colours, still, as its edge and on its icon.
    case ai
}

public enum KozmosIconButtonSize {
    case `default`
    case sm
    case lg
}

public struct KozmosIconButton: View {
    let iconName: String
    let variant: KozmosIconButtonVariant
    let size: KozmosIconButtonSize
    let isDisabled: Bool
    let isLoading: Bool
    let counter: Int?
    let counterLabel: (Int) -> String
    let emotion: KozmosButtonEmotion?
    let action: () -> Void
    /// A part's own mark, at the size its web twin draws it, in place of the
    /// one `iconName` names: a close, AIInputBar's send.
    private var mark: KozmosPartMark?
    /// A circle in place of the button's own corner: see `round()`.
    private var isRound = false
    /// One of a place's buttons: see `forPlace()`.
    private var isPlaceButton = false
    /// False under a `.disabled` set round the button: drawn as `isDisabled` is.
    @Environment(\.isEnabled) private var isEnabled
    @KozmosGenericClick private var tellClick

    /// - Parameters:
    ///   - iconName: A Kozmos icon's name, as `KozmosIcon` takes it:
    ///     `"settings-01"`. A name Kozmos does not know draws the SF Symbol of
    ///     that name, for an app's own.
    ///   - counter: A count at the button's top-end corner (GAP-197): the tours
    ///     left on a help button, unread notices. Drawn as `KozmosCounter` is,
    ///     small, in the theme fill (`.brand`), not a `KozmosBadge`, which is a
    ///     status (decision 93). Its bottom edge is on the button's centre line
    ///     and its leading edge 2 past it, so it covers the icon's top-trailing
    ///     corner, and the top-left right to left. VoiceOver reads the count
    ///     as the button's value, after its name: "Help, 3". The number drawn
    ///     is hidden, so it is not read twice. `nil`, the default, draws no
    ///     counter: pass `nil` rather than 0 to hide it.
    ///   - counterLabel: What the count is read as, in the product's language:
    ///     `{ "\($0) tours left" }`. The number alone by default. React's
    ///     `counterSeparator` has no counterpart: VoiceOver pauses between a
    ///     name and a value itself.
    ///   - emotion: What the button means (decision 61, GAP-430), Button's
    ///     own rule: a filled variant takes the emotion's fill, an outline, a
    ///     ghost and a link its words' colour, and glass neither.
    public init(
        iconName: String,
        variant: KozmosIconButtonVariant = .ghost,
        size: KozmosIconButtonSize = .default,
        isDisabled: Bool = false,
        isLoading: Bool = false,
        counter: Int? = nil,
        counterLabel: @escaping (Int) -> String = { String($0) },
        emotion: KozmosButtonEmotion? = nil,
        action: @escaping () -> Void
    ) {
        self.iconName = iconName
        self.variant = variant
        self.size = size
        self.isDisabled = isDisabled
        self.isLoading = isLoading
        self.counter = counter
        self.counterLabel = counterLabel
        self.emotion = emotion
        self.action = action
    }

    /// A part's close, remove or clear: Pointr's `x-close`, as Figma and the
    /// web draw it (decision 253), at `closeMarkSize`, its web twin's size.
    init(
        closeMarkSize: CGFloat,
        variant: KozmosIconButtonVariant = .ghost,
        size: KozmosIconButtonSize = .default,
        action: @escaping () -> Void
    ) {
        self.init(mark: KozmosPartMark("x-close", size: closeMarkSize), variant: variant, size: size, action: action)
    }

    /// A part's own mark, at the size its web twin draws it: AIInputBar's send
    /// is `Send01` at 20. It names nothing, so the part names the button.
    init(
        mark: KozmosPartMark,
        variant: KozmosIconButtonVariant = .ghost,
        size: KozmosIconButtonSize = .default,
        isDisabled: Bool = false,
        emotion: KozmosButtonEmotion? = nil,
        action: @escaping () -> Void
    ) {
        self.init(iconName: "", variant: variant, size: size, isDisabled: isDisabled, emotion: emotion, action: action)
        self.mark = mark
    }
    
    /// A circle, for a part whose web twin is one: AIInputBar's send alone,
    /// beside its round field.
    func round() -> KozmosIconButton {
        var button = self
        button.isRound = true
        return button
    }

    /// An outline drawn as a place's buttons are, black in the subtle edge
    /// (decisions 303 and 319): the gallery's arrows, a route preview's Back,
    /// and the close of route setup, WayfindingCard and the assistant.
    func forPlace() -> KozmosIconButton {
        var button = self
        button.isPlaceButton = true
        return button
    }

    /// A Button's own corner, 16 and smooth, at every size (decision 302): the
    /// fill, the edge, the glass and a pointer's hover all take it.
    private var shape: RoundedRectangle {
        isRound ? RoundedRectangle(cornerRadius: side / 2, style: .circular)
            : RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
    }

    public var body: some View {
        Button {
            // A place's button is React's neutral outline.
            tellClick("\(variant)", isPlaceButton ? .neutral : emotion)
            action()
        } label: {
            KozmosButtonInteractionReader { isPressed, isFocused in
                let foregroundColor = self.foregroundColor(isPressed: isPressed, isFocused: isFocused)
                Group {
                    if isLoading {
                        // The system's arc at the small size, taking the control's
                        // own foreground — one drawing on all four platforms
                        // (2026-09-22). Hidden from assistive technology: the
                        // control is disabled and already named.
                        KozmosSpinner(size: .sm, color: foregroundColor)
                            .accessibilityHidden(true)
                    } else if variant == .ai {
                        icon.modifier(KozmosAIMark(ink: drawsDisabled ? foregroundColor : nil))
                    } else {
                        icon
                    }
                }
                .foregroundColor(foregroundColor)
                // The large size is the prototype's 48: Filters and the AI search beside a 44 field.
                .frame(width: side, height: side)
                .kozmosButtonSurface(
                    variant == .glass ? .glass : nil,
                    fill: backgroundColor(isPressed: isPressed, isFocused: isFocused),
                    stroke: borderColor,
                    strokeWidth: variant == .outline ? 1 : 0,
                    shape: shape,
                    wearsAIColors: variant == .ai && !drawsDisabled
                )
                .overlay(alignment: .topLeading) { counterMark }
            }
        }
        .disabled(isDisabled || isLoading)
        // The count is the button's value: VoiceOver says the name a caller
        // gives with `accessibilityLabel`, then the count, as React's name
        // reads "Help, 3".
        // An empty value is no value: a button with no counter reads as it
        // did, and one whose count comes and goes keeps its identity.
        .accessibilityValue(Text(verbatim: counter.map(counterLabel) ?? ""))
        // Disabled, it is drawn from the disabled pair (decision 197), not at
        // half. Loading, it takes no touch but keeps its variant's look.
        .kozmosFillButtonStyle(fillEmotion, hoverShape: shape)
    }

    /// The part's own mark, or the one the icon's name gives.
    @ViewBuilder private var icon: some View {
        if let mark {
            mark
        } else {
            KozmosGivenMark(iconName, size: iconSize, symbolFont: .system(size: iconSize, weight: .medium))
        }
    }

    private var side: CGFloat { size == .lg ? 48 : 44 }

    /// The counter (GAP-197), as React's `.kozmos-icon-button-counter`: its
    /// bottom edge on the button's centre line and its leading edge 2 past
    /// it, at every size. On a disabled button it is the disabled pair
    /// inverted (decision 197): its pill the disabled foreground and its
    /// digits the disabled fill, 4.80:1 in light and 6.51:1 in dark. It
    /// takes no tap and VoiceOver skips it. Its number grows with the reader's
    /// text size two sizes up and no further: the button does not grow, and a
    /// larger pill covers the icon. VoiceOver has the count as the value.
    @ViewBuilder private var counterMark: some View {
        if let counter {
            KozmosCounter(String(counter), tone: .brand, size: .sm,
                          fill: drawsDisabled ? KozmosDisabledLook.count : nil)
                .dynamicTypeSize(...DynamicTypeSize.xxLarge)
                .fixedSize()
                // From the top-leading corner: half the button and 2 across,
                // and down to where its 18 ends on the centre line. Leading
                // padding is mirrored right to left, as React's inset-inline is.
                .padding(.leading, side / 2 + 2)
                .padding(.top, side / 2 - 18)
                .allowsHitTesting(false)
                .accessibilityHidden(true)
        }
    }

    /// The emotion whose Primary Buttons tokens fill the button at rest,
    /// pressed and focused: the default variant is the theme fill, the
    /// destructive the danger and the secondary the neutral, as in Compose.
    /// The others are borderless (`kozmosBorderlessButtonStyle`): iOS's own
    /// press, and no bezel on a Mac.
    var fillEmotion: KozmosButtonEmotion? {
        switch variant {
        case .default: return emotion ?? .themed
        case .destructive: return emotion ?? .danger
        case .secondary: return emotion ?? .neutral
        case .outline, .ghost, .link, .glass, .ai: return nil
        }
    }

    /// Disabled, or disabled from outside: drawn from the disabled pair
    /// (decision 197, GAP-218), as Button is. Loading alone keeps the
    /// variant's look; disabled and loading draws the pair.
    var drawsDisabled: Bool { isDisabled || !isEnabled }

    private func backgroundColor(isPressed: Bool, isFocused: Bool) -> Color {
        if isPlaceButton { return KozmosPlaceButtonLook.fill(disabled: drawsDisabled) }
        // A filled variant takes the pair's fill, and so does ghost, the
        // icon-only default, so it never reads as an enabled grey ghost.
        // An outline keeps the page's fill; link and glass gain none. The
        // assistant's is a ghost in this.
        if drawsDisabled {
            if variant == .ai { return KozmosDisabledLook.fill }
            return fillEmotion != nil || variant == .ghost ? KozmosDisabledLook.fill : backgroundColor
        }
        guard let fillEmotion else { return backgroundColor }
        return KozmosFillStates.background(fillEmotion, isPressed: isPressed, isFocused: isFocused)
    }

    /// The fill's own ink in each state: the secondary variant is the
    /// neutral fill and draws the neutral ink, black in light and white in
    /// dark, as React and Compose do (decision 61; Olcay, 2026-10-08). It
    /// drew foreground/100, #17191C and #E8E6E3.
    private func foregroundColor(isPressed: Bool, isFocused: Bool) -> Color {
        if isPlaceButton { return KozmosPlaceButtonLook.ink(disabled: drawsDisabled) }
        if drawsDisabled { return KozmosDisabledLook.ink }
        guard let fillEmotion else { return foregroundColor }
        return KozmosFillStates.foreground(fillEmotion, isPressed: isPressed, isFocused: isFocused)
    }

    private var iconSize: CGFloat {
        switch size {
        case .sm: return 14
        case .lg: return 20
        case .default: return 16
        }
    }

    private var backgroundColor: Color {
        switch variant {
        case .default: return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
        case .destructive: return KozmosColors.componentsPrimaryButtonsDangerButtonBackgroundIdle
        case .secondary: return KozmosColors.componentsPrimaryButtonsNeutralButtonBackgroundIdle
        // The page's colour, whatever the button stands on, as the web's.
        case .outline: return KozmosColors.primitivesColorsBackground0
        case .ghost, .link, .ai: return Color.clear
        // The glass variant is the glass surface; the fill is the surface's.
        case .glass: return Color.clear
        }
    }

    private var foregroundColor: Color {
        switch variant {
        case .default: return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        case .destructive: return KozmosColors.componentsPrimaryButtonsDangerButtonForegroundContentIdle
        // Decision 61: the neutral fill's own ink.
        case .secondary: return KozmosColors.componentsPrimaryButtonsNeutralButtonForegroundContentIdle
        // Decision 59: the secondary tier's words, as React and Compose draw them.
        case .outline, .ghost, .link: return KozmosButtonLook.emotionForeground(.secondary, emotion ?? .themed)
        case .glass, .ai: return KozmosInk.default
        }
    }

    private var borderColor: Color {
        if isPlaceButton { return KozmosPlaceButtonLook.edge(disabled: drawsDisabled) }
        if drawsDisabled, variant == .outline { return KozmosDisabledLook.ink }
        switch variant {
        // The words' own colour, as React's edge (GAP-561).
        case .outline: return foregroundColor
        default: return Color.clear
        }
    }
}

