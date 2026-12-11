import SwiftUI

extension KozmosLiveStatusTone {
    /// The colour a live status's words take (decision 241): its emotion's
    /// Text role, which reads at 4.5:1 or more on a card in both themes, and
    /// neutral in the muted text colour. The web's `.kozmos-live-status`.
    var color: Color {
        switch self {
        case .success: return KozmosColors.semanticsEmotionSuccessText
        case .danger: return KozmosColors.semanticsEmotionDangerText
        case .warning: return KozmosColors.semanticsEmotionAlertText
        case .neutral: return KozmosColors.primitivesColorsForeground400
        }
    }
}

/// A place's live status in words with its emotion (decision 241, GAP-348):
/// `KozmosPOIResultCard`'s line under the opening hours, and
/// `KozmosRouteSummary`'s under its destination. Out of date it is muted,
/// and on glass the foreground colour (decision 48), with its time after
/// the label, "Busy · As of 09:36". A status with no words draws nothing:
/// the colour is never the only signal.
struct KozmosLiveStatusText: View {
    let status: KozmosLiveStatusPresentation
    let font: Font

    var body: some View {
        if let text = status.text {
            if status.tone == .neutral {
                Text(text).font(font).kozmosMutedText()
            } else {
                Text(text).font(font).foregroundColor(status.tone.color)
            }
        }
    }
}
