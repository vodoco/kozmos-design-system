package com.kozmos.components.analytics

import android.net.Uri
import android.view.inputmethod.EditorInfo
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.painter.BitmapPainter
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.UriHandler
import androidx.compose.ui.unit.dp
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.aicompanionpanel.KozmosAICompanionPanel
import com.kozmos.components.aiinputbar.KozmosAIInputBar
import com.kozmos.components.aimessagelist.KozmosThreadJumpControl
import com.kozmos.components.arrivalpanel.KozmosArrivalPanel
import com.kozmos.components.bottomnavigation.KozmosBottomNavigation
import com.kozmos.components.bottomnavigation.KozmosBottomNavigationItem
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.calendar.KozmosCalendar
import com.kozmos.components.categoryfield.KozmosCategoryField
import com.kozmos.components.clientappbanner.KozmosClientAppBanner
import com.kozmos.components.codeblock.KozmosCodeBlock
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.contextmenu.KozmosContextMenuPanel
import com.kozmos.components.datepicker.KozmosDatePicker
import com.kozmos.components.daterangepicker.KozmosDateRangePicker
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.descriptionlist.KozmosDescriptionList
import com.kozmos.components.descriptionlist.KozmosDescriptionListItem
import com.kozmos.components.dialog.KozmosDialog
import com.kozmos.components.feedbackcard.KozmosFeedbackCard
import com.kozmos.components.fileupload.KozmosFileUpload
import com.kozmos.components.fileupload.KozmosFileUploadFile
import com.kozmos.components.fileupload.KozmosFileUploadPreview
import com.kozmos.components.fileupload.KozmosFileUploadVariant
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButton
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButtonVariant
import com.kozmos.components.floorselector.KozmosFloorSelector
import com.kozmos.components.floorselector.KozmosFloorSelectorVariant
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.imagecropper.KozmosImageCrop
import com.kozmos.components.imagecropper.KozmosImageCropper
import com.kozmos.components.itinerary.KozmosItinerary
import com.kozmos.components.languageswitcher.KozmosLanguageOption
import com.kozmos.components.languageswitcher.KozmosLanguageSwitcher
import com.kozmos.components.link.KozmosLink
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.live
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.looks.compositionsIn
import com.kozmos.components.mapattribution.KozmosMapAttribution
import com.kozmos.components.mapattribution.KozmosMapAttributionCredit
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButton
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButtonEmphasis
import com.kozmos.components.mapcontrolsgroup.KozmosMapControlsGroup
import com.kozmos.components.mapinfopanel.KozmosMapInfoContent
import com.kozmos.components.mapinfopanel.KozmosMapInfoEntry
import com.kozmos.components.mapinfopanel.KozmosMapInfoPanel
import com.kozmos.components.menu.KozmosMenu
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuContentType
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.navigationannouncer.KozmosNavigationAnnouncer
import com.kozmos.components.poidetailpanel.KozmosPOIActionState
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poimediagallery.KozmosPOIMediaGallery
import com.kozmos.components.poiresultcard.KozmosPOIResultCard
import com.kozmos.components.poiresultcard.KozmosPOIResultPresentationStyle
import com.kozmos.components.popupWindows
import com.kozmos.components.press
import com.kozmos.components.rating.KozmosRating
import com.kozmos.components.rating.KozmosRatingVariant
import com.kozmos.components.rating.kozmosRatingItemLabel
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.routelocationfield.KozmosRouteLocationField
import com.kozmos.components.routepreviewpanel.KozmosRoutePreviewPanel
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.routesummary.KozmosRouteSummaryState
import com.kozmos.components.routinginputgroup.KozmosRoutePoint
import com.kozmos.components.routinginputgroup.KozmosRoutingInputGroup
import com.kozmos.components.savelocationcard.KozmosSaveLocationCard
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControlItem
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.splitbutton.KozmosSplitButton
import com.kozmos.components.splitbutton.KozmosSplitContextMenuItem
import com.kozmos.components.tag.KozmosTag
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.timepicker.KozmosTimePicker
import com.kozmos.components.timepicker.KozmosTimePickerHourCycle
import com.kozmos.components.tourstep.KozmosTourStep
import com.kozmos.components.wayfindingcard.KozmosWayfindingCard
import com.kozmos.components.wayfindingcard.KozmosWayfindingInputRow
import com.kozmos.contracts.KozmosFloorPresentation
import com.kozmos.contracts.KozmosPOIAction
import com.kozmos.contracts.KozmosPOIDetailDescription
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIHostActionPresentation
import com.kozmos.contracts.KozmosPOIMediaPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultAction
import com.kozmos.contracts.KozmosPOIResultActionPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.contracts.KozmosRouteOptionPresentation
import com.kozmos.contracts.KozmosRoutePreference
import com.kozmos.contracts.KozmosRouteReadiness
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
            assertEquals(chosen, pressing("Plain"))
            assertEquals("a submenu's own row", emptyList<KozmosAnalyticsEvent>(), pressing("More"))
            assertEquals("the row back", emptyList<KozmosAnalyticsEvent>(), pressing("Back, More"))
            pressing("More")
            assertEquals("an item in it", chosen, pressing("One"))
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

    @Test fun aFileUploadSendsHowManyFilesAndNoName() {
        val files = listOf(Uri.parse("file:///plans/ground.pdf"), Uri.parse("file:///plans/first.pdf"))
        val picker = object : ActivityResultRegistryOwner {
            override val activityResultRegistry = object : ActivityResultRegistry() {
                override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) { dispatchResult(requestCode, files) }
            }
        }
        run({ CompositionLocalProvider(LocalActivityResultRegistryOwner provides picker) { KozmosFileUpload(multiple = true) {} } }) {
            read().merged.first { it.click != null }.click!!()
            repeat(30) { if (sent.isEmpty()) { Thread.sleep(10); frames(1) } }
            assertEquals(listOf(event("FileUpload", "files_selected", "count" to "2")), sent)
            frames(4)
            assertEquals(listOf(plain("FileUpload", "file_removed")), pressing("Remove file: first.pdf"))
        }
    }

    @Test fun aPinSendsItsPressAndItsOpening() = run({ KozmosLocationPin(label = "Gate 7", number = 7, onClick = {}, onOpen = {}) }) {
        assertEquals(listOf(event("LocationPin", "location_pin_clicked", "kind" to "result", "number" to "7", "selected" to "false")), pressing("Gate 7"))
        assertEquals(listOf(event("LocationPin", "location_pin_opened", "kind" to "result", "number" to "7")), pressing("Gate 7"))
    }

    /** A Button's own press: its look by React's names, and the emotion where it has one. */
    private fun button(variant: String, emotion: String? = null) =
        KozmosAnalyticsEvent("Button", "button_clicked", listOfNotNull("variant" to variant, emotion?.let { "emotion" to it }, "disabled" to "false").toMap())

    @Test fun aButtonSendsItsVariantAndItsEmotion() {
        run({
            for (variant in KozmosButtonVariant.entries) KozmosButton({ sent += plain("App", "ran") }, variant = variant) { Text(variant.name) }
            for (emotion in KozmosButtonEmotion.entries) KozmosButton({}, emotion = emotion) { Text(emotion.name) }
            for (variant in KozmosIconButtonVariant.entries) KozmosIconButton(KozmosPointrIcons.Plus, {}, "Icon ${variant.name}", variant = variant)
            KozmosIconButton(KozmosPointrIcons.Plus, {}, "Clear", emotion = KozmosButtonEmotion.Neutral)
            KozmosFloatingActionButton({}, contentDescription = "Add")
            KozmosFloatingActionButton({}, contentDescription = "Stop", variant = KozmosFloatingActionButtonVariant.Secondary, emotion = KozmosButtonEmotion.Danger)
            KozmosMapControlButton("Focus", {}, pressed = true)
            KozmosMapControlButton("Layers", {}, pressed = true, emphasis = KozmosMapControlButtonEmphasis.Filled)
            KozmosMapControlButton("Traffic", {}, pressed = false, emphasis = KozmosMapControlButtonEmphasis.Filled)
        }) {
            for (variant in listOf("default", "destructive", "outline", "secondary", "ghost", "link", "glass", "subtle", "ai"))
                assertEquals("before what it does", listOf(button(variant), plain("App", "ran")), pressing(KozmosButtonVariant.entries.single { it.name.equals(variant, ignoreCase = true) }.name))
            for (emotion in listOf("themed", "neutral", "success", "danger", "informative", "alert"))
                assertEquals(listOf(button("default", emotion)), pressing(KozmosButtonEmotion.entries.single { it.name.equals(emotion, ignoreCase = true) }.name))
            for (variant in listOf("default", "destructive", "outline", "secondary", "ghost", "link", "glass", "ai"))
                assertEquals(listOf(button(variant)), pressing("Icon ${KozmosIconButtonVariant.entries.single { it.name.equals(variant, ignoreCase = true) }.name}"))
            assertEquals(listOf(button("ghost", "neutral")), pressing("Clear"))
            assertEquals(listOf(button("default")), pressing("Add"))
            assertEquals(listOf(button("secondary", "danger")), pressing("Stop"))
            assertEquals("tinted, its words carry it", listOf(button("ghost")), pressing("Focus"))
            assertEquals("filled and on", listOf(button("default")), pressing("Layers"))
            assertEquals("filled and off", listOf(button("ghost")), pressing("Traffic"))
        }
    }

    @Test fun aButtonThatIsOffOrBusySendsNothing() {
        var on by mutableStateOf(true)
        run({
            KozmosButton({}, enabled = on) { Text("Save") }
            KozmosIconButton(KozmosPointrIcons.Plus, {}, "Edit", enabled = on)
            KozmosFloatingActionButton({}, contentDescription = "Add", enabled = on)
            KozmosMapControlButton("Focus", {}, enabled = on)
            KozmosIconButton(KozmosPointrIcons.Plus, {}, "Send", isLoading = !on)
        }) {
            val all = listOf("Save", "Edit", "Add", "Focus", "Send")
            for (words in all) assertEquals(words, 1, tapping(words).size)
            on = false
            frames(3)
            for (words in all) assertEquals(words, emptyList<KozmosAnalyticsEvent>(), tapping(words))
        }
    }

    /** A link says where it goes when the part knows: KozmosLink leaves that to the app. */
    @Test fun aLinkSendsWhereItGoesWhenItKnows() = run({
        CompositionLocalProvider(LocalUriHandler provides object : UriHandler { override fun openUri(uri: String) { sent += plain("App", uri) } }) {
            KozmosLink("Terms", {})
            KozmosLink("Help", {}, external = true)
            KozmosMapAttribution(listOf(KozmosMapAttributionCredit("a", "OpenStreetMap", "https://example.com/osm")), showCredits = true)
            KozmosMapInfoPanel(KozmosMapInfoContent("About", links = listOf(KozmosMapInfoEntry("p", "Privacy", "https://example.com/privacy"))), {})
        }
    }) {
        // An external one's words end in its icon.
        for (words in listOf("Terms", "Help\u00a0\u2060")) assertEquals(listOf(plain("Link", "link_clicked")), pressing(words))
        for ((words, to) in listOf("OpenStreetMap" to "https://example.com/osm", "Privacy" to "https://example.com/privacy"))
            assertEquals(listOf(event("Link", "link_clicked", "href" to to), plain("App", to)), pressing(words))
    }

    private val place = KozmosPOIPresentation("coffee", "Harbour Coffee", floorId = "1", floorLabel = "Level 1", actions = listOf(KozmosPOIAction.Navigate, KozmosPOIAction.Share, KozmosPOIAction.Bookmark))
    private val option = KozmosRouteOptionPresentation("q", "Quickest", 360.0, "6 min", 420.0, "420 m", KozmosRoutePreference.Quickest, true, true, null)
    private val long = "Roasted on the quay since 1998, and served to the ferries, the market and everyone who waits for either of them. ".repeat(3)

    /**
     * Each part built of Kozmos's buttons, with the presses it takes and what
     * React's sends for each: the button's own event beside the part's where
     * React's sends both, and the part's alone where its `WithoutGenericClick`
     * holds the button's back.
     */
    @Test fun aPartsOwnButtonsSendWhatReactsDo() {
        val wrong = mutableListOf<String>()
        fun part(name: String, vararg presses: Pair<String, List<KozmosAnalyticsEvent>>, content: @Composable () -> Unit) = run(content) {
            for ((words, events) in presses) {
                val said = runCatching { pressing(words) }
                if (said.getOrNull() != events) wrong += "$name, $words: ${said.getOrElse { it.message }}, where React's sends $events"
            }
        }
        fun own(component: String, name: String, vararg properties: Pair<String, String>) = listOf(if (properties.isEmpty()) plain(component, name) else event(component, name, *properties))
        val outlined = listOf(button("outline", "neutral"))
        val ghost = listOf(button("ghost"))
        val filled = listOf(button("default"))

        // The button's event alone.
        part("AICompanionPanel", "Close assistant" to outlined) { KozmosAICompanionPanel(Modifier.height(300.dp), onClose = {}) { } }
        part("AIInputBar", "Send" to filled) { KozmosAIInputBar("Where is gate 7", {}, {}) }
        part("AIMessageList", "Latest" to listOf(button("secondary"))) { KozmosThreadJumpControl("Latest", null, {}) }
        part("ArrivalPanel", "Done" to filled) { KozmosArrivalPanel("Gate 7", {}) }
        part("CategoryField", "Clear category" to listOf(button("ghost", "neutral"))) { KozmosCategoryField("Coffee", {}) }
        part("ClientAppBanner", "Open" to filled, "Dismiss" to ghost) { KozmosClientAppBanner("App", "Open", {}, onDismiss = {}) }
        part("CodeBlock", "Copy" to ghost) { KozmosCodeBlock("fid: 0f3c", "YAML", copyable = true) }
        part("DescriptionList", "Read more" to listOf(button("link"))) { KozmosDescriptionList { KozmosDescriptionListItem("Notes", long, maxLines = 2) } }
        part("Dialog", "Delete" to listOf(button("destructive")), "Keep" to listOf(button("outline"))) {
            KozmosDialog({}, "Delete it?", primaryActionText = "Delete", secondaryActionText = "Keep", onPrimaryAction = {}, onSecondaryAction = {}, primaryActionVariant = KozmosButtonVariant.Destructive)
        }
        part("ImageCropper", "Zoom in" to listOf(button("outline")), "Zoom out" to listOf(button("outline"))) {
            var crop by remember { mutableStateOf<KozmosImageCrop?>(null) }
            KozmosImageCropper(remember { BitmapPainter(ImageBitmap(1600, 1200)) }, null, crop, { crop = it }, Modifier.width(300.dp))
        }
        part("Itinerary", "Change From" to ghost) { KozmosItinerary("Main entrance", emptyList(), "Gate 7", onEditOrigin = {}) }
        part("LanguageSwitcher", "Retry" to ghost) { KozmosLanguageSwitcher(listOf(KozmosLanguageOption("en", "English")), "en", {}, error = "It did not change", onRetry = {}) }
        part("MapInfoPanel", "Close information" to outlined) { KozmosMapInfoPanel(KozmosMapInfoContent("About"), {}, closeLabel = "Close information") }
        part("POIDetailPanel", "Go" to listOf(button("default", "themed")), "Share" to outlined, "Save" to listOf(button("default", "themed")), "Close details" to outlined, "Read more" to listOf(button("link"))) {
            KozmosPOIDetailPanel(
                place, mapOf(KozmosPOIAction.Navigate to "Go", KozmosPOIAction.Share to "Share", KozmosPOIAction.Bookmark to "Save"), { _, _ -> },
                actionStates = mapOf(KozmosPOIAction.Bookmark to KozmosPOIActionState(pressed = true)), onClose = {},
                details = KozmosPOIDetailsPresentation(description = KozmosPOIDetailDescription("Roasted on the quay.", long))
            )
        }
        part("POIMediaGallery", "Next image" to outlined) {
            KozmosPOIMediaGallery(listOf(KozmosPOIMediaPresentation("1", "a", "A"), KozmosPOIMediaPresentation("2", "b", "B")), "Photos", { a, b -> "$a of $b" })
        }
        part("RouteLocationField", "Clear search" to ghost, "Cancel" to ghost) {
            KozmosRouteLocationField("From", null, "gate", emptyList(), {}, {}, {}, onCancelEdit = {})
        }
        part("RouteLocationField", "Clear location" to ghost) { KozmosRouteLocationField("From", gates[0], "", emptyList(), {}, {}, {}) }
        part("RouteLocationField", "Change From" to ghost) { KozmosRouteLocationField("From", gates[0], "", emptyList(), {}, {}, {}, onEdit = {}) }
        part("RoutePreviewPanel", "Back" to outlined, "Start" to filled) {
            KozmosRoutePreviewPanel("Gate 7", listOf(option), KozmosRouteReadiness.Ready, "Back", "Start", {}, {}, {}, Modifier.height(460.dp))
        }
        part("RouteSetupPanel", "Close route setup" to outlined, "Continue" to filled) { KozmosRouteSetupPanel(true, {}, {}) { } }
        part("RouteSummary", "End route" to listOf(button("destructive"))) { KozmosRouteSummary("6 min", "420 m", {}) }
        part("RouteSummary", "Start navigation" to filled) { KozmosRouteSummary("6 min", "420 m", {}, state = KozmosRouteSummaryState.Preview, onStartNavigation = {}) }
        part("RouteSummary", "End" to listOf(button("outline", "danger"))) { KozmosRouteSummary("Gate 7", "6 min", "420 m", {}) }
        part("TourStep", "Close" to ghost, "Don't show again" to listOf(button("link")), "Back" to ghost, "Not now" to listOf(button("outline")), "Next" to filled) {
            KozmosTourStep("Welcome", onClose = {}, onDismiss = {}, onBack = {}, onSecondary = {}, onNext = {})
        }
        part("SplitButton", "More options" to listOf(button("outline"))) { KozmosSplitButton("Save", {}, emptyList(), variant = KozmosButtonVariant.Outline) }

        // The button's and then the part's own.
        part(
            "MapControlsGroup", "Zoom in" to ghost + own("MapControls", "zoom_in"), "Zoom out" to ghost + own("MapControls", "zoom_out"),
            "Reset bearing" to ghost + own("MapControls", "compass_reset"), "Locate me" to ghost + own("MapControls", "my_location_triggered")
        ) { KozmosMapControlsGroup(compassBearing = 40f, onZoomIn = {}, onZoomOut = {}, onCompassReset = {}, onMyLocation = {}) }
        part("MapControlsGroup", "Step-free, Off" to ghost + own("MapControls", "step_free_toggled", "stepFree" to "true")) { KozmosMapControlsGroup(onStepFreeChange = {}) }

        // The part's own alone.
        part("FeedbackCard", "Rate 4 out of 5 stars" to own("Rating", "rating_changed", "value" to "4", "max" to "5", "variant" to "stars"), "Submit Feedback" to own("FeedbackCard", "feedback_submitted", "rating" to "4")) { KozmosFeedbackCard() }
        val noPicker = object : ActivityResultRegistryOwner {
            override val activityResultRegistry = object : ActivityResultRegistry() {
                override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) = Unit
            }
        }
        val held = listOf(KozmosFileUploadFile(Uri.parse("file:///plans/logo.png"), "logo.png", 2048))
        run({ CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) { KozmosFileUpload(variant = KozmosFileUploadVariant.Button) {} } }) {
            // With a finger: TalkBack's press is the picker's own.
            if (tapping("Choose file").isNotEmpty()) wrong += "FileUpload, Choose file: $sent, where React's sends none until a file is picked"
        }
        part("FileUpload", "Remove file: logo.png" to own("FileUpload", "file_removed")) {
            CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) { KozmosFileUpload(value = held, variant = KozmosFileUploadVariant.Button) {} }
        }
        part("FileUpload", "Change: logo.png" to emptyList(), "Remove file: logo.png" to own("FileUpload", "file_removed")) {
            CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) { KozmosFileUpload(value = held, preview = KozmosFileUploadPreview.Image) {} }
        }
        part("FloorSelector", "Level 1" to ghost + own("FloorSelector", "floor_selector_expanded", "floor" to "1")) {
            KozmosFloorSelector(listOf(KozmosFloorPresentation("2", "Level 2", "2"), KozmosFloorPresentation("1", "Level 1", "1")), "1", {}, variant = KozmosFloorSelectorVariant.Collapsible)
        }
        part("POIResultCard", "Go" to own("POIResultCard", "poi_result_action", "poiId" to "coffee", "resultIndex" to "1", "action" to "navigate"), "Reserve" to own("POIResultCard", "poi_result_action", "poiId" to "coffee", "resultIndex" to "1", "action" to "host", "hostActionId" to "reserve")) {
            KozmosPOIResultCard(
                place,
                KozmosPOIResultPresentation("coffee", 1, selected = true, actions = listOf(KozmosPOIResultActionPresentation(KozmosPOIResultAction.Navigate, "Go", primary = true)), hostActions = listOf(KozmosPOIHostActionPresentation("reserve", "Reserve"))),
                {}, presentationStyle = KozmosPOIResultPresentationStyle.Sdk, onHostAction = { _, _ -> }, onAction = { _, _ -> }
            )
        }
        part("RoutingInputGroup", "Add route point" to own("RoutingInputGroup", "point_added"), "Remove Café" to own("RoutingInputGroup", "point_removed", "pointId" to "b")) {
            KozmosRoutingInputGroup(points = listOf(KozmosRoutePoint("a", "Main entrance"), KozmosRoutePoint("b", "Café"), KozmosRoutePoint("c", "Gate 7")), onPointChange = { _: String, _: String -> }, onSwap = {}, onAddPoint = {}, onRemovePoint = {})
        }
        part("RoutingInputGroup", "Swap route points" to own("RoutingInputGroup", "points_swapped")) {
            KozmosRoutingInputGroup(points = listOf(KozmosRoutePoint("a", "Main entrance"), KozmosRoutePoint("c", "Gate 7")), onPointChange = { _: String, _: String -> }, onSwap = {})
        }
        // The points as places (decision 345): a handle's press only gives its steps, and a place's only opens its search.
        part(
            "RoutingInputGroup", "Add a stop" to own("RoutingInputGroup", "point_added"), "Remove Café" to own("RoutingInputGroup", "point_removed", "pointId" to "b"),
            "From, Main entrance" to emptyList(), "Move Gate 7" to emptyList(), "Move up" to own("RoutingInputGroup", "point_moved", "pointId" to "c")
        ) {
            KozmosRoutingInputGroup(points = listOf(KozmosRoutePoint("a", "Main entrance"), KozmosRoutePoint("b", "Café"), KozmosRoutePoint("c", "Gate 7")), onPointChange = { _, _ -> }, onEditPoint = {}, onSwap = {}, onAddPoint = {}, onRemovePoint = {}, onMovePoint = { _, _ -> })
        }
        part("SaveLocationCard", "Edit location note" to ghost, "Remove Location" to own("SaveLocationCard", "save_toggled", "isSaved" to "false"), "Guide Me" to own("SaveLocationCard", "route_requested")) {
            KozmosSaveLocationCard(isSaved = true, onSaveToggle = {}, onRouteToLocation = {}, onEditNote = {})
        }
        part("SaveLocationCard", "Save Location" to own("SaveLocationCard", "save_toggled", "isSaved" to "true")) { KozmosSaveLocationCard(onSaveToggle = {}) }
        part("SearchBar", "Clear search" to own("SearchBar", "search_cleared")) { KozmosSearchBar("gate", {}) }
        part("WayfindingInputRow", "Swap origin and destination" to own("WayfindingInputRow", "wayfinding_route_swapped")) { KozmosWayfindingInputRow("Lobby", {}, "Gallery", {}, {}) }
        assertEquals("", wrong.joinToString("\n"))
    }

    /** On the web Enter in the field presses Send, so a question sent either way is one press of it. */
    @Test fun theKeyboardsSendIsTheSendButtons() {
        var asked = 0
        run({ KozmosAIInputBar("Where is gate 7", {}, { asked += 1 }) }) {
            read().merged.single { it.setText != null }.requestFocus!!()
            frames(4)
            checkNotNull(view.onCreateInputConnection(EditorInfo())).performEditorAction(EditorInfo.IME_ACTION_SEND)
            frames(3)
            assertEquals(1, asked)
            assertEquals(listOf(button("default")), sent)
        }
        run({ KozmosAIInputBar(" ", {}, { asked += 1 }) }) {
            read().merged.single { it.setText != null }.requestFocus!!()
            frames(4)
            checkNotNull(view.onCreateInputConnection(EditorInfo())).performEditorAction(EditorInfo.IME_ACTION_SEND)
            frames(3)
            assertEquals("nothing to send", 1, asked)
            assertEquals("nothing to send", emptyList<KozmosAnalyticsEvent>(), sent)
        }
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
