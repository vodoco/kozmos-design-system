package com.kozmos.components.select

import androidx.compose.foundation.layout.Box

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.width
import androidx.compose.ui.graphics.Color
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.role
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.semantics.semantics
import com.kozmos.components.fieldwrapper.KozmosMixedReset
import com.kozmos.components.fieldwrapper.KozmosMixedValue
import com.kozmos.components.fieldwrapper.kozmosFieldMessageColor
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.KozmosUnseenWords
import com.kozmos.components.fieldwrapper.kozmosInError
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.kozmos.components.combobox.selectionFieldColors
import com.kozmos.components.counter.KozmosCounterTone
import com.kozmos.components.counter.KozmosCounter
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import java.text.NumberFormat
import androidx.compose.ui.tooling.preview.Preview
import com.kozmos.components.themeprovider.KozmosMaterialTheme

/**
 * How a trigger inside [KozmosSelect] opens and closes the menu from a
 * keyboard: Material's menu anchor answers taps and TalkBack, not keys.
 */
private val LocalKozmosSelectToggle = compositionLocalOf<(() -> Unit)?> { null }

/**
 * How [KozmosSelectTrigger] draws its closed field, as React's
 * `SelectTrigger` `variant` (decision 151, CLOUD-UI-009).
 */
enum class KozmosSelectTriggerVariant {
    /** The bordered field, 44 high and as wide as its room. */
    Default,

    /**
     * No edge and no fill at rest, only the value and the chevron, as wide
     * as they are: the map's level control, borderless in a card of its own
     * under the building's name. The hover fill under a pointer; focused, the
     * theme/600 edge, as the field's; in error, the field's red edge.
     */
    Ghost
}

/** What a trigger draws: its fill and edge, from its state. Internal so a test can read them. */
internal data class KozmosSelectTriggerLook(val fill: Color, val edge: Color, val hugs: Boolean)

@Composable
internal fun selectTriggerLook(
    variant: KozmosSelectTriggerVariant,
    background: Color,
    border: Color,
    focused: Boolean,
    hovered: Boolean,
    enabled: Boolean,
    error: Boolean
): KozmosSelectTriggerLook {
    val focusEdge = focused && enabled && !error
    return when (variant) {
        KozmosSelectTriggerVariant.Default -> KozmosSelectTriggerLook(
            fill = background,
            edge = if (focusEdge) KozmosThemeTokens.primitivesColorsTheme600 else border,
            hugs = false
        )
        KozmosSelectTriggerVariant.Ghost -> KozmosSelectTriggerLook(
            fill = if (hovered && enabled) KozmosThemeTokens.semanticsHoverFill else Color.Transparent,
            edge = when {
                error -> border
                focusEdge -> KozmosThemeTokens.primitivesColorsTheme600
                else -> Color.Transparent
            },
            hugs = true
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun KozmosSelect(
    expanded: Boolean,
    onExpandedChange: (Boolean) -> Unit,
    trigger: @Composable ExposedDropdownMenuBoxScope.(Boolean) -> Unit,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit
) {
    ExposedDropdownMenuBox(
        expanded = expanded,
        onExpandedChange = onExpandedChange,
        modifier = modifier
    ) {
        CompositionLocalProvider(LocalKozmosSelectToggle provides { onExpandedChange(!expanded) }) {
            trigger(expanded)
        }
        ExposedDropdownMenu(
            expanded = expanded,
            onDismissRequest = { onExpandedChange(false) },
        ) {
            content()
        }
    }
}

/**
 * The closed field a [KozmosSelect] opens from, as React's `SelectTrigger`
 * and `SelectValue`: Figma's Select, which is its Text-Input with a caret. A
 * field 44 high with the control radius, the input border on background/0,
 * 12 in at each end; the choice in the field's words, or the placeholder in
 * foreground/400 until there is one; and a 16dp chevron at the end in the
 * placeholder's colour. Focused, it is edged in theme/600; in error, edged
 * in danger/600, with its choice, its placeholder and its chevron as at rest
 * (decision 255). In error as React's `error` is, a flag or words (GAP-377):
 * [error], the danger edge alone, or an [errorMessage] that says something,
 * the danger edge and the words under the trigger in the danger text role,
 * which TalkBack hears on the trigger, as its error. It has no label of its
 * own: a [com.kozmos.components.fieldwrapper.KozmosFieldWrapper] around it
 * draws that, and its message when the trigger is given none. Disabled, it
 * opens nothing and draws its fill background/100, its words and its
 * chevron foreground/500, and its edge whole, the input border at rest and
 * danger/600 in error, its message keeping the status, as React's does.
 * React's disabled trigger is `disabled:opacity-50` over the whole field,
 * edge and all; SwiftUI's draws as this one does.
 *
 * It is one control for TalkBack, a drop-down list that says its choice or
 * its placeholder, with the menu anchor's own description, "Dropdown menu",
 * and open or closed state. A tap, TalkBack's double tap, and Enter or Space from a keyboard
 * open the menu. It anchors the menu itself: call it in [KozmosSelect]'s
 * trigger, without `menuAnchor()`.
 *
 * The caller's [modifier] is the trigger's own, the 44dp field, not the
 * column that stacks the reset and the message under it, where the other
 * fields' modifiers go (Input's precedent): the field is the menu's anchor,
 * so the `menuAnchor()` of [ExposedDropdownMenuBoxScope] is set on it and
 * the menu takes its width, and it is the one TalkBack stop, so a caller's
 * test tag is on what TalkBack focuses, and a caller's description is said
 * there: Compose 1.6 hands a merging node's description to TalkBack as a
 * node of its own inside the stop, read before the choice or the
 * placeholder, in place of the anchor's "Dropdown menu"
 * (`KozmosFieldCallerModifierTest`). Its width, a fill or a size, is the
 * field's, and the column is laid out round it.
 *
 * [mixed] (GAP-153): the field stands for several values that differ, and
 * shows [mixedLabel] in the placeholder's colour in place of a choice, which
 * TalkBack reads as the field's words; [KozmosMixedValue] has the whole of it. [onResetMixed]
 * offers [resetMixedLabel] under the field once it is no longer mixed.
 *
 * [required] says [requiredLabel] after the trigger's words (decision 265,
 * GAP-469): its state is the menu anchor's, collapsed or expanded, which
 * Material sets over a state of the trigger's own. The
 * [com.kozmos.components.fieldwrapper.KozmosFieldWrapper] around it, given
 * `required`, draws the mark after its label.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ExposedDropdownMenuBoxScope.KozmosSelectTrigger(
    value: String?,
    placeholder: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    error: Boolean = false,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    /** [KozmosSelectTriggerVariant.Ghost] is the borderless level control; see there. */
    variant: KozmosSelectTriggerVariant = KozmosSelectTriggerVariant.Default,
    /** Why the field is in error, said under the trigger and on it (GAP-377). */
    errorMessage: String? = null,
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL
) {
    val inError = kozmosInError(error, errorMessage)
    val message = errorMessage?.takeIf { it.isNotBlank() }
    val colors = selectionFieldColors(
        status = if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default,
        enabled = enabled,
        readOnly = false
    )
    val toggle = LocalKozmosSelectToggle.current
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    val hovered by interaction.collectIsHoveredAsState()
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    val look = selectTriggerLook(variant, colors.background, colors.border, focused, hovered, enabled, inError)

    val shown = if (mixed) null else value
    val showsReset = KozmosMixedValue.showsReset(mixed, onResetMixed, enabled)
    val fieldFocus = remember { FocusRequester() }
    // The caller's modifier is the field's, as it always was: its tag and
    // size are the one TalkBack stop's, and its description is said there.
    // The column only stacks the reset and the message under it.
    Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)) {
    Row(
        modifier = modifier
            // Disabled, it is no anchor: Material's would still open on a tap.
            .then(if (enabled) Modifier.menuAnchor() else Modifier)
            .then(if (look.hugs) Modifier.width(IntrinsicSize.Max) else Modifier.fillMaxWidth())
            .height(44.dp)
            .background(look.fill, shape)
            .border(1.dp, look.edge, shape)
            .hoverable(interaction, enabled = enabled)
            .semantics(mergeDescendants = true) {
                role = Role.DropdownList
                if (!enabled) disabled()
                // In error, said on the trigger with its words (GAP-377), as
                // KozmosInput says its own.
                kozmosFieldState(readOnly = false, readOnlyLabel = "", inError = inError, errorMessage = message)
            }
            .onKeyEvent { event ->
                val opens = enabled && event.type == KeyEventType.KeyUp &&
                    event.key in setOf(Key.Enter, Key.NumPadEnter, Key.Spacebar, Key.DirectionCenter)
                if (opens) toggle?.invoke()
                opens
            }
            .focusRequester(fieldFocus)
            .focusable(enabled = enabled, interactionSource = interaction)
            .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing150),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
    ) {
        // A ghost is as wide as its words; the field gives them its room.
        Box(modifier = if (look.hugs) Modifier.weight(1f, fill = false) else Modifier.weight(1f)) {
            Text(
                text = if (mixed) mixedLabel else shown ?: placeholder,
                style = MaterialTheme.typography.bodyMedium,
                color = if (shown != null) colors.text else colors.placeholder,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            // Required, said after the words; nothing is drawn (GAP-469).
            if (required) KozmosUnseenWords(requiredLabel)
        }
        Icon(
            imageVector = Icons.Default.KeyboardArrowDown,
            contentDescription = null,
            tint = colors.placeholder,
            modifier = Modifier.size(16.dp)
        )
    }
    if (showsReset) {
        KozmosMixedReset(label = resetMixedLabel, onClick = {
            // Focus goes back to the field, as on the web.
            fieldFocus.requestFocus()
            onResetMixed?.invoke()
        })
    }
    if (message != null) {
        // Under the trigger, as React's FieldWrapper says it, and as
        // KozmosInput's message is.
        Text(
            text = message,
            style = MaterialTheme.typography.bodyMedium,
            color = kozmosFieldMessageColor(KozmosInputStatus.Error)
        )
    }
    }
}

/**
 * One option in a [KozmosSelect]'s menu: its [label], and, with [count], the
 * neutral Counter at the row's end, outside the label (GAP-164). The count
 * is written in the current locale's grouping, "1,234" in English, and
 * TalkBack hears that same text: the row is one stop, named "Cafés, 1,234",
 * the label, a comma and a space, and the count (decision 5b).
 *
 * The counters form one column (decision 1): each sits at its row's end,
 * past the label, and an option draws no mark of its own selection, so a
 * counter's end edge is the same on every row and stays put as the
 * selection changes.
 *
 * The count belongs to the open list only: pass [KozmosSelectTrigger] the
 * label alone as its value, so the closed select never repeats it. Unset,
 * the option is drawn as it always was.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun KozmosSelectItem(
    value: String,
    label: String,
    onValueChange: (String) -> Unit,
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    count: Int? = null
) {
    val trackEvent = com.kozmos.providers.LocalKozmosAnalytics.current
    val locale = LocalConfiguration.current.locales[0]
    val countText = remember(count, locale) { count?.let { NumberFormat.getIntegerInstance(locale).format(it.toLong()) } }
    DropdownMenuItem(
        text = { Text(label) },
        trailingIcon = countText?.let { { KozmosCounter(text = it, tone = KozmosCounterTone.Neutral) } },
        onClick = {
            trackEvent(com.kozmos.providers.KozmosAnalyticsEvent(component = "Select", eventName = "select_value_changed", properties = mapOf("value" to value.toString())))
            onValueChange(value)
            onDismissRequest()
        },
        contentPadding = ExposedDropdownMenuDefaults.ItemContentPadding,
        // The item merges its children into one stop; naming it says the
        // label and the drawn count in one fixed form, which TalkBack reads
        // in place of the two texts.
        modifier = if (countText == null) modifier else modifier.semantics { contentDescription = "$label, $countText" }
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Preview(name = "In error, with words", widthDp = 360)
@Composable
private fun KozmosSelectErrorPreview() = KozmosMaterialTheme {
    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
        KozmosSelect(expanded = false, onExpandedChange = {}, trigger = {
            KozmosSelectTrigger(value = null, placeholder = "Choose a floor", error = true)
        }) {}
        KozmosSelect(expanded = false, onExpandedChange = {}, trigger = {
            KozmosSelectTrigger(value = null, placeholder = "Choose a floor", errorMessage = "Choose the floor the room is on.")
        }) {}
    }
}
