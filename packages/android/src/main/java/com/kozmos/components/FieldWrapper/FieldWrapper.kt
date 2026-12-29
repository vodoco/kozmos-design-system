package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldWords
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle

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
    content: @Composable () -> Unit
) {
    val effectiveStatus = if (error) KozmosInputStatus.Error else status
    val supportingText = errorMessage ?: helperText
    val statusColor = effectiveStatus.fieldWords
    val labelColor = statusColor ?: KozmosInk.Default
    val metaColor = KozmosThemeTokens.primitivesColorsForeground400
    val optionalDisplayText = optionalText?.takeUnless { required || it.isBlank() }
    val showLabelRow = !hideLabel && (!label.isNullOrBlank() || optionalDisplayText != null)

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)
    ) {
        if (showLabelRow) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (!label.isNullOrBlank()) {
                        Text(
                            text = label,
                            style = kozmosFieldLabelStyle,
                            color = labelColor
                        )
                    }
                    if (required) {
                        Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing25))
                        // Seen, not heard, as React's `aria-hidden` mark: the
                        // control says "Required" itself (GAP-469).
                        KozmosRequiredMark(style = kozmosFieldLabelStyle, says = null)
                    }
                }

                if (optionalDisplayText != null) {
                    Text(
                        text = optionalDisplayText,
                        // 12 on the label's own 20 line, as React's.
                        style = kozmosTextStyle(12.sp, line = 20.sp, weight = FontWeight.Normal),
                        color = metaColor
                    )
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

        if (!supportingText.isNullOrBlank()) {
            Text(
                text = supportingText,
                style = MaterialTheme.typography.bodyMedium,
                color = statusColor ?: metaColor
            )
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
        content = content
    )
}
