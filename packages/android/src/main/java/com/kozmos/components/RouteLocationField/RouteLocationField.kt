package com.kozmos.components.routelocationfield

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalViewConfiguration
import androidx.compose.ui.platform.ViewConfiguration
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.button.kozmosButtonClick
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.combobox.KozmosComboboxLabels
import com.kozmos.components.combobox.LocalKozmosComboboxSendsValue
import com.kozmos.components.fieldwrapper.LocalKozmosFieldLabelDrawn
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.listbox.KozmosPickerAction
import com.kozmos.components.surface.KozmosCorner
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
 * Its buttons are drawn on the label's line, over the field, as React's: Clear
 * once something is typed, named by [clearSearchLabel], and Cancel where
 * [onCancelEdit] is given. That line stays as tall as the label, so the field
 * does not move when they appear (decision 321). A chosen location is a box
 * with Clear, named by [clearLabel], in its label's row or, given [onEdit],
 * Change beside its label and its name.
 */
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
    currentPosition: KozmosListboxOption? = null, currentPositionLabel: String = "Current position",
    clearSearchLabel: String = "Clear search"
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
            if (query.isNotEmpty()) LabelAction(clearSearchLabel, enabled, onClear)
            if (onCancelEdit != null) LabelAction(cancelEditLabel, enabled, onCancelEdit)
        }
        // Which place it is stays with the app, as on the web: the choice is told without it.
        CompositionLocalProvider(LocalKozmosFieldLabelDrawn provides false, LocalKozmosComboboxSendsValue provides false) {
            KozmosCombobox("", { _, option -> if (enabled && allowed && option != null && !option.disabled) onSelect(option) }, query, onQueryChange, suggestions,
                controlLabels = KozmosComboboxLabels(clearSearchLabel, openLabel, closeLabel),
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
 * A label and, after it, its [LabelAction]s at the end of the same line; where
 * they have no room there, they are under it, from its start, as React's row
 * wraps, and one under the other where they have none beside one another.
 */
@Composable
private fun LabelRow(content: @Composable () -> Unit) = Layout(content, Modifier.fillMaxWidth()) { measurables, constraints ->
    val gap = KozmosDimensions.primitivesLayoutSpacing100.roundToPx()
    val loose = constraints.copy(minWidth = 0, minHeight = 0)
    val label = measurables.first().measure(loose)
    val actions = measurables.drop(1).map { it.measure(loose) }
    val beside = actions.sumOf { it.width } + gap * (actions.size - 1).coerceAtLeast(0)
    val together = label.width + if (actions.isEmpty()) 0 else gap + beside
    val width = if (constraints.hasBoundedWidth) constraints.maxWidth else together
    // Each action's own place: from the start of the row, and from its top.
    val places = mutableListOf<Pair<Int, Int>>()
    var height = label.height
    if (together <= width) {
        height = maxOf(height, actions.maxOfOrNull { it.height } ?: 0)
        actions.fold(width - beside) { x, action ->
            places += x to (height - action.height) / 2
            x + action.width + gap
        }
    } else if (beside <= width) {
        val top = label.height + gap
        height = top + actions.maxOf { it.height }
        actions.fold(0) { x, action ->
            places += x to top + (height - top - action.height) / 2
            x + action.width + gap
        }
    } else {
        // As far apart as one's press reaches under it and the next one's over it.
        val apart = (PressOver + PressUnder).roundToPx()
        height = actions.fold(label.height + gap) { top, action ->
            places += 0 to top
            top + action.height + apart
        } - apart
    }
    layout(width, height) {
        label.placeRelative(0, if (together <= width) (height - label.height) / 2 else 0)
        actions.forEachIndexed { index, action -> places[index].let { (x, y) -> action.placeRelative(x, y) } }
    }
}

/**
 * How far a [LabelAction]'s press reaches over its words and under them: with
 * a line of 20, 44. No more over them: what stands over a field in a route's
 * setup is 16 from it.
 */
private val PressOver = 16.dp
private val PressUnder = 8.dp

/**
 * A text button on a label's line, as tall in it as its words. It is drawn 28
 * round words of 20, and pressed in 44: to the field, 8 under them, and the
 * rest over them, so its press lies neither on the field nor on what stands
 * over it. Compose would widen a finger's press to 48, 2 of it on the field.
 */
@Composable
private fun LabelAction(words: String, enabled: Boolean, onClick: () -> Unit) {
    val device = LocalViewConfiguration.current
    val unwidened = remember(device) { object : ViewConfiguration by device { override val minimumTouchTargetSize = DpSize.Zero } }
    CompositionLocalProvider(LocalViewConfiguration provides unwidened) { LabelActionBox(words, enabled, onClick) }
}

@Composable
private fun LabelActionBox(words: String, enabled: Boolean, onClick: () -> Unit) {
    val source = remember { MutableInteractionSource() }
    val margin = KozmosDimensions.primitivesLayoutSpacing50
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .layout { measurable, constraints ->
                val (over, under) = PressOver.roundToPx() to PressUnder.roundToPx()
                val target = measurable.measure(constraints.offset(vertical = over + under))
                layout(target.width, (target.height - over - under).coerceAtLeast(0)) { target.place(0, -over) }
            }
            .clickable(source, indication = null, enabled = enabled, role = Role.Button, onClick = kozmosButtonClick("ghost", enabled = enabled, onClick = onClick))
            .padding(top = PressOver - margin, bottom = PressUnder - margin)
            .widthIn(min = KozmosCorner.Target)
            .clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
            // As a ghost button's: nothing, or the one grey when it cannot be used.
            .background(if (enabled) Color.Transparent else KozmosThemeTokens.semanticsDisabledFill)
            .indication(source, LocalIndication.current)
            .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing200, vertical = margin)
    ) {
        Text(
            words,
            style = MaterialTheme.typography.labelLarge,
            textAlign = TextAlign.Center,
            color = if (enabled) KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle else KozmosThemeTokens.semanticsDisabledForeground
        )
    }
}
