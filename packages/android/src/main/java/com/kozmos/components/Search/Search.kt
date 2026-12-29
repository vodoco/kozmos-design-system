package com.kozmos.components.search

import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.text.input.ImeAction
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.rememberKozmosHeldText

import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.kozmos.components.fieldwrapper.KozmosFieldFrame
import com.kozmos.components.fieldwrapper.kozmosFieldModifier
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosInError
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.components.icon.KozmosPointrIcons
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.ui.tooling.preview.Preview
import com.kozmos.components.themeprovider.KozmosMaterialTheme

/**
 * A search field. With [clearable], a clear button at its end while it holds
 * text and can be edited (GAP-161, decision 132): it empties the field through
 * [onValueChange], calls [onClear], reports `search_cleared` with no query,
 * and hands focus back to the field. Escape in a field holding text does the
 * same; in an empty one it is left to the screen, so a sheet can close.
 * [clearLabel] is the button's name, in the product's language.
 *
 * [label] is drawn over the field, as React's and KozmosInput's are, and
 * names the field to TalkBack, as React's `<label htmlFor>` does, with a
 * query or not: it is the field's description, which Compose hands TalkBack
 * as a node inside the field, heard with it, as Material's own label is,
 * while the query stays the field's text. Without one the field is named as
 * it was, by its placeholder while it is empty. [error] puts it in error, as
 * React's `error`, a flag or words
 * (GAP-375): the flag, or an [errorMessage] that says something. In error
 * the field is edged in danger/600, focused or not, its label and its
 * message, drawn under it, are the danger text role, and the query, the
 * magnifying glass and the clear stay as at rest (decision 255); TalkBack
 * hears the message on the field, as its error.
 *
 * Disabled, it keeps its status, as React's does: its label, its message and
 * its edge are as they are enabled, the input border at rest and danger/600
 * in error. The field itself is filled background/100 and its query, its
 * placeholder and its glass are foreground/400, as React's
 * `disabled:bg-muted disabled:text-muted-foreground`.
 *
 * The caller's [modifier] sizes the outermost layout, as Input's does: the
 * column of the label, the field and the message, as wide as it allows; the
 * field fills its width. Its semantics, a name or a test tag, are the
 * field's, the node TalkBack focuses, as they were before the field drew
 * its label; a caller's name is said in place of [label]'s.
 *
 * [required] draws FieldWrapper's mark after the label and says
 * [requiredLabel] first of the field's state (decision 265, GAP-469).
 * [maxLength] takes at most that many characters, typed or pasted, as the
 * browser's `maxlength` (GAP-471). [keyboardOptions] is the keyboard
 * (GAP-473): React's `inputMode` is its `keyboardType`, `autoCapitalize`
 * its `capitalization`, `enterKeyHint` its `imeAction`, search by default,
 * as a `type="search"` field's key is, and while the caller's names none.
 */
@Composable
fun KozmosSearch(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String = "Search",
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    label: String? = null,
    error: Boolean = false,
    errorMessage: String? = null,
    clearable: Boolean = false,
    clearLabel: String = "Clear search",
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    maxLength: Int? = null,
    keyboardOptions: KeyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    // Last, so a trailing lambda is still the clear's.
    onClear: (() -> Unit)? = null
) {
    val inError = kozmosInError(error, errorMessage)
    val edge = if (inError) KozmosThemeTokens.primitivesColorsEmotionalDanger600 else null
    val named = label?.takeIf { it.isNotBlank() }
    val trackEvent = LocalKozmosAnalytics.current
    val focus = remember { FocusRequester() }
    // Whether the Escape now held down cleared the field: its release is ours too.
    val escapeClears = remember { booleanArrayOf(false) }
    val canClear = clearable && value.isNotEmpty() && enabled && !readOnly
    val clear = {
        onValueChange("")
        onClear?.invoke()
        trackEvent(KozmosAnalyticsEvent(component = "Search", eventName = "search_cleared"))
        // The button leaves with the text: focus goes back to the field, not to nothing.
        focus.requestFocus()
    }
    val parts = modifier.kozmosFieldModifier()
    KozmosFieldFrame(
        label = label,
        message = errorMessage.takeIf { inError },
        status = if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default,
        modifier = parts.frame.fillMaxWidth(),
        required = required
    ) {
    // At most `maxLength` characters (GAP-471), held with its caret and
    // what a keyboard is composing.
    val held = rememberKozmosHeldText(value, maxLength, onValueChange)
    OutlinedTextField(
        value = held.value,
        // At most `maxLength` characters (GAP-471): a refused keystroke
        // reaches no one.
        onValueChange = held.onValueChange,
        // A caller's keyboard that names no key keeps the search's.
        keyboardOptions = keyboardOptions.searchingByDefault(),
        keyboardActions = keyboardActions,
        // 14 on 20, as every field's words; Material's own are its bodyLarge.
        textStyle = MaterialTheme.typography.bodyMedium,
        placeholder = { Text(placeholder, style = MaterialTheme.typography.bodyMedium) },
        leadingIcon = { Icon(KozmosPointrIcons.SearchMd, contentDescription = null, modifier = Modifier.size(16.dp)) },
        trailingIcon = if (canClear) {
            {
                IconButton(
                    onClick = clear,
                    modifier = Modifier.size(48.dp),
                    colors = IconButtonDefaults.iconButtonColors(contentColor = KozmosThemeTokens.primitivesColorsForeground400)
                ) {
                    // Pointr's x-close at 16, as the web's (decision 253).
                    Icon(KozmosPointrIcons.XClose, contentDescription = clearLabel, modifier = Modifier.size(16.dp))
                }
            }
        } else {
            null
        },
        enabled = enabled,
        readOnly = readOnly,
        modifier = parts.semantics
            .fillMaxWidth()
            .focusRequester(focus)
            // Named by its label; required and in error said on the field
            // (GAP-236, GAP-375, GAP-469).
            .semantics {
                if (named != null) contentDescription = named
                kozmosFieldState(
                    readOnly = false,
                    readOnlyLabel = "",
                    inError = inError,
                    errorMessage = errorMessage,
                    required = required,
                    requiredLabel = requiredLabel
                )
            }
            .onPreviewKeyEvent { event ->
                when {
                    event.key != Key.Escape -> false
                    // Escape in a field holding text clears it, and the press is the
                    // field's, down and up: a Dialog around it never starts tracking
                    // it, and the release, which comes once the field is empty, is
                    // not passed to a screen that closes on Escape's key-up
                    // (KozmosSearchEscapeTest.escapeThatClearsIsNotReleasedToAScreenClosingOnKeyUp).
                    event.type == KeyEventType.KeyDown && canClear -> {
                        escapeClears[0] = true
                        clear()
                        true
                    }
                    event.type == KeyEventType.KeyUp && escapeClears[0] -> {
                        escapeClears[0] = false
                        true
                    }
                    // An empty field leaves Escape to the screen, so it can close.
                    else -> false
                }
            },
        shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl),
        singleLine = true,
        colors = androidx.compose.material3.OutlinedTextFieldDefaults.colors(
            focusedBorderColor = edge ?: KozmosThemeTokens.primitivesColorsTheme600,
            unfocusedBorderColor = edge ?: KozmosThemeTokens.semanticsBorderInput,
            cursorColor = KozmosThemeTokens.primitivesColorsTheme600,
            focusedLeadingIconColor = KozmosThemeTokens.primitivesColorsForeground400,
            unfocusedLeadingIconColor = KozmosThemeTokens.primitivesColorsForeground400,
            // The hint, foreground/400 as every field's (GAP-549): Material's
            // own is its theme's `onSurfaceVariant`.
            focusedPlaceholderColor = KozmosThemeTokens.primitivesColorsForeground400,
            unfocusedPlaceholderColor = KozmosThemeTokens.primitivesColorsForeground400,
            // Disabled, React's: the edge as enabled, the field filled
            // background/100, its words foreground/400. Material's disabled
            // field was clear, with a grey outline and greyed words.
            disabledBorderColor = edge ?: KozmosThemeTokens.semanticsBorderInput,
            disabledContainerColor = KozmosThemeTokens.primitivesColorsBackground100,
            disabledTextColor = KozmosThemeTokens.primitivesColorsForeground400,
            disabledPlaceholderColor = KozmosThemeTokens.primitivesColorsForeground400,
            disabledLeadingIconColor = KozmosThemeTokens.primitivesColorsForeground400
        )
    )
    }
}

@Preview(name = "In error, with words", widthDp = 360)
@Composable
private fun KozmosSearchErrorPreview() = KozmosMaterialTheme {
    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
        KozmosSearch(value = "Gate 12", onValueChange = {}, label = "Destination")
        KozmosSearch(value = "Gate 99", onValueChange = {}, label = "Destination", errorMessage = "No place matches.")
    }
}

/**
 * The caller's keyboard, its action key Search while it names none
 * (`ImeAction.Default`), as a `type="search"` field's key is.
 */
internal fun KeyboardOptions.searchingByDefault(): KeyboardOptions =
    if (imeAction == ImeAction.Default) copy(imeAction = ImeAction.Search) else this
