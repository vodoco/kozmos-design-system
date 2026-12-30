package com.kozmos.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import com.kozmos.components.fieldwrapper.KozmosFieldLabel
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.KozmosUnseenWords
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * A control's label and, under it, its description (GAP-162): the label medium
 * in the control's own colour, the description regular and muted, both 14 on
 * 20, as React's and Figma's (decision 300). Both are plain texts, so the control's
 * merged node reads the label, then the description. With a description the
 * texts start 2dp down, centring the label's 20sp line on a 24dp control.
 *
 * [required] draws FieldWrapper's mark after the label, which the merged
 * node hears as [requiredLabel] after the label (decision 265, GAP-469): a
 * toggle's state description is its checked state, so it cannot carry it.
 * With no label, the words are said and nothing is drawn, as React draws no
 * mark without a label.
 */
@Composable
internal fun KozmosControlText(
    label: String?,
    labelColor: Color,
    description: String?,
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    enabled: Boolean = true
) {
    val labelStyle = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium)
    if (label == null && required) KozmosUnseenWords(requiredLabel)
    if (description == null) {
        if (label != null) {
            KozmosFieldLabel(text = label, required = required, color = labelColor, style = labelStyle, markSays = requiredLabel)
        }
        return
    }
    Column(
        // 2 + 20 + 2 + 20: the row stays its 44 target, as React's does.
        modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing25),
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing25)
    ) {
        if (label != null) {
            KozmosFieldLabel(text = label, required = required, color = labelColor, style = labelStyle, markSays = requiredLabel)
        }
        Text(
            text = description,
            style = MaterialTheme.typography.bodyMedium,
            color = if (enabled) KozmosThemeTokens.primitivesColorsForeground400 else KozmosDisabled.Ink
        )
    }
}
