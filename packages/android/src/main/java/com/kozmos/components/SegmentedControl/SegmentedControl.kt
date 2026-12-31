package com.kozmos.components.segmentedcontrol

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.IntrinsicMeasurable
import androidx.compose.ui.layout.IntrinsicMeasureScope
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.MeasurePolicy
import androidx.compose.ui.layout.MeasureResult
import androidx.compose.ui.layout.MeasureScope
import androidx.compose.ui.layout.layout
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.fieldwrapper.KozmosMixedReset
import com.kozmos.components.fieldwrapper.KozmosMixedValue
import com.kozmos.components.fieldwrapper.KozmosFieldFrame
import com.kozmos.components.fieldwrapper.kozmosFieldModifier
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosInError
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import kotlin.math.max
import kotlin.math.roundToInt
import kotlin.math.sign
import androidx.compose.ui.tooling.preview.Preview
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics

enum class KozmosSegmentedControlSize {
    Sm, Default, Lg
}

/**
 * A choice of one option from a few, drawn as segments in a track. Each
 * option is a radio in a selectable group, as React's are.
 *
 * Its options keep their width, 97, 117 or 137dp by [size], when there is
 * room, and shrink toward their words when the space is short, never past
 * them (GAP-267, decision 201): the words are never cut short or run into
 * the next option's. Only when the words alone are wider than the space does
 * the track run past it.
 *
 * [mixed] (decisions 188 and 191): the control stands for several values
 * that differ, a property of a multi-selection whose features chose
 * different options. No option is selected, and [mixedLabel] is drawn under
 * the track, read after the options: a radio has no mixed state to say.
 * Choosing an option calls [onOptionSelected], and the product clears
 * `mixed`. [onResetMixed] offers [resetMixedLabel] under the track once it
 * is no longer mixed, never while disabled; pressed, focus goes back to the
 * options, and the product sets `mixed` again.
 *
 * [label] is drawn over the track, as React's names its group, and read
 * before the options. [error] puts it in error, as React's `error`, a flag
 * or words (GAP-375): the flag, or an [errorMessage] that says something. In
 * error the track is edged in danger/600, 1dp inside and 1dp outside, as
 * React's border and ring are, and the chosen option's words are the danger
 * text role, as React's are; its label and its message, drawn under the
 * track, are the danger text role (decision 255). TalkBack hears the message
 * on each option, as its error. Disabled, the track and its words are grey,
 * the chosen option on a darker grey (decision 301); its edge, its label and
 * its message keep the status.
 *
 * The caller's [modifier] sizes the outermost layout, as Input's does: with
 * no label, no line under the track and no message it sizes the track as it
 * always did; with them, the column of all of them, the track laid out in
 * its room. Its semantics, a name or a test tag, are the track's, as they
 * always were. The layout is the same whatever the words, so the option
 * that put the control in error keeps its focus.
 */
@Composable
fun KozmosSegmentedControl(
    options: List<String>,
    selectedIndex: Int,
    onOptionSelected: (Int) -> Unit,
    modifier: Modifier = Modifier,
    size: KozmosSegmentedControlSize = KozmosSegmentedControlSize.Default,
    enabled: Boolean = true,
    fullWidth: Boolean = false,
    label: String? = null,
    error: Boolean = false,
    errorMessage: String? = null,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL
) = SegmentedControl(
    options, options, emptySet(), selectedIndex, onOptionSelected, modifier, size, enabled, fullWidth, label, error, errorMessage,
    mixed, mixedLabel, onResetMixed, resetMixedLabel
)

/**
 * An option of a [KozmosSegmentedControl]: its [value], the words it draws,
 * and [disabled] for one that is shown and cannot be chosen now.
 */
data class KozmosSegmentedControlItem(
    val value: String,
    val label: String,
    val disabled: Boolean = false
)

/**
 * [KozmosSegmentedControl] with a value behind each option's words, React's
 * `items` (GAP-450): [value] is the chosen item's, null for none, and
 * [onValueChange] is given the new one's. The words may then change with the
 * language, or be the same twice, and an item may be disabled on its own: its
 * words are grey, and TalkBack says it is disabled.
 */
@Composable
fun KozmosSegmentedControl(
    items: List<KozmosSegmentedControlItem>,
    value: String?,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    size: KozmosSegmentedControlSize = KozmosSegmentedControlSize.Default,
    enabled: Boolean = true,
    fullWidth: Boolean = false,
    label: String? = null,
    error: Boolean = false,
    errorMessage: String? = null,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL
) = SegmentedControl(
    items.map { it.label }, items.map { it.value }, items.indices.filterTo(mutableSetOf()) { items[it].disabled },
    items.indexOfFirst { it.value == value }, { onValueChange(items[it].value) }, modifier, size, enabled, fullWidth,
    label, error, errorMessage, mixed, mixedLabel, onResetMixed, resetMixedLabel
)

@Composable
private fun SegmentedControl(
    options: List<String>,
    /** What each is told as: its value, or its words where it has none. */
    values: List<String>,
    /** The options that cannot be chosen now, by their place. */
    disabled: Set<Int>,
    selectedIndex: Int,
    onOptionSelected: (Int) -> Unit,
    modifier: Modifier,
    size: KozmosSegmentedControlSize,
    enabled: Boolean,
    fullWidth: Boolean,
    label: String?,
    error: Boolean,
    errorMessage: String?,
    mixed: Boolean,
    mixedLabel: String,
    onResetMixed: (() -> Unit)?,
    resetMixedLabel: String
) {
    val showsReset = KozmosMixedValue.showsReset(mixed, onResetMixed, enabled)
    val trackEvent = LocalKozmosAnalytics.current
    val choose = { index: Int ->
        // The option it has is no change of it: React sends none for that press.
        if (mixed || index != selectedIndex) {
            trackEvent(KozmosAnalyticsEvent(component = "SegmentedControl", eventName = "segmented_control_toggled", properties = mapOf("value" to values[index])))
        }
        onOptionSelected(index)
    }
    val optionFocus = remember { FocusRequester() }
    val inError = kozmosInError(error, errorMessage)
    val shownLabel = label?.takeIf { it.isNotBlank() }
    val message = errorMessage?.takeIf { inError && it.isNotBlank() }
    val status = if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default
    val parts = modifier.kozmosFieldModifier()
    // One layout whatever its words: the label over the track, the mixed
    // line or the reset and the message under it come and go round the
    // same track, so an option that puts the control in error keeps its
    // focus, TalkBack's too. With none of them the frame lays the track out
    // as the box the caller's modifier sizes, as it always was.
    KozmosFieldFrame(
        label = shownLabel,
        message = message,
        status = status,
        modifier = parts.frame,
        below = when {
            // Drawn and read after the options, as the field's helper text.
            mixed -> {
                {
                    Text(
                        text = mixedLabel,
                        style = MaterialTheme.typography.bodyMedium,
                        color = KozmosThemeTokens.primitivesColorsForeground400
                    )
                }
            }
            showsReset -> {
                {
                    KozmosMixedReset(label = resetMixedLabel, onClick = {
                        // The reset goes as the control turns mixed again:
                        // focus goes back to the options, as on the web.
                        optionFocus.requestFocus()
                        onResetMixed?.invoke()
                    })
                }
            }
            else -> null
        }
    ) {
        KozmosSegmentedTrack(
            options, disabled, selectedIndex, choose, parts.semantics, size, enabled, fullWidth, mixed, optionFocus,
            inError, errorMessage
        )
    }
}

@Composable
private fun KozmosSegmentedTrack(
    options: List<String>,
    disabled: Set<Int>,
    selectedIndex: Int,
    onOptionSelected: (Int) -> Unit,
    modifier: Modifier,
    size: KozmosSegmentedControlSize,
    enabled: Boolean,
    fullWidth: Boolean,
    mixed: Boolean,
    optionFocus: FocusRequester,
    inError: Boolean,
    errorMessage: String?
) {
    val metrics = segmentedControlMetrics(size)
    val containerShape = RoundedCornerShape(16.dp)
    val danger = KozmosThemeTokens.primitivesColorsEmotionalDanger600
    val edge = if (inError) danger else KozmosThemeTokens.semanticsBorderSubtle
    // Where focus goes back to after a reset: the option chosen before it,
    // or the first that can be chosen.
    val focusIndex = selectedIndex.takeIf { it in options.indices && it !in disabled }
        ?: options.indices.firstOrNull { it !in disabled } ?: 0
    val scroll = rememberScrollState()
    val viewport = remember { IntArray(1) { Constraints.Infinity } }

    Surface(
        modifier = modifier
            .then(if (fullWidth) Modifier.fillMaxWidth() else Modifier)
            .heightIn(min = metrics.containerHeight)
            // In error, React's ring: 1dp outside the track's edge.
            .then(if (inError) Modifier.drawBehind {
                val width = 1.dp.toPx()
                drawRoundRect(
                    color = danger,
                    topLeft = Offset(-width / 2, -width / 2),
                    // `this.size`: the track's own `size` is its option size.
                    size = Size(this.size.width + width, this.size.height + width),
                    cornerRadius = CornerRadius(16.dp.toPx() + width / 2),
                    style = Stroke(width)
                )
            } else Modifier)
            .border(1.dp, edge, containerShape),
        shape = containerShape,
        color = if (enabled) KozmosThemeTokens.primitivesColorsBackground100 else KozmosDisabled.Fill,
        contentColor = KozmosThemeTokens.primitivesColorsForeground400
    ) {
        Layout(
            modifier = Modifier
                .padding(4.dp)
                // The width the options may take, read before the scroll
                // measures them unbounded: they shrink into it, and the
                // track scrolls only when their words alone are wider, as
                // React's does.
                .layout { measurable, constraints ->
                    viewport[0] = if (constraints.hasBoundedWidth) constraints.maxWidth else Constraints.Infinity
                    val placeable = measurable.measure(constraints)
                    layout(placeable.width, placeable.height) { placeable.place(0, 0) }
                }
                .horizontalScroll(scroll)
                .selectableGroup(),
            measurePolicy = remember(fullWidth, size) { KozmosSegmentedMeasurePolicy(viewport, fullWidth, metrics.itemMinWidth) },
            content = {
                options.forEachIndexed { index, label ->
                    // Mixed, no option is selected (decision 191).
                    val selected = !mixed && index == selectedIndex
                    val open = enabled && index !in disabled

                    Box(
                        modifier = Modifier
                            .then(if (index == focusIndex) Modifier.focusRequester(optionFocus) else Modifier)
                            .heightIn(min = metrics.itemHeight)
                            .clip(RoundedCornerShape(12.dp))
                            .background(
                                when {
                                    !selected -> Color.Transparent
                                    enabled -> KozmosThemeTokens.primitivesColorsBackground0
                                    else -> KozmosDisabled.FillOnFill
                                }
                            )
                            .selectable(
                                selected = selected,
                                enabled = open,
                                role = Role.RadioButton,
                                // Compose 1.6 leaves a disabled node its click.
                                onClick = { if (open) onOptionSelected(index) }
                            )
                            // In error, said on each option (GAP-375).
                            .semantics {
                                kozmosFieldState(readOnly = false, readOnlyLabel = "", inError = inError, errorMessage = errorMessage)
                            },
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = label,
                            modifier = Modifier.padding(horizontal = metrics.horizontalPadding),
                            // The chosen option's words: the danger text role
                            // in error, as React's.
                            color = if (!enabled) {
                                KozmosDisabled.Ink
                            } else if (!open) {
                                // One option alone: grey on the track's own fill.
                                KozmosThemeTokens.primitivesColorsForeground500
                            } else if (selected && inError) {
                                KozmosThemeTokens.semanticsEmotionDangerText
                            } else if (selected) {
                                KozmosInk.Default
                            } else {
                                KozmosThemeTokens.primitivesColorsForeground400
                            },
                            style = kozmosTextStyle(metrics.fontSize),
                            fontWeight = FontWeight.Medium,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            textAlign = TextAlign.Center
                        )
                    }
                }
            }
        )
    }
}

/**
 * Lays the options out in a row, each [kozmosSegmentWidths] wide, centred
 * on the row's height. Its intrinsic widths are the options' own, so a
 * parent that asks reads the track's room with and without shrinking.
 */
private class KozmosSegmentedMeasurePolicy(
    private val viewport: IntArray,
    private val fullWidth: Boolean,
    private val itemMinWidth: Dp
) : MeasurePolicy {
    override fun MeasureScope.measure(measurables: List<Measurable>, constraints: Constraints): MeasureResult {
        // Each option's words with its padding, and its width with room:
        // its minimum, or its words if they are wider. Full width, the
        // options share the track and none is narrower than its words.
        val words = measurables.map { it.maxIntrinsicWidth(Constraints.Infinity) }
        val bound = if (constraints.hasBoundedWidth) constraints.maxWidth else viewport[0]
        val widths = kozmosSegmentWidths(
            words = words,
            minimum = if (fullWidth) 0 else itemMinWidth.roundToPx(),
            available = bound.takeIf { it != Constraints.Infinity },
            share = fullWidth
        )
        val placeables = measurables.mapIndexed { index, measurable ->
            measurable.measure(
                Constraints(
                    minWidth = widths[index],
                    maxWidth = widths[index],
                    minHeight = 0,
                    maxHeight = constraints.maxHeight
                )
            )
        }
        val height = max(placeables.maxOfOrNull { it.height } ?: 0, constraints.minHeight)
            .coerceAtMost(constraints.maxHeight)
        val width = widths.sum().coerceAtLeast(constraints.minWidth)
            .let { if (constraints.hasBoundedWidth) it.coerceAtMost(constraints.maxWidth) else it }
        return layout(width, height) {
            var x = 0
            placeables.forEach { placeable ->
                placeable.placeRelative(x, Alignment.CenterVertically.align(placeable.height, height))
                x += placeable.width
            }
        }
    }

    override fun IntrinsicMeasureScope.maxIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int): Int {
        val minimum = if (fullWidth) 0 else itemMinWidth.roundToPx()
        return measurables.sumOf { max(it.maxIntrinsicWidth(height), minimum) }
    }

    override fun IntrinsicMeasureScope.minIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int): Int =
        measurables.sumOf { it.maxIntrinsicWidth(height) }

    override fun IntrinsicMeasureScope.maxIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int): Int =
        measurables.maxOfOrNull { it.maxIntrinsicHeight(Constraints.Infinity) } ?: 0

    override fun IntrinsicMeasureScope.minIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int): Int =
        measurables.maxOfOrNull { it.minIntrinsicHeight(Constraints.Infinity) } ?: 0
}

/**
 * Each option's width in [available] (null when unbounded): GAP-267's rule,
 * as React's options lay out (CSS flexbox). Not [share]d, an option takes
 * its minimum or its [words], whichever is wider; short of room, each gives
 * up width in proportion to that width, never past its words, as a flex
 * item shrinks. [share]d (full width), the options split the space equally,
 * none narrower than its words. Past what the words need, they keep their
 * words and the track runs past [available]: never cut short.
 */
internal fun kozmosSegmentWidths(words: List<Int>, minimum: Int, available: Int?, share: Boolean): List<Int> {
    if (words.isEmpty()) return emptyList()
    val preferred = words.map { max(it, minimum) }
    if (!share) {
        if (available == null || preferred.sum() <= available) return preferred
        val target = preferred.map { it.toFloat() }.toMutableList()
        val frozen = preferred.indices.map { preferred[it] <= words[it] }.toMutableList()
        while (true) {
            val open = target.indices.filter { !frozen[it] }
            if (open.isEmpty()) break
            val base = open.sumOf { preferred[it] }.toFloat()
            val free = available - target.indices.filter { frozen[it] }.sumOf { target[it].toDouble() }.toFloat() - base
            var violated = false
            for (i in open) {
                target[i] = preferred[i] + free * preferred[i] / base
                if (target[i] < words[i]) {
                    target[i] = words[i].toFloat()
                    frozen[i] = true
                    violated = true
                }
            }
            if (!violated) break
        }
        return roundKeepingSum(target)
    }
    if (available == null) return words
    val target = MutableList(words.size) { 0f }
    val frozen = MutableList(words.size) { false }
    while (true) {
        val open = target.indices.filter { !frozen[it] }
        if (open.isEmpty()) break
        val share = (available - target.indices.filter { frozen[it] }.sumOf { target[it].toDouble() }.toFloat()) / open.size
        var violated = false
        for (i in open) {
            target[i] = share
            if (share < words[i]) {
                target[i] = words[i].toFloat()
                frozen[i] = true
                violated = true
            }
        }
        if (!violated) break
    }
    return roundKeepingSum(target)
}

/**
 * Whole pixels that add up to the rounded total, the remainder a pixel each
 * from the first, as Row splits weighted space.
 */
private fun roundKeepingSum(target: List<Float>): List<Int> {
    val rounded = target.map { it.roundToInt() }.toMutableList()
    var remainder = target.sum().roundToInt() - rounded.sum()
    var i = 0
    while (remainder != 0 && i < rounded.size) {
        val unit = remainder.sign
        rounded[i] += unit
        remainder -= unit
        i++
    }
    return rounded
}

private data class SegmentedControlMetrics(
    val containerHeight: Dp,
    val itemMinWidth: Dp,
    val itemHeight: Dp,
    val horizontalPadding: Dp,
    val fontSize: TextUnit
)

private fun segmentedControlMetrics(size: KozmosSegmentedControlSize): SegmentedControlMetrics =
    when (size) {
        KozmosSegmentedControlSize.Sm -> SegmentedControlMetrics(
            containerHeight = 52.dp,
            itemMinWidth = 97.dp,
            itemHeight = 44.dp,
            horizontalPadding = 12.dp,
            fontSize = 12.sp
        )
        KozmosSegmentedControlSize.Default -> SegmentedControlMetrics(
            containerHeight = 52.dp,
            itemMinWidth = 117.dp,
            itemHeight = 44.dp,
            horizontalPadding = 16.dp,
            fontSize = 14.sp
        )
        KozmosSegmentedControlSize.Lg -> SegmentedControlMetrics(
            containerHeight = 56.dp,
            itemMinWidth = 137.dp,
            itemHeight = 48.dp,
            horizontalPadding = 20.dp,
            fontSize = 14.sp
        )
    }

@Preview(name = "In error, with words", widthDp = 360)
@Composable
private fun KozmosSegmentedControlErrorPreview() = KozmosMaterialTheme {
    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
        KozmosSegmentedControl(options = listOf("Walk", "Lift"), selectedIndex = 0, onOptionSelected = {}, label = "Route")
        KozmosSegmentedControl(options = listOf("Walk", "Lift"), selectedIndex = 0, onOptionSelected = {}, label = "Route",
            errorMessage = "Lifts are closed tonight.")
    }
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosSegmentedControlSize (decision 274)", ReplaceWith("KozmosSegmentedControlSize"))
typealias SegmentedControlSize = KozmosSegmentedControlSize
