package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.accordion.KozmosAccordion
import com.kozmos.components.accordion.KozmosAccordionContent
import com.kozmos.components.accordion.KozmosAccordionItem
import com.kozmos.components.accordion.KozmosAccordionTrigger
import com.kozmos.components.alert.KozmosAlert
import com.kozmos.components.alert.KozmosAlertContent
import com.kozmos.components.alert.KozmosAlertDescription
import com.kozmos.components.alert.KozmosAlertIcon
import com.kozmos.components.alert.KozmosAlertTitle
import com.kozmos.components.bottomnavigation.KozmosBottomNavigation
import com.kozmos.components.bottomnavigation.KozmosBottomNavigationItem
import com.kozmos.components.bottomsheet.KozmosBottomSheet
import com.kozmos.components.breadcrumb.KozmosBreadcrumb
import com.kozmos.components.descriptionlist.KozmosDescriptionList
import com.kozmos.components.descriptionlist.KozmosDescriptionListItem
import com.kozmos.components.descriptionlist.KozmosDescriptionListLayout
import com.kozmos.components.dialog.KozmosDialog
import com.kozmos.components.drawer.KozmosDrawer
import com.kozmos.components.drawer.KozmosDrawerContent
import com.kozmos.components.drawer.KozmosDrawerSide
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.languageswitcher.KozmosLanguageOption
import com.kozmos.components.languageswitcher.KozmosLanguageSwitcher
import com.kozmos.components.list.KozmosList
import com.kozmos.components.list.KozmosListItem
import com.kozmos.components.menu.KozmosMenu
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuContentType
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.notice.KozmosNotice
import com.kozmos.components.pagination.KozmosPagination
import com.kozmos.components.pagination.KozmosPaginationLink
import com.kozmos.components.pagination.KozmosPaginationNext
import com.kozmos.components.pagination.KozmosPaginationPrevious
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectItem
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.splitbutton.KozmosSplitButton
import com.kozmos.components.splitbutton.KozmosSplitContextMenuItem
import com.kozmos.components.tabs.KozmosTabs
import com.kozmos.components.tabs.KozmosTabsList
import com.kozmos.components.tabs.KozmosTabsTrigger
import com.kozmos.components.timeline.KozmosTimeline
import com.kozmos.components.timeline.KozmosTimelineDescription
import com.kozmos.components.timeline.KozmosTimelineItem
import com.kozmos.components.timeline.KozmosTimelineTime
import com.kozmos.components.timeline.KozmosTimelineTitle
import com.kozmos.components.tree.KozmosTree
import com.kozmos.components.tree.KozmosTreeNode
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The lists, the notices, the ways about and what opens over a page at twice
 * the reader's text size, in light and dark, left to right and right to left:
 * no word is cut, none runs into another or off the screen, and each can be
 * read on what is behind it. Read in the windows they open.
 */
class KozmosListsLargestTextTest {
    private val frames = KeptFrames()

    /** 360 by 640, the smallest phone in use. */
    @get:Rule val paparazzi = Paparazzi(deviceConfig = DeviceConfig.NEXUS_5.copy(screenHeight = 1920, fontScale = 2f), snapshotHandler = frames.handler, supportsRtl = true)

    private class Part(val name: String, val words: List<String>, val open: LiveSemantics.() -> Unit = {}, val draw: @Composable () -> Unit)

    private val lists = listOf(
        Part("List", listOf("Reception", "Atrium Café", "Open until six", "5 min", "Gate A12")) {
            KozmosList {
                KozmosListItem("Reception")
                KozmosListItem("Atrium Café", description = "Open until six", meta = "5 min", trailing = { Box(Modifier.size(48.dp)) })
                KozmosListItem("Gate A12", selected = true)
            }
        },
        Part("Tree", listOf("Ground floor", "12", "Gate A12", "Level 1", "Draft")) {
            Box(Modifier.height(400.dp)) {
                KozmosTree(listOf(KozmosTreeNode("g", "Ground floor", listOf(KozmosTreeNode("a", "Gate A12")), count = 12), KozmosTreeNode("l", "Level 1", meta = "Draft")), initiallyExpandedIds = setOf("g"), selectedIds = setOf("a"))
            }
        },
        Part("DescriptionList", listOf("Id", "f-1042", "Level", "Second floor")) {
            KozmosDescriptionList(layout = KozmosDescriptionListLayout.Row) {
                KozmosDescriptionListItem("Id", "f-1042", action = { Box(Modifier.size(48.dp)) })
                KozmosDescriptionListItem("Level", "Second floor")
            }
        },
        Part("Accordion", listOf("Where are the lifts?", "Beside the north entrance")) {
            KozmosAccordion { KozmosAccordionItem { KozmosAccordionTrigger("a", "a", {}, "Where are the lifts?"); KozmosAccordionContent("a", "a") { Text("Beside the north entrance") } } }
        },
        Part("Timeline", listOf("09:00", "Site created", "Boston Logan Airport was added")) {
            KozmosTimeline { KozmosTimelineItem(isLast = true) { KozmosTimelineTime("09:00"); KozmosTimelineTitle("Site created"); KozmosTimelineDescription("Boston Logan Airport was added") } }
        },
        Part("Alert", listOf("Two floors are shown", "Choose one to see its places")) {
            KozmosAlert { KozmosAlertIcon(); KozmosAlertContent { KozmosAlertTitle("Two floors are shown"); KozmosAlertDescription("Choose one to see its places") } }
        },
        Part("Notice", listOf("Step-free routes only", "Lifts and ramps are used in place of stairs")) {
            KozmosNotice("Step-free routes only", detail = "Lifts and ramps are used in place of stairs", defaultExpanded = true, onDismiss = {})
        },
        Part("Tabs", listOf("Map", "Directions", "Saved places")) {
            KozmosTabs { KozmosTabsList { listOf("Map", "Directions", "Saved places").forEach { KozmosTabsTrigger(it, it, "Map", {}) } } }
        },
        Part("Breadcrumb", listOf("Boston Logan Airport", "Terminal B", "Level 2 Departures")) { KozmosBreadcrumb(listOf("Boston Logan Airport", "Terminal B", "Level 2 Departures"), {}) },
        Part("Pagination", listOf("Previous", "4", "5", "6", "Next")) {
            KozmosPagination { KozmosPaginationPrevious({}); listOf("4", "5", "6").forEach { KozmosPaginationLink(it, isActive = it == "5", onClick = {}) }; KozmosPaginationNext({}) }
        },
        Part("BottomNavigation", listOf("Map", "Saved", "You")) {
            Box(Modifier.fillMaxSize(), Alignment.BottomCenter) {
                KozmosBottomNavigation(listOf("Map" to KozmosPointrIcons.MarkerPin01, "Saved" to KozmosPointrIcons.Star01, "You" to KozmosPointrIcons.Settings01).map { KozmosBottomNavigationItem(it.first, it.second, it.first) }, "Map", {})
            }
        }
    )

    @OptIn(ExperimentalMaterial3Api::class)
    private val overlays = listOf(
        Part("Menu", listOf("My account", "Profile", Shortcut, "Help centre")) {
            Box(Modifier.size(100.dp, 44.dp)) { KozmosMenu(true, {}, KozmosMenuContent("My account", listOf(KozmosMenuItem("Profile", shortcut = Shortcut), KozmosMenuItem("Help centre", external = true)))) }
        },
        Part("Menu that ticks", listOf("Labels", "Places and their icons")) {
            Box(Modifier.size(100.dp, 44.dp)) { KozmosMenu(true, {}, KozmosMenuContent(null, listOf(KozmosMenuItem("Labels", checked = true), KozmosMenuItem("Places and their icons")), KozmosMenuContentType.Checkbox)) }
        },
        Part("SplitButton", listOf("Publish", "Save draft", "Archive it"), open = { read().named("More options").click!!() }) {
            KozmosSplitButton("Publish", {}, listOf(KozmosSplitContextMenuItem("Save draft") {}, KozmosSplitContextMenuItem("Archive it") {}))
        },
        Part("Select", listOf("Kind of place", "Cafés and restaurants", "1,234", "Restrooms", "96")) {
            KozmosSelect(true, {}, { KozmosSelectTrigger(null, "Kind of place") }) {
                KozmosSelectItem("c", "Cafés and restaurants", {}, {}, count = 1234, selected = false)
                KozmosSelectItem("r", "Restrooms", {}, {}, count = 96, selected = true)
            }
        },
        Part("LanguageSwitcher", listOf("English (UK)", "Português (Brasil)"), open = { read().named("Language, Choose language").click!!() }) {
            KozmosLanguageSwitcher(listOf(KozmosLanguageOption("en-GB", "English (UK)"), KozmosLanguageOption("pt-BR", "Português (Brasil)")), "", {})
        },
        Part("BottomSheet", listOf("Location details", "Reception is on the ground floor")) {
            KozmosBottomSheet({}) { Text("Location details", Modifier.padding(16.dp)); Text("Reception is on the ground floor", Modifier.padding(16.dp)) }
        },
        Part("Dialog", listOf("Delete this map?", "Its pins and its levels go with it", "Keep it", "Delete it and its 14 pins")) {
            KozmosDialog({}, "Delete this map?", description = "Its pins and its levels go with it", primaryActionText = "Delete it and its 14 pins", secondaryActionText = "Keep it", onPrimaryAction = {}, onSecondaryAction = {})
        },
        Part("Drawer", listOf("Map layers", "Choose what the map shows")) {
            KozmosDrawer(true, {}, KozmosDrawerContent("Map layers", "Choose what the map shows", side = KozmosDrawerSide.Right))
        }
    )

    @Test fun aListsWordsAreWholeAtTwiceTheTextSize() = lists.forEach(::held)

    @Test fun whatOpensOverAPageIsWholeAtTwiceTheTextSize() = overlays.forEach(::held)

    private fun held(part: Part) {
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            val way = "${part.name}, dark $dark, right to left $rtl"
            val drawn = paparazzi.drawOverlay(frames, dark, rtl, roles = emptyMap(), open = part.open, content = part.draw)
            val texts = part.words.associateWith { words -> checkNotNull(drawn.wordsOf(words)) { "$way: \"$words\" is not there" } }
            assertEquals("$way: words cut", emptyList<String>(), texts.filterValues { (_, node) -> node.textLayout!!.hasVisualOverflow }.keys.toList())
            assertTrue("$way: not at twice the size: ${texts.values.map { it.second.textLayout!!.layoutInput.density.fontScale }}", texts.values.all { it.second.textLayout!!.layoutInput.density.fontScale == 2f })
            val boxes = texts.mapValues { it.value.first }
            // The window's own edges are 16 past the page's room.
            assertEquals("$way: words off the screen", emptyList<String>(), boxes.filterValues { !part.scrolls && (it.left < -16.5f || it.right > 344.5f) }.keys.toList())
            val pairs = boxes.entries.toList().let { all -> all.flatMapIndexed { i, a -> all.drop(i + 1).map { a to it } } }
            assertEquals("$way: words on one another", emptyList<String>(), pairs.filter { (a, b) -> a.value.deflate(1f).overlaps(b.value.deflate(1f)) }.map { "${it.first.key} and ${it.second.key}" })
            val faint = boxes.filterValues { it.left > -16f && it.right < 344f }.mapValues { (_, box) -> contrast(drawn.drawing, box) }
                .filter { (words, contrast) -> contrast < if (words == Shortcut) 3.9f else 4.5f }
            assertEquals("$way: words too faint", emptyMap<String, Float>(), faint)
        }
    }

    /** Tabs that do not fit keep their words whole and scroll. */
    private val Part.scrolls get() = name == "Tabs"

    private fun contrast(drawing: com.kozmos.components.PartDrawing, box: Rect): Float {
        val ground = drawing.commonest(box)
        val (a, b) = listOf(ground, drawing.farthest(box, ground)).map { Color(it).luminance() + 0.05f }
        return maxOf(a, b) / minOf(a, b)
    }
}

/** The keys that pick a menu's row, beside the words that say what it does: at half their strength, as the web's. */
private const val Shortcut = "Ctrl K"
