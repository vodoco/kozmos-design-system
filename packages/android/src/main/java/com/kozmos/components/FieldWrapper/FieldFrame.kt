package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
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
 * foreground/500 disabled, 6 above and below the part. Textarea, Search and
 * FileUpload draw theirs with it, and Slider and SegmentedControl when they
 * have a label or a message.
 *
 * It is always the same column, whether it draws a label and a message or
 * neither, so a field that goes into error while it is typed in keeps its
 * focus. The caller's [modifier] is the column's, as Input's is.
 */
@Composable
internal fun KozmosFieldFrame(
    label: String?,
    message: String?,
    status: KozmosInputStatus,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    content: @Composable () -> Unit
) {
    Column(
        modifier = modifier,
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)
    ) {
        if (!label.isNullOrBlank()) {
            Text(text = label, style = MaterialTheme.typography.bodyMedium, color = kozmosFieldLabelColor(status, enabled))
        }
        content()
        if (!message.isNullOrBlank()) {
            Text(text = message, style = MaterialTheme.typography.bodyMedium, color = kozmosFieldMessageColor(status, enabled))
        }
    }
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
