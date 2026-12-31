package com.kozmos.components.search

import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.input.ImeAction
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosFieldButton
import com.kozmos.components.fieldwrapper.rememberKozmosHeldText

import com.kozmos.components.fieldwrapper.kozmosFieldEdge
import com.kozmos.components.fieldwrapper.kozmosFieldLook
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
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
import com.kozmos.components.fieldwrapper.kozmosFieldName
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
import com.kozmos.components.input.KozmosAutoComplete
import com.kozmos.components.input.kozmosAutofill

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
 * in error. The field itself is the disabled grey, its query, its
 * placeholder and its glass with it (decision 301); read-only, it has the
 * same grey under its query in full ink (decision 310).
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
 *
 * [readOnly], it says [readOnlyLabel] in its state, as every field does
 * (GAP-490): React's `readOnly` input is said by the browser.
 * [autoComplete] is what it holds, for the phone to offer what it has saved
 * (GAP-474).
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
    readOnlyLabel: String = KozmosFieldState.READ_ONLY_LABEL,
    autoComplete: KozmosAutoComplete? = null,
    // Last, so a trailing lambda is still the clear's.
    onClear: (() -> Unit)? = null
) {
    val inError = kozmosInError(error, errorMessage)
    val named = kozmosFieldName(label)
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
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    val look = kozmosFieldLook(enabled, readOnly, if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default)
    BasicTextField(
        value = held.value,
        // At most `maxLength` characters (GAP-471): a refused keystroke
        // reaches no one.
        onValueChange = held.onValueChange,
        // A caller's keyboard that names no key keeps the search's.
        keyboardOptions = keyboardOptions.searchingByDefault(),
        keyboardActions = keyboardActions,
        // 14 on 20, as every field's words.
        textStyle = MaterialTheme.typography.bodyMedium.copy(color = look.words),
        cursorBrush = SolidColor(KozmosThemeTokens.primitivesColorsTheme600),
        interactionSource = interaction,
        enabled = enabled,
        readOnly = readOnly,
        modifier = parts.semantics
            .fillMaxWidth()
            .focusRequester(focus)
            .kozmosAutofill(autoComplete, enabled && !readOnly, held::fill)
            // Named by its label; required and in error said on the field
            // (GAP-236, GAP-375, GAP-469).
            .semantics {
                if (named != null) contentDescription = named
                kozmosFieldState(
                    readOnly = readOnly && enabled,
                    readOnlyLabel = readOnlyLabel,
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
        singleLine = true,
        // Input's box, 44 tall, its glass 12 in and its words 8 after it.
        decorationBox = { inner ->
            Row(
                Modifier
                    .fillMaxWidth()
                    .height(44.dp)
                    .background(look.fill, shape)
                    .kozmosFieldEdge(look, focused && enabled, inError, shape)
                    .padding(start = KozmosDimensions.primitivesLayoutSpacing150, end = if (canClear) 0.dp else KozmosDimensions.primitivesLayoutSpacing150),
                verticalAlignment = Alignment.CenterVertically
            ) {
                // The glass is a sign, not what opens the field: read-only, it stays as it is.
                Icon(KozmosPointrIcons.SearchMd, contentDescription = null, tint = look.hint, modifier = Modifier.size(16.dp))
                // A node of its own, so the field has a child: see Textarea's.
                Box(Modifier.weight(1f).padding(start = KozmosDimensions.primitivesLayoutSpacing100).semantics {}, contentAlignment = Alignment.CenterStart) {
                    if (held.value.text.isEmpty()) {
                        Text(placeholder, style = MaterialTheme.typography.bodyMedium, color = look.hint, maxLines = 1)
                    }
                    inner()
                }
                if (canClear) {
                    IconButton(
                        onClick = clear,
                        modifier = Modifier.kozmosFieldButton(),
                        colors = IconButtonDefaults.iconButtonColors(contentColor = KozmosThemeTokens.primitivesColorsForeground400)
                    ) {
                        // Pointr's x-close at 16, as the web's (decision 253).
                        Icon(KozmosPointrIcons.XClose, contentDescription = clearLabel, modifier = Modifier.size(16.dp))
                    }
                }
            }
        }
    )
    }
}

/** [KozmosSearch] as it was before its `readOnlyLabel` and `autoComplete`: a call that passes it all by position is this one. */
@Composable
fun KozmosSearch(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    modifier: Modifier,
    enabled: Boolean,
    readOnly: Boolean,
    label: String?,
    error: Boolean,
    errorMessage: String?,
    clearable: Boolean,
    clearLabel: String,
    required: Boolean,
    requiredLabel: String,
    maxLength: Int?,
    keyboardOptions: KeyboardOptions,
    keyboardActions: KeyboardActions,
    onClear: (() -> Unit)?
) = KozmosSearch(
    value, onValueChange, placeholder, modifier, enabled, readOnly, label, error, errorMessage, clearable, clearLabel,
    required, requiredLabel, maxLength, keyboardOptions, keyboardActions,
    readOnlyLabel = KozmosFieldState.READ_ONLY_LABEL, autoComplete = null, onClear = onClear
)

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
