@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.kozmos.components.looks

import android.content.res.Configuration
import android.net.Uri
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.accordion.*
import com.kozmos.components.actioncard.KozmosActionCard
import com.kozmos.components.aicompanionpanel.KozmosAICompanionPanel
import com.kozmos.components.aiinputbar.KozmosAIInputBar
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.alert.*
import com.kozmos.components.arrivalpanel.KozmosArrivalPanel
import com.kozmos.components.avatar.*
import com.kozmos.components.badge.KozmosBadge
import com.kozmos.components.bottomnavigation.*
import com.kozmos.components.breadcrumb.KozmosBreadcrumb
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.calendar.KozmosCalendar
import com.kozmos.components.card.*
import com.kozmos.components.categoryfield.KozmosCategoryField
import com.kozmos.components.categorytile.KozmosCategoryTile
import com.kozmos.components.checkbox.KozmosCheckbox
import com.kozmos.components.chip.*
import com.kozmos.components.chipinput.KozmosChipInput
import com.kozmos.components.clientappbanner.KozmosClientAppBanner
import com.kozmos.components.codeblock.KozmosCodeBlock
import com.kozmos.components.colorpicker.KozmosColorPicker
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.counter.*
import com.kozmos.components.datepicker.KozmosDatePicker
import com.kozmos.components.daterangepicker.*
import com.kozmos.components.descriptionlist.KozmosDescriptionListItem
import com.kozmos.components.dialog.*
import com.kozmos.components.directionstep.KozmosDirectionStep
import com.kozmos.components.drawer.*
import com.kozmos.components.emptystate.*
import com.kozmos.components.feedbackcard.KozmosFeedbackCard
import com.kozmos.components.fieldwrapper.*
import com.kozmos.components.fileupload.*
import com.kozmos.components.floorselector.*
import com.kozmos.components.heading.*
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.kozmosIconVector
import com.kozmos.components.input.*
import com.kozmos.components.itinerary.*
import com.kozmos.components.kbd.KozmosKbd
import com.kozmos.components.label.KozmosLabel
import com.kozmos.components.languageswitcher.*
import com.kozmos.components.link.KozmosLink
import com.kozmos.components.list.*
import com.kozmos.components.listbox.*
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.manoeuvrecard.KozmosManoeuvreCard
import com.kozmos.components.mapattribution.*
import com.kozmos.components.mapinfopanel.*
import com.kozmos.components.mapstatuspill.KozmosMapStatusPill
import com.kozmos.components.menu.*
import com.kozmos.components.metastrip.*
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.navbar.KozmosNavbar
import com.kozmos.components.navigationitem.*
import com.kozmos.components.notice.KozmosNotice
import com.kozmos.components.numberinput.KozmosNumberInput
import com.kozmos.components.otpinput.KozmosOTPInput
import com.kozmos.components.pageheader.*
import com.kozmos.components.pagination.KozmosPaginationLink
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.poicard.KozmosPOICard
import com.kozmos.components.poidetailpanel.*
import com.kozmos.components.poimediagallery.KozmosPOIMediaGallery
import com.kozmos.components.poiresultcard.KozmosPOIResultCard
import com.kozmos.components.poiresultgroup.KozmosPOIResultGroup
import com.kozmos.components.poiresultlist.KozmosPOIResultListItem
import com.kozmos.components.popover.KozmosPopover
import com.kozmos.components.progress.*
import com.kozmos.components.radio.*
import com.kozmos.components.routelocationfield.*
import com.kozmos.components.routeoptioncard.KozmosRouteOptionCard
import com.kozmos.components.routepreviewpanel.KozmosRoutePreviewPanel
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.routesummary.*
import com.kozmos.components.routinginputgroup.*
import com.kozmos.components.savelocationcard.KozmosSaveLocationCard
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.segmentedcontrol.*
import com.kozmos.components.select.*
import com.kozmos.components.settingsrow.KozmosSettingsRow
import com.kozmos.components.slider.KozmosSlider
import com.kozmos.components.splitbutton.*
import com.kozmos.components.stepper.KozmosStepper
import com.kozmos.components.switch.KozmosSwitch
import com.kozmos.components.table.*
import com.kozmos.components.tabs.*
import com.kozmos.components.tag.KozmosTag
import com.kozmos.components.text.*
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.timeline.*
import com.kozmos.components.timepicker.*
import com.kozmos.components.toast.KozmosToast
import com.kozmos.components.togglebutton.KozmosToggleButton
import com.kozmos.components.tooltip.*
import com.kozmos.components.tourstep.KozmosTourStep
import com.kozmos.components.tree.*
import com.kozmos.components.usermessage.KozmosUserMessage
import com.kozmos.components.wayfindingcard.*
import com.kozmos.contracts.*
import java.time.Duration
import java.time.LocalDate
import java.time.LocalTime
import java.util.Locale

/** One of a part's texts: the table's name for it, and the words that show it here. */
internal class TextPiece(val piece: String, val words: String)

/** A part as [KozmosTextTableTest] draws it. A part in two states is two of these, under one name. */
internal class TextPart(val name: String, vararg pieces: Pair<String, String>, val draw: @Composable () -> Unit) {
    val pieces = pieces.map { (piece, words) -> TextPiece(piece, words) }
}

private val US = Locale.US
private fun may(day: Int) = LocalDate.of(2026, 5, day)
private val views = listOf(
    KozmosListboxOption("overview", "Overview", "Summary and key signals"),
    KozmosListboxOption("acme", "Acme Airports", media = KozmosOptionMedia(initials = "AA"), trailing = "12")
)
private val floors = listOf(
    KozmosFloorPresentation("2", "Level 2", "2", resultCount = 4),
    KozmosFloorPresentation("1", "Level 1", "1")
)
private val cafe = KozmosPOIPresentation(
    "coffee", "Harbour Coffee", floorId = "1", floorLabel = "Level 1", categoryLabel = "Food", buildingLabel = "Main Mall"
)
private val walk = KozmosTravelEstimatePresentation(180.0, "3 min", 210.0, "210 m")
private val steps = listOf(
    KozmosItineraryStep("1", "Go straight on", KozmosDirectionKind.Straight, distance = "40 m"),
    KozmosItineraryStep("2", "Take the lift", KozmosDirectionKind.LiftUp, isCurrent = true)
)
private val gate = KozmosListboxOption("gate", "Gate 12", "Terminal 2")

private fun route(warning: String? = null) = KozmosRouteOptionPresentation(
    "q", "Quickest", 360.0, "6 min", 420.0, "420 m", KozmosRoutePreference.Quickest, true, true, warning
)

/** A file field asks for a picker as it is drawn; none is opened here. */
private val noPicker = object : ActivityResultRegistryOwner {
    override val activityResultRegistry = object : ActivityResultRegistry() {
        override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) = Unit
    }
}

/** A screen of [width], for a part that draws more of itself on a wide one. */
@Composable
private fun Screen(width: Int, content: @Composable () -> Unit) {
    val screen = Configuration(LocalConfiguration.current).apply { screenWidthDp = width }
    CompositionLocalProvider(LocalConfiguration provides screen, content = content)
}

private val basics = listOf(
    TextPart("Button", "label" to "Save") { KozmosButton({}) { Text("Save") } },
    TextPart("SplitButton", "label" to "Publish") {
        KozmosSplitButton("Publish", {}, listOf(KozmosSplitContextMenuItem("Save draft") {}))
    },
    TextPart("ToggleButton", "label" to "Labels") { KozmosToggleButton(false, {}, label = "Labels") },
    TextPart("SegmentedControl", "label" to "Travel by", "segment" to "Walk", "message" to "Lifts are closed.") {
        KozmosSegmentedControl(listOf("Walk", "Lift"), 0, {}, label = "Travel by", error = true, errorMessage = "Lifts are closed.")
    },
    TextPart("SegmentedControl", "segment small" to "Walk") {
        KozmosSegmentedControl(listOf("Walk", "Lift"), 0, {}, size = KozmosSegmentedControlSize.Sm)
    },
    TextPart("Chip", "label" to "Cafes") { KozmosChip("Cafes") },
    TextPart("Chip", "label small" to "Cafes") { KozmosChip("Cafes", size = KozmosChipSize.Sm) },
    TextPart("Tag", "label" to "New") { KozmosTag("New") },
    TextPart("Badge", "label" to "New", "counter" to "2") { KozmosBadge("New", counter = "2", showCounter = true) },
    TextPart("Counter", "number" to "3") { KozmosCounter("3") },
    TextPart("Counter", "number small" to "3") { KozmosCounter("3", size = KozmosCounterSize.Sm) },
    TextPart("Kbd", "key" to "Ctrl", "plus" to "+") { KozmosKbd(listOf("Ctrl", "K")) },
    TextPart("Link", "label" to "Opening hours") { KozmosLink("Opening hours", {}) },
    TextPart("Avatar", "initials" to "AA") { KozmosAvatar(null, "AA") },
    TextPart("Avatar", "initials small" to "AA") { KozmosAvatar(null, "AA", size = KozmosAvatarSize.Sm) },
    TextPart("Progress", "ring label" to "64%") { KozmosProgress(0.64f, shape = KozmosProgressShape.Circular) { Text("64%") } }
) + KozmosHeadingLevel.entries.map { level ->
    TextPart("Heading", "${level.level}" to "Terminal 2") { KozmosHeading("Terminal 2", level = level) }
} + listOf(
    TextPart("Heading", "display" to "Terminal 2") { KozmosHeading("Terminal 2", size = KozmosHeadingSize.Display) }
) + listOf(
    "2xl" to KozmosTextStyle.Title2, "xl" to KozmosTextStyle.Title3, "base" to KozmosTextStyle.Body,
    "sm" to KozmosTextStyle.Subheadline, "xs" to KozmosTextStyle.Caption
).map { (step, style) -> TextPart("Text", step to "Gate 12") { KozmosText("Gate 12", style = style) } } + listOf(
    TextPart("Label", "label" to "Email") { KozmosLabel("Email") },
    TextPart("Card", "title" to "Lunch nearby", "description" to "Three places") {
        KozmosCard { KozmosCardHeader { KozmosCardTitle("Lunch nearby"); KozmosCardDescription("Three places") } }
    },
    TextPart("Card", "title medium" to "Lunch nearby") { KozmosCardTitle("Lunch nearby", size = KozmosCardTitleSize.Md) },
    TextPart("Card", "title small" to "Lunch nearby") { KozmosCardTitle("Lunch nearby", size = KozmosCardTitleSize.Sm) },
    TextPart("ActionCard", "title" to "2 results") { KozmosActionCard(title = "2 results") {} }
)

private val forms = listOf(
    TextPart("FieldWrapper", "label" to "Name", "optional" to "Optional", "description" to "As the door says it.", "message" to "Up to 40.") {
        KozmosFieldWrapper(label = "Name", optionalText = "Optional", description = "As the door says it.", helperText = "Up to 40.") {}
    },
    TextPart("FieldWrapper", "count" to "4/40") {
        KozmosInput("Cafe", {}, label = "Title", count = KozmosCharacterCount(limit = 40))
    },
    TextPart("FieldWrapper", "optional" to "Copy", "count" to "4/40") { KozmosFieldWrapper(label = "Name", labelAction = { Text("Copy") }, count = "4/40") {} },
    TextPart("FieldWrapper", "description" to "Shut on Mondays.") { KozmosDatePicker(null, {}, description = "Shut on Mondays.") },
    TextPart("FieldWrapper", "description" to "Shut at night.") { KozmosTimePicker(null, {}, description = "Shut at night.") },
    TextPart("FieldWrapper", "description" to "Up to a week.") { KozmosDateRangePicker(KozmosDateRangeValue(), {}, description = "Up to a week.") },
    TextPart("FieldWrapper", "description" to "Used on buttons.") { KozmosColorPicker("", {}, description = "Used on buttons.") },
    TextPart("ColorPicker", "value" to "#135BEC") { KozmosColorPicker("#135BEC", {}, showPickerPanel = false) },
    TextPart("FileUpload", "limits" to "Max 2.0 MB") {
        CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) {
            KozmosFileUpload(maxSize = 2_097_152, maxSizeLabel = ::kozmosFileUploadMaxSize) {}
        }
    },
    TextPart("FieldWrapper", "description" to "One for each floor.") {
        CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) { KozmosFileUpload(description = "One for each floor.") {} }
    },
    TextPart("FieldWrapper", "message" to "Choose the floor.") { KozmosRadioGroup(errorMessage = "Choose the floor.") { KozmosRadioGroupItem("a", "a", {}, label = "Ground") } },
    TextPart("Input", "mixed reset" to "Reset") { KozmosFieldWrapper(label = "Name", onResetMixed = {}, resetMixedLabel = "Reset") {} },
    TextPart("Input", "value" to "olivia", "mixed reset" to "Reset") {
        KozmosInput("olivia", {}, label = "Email", onResetMixed = {}, resetMixedLabel = "Reset")
    },
    TextPart("Input", "placeholder" to "Enter email") { KozmosInput("", {}, placeholder = "Enter email") },
    TextPart("PasswordInput", "value" to "open sesame") { KozmosPasswordInput("open sesame", {}, label = "Password", defaultVisible = true) },
    TextPart("Textarea", "value" to "The lift is closed.") { KozmosTextarea("The lift is closed.", {}, label = "Message") },
    TextPart("NumberInput", "value" to "3", "unit" to "m") { KozmosNumberInput(3.0, {}, label = "Width", unit = "m") },
    TextPart("OTPInput", "label" to "Code", "digit" to "8", "message" to "Enter the code.") {
        KozmosOTPInput("135826", {}, label = "Code", helperText = "Enter the code.")
    },
    TextPart("Search", "label" to "Places", "value" to "Cafe", "message" to "Type a name.") {
        KozmosSearch("Cafe", {}, label = "Places", errorMessage = "Type a name.")
    },
    TextPart("SearchBar", "value" to "Cafe") { KozmosSearchBar("Cafe", {}, placeholder = "Where to?") },
    TextPart("Select", "value" to "Level 1", "label" to "Floor") {
        KozmosFieldWrapper(label = "Floor") {
            KozmosSelect(expanded = false, onExpandedChange = {}, trigger = { KozmosSelectTrigger(value = "Level 1", placeholder = "Choose") }) {}
        }
    },
    TextPart("Combobox", "value" to "Overview") { KozmosCombobox("overview", { _, _ -> }, "Overview", {}, views, label = "View") },
    TextPart("MultiSelect", "chip" to "Overview") { KozmosMultiSelect(listOf("overview"), {}, "", {}, views, label = "Tools") },
    TextPart("MultiSelect", "placeholder" to "Choose tools") {
        KozmosMultiSelect(emptyList(), {}, "", {}, views, label = "Tools", placeholder = "Choose tools")
    },
    TextPart("Listbox", "option" to "Overview", "option description" to "Summary and key signals", "trailing" to "12", "initials" to "AA") {
        KozmosListbox(views, listOf("overview"))
    },
    TextPart("Checkbox", "label" to "Show labels", "description" to "Names every room.") {
        KozmosCheckbox(true, {}, label = "Show labels", description = "Names every room.")
    },
    TextPart("Radio", "label" to "Shortest", "description" to "Uses stairs.") {
        KozmosRadioGroup { KozmosRadioGroupItem("a", "a", {}, label = "Shortest", description = "Uses stairs.") }
    },
    TextPart("Radio", "tile description" to "In daylight.") {
        KozmosRadioGroupItem("a", "a", {}, label = "Streets", description = "In daylight.", variant = KozmosRadioGroupItemVariant.Tile)
    },
    TextPart("Switch", "label" to "Airplane mode", "description" to "Turns off every radio.", "state" to "On") {
        KozmosSwitch(true, {}, label = "Airplane mode", description = "Turns off every radio.", showStateLabel = true)
    },
    TextPart("Slider", "value" to "50%") {
        KozmosSlider(50f, {}, valueRange = 0f..100f, showValue = true, label = "Volume", formatValue = { "${it.toInt()}%" })
    },
    TextPart("ColorPicker", "value" to "#135BEC", "channel label" to "Hue", "channel value" to "220") {
        KozmosColorPicker("#135BEC", {}, label = "Brand", defaultExpanded = true)
    },
    TextPart("DatePicker", "value" to "May 25, 2026") { KozmosDatePicker(may(25), {}, label = "Visit date", locale = US) },
    TextPart("TimePicker", "value" to "9:30 AM") { KozmosTimePicker(LocalTime.of(9, 30), {}, label = "Opens at", locale = US) },
    TextPart("TimePicker", "time" to "12:30 AM") {
        KozmosTimeList(kozmosTimeOptions(Duration.ofMinutes(30), null, null, kozmosTimeFormatter(US, false)), 0, "Opens at", Modifier) {}
    },
    TextPart("DateRangePicker", "label" to "Travel window", "date label" to "Start date", "value" to "May 21, 2026", "message" to "Choose two dates.") {
        // A range's dates are written as the app's language writes them, which is this machine's here.
        CompositionLocalProvider(LocalConfiguration provides Configuration(LocalConfiguration.current).apply { setLocale(US) }) {
            KozmosDateRangePicker(KozmosDateRangeValue(may(21), may(25)), {}, label = "Travel window", helperText = "Choose two dates.", locale = US)
        }
    },
    TextPart("Calendar", "month" to "May 2026", "weekday" to "Mon", "day" to "14") { KozmosCalendar(may(25), {}, locale = US, today = may(22)) },
    TextPart("FileUpload", "action" to "Tap to upload file", "file name" to "ground.pdf", "file size" to "240 KB") {
        CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) {
            KozmosFileUpload(label = "Attachment", multiple = true, defaultFiles = listOf(KozmosFileUploadFile(Uri.parse("content://a"), "ground.pdf", 245760))) {}
        }
    },
    TextPart("FileUpload", "button" to "Add logo") {
        CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) {
            KozmosFileUpload(variant = KozmosFileUploadVariant.Button, label = "Logo", browseLabel = "Add logo") {}
        }
    },
    TextPart("ChipInput", "chip" to "coffee", "message" to "Press Enter.") { KozmosChipInput(listOf("coffee"), {}, label = "Keywords", helperText = "Press Enter.") },
    TextPart("ChipInput", "placeholder" to "Add a keyword") { KozmosChipInput(emptyList(), {}, label = "Keywords", placeholder = "Add a keyword") }
)

private val content = listOf(
    TextPart("Alert", "title" to "Lift closed", "description" to "Until Friday.") {
        KozmosAlert { KozmosAlertContent { KozmosAlertTitle(title = "Lift closed"); KozmosAlertDescription(description = "Until Friday.") } }
    },
    TextPart("Notice", "summary" to "Results may be incomplete.", "detail" to "The north lift is closed.") {
        KozmosNotice("Results may be incomplete.", detail = "The north lift is closed.", defaultExpanded = true)
    },
    TextPart("Notice", "more" to "More") { KozmosNotice("Results may be incomplete.", detail = "The north lift is closed.", expandLabel = "More") },
    TextPart("EmptyState", "title" to "No places", "description" to "Try another word.", "list item" to "Check the level", "progress label" to "2 of 5 levels") {
        KozmosEmptyState(
            "No places", "Try another word.", list = listOf("Check the level"), listLabel = "What to try",
            progress = KozmosEmptyStateProgress(0.4f, "Import", "2 of 5 levels")
        )
    },
    TextPart("Accordion", "title" to "Where are the lifts?", "answer" to "By the entrance.") {
        KozmosAccordion {
            KozmosAccordionItem {
                KozmosAccordionTrigger("a", "a", {}, "Where are the lifts?")
                KozmosAccordionContent("a", "a") { Text("By the entrance.") }
            }
        }
    },
    TextPart("Accordion", "boxed label" to "Step 1/5", "boxed title" to "Building details") {
        KozmosAccordion(variant = KozmosAccordionVariant.Boxed) {
            KozmosAccordionItem { KozmosAccordionTrigger("a", null, {}, "Building details", label = "Step 1/5") }
        }
    },
    TextPart("Tabs", "label" to "Overview") { KozmosTabs { KozmosTabsList { KozmosTabsTrigger("o", "Overview", "o", {}) } } },
    TextPart("Breadcrumb", "item" to "Venues") { KozmosBreadcrumb(listOf("Venues", "Settings"), {}) },
    TextPart("Pagination", "page" to "2") { KozmosPaginationLink("2", isActive = true, onClick = {}) },
    TextPart("Navbar", "title" to "Kozmos") { KozmosNavbar(title = "Kozmos") },
    TextPart("NavigationItem", "label" to "Alerts", "count" to "3") {
        KozmosNavigationItem(label = "Alerts", content = KozmosNavigationItemContent.Badge, badge = { Text("3") })
    },
    TextPart("NavigationItem", "rail label" to "Alerts") {
        KozmosNavigationItem(label = "Alerts", placement = KozmosNavigationItemPlacement.Rail, content = KozmosNavigationItemContent.IconLabel, icon = { KozmosIcon("bell-01") })
    },
    TextPart("BottomNavigation", "label" to "Home") {
        KozmosBottomNavigation(listOf(KozmosBottomNavigationItem("Home", kozmosIconVector("home-line")!!, "h")), currentRoute = "h", onNavigate = {})
    },
    TextPart("PageHeader", "title" to "Settings", "description" to "Who can edit.") { KozmosPageHeader(title = "Settings", description = "Who can edit.") },
    TextPart("PageHeader", "title large" to "Settings") { KozmosPageHeader(title = "Settings", size = KozmosPageHeaderSize.Lg) },
    TextPart("Stepper", "number" to "2", "label" to "Search", "current label" to "Route") { KozmosStepper(listOf("Search", "Route", "Go"), 1) },
    TextPart("Timeline", "time" to "09:00", "title" to "Site created", "description" to "By the owner.") { Events(KozmosTimelineDensity.Default) },
    TextPart("Timeline", "compact title" to "Site created", "compact description" to "By the owner.") { Events(KozmosTimelineDensity.Compact) },
    TextPart("Table", "header" to "Name", "cell" to "Reception") {
        KozmosTable(header = { KozmosTableRow { KozmosTableHeaderCell("Name") } }) { KozmosTableRow { KozmosTableCell("Reception") } }
    },
    TextPart("DescriptionList", "label" to "Name", "value" to "Bean & Leaf") { KozmosDescriptionListItem(label = "Name", value = "Bean & Leaf") },
    TextPart("List", "row" to "Reception", "title" to "Draw a room", "description" to "Pan and zoom.", "meta" to "5 min", "running title" to "Publish") {
        KozmosList {
            KozmosListItem("Reception")
            KozmosListItem("Draw a room", description = "Pan and zoom.", meta = "5 min")
            KozmosListItem("Publish", leading = { KozmosListItemStatus(KozmosListItemStatusValue.Running) })
        }
    },
    TextPart("Tree", "name" to "Gate A12", "meta" to "Draft", "section" to "Structural", "section count" to "7") {
        Box(Modifier.height(240.dp)) {
            KozmosTree(
                listOf(KozmosTreeNode("s", "Structural", listOf(KozmosTreeNode("g", "Gate A12", meta = "Draft")), count = 7, section = true)),
                metaPlacement = KozmosTreeMetaPlacement.Below, initiallyExpandedIds = setOf("s")
            )
        }
    },
    TextPart("SettingsRow", "label" to "Live location", "description" to "Needs a licence.", "reason" to "Not in your plan.") {
        KozmosSettingsRow("Live location", description = "Needs a licence.", enabled = false, disabledReason = "Not in your plan.") { m, e -> KozmosSwitch(false, {}, m, e) }
    },
    TextPart("CodeBlock", "code" to "fid: 0f3c") { KozmosCodeBlock("fid: 0f3c", "YAML") },
    TextPart("Dialog", "title" to "Delete it?", "description" to "Its places go too.", "body" to "It holds 48 places.") {
        KozmosDialogPanel({}, KozmosDialogContent("Delete it?", "Its places go too.", "It holds 48 places."))
    },
    TextPart("Drawer", "title" to "Layers", "description" to "What to show.", "body" to "Nine are drawn.") {
        KozmosDrawer(open = true, onDismissRequest = {}, title = "Layers", description = "What to show.", bodyText = "Nine are drawn.", placement = KozmosDrawerPlacement.Inline) {}
    },
    TextPart("Popover", "title" to "Opening hours", "description" to "Until nine.") { KozmosPopover(true, {}, title = "Opening hours", description = "Until nine.") },
    TextPart("Menu", "label" to "My account", "item" to "Profile", "shortcut" to "⌘P") {
        Column { KozmosMenuItems(KozmosMenuContent("My account", listOf(KozmosMenuItem("Profile", shortcut = "⌘P"))), {}, {}) }
    },
    TextPart("Tooltip", "label" to "Add to library") { TooltipBubble("Add to library", KozmosTooltipSide.Top) },
    TextPart(
        "TourStep", "tour label" to "How it works · 2 of 5", "title" to "Open a site", "body" to "Each is listed here.",
        "progress" to "2 of 5", "instruction" to "Or select Next."
    ) {
        KozmosTourStep("Open a site", tourLabel = "How it works", step = 2, stepCount = 5, body = "Each is listed here.", instruction = "Or select Next.", onNext = {})
    },
    TextPart("Toast", "title" to "Location saved", "description" to "In your places.", "action" to "Undo") {
        KozmosToast(title = "Location saved", description = "In your places.", actionText = "Undo", onAction = {}, onDismiss = {})
    }
)

private val places = listOf(
    TextPart("CategoryTile", "label" to "Shops", "count" to "12") {
        KozmosCategoryTile(KozmosCategoryPresentation("a", "Shops", resultCount = 12), {}, icon = { KozmosIcon("shopping-bag-02") })
    },
    TextPart("CategoryField", "label" to "Coffee", "count" to "8") { KozmosCategoryField("Coffee", {}, count = 8) },
    TextPart("ClientAppBanner", "initial" to "N", "eyebrow" to "Get the app", "name" to "Northfield", "description" to "Live gate changes.") {
        KozmosClientAppBanner("Northfield", "Open", {}, promotionText = "Get the app", description = "Live gate changes.")
    },
    TextPart("FloorSelector", "level" to "1", "count" to "4") { KozmosFloorSelector(floors, "1", {}, showResultCounts = true) },
    TextPart("FloorSelector", "stepper level" to "1") { KozmosFloorSelector(floors, "1", {}, variant = KozmosFloorSelectorVariant.CompactStepper) },
    TextPart("FloorSelector", "marker" to "1") { KozmosFloorSelector(floors, "1", {}, variant = KozmosFloorSelectorVariant.Collapsible) },
    TextPart("FloorSelector", "list level" to "1") {
        KozmosFloorSwitcherColumn(floors, "1", null, "your level", { "$it" }, DpSize(48.dp, 48.dp), {})
    },
    TextPart("LanguageSwitcher", "language" to "English", "message" to "It did not change.") {
        KozmosLanguageSwitcher(listOf(KozmosLanguageOption("en", "English"), KozmosLanguageOption("tr", "Türkçe")), "en", {}, error = "It did not change.")
    },
    TextPart("LocationPin", "name" to "Harbour") { KozmosLocationPin(label = "1", number = 1, externalLabel = "Harbour", onClick = {}) },
    TextPart("MapAttribution", "credit" to "© Pointr", "linked credit" to "© OpenStreetMap") {
        Screen(700) {
            KozmosMapAttribution(listOf(KozmosMapAttributionCredit("a", "© Pointr"), KozmosMapAttributionCredit("b", "© OpenStreetMap", "https://example.com")))
        }
    },
    TextPart(
        "MapInfoPanel", "title" to "About this map", "introduction" to "Explore the venue.", "heading" to "Copyright", "question" to "Is it step-free?",
        "answer" to "By the north door.", "credit" to "© Example venue", "link" to "Privacy policy", "version" to "App version: 10.22.0"
    ) {
        KozmosMapInfoPanel(
            KozmosMapInfoContent(
                "About this map", "Explore the venue.", listOf(KozmosMapInfoFAQ("a", "Is it step-free?", "By the north door.")),
                listOf(KozmosMapInfoEntry("o", "© Example venue")), listOf(KozmosMapInfoEntry("p", "Privacy policy", "https://example.com")),
                listOf(KozmosMapInfoVersion("app", "App version", "10.22.0"))
            ),
            {}, Modifier.height(700.dp), expandedFAQ = "a", onExpandedFAQChange = {}
        )
    },
    TextPart("MapStatusPill", "words" to "Map updated") { KozmosMapStatusPill("Map updated") },
    TextPart("MetaStrip", "label" to "Distance", "value" to "210 m") { KozmosMetaStrip(listOf(KozmosMetaStripItem("Distance", "210 m", true))) },
    TextPart("POICard", "title" to "Harbour Coffee", "location" to "Main Mall", "description" to "By the ferry.") {
        KozmosPOICard("Harbour Coffee", category = "Main Mall", description = { Text("By the ferry.") })
    },
    TextPart("POIMediaGallery", "counter" to "1 of 2") {
        KozmosPOIMediaGallery(listOf(KozmosPOIMediaPresentation("1", "a", "A"), KozmosPOIMediaPresentation("2", "b", "B")), "Photos", { a, b -> "$a of $b" })
    },
    TextPart(
        "POIResultCard", "name" to "Harbour Coffee", "category" to "Food", "location" to "Level 1 · Main Mall", "description" to "The quietest.",
        "travel time" to "3 min", "status" to "Open", "service" to "Vegan", "tab" to "Featured"
    ) {
        KozmosPOIResultCard(
            cafe.copy(availability = KozmosPOIAvailability.Open, availabilityLabel = "Open", services = listOf(KozmosPOIServicePresentation("b", "Vegan", kind = KozmosPOIAttributeKind.Dietary))),
            KozmosPOIResultPresentation("coffee", 1, travelEstimate = walk, summary = "The quietest.", featured = true), {}
        )
    },
    TextPart("POIResultCard", "reason" to "Closed until March") {
        KozmosPOIResultCard(cafe, KozmosPOIResultPresentation("coffee", 1, available = false, unavailableReason = "Closed until March"), {})
    },
    TextPart("POIResultGroup", "show more" to "Show 1 more") {
        val list = listOf("a", "b").map { KozmosPOIResultListItem(cafe.copy(id = it), KozmosPOIResultPresentation(it, 1)) }
        KozmosPOIResultGroup(list, {}, label = "Harbour Coffee, 2 results")
    },
    TextPart("SaveLocationCard", "title" to "Mark My Car", "detail" to "Level 2, Row C") {
        KozmosSaveLocationCard(description = "Level 2, Row C", onSaveToggle = {})
    },
    TextPart(
        "POIDetailPanel", "name" to "Harbour Coffee", "location" to "Level 1 · Main Mall", "status" to "Open now", "main action" to "Go",
        "main action detail" to "3 min · 210 m", "action" to "Share", "message" to "Link copied", "description" to "Roasted on the quay.",
        "read more" to "Read more", "heading" to "Getting there", "chip" to "Bus stop", "fact value" to "4.7 / 5",
        "fact detail" to "32 reviews", "price" to "$$$$", "hours" to "Open until 21:00"
    ) {
        KozmosPOIDetailPanel(
            cafe.copy(actions = listOf(KozmosPOIAction.Navigate, KozmosPOIAction.Share), availability = KozmosPOIAvailability.Open, availabilityLabel = "Open now"),
            mapOf(KozmosPOIAction.Navigate to "Go", KozmosPOIAction.Share to "Share"), { _, _ -> },
            actionStates = mapOf(KozmosPOIAction.Share to KozmosPOIActionState(message = "Link copied")),
            details = KozmosPOIDetailsPresentation(
                travelEstimate = walk,
                summary = listOf(
                    KozmosPOIDetailSummary("r", KozmosPOIDetailSummaryKind.Rating, "Rating", "4.7 / 5", "32 reviews"),
                    KozmosPOIDetailSummary("p", KozmosPOIDetailSummaryKind.Price, "Price", "Moderate", priceLevel = 3)
                ),
                groups = listOf(KozmosPOIDetailAttributeGroup("access", "Getting there", listOf(KozmosPOIServicePresentation("bus", "Bus stop")))),
                openingHours = KozmosPOIOpeningHoursPresentation("Opening hours", "Open until 21:00", listOf(KozmosPOIOpeningHoursRow("mon", "Monday", "08:00-21:00")), null),
                description = KozmosPOIDetailDescription("Roasted on the quay.", "Roasted on the quay since 1998.")
            )
        )
    }
)

private val routes = listOf(
    TextPart(
        "ArrivalPanel", "title" to "You've arrived", "destination" to "Gate 12", "location" to "Terminal 2", "message" to "Boarding starts.",
        "fact label" to "Journey time", "fact value" to "6 min"
    ) { KozmosArrivalPanel("Gate 12", {}, locationText = "Terminal 2", message = "Boarding starts.", actualDurationText = "6 min", actualDistanceText = "420 m") },
    TextPart("DirectionStep", "instruction" to "Turn left", "secondary words" to " then keep right", "distance" to "40 m") {
        KozmosDirectionStep(
            KozmosDirectionKind.Left,
            listOf(KozmosInstructionPart("Turn left"), KozmosInstructionPart(" then keep right", KozmosInstructionPartRole.Secondary)), distance = "40 m"
        )
    },
    TextPart("FeedbackCard", "title" to "Rate your experience", "question" to "How was your navigation today?") { KozmosFeedbackCard() },
    TextPart(
        "Itinerary", "caption" to "FROM", "origin" to "Main entrance", "destination" to "Gate 12", "step" to "Go straight on",
        "current step" to "Take the lift", "distance" to "40 m"
    ) { KozmosItinerary("Main entrance", steps, "Gate 12") },
    TextPart("ManoeuvreCard", "instruction" to "Turn right", "detail" to "40 m") { Box(Modifier.width(402.dp)) { Turn() } },
    TextPart("ManoeuvreCard", "compact instruction" to "Turn right", "compact detail" to "40 m") { Box(Modifier.width(320.dp)) { Turn() } },
    TextPart("RouteLocationField", "label" to "From", "place" to "Gate 12", "place description" to "Terminal 2", "action" to "Change") {
        Place(location = gate, onEdit = {})
    },
    TextPart("RouteLocationField", "query" to "gate", "message" to "Locations are unavailable") { Place(query = "gate", status = KozmosRouteLocationStatus.Error) },
    TextPart("RouteLocationField", "option" to "Gate 12", "option description" to "Terminal 2") { KozmosListbox(listOf(gate), emptyList(), embedded = true) },
    TextPart("RouteOptionCard", "label" to "Quickest", "duration" to "6 min", "distance" to "420 m", "warning" to "The lift is closed") {
        KozmosRouteOptionCard(route("The lift is closed"), {})
    },
    TextPart("RoutePreviewPanel", "caption" to "TO", "destination" to "Gate 12", "options count" to "2 routes", "alert" to "The lift is closed") {
        Box(Modifier.height(460.dp)) {
            KozmosRoutePreviewPanel("Gate 12", listOf(route(), route().copy(id = "s", selected = false)), KozmosRouteReadiness.Ready, "Back", "Start", {}, {}, {}, optionsCountLabel = "2 routes", alert = { Text("The lift is closed") })
        }
    },
    TextPart("RoutePreviewPanel", "status" to "Finding routes") {
        Box(Modifier.height(460.dp)) {
            KozmosRoutePreviewPanel("Gate 12", emptyList(), KozmosRouteReadiness.Calculating, "Back", "Start", {}, {}, {}, statusContent = { Text("Finding routes") })
        }
    },
    TextPart("RouteSetupPanel", "title" to "Set up a route", "description" to "Choose where you start.") {
        KozmosRouteSetupPanel(true, {}, {}, description = "Choose where you start.") {}
    },
    TextPart("RouteSummary", "time" to "6 min", "distance" to "420 m", "start" to "Start navigation") {
        KozmosRouteSummary("6 min", "420 m", {}, state = KozmosRouteSummaryState.Preview, onStartNavigation = {})
    },
    TextPart(
        "RouteSummary", "destination" to "Gate 12", "location" to "Terminal 2", "destination status" to "Available", "duration" to "6 min",
        "distance and arrival" to "14:06"
    ) {
        KozmosRouteSummary(
            "Gate 12", durationText = "6 min", distanceText = "420 m", onEndRoute = {}, presentation = null, locationText = "Terminal 2",
            destinationStatus = KozmosLiveStatusPresentation(KozmosLiveStatusState.Available, "Available"), arrivalText = "14:06"
        )
    },
    TextPart("RoutingInputGroup", "point" to "Main entrance") {
        KozmosRoutingInputGroup(listOf(KozmosRoutePoint("a", "Main entrance"), KozmosRoutePoint("b", "Gate 12")), { _, _ -> })
    },
    TextPart("WayfindingCard", "title" to "Plan a route", "place" to "Main entrance") {
        KozmosWayfindingCard(title = "Plan a route") { KozmosWayfindingInputRow("Main entrance", {}, "Gate 12", {}, {}) }
    },
    TextPart("AICompanionPanel", "title" to "Harbour guide") { Box(Modifier.height(420.dp)) { KozmosAICompanionPanel(title = "Harbour guide") {} } },
    TextPart("AIInputBar", "words" to "Where is it?") { KozmosAIInputBar("Where is it?", {}, {}) },
    TextPart("AIMessage", "words" to "On Level 1.") { KozmosAIMessage("On Level 1.") },
    TextPart("UserMessage", "words" to "Where is it?") { KozmosUserMessage("Where is it?") }
)

/** Every part of the table, drawn. */
internal val textTableParts: List<TextPart> = basics + forms + content + places + routes

@Composable
private fun Events(density: KozmosTimelineDensity) = KozmosTimeline(density = density) {
    KozmosTimelineItem(isLast = true) {
        KozmosTimelineTime("09:00")
        KozmosTimelineTitle("Site created")
        KozmosTimelineDescription("By the owner.")
    }
}

@Composable
private fun Turn() = KozmosManoeuvreCard(KozmosDirectionKind.Right, "Turn right", false, {}, detail = "40 m") {}

@Composable
private fun Place(
    location: KozmosListboxOption? = null,
    query: String = "",
    status: KozmosRouteLocationStatus = KozmosRouteLocationStatus.Idle,
    onEdit: (() -> Unit)? = null
) = KozmosRouteLocationField("From", location, query, emptyList(), {}, {}, {}, status = status, onEdit = onEdit)
