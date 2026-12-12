import SwiftUI

extension KozmosLiveStatusTone {
    /// The colour a live status's words take on a page, a card or a solid
    /// surface (decision 241): its emotion's Text role, which reads at 4.5:1
    /// or more on a card in both themes, and neutral in the muted text
    /// colour. The web's `.kozmos-live-status`.
    var color: Color { color(on: nil) }

    /// The colour a live status's words take on `surface`. On glass a
    /// current status takes the step of its ramp that reads at 4.5:1 over a
    /// saturated map, as decision 48 measured muted text there: success
    /// 1000, where its Text role, 900, read 4.35:1 in light, and danger 800,
    /// where 700 read 4.26:1 in light and 3.75:1 in dark. Alert's Text role
    /// reads 4.59:1 there and stays. Neutral is the muted text colour, and
    /// on glass the foreground colour. The web's `.kozmos-surface-glass`.
    func color(on surface: KozmosSurfaceStyle?) -> Color {
        let glass = surface == .glass
        switch self {
        case .success:
            return glass ? KozmosColors.primitivesColorsEmotionalSuccess1000 : KozmosColors.semanticsEmotionSuccessText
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
    let font: Font
    @Environment(\.kozmosSurfaceStyle) private var surface

    var body: some View {
        if let text = status.text {
            if status.tone == .neutral {
                Text(text).font(font).kozmosMutedText()
            } else {
                Text(text).font(font).foregroundColor(status.tone.color(on: surface))
            }
        }
    }
}
