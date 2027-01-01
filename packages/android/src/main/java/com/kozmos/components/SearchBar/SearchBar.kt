package com.kozmos.components.searchbar

import androidx.compose.material3.IconButtonDefaults
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.Alignment
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.providers.LocalKozmosAnalytics
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import com.kozmos.components.search.searchingByDefault
import androidx.compose.ui.text.input.ImeAction
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.rememberKozmosHeldText
import androidx.compose.foundation.text.KeyboardActionScope
import androidx.compose.ui.draw.alpha
import com.kozmos.components.input.KozmosAutoComplete
import com.kozmos.components.input.kozmosAutofill

/**
 * The SDK's search row: a magnifier, the query, and a clear once there is
 * one. The clear empties the query through [onValueChange], then calls
 * [onClear], as React's does (GAP-521): a caller who needs nothing more
 * passes no [onClear].
 *
 * Not [enabled], the query takes no typing and is drawn in the disabled
 * foreground, and its clear is drawn at half and takes no press, as React's disabled
 * clear (GAP-449). [readOnly] keeps the query as it is drawn, takes no
 * typing, says [readOnlyLabel] in its state, and draws its clear at half and
 * inert, as React's. [clearLabel] names the clear in the product's language.
 * [required] says [requiredLabel] first of the field's state (decision 265,
 * GAP-469): the row has no label to mark. [maxLength] takes at most that
 * many characters, typed or pasted, as the browser's `maxlength` (GAP-471).
 * [keyboardOptions] is the keyboard (GAP-473): React's `inputMode` is its
 * `keyboardType`, `autoCapitalize` its `capitalization`, `enterKeyHint` its
 * `imeAction`, search by default and while the caller's names none. Any
 * action key that ends the query, Search, Go, Send, Done, Next or Previous,
 * reports `search_initiated` with the visitor's words as `query`, as React's
 * Enter does, then runs the caller's
 * [keyboardActions], else the key's own default. [autoComplete] is what it
 * holds, for the phone to offer what it has saved (GAP-474).
 *
 * @param trailing What sits at the end of the search row — the assistant's
 * button, in the SDK's sheet. The row is the component's, not the caller's:
 * the field fills its width, so a pair composed by hand ends up on two lines
 * the moment the row is narrow, and on the web it did exactly that. Nothing a
 * caller passes here can put them apart.
 */
@Composable
fun KozmosSearchBar(
    value: String,
    onValueChange: (String) -> Unit,
    onClear: (() -> Unit)? = null,
    placeholder: String = "Search...",
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    readOnlyLabel: String = KozmosFieldState.READ_ONLY_LABEL,
    clearLabel: String = "Clear search",
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    maxLength: Int? = null,
    keyboardOptions: KeyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    autoComplete: KozmosAutoComplete? = null,
    trailing: (@Composable () -> Unit)? = null
) {
    if (trailing != null) {
        Row(
            modifier = modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // The field takes what is left; what follows keeps its own width.
            KozmosSearchBar(
                value = value,
                onValueChange = onValueChange,
                onClear = onClear,
                placeholder = placeholder,
                modifier = Modifier.weight(1f),
                enabled = enabled,
                readOnly = readOnly,
                readOnlyLabel = readOnlyLabel,
                clearLabel = clearLabel,
                required = required,
                requiredLabel = requiredLabel,
                maxLength = maxLength,
                keyboardOptions = keyboardOptions,
                keyboardActions = keyboardActions,
                autoComplete = autoComplete
            )
            trailing()
        }
        return
    }

    val trackEvent = LocalKozmosAnalytics.current
    // The clear takes a press: not while disabled or read only, as React's
    // `disabled={disabled || readOnly}`.
    val clearTakesPress = enabled && !readOnly
    // The action key ends the query, whichever it is: reported, then the
    // caller's, else the key's own default (Next moves on).
    val track: KeyboardActionScope.(ImeAction, (KeyboardActionScope.() -> Unit)?) -> Unit = { action, own ->
        trackEvent(com.kozmos.providers.KozmosAnalyticsEvent(
            component = "SearchBar",
            eventName = "search_initiated",
            properties = mapOf("query" to value)
        ))
        if (own != null) own() else defaultKeyboardAction(action)
    }
    val actions = KeyboardActions(
        onDone = { track(ImeAction.Done, keyboardActions.onDone) },
        onGo = { track(ImeAction.Go, keyboardActions.onGo) },
        onNext = { track(ImeAction.Next, keyboardActions.onNext) },
        onPrevious = { track(ImeAction.Previous, keyboardActions.onPrevious) },
        onSearch = { track(ImeAction.Search, keyboardActions.onSearch) },
        onSend = { track(ImeAction.Send, keyboardActions.onSend) }
    )

    // 44 tall: a control's height, the prototype's field. A basic field, since
    // Material's outlined one will not go below 56.
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    Surface(
        modifier = modifier.fillMaxWidth().kozmosShadow(KozmosShadowRole.Floating, shape),
        shape = shape,
        color = KozmosThemeTokens.primitivesColorsBackground0,
        // React's `border-input`: on a dark sheet the shadow does not show, so
        // this is the field's edge (GAP-556).
        border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderInput)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(44.dp)
                .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing150),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
        ) {
            Icon(
                imageVector = KozmosPointrIcons.SearchMd,
                contentDescription = null,
                tint = KozmosThemeTokens.primitivesColorsForeground400,
                modifier = Modifier.size(18.dp)
            )
            // At most `maxLength` characters (GAP-471), held with its caret and
            // what a keyboard is composing.
            val held = rememberKozmosHeldText(value, maxLength, onValueChange)
            BasicTextField(
                value = held.value,
                // At most `maxLength` characters (GAP-471): a refused
                // keystroke reaches no one.
                onValueChange = held.onValueChange,
                enabled = enabled,
                readOnly = readOnly,
                singleLine = true,
                // Disabled, the query is grey, on a bar that stays white
                // (decisions 267 and 301).
                textStyle = MaterialTheme.typography.bodyMedium.copy(
                    color = if (enabled) KozmosInk.Default else KozmosDisabled.Ink
                ),
                cursorBrush = SolidColor(KozmosThemeTokens.primitivesColorsTheme600),
                // A caller's keyboard that names no key keeps the search's.
                keyboardOptions = keyboardOptions.searchingByDefault(),
                keyboardActions = actions,
                // Required and read only, said on the field (GAP-449, GAP-469).
                modifier = Modifier
                    .weight(1f)
                    .kozmosAutofill(autoComplete, enabled && !readOnly, held::fill)
                    .semantics {
                        contentDescription = placeholder
                        kozmosFieldState(
                            readOnly = readOnly && enabled,
                            readOnlyLabel = readOnlyLabel,
                            inError = false,
                            errorMessage = null,
                            required = required,
                            requiredLabel = requiredLabel
                        )
                    },
                decorationBox = { inner ->
                    Box(contentAlignment = Alignment.CenterStart) {
                        if (value.isEmpty()) {
                            Text(
                                placeholder,
                                style = MaterialTheme.typography.bodyMedium,
                                color = if (enabled) KozmosThemeTokens.primitivesColorsForeground400 else KozmosDisabled.Ink
                            )
                        }
                        inner()
                    }
                }
            )
            if (value.isNotEmpty()) {
                // A 24 grey circle to see; the 44 button around it to hit.
                // Drawn whenever there is a query, as React's and SwiftUI's
                // are (GAP-521): it empties the query, then tells [onClear].
                IconButton(
                    onClick = {
                        trackEvent(com.kozmos.providers.KozmosAnalyticsEvent("SearchBar", "search_cleared"))
                        onValueChange("")
                        onClear?.invoke()
                    },
                    enabled = clearTakesPress,
                    colors = IconButtonDefaults.iconButtonColors(
                        contentColor = KozmosThemeTokens.primitivesColorsForeground400,
                        disabledContentColor = KozmosThemeTokens.primitivesColorsForeground400
                    ),
                    // Inert, drawn at half: the bar's own ruling (decision 267).
                    modifier = Modifier.size(44.dp).alpha(if (clearTakesPress) 1f else KozmosDisabled.Clear)
                ) {
                    Box(
                        modifier = Modifier
                            .size(KozmosDimensions.primitivesLayoutSizing300)
                            .clip(CircleShape)
                            // React's muted fill, background/100 (GAP-521).
                            .background(KozmosThemeTokens.primitivesColorsBackground100),
                        contentAlignment = Alignment.Center
                    ) {
                        // Pointr's x-close at 14, as the web's (decision 253).
                        Icon(
                            imageVector = KozmosPointrIcons.XClose,
                            contentDescription = clearLabel,
                            modifier = Modifier.size(14.dp)
                        )
                    }
                }
            }
        }
    }
}

/** [KozmosSearchBar] as it was before its `autoComplete`: a call that passes it all by position is this one. */
@Composable
fun KozmosSearchBar(
    value: String,
    onValueChange: (String) -> Unit,
    onClear: (() -> Unit)?,
    placeholder: String,
    modifier: Modifier,
    enabled: Boolean,
    readOnly: Boolean,
    readOnlyLabel: String,
    clearLabel: String,
    required: Boolean,
    requiredLabel: String,
    maxLength: Int?,
    keyboardOptions: KeyboardOptions,
    keyboardActions: KeyboardActions,
    trailing: (@Composable () -> Unit)?
) = KozmosSearchBar(
    value, onValueChange, onClear, placeholder, modifier, enabled, readOnly, readOnlyLabel, clearLabel, required,
    requiredLabel, maxLength, keyboardOptions, keyboardActions, autoComplete = null, trailing = trailing
)
