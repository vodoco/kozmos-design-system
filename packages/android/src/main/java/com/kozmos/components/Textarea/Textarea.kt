package com.kozmos.components.textarea

import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import com.kozmos.components.fieldwrapper.KozmosCharacterCount
import com.kozmos.components.fieldwrapper.KozmosFieldFrame
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosCountedMessage
import com.kozmos.components.fieldwrapper.kozmosFieldMessageLine
import com.kozmos.components.fieldwrapper.rememberKozmosHeldText
import androidx.compose.ui.graphics.SolidColor
import com.kozmos.components.fieldwrapper.kozmosFieldModifier
import com.kozmos.components.fieldwrapper.kozmosFieldName
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosInError
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.fieldwrapper.kozmosFieldEdge
import com.kozmos.components.fieldwrapper.kozmosFieldLook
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
 * Not [enabled], it is drawn in the disabled grey, its words with it, keeps
 * its own edge, and takes no typing; its label and message stay as they are
 * (GAP-461, decision 301). [readOnly] has the same grey under words in full
 * ink (decision 310), takes no typing, and says [readOnlyLabel] in its state.
 * It is 80 tall at the least, three lines and 9 above and below them, as
 * React's is. [required]
 * draws FieldWrapper's mark after the label and says [requiredLabel] first
 * of its state (decision 265, GAP-469). [maxLength] takes at most that many
 * characters, typed or pasted, as the browser's `maxlength` (GAP-471).
 * [count] draws a character count under it, before its message, and puts
 * it in error with the count's message while the words are wrong, as
 * React's (GAP-461): a soft limit, never a keystroke refused.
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
    val named = kozmosFieldName(label)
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
        val focused by interactionSource.collectIsFocusedAsState()
        val look = kozmosFieldLook(enabled, readOnly, if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default)
        BasicTextField(
            value = held.value,
            // At most `maxLength` characters (GAP-471): a refused keystroke
            // reaches no one, and the field keeps showing what it holds.
            onValueChange = held.onValueChange,
            enabled = enabled,
            readOnly = readOnly,
            textStyle = MaterialTheme.typography.bodyMedium.copy(color = look.words),
            cursorBrush = SolidColor(KozmosThemeTokens.primitivesColorsTheme600),
            interactionSource = interactionSource,
            minLines = minLines,
            maxLines = maxLines,
            // Named by its label; required, read only and in error said on
            // the text area (GAP-236, GAP-375, GAP-461, GAP-469).
            modifier = parts.semantics.fillMaxWidth().semantics {
                if (named != null) contentDescription = named
                kozmosFieldState(
                    readOnly = readOnly && enabled,
                    readOnlyLabel = readOnlyLabel,
                    inError = inError,
                    errorMessage = shownErrorMessage,
                    required = required,
                    requiredLabel = requiredLabel
                )
            },
            decorationBox = { inner ->
                // A node of its own, though it says nothing: a field with a child
                // hands TalkBack its label beside its words, not in their place.
                Box(
                    Modifier
                        .semantics {}
                        .fillMaxWidth()
                        .defaultMinSize(minHeight = TextareaMinHeight)
                        .background(look.fill, shape)
                        .kozmosFieldEdge(look, focused && enabled, inError, shape)
                        .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing150, vertical = TextareaPad)
                ) {
                    if (held.value.text.isEmpty()) {
                        Text(placeholder, style = MaterialTheme.typography.bodyMedium, color = look.hint)
                    }
                    inner()
                }
            }
        )
    }
}

/** What an empty one stands at, React's `min-h-[80px]`, and what is above its first line. */
private val TextareaMinHeight = 80.dp
private val TextareaPad = 9.dp

@Preview(name = "In error, with words", widthDp = 360)
@Composable
private fun KozmosTextareaErrorPreview() = KozmosMaterialTheme {
    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
        KozmosTextarea(value = "The lift on level 2 was out of order.", onValueChange = {}, label = "Feedback")
        KozmosTextarea(value = "", onValueChange = {}, placeholder = "What happened?", label = "Feedback",
            errorMessage = "Tell us what happened.")
    }
}
