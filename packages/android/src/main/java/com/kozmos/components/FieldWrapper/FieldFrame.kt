package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.IntrinsicMeasurable
import androidx.compose.ui.layout.IntrinsicMeasureScope
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.MeasurePolicy
import androidx.compose.ui.layout.MeasureResult
import androidx.compose.ui.layout.MeasureScope
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.offset
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldWords
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * Whether a part is in error, as React's `error` is, a flag or words
 * (GAP-375, GAP-376, GAP-377): [error], or an [errorMessage] that says
 * something. Input and the fields with helper text keep the flag alone.
 */
internal fun kozmosInError(error: Boolean, errorMessage: String?): Boolean =
    error || !errorMessage.isNullOrBlank()

/**
 * A part's own label over it and its message under it, drawn as
 * `KozmosInput` draws its own (GAP-375, GAP-376, GAP-377, decision 255): the
 * label and the message in body medium, the label in the field's words and
 * the message in foreground/400, each the status's text role in a status and
 * foreground/500 disabled, 6 above and below the part. Textarea, Search,
 * Slider, SegmentedControl and FileUpload draw theirs with it; [below], when
 * given, is drawn between the part and the message: SegmentedControl's mixed
 * line or its reset, FileUpload's files held.
 *
 * It is always the same layout, whether it draws a label, a message and
 * what is below or none of them, so a part keeps its state, its gesture and
 * its accessibility focus as its words come and go: a slider dragged past a
 * value that sets a message is still being dragged. The caller's [modifier]
 * is the layout's, the outermost, as Input's is; the part is laid out in the
 * layout's own constraints, less the room the lines take, so with no label,
 * no message and nothing below the caller's size reaches the part as it did
 * when the part was the outermost: a width, a fill, a height. The lines are
 * laid out at their own width, at most the part's room.
 */
@Composable
internal fun KozmosFieldFrame(
    label: String?,
    message: String?,
    status: KozmosInputStatus,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    below: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit
) {
    Layout(
        modifier = modifier,
        measurePolicy = KozmosFieldFrameMeasurePolicy,
        content = {
            if (!label.isNullOrBlank()) {
                Text(text = label, style = MaterialTheme.typography.bodyMedium, color = kozmosFieldLabelColor(status, enabled))
            }
            // The part, in the frame's own constraints: a Box that hands them
            // on, minimum and all, as the caller's modifier gave them.
            Box(Modifier.layoutId(KozmosFieldFramePart), propagateMinConstraints = true) { content() }
            if (below != null) Column { below() }
            if (!message.isNullOrBlank()) {
                Text(text = message, style = MaterialTheme.typography.bodyMedium, color = kozmosFieldMessageColor(status, enabled))
            }
        }
    )
}

/** The part's place in [KozmosFieldFrame]: the one child laid out in the frame's constraints. */
private object KozmosFieldFramePart

/**
 * [KozmosFieldFrame]'s layout: its children stacked 6 apart, at the start.
 * The lines (the label, what is below, the message) are measured first, at
 * their own width up to the frame's and their own height; the part then in
 * the frame's constraints less the lines' height and the gaps. The frame is
 * as wide as its widest child, within its constraints, and as tall as all of
 * them with their gaps. Its intrinsic sizes are a column's.
 */
private object KozmosFieldFrameMeasurePolicy : MeasurePolicy {
    override fun MeasureScope.measure(measurables: List<Measurable>, constraints: Constraints): MeasureResult {
        val gap = KozmosDimensions.primitivesLayoutSpacing75.roundToPx()
        val gaps = gap * (measurables.size - 1).coerceAtLeast(0)
        val lineConstraints = Constraints(maxWidth = constraints.maxWidth)
        val lines = measurables.map { if (it.layoutId == KozmosFieldFramePart) null else it.measure(lineConstraints) }
        val linesHeight = lines.sumOf { it?.height ?: 0 } + gaps
        val placeables = measurables.mapIndexed { index, measurable ->
            lines[index] ?: measurable.measure(constraints.offset(vertical = -linesHeight))
        }
        val width = (placeables.maxOfOrNull { it.width } ?: 0).coerceIn(constraints.minWidth, constraints.maxWidth)
        val height = (placeables.sumOf { it.height } + gaps).coerceIn(constraints.minHeight, constraints.maxHeight)
        return layout(width, height) {
            var y = 0
            placeables.forEach { placeable ->
                placeable.placeRelative(0, y)
                y += placeable.height + gap
            }
        }
    }

    override fun IntrinsicMeasureScope.minIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int): Int =
        measurables.maxOfOrNull { it.minIntrinsicWidth(height) } ?: 0

    override fun IntrinsicMeasureScope.maxIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int): Int =
        measurables.maxOfOrNull { it.maxIntrinsicWidth(height) } ?: 0

    override fun IntrinsicMeasureScope.minIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int): Int =
        measurables.sumOf { it.minIntrinsicHeight(width) } +
            KozmosDimensions.primitivesLayoutSpacing75.roundToPx() * (measurables.size - 1).coerceAtLeast(0)

    override fun IntrinsicMeasureScope.maxIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int): Int =
        measurables.sumOf { it.maxIntrinsicHeight(width) } +
            KozmosDimensions.primitivesLayoutSpacing75.roundToPx() * (measurables.size - 1).coerceAtLeast(0)
}

/**
 * A label's colour: the status's text role, as every field's label in a
 * status is (decision 255); the field's words at rest, foreground/500
 * disabled.
 */
@Composable
@ReadOnlyComposable
internal fun kozmosFieldLabelColor(status: KozmosInputStatus, enabled: Boolean): Color = when {
    !enabled -> KozmosThemeTokens.primitivesColorsForeground500
    else -> status.fieldWords ?: MaterialTheme.colorScheme.onSurface
}

/** A message's colour: the status's text role; foreground/400 at rest, 500 disabled. */
@Composable
@ReadOnlyComposable
internal fun kozmosFieldMessageColor(status: KozmosInputStatus, enabled: Boolean): Color = when {
    !enabled -> KozmosThemeTokens.primitivesColorsForeground500
    else -> status.fieldWords ?: KozmosThemeTokens.primitivesColorsForeground400
}
