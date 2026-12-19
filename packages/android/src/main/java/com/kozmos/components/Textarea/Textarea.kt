package com.kozmos.components.textarea

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import com.kozmos.components.fieldwrapper.KozmosFieldFrame
import com.kozmos.components.fieldwrapper.kozmosFieldModifier
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosInError
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.kozmos.components.themeprovider.KozmosMaterialTheme

/**
 * A text area: several lines of the visitor's words.
 *
 * [label] is drawn over it, as React's and KozmosInput's are, and names the
 * text area to TalkBack, as React's `<label htmlFor>` does, with words typed
 * or not: it is the text area's description, which Compose hands TalkBack as
 * a node inside the field, heard with it, as Material's own label is, while
 * the words typed stay the field's text. Without one it is named as it was,
 * by its placeholder while it is empty. [error] puts it
 * in error, as React's `error`, a flag or words (GAP-375): the flag, or an
 * [errorMessage] that says something. In error it is edged in danger/600,
 * focused or not, its label and its message, drawn under it, are the danger
 * text role, and the typed words and the placeholder stay as at rest
 * (decision 255); TalkBack hears the message on the text area itself, as its
 * error.
 *
 * The caller's [modifier] sizes the outermost layout, as Input's does: the
 * column of the label, the text area and the message, as wide as it allows;
 * the text area fills its width. Its semantics, a name or a test tag, are
 * the text area's, the node TalkBack focuses, as they were before it drew
 * its label; a caller's name is said in place of [label]'s.
 */
@Composable
fun KozmosTextarea(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String = "",
    minLines: Int = 3,
    maxLines: Int = 5,
    modifier: Modifier = Modifier,
    label: String? = null,
    error: Boolean = false,
    errorMessage: String? = null
) {
    val inError = kozmosInError(error, errorMessage)
    val edge = if (inError) KozmosThemeTokens.primitivesColorsEmotionalDanger600 else null
    val named = label?.takeIf { it.isNotBlank() }
    val parts = modifier.kozmosFieldModifier()
    KozmosFieldFrame(
        label = label,
        message = errorMessage.takeIf { inError },
        status = if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default,
        modifier = parts.frame.fillMaxWidth()
    ) {
        OutlinedTextField(
            value = value,
            onValueChange = onValueChange,
            placeholder = { Text(placeholder) },
            minLines = minLines,
            maxLines = maxLines,
            // Named by its label, and in error said on the text area
            // (GAP-236, GAP-375).
            modifier = parts.semantics.fillMaxWidth().semantics {
                if (named != null) contentDescription = named
                kozmosFieldState(readOnly = false, readOnlyLabel = "", inError = inError, errorMessage = errorMessage)
            },
            // The control radius, as React's `rounded-control`, SwiftUI's
            // and Search's: Material's own corner is 4.
            shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl),
            colors = androidx.compose.material3.OutlinedTextFieldDefaults.colors(
                focusedBorderColor = edge ?: KozmosThemeTokens.primitivesColorsTheme600,
                unfocusedBorderColor = edge ?: KozmosThemeTokens.semanticsBorderInput,
                cursorColor = KozmosThemeTokens.primitivesColorsTheme600,
                focusedLabelColor = KozmosThemeTokens.primitivesColorsTheme600
            )
        )
    }
}

@Preview(name = "In error, with words", widthDp = 360)
@Composable
private fun KozmosTextareaErrorPreview() = KozmosMaterialTheme {
    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
        KozmosTextarea(value = "The lift on level 2 was out of order.", onValueChange = {}, label = "Feedback")
        KozmosTextarea(value = "", onValueChange = {}, placeholder = "What happened?", label = "Feedback",
            errorMessage = "Tell us what happened.")
    }
}
