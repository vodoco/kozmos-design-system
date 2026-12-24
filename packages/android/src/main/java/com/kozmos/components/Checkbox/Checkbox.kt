package com.kozmos.components.checkbox

import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import com.kozmos.components.KozmosControlText
import com.kozmos.components.KozmosInertAlpha
import com.kozmos.components.fieldwrapper.KozmosMixedDash
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.selection.triStateToggleable
import androidx.compose.ui.semantics.Role
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.TriStateCheckbox
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.KozmosUnseenWords

@Composable
fun KozmosCheckbox(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    label: String? = null,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    error: Boolean = false,
    description: String? = null,
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL
) {
    KozmosCheckbox(
        state = ToggleableState(checked),
        onCheckedChange = onCheckedChange,
        label = label,
        modifier = modifier,
        enabled = enabled,
        error = error,
        description = description,
        required = required,
        requiredLabel = requiredLabel
    )
}

/**
 * A checkbox that can also be mixed, [ToggleableState.Indeterminate]: a
 * parent whose children are partly checked, React's
 * `checked="indeterminate"` (decision 188). Mixed is painted exactly like
 * checked, the theme fill, with a dash for the tick, and TalkBack hears it as
 * partly checked. A click on a mixed checkbox checks it, as Radix's does:
 * [onCheckedChange] gets `true`, and from checked `false`.
 *
 * [required] draws FieldWrapper's mark after the label and TalkBack hears
 * [requiredLabel] after it (decision 265, GAP-469).
 */
@Composable
fun KozmosCheckbox(
    state: ToggleableState,
    onCheckedChange: (Boolean) -> Unit,
    label: String? = null,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    error: Boolean = false,
    description: String? = null,
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL
) {
    val trackEvent = com.kozmos.providers.LocalKozmosAnalytics.current
    // Checked or mixed, the box is the theme fill and its mark the theme foreground,
    // the same in both themes (decision 59): background/0 turned the check
    // black on it in the dark.
    val checkedColor = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
    val uncheckedColor = if (error) {
        KozmosThemeTokens.primitivesColorsEmotionalDanger600
    } else {
        KozmosThemeTokens.primitivesColorsForeground500
    }
    val labelColor = if (error) {
        KozmosThemeTokens.semanticsEmotionDangerText
    } else {
        // Full ink, foreground/0, as React's text-foreground label is: every
        // control's label is the same colour on every platform.
        KozmosInk.Default
    }

    // Disabled, the checkbox keeps its own colours, checked the theme fill
    // and its check, and the whole of it, label too, is drawn at half, as
    // React's `disabled:opacity-50` draws it, not in Material's grey
    // (decision 59).
    // With a description the box sits on the label's first line, not halfway
    // down the two; the row is still one node, its label read first and the
    // description after it (GAP-162).
    Row(
        verticalAlignment = if (description != null) Alignment.Top else Alignment.CenterVertically,
        modifier = modifier
            .alpha(if (enabled) 1f else KozmosInertAlpha)
            .heightIn(min = 44.dp)
            // A checkbox to TalkBack, checked, unchecked or mixed: a bare
            // clickable row was heard as its words and nothing of its state.
            .triStateToggleable(
                state = state,
                enabled = enabled,
                role = Role.Checkbox,
                onClick = {
                    // Mixed or unchecked, a click checks it; checked, it
                    // unchecks. Reported as the new value, as React reports
                    // Radix's: a mixed box a click checks is "true".
                    val next = state != ToggleableState.On
                    trackEvent(com.kozmos.providers.KozmosAnalyticsEvent(component = "Checkbox", eventName = "checkbox_toggled", properties = mapOf("checked" to next.toString())))
                    onCheckedChange(next)
                }
            )
            .padding(vertical = KozmosDimensions.primitivesLayoutSpacing50)
    ) {
        // Material's box, with React's marks at 16 over it in place of
        // Material's own: its `Check`, or, mixed, the one dash Switch and
        // ToggleButton draw. The 20 box starts where the row does, as a field
        // above it does: Material's own 2 round it stands outside the row.
        val checkmarkColor = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        val mixed = state == ToggleableState.Indeterminate
        Box(modifier = Modifier.size(width = 20.dp, height = 24.dp), contentAlignment = Alignment.Center) {
            TriStateCheckbox(
                modifier = Modifier.requiredSize(24.dp),
                state = state,
                onClick = null, // Handled by Row clickable for better touch target
                enabled = enabled,
                colors = CheckboxDefaults.colors(
                    checkedColor = checkedColor,
                    uncheckedColor = uncheckedColor,
                    checkmarkColor = Color.Transparent,
                    // Material draws every disabled line in this one colour,
                    // so off it is the line's own, or an empty box is edged
                    // blue as if it were chosen.
                    disabledCheckedColor = if (state == ToggleableState.Off) uncheckedColor else checkedColor,
                    disabledUncheckedColor = uncheckedColor,
                    disabledIndeterminateColor = checkedColor
                )
            )
            if (mixed) {
                KozmosMixedDash(color = checkmarkColor)
            } else if (state == ToggleableState.On) {
                Icon(KozmosPointrIcons.Check, contentDescription = null, tint = checkmarkColor, modifier = Modifier.size(16.dp))
            }
        }
        
        if (label != null || description != null) {
            Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing100))
            KozmosControlText(
                label = label,
                labelColor = labelColor,
                description = description,
                required = required,
                requiredLabel = requiredLabel
            )
        } else if (required) {
            KozmosUnseenWords(requiredLabel)
        }
    }
}
