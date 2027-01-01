package com.kozmos.components.signalmeter

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.motion.kozmosMoving
import com.kozmos.components.progress.KozmosProgressBar
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.components.tag.KozmosTag
import com.kozmos.components.tag.KozmosTagVariant
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosMotion
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import java.text.NumberFormat

/**
 * How strongly a thing is heard now (GAP-242), such as a beacon while a person
 * walks towards it: [KozmosProgress][com.kozmos.components.progress.KozmosProgress]'s
 * bar that fills, with its [reading] in a Tag over it and a line of words under
 * it. Progress is for a task that gets done.
 *
 * The bar moves to a new value in 0.15 s, and is there at once with the phone's
 * animations off. Give it a steady value: average what the radio hears, a few
 * times a second, or the bar trembles.
 *
 * TalkBack finds one thing that says one sentence, [label] and then
 * [valueText]: "Signal strength, strong, about 2 metres". It is not told each
 * time the value changes, so the meter is not a progress bar to it, and the
 * sentence is its name: Android has no meter, and TalkBack says a progress
 * bar's new values as they come. When something is worth telling, such as
 * "You're at the beacon", say it once in a live region of your own.
 *
 * @param label What is measured ("Signal strength"): read and not drawn. Your
 *   own heading says it to those who see it.
 * @param value How strong it is now, from 0 to 100. Out of range it is the
 *   nearer end, and what is not a number is none.
 * @param tone What that strength means: the bar is in the emotion's text
 *   colour and the reading in its Tag. Without one the bar is the theme's.
 *   Say it in words too, in [description].
 * @param reading The reading itself, in a Tag over the bar: "−58 dBm".
 * @param description A line of muted words under the bar: "Strong · about 2 m
 *   away".
 * @param valueText The value as TalkBack says it after [label]: "strong, about
 *   2 metres". Without it, the [description], else the [reading], else the
 *   percentage.
 */
@Composable
fun KozmosSignalMeter(
    label: String,
    value: Float,
    modifier: Modifier = Modifier,
    tone: KozmosEmotion? = null,
    reading: String? = null,
    description: String? = null,
    valueText: String? = null
) {
    val fraction = if (value.isNaN()) 0f else value.coerceIn(0f, 100f) / 100f
    val locale = LocalConfiguration.current.locales[0]
    val sentence = listOf(valueText, description, reading).firstOrNull { !it.isNullOrEmpty() }
        ?: NumberFormat.getPercentInstance(locale).format(fraction)
    val shown = animateFloatAsState(fraction, kozmosMoving(quickly()), label = "SignalMeterValue")
    val colour = animateColorAsState(tone?.text ?: KozmosThemeTokens.primitivesColorsTheme600, kozmosMoving(quickly()), label = "SignalMeterTone")
    Column(
        modifier
            .fillMaxWidth()
            .clearAndSetSemantics { contentDescription = "$label, $sentence" },
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
    ) {
        // "−58 dBm" runs its own way, whatever the page's: it stands between the marks that set it apart.
        if (!reading.isNullOrEmpty()) KozmosTag("\u2068$reading\u2069", KozmosTagVariant.Secondary, emotion = tone)
        KozmosProgressBar(fraction = { shown.value }, fill = { colour.value })
        if (!description.isNullOrEmpty()) {
            Text(description, color = kozmosMutedForeground(), style = kozmosTextStyle(14.sp))
        }
    }
}

/** How the web's bar moves. */
private fun <T> quickly() = tween<T>(KozmosMotion.semanticsMotionDurationQuick, easing = KozmosMotion.semanticsMotionEasingStandard)
