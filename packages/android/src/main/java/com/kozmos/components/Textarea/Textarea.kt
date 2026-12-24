package com.kozmos.components.textarea

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.VisualTransformation
import com.kozmos.components.KozmosInertAlpha
import com.kozmos.components.fieldwrapper.KozmosCharacterCount
import com.kozmos.components.fieldwrapper.KozmosFieldFrame
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosCountedMessage
import com.kozmos.components.fieldwrapper.kozmosFieldMessageLine
import com.kozmos.components.fieldwrapper.rememberKozmosHeldText
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.SolidColor
import com.kozmos.components.fieldwrapper.kozmosFieldModifier
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosInError
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.defaultMinSize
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
 *
 * Not [enabled], the text area is drawn at half, its edge, words and all, as
 * React's `disabled:opacity-50`, and takes no typing; its label and message
 * stay as they are (GAP-461). [readOnly] keeps it as it is drawn, as React's
 * is, takes no typing, and says [readOnlyLabel] in its state. [required]
 * draws FieldWrapper's mark after the label and says [requiredLabel] first
 * of its state (decision 265, GAP-469). [maxLength] takes at most that many
 * characters, typed or pasted, as the browser's `maxlength` (GAP-471).
 * [count] draws a character count under it, before its message, and puts
 * it in error with the count's message while the words are wrong, as
 * React's (GAP-461): a soft limit, never a keystroke refused.
 */
@OptIn(ExperimentalMaterial3Api::class)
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
    errorMessage: String? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    readOnlyLabel: String = KozmosFieldState.READ_ONLY_LABEL,
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    maxLength: Int? = null,
    count: KozmosCharacterCount? = null
) {
    val counted = count?.resolve(value)
    val shownErrorMessage = kozmosCountedMessage(errorMessage, error, counted)
    val inError = kozmosInError(error, shownErrorMessage)
    val edge = if (inError) KozmosThemeTokens.primitivesColorsEmotionalDanger600 else null
    val named = label?.takeIf { it.isNotBlank() }
    val parts = modifier.kozmosFieldModifier()
    KozmosFieldFrame(
        label = label,
        message = kozmosFieldMessageLine(counted?.text, shownErrorMessage.takeIf { inError }),
        status = if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default,
        modifier = parts.frame.fillMaxWidth(),
        required = required
    ) {
        // At most `maxLength` characters (GAP-471), held with its caret and
        // what a keyboard is composing.
        val held = rememberKozmosHeldText(value, maxLength, onValueChange)
        val interactionSource = remember { MutableInteractionSource() }
        val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
        val colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = edge ?: KozmosThemeTokens.primitivesColorsTheme600,
            unfocusedBorderColor = edge ?: KozmosThemeTokens.semanticsBorderInput,
            // The hint, foreground/400 as every field's (GAP-549):
            // Material's own is its theme's `onSurfaceVariant`.
            focusedPlaceholderColor = KozmosThemeTokens.primitivesColorsForeground400,
            unfocusedPlaceholderColor = KozmosThemeTokens.primitivesColorsForeground400,
            // Disabled, drawn as enabled under the half below, as React's
            // is: Material's own disabled colours would fade it twice.
            disabledBorderColor = edge ?: KozmosThemeTokens.semanticsBorderInput,
            disabledPlaceholderColor = KozmosThemeTokens.primitivesColorsForeground400
        )
        // Material's outlined field in its own parts, since it takes no inset
        // of a caller's: its words start 12 in, as Input's above it, not 16.
        BasicTextField(
            value = held.value,
            // At most `maxLength` characters (GAP-471): a refused keystroke
            // reaches no one, and the field keeps showing what it holds.
            onValueChange = held.onValueChange,
            enabled = enabled,
            readOnly = readOnly,
            textStyle = MaterialTheme.typography.bodyMedium.copy(color = KozmosInk.Default),
            cursorBrush = SolidColor(KozmosThemeTokens.primitivesColorsTheme600),
            interactionSource = interactionSource,
            minLines = minLines,
            maxLines = maxLines,
            // Named by its label; required, read only and in error said on
            // the text area (GAP-236, GAP-375, GAP-461, GAP-469). Disabled,
            // the whole box at half (React's `disabled:opacity-50`).
            modifier = parts.semantics.fillMaxWidth().alpha(if (enabled) 1f else KozmosInertAlpha).semantics {
                if (named != null) contentDescription = named
                kozmosFieldState(
                    readOnly = readOnly && enabled,
                    readOnlyLabel = readOnlyLabel,
                    inError = inError,
                    errorMessage = shownErrorMessage,
                    required = required,
                    requiredLabel = requiredLabel
                )
            }
                .defaultMinSize(minHeight = OutlinedTextFieldDefaults.MinHeight),
            decorationBox = { inner ->
                OutlinedTextFieldDefaults.DecorationBox(
                    value = held.value.text,
                    innerTextField = inner,
                    enabled = enabled,
                    singleLine = false,
                    visualTransformation = VisualTransformation.None,
                    interactionSource = interactionSource,
                    placeholder = { Text(placeholder, style = MaterialTheme.typography.bodyMedium) },
                    colors = colors,
                    contentPadding = OutlinedTextFieldDefaults.contentPadding(
                        start = KozmosDimensions.primitivesLayoutSpacing150,
                        end = KozmosDimensions.primitivesLayoutSpacing150
                    ),
                    // The control radius, as React's `rounded-control`, SwiftUI's
                    // and Search's: Material's own corner is 4.
                    container = { OutlinedTextFieldDefaults.ContainerBox(enabled, false, interactionSource, colors, shape) }
                )
            }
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
