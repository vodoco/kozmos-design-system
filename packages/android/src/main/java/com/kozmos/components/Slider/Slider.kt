package com.kozmos.components.slider

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.dp
import com.kozmos.components.fieldwrapper.KozmosFieldFrame
import com.kozmos.components.fieldwrapper.kozmosFieldModifier
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosInError
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.ui.tooling.preview.Preview
import com.kozmos.components.themeprovider.KozmosMaterialTheme

/**
 * A slider. With [showValue], its value is drawn at its end, beside the track,
 * at rest as well as while it moves (GAP-163), as [formatValue] writes it, or
 * as the number. The readout is for the eye: TalkBack hears the slider's own
 * value, which [formatValue] words when it is given, so it is said once.
 *
 * [label] is drawn over it and names it to TalkBack, as React's names its
 * thumb. [error] puts it in error, as React's `error`, a flag or words
 * (GAP-375): the flag, or an [errorMessage] that says something. In error
 * its thumb and its range are danger/600 and it is ringed in danger/600, 1dp
 * outside a 20dp band, as React's range, thumb edge and ring are; its label
 * and its message, drawn under it, are the danger text role, and the readout
 * stays as at rest (decision 255). TalkBack hears the message on the slider,
 * as its error. Disabled, its label, its message and its ring keep the
 * status, as React's do; the track and the thumb are Figma's disabled
 * greys.
 *
 * The caller's [modifier] sizes the outermost layout, as Input's does: with
 * neither a label nor a message it sizes the slider, and its readout's row,
 * as it always did; with them, the column of the label, the slider and the
 * message, the slider laid out in the column's room. Its semantics, a name
 * or a test tag, are the slider's, the node TalkBack focuses, as they always
 * were: ImageCropper's zoom slider is named "Zoom" so. A caller's name is
 * said in place of [label]'s. The layout is the same whatever the words, so
 * a drag goes on as a message comes or goes.
 */
@Composable
fun KozmosSlider(
    value: Float,
    onValueChange: (Float) -> Unit,
    modifier: Modifier = Modifier,
    valueRange: ClosedFloatingPointRange<Float> = 0f..1f,
    enabled: Boolean = true,
    showValue: Boolean = false,
    label: String? = null,
    error: Boolean = false,
    errorMessage: String? = null,
    formatValue: ((Float) -> String)? = null
) {
    val trackEvent = com.kozmos.providers.LocalKozmosAnalytics.current
    val worded = formatValue?.invoke(value)
    val inError = kozmosInError(error, errorMessage)
    val range = if (inError) KozmosThemeTokens.primitivesColorsEmotionalDanger600 else KozmosThemeTokens.primitivesColorsTheme600
    val ring = KozmosThemeTokens.primitivesColorsEmotionalDanger600
    val named = label?.takeIf { it.isNotBlank() }
    val parts = modifier.kozmosFieldModifier()
    val slider: @Composable (Modifier) -> Unit = { sliderModifier ->
        Slider(
            value = value,
            onValueChange = onValueChange,
            onValueChangeFinished = {
                trackEvent(com.kozmos.providers.KozmosAnalyticsEvent(component = "Slider", eventName = "slider_value_changed", properties = mapOf("value" to value.toString())))
            },
            modifier = parts.semantics
                .then(sliderModifier)
                .then(if (inError) Modifier.drawBehind {
                    // React's ring: 1dp outside the 20dp root, a pill, the
                    // slider's whole width.
                    val band = 20.dp.toPx()
                    val width = 1.dp.toPx()
                    val top = (size.height - band) / 2 - width / 2
                    drawRoundRect(
                        color = ring,
                        topLeft = Offset(-width / 2, top),
                        size = Size(size.width + width, band + width),
                        cornerRadius = CornerRadius((band + width) / 2),
                        style = Stroke(width)
                    )
                } else Modifier)
                .semantics {
                    if (worded != null) stateDescription = worded
                    if (named != null) contentDescription = named
                    // In error, said on the slider (GAP-375).
                    kozmosFieldState(readOnly = false, readOnlyLabel = "", inError = inError, errorMessage = errorMessage)
                },
            valueRange = valueRange,
            enabled = enabled,
            colors = SliderDefaults.colors(
                // Theme/600, as React and Figma draw it (decision 59): the range
                // against its track fails contrast at theme/500. Danger/600 in
                // error.
                thumbColor = range,
                activeTrackColor = range,
                inactiveTrackColor = KozmosThemeTokens.primitivesColorsBackground300,
                // Figma's disabled slider, in Kozmos's greys: Material's were
                // its own scheme's.
                disabledThumbColor = KozmosThemeTokens.primitivesColorsForeground500,
                disabledActiveTrackColor = KozmosThemeTokens.primitivesColorsForeground500,
                disabledInactiveTrackColor = KozmosThemeTokens.primitivesColorsBackground200,
            )
        )
    }
    // One layout whatever its words: a label or a message that comes or
    // goes, as a drag crosses a value the product refuses, leaves the
    // slider being dragged, and its drag ends as it began. With neither, the
    // frame lays the slider out as the box the caller's modifier sizes, as
    // it always was.
    KozmosFieldFrame(
        label = named,
        message = errorMessage.takeIf { inError },
        status = if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default,
        modifier = parts.frame
    ) {
        SliderRow(Modifier, showValue, enabled, worded, value, slider)
    }
}

/** The slider, and with [showValue] its readout at its end. */
@Composable
private fun SliderRow(
    modifier: Modifier,
    showValue: Boolean,
    enabled: Boolean,
    worded: String?,
    value: Float,
    slider: @Composable (Modifier) -> Unit
) {
    if (!showValue) {
        slider(modifier)
        return
    }
    Row(
        modifier = modifier,
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)
    ) {
        slider(Modifier.weight(1f))
        Text(
            text = worded ?: formatSliderValue(value),
            style = MaterialTheme.typography.bodyMedium.copy(fontFeatureSettings = "tnum"),
            color = if (enabled) KozmosThemeTokens.primitivesColorsForeground400 else KozmosThemeTokens.primitivesColorsForeground500,
            maxLines = 1,
            // Drawn for the eye; the slider says its value itself.
            modifier = Modifier.clearAndSetSemantics { }
        )
    }
}

/** The number as React shows it: a whole number without a decimal point. */
internal fun formatSliderValue(value: Float): String =
    if (value % 1f == 0f) value.toInt().toString() else value.toString()

@Preview(name = "In error, with words", widthDp = 360)
@Composable
private fun KozmosSliderErrorPreview() = KozmosMaterialTheme {
    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
        KozmosSlider(value = 0.6f, onValueChange = {}, showValue = true, label = "Opacity")
        KozmosSlider(value = 0.1f, onValueChange = {}, showValue = true, label = "Opacity",
            errorMessage = "Set it to 20% or more.")
    }
}
