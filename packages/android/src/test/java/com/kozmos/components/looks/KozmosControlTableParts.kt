package com.kozmos.components.looks

import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.LocalSaveableStateRegistry
import androidx.compose.runtime.saveable.SaveableStateRegistry
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.DrawnPixels
import com.kozmos.components.PartDrawing
import com.kozmos.components.ReadNode
import com.kozmos.components.accordion.KozmosAccordion
import com.kozmos.components.accordion.KozmosAccordionItem
import com.kozmos.components.accordion.KozmosAccordionTrigger
import com.kozmos.components.accordion.KozmosAccordionVariant
import com.kozmos.components.calendar.KozmosCalendar
import com.kozmos.components.categorytile.KozmosCategoryTile
import com.kozmos.components.checkbox.KozmosCheckbox
import com.kozmos.components.chip.KozmosChip
import com.kozmos.components.chipinput.KozmosChipInput
import com.kozmos.components.colorpicker.KozmosColorPicker
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.datepicker.KozmosDatePicker
import com.kozmos.components.daterangepicker.KozmosDateRangePicker
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.fileupload.KozmosFileUpload
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.listbox.KozmosListbox
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.menu.KozmosMenuItems
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.navigationitem.KozmosNavigationItem
import com.kozmos.components.navigationitem.KozmosNavigationItemContent
import com.kozmos.components.navigationitem.KozmosNavigationItemPlacement
import com.kozmos.components.numberinput.KozmosNumberInput
import com.kozmos.components.otpinput.KozmosOTPInput
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.radio.KozmosRadioGroup
import com.kozmos.components.radio.KozmosRadioGroupItem
import com.kozmos.components.radio.KozmosRadioGroupItemVariant
import com.kozmos.components.rating.KozmosRating
import com.kozmos.components.routeoptioncard.KozmosRouteOptionCard
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControlItem
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.slider.KozmosSlider
import com.kozmos.components.switch.KozmosSwitch
import com.kozmos.components.tabs.KozmosTabsList
import com.kozmos.components.tabs.KozmosTabsTrigger
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.timepicker.KozmosTimePicker
import com.kozmos.components.toast.KozmosToast
import com.kozmos.components.toast.KozmosToastContent
import com.kozmos.components.togglebutton.KozmosToggleButton
import com.kozmos.components.tree.KozmosTree
import com.kozmos.components.tree.KozmosTreeNode
import com.kozmos.contracts.KozmosCategoryPresentation
import com.kozmos.contracts.KozmosRouteOptionPresentation
import com.kozmos.contracts.KozmosRoutePreference
import java.time.LocalDate
import java.time.LocalTime
import java.util.Locale

/**
 * A part of the table as Compose draws it: [draw] in a state, and where in the
 * drawing its own box, its words and its mark are. Each place is roughly said;
 * the test finds the edges itself, by their colour.
 */
internal class ControlPart(
    val name: String,
    /** Where the part's own box is, with nothing else that is drawn. */
    val box: ControlDrawing.() -> Rect? = { drawing.extent() },
    val words: ControlDrawing.(Rect) -> Rect? = { null },
    val mark: ControlDrawing.(Rect) -> Rect? = { null },
    /** How much larger it is drawn: at 1, the window has 328 for it, at 2, 148. */
    val zoom: Float = 2f,
    /** In error, a ring of 1 round its box, as React's `ring-1`, in the colour of its edge. */
    val ringed: Boolean = false,
    /** Its left corner stands in another's corner, so the right one is read. */
    val cornerAtTheRight: Boolean = false,
    val draw: @Composable (ControlState) -> Unit
)

/** What a part is told to draw itself in one of the table's states. */
internal class ControlState(val name: String) {
    val enabled = !name.startsWith("disabled")
    val readOnly = name == "read-only"
    val error = name == "error"
    val on = name == "disabled-on"
    val mixed = name == "mixed"
    val status = if (error) KozmosInputStatus.Error else KozmosInputStatus.Default
}

/** A drawing, and the state it is drawn in. */
internal class ControlDrawing(val drawing: PartDrawing, val state: ControlState, val role: (String) -> Int) {
    /** The box round everything drawn in [within] that is not in the colour of [page]. */
    fun drawnIn(within: Rect, page: Int = drawing.page): Rect? = drawing.extent(within.intersect(drawing.sheet)) { !DrawnPixels.matches(it, page, 6) }

    /** The box round what is drawn in a token's colour in [within]. */
    fun drawnIn(within: Rect, role: String): Rect? = role(role).let { colour -> drawing.extent(within.intersect(drawing.sheet)) { DrawnPixels.matches(it, colour, 3) } }

    /** Where words are laid out. */
    fun text(words: String): Rect? = drawing.tree.unmerged.firstOrNull { words in it.texts && it.placed }?.let(drawing::boxOf)

    fun node(which: (ReadNode) -> Boolean): Rect? = drawing.tree.merged.firstOrNull { it.placed && which(it) }?.let(drawing::boxOf)
}

/** A field's typed words, whose own node is the whole field. */
private val typed: ControlDrawing.(Rect) -> Rect? = { Rect(it.left + 11, it.top + 8, minOf(it.left + 60, it.right - 34), it.bottom - 8) }

/** A field whose own label is always drawn over it, 26 from the label's top to the field's. */
private val underALabel: ControlDrawing.() -> Rect? = { drawnIn(Rect(-4f, 24f, 332f, 90f)) }

/** What stands at the field's end, 16 across and 12 in, or in the middle of a 44 button there. */
private val atTheEnd: ControlDrawing.(Rect) -> Rect? = { Rect(it.right - 34, it.center.y - 9, it.right - 9, it.center.y + 9) }
private val atTheStart: ControlDrawing.(Rect) -> Rect? = { Rect(it.left + 9, it.center.y - 9, it.left + 30, it.center.y + 9) }

/** A control 20 or 24 tall, at the start of its row, its words after it. */
private fun atTheStart(width: Float): ControlDrawing.() -> Rect? = { drawnIn(Rect(-4f, -4f, width + 2f, 60f)) }

/** A file field asks for the picker it opens as it is drawn; nothing here presses it. */
private val noPicker = object : ActivityResultRegistryOwner {
    override val activityResultRegistry = object : ActivityResultRegistry() {
        override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) = Unit
    }
}

/** A screen brought back, whose first saved state was [draft] and which had saved nothing else. */
private fun comingBackTo(draft: String) = object : SaveableStateRegistry {
    private var left: Any? = mutableStateOf(draft)
    override fun consumeRestored(key: String): Any? = left.also { left = null }
    override fun registerProvider(key: String, valueProvider: () -> Any?) = object : SaveableStateRegistry.Entry { override fun unregister() = Unit }
    override fun canBeSaved(value: Any) = true
    override fun performSave(): Map<String, List<Any?>> = emptyMap()
}

private val us = Locale.US
private val floors = listOf(KozmosListboxOption("1", "Level 1"), KozmosListboxOption("2", "Level 2"))

@Composable private fun Pin() = KozmosIcon("marker-pin-01", size = KozmosIconSize.Sm)

/** Drawn [width] wide from [from] in, in a window that has room for less. */
@Composable
private fun Window(width: Dp, from: Dp = 0.dp, content: @Composable () -> Unit) =
    Box(Modifier.wrapContentWidth(Alignment.Start, unbounded = true).offset(x = -from).width(width)) { content() }

@Composable
private fun Radio(state: ControlState, variant: KozmosRadioGroupItemVariant) = KozmosRadioGroup(enabled = state.enabled) {
    KozmosRadioGroupItem("a", if (state.on) "a" else "", {}, label = "One", variant = variant, error = state.error)
}

/** Right to left: its range is at the right, and the track's own end and the thumb's bare side at the left, where an edge is read. */
@Composable private fun Slider(state: ControlState) = CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
    KozmosSlider(40f, {}, valueRange = 0f..100f, enabled = state.enabled, error = state.error)
}

@Composable private fun Segments(state: ControlState) =
    KozmosSegmentedControl(listOf("List", "Map"), 0, {}, enabled = state.enabled, error = state.error)

/** From the 20th, so the two days that are read are in the window: the 10th on the second row, the 23rd on the fourth. */
@Composable private fun December(state: ControlState, from: Dp) = Window(330.dp, from) {
    KozmosCalendar(LocalDate.of(2026, 12, 10), {}, min = LocalDate.of(2026, 12, 1), locale = us, disabled = !state.enabled, today = LocalDate.of(2026, 12, 29))
}

@Composable private fun Places(state: ControlState) = Box(Modifier.width(148.dp)) {
    KozmosTree(
        listOf(KozmosTreeNode("a", "Gate 1", meta = "3", disabled = !state.enabled)),
        checkable = true, selectionMode = com.kozmos.components.tree.KozmosTreeSelectionMode.Multiple, selectedIds = if (state.on) setOf("a") else emptySet()
    )
}

/** A segment, a star, an option: the first of its role that is, or is not, chosen. */
private fun choice(chosen: Boolean, role: Role = Role.RadioButton): ControlDrawing.() -> Rect? = { node { it.role == role && it.selected == chosen } }

@OptIn(ExperimentalMaterial3Api::class)
internal val controlTableParts: List<ControlPart> = listOf(
    ControlPart("Input", words = typed) { KozmosInput("Gate 1", {}, enabled = it.enabled, readOnly = it.readOnly, error = it.error) },
    ControlPart("PasswordInput", words = typed, mark = atTheEnd) { KozmosPasswordInput("Gate 1", {}, enabled = it.enabled, status = it.status) },
    ControlPart("Textarea", words = { Rect(it.left + 11, it.top + 6, it.left + 60, it.top + 34) }) {
        KozmosTextarea("Gate 1", {}, enabled = it.enabled, readOnly = it.readOnly, error = it.error)
    },
    ControlPart("NumberInput", words = { Rect(it.center.x - 14, it.top + 8, it.center.x + 14, it.bottom - 8) }) {
        KozmosNumberInput(4.0, {}, enabled = it.enabled, readOnly = it.readOnly, status = it.status)
    },
    ControlPart("NumberInput step", mark = { Rect(it.right - 32, it.center.y - 9, it.right - 12, it.center.y + 9) }) {
        KozmosNumberInput(4.0, {}, enabled = it.enabled, readOnly = it.readOnly, status = it.status, mixed = it.mixed, mixedLabel = "M")
    },
    ControlPart("OTPInput", box = { drawnIn(Rect(-4f, -4f, 48f, 60f)) }, words = { Rect(it.left + 10, it.top + 8, it.right - 10, it.bottom - 8) }) {
        KozmosOTPInput("12", {}, length = 2, enabled = it.enabled, readOnly = it.readOnly, status = it.status)
    },
    ControlPart("Search", words = { Rect(it.left + 34, it.top + 8, it.left + 90, it.bottom - 8) }, mark = atTheStart) {
        KozmosSearch("Gate 1", {}, enabled = it.enabled, readOnly = it.readOnly, error = it.error)
    },
    ControlPart(
        "SearchBar",
        // Its shadow is round it: the bar is what its edge holds.
        box = { drawnIn(Rect(-4f, -4f, 152f, 60f), "semantics-border-input") },
        words = { Rect(it.left + 38, it.top + 8, it.left + 90, it.bottom - 8) }, mark = atTheStart
    ) { KozmosSearchBar("Gate 1", {}, enabled = it.enabled) },
    ControlPart("Select", words = typed, mark = atTheEnd) { state ->
        KozmosSelect(expanded = false, onExpandedChange = {}, trigger = {
            KozmosSelectTrigger(value = "Level 1", placeholder = "Choose", enabled = state.enabled, error = state.error)
        }) {}
    },
    ControlPart("Combobox", words = typed, mark = atTheEnd) {
        KozmosCombobox("1", { _, _ -> }, "Level 1", {}, floors, clearable = false, enabled = it.enabled, readOnly = it.readOnly, status = it.status)
    },
    ControlPart(
        "MultiSelect",
        words = typed, mark = atTheEnd
    ) { KozmosMultiSelect(emptyList(), {}, "Gate 1", {}, floors, enabled = it.enabled, readOnly = it.readOnly, status = it.status) },
    ControlPart("MultiSelect chip", box = ::chipInAField, words = { text("Level 1") }, mark = ::atAChipsEnd, zoom = 1f) { Several(it) },
    ControlPart("ChipInput", words = typed) {
        // Its draft is its own: it comes back to one that was being typed.
        CompositionLocalProvider(LocalSaveableStateRegistry provides comingBackTo("Gate 1")) {
            KozmosChipInput(emptyList(), {}, enabled = it.enabled, readOnly = it.readOnly, status = it.status)
        }
    },
    ControlPart("ChipInput chip", box = ::chipInAField, words = { text("Gate 1") }, mark = ::atAChipsEnd, zoom = 1f) { Chips(it) },
    ControlPart("DatePicker", box = underALabel, words = { text("Dec 10, 2026") }, mark = atTheEnd) {
        KozmosDatePicker(LocalDate.of(2026, 12, 10), {}, locale = us, enabled = it.enabled, readOnly = it.readOnly, status = it.status)
    },
    ControlPart(
        "DateRangePicker",
        box = { drawnIn(Rect(-4f, 24f, 168f, 90f)) },
        words = { field -> drawing.tree.unmerged.firstOrNull { node -> node.texts.any { "2026" in it } && drawing.boxOf(node).top >= field.top - 1 }?.let(drawing::boxOf) },
        // Compose's two fields draw no chevron (row 41): the calendar at their start is their mark.
        mark = atTheStart
    ) {
        Window(350.dp) {
            KozmosDateRangePicker(
                KozmosDateRangeValue(LocalDate.of(2026, 12, 10), LocalDate.of(2026, 12, 12)), {},
                locale = us, enabled = it.enabled, readOnly = it.readOnly, status = it.status
            )
        }
    },
    ControlPart("TimePicker", box = underALabel, words = { field -> Rect(field.left + 36, field.top + 8, field.left + 80, field.bottom - 8) }, mark = atTheEnd) {
        KozmosTimePicker(LocalTime.of(9, 30), {}, locale = us, enabled = it.enabled, readOnly = it.readOnly, status = it.status)
    },
    ControlPart("ColorPicker", words = { text("#1051E8") }, mark = atTheEnd) {
        KozmosColorPicker("#1051E8", {}, enabled = it.enabled, readOnly = it.readOnly, status = it.status)
    },
    ControlPart("FileUpload", words = { text("Tap to upload file") }, mark = { box -> Rect(box.center.x - 13, box.top + 26, box.center.x + 13, box.top + 54) }) {
        CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) { KozmosFileUpload(status = it.status, enabled = it.enabled) {} }
    },
    ControlPart("Checkbox", box = atTheStart(20f), words = { text("One") }, mark = { it.deflate(3f) }) {
        KozmosCheckbox(it.on, {}, label = "One", enabled = it.enabled, error = it.error)
    },
    ControlPart("Radio", box = atTheStart(20f), words = { text("One") }, mark = { it.deflate(6f) }) { Radio(it, KozmosRadioGroupItemVariant.Default) },
    ControlPart("Radio card", words = { text("One") }, mark = { Rect(it.left + 19, it.top + 21, it.left + 25, it.top + 27) }) { Radio(it, KozmosRadioGroupItemVariant.Card) },
    ControlPart("Radio tile", words = { text("One") }, mark = { Rect(it.right - 24, it.top + 12, it.right - 12, it.top + 24) }) { Radio(it, KozmosRadioGroupItemVariant.Tile) },
    ControlPart(
        "Switch", box = atTheStart(44f), words = { text("One") },
        mark = { if (state.on) Rect(it.right - 16, it.top + 8, it.right - 8, it.bottom - 8) else Rect(it.left + 8, it.top + 8, it.left + 16, it.bottom - 8) }
    ) { KozmosSwitch(it.on, {}, label = "One", enabled = it.enabled, error = it.error) },
    ControlPart("Chip", words = { text("Cafes") }, mark = { Rect(it.left + 8, it.top + 7, it.left + 26, it.bottom - 7) }) {
        KozmosChip("Cafes", enabled = it.enabled, selected = it.on, leadingIcon = { Pin() }, onClick = {})
    },
    ControlPart("SegmentedControl", words = { text("Map") }, ringed = true) { Segments(it) },
    ControlPart("SegmentedControl chosen", box = choice(true), words = { text("List") }, cornerAtTheRight = true) { Segments(it) },
    ControlPart("SegmentedControl one segment", box = choice(false), words = { text("Map") }) {
        KozmosSegmentedControl(listOf(KozmosSegmentedControlItem("list", "List"), KozmosSegmentedControlItem("map", "Map", disabled = !it.enabled)), "list", {})
    },
    ControlPart("ToggleButton", words = { text("Labels") }, mark = { box -> text("Labels")?.let { Rect(box.left + 6, it.top, it.left - 2, it.bottom) } }) {
        KozmosToggleButton(it.on, {}, label = "Labels", icon = WholeIcon, enabled = it.enabled)
    },
    ControlPart("Slider track", box = { slider()?.let { all -> drawnIn(Rect(all.left, all.center.y - 6, all.left + 60, all.center.y + 6)) } }) { Slider(it) },
    ControlPart("Slider range", box = { slider()?.let { all -> Rect(all.right - 40, all.center.y - 4, all.right - 12, all.center.y + 4) } }) { Slider(it) },
    ControlPart("Slider thumb", box = { slider()?.let { all -> (all.right - 10 - (all.width - 20) * 0.4f).let { Rect(it - 15, all.top, it + 15, all.bottom) } }?.let(::tallest) }) { Slider(it) },
    ControlPart("Listbox option", box = { node { "Level 2" in it.texts } }, words = { text("Level 2") }, mark = atTheEnd) {
        KozmosListbox(floors, if (it.on) listOf("2") else emptyList(), enabled = it.enabled)
    },
    ControlPart("Rating star", box = { if (state.readOnly) drawing.extent() else choice(true)() }, mark = { Rect(it.left, it.top, minOf(it.right, it.left + 44), it.bottom) }) {
        Window(260.dp) { KozmosRating(2, {}, readOnly = it.readOnly) }
    },
    ControlPart("Tabs tab", box = { node { it.role == Role.Tab && it.selected == false } }, words = { text("Map") }) {
        KozmosTabsList { listOf("List", "Map").forEach { name -> KozmosTabsTrigger(name, name, "List", {}, enabled = it.enabled) } }
    },
    ControlPart("NavigationItem", words = { text("Places") }, mark = { box -> text("Places")?.let { Rect(box.left, it.top - 4, it.left - 2, it.bottom + 4) } }) {
        KozmosNavigationItem("Places", content = KozmosNavigationItemContent.IconLabel, enabled = it.enabled, icon = { Pin() })
    },
    ControlPart("NavigationItem rail", words = { text("Places") }, mark = { box -> text("Places")?.let { Rect(box.left, box.top, box.right, it.top - 1) } }) {
        KozmosNavigationItem("Places", placement = KozmosNavigationItemPlacement.Rail, content = KozmosNavigationItemContent.IconLabel, enabled = it.enabled, icon = { Pin() })
    },
    ControlPart("Menu item", words = { text("Rename") }) {
        androidx.compose.foundation.layout.Column { KozmosMenuItems(KozmosMenuContent(items = listOf(KozmosMenuItem(text = "Rename", enabled = it.enabled))), {}, {}) }
    },
    ControlPart("Menu shortcut", words = { text("Ctrl R") }) {
        androidx.compose.foundation.layout.Column { KozmosMenuItems(KozmosMenuContent(items = listOf(KozmosMenuItem(text = "Rename", shortcut = "Ctrl R", enabled = it.enabled))), {}, {}) }
    },
    ControlPart("Tree row", box = { node { "Gate 1" in it.texts } ?: drawing.extent() }, words = { text("Gate 1") }, mark = { text("3") }) { Places(it) },
    // Before the row's icon, which is 16 with 8 at either side of it.
    ControlPart("Tree check", box = { text("Gate 1")?.let { drawnIn(Rect(it.left - 58, it.top - 12, it.left - 28, it.bottom + 12)) } }, mark = { it.deflate(3f) }) { Places(it) },
    ControlPart("Calendar month button", box = { monthButton("Next month") }, mark = { it.deflate(6f) }, zoom = 1f) { KozmosCalendar(LocalDate.of(2026, 12, 10), {}, locale = us, disabled = !it.enabled) },
    ControlPart("Calendar month button at its limit", box = { monthButton("Previous month") }, mark = { it.deflate(6f) }, zoom = 1f) {
        KozmosCalendar(LocalDate.of(2026, 12, 10), {}, min = LocalDate.of(2026, 12, 3), locale = us)
    },
    ControlPart(
        "Calendar day",
        box = { day(if (state.on) "December 10" else "December 22") }, words = { it.deflate(8f) }
    ) { December(it, if (it.on) 180.dp else 60.dp) },
    ControlPart(
        "CategoryTile",
        box = { drawing.extent()?.let { all -> drawnIn(Rect(all.left, all.top, all.right, all.top + 65)) } },
        words = { text("Cafes") }, mark = { it.deflate(18f) }
    ) { Box(Modifier.padding(start = 20.dp).width(90.dp)) { KozmosCategoryTile(KozmosCategoryPresentation("a", "Cafes", selected = it.on), {}, enabled = it.enabled) { Pin() } } },
    ControlPart("RouteOptionCard", words = { text("4 min") }, mark = { box -> Rect(box.left + 12, box.top + 12, box.left + 34, box.top + 34) }) {
        KozmosRouteOptionCard(
            KozmosRouteOptionPresentation("a", "Quickest", 240.0, "4 min", 300.0, "300 m", KozmosRoutePreference.Quickest, selected = it.on),
            {}, Modifier.fillMaxWidth(), enabled = it.enabled
        )
    },
    ControlPart(
        "Toast action",
        box = { text("Undo")?.let { words -> drawnIn(Rect(words.left - 20, words.center.y - 20, words.right + 20, words.center.y + 20), "semantics-border-subtle") } },
        words = { text("Undo") }
    ) { Window(300.dp, 140.dp) { KozmosToast(KozmosToastContent("Saved", actionText = "Undo", actionEnabled = it.enabled), onAction = {}) } },
    ControlPart(
        "LocationPin",
        // Its pill, over the pointer under it, inside the shadow round both.
        box = { drawing.extent()?.let { all -> pill(all) } },
        words = { Rect(it.center.x - 6, it.top + 6, it.center.x + 6, it.bottom - 6) }
    ) { Box(Modifier.padding(start = 40.dp, top = 20.dp)) { KozmosLocationPin(label = "4", number = 4, selected = it.on, enabled = it.enabled, onClick = {}) } },
    ControlPart(
        "LocationPin featured",
        box = { drawing.extent()?.let { all -> pill(all) } },
        mark = { Rect(it.center.x - 8, it.center.y - 8, it.center.x + 8, it.center.y + 8) }
    ) { Box(Modifier.padding(start = 40.dp, top = 20.dp)) { KozmosLocationPin(label = "A", featured = true, enabled = it.enabled, onClick = {}, markerContent = { Pin() }) } },
    ControlPart("Accordion trigger", words = { text("Where") }) { state ->
        KozmosAccordion(variant = KozmosAccordionVariant.Boxed) { KozmosAccordionItem(disabled = !state.enabled) { KozmosAccordionTrigger("a", null, {}, "Where") } }
    }
)

@Composable private fun Several(state: ControlState) =
    KozmosMultiSelect(listOf("1"), {}, "", {}, floors, enabled = state.enabled, readOnly = state.readOnly, status = state.status)

@Composable private fun Chips(state: ControlState) =
    KozmosChipInput(listOf("Gate 1"), {}, enabled = state.enabled, readOnly = state.readOnly, status = state.status)

/** The chip in a field: what its edge holds. */
private fun chipInAField(at: ControlDrawing): Rect? = with(at) {
    (text("Level 1") ?: text("Gate 1"))?.let { drawnIn(Rect(it.left - 14, it.center.y - 16, it.right + 34, it.center.y + 16), "semantics-border-subtle") }
}

private fun atAChipsEnd(at: ControlDrawing, chip: Rect): Rect? = Rect(chip.right - 21, chip.center.y - 7, chip.right - 7, chip.center.y + 7)

/** A day's own disc, 36 across, in the cell that says its date. */
private fun ControlDrawing.day(name: String): Rect? = node { name in it.description.orEmpty() }?.center?.let { Rect(it.x - 18, it.y - 18, it.x + 18, it.y + 18) }

/** A month's button, 32 across: it has no edge and no fill to be found by. */
private fun ControlDrawing.monthButton(label: String): Rect? = node { it.description == label }?.center?.let { Rect(it.x - 16, it.y - 16, it.x + 16, it.y + 16) }

/** A slider's own box, without the ring round it in error. */
private fun ControlDrawing.slider(): Rect? = drawing.extent()?.let { if (state.error) it.deflate(1f) else it }

/** The columns of [within] drawn on tallest: a thumb on its track. */
private fun ControlDrawing.tallest(within: Rect): Rect? {
    val all = drawnIn(within) ?: return null
    val columns = generateSequence(within.left) { it + 0.25f }.takeWhile { it < within.right }
        .filter { x -> !DrawnPixels.matches(drawing.at(x, all.center.y - 6), drawing.page, 6) }.toList()
    if (columns.isEmpty()) return null
    val middle = (columns.first() + columns.last()) / 2
    return drawnIn(Rect(middle - all.height / 2 - 0.5f, all.top, middle + all.height / 2 + 0.5f, all.bottom))
}

/** A pin's pill, 32 tall at the top of the pin: what its edge holds, not the shadow. */
private fun ControlDrawing.pill(all: Rect): Rect? {
    val edges = listOf("primitives-colors-theme-600", "semantics-border-subtle", "primitives-colors-foreground-0")
    return edges.firstNotNullOfOrNull { drawnIn(all, it) }?.let { Rect(it.left, it.top, it.right, minOf(it.bottom, it.top + 32)) }
}
