package com.kozmos.components

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.LocalKozmosSurfaceStyle
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.contracts.KozmosLiveStatusTone
import com.kozmos.tokens.KozmosThemeTokens

/**
 * The colour a live status's words take (decision 241), on the surface under
 * it, as muted text reads it (decision 48): on a card or a solid surface its
 * emotion's Text role, which reads at 4.5:1 or more on a card in both themes,
 * and neutral in the muted text colour. On glass a current status takes the
 * step of its ramp that reads at 4.5:1 over a saturated map: success 1000 in
 * light, where its Text role, 900, read 4.35:1, and its Text role in dark,
 * success 600 (5.57:1), a green, where 1000 read near-white (decision 250);
 * and danger 800 in both, where 700 read 4.26:1 in light and 3.75:1 in dark.
 * Alert's Text role reads there and stays: 900 in light (4.59:1), 500 in dark
 * (5.54:1). Neutral on glass is the foreground colour. The web's
 * `.kozmos-live-status` and `.kozmos-surface-glass`.
 */
internal val KozmosLiveStatusTone.color: Color
    @Composable get() {
        val glass = LocalKozmosSurfaceStyle.current == KozmosSurfaceStyle.Glass
        return when (this) {
            KozmosLiveStatusTone.Success ->
                if (glass && !KozmosThemeTokens.isDark) KozmosThemeTokens.primitivesColorsEmotionalSuccess1000
                else KozmosThemeTokens.semanticsEmotionSuccessText
            KozmosLiveStatusTone.Danger ->
                if (glass) KozmosThemeTokens.primitivesColorsEmotionalDanger800
                else KozmosThemeTokens.semanticsEmotionDangerText
            KozmosLiveStatusTone.Warning -> KozmosThemeTokens.semanticsEmotionAlertText
            KozmosLiveStatusTone.Neutral -> kozmosMutedForeground()
        }
    }

/**
 * A place's live status in words with its emotion (decision 241, GAP-348):
 * `KozmosPOIResultCard`'s line under the opening hours, and
 * `KozmosRouteSummary`'s under its destination. Out of date its time follows
 * the label, "Busy · As of 09:36", in the muted colour, on glass the
 * foreground colour; on a result card, a solid surface of its own, the card's
 * grey. A status with no words draws nothing: the colour is never the only
 * signal.
 */
@Composable
internal fun KozmosLiveStatusText(
    status: KozmosLiveStatusPresentation,
    style: TextStyle,
    modifier: Modifier = Modifier,
    /** In place of its emotion's: a result that cannot be chosen is grey. */
    color: Color? = null
) {
    val text = status.text ?: return
    Text(text = text, style = style, color = color ?: status.tone.color, modifier = modifier)
}
