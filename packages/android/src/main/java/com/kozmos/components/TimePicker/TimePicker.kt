package com.kozmos.components.timepicker

import android.text.format.DateFormat
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosPickerField
import com.kozmos.components.fieldwrapper.KozmosMixedValue
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.listbox.KozmosOptionPanelInset
import com.kozmos.components.listbox.KozmosOptionRowShape
import com.kozmos.components.listbox.KozmosOptionRowsApart
import com.kozmos.components.listbox.kozmosOptionPanel
import com.kozmos.components.listbox.listboxRowFill
import com.kozmos.components.pickerInitialValue
import com.kozmos.components.popover.KozmosPickerPopover
import com.kozmos.components.surface.KozmosInk
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import kotlinx.coroutines.launch
import java.time.Duration
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.time.format.DecimalStyle
import java.util.Locale
import kotlin.math.roundToInt

/**
 * The device's 24-hour setting, when a test sets it: layoutlib, which
 * Paparazzi draws with, answers `DateFormat.is24HourFormat` with false
 * whatever the setting and the locale. Unset, the device decides.
 */
internal val LocalKozmosClockIs24Hour = staticCompositionLocalOf<Boolean?> { null }

/** The clock a TimePicker writes its times on, as React's `hourCycle`: 1 to 12 with AM and PM, or 0 to 23. */
enum class KozmosTimePickerHourCycle { H12, H23 }

/** A time in the list: its minutes after midnight and how the locale writes it. */
internal data class KozmosTimeOption(val minutes: Int, val label: String)

/**
 * The pattern a time is written in: the locale's own short time on the
 * clock asked for, else on the device's ("9:30 PM", "21:30"), in the
 * locale's own digits ("٢١:٣٠" in Egyptian Arabic), as the calendar's ICU,
 * iOS's DateFormatter and React's Intl write them. java.time writes ASCII
 * digits unless told the locale's.
 */
internal fun kozmosTimeFormatter(locale: Locale, is24Hour: Boolean): DateTimeFormatter =
    DateTimeFormatter.ofPattern(DateFormat.getBestDateTimePattern(locale, if (is24Hour) "Hm" else "hm"), locale)
        .withDecimalStyle(DecimalStyle.of(locale))

/**
 * React's `timeGrid` and `timeOptions`: a time every [step] (rounded to
 * whole minutes; under a minute, or none, every 30 minutes), from [min]
 * (else midnight) to [max] (else 23:59), each written by [format].
 */
internal fun kozmosTimeOptions(step: Duration?, min: LocalTime?, max: LocalTime?, format: DateTimeFormatter): List<KozmosTimeOption> {
    val seconds = step?.seconds ?: 0
    val every = if (seconds >= 60) (seconds / 60.0).roundToInt() else 30
    val first = min?.let { it.hour * 60 + it.minute } ?: 0
    val last = max?.let { it.hour * 60 + it.minute } ?: (24 * 60 - 1)
    if (every <= 0 || first > last) return emptyList()
    return (first..last step every).map { KozmosTimeOption(it, LocalTime.of(it / 60, it % 60).format(format)) }
}

/** The list's keys, as React's Listbox: round the ends, and Home and End. */
internal enum class KozmosTimeListKey { Up, Down, Home, End }

internal fun kozmosTimeListMoved(index: Int?, key: KozmosTimeListKey, count: Int): Int? {
    if (count <= 0) return null
    return when (key) {
        KozmosTimeListKey.Up -> index?.let { (it - 1 + count) % count } ?: (count - 1)
        KozmosTimeListKey.Down -> index?.let { (it + 1) % count } ?: 0
        KozmosTimeListKey.Home -> 0
        KozmosTimeListKey.End -> count - 1
    }
}

/**
 * A time, in a Kozmos field that opens React's list of times in Kozmos's
 * Popover (decision 258; it opened Material 3's time picker in a dialog,
 * decision 106). The field is React's: the label above, the time in the
 * locale's short style, a clock at its start and Figma's chevron at its
 * end, up while the list is open, the helper text under it, and status,
 * disabled and read-only as KozmosInput's.
 *
 * Pressed, the field opens a list as wide as itself under it: a time every
 * [step] (30 minutes by default; whole minutes) from [min] to [max], on the
 * [hourCycle] clock, else the device's (its 24-hour setting, else
 * [locale]'s), no taller than 16 rem, the chosen time marked with a check
 * and scrolled into view. A time chosen is reported to [onTimeSelected] and
 * closes the list; Back, Escape or a press outside closes it and changes
 * nothing; focus goes back to the field. TalkBack reads a list named [label]
 * (else [chooseTimeLabel]), each time selectable, the chosen one selected.
 * With a keyboard the list takes focus: Up and Down move round the ends,
 * Home and End to them, Enter or Space chooses. The field cannot be typed
 * in, nor stepped with Up and Down, as React's can (decision 105, GAP-256).
 *
 * [open] holds the list open or shut, for a product that controls it, with
 * [onOpenChange] told of each change; left null, the field keeps its own.
 *
 * [mixed] (GAP-255, decision 188): the field stands for several times that differ and shows
 * [mixedLabel] in place of its own, said once as its state; the list opens
 * with no time chosen, and a chosen time is the edit. [onResetMixed] offers
 * [resetMixedLabel] under the field once it is no longer mixed.
 * [KozmosMixedValue] has the whole of it.
 */
@Composable
fun KozmosTimePicker(
    time: LocalTime?,
    onTimeSelected: (LocalTime) -> Unit,
    modifier: Modifier = Modifier,
    // The product passes its own, translated words; the English default is
    // the repo's convention for a label parameter (as Dialog's closeLabel).
    label: String = "Select Time",
    status: KozmosInputStatus = KozmosInputStatus.Default,
    helperText: String? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    step: Duration? = null,
    min: LocalTime? = null,
    max: LocalTime? = null,
    hourCycle: KozmosTimePickerHourCycle? = null,
    locale: Locale? = null,
    open: Boolean? = null,
    onOpenChange: ((Boolean) -> Unit)? = null,
    chooseTimeLabel: String = "Choose time",
    /** Said "Required" in the field's state, the mark after the label (decision 265, GAP-469). */
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    /** The hint an empty field shows, in the hint's colour; [chooseTimeLabel]'s words by default. */
    placeholder: String = chooseTimeLabel,
    /** Words between the label and the field, what to know before a time is chosen. Last, so a call by position still compiles. */
    description: String? = null
) {
    val trackEvent = LocalKozmosAnalytics.current
    val context = LocalContext.current
    val words = locale ?: LocalConfiguration.current.locales[0]
    // The clock asked for, else the device's: its 24-hour setting, or else
    // its locale's own. The field and the list both keep it.
    val is24Hour = when (hourCycle) {
        KozmosTimePickerHourCycle.H12 -> false
        KozmosTimePickerHourCycle.H23 -> true
        null -> LocalKozmosClockIs24Hour.current ?: DateFormat.is24HourFormat(context)
    }
    val format = remember(words, is24Hour) { kozmosTimeFormatter(words, is24Hour) }
    var ownOpen by remember { mutableStateOf(false) }
    val isOpen = open ?: ownOpen
    val fieldFocus = remember { FocusRequester() }
    var fieldWidth by remember { mutableStateOf(0) }
    fun setOpen(next: Boolean) {
        if (next == isOpen) return
        ownOpen = next
        onOpenChange?.invoke(next)
        if (!next) runCatching { fieldFocus.requestFocus() }
    }

    KozmosPickerField(
        label = label,
        value = time?.format(format),
        icon = KozmosPointrIcons.Clock,
        onOpen = { setOpen(true) },
        modifier = modifier.onSizeChanged { fieldWidth = it.width },
        status = status,
        helperText = helperText,
        enabled = enabled,
        readOnly = readOnly,
        mixed = mixed,
        mixedLabel = mixedLabel,
        onResetMixed = onResetMixed,
        resetMixedLabel = resetMixedLabel,
        fieldFocus = fieldFocus,
        open = isOpen,
        required = required,
        requiredLabel = requiredLabel,
        hint = placeholder,
        description = description
    ) {
        KozmosPickerPopover(
            expanded = isOpen && enabled && !readOnly,
            onDismissRequest = { setOpen(false) },
            paneTitle = label.ifBlank { chooseTimeLabel },
            surface = false
        ) {
            val width = with(LocalDensity.current) { fieldWidth.toDp() }
            KozmosTimeList(
                options = remember(step, min, max, format) { kozmosTimeOptions(step, min, max, format) },
                // Mixed (GAP-255), the list opens on no time.
                selected = pickerInitialValue(time, mixed)?.let { it.hour * 60 + it.minute },
                name = label.ifBlank { chooseTimeLabel },
                modifier = if (fieldWidth > 0) Modifier.width(width) else Modifier,
                choose = { minutes ->
                    val next = LocalTime.of(minutes / 60, minutes % 60)
                    // Not for the time it has, as the web's.
                    if (minutes != pickerInitialValue(time, mixed)?.let { it.hour * 60 + it.minute }) {
                        trackEvent(KozmosAnalyticsEvent(component = "TimePicker", eventName = "time_selected", properties = mapOf("value" to next.toString())))
                    }
                    onTimeSelected(next)
                    setOpen(false)
                }
            )
        }
    }
}

/**
 * React's TimePicker list, Combobox's Listbox: its own surface with a 1
 * edge, 12 inside, 2 between the rows, no taller than 16 rem; each row 44
 * high with a corner of 4; the chosen one on background/100 with a theme/600
 * check, the keyboard's or the pointer's on the hover fill, and the
 * keyboard's inside Listbox's 2 of theme/600 while the keyboard is in use,
 * as React's keyboard modality draws it. As it opens, it takes the
 * keyboard's focus and shows the chosen time.
 */
@Composable
internal fun KozmosTimeList(
    options: List<KozmosTimeOption>,
    selected: Int?,
    name: String,
    modifier: Modifier = Modifier,
    choose: (Int) -> Unit
) {
    val chosenIndex = options.indexOfFirst { it.minutes == selected }
    // The chosen row, else the first, as React's Listbox starts.
    var active by remember { mutableStateOf(if (chosenIndex >= 0) chosenIndex else if (options.isEmpty()) null else 0) }
    val state = rememberLazyListState()
    val scope = rememberCoroutineScope()
    val focus = remember { FocusRequester() }
    val rem = with(LocalDensity.current) { 16.sp.toDp() }
    val keyboard = LocalInputModeManager.current.inputMode == InputMode.Keyboard

    LaunchedEffect(Unit) {
        if (chosenIndex >= 0) state.showNearest(chosenIndex)
        runCatching { focus.requestFocus() }
    }

    LazyColumn(
        state = state,
        modifier = modifier
            .heightIn(max = rem * 16)
            .kozmosOptionPanel()
            .focusRequester(focus)
            .onKeyEvent { event ->
                if (event.type != KeyEventType.KeyDown) return@onKeyEvent false
                val key = when (event.key) {
                    Key.DirectionUp -> KozmosTimeListKey.Up
                    Key.DirectionDown -> KozmosTimeListKey.Down
                    Key.MoveHome -> KozmosTimeListKey.Home
                    Key.MoveEnd -> KozmosTimeListKey.End
                    Key.Enter, Key.NumPadEnter, Key.Spacebar -> {
                        active?.let { index -> options.getOrNull(index)?.let { choose(it.minutes) } }
                        return@onKeyEvent true
                    }
                    else -> return@onKeyEvent false
                }
                active = kozmosTimeListMoved(active, key, options.size)
                active?.let { index -> scope.launch { state.showNearest(index) } }
                true
            }
            .focusable()
            .selectableGroup()
            .semantics { contentDescription = name },
        contentPadding = PaddingValues(KozmosOptionPanelInset),
        verticalArrangement = Arrangement.spacedBy(KozmosOptionRowsApart)
    ) {
        itemsIndexed(options, key = { _, option -> option.minutes }) { index, option ->
            KozmosTimeRow(option, chosen = option.minutes == selected, active = index == active, ringed = keyboard, choose = choose)
        }
    }
}

/** Scrolls the list the least that shows row [index] whole, as `scrollIntoView({ block: "nearest" })`. */
internal suspend fun LazyListState.showNearest(index: Int) {
    val info = layoutInfo
    val shown = info.visibleItemsInfo.firstOrNull { it.index == index }
    if (shown != null && shown.offset >= info.viewportStartOffset && shown.offset + shown.size <= info.viewportEndOffset - info.afterContentPadding) return
    val below = shown?.let { it.offset > 0 } ?: (index > firstVisibleItemIndex)
    scrollToItem(index)
    if (!below) return
    // Below the view, the row comes up to its foot.
    val now = layoutInfo
    val row = now.visibleItemsInfo.firstOrNull { it.index == index } ?: return
    val room = now.viewportEndOffset - now.afterContentPadding - row.offset - row.size
    if (room > 0) scrollBy(-room.toFloat())
}

@Composable
private fun KozmosTimeRow(option: KozmosTimeOption, chosen: Boolean, active: Boolean, ringed: Boolean, choose: (Int) -> Unit) {
    val interaction = remember { MutableInteractionSource() }
    val hovered by interaction.collectIsHoveredAsState()
    val shape = KozmosOptionRowShape
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 44.dp)
            .clip(shape)
            .background(listboxRowFill(chosen, active = active || hovered))
            // Listbox's `box-shadow: inset 0 0 0 2px theme-600` on the keyboard's row.
            .then(if (active && ringed) Modifier.border(2.dp, KozmosThemeTokens.primitivesColorsTheme600, shape) else Modifier)
            .hoverable(interaction)
            .selectable(selected = chosen, interactionSource = interaction, indication = null) { choose(option.minutes) }
            .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing150, vertical = KozmosDimensions.primitivesLayoutSpacing100),
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = option.label,
            style = MaterialTheme.typography.bodyMedium,
            color = KozmosInk.Default,
            maxLines = 1,
            modifier = Modifier.weight(1f)
        )
        if (chosen) {
            Icon(
                imageVector = KozmosPointrIcons.Check,
                contentDescription = null,
                modifier = Modifier.size(16.dp),
                // An icon on a surface: theme/600 (decision 59), as Listbox's.
                tint = KozmosThemeTokens.primitivesColorsTheme600
            )
        }
    }
}
