package com.kozmos.components.routelocationfield

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.combobox.KozmosComboboxLabels
import com.kozmos.components.fieldwrapper.LocalKozmosFieldLabelDrawn
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.listbox.KozmosPickerAction
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosHalfAtMost
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

enum class KozmosRouteLocationStatus { Idle, Loading, Ready, Empty, Error }
enum class KozmosRouteLocationFilterMode { Local, Host }

/**
 * Resolved identity is separate from query text. The host owns search,
 * cancellation and focus.
 *
 * Its buttons stand in the label's row, over the field, as React's: Clear once
 * something is typed, and Cancel where [onCancelEdit] is given. A chosen
 * location is a box with Clear in its label's row or, given [onEdit], Change
 * beside its label and its name.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun KozmosRouteLocationField(
    label: String, location: KozmosListboxOption?, query: String, options: List<KozmosListboxOption>,
    onQueryChange: (String) -> Unit, onSelect: (KozmosListboxOption) -> Unit, onClear: () -> Unit,
    modifier: Modifier = Modifier, onChooseMap: (() -> Unit)? = null,
    status: KozmosRouteLocationStatus = KozmosRouteLocationStatus.Idle, statusText: String? = null,
    placeholder: String = "Search for a place", clearLabel: String = "Clear location",
    openLabel: String = "Open options", closeLabel: String = "Close options",
    mapLabel: String = "Select from the map", emptyText: String = "No locations found", enabled: Boolean = true,
    filterMode: KozmosRouteLocationFilterMode = KozmosRouteLocationFilterMode.Local,
    onEdit: (() -> Unit)? = null, changeLabel: String = "Change",
    onCancelEdit: (() -> Unit)? = null, cancelEditLabel: String = "Cancel",
    currentPosition: KozmosListboxOption? = null, currentPositionLabel: String = "Current position"
) {
    val counts = options.groupingBy { it.value }.eachCount()
    val allowed = status == KozmosRouteLocationStatus.Idle || status == KozmosRouteLocationStatus.Ready
    val suggestions = if (allowed) options.filter { it.value.isNotBlank() && counts[it.value] == 1 } else emptyList()
    val message = statusText ?: when (status) {
        KozmosRouteLocationStatus.Loading -> "Searching locations…"
        KozmosRouteLocationStatus.Error -> "Locations are unavailable"
        KozmosRouteLocationStatus.Empty -> emptyText
        else -> null
    }
    val caption = @Composable { place: Modifier -> Text(label, place, style = MaterialTheme.typography.bodyMedium, color = kozmosMutedForeground()) }
    // A button in a row of words: as tall as it is drawn, its 48 target reaching past it.
    val action = @Composable { words: String, onClick: () -> Unit, place: Modifier ->
        KozmosButton(onClick, place.kozmosDrawnHeight(), variant = KozmosButtonVariant.Ghost, enabled = enabled) { Text(words) }
    }
    if (location != null) {
        val name = @Composable {
            Column {
                Text(location.label, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.SemiBold, color = KozmosInk.Default)
                if (!location.description.isNullOrEmpty()) Text(location.description, style = MaterialTheme.typography.bodyMedium, color = kozmosMutedForeground())
            }
        }
        Row(
            modifier.fillMaxWidth()
                .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
                .kozmosInsideEdge()
                .padding(KozmosDimensions.primitivesLayoutSpacing150),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)
        ) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)) {
                if (onEdit != null) caption(Modifier)
                else Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)) {
                    caption(Modifier.weight(1f))
                    action(clearLabel, onClear, Modifier)
                }
                name()
            }
            if (onEdit != null) action(changeLabel, onEdit, Modifier.kozmosHalfAtMost(KozmosDimensions.primitivesLayoutSpacing150).semantics { contentDescription = "$changeLabel $label" })
        }
        return
    }
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)) {
        LabelRow {
            // The field carries this name; heard here too, it is said twice.
            caption(Modifier.clearAndSetSemantics { })
            if (query.isNotEmpty() || onCancelEdit != null) FlowRow(
                horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
                verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
            ) {
                if (query.isNotEmpty()) action(clearLabel, onClear, Modifier)
                if (onCancelEdit != null) action(cancelEditLabel, onCancelEdit, Modifier)
            }
        }
        CompositionLocalProvider(LocalKozmosFieldLabelDrawn provides false) {
            KozmosCombobox("", { _, option -> if (enabled && allowed && option != null && !option.disabled) onSelect(option) }, query, onQueryChange, suggestions,
                controlLabels = KozmosComboboxLabels(clearLabel, openLabel, closeLabel),
                filterLocally = filterMode == KozmosRouteLocationFilterMode.Local,
                popupActions = buildList {
                    if (currentPosition != null && currentPosition.value.isNotBlank() && !currentPosition.disabled)
                        add(KozmosPickerAction("current-position", currentPositionLabel) { onSelect(currentPosition) })
                    if (onChooseMap != null) add(KozmosPickerAction("choose-map", mapLabel, icon = KozmosPointrIcons.MarkerPin01, onAction = onChooseMap))
                },
                label = label, placeholder = placeholder, enabled = enabled, status = if (status == KozmosRouteLocationStatus.Error) KozmosInputStatus.Error else KozmosInputStatus.Default,
                helperText = message, emptyText = message ?: emptyText, clearable = false)
        }
    }
}

/**
 * A label and, after it, its buttons at the end of the same line; where the
 * two have no room there, the buttons are under it, from its start, as
 * React's row wraps.
 */
@Composable
private fun LabelRow(content: @Composable () -> Unit) = Layout(content, Modifier.fillMaxWidth()) { measurables, constraints ->
    val gap = KozmosDimensions.primitivesLayoutSpacing100.roundToPx()
    val loose = constraints.copy(minWidth = 0, minHeight = 0)
    val label = measurables.first().measure(loose)
    val buttons = measurables.getOrNull(1)?.measure(loose)
    val together = label.width + if (buttons == null) 0 else gap + buttons.width
    val width = if (constraints.hasBoundedWidth) constraints.maxWidth else together
    when {
        buttons == null -> layout(width, label.height) { label.placeRelative(0, 0) }
        together <= width -> {
            val height = maxOf(label.height, buttons.height)
            layout(width, height) {
                label.placeRelative(0, (height - label.height) / 2)
                buttons.placeRelative(width - buttons.width, (height - buttons.height) / 2)
            }
        }
        else -> layout(width, label.height + gap + buttons.height) {
            label.placeRelative(0, 0)
            buttons.placeRelative(0, label.height + gap)
        }
    }
}
