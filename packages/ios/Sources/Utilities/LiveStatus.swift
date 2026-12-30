import SwiftUI

extension KozmosLiveStatusTone {
    /// The colour a live status's words take on a page, a card or a solid
    /// surface (decision 241): its emotion's Text role, which reads at 4.5:1
    /// or more on a card in both themes, and neutral in the muted text
    /// colour. The web's `.kozmos-live-status`.
    var color: Color { color(on: nil, in: .light) }

    /// The colour a live status's words take on `surface`, in `scheme`. On
    /// glass a current status takes the step of its ramp that reads at 4.5:1
    /// over a saturated map, as decision 48 measured muted text there:
    /// success 1000 in light, where its Text role, 900, read 4.35:1, and its
    /// Text role in dark, success 600 (5.57:1), a green, where 1000 read
    /// near-white (decision 250); and danger 800 in both, where 700 read
    /// 4.26:1 in light and 3.75:1 in dark. Alert's Text role reads there and
    /// stays: 900 in light (4.59:1), 500 in dark (5.54:1). Neutral is the
    /// muted text colour, and on glass the foreground colour. The web's
    /// `.kozmos-surface-glass`.
    func color(on surface: KozmosSurfaceStyle?, in scheme: ColorScheme) -> Color {
        let glass = surface == .glass
        switch self {
        case .success:
            return glass && scheme != .dark
                ? KozmosColors.primitivesColorsEmotionalSuccess1000
                : KozmosColors.semanticsEmotionSuccessText
        case .danger:
            return glass ? KozmosColors.primitivesColorsEmotionalDanger800 : KozmosColors.semanticsEmotionDangerText
        case .warning: return KozmosColors.semanticsEmotionAlertText
        case .neutral: return kozmosMutedForeground(on: surface)
        }
    }
}

/// A place's live status in words with its emotion (decision 241, GAP-348):
/// `KozmosPOIResultCard`'s line under the opening hours, and
/// `KozmosRouteSummary`'s under its destination. It reads the surface it
/// sits on, as muted text does (decision 48): on glass, the step of its
/// emotion that reads there and, out of date, the foreground colour; on a
/// result card, a solid surface of its own, the card's grey and the Text
/// roles. Out of date its time follows the label, "Busy · As of 09:36". A
/// status with no words draws nothing: the colour is never the only signal.
struct KozmosLiveStatusText: View {
    let status: KozmosLiveStatusPresentation
    /// Drawn semibold, whichever part shows it.
    let step: KozmosTextStep
    @Environment(\.kozmosSurfaceStyle) private var surface
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var isEnabled

    var body: some View {
        if let text = status.text {
            // In a result that cannot be chosen it is grey with its words.
            if !isEnabled {
                Text(text).kozmosFont(step, weight: .semibold).foregroundColor(KozmosDisabledLook.ink)
            } else if status.tone == .neutral {
                Text(text).kozmosFont(step, weight: .semibold).kozmosMutedText()
            } else {
                Text(text).kozmosFont(step, weight: .semibold).foregroundColor(status.tone.color(on: surface, in: scheme))
            }
        }
    }
}
