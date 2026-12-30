package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.runtime.remember
import androidx.compose.ui.layout.IntrinsicMeasurable
import androidx.compose.ui.layout.IntrinsicMeasureScope
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.LayoutIdParentData
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.MeasurePolicy
import androidx.compose.ui.layout.MeasureResult
import androidx.compose.ui.layout.MeasureScope
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.semantics.SemanticsModifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldWords
import com.kozmos.components.surface.KozmosInk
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
 * the message in foreground/400, each the status's text role in a status,
 * disabled or not, 6 above and below the part: React's FieldWrapper draws
 * them from the status alone and never reads `disabled`, which dims the
 * field itself (`fieldLabelClass`, `fieldMessageClass`). Textarea, Search,
 * Slider, SegmentedControl and FileUpload draw theirs with it; [below], when
 * given, is drawn between the part and the message: SegmentedControl's mixed
 * line or its reset, FileUpload's files held.
 *
 * It is always the same layout, whether it draws a label, a message and
 * what is below or none of them, so a part keeps its state, its gesture and
 * its accessibility focus as its words come and go: a slider dragged past a
 * value that sets a message is still being dragged. [modifier] is the
 * layout's, the outermost: a part passes it the sizing and drawing of the
 * caller's modifier and keeps the caller's semantics for the node TalkBack
 * focuses ([kozmosFieldModifier]). The part is laid out in the layout's own
 * constraints, less the room the lines take, so with no label, no message
 * and nothing below the caller's size reaches the part as it did when the
 * part was the outermost: a width, a fill, a height. The lines are laid out
 * at their own width, at most the part's room.
 *
 * [partInset] is how far the part's drawn edge lies inside its box, above and
 * below: a Button's 48dp touch target reaches 2 past its 44 edge. The lines
 * next to the part are drawn that much nearer, so they are 6 from the edge
 * as drawn, as React's are. [required] draws FieldWrapper's mark after the
 * label, and [description] is drawn under it, over the part.
 */
@Composable
internal fun KozmosFieldFrame(
    label: String?,
    message: String?,
    status: KozmosInputStatus,
    modifier: Modifier = Modifier,
    partInset: Dp = 0.dp,
    below: (@Composable () -> Unit)? = null,
    required: Boolean = false,
    description: String? = null,
    /** False where the label names the part, and is heard with it: drawn alone. */
    labelSaid: Boolean = true,
    content: @Composable () -> Unit
) {
    Layout(
        modifier = modifier,
        measurePolicy = remember(partInset) { KozmosFieldFrameMeasurePolicy(partInset) },
        content = {
            if (!label.isNullOrBlank()) {
                // Required, FieldWrapper's mark after it, unheard: the part
                // says "Required" in its state (GAP-469).
                KozmosFieldLabel(
                    text = label,
                    required = required,
                    color = kozmosFieldLabelColor(status),
                    modifier = if (labelSaid) Modifier else Modifier.clearAndSetSemantics { }
                )
            }
            KozmosFieldDescription(description)
            // The part, in the frame's own constraints: a Box that hands them
            // on, minimum and all, as the caller's modifier gave them.
            Box(Modifier.layoutId(KozmosFieldFramePart), propagateMinConstraints = true) { content() }
            if (below != null) Column { below() }
            if (!message.isNullOrBlank()) {
                Text(text = message, style = MaterialTheme.typography.bodyMedium, color = kozmosFieldMessageColor(status))
            }
        }
    )
}

/**
 * A caller's modifier on a framed part, in two: [frame], what sizes, places
 * and draws, for [KozmosFieldFrame], and [semantics], what it tells TalkBack,
 * a name or a test tag, for the node TalkBack focuses, as it reached the
 * part before the part drew its own words: the slider, the text field, the
 * drop area or the button, SegmentedControl's track. Each keeps its place in
 * the caller's order; [semantics] goes outermost on the part, so a caller's
 * name is the one said, as on any Compose part.
 */
internal class KozmosFieldModifier(val frame: Modifier, val semantics: Modifier)

/** This modifier parted for a framed part: see [KozmosFieldModifier]. */
internal fun Modifier.kozmosFieldModifier(): KozmosFieldModifier {
    var frame: Modifier = Modifier
    var semantics: Modifier = Modifier
    foldIn(Unit) { _, element ->
        if (element is SemanticsModifier) semantics = semantics.then(element) else frame = frame.then(element)
    }
    return KozmosFieldModifier(frame, semantics)
}

/** The part's place in [KozmosFieldFrame]: the one child laid out in the frame's constraints. */
private object KozmosFieldFramePart

/**
 * [KozmosFieldFrame]'s layout: its children stacked 6 apart, at the start,
 * less [partInset] next to the part. The lines (the label, what is below,
 * the message) are measured first, at their own width up to the frame's and
 * their own height; the part then in the frame's constraints less the lines'
 * height and the gaps. The frame is as wide as its widest child, within its
 * constraints, and as tall as all of them with their gaps. Its intrinsic
 * sizes are a column's.
 */
private class KozmosFieldFrameMeasurePolicy(private val partInset: Dp) : MeasurePolicy {
    /** The gap after each child but the last: 6, less [partInset] where it meets the part. */
    private fun Density.gaps(measurables: List<IntrinsicMeasurable>): List<Int> {
        val gap = KozmosDimensions.primitivesLayoutSpacing75.roundToPx()
        val inset = partInset.roundToPx()
        fun isPart(index: Int) = (measurables[index].parentData as? LayoutIdParentData)?.layoutId == KozmosFieldFramePart
        return (0 until measurables.size - 1).map { if (isPart(it) || isPart(it + 1)) (gap - inset).coerceAtLeast(0) else gap }
    }

    override fun MeasureScope.measure(measurables: List<Measurable>, constraints: Constraints): MeasureResult {
        val gaps = gaps(measurables)
        val lineConstraints = Constraints(maxWidth = constraints.maxWidth)
        val lines = measurables.map {
            if ((it.parentData as? LayoutIdParentData)?.layoutId == KozmosFieldFramePart) null else it.measure(lineConstraints)
        }
        val linesHeight = lines.sumOf { it?.height ?: 0 } + gaps.sum()
        val placeables = measurables.mapIndexed { index, measurable ->
            lines[index] ?: measurable.measure(constraints.offset(vertical = -linesHeight))
        }
        val width = (placeables.maxOfOrNull { it.width } ?: 0).coerceIn(constraints.minWidth, constraints.maxWidth)
        val height = (placeables.sumOf { it.height } + gaps.sum()).coerceIn(constraints.minHeight, constraints.maxHeight)
        return layout(width, height) {
            var y = 0
            placeables.forEachIndexed { index, placeable ->
                placeable.placeRelative(0, y)
                y += placeable.height + (gaps.getOrNull(index) ?: 0)
            }
        }
    }

    override fun IntrinsicMeasureScope.minIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int): Int =
        measurables.maxOfOrNull { it.minIntrinsicWidth(height) } ?: 0

    override fun IntrinsicMeasureScope.maxIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int): Int =
        measurables.maxOfOrNull { it.maxIntrinsicWidth(height) } ?: 0

    override fun IntrinsicMeasureScope.minIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int): Int =
        measurables.sumOf { it.minIntrinsicHeight(width) } + gaps(measurables).sum()

    override fun IntrinsicMeasureScope.maxIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int): Int =
        measurables.sumOf { it.maxIntrinsicHeight(width) } + gaps(measurables).sum()
}

/**
 * A label's colour: the status's text role, as every field's label in a
 * status is (decision 255); the default ink at rest, foreground/0, as
 * React's `.kozmos-field-label` (decision 284). Disabled or not, as React's
 * label is.
 */
@Composable
@ReadOnlyComposable
internal fun kozmosFieldLabelColor(status: KozmosInputStatus): Color =
    status.fieldWords ?: KozmosInk.Default

/** A message's colour: the status's text role; foreground/400 at rest. Disabled or not, as React's message is. */
@Composable
@ReadOnlyComposable
internal fun kozmosFieldMessageColor(status: KozmosInputStatus): Color =
    status.fieldWords ?: KozmosThemeTokens.primitivesColorsForeground400

/**
 * A button at a field's end: its glyph in the middle of a square as wide as
 * the field is tall, 44, and pressed in Material's 48 round it.
 */
internal fun Modifier.kozmosFieldButton(): Modifier = size(44.dp).wrapContentSize(unbounded = true).size(48.dp)
