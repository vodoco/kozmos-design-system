package com.kozmos.components.multiselect

import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.LiveRegionMode
import com.kozmos.components.chip.KozmosFieldChip
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.KozmosFieldLabel
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.kozmos.components.combobox.selectionFieldColors
import com.kozmos.components.fieldwrapper.KozmosMixedReset
import com.kozmos.components.fieldwrapper.KozmosMixedValue
import com.kozmos.components.fieldwrapper.kozmosFieldPress
import com.kozmos.components.fieldwrapper.kozmosUnsaidWhen
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.listbox.KozmosOptionList
import com.kozmos.components.listbox.orderedByGroup
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.fieldwrapper.KozmosFieldButton
import com.kozmos.components.fieldwrapper.KozmosFieldSays
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics

/**
 * [mixed] (GAP-255, decision 188): the field stands for several selections
 * that differ, and shows none of its own: no chips, [mixedLabel] in the
 * placeholder's place, said once as the field's state; its list checks no
 * option and offers no clear, and a choice reports that option alone, the
 * edit after which the product clears `mixed`. [onResetMixed] offers
 * [resetMixedLabel] under the field once it is no longer mixed, never while
 * it is disabled or read-only; pressed, focus goes back to the field.
 * [KozmosMixedValue] has the whole of it.
 *
 * A press on the field, its chips' words and the room round them too, gives
 * it the focus and opens the list, and so do typing and the chevron. Focus
 * alone does not open it, nor does focus that leaves close it.
 *
 * [maxSelected] (GAP-439) is how many options may be chosen: once they are,
 * every other is disabled, and can be chosen again when one is let go.
 * TalkBack hears [maxSelectedLabel], given the limit, politely and once, as
 * the choice reaches it, whoever made it; never as the field appears.
 *
 * [filterOption] says whether an option is listed for what is typed, given
 * the text as it stands. Left out, one is whose label, value or description
 * holds it, its case and the spaces round it aside.
 */
@Composable
fun KozmosMultiSelect(
    selectedValues: List<String>,
    onValueChange: (List<String>) -> Unit,
    searchValue: String,
    onSearchValueChange: (String) -> Unit,
    options: List<KozmosListboxOption>,
    modifier: Modifier = Modifier,
    label: String? = null,
    placeholder: String = "Select options",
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
    maxSelected: Int? = null,
    maxSelectedLabel: (Int) -> String = { "Limit of $it reached" },
    filterOption: ((KozmosListboxOption, String) -> Boolean)? = null
) {
    val trackEvent = LocalKozmosAnalytics.current
    val removed = { value: String -> trackEvent(KozmosAnalyticsEvent(component = "MultiSelect", eventName = "option_removed", properties = mapOf("value" to value))) }
    var internalExpanded by rememberSaveable { mutableStateOf(defaultExpanded) }
    // Shown only while the field can be used, as Combobox's list is: a
    // disabled or read-only field shows no list, whatever `expanded` says.
    val isExpanded = (expanded ?: internalExpanded) && enabled && !readOnly
    val setExpanded: (Boolean) -> Unit = { next ->
        if (expanded == null) internalExpanded = next
        onExpandedChange?.invoke(next)
    }
    // And closed as either turns on, as React's MultiSelect closes its list,
    // so it does not open again by itself when the field can be used again.
    LaunchedEffect(enabled, readOnly) {
        if ((!enabled || readOnly) && (expanded ?: internalExpanded)) setExpanded(false)
    }
    val effectiveStatus = if (error) KozmosInputStatus.Error else status
    val supportingText = errorMessage ?: helperText
    val colors = selectionFieldColors(effectiveStatus, enabled, readOnly)
    val fieldShape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    // Mixed (GAP-255), no option is the choice: no chips, none checked,
    // nothing to clear, and a choice starts from none, so it is that option
    // alone. The product clears `mixed` on that edit.
    val shownValues = if (mixed) emptyList() else selectedValues
    val fieldFocus = remember { FocusRequester() }
    val openList = { if (!isExpanded) setExpanded(true) }
    val selectedOptions = shownValues.mapNotNull { value ->
        options.firstOrNull { it.value == value }
    }
    val limited = maxSelected != null
    val atLimit = maxSelected != null && shownValues.size >= maxSelected
    // Said as the choice reaches the limit: not as the field appears, nor as
    // it is given a limit it is already at.
    var seen by remember { mutableStateOf(limited to atLimit) }
    var saysLimit by remember { mutableStateOf(false) }
    LaunchedEffect(limited, atLimit) {
        if (seen == limited to atLimit) return@LaunchedEffect
        saysLimit = seen.first && atLimit
        seen = limited to atLimit
    }
    val filteredOptions = options.filter { option ->
        if (filterOption != null) return@filter filterOption(option, searchValue)
        val query = searchValue.trim().lowercase()
        query.isEmpty() ||
            option.label.lowercase().contains(query) ||
            option.value.lowercase().contains(query) ||
            (option.description?.lowercase()?.contains(query) == true)
    }.orderedByGroup(all = options).map { if (atLimit && it.value !in shownValues) it.copy(disabled = true) else it }

    Box(modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)
        ) {
            if (label != null) {
                KozmosFieldLabel(text = label, required = required, color = colors.label)
            }

            KozmosChipField(
                colors = colors,
                takesTyping = enabled && !readOnly,
                onPress = if (!enabled || readOnly) null else ({
                    fieldFocus.requestFocus()
                    openList()
                }),
                chips = {
                    selectedOptions.forEach { option ->
                        KozmosFieldChip(
                            text = option.label,
                            enabled = enabled,
                            readOnly = readOnly,
                            onRemove = {
                                removed(option.value)
                                onValueChange(shownValues.filterNot { it == option.value })
                            }
                        )
                    }
                },
                typing = {
                    BasicTextField(
                        value = searchValue,
                        onValueChange = {
                            onSearchValueChange(it)
                            if (enabled && !readOnly) setExpanded(true)
                        },
                        enabled = enabled,
                        readOnly = readOnly,
                        singleLine = true,
                        textStyle = MaterialTheme.typography.bodyMedium.copy(color = colors.text),
                        cursorBrush = SolidColor(KozmosThemeTokens.primitivesColorsTheme600),
                        modifier = Modifier
                            .focusRequester(fieldFocus)
                            .then(if (!enabled || readOnly) Modifier else Modifier.kozmosFieldPress(fieldFocus) { openList() })
                            // Mixed with nothing typed, said as its state; read
                            // only and in error, said on the field itself
                            // (GAP-235, GAP-236).
                            .semantics {
                                kozmosFieldState(
                                    readOnly = readOnly,
                                    readOnlyLabel = readOnlyLabel,
                                    inError = effectiveStatus == KozmosInputStatus.Error,
                                    errorMessage = errorMessage,
                                    stateParts = listOfNotNull(mixedLabel.takeIf { mixed && searchValue.isEmpty() }),
                                    required = required,
                                    requiredLabel = requiredLabel
                                )
                            }
                            .heightIn(min = TypingHeight),
                        decorationBox = { innerTextField ->
                            Box(
                                // The hint 12 in, as every field's.
                                modifier = Modifier.fillMaxWidth().padding(start = KozmosDimensions.primitivesLayoutSpacing50),
                                contentAlignment = Alignment.CenterStart
                            ) {
                                if (searchValue.isEmpty() && shownValues.isEmpty()) {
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
                },
                // The clear and the chevron are 44 targets, as React's Combobox's
                // are (`h-field w-field`, 44 in touch).
                actions = {
                    if (clearable && shownValues.isNotEmpty() && enabled && !readOnly) {
                        // Pointr's x-close at 16, as the web's (decision 253).
                        KozmosFieldButton(
                            icon = KozmosPointrIcons.XClose,
                            label = "Clear selected options",
                            onClick = {
                                trackEvent(KozmosAnalyticsEvent(component = "MultiSelect", eventName = "selection_cleared", properties = emptyMap()))
                                onValueChange(emptyList())
                                onSearchValueChange("")
                                setExpanded(false)
                            }
                        )
                    }

                    KozmosFieldButton(
                        icon = KozmosPointrIcons.ChevronDown,
                        label = if (isExpanded) "Close options" else "Open options",
                        turned = if (isExpanded) 180f else 0f,
                        onClick = { if (enabled && !readOnly) setExpanded(!isExpanded) },
                        enabled = enabled && !readOnly
                    )
                }
            )

            if (isExpanded) {
                if (filteredOptions.isEmpty()) {
                    Text(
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
                    KozmosOptionList(
                        options = filteredOptions,
                        selectedValues = shownValues,
                        onSelectionChange = { nextValues, option ->
                            if (enabled && !readOnly) {
                                if (option.value in shownValues) removed(option.value)
                                else trackEvent(KozmosAnalyticsEvent(component = "MultiSelect", eventName = "option_selected", properties = mapOf("value" to option.value)))
                                onValueChange(nextValues)
                                onSearchValueChange("")
                            }
                        },
                        multiple = true,
                        enabled = enabled && !readOnly
                    )
                }
            }

            if (KozmosMixedValue.showsReset(mixed, onResetMixed, enabled, readOnly)) {
                KozmosMixedReset(label = resetMixedLabel, onClick = {
                    // The query goes with the edit, and focus goes back to the
                    // field, as on the web.
                    onSearchValueChange("")
                    setExpanded(false)
                    fieldFocus.requestFocus()
                    onResetMixed?.invoke()
                })
            }

            if (!supportingText.isNullOrBlank()) {
                Text(text = supportingText, style = MaterialTheme.typography.bodyMedium, color = colors.helper)
            }
        }

        // In live regions there from the start, beside the column, where they
        // take no gap under the field. The limit's is one of its own: sharing
        // one, it would be said again as "No results found" came and went.
        KozmosFieldSays(emptyText.takeIf { isExpanded && filteredOptions.isEmpty() }, Modifier.align(Alignment.TopStart))
        if (maxSelected != null) {
            Box(Modifier.align(Alignment.BottomStart).size(1.dp).clearAndSetSemantics {
                liveRegion = LiveRegionMode.Polite
                if (saysLimit && atLimit) contentDescription = maxSelectedLabel(maxSelected)
            })
        }
    }
}
