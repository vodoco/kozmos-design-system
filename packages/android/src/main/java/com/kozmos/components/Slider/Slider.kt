package com.kozmos.components.slider

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.SemanticsPropertyReceiver
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.kozmos.components.fieldwrapper.KozmosFieldFrame
import com.kozmos.components.fieldwrapper.kozmosFieldModifier
import com.kozmos.components.fieldwrapper.kozmosFieldName
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosInError
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.kozmosNamedRegion
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * A slider. With [showValue], its value is drawn at its end, beside the track,
 * at rest as well as while it moves (GAP-163), as [formatValue] writes it, or
 * as the number. The readout is for the eye: TalkBack hears the slider's own
 * value, which [formatValue] words when it is given, so it is said once.
 *
 * [label] is drawn over it and names it to TalkBack, as React's names its
 * thumb. [error] puts it in error, as React's `error`, a flag or words
 * (GAP-375): the flag, or an [errorMessage] that says something. In error
 * its track's line, its range and its thumb's ring are danger/600 (GAP-397);
 * its label and its message, drawn under it, are the danger text role, and
 * the readout stays as at rest (decision 255). TalkBack hears the message on
 * the slider, as its error. Disabled, its label and its message keep the
 * status, as React's do; the track and the thumb are the disabled greys.
 *
 * [step] is how far apart its values are, counted from the range's lower end;
 * the upper end is reached though it is off the steps. With none it moves
 * freely, and an arrow key by a hundredth of the range. [inverted] puts the
 * least value at its end and fills it from there. [showValueTooltip] shows
 * the value in a bubble over the thumb while it is touched, dragged, pointed
 * at or has the keyboard.
 *
 * [onValueChange] is told each value on the way. [onValueCommit] is told the
 * last of them once, as a drag or a press ends, and at each key and each of
 * TalkBack's adjustments: what to save, or to load a map for.
 *
 * A press anywhere in the 48 round its middle moves the thumb there, once it
 * is lifted. On the thumb it moves nothing, and a drag that begins within 22
 * of it keeps its distance from the finger. A drag up or down is the page's.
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
    inverted: Boolean = false,
    step: Float? = null,
    showValueTooltip: Boolean = false,
    onValueCommit: ((Float) -> Unit)? = null,
    formatValue: ((Float) -> String)? = null
) = SliderField(
    values = listOf(value),
    onValuesChange = { onValueChange(it.single()) },
    modifier = modifier,
    valueRange = valueRange,
    enabled = enabled,
    showValue = showValue,
    label = label,
    error = error,
    errorMessage = errorMessage,
    step = step,
    minStepsBetweenThumbs = 0,
    thumbLabels = null,
    inverted = inverted,
    showValueTooltip = showValueTooltip,
    onValuesCommit = { onValueCommit?.invoke(it.single()) },
    formatValue = formatValue
)

/** The call as it was before React's options: one that passes all of it by position still compiles. */
@Composable
fun KozmosSlider(
    value: Float,
    onValueChange: (Float) -> Unit,
    modifier: Modifier,
    valueRange: ClosedFloatingPointRange<Float>,
    enabled: Boolean,
    showValue: Boolean,
    label: String?,
    error: Boolean,
    errorMessage: String?,
    formatValue: ((Float) -> String)?
) = KozmosSlider(value, onValueChange, modifier, valueRange, enabled, showValue, label, error, errorMessage, false, null, false, null, formatValue)

/**
 * A slider with a thumb for each of [values], from the least to the greatest,
 * filled from the first to the last: React's slider given several values. A
 * change moves one of them and leaves the others as they were given. A thumb
 * stops at the next, [minStepsBetweenThumbs] steps short of it: of [step], or
 * of a hundredth of the range with none. Of two that stand on one point a drag
 * takes the one that can go its way.
 *
 * [label] is drawn over it and names the group. [thumbLabels] are what
 * TalkBack calls each thumb, in order and in the product's language: "Lowest
 * price". One left out or empty is "Minimum value", "Value 2" or "Maximum
 * value". In error each says the message. The readout has every value,
 * "20 – 80". The rest is as the slider of one value has it.
 */
@Composable
fun KozmosSlider(
    values: List<Float>,
    onValuesChange: (List<Float>) -> Unit,
    modifier: Modifier = Modifier,
    valueRange: ClosedFloatingPointRange<Float> = 0f..1f,
    enabled: Boolean = true,
    showValue: Boolean = false,
    label: String? = null,
    error: Boolean = false,
    errorMessage: String? = null,
    inverted: Boolean = false,
    step: Float? = null,
    minStepsBetweenThumbs: Int = 0,
    thumbLabels: List<String> = emptyList(),
    showValueTooltip: Boolean = false,
    onValueCommit: ((List<Float>) -> Unit)? = null,
    formatValue: ((Float) -> String)? = null
) = SliderField(
    values = values,
    onValuesChange = onValuesChange,
    modifier = modifier,
    valueRange = valueRange,
    enabled = enabled,
    showValue = showValue,
    label = label,
    error = error,
    errorMessage = errorMessage,
    step = step,
    minStepsBetweenThumbs = minStepsBetweenThumbs,
    thumbLabels = thumbLabels,
    inverted = inverted,
    showValueTooltip = showValueTooltip,
    onValuesCommit = { onValueCommit?.invoke(it) },
    formatValue = formatValue
)

/**
 * A slider of two thumbs, the least and the greatest of a range, given and
 * told as one, as Material's `RangeSlider` is. The slider of several values
 * says the rest.
 */
@Composable
fun KozmosSlider(
    value: ClosedFloatingPointRange<Float>,
    onValueChange: (ClosedFloatingPointRange<Float>) -> Unit,
    modifier: Modifier = Modifier,
    valueRange: ClosedFloatingPointRange<Float> = 0f..1f,
    enabled: Boolean = true,
    showValue: Boolean = false,
    label: String? = null,
    error: Boolean = false,
    errorMessage: String? = null,
    inverted: Boolean = false,
    step: Float? = null,
    minStepsBetweenThumbs: Int = 0,
    thumbLabels: List<String> = emptyList(),
    showValueTooltip: Boolean = false,
    onValueCommit: ((ClosedFloatingPointRange<Float>) -> Unit)? = null,
    formatValue: ((Float) -> String)? = null
) = SliderField(
    values = listOf(value.start, value.endInclusive),
    onValuesChange = { (least, most) -> onValueChange(least..most) },
    modifier = modifier,
    valueRange = valueRange,
    enabled = enabled,
    showValue = showValue,
    label = label,
    error = error,
    errorMessage = errorMessage,
    step = step,
    minStepsBetweenThumbs = minStepsBetweenThumbs,
    thumbLabels = thumbLabels,
    inverted = inverted,
    showValueTooltip = showValueTooltip,
    onValuesCommit = { (least, most) -> onValueCommit?.invoke(least..most) },
    formatValue = formatValue
)

/**
 * A slider whose track is itself the scale, painted from its least value to
 * its greatest with [paint] in place of its fill, in whole numbers:
 * ColorPicker's hue and opacity. Disabled it keeps its colours, as a swatch
 * does. TalkBack hears its value as [spoken] words it, else its share, and
 * moves it a twentieth of the range at a time, where 360 swipes would cross it.
 * [onRelease] follows every press, moved or not.
 */
@Composable
internal fun KozmosSlider(
    label: String,
    value: Float,
    onValueChange: (Float) -> Unit,
    valueRange: ClosedFloatingPointRange<Float>,
    enabled: Boolean,
    paint: List<Color>,
    spoken: ((Float) -> String)? = null,
    onValueCommit: (Float) -> Unit = {},
    onRelease: () -> Unit = {}
) = SliderField(
    values = listOf(value),
    onValuesChange = { onValueChange(it.single()) },
    modifier = Modifier,
    valueRange = valueRange,
    enabled = enabled,
    showValue = false,
    label = label,
    error = false,
    errorMessage = null,
    step = 1f,
    minStepsBetweenThumbs = 0,
    thumbLabels = null,
    inverted = false,
    showValueTooltip = false,
    onValuesCommit = { onValueCommit(it.single()) },
    formatValue = spoken,
    paint = paint,
    onRelease = onRelease
)

/** Every slider: its frame, its readout and its box. [thumbLabels] is null for the slider of one value, which is its own thumb. */
@Composable
private fun SliderField(
    values: List<Float>,
    onValuesChange: (List<Float>) -> Unit,
    modifier: Modifier,
    valueRange: ClosedFloatingPointRange<Float>,
    enabled: Boolean,
    showValue: Boolean,
    label: String?,
    error: Boolean,
    errorMessage: String?,
    step: Float?,
    minStepsBetweenThumbs: Int,
    thumbLabels: List<String>?,
    inverted: Boolean,
    showValueTooltip: Boolean,
    onValuesCommit: (List<Float>) -> Unit,
    formatValue: ((Float) -> String)?,
    paint: List<Color>? = null,
    onRelease: () -> Unit = {}
) {
    val trackEvent = LocalKozmosAnalytics.current
    val inError = kozmosInError(error, errorMessage)
    val named = kozmosFieldName(label)
    val parts = modifier.kozmosFieldModifier()
    val scale = remember(valueRange, step, minStepsBetweenThumbs, paint == null) {
        SliderScale(valueRange, step, minStepsBetweenThumbs, tellsSteps = paint == null)
    }
    val slider: @Composable (Modifier) -> Unit = { sliderModifier ->
        val several = thumbLabels != null
        /** What TalkBack is told of the thumb at [index], beside its value. */
        fun SemanticsPropertyReceiver.thumb(index: Int, name: String?) {
            if (formatValue != null) stateDescription = formatValue(values[index])
            if (name != null) contentDescription = name
            // In error, said on the slider (GAP-375).
            kozmosFieldState(readOnly = false, readOnlyLabel = "", inError = inError, errorMessage = errorMessage)
        }
        SliderBox(
            values = values,
            scale = scale,
            enabled = enabled,
            inError = inError,
            inverted = inverted,
            paint = paint,
            bubble = if (showValueTooltip) { value -> formatValue?.invoke(value) ?: formatSliderValue(value) } else null,
            modifier = Modifier.asTallAsItsThumb()
                .then(parts.semantics)
                .then(sliderModifier)
                .then(if (several) Modifier.kozmosNamedRegion(named) else Modifier.semantics { thumb(0, named) }),
            thumbSemantics = thumbLabels?.let { names -> { index -> thumb(index, sliderThumbLabel(index, values.size, names)) } },
            onMove = onValuesChange,
            onCommit = { moved ->
                trackEvent(
                    KozmosAnalyticsEvent(
                        component = "Slider",
                        eventName = "slider_value_changed",
                        // Several as one text, "20.0,80.0", as the iPhone's.
                        properties = mapOf("value" to moved.joinToString(","))
                    )
                )
                onValuesCommit(moved)
            },
            onRelease = onRelease
        )
    }
    // One layout whatever its words: a label or a message that comes or
    // goes, as a drag crosses a value the product refuses, leaves the
    // slider being dragged, and its drag ends as it began. With neither, the
    // frame lays the slider out as the box the caller's modifier sizes, as
    // it always was.
    KozmosFieldFrame(
        label = label,
        message = errorMessage.takeIf { inError },
        status = if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default,
        modifier = parts.frame,
        // A group's name is heard with the group.
        labelSaid = thumbLabels == null
    ) {
        SliderRow(
            readout = if (showValue) values.joinToString(" – ") { formatValue?.invoke(it) ?: formatSliderValue(it) } else null,
            enabled = enabled,
            slider = slider
        )
    }
}

/** What each of [count] thumbs is called: the app's name for it, else React's. */
private fun sliderThumbLabel(index: Int, count: Int, names: List<String>): String =
    names.getOrNull(index)?.takeIf { it.isNotBlank() } ?: when (index) {
        0 -> "Minimum value"
        count - 1 -> "Maximum value"
        else -> "Value ${index + 1}"
    }

/** The slider, and its [readout] at its end where it has one. */
@Composable
private fun SliderRow(readout: String?, enabled: Boolean, slider: @Composable (Modifier) -> Unit) {
    if (readout == null) {
        slider(Modifier)
        return
    }
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)
    ) {
        slider(Modifier.weight(1f))
        Text(
            text = readout,
            style = MaterialTheme.typography.bodyMedium.copy(fontFeatureSettings = "tnum"),
            color = if (enabled) KozmosThemeTokens.primitivesColorsForeground400 else KozmosDisabled.Ink,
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
        KozmosSlider(value = 20f..80f, onValueChange = {}, valueRange = 0f..100f, showValue = true, label = "Price", step = 5f)
    }
}
