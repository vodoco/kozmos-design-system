package com.kozmos.components.aiinputbar

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosAIVoiceState
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * React's AIInputBar stories, drawn by Compose: empty, filled and disabled
 * with no voice; then each voice state — idle, connecting, listening,
 * speaking, unavailable, failed — and a disabled bar with voice, in each
 * theme; and right to left at twice the text size.
 */
class KozmosAIInputBarPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Composable private fun Bar(value: String = "", disabled: Boolean = false, voice: KozmosAIVoiceState? = null) {
        KozmosAIInputBar(
            value = value,
            onValueChange = {},
            onSubmit = {},
            disabled = disabled,
            onVoiceStart = if (voice != null) ({}) else null,
            onVoiceEnd = if (voice != null) ({}) else null,
            voiceState = voice ?: KozmosAIVoiceState.Idle
        )
    }

    @Composable private fun TextStates() {
        Bar()
        Bar(value = "Where's the nearest pharmacy?")
        Bar(value = "Where's the nearest pharmacy?", disabled = true)
    }

    @Composable private fun VoiceStates() {
        for (state in KozmosAIVoiceState.values()) Bar(voice = state)
        Bar(disabled = true, voice = KozmosAIVoiceState.Idle)
    }

    @Test fun textInLightMode() = snapshotIn(dark = false) { TextStates() }

    @Test fun textInDarkMode() = snapshotIn(dark = true) { TextStates() }

    @Test fun eachVoiceStateInLightMode() = snapshotIn(dark = false) { VoiceStates() }

    @Test fun eachVoiceStateInDarkMode() = snapshotIn(dark = true) { VoiceStates() }

    @Test fun rightToLeftAtTwiceTheTextSize() = snapshotIn(dark = false, rtl = true, fontScale = 2f) {
        KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, placeholder = "اسأل أي شيء", onVoiceStart = {})
        KozmosAIInputBar(
            value = "", onValueChange = {}, onSubmit = {}, onVoiceStart = {}, onVoiceEnd = {},
            voiceState = KozmosAIVoiceState.Listening, voiceListeningLabel = "يستمع…"
        )
        KozmosAIInputBar(value = "أين أقرب صيدلية؟", onValueChange = {}, onSubmit = {})
    }

    private fun snapshotIn(dark: Boolean, rtl: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit) {
        paparazzi.snapshot {
            val device = LocalDensity.current
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(device.density, fontScale)
            ) {
                KozmosMaterialTheme {
                    Column(
                        modifier = Modifier.width(400.dp).background(KozmosThemeTokens.primitivesColorsBackground0),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) { content() }
                }
            }
        }
    }
}
