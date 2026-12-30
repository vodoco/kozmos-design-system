package com.kozmos.components.checkbox

import androidx.compose.foundation.layout.padding
import com.kozmos.components.KozmosControlText
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.selection.triStateToggleable
import androidx.compose.ui.semantics.Role
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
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
    val labelColor = when {
        // Grey with its box, in error or not (decision 301).
        !enabled -> KozmosDisabled.Ink
        error -> KozmosThemeTokens.semanticsEmotionDangerText
        // Full ink, foreground/0, as React's text-foreground label is: every
        // control's label is the same colour on every platform.
        else -> KozmosInk.Default
    }

    // With a description the box sits on the label's first line, not halfway
    // down the two; the row is still one node, its label read first and the
    // description after it (GAP-162).
    Row(
        verticalAlignment = if (description != null) Alignment.Top else Alignment.CenterVertically,
        modifier = modifier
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
    ) {
        // The box starts where the row does, as a field above it does, and is
        // 24 with the 2 above and below it, the label's first line.
        KozmosCheckboxBox(state, Modifier.padding(vertical = KozmosDimensions.primitivesLayoutSpacing25), enabled = enabled, error = error)

        if (label != null || description != null) {
            Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing100))
            KozmosControlText(
                label = label,
                labelColor = labelColor,
                description = description,
                required = required,
                requiredLabel = requiredLabel,
                enabled = enabled
            )
        } else if (required) {
            KozmosUnseenWords(requiredLabel)
        }
    }
}
