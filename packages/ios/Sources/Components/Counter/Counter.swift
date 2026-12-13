import SwiftUI

public enum KozmosCounterTone {
    case neutral
    case brand
    case destructive
    case inverse
}

public enum KozmosCounterSize {
    case `default`
    case sm
}

public struct KozmosCounter: View {
    let text: String
    let tone: KozmosCounterTone
    let size: KozmosCounterSize
    /// Unset and `tone` draws as it always has; set and the emotion decides
    /// the colour. A counter is always a filled pill, so there is one
    /// treatment rather than two.
    let emotion: KozmosEmotion?
    /// A fill of the host's own — a category's colour — over the tone's and
    /// the emotion's, with the ink that reads on it.
    let fill: KozmosInkedFill?

    public init(
        _ text: String,
        tone: KozmosCounterTone = .neutral,
        size: KozmosCounterSize = .default,
        emotion: KozmosEmotion? = nil,
        fill: KozmosInkedFill? = nil
    ) {
        self.text = text
        self.tone = tone
        self.size = size
        self.emotion = emotion
        self.fill = fill
    }

    public var body: some View {
        Text(normalizedText)
            .font(.system(size: fontSize, weight: .semibold))
            .monospacedDigit()
            .lineLimit(1)
            .padding(.horizontal, horizontalPadding)
            .frame(minWidth: minWidth, minHeight: height)
            .background(fill?.fill ?? emotion?.surface ?? backgroundColor)
            .foregroundColor(fill?.ink ?? emotion?.onSurface ?? foregroundColor)
            .clipShape(Capsule())
    }

    private var normalizedText: String {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.hasPrefix("("), trimmed.hasSuffix(")") {
            return String(trimmed.dropFirst().dropLast()).trimmingCharacters(in: .whitespacesAndNewlines)
        }

        return trimmed
    }

    private var height: CGFloat {
        Self.height(size)
    }

    /// A counter's height at a size: what a part that holds one, as Badge
    /// does, needs to sit it concentric with its own end (decision 238).
    static func height(_ size: KozmosCounterSize) -> CGFloat {
        size == .sm ? 18 : 20
    }

    private var minWidth: CGFloat {
        size == .sm ? 18 : 20
    }

    private var horizontalPadding: CGFloat {
        size == .sm ? 5 : KozmosDimensions.primitivesLayoutSpacing75
    }

    private var fontSize: CGFloat {
        size == .sm ? 11 : 12
    }

    private var backgroundColor: Color {
        switch tone {
        case .neutral:
            return KozmosColors.componentsPrimaryButtonsNeutralButtonBackgroundIdle
        case .brand:
            return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
        // React's recipe (`packages/react/src/recipes/counter.ts`, decision
        // 256): `bg-destructive`, the danger fill, danger 600; it was the
        // Button's danger fill, danger 700.
        case .destructive:
            return KozmosColors.primitivesColorsEmotionalDanger600
        case .inverse:
            return KozmosColors.primitivesColorsBackground0
        }
    }

    private var foregroundColor: Color {
        switch tone {
        case .neutral:
            return KozmosColors.componentsPrimaryButtonsNeutralButtonForegroundContentIdle
        case .brand:
            return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        // foreground/1000, white in light and black in dark: 5.19:1 and
        // 6.19:1 on danger 600.
        case .destructive:
            return KozmosColors.primitivesColorsForeground1000
        case .inverse:
            return KozmosColors.primitivesColorsForeground100
        }
    }
}
