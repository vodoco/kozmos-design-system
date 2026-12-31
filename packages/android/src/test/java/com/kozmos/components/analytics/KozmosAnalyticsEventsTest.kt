package com.kozmos.components.analytics

import android.net.Uri
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.bottomnavigation.KozmosBottomNavigation
import com.kozmos.components.bottomnavigation.KozmosBottomNavigationItem
import com.kozmos.components.calendar.KozmosCalendar
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.contextmenu.KozmosContextMenuPanel
import com.kozmos.components.datepicker.KozmosDatePicker
import com.kozmos.components.daterangepicker.KozmosDateRangePicker
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.fileupload.KozmosFileUpload
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.live
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.looks.compositionsIn
import com.kozmos.components.menu.KozmosMenu
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuContentType
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.navigationannouncer.KozmosNavigationAnnouncer
import com.kozmos.components.popupWindows
import com.kozmos.components.press
import com.kozmos.components.rating.KozmosRating
import com.kozmos.components.rating.KozmosRatingVariant
import com.kozmos.components.rating.kozmosRatingItemLabel
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.routelocationfield.KozmosRouteLocationField
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControlItem
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.splitbutton.KozmosSplitButton
import com.kozmos.components.splitbutton.KozmosSplitContextMenuItem
import com.kozmos.components.tag.KozmosTag
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.timepicker.KozmosTimePicker
import com.kozmos.components.timepicker.KozmosTimePickerHourCycle
import com.kozmos.components.wayfindingcard.KozmosWayfindingCard
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import java.time.LocalDate
import java.time.LocalTime
import java.time.YearMonth
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * GAP-648: each part sends what its React twin does: the event's name, its
 * component's and its properties, once for each act of the visitor, and
 * nothing for a change the app makes, nor for a part that is off.
 */
class KozmosAnalyticsEventsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val sent = mutableListOf<KozmosAnalyticsEvent>()

    private fun event(component: String, name: String, vararg properties: Pair<String, String>) =
        KozmosAnalyticsEvent(component, name, properties.toMap())

    private fun plain(component: String, name: String) = KozmosAnalyticsEvent(component, name)

    private fun run(content: @Composable () -> Unit, script: suspend LiveSemantics.() -> Unit) {
        sent.clear()
        paparazzi.live(durationMillis = 10_000, content = {
            CompositionLocalProvider(LocalKozmosAnalytics provides { sent += it }) { KozmosMaterialTheme { Column(Modifier.fillMaxWidth()) { content() } } }
        }) { frames(3); script() }
    }

    /** Every node, those of the menus and panels open over the page too. */
    private fun LiveSemantics.nodes(): List<ReadNode> = compositionsIn(view.rootView).flatMap { readSemanticsOf(it).merged }

    private fun LiveSemantics.control(words: String): ReadNode {
        val found = nodes().filter { it.click != null && (words in it.texts || it.description == words) }
        check(found.size == 1) { "${found.size} controls named \"$words\" among ${nodes().filter { it.click != null }.map { it.description ?: it.texts }}" }
        return found.single()
    }

    /** Presses what is named [words], and says what was sent for it. */
    private suspend fun LiveSemantics.pressing(words: String): List<KozmosAnalyticsEvent> {
        sent.clear()
        checkNotNull(control(words).click)()
        frames(4)
        return sent.toList()
    }

    /** The same with a finger, for one that is off: Compose 1.6 still lists its click, which TalkBack refuses. */
    private suspend fun LiveSemantics.tapping(words: String): List<KozmosAnalyticsEvent> {
        sent.clear()
        press(control(words).bounds.center, Press.Finger)
        return sent.toList()
    }

    private val gates = listOf(KozmosListboxOption("g1", "Gate 1"), KozmosListboxOption("g2", "Gate 2"), KozmosListboxOption("g3", "Gate 3", disabled = true))

    @Test fun aComboboxSendsItsChoiceAndItsClearing() {
        var value by mutableStateOf("")
        var text by mutableStateOf("")
        var mixed by mutableStateOf(false)
        run({ KozmosCombobox(value, { next, _ -> value = next }, text, { text = it }, gates, label = "Gate", mixed = mixed, defaultExpanded = true) }) {
            assertEquals(listOf(event("Combobox", "option_selected", "value" to "g2")), pressing("Gate 2"))
            assertEquals(listOf(event("Combobox", "selection_cleared")), pressing("Clear selection"))
            sent.clear()
            value = "g1"; text = "Gate 1"
            frames(3)
            assertEquals("the app's own choice", emptyList<KozmosAnalyticsEvent>(), sent)
            mixed = true
            frames(3)
            text = "ga"
            frames(3)
            assertEquals("mixed, only a query goes", emptyList<KozmosAnalyticsEvent>(), pressing("Clear selection"))
        }
    }

    /** The visitor's place and what they typed are not the event's to tell, as on the web. */
    @Test fun aRouteFieldsChoiceIsSentWithoutItsPlace() {
        val places = listOf(KozmosListboxOption("gate-7", "Gate 7"))
        run({ KozmosRouteLocationField(label = "From", location = null, query = "gate", options = places, onQueryChange = {}, onSelect = {}, onClear = {}) }) {
            checkNotNull(read().merged.single { it.description == "Open options" }.click)()
            frames(4)
            assertEquals(listOf(plain("Combobox", "option_selected")), pressing("Gate 7"))
        }
    }

    @Test fun aMultiSelectSendsEachChoiceEachRemovalAndItsClearing() {
        var values by mutableStateOf(listOf("g1"))
        var search by mutableStateOf("")
        run({ KozmosMultiSelect(values, { values = it }, search, { search = it }, gates, label = "Gates", defaultExpanded = true) }) {
            fun row(words: String) = read().merged.single { it.click != null && it.texts == listOf(words) && it.selected != null }
            suspend fun choosing(words: String): List<KozmosAnalyticsEvent> { sent.clear(); checkNotNull(row(words).click)(); frames(4); return sent.toList() }
            assertEquals(listOf(event("MultiSelect", "option_selected", "value" to "g2")), choosing("Gate 2"))
            assertEquals(listOf(event("MultiSelect", "option_removed", "value" to "g2")), choosing("Gate 2"))
            assertEquals("by its chip", listOf(event("MultiSelect", "option_removed", "value" to "g1")), pressing("Remove Gate 1"))
            sent.clear()
            values = listOf("g1", "g2")
            frames(3)
            assertEquals("the app's own choice", emptyList<KozmosAnalyticsEvent>(), sent)
            assertEquals(listOf(event("MultiSelect", "selection_cleared")), pressing("Clear selected options"))
        }
    }

    @Test fun aPlaceInTheBarSendsItsWords() {
        var route by mutableStateOf("map")
        val places = listOf(KozmosBottomNavigationItem("Map", KozmosPointrIcons.Map01, "map"), KozmosBottomNavigationItem("Saved", KozmosPointrIcons.Star01, "saved"))
        run({ KozmosBottomNavigation(places, route, { route = it }) }) {
            assertEquals(listOf(event("BottomNavigation", "bottom_nav_item_clicked", "label" to "Saved")), pressing("Saved"))
            assertEquals("again, as the web's", listOf(event("BottomNavigation", "bottom_nav_item_clicked", "label" to "Saved")), pressing("Saved"))
            sent.clear()
            route = "map"
            frames(3)
            assertEquals("the app's own move", emptyList<KozmosAnalyticsEvent>(), sent)
        }
    }

    @Test fun aRatingSendsWhatItBecomes() {
        var stars by mutableStateOf(0)
        var thumb by mutableStateOf(0)
        run({
            KozmosRating(stars, { stars = it })
            KozmosRating(thumb, { thumb = it }, variant = KozmosRatingVariant.Thumbs, label = "Helpful")
            KozmosRating(3, {}, readOnly = true)
        }) {
            fun rated(value: Int, max: Int, variant: String) = listOf(event("Rating", "rating_changed", "value" to "$value", "max" to "$max", "variant" to variant))
            assertEquals(rated(4, 5, "stars"), pressing("Rate 4 out of 5 stars"))
            assertEquals("again, it clears", rated(0, 5, "stars"), pressing("Rate 4 out of 5 stars"))
            assertEquals(rated(2, 2, "thumbs"), pressing(kozmosRatingItemLabel(2, 2, KozmosRatingVariant.Thumbs)))
        }
    }

    @Test fun aSegmentSendsItsValueWhenItIsChosen() {
        var at by mutableStateOf(0)
        var value by mutableStateOf<String?>(null)
        val items = listOf(KozmosSegmentedControlItem("lift", "By lift"), KozmosSegmentedControlItem("ramp", "By ramp", disabled = true))
        run({
            KozmosSegmentedControl(listOf("Walk", "Drive"), at, { at = it })
            KozmosSegmentedControl(items, value, { value = it })
        }) {
            fun toggled(to: String) = listOf(event("SegmentedControl", "segmented_control_toggled", "value" to to))
            assertEquals(toggled("Drive"), pressing("Drive"))
            assertEquals("the one it has", emptyList<KozmosAnalyticsEvent>(), pressing("Drive"))
            assertEquals("its value, not its words", toggled("lift"), pressing("By lift"))
            assertEquals("disabled", emptyList<KozmosAnalyticsEvent>(), pressing("By ramp"))
        }
    }

    @Test fun aTagAndAWayfindingCardSendThatTheyAreClosed() = run({
        KozmosTag("Food", onRemove = {})
        KozmosWayfindingCard(title = "Navigation", onClose = {}, closeLabel = "Close navigation") { }
    }) {
        assertEquals(listOf(event("Tag", "tag_removed", "label" to "Food")), pressing("Remove"))
        assertEquals(listOf(plain("WayfindingCard", "wayfinding_card_closed")), pressing("Close navigation"))
    }

    /** React's checkbox, radio and submenu rows are not items, and send none. */
    @Test fun aMenusItemIsSentAsTheMenusItIsIn() {
        val chosen = listOf(plain("Menu", "menu_item_selected"))
        run({ KozmosMenu(true, {}, KozmosMenuContent(items = listOf(KozmosMenuItem("Copy"), KozmosMenuItem("Paste", enabled = false)))) }) {
            assertEquals(chosen, pressing("Copy"))
            assertEquals("disabled", emptyList<KozmosAnalyticsEvent>(), pressing("Paste"))
        }
        run({ KozmosContextMenuPanel(KozmosMenuContent(items = listOf(KozmosMenuItem("Copy"))), {}, {}) }) {
            assertEquals(listOf(plain("ContextMenu", "menu_item_selected")), pressing("Copy"))
        }
        for (type in listOf(KozmosMenuContentType.Checkbox, KozmosMenuContentType.Radio)) run({ KozmosMenu(true, {}, KozmosMenuContent(items = listOf(KozmosMenuItem("Labels")), contentType = type)) }) {
            assertEquals("$type", emptyList<KozmosAnalyticsEvent>(), pressing("Labels"))
        }
        run({ KozmosMenu(true, {}, KozmosMenuContent(items = listOf(KozmosMenuItem("More", submenuItems = listOf("One")), KozmosMenuItem("Plain")), contentType = KozmosMenuContentType.Submenu)) }) {
            assertEquals("a submenu's own row", emptyList<KozmosAnalyticsEvent>(), pressing("More"))
            assertEquals(chosen, pressing("Plain"))
        }
    }

    /** An item is the menu's and the button's, in that order, before what it does. */
    @Test fun aSplitButtonSendsItsPressAndItsMenusItem() {
        val menu = listOf(
            KozmosSplitContextMenuItem("Save a copy") { sent += plain("App", "ran") },
            KozmosSplitContextMenuItem("Export", enabled = false) {}
        )
        run({ KozmosSplitButton("Save", { sent += plain("App", "ran") }, menu) }) {
            assertEquals(listOf(plain("SplitButton", "split_button_main_clicked"), plain("App", "ran")), pressing("Save"))
            pressing("More options")
            assertEquals("disabled", emptyList<KozmosAnalyticsEvent>(), pressing("Export"))
            assertEquals(
                listOf(plain("Menu", "menu_item_selected"), event("SplitButton", "split_button_menu_item_clicked", "label" to "Save a copy"), plain("App", "ran")),
                pressing("Save a copy")
            )
        }
        var enabled by mutableStateOf(true)
        run({ KozmosSplitButton("Save", {}, menu, enabled = enabled) }) {
            assertEquals(listOf(plain("SplitButton", "split_button_main_clicked")), tapping("Save"))
            enabled = false
            frames(3)
            assertEquals("off", emptyList<KozmosAnalyticsEvent>(), tapping("Save"))
        }
    }

    @Test fun aCalendarSendsItsDayOrItsRange() {
        var day by mutableStateOf<LocalDate?>(LocalDate.of(2026, 5, 25))
        var range by mutableStateOf(KozmosDateRangeValue())
        run({ KozmosCalendar(day, { day = it }, locale = Locale.US, today = LocalDate.of(2026, 5, 20), max = LocalDate.of(2026, 5, 28)) }) {
            assertEquals(listOf(event("Calendar", "date_selected", "value" to "2026-05-14")), pressing("Thursday, May 14, 2026"))
            sent.clear()
            day = LocalDate.of(2026, 5, 2)
            frames(3)
            assertEquals("the app's own day", emptyList<KozmosAnalyticsEvent>(), sent)
        }
        run({ KozmosCalendar(range, { range = it }, locale = Locale.US, defaultMonth = YearMonth.of(2026, 5), today = LocalDate.of(2026, 5, 20)) }) {
            assertEquals("its first day", listOf(event("Calendar", "date_range_changed", "start" to "2026-05-21")), pressing("Thursday, May 21, 2026"))
            assertEquals("both, in order", listOf(event("Calendar", "date_range_changed", "start" to "2026-05-17", "end" to "2026-05-21")), pressing("Sunday, May 17, 2026"))
        }
        run({ KozmosCalendar(day, { day = it }, locale = Locale.US, month = YearMonth.of(2026, 5), readOnly = true) }) {
            nodes().filter { it.description.orEmpty().contains(", 2026") }.mapNotNull { it.click }.forEach { it() }
            frames(3)
            assertEquals("read only", emptyList<KozmosAnalyticsEvent>(), sent)
        }
    }

    /** A picker's day is its calendar's, and then its own, as on the web; the day it has already is no change of its own. */
    @Test fun aPickerSendsItsCalendarsDayAndThenItsOwn() {
        var day by mutableStateOf<LocalDate?>(null)
        var open by mutableStateOf(true)
        val today = LocalDate.of(2026, 5, 20)
        run({ KozmosDatePicker(day, { day = it }, open = open, onOpenChange = { open = it }, locale = Locale.US, today = today) }) {
            val calendars = event("Calendar", "date_selected", "value" to "2026-05-14")
            assertEquals(listOf(calendars, event("DatePicker", "date_selected", "value" to "2026-05-14")), pressing("Thursday, May 14, 2026"))
            open = true
            frames(4)
            assertEquals("the day it has", listOf(calendars), pressing("Thursday, May 14, 2026"))
        }
        var range by mutableStateOf(KozmosDateRangeValue())
        open = true
        run({ KozmosDateRangePicker(range, { range = it }, open = open, onOpenChange = { open = it }, months = 1, locale = Locale.US, today = today) }) {
            fun both(vararg calendar: Pair<String, String>, start: String, end: String) =
                listOf(event("Calendar", "date_range_changed", *calendar), event("DateRangePicker", "date_range_changed", "start" to start, "end" to end))
            assertEquals(both("start" to "2026-05-21", start = "2026-05-21", end = ""), pressing("Thursday, May 21, 2026"))
            assertEquals(both("start" to "2026-05-21", "end" to "2026-05-22", start = "2026-05-21", end = "2026-05-22"), pressing("Friday, May 22, 2026"))
        }
    }

    @Test fun aTimePickerSendsTheTimeItBecomes() {
        var time by mutableStateOf<LocalTime?>(null)
        var open by mutableStateOf(true)
        run({ KozmosTimePicker(time, { time = it }, open = open, onOpenChange = { open = it }, locale = Locale.US, hourCycle = KozmosTimePickerHourCycle.H23, max = LocalTime.of(2, 0)) }) {
            assertEquals(listOf(event("TimePicker", "time_selected", "value" to "00:30")), pressing("00:30"))
            open = true
            frames(4)
            sent.clear()
            // The list's row: the field shows the same words by now.
            readSemanticsOf(popupWindows(view.rootView).single()).merged.single { it.click != null && "00:30" in it.texts }.click!!()
            frames(4)
            assertEquals("the time it has", emptyList<KozmosAnalyticsEvent>(), sent)
        }
    }

    @Test fun anAnnouncementIsSentOnceEachTimeItIsMade() {
        var message by mutableStateOf("Turn left")
        var active by mutableStateOf(true)
        run({ KozmosNavigationAnnouncer(message, isActive = active) }) {
            fun announced(words: String) = event("A11y", "navigation_announced", "message" to words)
            assertEquals(listOf(announced("Turn left")), sent)
            active = false
            frames(3)
            message = ""
            frames(3)
            assertEquals("none while it says none", 1, sent.size)
            message = "Turn right"; active = true
            frames(3)
            assertEquals(listOf(announced("Turn left"), announced("Turn right")), sent)
        }
    }

    @Test fun aFileUploadSendsItsFilesByTheirNames() {
        val files = listOf(Uri.parse("file:///plans/ground.pdf"), Uri.parse("file:///plans/first.pdf"))
        val picker = object : ActivityResultRegistryOwner {
            override val activityResultRegistry = object : ActivityResultRegistry() {
                override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) { dispatchResult(requestCode, files) }
            }
        }
        run({ CompositionLocalProvider(LocalActivityResultRegistryOwner provides picker) { KozmosFileUpload(multiple = true) {} } }) {
            read().merged.first { it.click != null }.click!!()
            repeat(30) { if (sent.isEmpty()) { Thread.sleep(10); frames(1) } }
            assertEquals(listOf(event("FileUpload", "files_selected", "count" to "2", "names" to "ground.pdf,first.pdf")), sent)
            frames(4)
            assertEquals(listOf(event("FileUpload", "file_removed", "name" to "first.pdf")), pressing("Remove file: first.pdf"))
        }
    }

    @Test fun aPinSendsItsPressAndItsOpening() = run({ KozmosLocationPin(label = "Gate 7", number = 7, onClick = {}, onOpen = {}) }) {
        assertEquals(listOf(event("LocationPin", "location_pin_clicked", "kind" to "result", "number" to "7", "selected" to "false")), pressing("Gate 7"))
        assertEquals(listOf(event("LocationPin", "location_pin_opened", "kind" to "result", "number" to "7")), pressing("Gate 7"))
    }

    @Test fun aSelectingFieldThatIsOffSendsNothing() {
        for ((enabled, readOnly) in listOf(false to false, true to true)) run({
            KozmosCombobox("g1", { _, _ -> }, "Gate 1", {}, gates, label = "Gate", enabled = enabled, readOnly = readOnly, defaultExpanded = true)
            KozmosMultiSelect(listOf("g1"), {}, "", {}, gates, label = "Gates", enabled = enabled, readOnly = readOnly, defaultExpanded = true)
        }) {
            read().merged.mapNotNull { it.click }.forEach { it() }
            frames(4)
            assertEquals("enabled $enabled, read only $readOnly", emptyList<KozmosAnalyticsEvent>(), sent)
        }
    }
}
