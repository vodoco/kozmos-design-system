package com.kozmos.components.combobox

import com.kozmos.components.tourstep.rememberTouchExploration
import com.kozmos.components.surface.KozmosFieldPopup
import androidx.compose.ui.unit.round
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.Key
import androidx.compose.runtime.SideEffect
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.activity.compose.BackHandler
import com.kozmos.components.fieldwrapper.kozmosFieldLabelColor
import com.kozmos.components.fieldwrapper.kozmosFieldMessageColor
import com.kozmos.components.fieldwrapper.kozmosFieldName
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.KozmosFieldLabel
import com.kozmos.components.fieldwrapper.LocalKozmosFieldLabelDrawn
import com.kozmos.components.fieldwrapper.rememberKozmosHeldText
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import com.kozmos.components.listbox.KozmosOptionList
import com.kozmos.components.listbox.orderedByGroup
import com.kozmos.components.listbox.KozmosPickerAction
import com.kozmos.components.listbox.rowKey
import com.kozmos.components.listbox.validPickerActions
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.unit.dp
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import com.kozmos.components.fieldwrapper.KozmosMixedReset
import com.kozmos.components.fieldwrapper.KozmosMixedValue
import com.kozmos.components.fieldwrapper.kozmosFieldPress
import com.kozmos.components.fieldwrapper.kozmosUnsaidWhen
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.fieldwrapper.kozmosFieldLook
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.fieldwrapper.KozmosFieldButton
import com.kozmos.components.fieldwrapper.kozmosFieldButton
import com.kozmos.components.fieldwrapper.KozmosFieldSays
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics

/** Where Combobox's open list goes, as React's `popupLayout` (GAP-417). */
enum class KozmosComboboxPopupLayout {
    /**
     * In a window of its own under the field, over the page, as wide as the
     * field; over the field where there is more room. It opens as the field
     * takes the focus, whoever gives it, and the field keeps the focus and its
     * keyboard. A choice, a press outside, Back, Escape and focus that leaves
     * the field close it. Closed with the focus still in the field, it stays
     * closed until the field is pressed or typed in, or its button or an arrow,
     * down or up, is pressed. The arrow goes into its rows, open or not: to the
     * one after or before the row the focus was last in, to the choice where the
     * list was opened on one, or to the first or the last, as it does once
     * something is typed. TalkBack goes in by the field's button.
     */
    Overlay,

    /**
     * In the page under the field, which it moves down; the default. A press
     * on the field opens it, and so do typing and the field's button; focus
     * alone does not, nor does focus that leaves close it.
     */
    Inline
}

data class KozmosComboboxLabels(
    val clear: String = "Clear selection",
    val open: String = "Open options",
    val close: String = "Close options"
)

internal fun filteredComboboxOptions(options: List<KozmosListboxOption>, inputValue: String, filterLocally: Boolean): List<KozmosListboxOption> {
    if (!filterLocally) return options
    val query = inputValue.trim().lowercase()
    return options.filter { option -> query.isEmpty() || option.label.lowercase().contains(query) || option.value.lowercase().contains(query) || (option.description?.lowercase()?.contains(query) == true) }
}

/**
 * Whether the field's text is the chosen option's [name], and the visitor has
 * [typed] none since the list opened. A name is not a search: the list
 * filtered by it hid every other choice (GAP-588). A choice that was never
 * among the options has no name, and its text is one until something is typed.
 */
internal fun comboboxShowsName(inputValue: String, value: String, name: String?, typed: Boolean): Boolean =
    value.isNotEmpty() && !typed && (name == null || name == inputValue)

// Preserve the released positional and trailing-lambda signature.
@Composable
fun KozmosCombobox(
    value: String,
    onValueChange: (String, KozmosListboxOption?) -> Unit,
    inputValue: String,
    onInputValueChange: (String) -> Unit,
    options: List<KozmosListboxOption>,
    modifier: Modifier = Modifier,
    label: String? = null,
    placeholder: String = "Select option",
    enabled: Boolean = true,
    readOnly: Boolean = false,
    status: KozmosInputStatus = KozmosInputStatus.Default,
    error: Boolean = false,
    helperText: String? = null,
    errorMessage: String? = null,
    emptyText: String = "No results found",
    clearable: Boolean = true,
    expanded: Boolean? = null,
    defaultExpanded: Boolean = false,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    /** Said as a read-only field's state (GAP-235); a product that translates passes its own. */
    readOnlyLabel: String = KozmosFieldState.READ_ONLY_LABEL,
    /** Said "Required" in the field's state, the mark after the label (decision 265, GAP-469). */
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    /** At most this many characters typed, as the browser's `maxlength` (GAP-471). */
    maxLength: Int? = null,
    /**
     * The keyboard (GAP-473): React's `inputMode` is its `keyboardType`,
     * `autoCapitalize` its `capitalization`, `enterKeyHint` its `imeAction`.
     */
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    /** [KozmosComboboxPopupLayout.Overlay] opens the list over what is under the field; see there. */
    popupLayout: KozmosComboboxPopupLayout = KozmosComboboxPopupLayout.Inline
) = KozmosCombobox(value, onValueChange, inputValue, onInputValueChange, options,
    KozmosComboboxLabels(), modifier, label, placeholder, enabled, readOnly, status, error,
    helperText, errorMessage, emptyText, clearable, expanded, defaultExpanded, onExpandedChange,
    mixed = mixed, mixedLabel = mixedLabel, onResetMixed = onResetMixed, resetMixedLabel = resetMixedLabel,
    readOnlyLabel = readOnlyLabel, required = required, requiredLabel = requiredLabel, maxLength = maxLength,
    keyboardOptions = keyboardOptions, keyboardActions = keyboardActions, popupLayout = popupLayout)

@Composable
fun KozmosCombobox(
    value: String,
    onValueChange: (String, KozmosListboxOption?) -> Unit,
    inputValue: String,
    onInputValueChange: (String) -> Unit,
    options: List<KozmosListboxOption>,
    controlLabels: KozmosComboboxLabels,
    modifier: Modifier = Modifier,
    label: String? = null,
    placeholder: String = "Select option",
    enabled: Boolean = true,
    readOnly: Boolean = false,
    status: KozmosInputStatus = KozmosInputStatus.Default,
    error: Boolean = false,
    helperText: String? = null,
    errorMessage: String? = null,
    emptyText: String = "No results found",
    clearable: Boolean = true,
    expanded: Boolean? = null,
    defaultExpanded: Boolean = false,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    /** Said as a read-only field's state (GAP-235); a product that translates passes its own. */
    readOnlyLabel: String = KozmosFieldState.READ_ONLY_LABEL,
    /** Said "Required" in the field's state, the mark after the label (decision 265, GAP-469). */
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    /** At most this many characters typed, as the browser's `maxlength` (GAP-471). */
    maxLength: Int? = null,
    /**
     * The keyboard (GAP-473): React's `inputMode` is its `keyboardType`,
     * `autoCapitalize` its `capitalization`, `enterKeyHint` its `imeAction`.
     */
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    /** [KozmosComboboxPopupLayout.Overlay] opens the list over what is under the field; see there. */
    popupLayout: KozmosComboboxPopupLayout = KozmosComboboxPopupLayout.Inline
) = KozmosCombobox(value, onValueChange, inputValue, onInputValueChange, options,
    controlLabels, true, modifier, label, placeholder, enabled, readOnly, status, error,
    helperText, errorMessage, emptyText, clearable, expanded, defaultExpanded, onExpandedChange,
    mixed = mixed, mixedLabel = mixedLabel, onResetMixed = onResetMixed, resetMixedLabel = resetMixedLabel,
    readOnlyLabel = readOnlyLabel, required = required, requiredLabel = requiredLabel, maxLength = maxLength,
    keyboardOptions = keyboardOptions, keyboardActions = keyboardActions, popupLayout = popupLayout)

/** Explicit host filtering without changing either existing positional/trailing-lambda overload. */
@Composable
fun KozmosCombobox(
    value: String,
    onValueChange: (String, KozmosListboxOption?) -> Unit,
    inputValue: String,
    onInputValueChange: (String) -> Unit,
    options: List<KozmosListboxOption>,
    controlLabels: KozmosComboboxLabels,
    filterLocally: Boolean,
    modifier: Modifier = Modifier,
    label: String? = null,
    placeholder: String = "Select option",
    enabled: Boolean = true,
    readOnly: Boolean = false,
    status: KozmosInputStatus = KozmosInputStatus.Default,
    error: Boolean = false,
    helperText: String? = null,
    errorMessage: String? = null,
    emptyText: String = "No results found",
    clearable: Boolean = true,
    expanded: Boolean? = null,
    defaultExpanded: Boolean = false,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    /** Said as a read-only field's state (GAP-235); a product that translates passes its own. */
    readOnlyLabel: String = KozmosFieldState.READ_ONLY_LABEL,
    /** Said "Required" in the field's state, the mark after the label (decision 265, GAP-469). */
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    /** At most this many characters typed, as the browser's `maxlength` (GAP-471). */
    maxLength: Int? = null,
    /**
     * The keyboard (GAP-473): React's `inputMode` is its `keyboardType`,
     * `autoCapitalize` its `capitalization`, `enterKeyHint` its `imeAction`.
     */
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    /** [KozmosComboboxPopupLayout.Overlay] opens the list over what is under the field; see there. */
    popupLayout: KozmosComboboxPopupLayout = KozmosComboboxPopupLayout.Inline
) = KozmosCombobox(value, onValueChange, inputValue, onInputValueChange, options,
    controlLabels, filterLocally, emptyList(), modifier, label, placeholder, enabled, readOnly, status, error,
    helperText, errorMessage, emptyText, clearable, expanded, defaultExpanded, onExpandedChange,
    mixed = mixed, mixedLabel = mixedLabel, onResetMixed = onResetMixed, resetMixedLabel = resetMixedLabel,
    readOnlyLabel = readOnlyLabel, required = required, requiredLabel = requiredLabel, maxLength = maxLength,
    keyboardOptions = keyboardOptions, keyboardActions = keyboardActions, popupLayout = popupLayout)

/** Commands are unfiltered, do not change query/selection, and request dismissal before activation. */
@Composable
fun KozmosCombobox(
    value: String, onValueChange: (String, KozmosListboxOption?) -> Unit,
    inputValue: String, onInputValueChange: (String) -> Unit, options: List<KozmosListboxOption>,
    controlLabels: KozmosComboboxLabels, filterLocally: Boolean,
    popupActions: List<KozmosPickerAction>,
    modifier: Modifier = Modifier, label: String? = null, placeholder: String = "Select option",
    enabled: Boolean = true, readOnly: Boolean = false,
    status: KozmosInputStatus = KozmosInputStatus.Default, error: Boolean = false,
    helperText: String? = null, errorMessage: String? = null, emptyText: String = "No results found",
    clearable: Boolean = true, expanded: Boolean? = null, defaultExpanded: Boolean = false,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    // GAP-153: the field stands for several values that differ. No option is
    // the choice, though the visitor may type a query. KozmosMixedValue has it.
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    /** Said as a read-only field's state (GAP-235); a product that translates passes its own. */
    readOnlyLabel: String = KozmosFieldState.READ_ONLY_LABEL,
    /** Said "Required" in the field's state, the mark after the label (decision 265, GAP-469). */
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    /** At most this many characters typed, as the browser's `maxlength` (GAP-471). */
    maxLength: Int? = null,
    /**
     * The keyboard (GAP-473): React's `inputMode` is its `keyboardType`,
     * `autoCapitalize` its `capitalization`, `enterKeyHint` its `imeAction`.
     */
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    /** [KozmosComboboxPopupLayout.Overlay] opens the list over what is under the field; see there. */
    popupLayout: KozmosComboboxPopupLayout = KozmosComboboxPopupLayout.Inline
) {
    val named = kozmosFieldName(label)
    val track = LocalKozmosAnalytics.current
    val sendsValue = LocalKozmosComboboxSendsValue.current
    var internalExpanded by rememberSaveable { mutableStateOf(defaultExpanded) }
    val isExpanded = (expanded ?: internalExpanded) && enabled && !readOnly
    val inputFocus = remember { FocusRequester() }
    var inputFocused by remember { mutableStateOf(false) }
    // Whether the field had focus while the popup was open: only then does a command hand it back.
    var restoresInputFocus by remember { mutableStateOf(false) }
    // The visitor has typed since the list opened: false again as it closes.
    var typed by remember { mutableStateOf(false) }
    LaunchedEffect(isExpanded) { if (isExpanded) restoresInputFocus = inputFocused else typed = false }
    val setExpanded: (Boolean) -> Unit = { next ->
        if (expanded == null) internalExpanded = next
        onExpandedChange?.invoke(next)
    }
    val overlays = popupLayout == KozmosComboboxPopupLayout.Overlay
    val overlaid = overlays && isExpanded
    // An overlaid list opens as the field takes the focus, but not as the reset hands it back.
    var opensOnFocus by remember { mutableStateOf(true) }
    // The field, in the window: what an overlaid list opens from.
    var fieldBounds by remember { mutableStateOf<IntRect?>(null) }
    // An overlaid list's window takes the focus only for who asks to go in.
    var listTakesFocus by remember { mutableStateOf(false) }
    if (!overlaid && listTakesFocus) SideEffect { listTakesFocus = false }
    val exploring = rememberTouchExploration()
    // TalkBack is told of a window that takes the focus. One that has not is
    // still to open, to who hears it: the field's button says so, and goes in.
    val entersList = overlays && !listTakesFocus && exploring()
    // The row the focus was last in, until something is typed: an arrow goes on from it, as from the web's active option.
    var lastRow by remember(inputValue) { mutableStateOf<String?>(null) }
    // Whether the arrow that goes in is the up one.
    var goesBack by remember { mutableStateOf(false) }
    val nextRow = remember { FocusRequester() }
    // Focus that leaves the field and its buttons closes it. Asked once it has
    // settled: on its way from one to another it is nowhere for a moment.
    var rowHasFocus by remember { mutableStateOf(false) }
    var rowHadFocus by remember { mutableStateOf(false) }
    LaunchedEffect(rowHasFocus) {
        if (rowHadFocus && !rowHasFocus && overlaid && !listTakesFocus) setExpanded(false)
        rowHadFocus = rowHasFocus
    }
    // Turning mixed (GAP-153), the field's text goes with its choice, as on
    // the web; a query typed while mixed is the visitor's and stays. Only on
    // the turn, never as the field enters composition again (a rotation, a
    // list scrolled back, a tab returned to), which would wipe that query.
    var wasMixed by remember { mutableStateOf(mixed) }
    LaunchedEffect(mixed) {
        if (mixed && !wasMixed && inputValue.isNotEmpty()) onInputValueChange("")
        wasMixed = mixed
    }
    val effectiveStatus = if (error) KozmosInputStatus.Error else status
    val supportingText = errorMessage ?: helperText
    // Mixed, no option is the choice.
    val chosen = if (mixed) "" else value
    val chosenLabel = options.firstOrNull { it.value == chosen }?.label
    // The choice's name, kept when its option leaves `options`, as an async search's does.
    var keptName by remember(chosen) { mutableStateOf(chosenLabel) }
    if (chosenLabel != null && chosenLabel != keptName) SideEffect { keptName = chosenLabel }
    val showsName = comboboxShowsName(inputValue, chosen, chosenLabel ?: keptName, typed)
    val filteredOptions = filteredComboboxOptions(options, if (showsName) "" else inputValue, filterLocally).orderedByGroup(all = options)
    val colors = selectionFieldColors(effectiveStatus, enabled, readOnly)
    val fieldShape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)
    ) {
        if (label != null && LocalKozmosFieldLabelDrawn.current) {
            KozmosFieldLabel(
                text = label,
                required = required,
                color = colors.label,
                // The field carries this name; heard here too, it is said twice.
                modifier = Modifier.clearAndSetSemantics { }
            )
        }

        val hasRows = filteredOptions.isNotEmpty() || popupActions.isNotEmpty()
        val rows = filteredOptions.filter { !it.disabled }.map { it.value } + validPickerActions(popupActions).filter { !it.disabled }.map { it.rowKey }
        val at = rows.indexOf(lastRow)
        // Opened on a choice, an arrow goes in at it, whichever it is, as the web's list opens with it active.
        val next = if (showsName && lastRow == null && chosen in rows) chosen else if (goesBack) rows.getOrNull(at - 1) ?: rows.lastOrNull() else rows.getOrNull(at + 1) ?: rows.firstOrNull()
        // Open over the page, its arrows go round, from its last row to its
        // first and back, as the web's (GAP-628): there is nothing past them in
        // its window. In the page they go on to what follows, the platform's way.
        val (firstRow, endRow) = remember { FocusRequester() to FocusRequester() }
        val round = Modifier.onKeyEvent { event ->
            val to = when {
                event.type != KeyEventType.KeyDown || rows.isEmpty() -> null
                event.key == Key.DirectionDown && lastRow == rows.last() -> firstRow
                event.key == Key.DirectionUp && lastRow == rows.first() -> endRow
                else -> null
            }
            to?.requestFocus()
            to != null
        }
        val list: @Composable (Modifier) -> Unit = { listModifier ->
            KozmosOptionList(
                options = filteredOptions,
                modifier = if (overlays) listModifier.then(round) else listModifier,
                // Mixed, no option is the choice: none is checked.
                selectedValues = if (chosen.isEmpty()) emptyList() else listOf(chosen),
                onSelectionChange = { nextValues, option ->
                    if (enabled && !readOnly && !option.disabled) {
                        // From a list its keys are in, back to the field.
                        if (listTakesFocus && restoresInputFocus) inputFocus.requestFocus()
                        setExpanded(false)
                        track(KozmosAnalyticsEvent(component = "Combobox", eventName = "option_selected", properties = if (sendsValue) mapOf("value" to option.value) else null))
                        onValueChange(nextValues.firstOrNull().orEmpty(), option)
                        onInputValueChange(option.label)
                    }
                },
                enabled = enabled && !readOnly,
                multiple = false,
                emptyText = emptyText.takeUnless { it == supportingText },
                rowModifier = { row ->
                    if (!overlays) Modifier
                    else Modifier.onFocusChanged { if (it.isFocused) lastRow = row }
                        .then(if (row == next) Modifier.focusRequester(nextRow) else Modifier)
                        .then(if (row == rows.firstOrNull()) Modifier.focusRequester(firstRow) else Modifier)
                        .then(if (row == rows.lastOrNull()) Modifier.focusRequester(endRow) else Modifier)
                },
                actions = popupActions.map { action -> action.copy(onAction = {
                    if (enabled && !readOnly && !action.disabled) {
                        // Focusing a field that did not have focus raises the keyboard
                        // over the map a command may be sending the visitor to.
                        if (restoresInputFocus) inputFocus.requestFocus()
                        setExpanded(false)
                        action.onAction()
                    }
                }) }
            )
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .then(
                    if (!overlays) Modifier
                    else Modifier
                        .onGloballyPositioned { fieldBounds = IntRect(it.positionInWindow().round(), it.size) }
                        // From the field and from its buttons.
                        .onPreviewKeyEvent { event ->
                            if (event.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
                            when {
                                event.key == Key.Escape && overlaid -> setExpanded(false)
                                // Closed, one press opens it and goes in, from the field alone.
                                (event.key == Key.DirectionDown || event.key == Key.DirectionUp) && (overlaid || inputFocused && enabled && !readOnly) -> {
                                    goesBack = event.key == Key.DirectionUp
                                    listTakesFocus = hasRows
                                    if (!isExpanded) setExpanded(true)
                                }
                                else -> return@onPreviewKeyEvent false
                            }
                            true
                        }
                        .onFocusChanged { rowHasFocus = it.hasFocus }
                )
                .height(44.dp)
                .background(colors.background, fieldShape)
                .border(1.dp, colors.border, fieldShape),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Words the field shows under it already are not said for the list too.
            KozmosFieldSays(emptyText.takeIf { isExpanded && filteredOptions.isEmpty() && it != supportingText })
            // At most `maxLength` characters (GAP-471), held with its caret and
            // what a keyboard is composing; a change opens the list.
            val held = rememberKozmosHeldText(inputValue, maxLength) { taken: String ->
                typed = true
                onInputValueChange(taken)
                if (enabled && !readOnly) setExpanded(true)
            }
            BasicTextField(
                value = held.value,
                // At most `maxLength` characters (GAP-471): a refused
                // keystroke reaches no one.
                onValueChange = held.onValueChange,
                enabled = enabled,
                readOnly = readOnly,
                singleLine = true,
                keyboardOptions = keyboardOptions,
                keyboardActions = keyboardActions,
                textStyle = MaterialTheme.typography.bodyMedium.copy(color = colors.text),
                cursorBrush = SolidColor(KozmosThemeTokens.primitivesColorsTheme600),
                modifier = Modifier
                    .focusRequester(inputFocus)
                    .onFocusChanged {
                        val taken = it.isFocused && !inputFocused
                        inputFocused = it.isFocused
                        if (it.isFocused && isExpanded) restoresInputFocus = true
                        if (taken && overlays && opensOnFocus && enabled && !readOnly && !isExpanded) setExpanded(true)
                    }
                    .then(
                        if (!enabled || readOnly) Modifier
                        // The focus a press gives opens an overlaid list. A press outside leaves
                        // it in the field, unlike the web's, so one with it there opens it too.
                        else Modifier.kozmosFieldPress(inputFocus) { hadFocus -> if ((hadFocus || !overlays) && !isExpanded) setExpanded(true) }
                    )
                    .semantics {
                        contentDescription = named ?: placeholder
                        // Mixed with nothing typed, said as its state; read
                        // only and in error, said on the field itself
                        // (GAP-235, GAP-236).
                        kozmosFieldState(
                            readOnly = readOnly,
                            readOnlyLabel = readOnlyLabel,
                            inError = effectiveStatus == KozmosInputStatus.Error,
                            errorMessage = errorMessage,
                            stateParts = listOfNotNull(mixedLabel.takeIf { mixed && inputValue.isEmpty() }),
                            required = required,
                            requiredLabel = requiredLabel
                        )
                    }
                    .weight(1f)
                    .fillMaxHeight(),
                decorationBox = { innerTextField ->
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .fillMaxHeight()
                            .padding(start = KozmosDimensions.primitivesLayoutSpacing150),
                        contentAlignment = Alignment.CenterStart
                    ) {
                        if (inputValue.isEmpty()) {
                            Text(
                                text = if (mixed) mixedLabel else placeholder,
                                style = MaterialTheme.typography.bodyMedium,
                                color = colors.placeholder,
                                modifier = Modifier.kozmosUnsaidWhen(mixed)
                            )
                        }
                        innerTextField()
                    }
                }
            )

            if (clearable && inputValue.isNotEmpty() && enabled && !readOnly) {
                // Pointr's x-close at 16, as the web's (decision 253).
                KozmosFieldButton(
                    icon = KozmosPointrIcons.XClose,
                    label = controlLabels.clear,
                    onClick = {
                        // Mixed, there is no choice to clear, only the query:
                        // an empty choice would read as an edit that empties
                        // the property across the selection (GAP-153).
                        if (!mixed) {
                            track(KozmosAnalyticsEvent(component = "Combobox", eventName = "selection_cleared", properties = emptyMap()))
                            onValueChange("", null)
                        }
                        onInputValueChange("")
                        setExpanded(false)
                    },
                    modifier = Modifier.kozmosFieldButton()
                )
            }

            KozmosFieldButton(
                icon = KozmosPointrIcons.ChevronDown,
                label = if (isExpanded && !entersList) controlLabels.close else controlLabels.open,
                turned = if (isExpanded) 180f else 0f,
                onClick = {
                    if (enabled && !readOnly) {
                        listTakesFocus = entersList
                        if (entersList) { lastRow = null; goesBack = false }
                        if (!entersList || !isExpanded) setExpanded(!isExpanded)
                    }
                },
                enabled = enabled && !readOnly,
                modifier = Modifier.kozmosFieldButton()
            )

            // In the row, which it is anchored to; it takes no room there.
            // With nothing in it, there is no list, as on the web.
            if (overlaid && (hasRows || emptyText != supportingText)) {
                KozmosFieldPopup(
                    field = { fieldBounds },
                    takesFocus = listTakesFocus,
                    firstRow = nextRow.takeIf { next != null },
                    onDismissRequest = {
                        if (listTakesFocus && restoresInputFocus) inputFocus.requestFocus()
                        setExpanded(false)
                    },
                    content = list
                )
            }
        }
        if (overlaid && LocalOnBackPressedDispatcherOwner.current != null) BackHandler { setExpanded(false) }

        if (isExpanded && !overlaid) {
            if (!hasRows) {
                if (emptyText != supportingText) Text(
                    text = emptyText,
                    style = MaterialTheme.typography.bodyMedium,
                    color = KozmosThemeTokens.primitivesColorsForeground400,
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(KozmosThemeTokens.primitivesColorsBackground0, fieldShape)
                        .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, fieldShape)
                        .padding(KozmosDimensions.primitivesLayoutSpacing150)
                )
            } else {
                list(Modifier)
            }
        }

        if (KozmosMixedValue.showsReset(mixed, onResetMixed, enabled, readOnly)) {
            KozmosMixedReset(
                label = resetMixedLabel,
                onClick = {
                    // The text goes with the choice, typed or not, and focus
                    // goes back to the field, as on the web.
                    onInputValueChange("")
                    setExpanded(false)
                    opensOnFocus = false
                    inputFocus.requestFocus()
                    opensOnFocus = true
                    onResetMixed?.invoke()
                }
            )
        }

        if (!supportingText.isNullOrBlank()) {
            Text(
                text = supportingText,
                style = MaterialTheme.typography.bodyMedium,
                color = colors.helper
            )
        }
    }
}

/** Whether a choice's event names the option, as React's `includeValueInAnalytics`: a part whose options are the visitor's places says not. */
internal val LocalKozmosComboboxSendsValue = compositionLocalOf { true }

internal data class SelectionFieldColors(
    val background: androidx.compose.ui.graphics.Color,
    val border: androidx.compose.ui.graphics.Color,
    val text: androidx.compose.ui.graphics.Color,
    val placeholder: androidx.compose.ui.graphics.Color,
    val mark: androidx.compose.ui.graphics.Color,
    val label: androidx.compose.ui.graphics.Color,
    val helper: androidx.compose.ui.graphics.Color
)

@Composable
internal fun selectionFieldColors(
    status: KozmosInputStatus,
    enabled: Boolean,
    readOnly: Boolean
): SelectionFieldColors {
    val look = kozmosFieldLook(enabled, readOnly, status)
    return SelectionFieldColors(
        background = look.fill,
        border = look.edge,
        // The typed value is plain, as at rest, in every status (decision
        // 255); the label and the message carry the status.
        text = look.words,
        placeholder = look.hint,
        mark = look.mark,
        // The label and the message keep the status, or the words' colour
        // and foreground/400 at rest, disabled or not, as React's
        // FieldWrapper draws them: only the field dims.
        label = kozmosFieldLabelColor(status),
        helper = kozmosFieldMessageColor(status)
    )
}
