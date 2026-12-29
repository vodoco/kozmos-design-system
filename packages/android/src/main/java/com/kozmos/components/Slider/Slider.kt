package com.kozmos.components.slider

import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.layout.layout
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.ripple.rememberRipple
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.fieldwrapper.KozmosFieldFrame
import com.kozmos.components.fieldwrapper.kozmosFieldModifier
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosInError
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.surface.KozmosDisabled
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
@OptIn(ExperimentalMaterial3Api::class)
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
    val interaction = remember { MutableInteractionSource() }
    val slider: @Composable (Modifier) -> Unit = { sliderModifier ->
        Slider(
            value = value,
            onValueChange = onValueChange,
            onValueChangeFinished = {
                trackEvent(com.kozmos.providers.KozmosAnalyticsEvent(component = "Slider", eventName = "slider_value_changed", properties = mapOf("value" to value.toString())))
            },
            modifier = Modifier.asTallAsItsThumb()
                .then(parts.semantics)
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
            interactionSource = interaction,
            // React's and Figma's, in place of Material's filled thumb on a
            // thin track (decision 59 for the theme/600).
            thumb = { SliderThumb(range, enabled, interaction) },
            track = { positions -> SliderTrack(positions.activeRange.endInclusive, range, enabled) }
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

private val ThumbSize = 20.dp
private val TrackHeight = 8.dp

/** What answers a press, centred on the thumb. */
private val SliderTarget = 48.dp

/**
 * Laid out as tall as its thumb, 20, so a label over it and a message under it
 * stand 6 from what is drawn, as every field's do. What answers a press keeps
 * its 48, 14 past the layout above and below: over the label, which takes no
 * press, and into the room below. A taller height the caller sets is kept.
 */
private fun Modifier.asTallAsItsThumb(): Modifier = layout { slider, constraints ->
    val target = SliderTarget.roundToPx()
    val drawn = slider.measure(constraints.copy(maxHeight = constraints.maxHeight.coerceAtLeast(target)))
    val height = constraints.constrainHeight(ThumbSize.roundToPx())
    layout(drawn.width, height) { drawn.place(0, (height - drawn.height) / 2) }
}

/** The page's own, 20, ringed 2 in the range's colour; off, in an input's edge. */
@Composable
private fun SliderThumb(range: Color, enabled: Boolean, interaction: MutableInteractionSource) {
    Box(
        Modifier
            .size(ThumbSize)
            // What Material's thumb answers a press, a hover and the keyboard with.
            .indication(interaction, rememberRipple(bounded = false, radius = ThumbSize))
            .hoverable(interaction, enabled = enabled)
            .background(KozmosThemeTokens.primitivesColorsBackground0, CircleShape)
            .border(2.dp, if (enabled) range else KozmosThemeTokens.semanticsBorderInput, CircleShape)
    )
}

/**
 * The track: 8 thick, its line 1, filled with [range] from the start to the
 * thumb. Material lays it out between the thumb's two middles; it is drawn to
 * the slider's ends, half a thumb past each, as React's is. It is what gives
 * Material's slider its height, and so what answers a press: [SliderTarget].
 */
@Composable
private fun SliderTrack(fraction: Float, range: Color, enabled: Boolean) {
    val rest = if (enabled) KozmosThemeTokens.primitivesColorsBackground200 else KozmosDisabled.Fill
    val edge = if (enabled) KozmosThemeTokens.semanticsBorderInput else KozmosDisabled.Edge
    val filled = if (enabled) range else KozmosDisabled.FillOnFill
    Canvas(Modifier.fillMaxWidth().height(SliderTarget).wrapContentHeight().height(TrackHeight)) {
        val past = ThumbSize.toPx() / 2
        val line = 1.dp.toPx()
        val whole = Size(size.width + 2 * past, size.height)
        val round = CornerRadius(size.height / 2)
        drawRoundRect(rest, Offset(-past, 0f), whole, round)
        // Inside the line, to the thumb's middle.
        val inside = Path().apply {
            addRoundRect(RoundRect(-past + line, line, size.width + past - line, size.height - line, CornerRadius(size.height / 2 - line)))
        }
        val to = past + size.width * fraction
        clipPath(inside) {
            drawRect(
                filled,
                Offset(if (layoutDirection == LayoutDirection.Ltr) -past else size.width + past - to, 0f),
                Size(to, size.height)
            )
        }
        drawRoundRect(
            edge,
            Offset(-past + line / 2, line / 2),
            Size(whole.width - line, whole.height - line),
            CornerRadius((size.height - line) / 2),
            style = Stroke(line)
        )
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
    }
}
