package com.kozmos.components

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.contracts.KozmosLiveStatusTone
import com.kozmos.tokens.KozmosThemeTokens

/**
 * The colour a live status's words take (decision 241): its emotion's Text
 * role, which reads at 4.5:1 or more on a card in both themes, and neutral in
 * the muted text colour, on glass the foreground colour (decision 48). The
 * web's `.kozmos-live-status`.
 */
internal val KozmosLiveStatusTone.color: Color
    @Composable get() = when (this) {
        KozmosLiveStatusTone.Success -> KozmosThemeTokens.semanticsEmotionSuccessText
        KozmosLiveStatusTone.Danger -> KozmosThemeTokens.semanticsEmotionDangerText
        KozmosLiveStatusTone.Warning -> KozmosThemeTokens.semanticsEmotionAlertText
        KozmosLiveStatusTone.Neutral -> kozmosMutedForeground()
    }

/**
 * A place's live status in words with its emotion (decision 241, GAP-348):
 * `KozmosPOIResultCard`'s line under the opening hours, and
 * `KozmosRouteSummary`'s under its destination. Out of date its time follows
 * the label, "Busy · As of 09:36", in the muted colour. A status with no words
 * draws nothing: the colour is never the only signal.
 */
@Composable
internal fun KozmosLiveStatusText(
    status: KozmosLiveStatusPresentation,
    style: TextStyle,
    modifier: Modifier = Modifier
) {
    val text = status.text ?: return
    Text(text = text, style = style, color = status.tone.color, modifier = modifier)
}
