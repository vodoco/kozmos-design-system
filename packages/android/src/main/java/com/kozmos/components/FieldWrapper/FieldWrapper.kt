package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.MeasureResult
import androidx.compose.ui.layout.MeasureScope
import androidx.compose.ui.layout.MultiContentMeasurePolicy
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldWords
import com.kozmos.components.kozmosNamedRegion
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle

/**
 * A label, a description and a message round a control that draws none of its
 * own. It only draws: each is text beside the control for TalkBack, and the
 * control names itself, unless [group] says otherwise.
 *
 * [labelAction] stands at the end of the label's line in place of
 * [optionalText], a link or a button for the field, and in its words: 12 on a
 * 20 line, in foreground/400. Its touch target is its own.
 *
 * [group] is for several controls under one label, each with its own: TalkBack
 * hears one group named [label], as React's `role="group"` is, and the label
 * it draws is not said a second time. [hideLabel] keeps a group's name.
 *
 * [count] is the words of a character count, "28/512", at the start of the
 * message's line: "28/512 · Please enter at least 50 characters.", or alone.
 *
 * [mixed] says the control stands for several values that differ (GAP-153,
 * [KozmosMixedValue]). The control draws [mixedLabel] in place of a value and
 * the wrapper draws nothing: it says the words, after the control or, a
 * [group], as the group's state. Empty, it says none, for a control that says
 * them itself. [onResetMixed] draws [resetMixedLabel] under the control while
 * it is not mixed, leave it null while the control is disabled or read only;
 * pressed, the control is handed the focus before it is called.
 */
@Composable
fun KozmosFieldWrapper(
    modifier: Modifier = Modifier,
    label: String? = null,
    description: String? = null,
    optionalText: String? = null,
    required: Boolean = false,
    hideLabel: Boolean = false,
    status: KozmosInputStatus = KozmosInputStatus.Default,
    error: Boolean = false,
    helperText: String? = null,
    errorMessage: String? = null,
    labelAction: (@Composable () -> Unit)? = null,
    group: Boolean = false,
    count: String? = null,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    content: @Composable () -> Unit
) {
    val effectiveStatus = if (error) KozmosInputStatus.Error else status
    val message = kozmosFieldMessageLine(count, errorMessage ?: helperText)
    val statusColor = effectiveStatus.fieldWords
    val metaColor = KozmosThemeTokens.primitivesColorsForeground400
    val optionalDisplayText = optionalText?.takeUnless { required || it.isBlank() }
    val drawnLabel = label?.takeUnless { hideLabel || it.isBlank() }
    val showLabelRow = labelAction != null || drawnLabel != null || (!hideLabel && optionalDisplayText != null)
    val focus = remember { FieldFocus() }
    val said = mixedLabel.takeIf { mixed && it.isNotBlank() }
    val named = if (!group) Modifier else Modifier
        .kozmosNamedRegion(label?.takeUnless { it.isBlank() })
        .semantics { if (said != null) stateDescription = said }

    Layout(
        modifier = modifier.then(named).fillMaxWidth().focusRequester(focus.field),
        measurePolicy = FieldWrapperMeasurePolicy,
        contents = listOf(
            {
                if (showLabelRow) {
                    Row(
                        modifier = Modifier.fillMaxWidth().focusProperties { if (focus.passesTheLabel) canFocus = false },
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            modifier = Modifier.weight(1f),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            if (drawnLabel != null) {
                                Text(
                                    text = drawnLabel,
                                    style = kozmosFieldLabelStyle,
                                    color = statusColor ?: KozmosInk.Default,
                                    // The group says it.
                                    modifier = if (group) Modifier.clearAndSetSemantics {} else Modifier
                                )
                            }
                            if (required && !hideLabel) {
                                Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing25))
                                // Seen, not heard, as React's `aria-hidden` mark: the
                                // control says "Required" itself (GAP-469).
                                KozmosRequiredMark(style = kozmosFieldLabelStyle, says = null)
                            }
                        }

                        // 12 on the label's own 20 line, as React's.
                        val optionalStyle = kozmosTextStyle(12.sp, line = 20.sp, weight = FontWeight.Normal)
                        if (labelAction != null) {
                            CompositionLocalProvider(
                                LocalTextStyle provides optionalStyle,
                                LocalContentColor provides metaColor,
                                content = labelAction
                            )
                        } else if (optionalDisplayText != null) {
                            Text(text = optionalDisplayText, style = optionalStyle, color = metaColor)
                        }
                    }
                }

                if (!description.isNullOrBlank()) {
                    Text(
                        text = description,
                        style = MaterialTheme.typography.bodyMedium,
                        color = metaColor
                    )
                }

                content()
            },
            {
                if (said != null && !group) Box(Modifier.size(1.dp).semantics { contentDescription = said })
            },
            {
                if (!mixed && onResetMixed != null) {
                    KozmosMixedReset(resetMixedLabel, onClick = {
                        // The button goes as the field turns mixed again.
                        focus.toTheField()
                        onResetMixed()
                    })
                }
                if (message != null) {
                    Text(
                        text = message,
                        style = MaterialTheme.typography.bodyMedium,
                        color = statusColor ?: metaColor
                    )
                }
            }
        )
    )
}

/** As it was before [KozmosFieldWrapper] took a label's action, a group, a count and a mixed value: a call that passes it all by position is this one. */
@Composable
fun KozmosFieldWrapper(
    modifier: Modifier,
    label: String?,
    description: String?,
    optionalText: String?,
    required: Boolean,
    hideLabel: Boolean,
    status: KozmosInputStatus,
    error: Boolean,
    helperText: String?,
    errorMessage: String?,
    content: @Composable () -> Unit
) = KozmosFieldWrapper(
    modifier, label, description, optionalText, required, hideLabel, status, error, helperText, errorMessage,
    labelAction = null,
    content = content
)

/**
 * Hands the focus to the wrapped control, whatever it is: the first thing in
 * the wrapper that takes it, once the label's line, where [passesTheLabel]
 * finds an action, is passed over.
 */
private class FieldFocus {
    val field = FocusRequester()
    var passesTheLabel = false

    fun toTheField() {
        passesTheLabel = true
        field.requestFocus()
        passesTheLabel = false
    }
}

/**
 * The wrapper's column, 6 between its parts, in three runs: down to the
 * control, words that are said and not drawn, and what is under the control.
 * The second takes no room, and stands at the control's foot, where TalkBack
 * reads it after the control.
 */
private object FieldWrapperMeasurePolicy : MultiContentMeasurePolicy {
    override fun MeasureScope.measure(measurables: List<List<Measurable>>, constraints: Constraints): MeasureResult {
        val gap = KozmosDimensions.primitivesLayoutSpacing75.roundToPx()
        val (upTo, unseen, under) = measurables
        var y = 0
        val placed = mutableListOf<Pair<Placeable, Int>>()
        var foot = 0
        (upTo + under).forEachIndexed { index, part ->
            if (index > 0) y += gap
            val room = if (constraints.hasBoundedHeight) (constraints.maxHeight - y).coerceAtLeast(0) else Constraints.Infinity
            val placeable = part.measure(Constraints(maxWidth = constraints.maxWidth, maxHeight = room))
            placed += placeable to y
            y += placeable.height
            if (index < upTo.size) foot = y
        }
        val words = unseen.map { it.measure(Constraints()) }
        val width = (placed.maxOfOrNull { it.first.width } ?: 0).coerceIn(constraints.minWidth, constraints.maxWidth)
        return layout(width, y.coerceIn(constraints.minHeight, constraints.maxHeight)) {
            // In the order they are read.
            placed.take(upTo.size).forEach { (placeable, top) -> placeable.placeRelative(0, top) }
            words.forEach { it.placeRelative(0, (foot - it.height).coerceAtLeast(0)) }
            placed.drop(upTo.size).forEach { (placeable, top) -> placeable.placeRelative(0, top) }
        }
    }
}

/**
 * React's FormField: [KozmosFieldWrapper] by its other name, with all of
 * it, [hideLabel], [error] and [errorMessage] too (GAP-489).
 */
@Composable
fun KozmosFormField(
    modifier: Modifier = Modifier,
    label: String? = null,
    description: String? = null,
    optionalText: String? = null,
    required: Boolean = false,
    status: KozmosInputStatus = KozmosInputStatus.Default,
    helperText: String? = null,
    hideLabel: Boolean = false,
    error: Boolean = false,
    errorMessage: String? = null,
    labelAction: (@Composable () -> Unit)? = null,
    group: Boolean = false,
    count: String? = null,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    content: @Composable () -> Unit
) {
    KozmosFieldWrapper(
        modifier = modifier,
        label = label,
        description = description,
        optionalText = optionalText,
        required = required,
        hideLabel = hideLabel,
        status = status,
        error = error,
        helperText = helperText,
        errorMessage = errorMessage,
        labelAction = labelAction,
        group = group,
        count = count,
        mixed = mixed,
        mixedLabel = mixedLabel,
        onResetMixed = onResetMixed,
        resetMixedLabel = resetMixedLabel,
        content = content
    )
}

/** [KozmosFormField] as it was, for a call that passes it all by position. */
@Composable
fun KozmosFormField(
    modifier: Modifier,
    label: String?,
    description: String?,
    optionalText: String?,
    required: Boolean,
    status: KozmosInputStatus,
    helperText: String?,
    hideLabel: Boolean,
    error: Boolean,
    errorMessage: String?,
    content: @Composable () -> Unit
) = KozmosFieldWrapper(
    modifier, label, description, optionalText, required, hideLabel, status, error, helperText, errorMessage,
    content = content
)
