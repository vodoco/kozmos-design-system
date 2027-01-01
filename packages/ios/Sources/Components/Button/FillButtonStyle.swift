import SwiftUI

/// A prominent fill through a press and keyboard focus: the Primary Buttons
/// tokens of the fill's emotion, at rest, pressed and focused, for the fill
/// and for what sits on it (decision 59; Olcay, 2026-10-07). The theme fill
/// presses to #0D44C2 and focuses to #1051E8; the danger fill, under a
/// destructive part, to #8C132B and #D41C42 in light; each emotion to its
/// own, as React and Compose draw them. Kept apart from the views so the
/// choice can be read without drawing a press, which nothing but a finger
/// can make.
enum KozmosFillStates {
    /// The fill. A press wins over focus, as it is the newer thing the person did.
    static func background(_ emotion: KozmosButtonEmotion, isPressed: Bool, isFocused: Bool) -> Color {
        switch emotion {
        case .themed:
            if isPressed { return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundFocus }
            return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
        case .neutral:
            if isPressed { return KozmosColors.componentsPrimaryButtonsNeutralButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsNeutralButtonBackgroundFocus }
            return KozmosColors.componentsPrimaryButtonsNeutralButtonBackgroundIdle
        case .success:
            if isPressed { return KozmosColors.componentsPrimaryButtonsSuccessButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsSuccessButtonBackgroundFocus }
            return KozmosColors.componentsPrimaryButtonsSuccessButtonBackgroundIdle
        case .danger:
            if isPressed { return KozmosColors.componentsPrimaryButtonsDangerButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsDangerButtonBackgroundFocus }
            return KozmosColors.componentsPrimaryButtonsDangerButtonBackgroundIdle
        case .informative:
            if isPressed { return KozmosColors.componentsPrimaryButtonsInformativeButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsInformativeButtonBackgroundFocus }
            return KozmosColors.componentsPrimaryButtonsInformativeButtonBackgroundIdle
        case .alert:
            if isPressed { return KozmosColors.componentsPrimaryButtonsAlertButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsAlertButtonBackgroundFocus }
            return KozmosColors.componentsPrimaryButtonsAlertButtonBackgroundIdle
        }
    }

    /// What sits on the fill in the same state.
    static func foreground(_ emotion: KozmosButtonEmotion, isPressed: Bool, isFocused: Bool) -> Color {
        switch emotion {
        case .themed:
            if isPressed { return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentFocus }
            return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        case .neutral:
            if isPressed { return KozmosColors.componentsPrimaryButtonsNeutralButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsNeutralButtonForegroundContentFocus }
            return KozmosColors.componentsPrimaryButtonsNeutralButtonForegroundContentIdle
        case .success:
            if isPressed { return KozmosColors.componentsPrimaryButtonsSuccessButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsSuccessButtonForegroundContentFocus }
            return KozmosColors.componentsPrimaryButtonsSuccessButtonForegroundContentIdle
        case .danger:
            if isPressed { return KozmosColors.componentsPrimaryButtonsDangerButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsDangerButtonForegroundContentFocus }
            return KozmosColors.componentsPrimaryButtonsDangerButtonForegroundContentIdle
        case .informative:
            if isPressed { return KozmosColors.componentsPrimaryButtonsInformativeButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsInformativeButtonForegroundContentFocus }
            return KozmosColors.componentsPrimaryButtonsInformativeButtonForegroundContentIdle
        case .alert:
            if isPressed { return KozmosColors.componentsPrimaryButtonsAlertButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsPrimaryButtonsAlertButtonForegroundContentFocus }
            return KozmosColors.componentsPrimaryButtonsAlertButtonForegroundContentIdle
        }
    }

    /// The subtle Button's fill (GAP-200, decision 135): the Subtle Buttons
    /// tokens of its emotion, theme 0 at rest, 100 focused and 200 pressed for
    /// the theme, as React and Compose draw them. There is no hover here: a
    /// pointer's hover on an iPad or a Mac is the system's hover effect.
    static func subtleBackground(_ emotion: KozmosButtonEmotion, isPressed: Bool, isFocused: Bool) -> Color {
        switch emotion {
        case .themed:
            if isPressed { return KozmosColors.componentsSubtleButtonsThemedButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsThemedButtonBackgroundFocus }
            return KozmosColors.componentsSubtleButtonsThemedButtonBackgroundIdle
        case .neutral:
            if isPressed { return KozmosColors.componentsSubtleButtonsNeutralButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsNeutralButtonBackgroundFocus }
            return KozmosColors.componentsSubtleButtonsNeutralButtonBackgroundIdle
        case .success:
            if isPressed { return KozmosColors.componentsSubtleButtonsSuccessButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsSuccessButtonBackgroundFocus }
            return KozmosColors.componentsSubtleButtonsSuccessButtonBackgroundIdle
        case .danger:
            if isPressed { return KozmosColors.componentsSubtleButtonsDangerButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsDangerButtonBackgroundFocus }
            return KozmosColors.componentsSubtleButtonsDangerButtonBackgroundIdle
        case .informative:
            if isPressed { return KozmosColors.componentsSubtleButtonsInformativeButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsInformativeButtonBackgroundFocus }
            return KozmosColors.componentsSubtleButtonsInformativeButtonBackgroundIdle
        case .alert:
            if isPressed { return KozmosColors.componentsSubtleButtonsAlertButtonBackgroundPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsAlertButtonBackgroundFocus }
            return KozmosColors.componentsSubtleButtonsAlertButtonBackgroundIdle
        }
    }

    /// The subtle Button's words, which step with its fill: theme 600 on
    /// theme 0, 700 focused and 800 pressed, as 600 on 100 reads 4.41:1.
    static func subtleForeground(_ emotion: KozmosButtonEmotion, isPressed: Bool, isFocused: Bool) -> Color {
        switch emotion {
        case .themed:
            if isPressed { return KozmosColors.componentsSubtleButtonsThemedButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsThemedButtonForegroundContentFocus }
            return KozmosColors.componentsSubtleButtonsThemedButtonForegroundContentIdle
        case .neutral:
            if isPressed { return KozmosColors.componentsSubtleButtonsNeutralButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsNeutralButtonForegroundContentFocus }
            return KozmosColors.componentsSubtleButtonsNeutralButtonForegroundContentIdle
        case .success:
            if isPressed { return KozmosColors.componentsSubtleButtonsSuccessButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsSuccessButtonForegroundContentFocus }
            return KozmosColors.componentsSubtleButtonsSuccessButtonForegroundContentIdle
        case .danger:
            if isPressed { return KozmosColors.componentsSubtleButtonsDangerButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsDangerButtonForegroundContentFocus }
            return KozmosColors.componentsSubtleButtonsDangerButtonForegroundContentIdle
        case .informative:
            if isPressed { return KozmosColors.componentsSubtleButtonsInformativeButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsInformativeButtonForegroundContentFocus }
            return KozmosColors.componentsSubtleButtonsInformativeButtonForegroundContentIdle
        case .alert:
            if isPressed { return KozmosColors.componentsSubtleButtonsAlertButtonForegroundContentPressed }
            if isFocused { return KozmosColors.componentsSubtleButtonsAlertButtonForegroundContentFocus }
            return KozmosColors.componentsSubtleButtonsAlertButtonForegroundContentIdle
        }
    }
}

private struct KozmosButtonIsPressedKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// Whether the Kozmos button whose label this is is under a press: set by
    /// `KozmosFillButtonStyle`, read by `KozmosButtonInteractionReader`.
    /// The style adds its own press to whatever is already set, so a test can
    /// draw a pressed button by setting it around one.
    var kozmosButtonIsPressed: Bool {
        get { self[KozmosButtonIsPressedKey.self] }
        set { self[KozmosButtonIsPressedKey.self] = newValue }
    }
}

/// The button style of a part that is a prominent fill. While it is drawn as
/// the fill it draws nothing itself and hands its label the press, which the
/// label draws with the fill's pressed token: SwiftUI's own press, a
/// highlight over the fill, is gone. While it is not — a filled map control
/// that is off, on the page's surface — it dims the label under a press as
/// the plain style does, so one style serves the part in both states and a
/// toggle never swaps its button under the finger or VoiceOver's cursor.
///
/// Layout, the hit area (the label's own drawing), the button's traits and a
/// disabled part's look stay the part's: it dims nothing, so a Button drawn
/// from the disabled pair (decision 197) is drawn at full strength. On an iPad with a pointer, and on a
/// Mac, the label keeps the pointer's hover effect, in `hoverShape`, which
/// SwiftUI gives its own styles and not a custom one.
struct KozmosFillButtonStyle<HoverShape: Shape>: ButtonStyle {
    /// What the plain style draws a pressed label at: measured on iPhone 17
    /// Pro, iOS 26.5, black on white read #404040 and white on black #BFBFBF.
    static var plainPressedOpacity: Double { 0.75 }

    /// Whether the part is drawn as its fill now.
    var drawsFill = true
    let hoverShape: HoverShape

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .transformEnvironment(\.kozmosButtonIsPressed) { $0 = $0 || drawsFill && configuration.isPressed }
            .opacity(!drawsFill && configuration.isPressed ? Self.plainPressedOpacity : 1)
            .kozmosPointerHover(hoverShape)
    }
}

/// The plain style's press and the pointer's hover, with no disabled look of
/// its own: every part draws that itself, in the greys of
/// `KozmosDisabledLook`. SwiftUI's plain style draws a disabled button's
/// label at half by itself (measured on iPhone 17 Pro, iOS 26.5, and on a
/// Mac), which would fade a grey already picked, so no part uses it. The
/// disabled button stays disabled: it takes no touch and VoiceOver hears it dimmed.
struct KozmosPlainPressButtonStyle<HoverShape: Shape>: ButtonStyle {
    let hoverShape: HoverShape

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .opacity(configuration.isPressed ? KozmosFillButtonStyle<HoverShape>.plainPressedOpacity : 1)
            .kozmosPointerHover(hoverShape)
    }
}

/// The style of a Kozmos button with no fill: a ghost, outline, link or
/// glass Button or IconButton, and a part's close, remove, stepper or text
/// action, on a Mac. SwiftUI's own styles are not iOS's there: its
/// automatic style, which is borderless on iOS and iPadOS, is AppKit's
/// bordered push button on macOS and on Mac-idiom Catalyst, a grey bezel
/// with padding of its own drawn round the part and making it bigger; and
/// its borderless style is AppKit's too, which draws a label's own words
/// grey and which `ImageRenderer` cannot draw (measured on a Mac,
/// 15 Dec 2026). So a Mac gets this: the label and nothing round it,
/// dimmed under a press as the plain style dims it, and with no disabled
/// look of its own, as iOS's borderless style draws a label that sets its
/// colours (a disabled part draws itself from the disabled pair, decision
/// 197). It sets no colour: one set on the button from outside, as
/// NumberInput sets its steppers' and PasswordInput its eye's, is what the
/// label is drawn in, as iOS's borderless style lets it be. A style's own
/// colour would be nearer the label and win over it. A label that wants the
/// tint, which iOS's borderless style gives words with no colour of their
/// own, names it.
///
/// A press anywhere in the label's frame is the button's, as iOS's borderless
/// style takes it: a style of one's own takes a press only where the label
/// draws, so a ghost's went through between its icon's lines (GAP-574).
struct KozmosBorderlessButtonStyle<HoverShape: Shape>: ButtonStyle {
    let hoverShape: HoverShape

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            // Behind the label, so what a label takes outside its frame stays.
            .background(Color.clear.contentShape(Rectangle()))
            .opacity(configuration.isPressed ? KozmosFillButtonStyle<HoverShape>.plainPressedOpacity : 1)
            .kozmosPointerHover(hoverShape)
    }
}

#if os(iOS) && !targetEnvironment(macCatalyst)
/// SwiftUI's borderless style with the pointer's hover it has none of
/// (GAP-642), put on inside the button, where a disabled one knows it is.
private struct KozmosSystemBorderlessButtonStyle<HoverShape: Shape>: PrimitiveButtonStyle {
    let hoverShape: HoverShape

    func makeBody(configuration: Configuration) -> some View {
        Button(configuration).buttonStyle(.borderless).kozmosPointerHover(hoverShape)
    }
}
#endif

#if os(iOS)
private struct KozmosPointerHover<HoverShape: Shape>: ViewModifier {
    let shape: HoverShape
    @Environment(\.isEnabled) private var isEnabled

    @ViewBuilder func body(content: Content) -> some View {
        let shaped = content.contentShape(.hoverEffect, shape)
        // A disabled part has nothing to press, and takes no pointer.
        if #available(iOS 17.0, *) { shaped.hoverEffect(.automatic, isEnabled: isEnabled) } else { shaped.hoverEffect(.automatic) }
    }
}
#endif

extension View {
    /// The pointer's hover effect in `shape`, where there is a pointer to hover.
    @ViewBuilder
    func kozmosPointerHover<S: Shape>(_ shape: S) -> some View {
        #if os(iOS)
        modifier(KozmosPointerHover(shape: shape))
        #else
        self
        #endif
    }

    /// The fill's style when `fillEmotion` is set, and the borderless one
    /// otherwise: a Kozmos button always has a style of its own, so it never
    /// takes SwiftUI's automatic one, a bordered push button on a Mac.
    /// Callers decide it from what does not change while the part is on
    /// screen — its variant and emotion — so the button is never rebuilt
    /// under someone's finger or VoiceOver's cursor.
    @ViewBuilder
    func kozmosFillButtonStyle<S: Shape>(_ fillEmotion: KozmosButtonEmotion?, hoverShape: S) -> some View {
        if fillEmotion != nil {
            buttonStyle(KozmosFillButtonStyle(hoverShape: hoverShape))
        } else {
            kozmosBorderlessButtonStyle(hoverShape: hoverShape)
        }
    }

    /// A button with no fill and no edge of the style's own: on iOS and
    /// iPadOS SwiftUI's borderless style, which its automatic style drew
    /// there, with the pointer's hover it gives nothing of (GAP-642); on
    /// macOS and Mac Catalyst
    /// `KozmosBorderlessButtonStyle`, which draws the same label with no
    /// bezel round it.
    @ViewBuilder
    func kozmosBorderlessButtonStyle<S: Shape>(hoverShape: S) -> some View {
        #if os(iOS) && !targetEnvironment(macCatalyst)
        buttonStyle(KozmosSystemBorderlessButtonStyle(hoverShape: hoverShape))
        #else
        buttonStyle(KozmosBorderlessButtonStyle(hoverShape: hoverShape))
        #endif
    }

    /// The borderless style, hovered as a rectangle where there is a pointer.
    func kozmosBorderlessButtonStyle() -> some View {
        kozmosBorderlessButtonStyle(hoverShape: Rectangle())
    }

    /// The style of a `Menu` whose trigger Kozmos draws: its label and
    /// nothing round it, at the label's own size, as iOS draws a `Menu`. On
    /// iOS and iPadOS that is the system's automatic menu style, set here so
    /// that a menu style an app sets round a part does not reach it; nothing
    /// there changes. On macOS and Mac Catalyst the automatic style is
    /// AppKit's pull-down button, a bezel and an indicator round a label
    /// AppKit draws at its own size (measured on a Mac, 15 Dec 2026), so
    /// there the menu is a button in `KozmosBorderlessButtonStyle`, with no
    /// indicator.
    @ViewBuilder
    func kozmosMenuTriggerStyle<S: Shape>(hoverShape: S) -> some View {
        #if os(iOS) && !targetEnvironment(macCatalyst)
        menuStyle(.automatic)
        #else
        menuStyle(.button)
            .buttonStyle(KozmosBorderlessButtonStyle(hoverShape: hoverShape))
            .menuIndicator(.hidden)
        #endif
    }

    /// A `Menu` drawn as a button in `style` on every platform, as a ghost
    /// Select's is, so its press draws what the part draws; on macOS and Mac
    /// Catalyst with no indicator.
    @ViewBuilder
    func kozmosMenuTriggerStyle<Style: ButtonStyle>(_ style: Style) -> some View {
        #if os(iOS) && !targetEnvironment(macCatalyst)
        menuStyle(.button).buttonStyle(style)
        #else
        menuStyle(.button).buttonStyle(style).menuIndicator(.hidden)
        #endif
    }
}

/// A filled part's label, given its button's press and keyboard focus.
/// `isFocused` is read here, inside the label, where the nearest focusable
/// ancestor is the button: on an iPad with a keyboard, or a Mac.
struct KozmosButtonInteractionReader<Content: View>: View {
    @Environment(\.kozmosButtonIsPressed) private var isPressed
    @Environment(\.isFocused) private var isFocused
    let content: (_ isPressed: Bool, _ isFocused: Bool) -> Content

    init(@ViewBuilder content: @escaping (_ isPressed: Bool, _ isFocused: Bool) -> Content) {
        self.content = content
    }

    var body: some View {
        content(isPressed, isFocused)
    }
}
