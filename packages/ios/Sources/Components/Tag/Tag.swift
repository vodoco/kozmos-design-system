import SwiftUI

/// What a tag means, as opposed to how it is drawn.
///
/// The product drives this axis on 33,988 tag instances across ten surfaces.
/// The colours come from `Semantics.Emotion`, which exists so a tag does not
/// have to borrow a button's tokens.
public enum KozmosEmotion {
    case neutral, themed, success, danger, informative, alert

    var surface: Color {
        switch self {
        case .neutral: return KozmosColors.semanticsEmotionNeutralSurface
        case .themed: return KozmosColors.semanticsEmotionThemedSurface
        case .success: return KozmosColors.semanticsEmotionSuccessSurface
        case .danger: return KozmosColors.semanticsEmotionDangerSurface
        case .informative: return KozmosColors.semanticsEmotionInformativeSurface
        case .alert: return KozmosColors.semanticsEmotionAlertSurface
        }
    }

    var onSurface: Color {
        switch self {
        case .neutral: return KozmosColors.semanticsEmotionNeutralOnsurface
        case .themed: return KozmosColors.semanticsEmotionThemedOnsurface
        case .success: return KozmosColors.semanticsEmotionSuccessOnsurface
        case .danger: return KozmosColors.semanticsEmotionDangerOnsurface
        case .informative: return KozmosColors.semanticsEmotionInformativeOnsurface
        case .alert: return KozmosColors.semanticsEmotionAlertOnsurface
        }
    }

    /// The emotion on the page itself, at the first step of each ramp that
    /// reaches 4.5:1 — which is not the same step for every emotion.
    var text: Color {
        switch self {
        case .neutral: return KozmosColors.semanticsEmotionNeutralText
        case .themed: return KozmosColors.semanticsEmotionThemedText
        case .success: return KozmosColors.semanticsEmotionSuccessText
        case .danger: return KozmosColors.semanticsEmotionDangerText
        case .informative: return KozmosColors.semanticsEmotionInformativeText
        case .alert: return KozmosColors.semanticsEmotionAlertText
        }
    }
}

public struct KozmosTag: View {
    let text: String
    let variant: KozmosTagVariant
    /// Unset and the variant draws as it always has; set and the emotion
    /// decides the colour, whatever the variant.
    let emotion: KozmosEmotion?
    /// The remove button's spoken name. English by default, as React's is; a
    /// product that translates passes its own.
    let removeLabel: String
    let onRemove: (() -> Void)?
    @Environment(\.kozmosAnalytics) private var trackEvent
    
    public enum KozmosTagVariant {
        case `default`, secondary, destructive, outline, success
        
        // React's recipe (`packages/react/src/recipes/tag.ts`), read through
        // to the token: secondary is `bg-secondary`, background/200;
        // destructive `bg-destructive`, the danger fill, danger 600 (decision
        // 256; it was Data.Red, a chart colour); outline no fill. Success,
        // SwiftUI's own, is the success fill, success 800, paired as the
        // destructive fill is (the audit of 13 Dec: white on Data.Teal read
        // 3.74:1).
        var backgroundColor: Color {
            switch self {
            // Decision 59: a prominent fill, the theme fill.
            case .default: return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
            case .secondary: return KozmosColors.primitivesColorsBackground200
            case .destructive: return KozmosColors.primitivesColorsEmotionalDanger600
            case .outline: return Color.clear
            case .success: return KozmosColors.primitivesColorsEmotionalSuccess800
            }
        }

        // On the status fills, foreground/1000, React's
        // `text-destructive-foreground`: white on them in light, black in
        // dark, 5.19:1 and 6.19:1 on danger 600, 5.02:1 and 15.31:1 on
        // success 800. Secondary and outline words are the page's foreground,
        // foreground/0, as React's `text-secondary-foreground` and
        // `text-foreground` are: they were foreground/900, 1.00:1 on the
        // secondary fill and 1.27:1 on white (the audit of 13 Dec).
        var foregroundColor: Color {
            switch self {
            // The theme foreground on the theme fill, white in both themes:
            // background/0 turned black on it in the dark (3.74:1).
            case .default: return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle
            case .destructive, .success: return KozmosColors.primitivesColorsForeground1000
            case .secondary, .outline: return KozmosInk.default
            }
        }
    }
    
    public init(
        _ text: String,
        variant: KozmosTagVariant = .default,
        emotion: KozmosEmotion? = nil,
        removeLabel: String = "Remove",
        onRemove: (() -> Void)? = nil
    ) {
        self.text = text
        self.variant = variant
        self.emotion = emotion
        self.removeLabel = removeLabel
        self.onRemove = onRemove
    }

    private var resolvedBackground: Color {
        guard let emotion else { return variant.backgroundColor }
        return variant == .outline ? Color.clear : emotion.surface
    }

    private var resolvedForeground: Color {
        guard let emotion else { return variant.foregroundColor }
        return variant == .outline ? emotion.text : emotion.onSurface
    }

    /// An outline's edge: the container edge, `--semantics-border-subtle`,
    /// as React's bare `border` draws it, or the emotion's text colour with
    /// an emotion. It was the words' colour at 30 %.
    private var resolvedEdge: Color {
        guard variant == .outline else { return Color.clear }
        return emotion?.text ?? KozmosColors.semanticsBorderSubtle
    }
    
    /// From the Tag's end to its words: the web's and Figma's line of 1 and 10
    /// of padding, with an edge drawn or without.
    private static let side: CGFloat = 11

    public var body: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
            Text(text)
                .kozmosFont(.caption, weight: .semibold)
                .foregroundColor(resolvedForeground)
            
            if let onRemove = onRemove {
                // Named in the product's words: VoiceOver read the symbol's
                // own "Close". The glyph is drawn about 12pt; SwiftUI's hit
                // testing already gives it a 24pt target, which
                // testTagRemoveIsNamedRemoveWithA24PointTarget taps.
                Button {
                    trackEvent(KozmosAnalyticsEvent(eventName: "tag_removed", component: "Tag", properties: ["label": text]))
                    onRemove()
                } label: {
                    // Pointr's x-close at 12, as the web's (decision 253).
                    KozmosCloseMark(size: 12)
                        .foregroundColor(resolvedForeground)
                        // A 16 box, as the web's and Compose's remove disc,
                        // so the end below can sit it concentric.
                        .frame(width: 16, height: 16)
                }
                .kozmosBorderlessButtonStyle(hoverShape: Circle())
                .accessibilityLabel(removeLabel)
            }
        }
        // 24 tall, removable or not, as every platform and Figma draw it
        // (decision 239): a 16 line inside 4 above and below. The caption's
        // own line is about 14, so a Tag with no remove drew 22.
        .frame(minHeight: KozmosDimensions.primitivesLayoutSizing200)
        .padding(.leading, Self.side)
        // A remove at the end sits concentric with the Tag's round end
        // (decision 238): as far from the end as from the top and bottom,
        // the vertical padding.
        .padding(.trailing, onRemove == nil ? Self.side : KozmosDimensions.primitivesLayoutSpacing50)
        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing50)
        .background(resolvedBackground)
        // Round ends whatever the text's size, as the web's: a radius of 12
        // was a pill's at 24 tall and no taller.
        .clipShape(Capsule())
        .overlay(
            Capsule()
                .strokeBorder(resolvedEdge, lineWidth: variant == .outline ? 1 : 0)
        )
    }
}
