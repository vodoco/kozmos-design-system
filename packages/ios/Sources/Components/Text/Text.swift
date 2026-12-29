import SwiftUI

/// Which step of the type ramp a piece of text sits on.
///
/// Mirrors `KozmosTypography`, so a caller picks a named step rather than
/// reaching past the component for `.font(...)`. Each is the web's size on the
/// web's line at the default text size, and grows with the reader's.
public enum KozmosTextStyle: String, CaseIterable, Sendable {
    /// The one display size, 48pt bold (decision 203), for a
    /// marketing-style headline such as a sign-in hero; above every heading
    /// level. `KozmosText` grows it with Dynamic Type as Heading 1 grows.
    case display
    /// 24 on 32.
    case title2
    /// 20 on 28.
    case title3
    /// 16 on 24, semibold.
    case headline
    /// 16 on 24.
    case body
    /// 14 on 20.
    case subheadline
    /// 13 on 17.5.
    case footnote
    /// 12 on 16.
    case caption
    /// 11 on 14.
    case caption2

    /// The step it draws, and its weight unless the caller gives one.
    var step: KozmosTextStep {
        switch self {
        case .display: return .display
        case .title2: return .heading3
        case .title3: return .title
        case .headline, .body: return .body
        case .subheadline: return .small
        case .footnote: return .footnote
        case .caption: return .caption
        case .caption2: return .tiny
        }
    }

    var weight: Font.Weight {
        switch self {
        case .display: return .bold
        case .headline: return .semibold
        default: return .regular
        }
    }
}

/// What the text is doing, rather than what colour it is.
public enum KozmosTextTone: String, CaseIterable, Sendable {
    /// Ordinary reading text.
    case `default`
    /// Supporting text: captions, counts, secondary lines. Foreground/400,
    /// and on a glass surface the foreground colour (decision 48).
    case muted
    /// Text carrying the brand colour, for emphasis inside a sentence.
    case brand
    case success
    case warning
    case danger
    /// For text sitting on a filled brand surface, the theme fill: the theme
    /// foreground, white in both appearances (decision 59).
    case onEmphasis
    /// For text sitting on a filled danger surface: background/0, white in
    /// light and black in the dark, where the danger fill is light. The
    /// Primary Buttons danger fill, under a destructive Button, IconButton,
    /// Badge or Counter, is #B01736 in light (white reads 6.95:1) and #EE7E95
    /// in the dark (black 8.05:1, white 2.61:1); danger 600, under a checked
    /// Switch in error, is #D41C42 (white 5.19:1) and #E95A77 (black 6.19:1,
    /// white 3.39:1).
    case onDanger

    var color: Color {
        switch self {
        case .default: return KozmosInk.default
        case .muted: return KozmosColors.primitivesColorsForeground400
        // Theme-coloured text on a surface: theme 600 (decision 59).
        case .brand: return KozmosColors.primitivesColorsTheme600
        // The emotions' text roles, as React's `color="destructive"` is
        // (decision 250): each ramp's 600 read 2.8:1 (success) and 1.9:1
        // (alert) on white.
        case .success: return KozmosColors.semanticsEmotionSuccessText
        case .warning: return KozmosColors.semanticsEmotionAlertText
        case .danger: return KozmosColors.semanticsEmotionDangerText
        // Split on 2026-10-07 (Olcay): background/0 turned black on the theme
        // fill in the dark (3.74:1), and no one colour reads on both fills there.
        case .onEmphasis: return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        case .onDanger: return KozmosColors.primitivesColorsBackground0
        }
    }
}

/// A run of text on the design system's type ramp.
///
/// Previously this took a string and nothing else, hard-coding
/// `KozmosTypography.body` — so anything that was not body copy had to reach
/// past it to a raw `Text` and set the font by hand, which is how a type ramp
/// stops being one. Style and tone are named here instead.
public struct KozmosText: View {
    let text: String
    let style: KozmosTextStyle
    let tone: KozmosTextTone
    let weight: Font.Weight?
    let lineLimit: Int?

    public init(
        _ text: String,
        style: KozmosTextStyle = .body,
        tone: KozmosTextTone = .default,
        weight: Font.Weight? = nil,
        lineLimit: Int? = nil
    ) {
        self.text = text
        self.style = style
        self.tone = tone
        self.weight = weight
        self.lineLimit = lineLimit
    }

    @ViewBuilder
    public var body: some View {
        let drawn = Text(text).kozmosFont(style.step, weight: weight ?? style.weight)
        if tone == .muted {
            // Muted words read the surface they sit on, as the parts' muted
            // lines do: on glass the foreground colour, so they read at 4.5:1
            // over any map (decision 48), and foreground/400 elsewhere. As the
            // web's `Text color="muted"` does (#416, GAP-203).
            drawn.kozmosMutedText().lineLimit(lineLimit)
        } else {
            drawn.foregroundColor(tone.color).lineLimit(lineLimit)
        }
    }
}
