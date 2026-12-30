package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.bottomnavigation.KozmosBottomNavigation
import com.kozmos.components.bottomnavigation.KozmosBottomNavigationItem
import com.kozmos.components.bottomsheet.KozmosBottomSheet
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.contextmenu.KozmosContextMenuArea
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.languageswitcher.KozmosLanguageOption
import com.kozmos.components.languageswitcher.KozmosLanguageSwitcher
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.menu.KozmosMenu
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuContentType
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectItem
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.select.KozmosSelectTriggerVariant
import com.kozmos.components.splitbutton.KozmosSplitButton
import com.kozmos.components.splitbutton.KozmosSplitContextMenuItem
import com.kozmos.components.splitbutton.KozmosSplitContextMenuSeparator
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs

/**
 * Decision 307: Android's menu, a select's list, its sheet and its bottom bar
 * look as Kozmos's do on the web and in Figma, and keep the platform's behaviour. Each is read
 * in the window it opens, in light, in dark and right to left.
 */
class KozmosOverlayLooksTest {
    private val frames = KeptFrames()

    /** A window 360 by 480: a frame is made 1000 tall at most, so a taller one is read more coarsely. */
    @get:Rule val paparazzi = Paparazzi(deviceConfig = DeviceConfig.NEXUS_5.copy(screenHeight = 1440), snapshotHandler = frames.handler, supportsRtl = true)

    private val subtle = "semantics-border-subtle"
    private val ink = "primitives-colors-foreground-0"
    private val background = "primitives-colors-background-0"

    private fun each(content: @Composable () -> Unit, open: LiveSemantics.() -> Unit = {}, themes: List<Boolean> = listOf(false, true), read: ListDrawing.(String) -> Unit) {
        for (dark in themes) for (rtl in listOf(false, true)) {
            val roles = paparazzi.rolesDrawn(frames, dark)
            paparazzi.drawOverlay(frames, dark, rtl, roles = roles, open = open, content = content)
                .read((if (dark) "dark" else "light") + if (rtl) ", right to left" else "")
        }
    }

    private fun ListDrawing.isRole(what: String, got: Int, role: String) =
        assertTrue("$what is ${DrawnPixels.hex(got)}, not ${DrawnPixels.hex(role(role))}, $role", DrawnPixels.matches(got, role(role), 4))

    private fun ListDrawing.inked(what: String, words: String, role: String = ink) =
        words(words).let { isRole(what, drawing.farthest(it, drawing.commonest(it)), role) }

    /** Under the button at the page's top start, as KozmosMenu is written in an app. */
    @Composable private fun Opened(content: KozmosMenuContent) = Box(Modifier.padding(top = 40.dp).size(100.dp, 44.dp).testTag("button")) {
        KozmosMenu(true, {}, content, Modifier.testTag("menu"))
    }

    @Test fun aMenuIsKozmossPanel() = each({
        Opened(KozmosMenuContent("My account", listOf(KozmosMenuItem("Profile", shortcut = "P"), KozmosMenuItem("Billing"), KozmosMenuItem("Help centre", external = true))))
    }) { way ->
        val menu = tagged("menu")!!
        val button = tagged("button")!!
        assertEquals("$way: under its button", 4f, menu.top - button.bottom, 0.6f)
        assertEquals("$way: from its button's start", 0f, along(menu).first, 0.6f)
        assertEquals("$way: its corner", 16f, drawing.radius(menu, atTheRight = false)!!, 2.4f)
        isRole("$way: its line", drawing.ink(Rect(menu.left, menu.center.y - 6f, menu.left + 1f, menu.center.y + 6f), role(subtle)), subtle)
        isRole("$way: its fill", drawing.commonest(menu.deflate(4f)), background)

        fun startOf(words: String) = along(words(words)).first
        assertEquals("$way: every row's words 12 and 8 inside its line", listOf(21f, 21f, 21f, 21f), listOf("My account", "Profile", "Billing", "Help centre").map { startOf(it).round() })
        assertEquals("$way: its label's weight", 600, wordsOf("My account")!!.second.textLayout!!.layoutInput.style.fontWeight?.weight)
        for (words in listOf("My account", "Profile", "Billing")) inked("$way: $words", words)
        assertNull("$way: its label takes a press", node { "My account" in it.texts && it.click != null })
        assertEquals("$way: its rows' height", listOf(48f, 48f, 48f), nodes { it.click != null }.map { it.height.round() })

        // The line under the label, 4 past the rows' ends, 4 over and under it.
        val line = checkNotNull(drawnIn(Rect(menu.left + 3f, words("My account").bottom, menu.right - 3f, words("Profile").top), subtle)) { "$way: no line under the label" }
        assertEquals("$way: the line's ends", listOf(9f, 9f), listOf(line.left - menu.left, menu.right - line.right).map { it.round() })
        assertEquals("$way: the line under the label", 10f, line.top - words("My account").bottom, 0.8f)
        assertTrue("$way: the line's thickness, ${line.height}", line.height < 1.6f)

        // The widest row's icon is 8 after its words, and 8 from the row's end.
        val row = node { "Help centre" in it.texts && it.click != null }!!
        val words = words("Help centre")
        assertEquals("$way: the panel is as wide as its widest row", 8f + words.width + 8f + 16f + 8f, row.width, 1f)
        assertEquals("$way: the panel round it", row.width + 26f, menu.width, 0.6f)
    }

    /** A tick and a dot stand in the 32 before the words, and a menu of one short word is 128 wide. */
    @Test fun aMenuThatTicksKeepsRoomForItsMark() = each({
        Opened(KozmosMenuContent(null, listOf(KozmosMenuItem("A", checked = true), KozmosMenuItem("B")), KozmosMenuContentType.Checkbox))
    }) { way ->
        val menu = tagged("menu")!!
        assertEquals("$way: its width", 128f, menu.width, 0.6f)
        assertEquals("$way: its words' start", listOf(45f, 45f), listOf("A", "B").map { along(words(it)).first.round() })
        val row = node { "A" in it.texts && it.click != null }!!
        val words = words("A")
        val tick = checkNotNull(drawnIn(if (rtl) Rect(words.right + 1f, row.top + 4f, row.right, row.bottom - 4f) else Rect(row.left, row.top + 4f, words.left - 1f, row.bottom - 4f))) { "$way: no tick" }
        assertEquals("$way: the tick's middle", 28f, start(tick.center.x), 1f)
        assertEquals("$way: the tick is level with its word", words.center.y, tick.center.y, 1.2f)
        isRole("$way: the tick", drawing.farthest(tick, role(background)), ink)
    }

    /** A split button's menu is the same one, from the end of the half that opens it. */
    @Test fun aSplitButtonsMenuIsTheSameOne() = each({
        val star: @Composable () -> Unit = { Icon(KozmosPointrIcons.Star01, contentDescription = null) }
        val items = listOf(KozmosSplitContextMenuItem("Save draft", star) {}, KozmosSplitContextMenuSeparator, KozmosSplitContextMenuItem("Archive", star, enabled = false) {})
        KozmosSplitButton("Publish the whole map", {}, items)
    }, open = { read().named("More options").click!!() }) { way ->
        val half = node { it.description == "More options" && it.click != null }!!
        val (save, archive) = listOf("Save draft", "Archive").map { word -> node { word in it.texts && it.click != null }!! }
        // The panel is 1 and 12 round its rows.
        assertEquals("$way: under its half", 4f, save.top - 13f - half.bottom, 0.8f)
        assertEquals("$way: it ends where its half does", along(half).second, along(save).second + 13f, 0.8f)
        // The icon's 16 and 8 between the row's 8 and its words.
        assertEquals("$way: its words' start", listOf(32f, 32f), listOf(save to "Save draft", archive to "Archive").map { (row, words) -> (along(words(words)).first - along(row).first).round() })
        inked("$way: its words", "Save draft")
        inked("$way: one that takes no press", "Archive", "semantics-disabled-foreground")
        val line = checkNotNull(drawnIn(Rect(save.left - 6f, save.bottom, save.right + 6f, archive.top), subtle)) { "$way: no line between them" }
        assertEquals("$way: the line's ends", listOf(4f, 4f), listOf(save.left - line.left, line.right - save.right).map { it.round() })
        assertEquals("$way: from row to row", 9f, archive.top - save.bottom, 0.6f)
    }

    /** The rows of an open list that say [words], and the panel 12 round them. */
    private fun ListDrawing.options(vararg words: String): Pair<List<Rect>, Rect> {
        val rows = words.map { word -> checkNotNull(node { word in it.texts && it.click != null && it.role == null }) { "no row \"$word\"" } }
        return rows to Rect(rows.minOf { it.left }, rows.minOf { it.top }, rows.maxOf { it.right }, rows.maxOf { it.bottom }).inflate(12f)
    }

    /** What every list of options is: the panel Combobox opens, 4 under its [trigger], and from its start unless it needs the [whole] window. */
    private fun ListDrawing.isAnOptionsPanel(way: String, rows: List<Rect>, panel: Rect, trigger: Rect, whole: Boolean = false) {
        assertEquals("$way: its rows' height", rows.map { 44f }, rows.map { it.height.round() })
        assertEquals("$way: between its rows", rows.drop(1).map { 2f }, rows.zipWithNext { a, b -> (b.top - a.bottom).round() })
        assertEquals("$way: under its trigger", 4f, panel.top - trigger.bottom, 0.6f)
        if (!whole) assertEquals("$way: from its trigger's start", along(trigger).first, along(panel).first, 0.6f)
        assertEquals("$way: its corner", 16f, drawing.radius(panel, atTheRight = false)!!, 2.4f)
        isRole("$way: its line", drawing.ink(Rect(panel.left, panel.center.y - 6f, panel.left + 1f, panel.center.y + 6f), role(subtle)), subtle)
        isRole("$way: its fill", drawing.at(panel.center.x, panel.top + 6f), background)
    }

    /** A check of theme/600 in the 16 before a row's last 12, where the row is chosen, and nothing there where it is not. */
    private fun ListDrawing.isChecked(way: String, row: Rect, chosen: Boolean) {
        val fill = if (chosen) "primitives-colors-background-100" else background
        isRole("$way: its fill", drawing.at(row.center.x, row.top + 3f), fill)
        val place = if (rtl) Rect(row.left + 11f, row.top + 6f, row.left + 29f, row.bottom - 6f) else Rect(row.right - 29f, row.top + 6f, row.right - 11f, row.bottom - 6f)
        val check = drawnIn(place, role(fill))
        if (!chosen) return assertNull("$way: something is drawn in the check's place", check)
        assertEquals("$way: the check's middle", 20f, along(row).second - start(checkNotNull(check) { "$way: no check" }.center.x), 1f)
        assertEquals("$way: the check is level with its row", row.center.y, check.center.y, 1f)
        isRole("$way: the check", drawing.farthest(check, role(fill)), "primitives-colors-theme-600")
    }

    /** Material's menu was square, had no line, ticked nothing and touched its trigger. */
    @OptIn(ExperimentalMaterial3Api::class)
    @Test fun aSelectsListIsTheOptionsPanel() = each({
        Box(Modifier.padding(top = 40.dp).width(240.dp)) {
            KozmosSelect(true, {}, { KozmosSelectTrigger(null, "Kind", Modifier.testTag("trigger")) }) {
                for ((kind, count) in listOf("Cafés" to 128, "Restrooms" to 96, "Shops" to 1234)) KozmosSelectItem(kind, kind, {}, {}, count = count, selected = kind == "Restrooms")
            }
        }
    }) { way ->
        val trigger = tagged("trigger")!!
        val (rows, panel) = options("Cafés", "Restrooms", "Shops")
        isAnOptionsPanel(way, rows, panel, trigger)
        assertEquals("$way: as wide as its trigger", trigger.width, panel.width, 0.6f)
        for ((i, words) in listOf("Cafés", "Restrooms", "Shops").withIndex()) {
            assertEquals("$way: $words is 12 in its row", 12f, along(words(words)).first - along(rows[i]).first, 0.6f)
            val style = wordsOf(words)!!.second.textLayout!!.layoutInput.style
            assertEquals("$way: $words' size and weight", 14f to 400, style.fontSize.value to (style.fontWeight?.weight ?: 400))
            inked("$way: $words", words)
            isChecked("$way: $words", rows[i], chosen = i == 1)
        }
        // The check's place is kept on every row, so the counts are one column, 8 before it.
        val pills = listOf("128", "96", "1,234").mapIndexed { i, count -> words(count).let { drawnIn(Rect(it.left - 8f, rows[i].center.y - 2f, it.right + 8f, rows[i].center.y + 2f), drawing.at(rows[i].center.x, rows[i].top + 3f))!! } }
        assertEquals("$way: the counts' ends", listOf(36f, 36f, 36f), pills.mapIndexed { i, pill -> (along(rows[i]).second - along(pill).second).round() })
        assertEquals("$way: a row's corner", 4f, drawing.radius(rows[1], atTheRight = false)!!, 1.2f)
    }

    /** At least 128 and its trigger's width, as wide as its longest row, and never past the window: there its words take another line. */
    @OptIn(ExperimentalMaterial3Api::class)
    @Test fun aSelectsListIsAsWideAsItsRowsAndStaysInTheWindow() {
        fun list(vararg names: String, read: ListDrawing.(String, Rect, Rect) -> Unit) = each({
            Box(Modifier.padding(top = 40.dp)) {
                KozmosSelect(true, {}, { KozmosSelectTrigger("L", "Level", Modifier.testTag("trigger"), variant = KozmosSelectTriggerVariant.Ghost) }) {
                    names.forEach { KozmosSelectItem(it, it, {}, {}) }
                }
            }
        }) { way -> options(*names).let { (rows, panel) -> isAnOptionsPanel(way, rows.filter { it.height < 50f }, panel, tagged("trigger")!!, whole = panel.width > 327f); read(way, rows.last(), panel) } }

        list("L1", "L2") { way, _, panel ->
            assertTrue("$way: the trigger is narrow", tagged("trigger")!!.width < 100f)
            assertEquals("$way: a list of short words", 128f, panel.width, 0.6f)
        }
        list("L1", "Baggage reclaim and customs") { way, row, panel ->
            val words = words("Baggage reclaim and customs")
            assertEquals("$way: on one line", 20f, words.height, 0.6f)
            assertEquals("$way: its row is its words, the check's place and what is round them", 12f + words.width + 8f + 16f + 12f, row.width, 1f)
            assertEquals("$way: the panel", row.width + 24f, panel.width, 0.6f)
        }
        val long = "The covered walkway between the two terminals and the car park"
        list("L1", long) { way, _, panel ->
            assertEquals("$way: 16 clear of the window's sides", 0f to 328f, panel.left.round() to panel.right.round())
            assertEquals("$way: its words' lines", 2, wordsOf(long)!!.second.textLayout!!.lineCount)
            assertTrue("$way: its words are cut", !wordsOf(long)!!.second.textLayout!!.hasVisualOverflow)
        }
    }

    /**
     * 16 clear of the window's sides, whatever opens it: long words take another
     * line there, and one that opens nearer an edge comes in from it, on the side
     * it was opened. The page is the window less 16 each side, so its edges are the panel's.
     */
    @OptIn(ExperimentalMaterial3Api::class)
    @Test fun aPanelIsSixteenClearOfTheWindowsSides() {
        val wrong = mutableListOf<String>()
        fun sides(what: String, start: Float?, end: Float?, open: LiveSemantics.() -> Unit = {}, content: @Composable () -> Unit, panel: ListDrawing.() -> Rect) = each(content, open, listOf(false)) { way ->
            val (from, to) = along(panel())
            if (start != null && abs(from - start) > 0.6f) wrong += "$what, $way: starts at $from, not $start"
            if (end != null && abs(to - end) > 0.6f) wrong += "$what, $way: ends at $to, not $end"
        }
        // Rows are 1 and 12 inside a menu's panel.
        fun ListDrawing.round(vararg words: String) = words.map { word -> node { word in it.texts && it.click != null }!! }.let { rows -> Rect(rows.minOf { it.left }, rows.first().top, rows.maxOf { it.right }, rows.last().bottom).inflate(13f) }
        val long = "The covered walkway between the two terminals and the car park"
        val short = KozmosMenuContent(null, listOf(KozmosMenuItem("Rename"), KozmosMenuItem("Share")))

        sides("a menu of long words", 0f, 328f, content = { Opened(KozmosMenuContent(null, listOf(KozmosMenuItem("Rename"), KozmosMenuItem(long)))) }) {
            wordsOf(long)!!.second.textLayout!!.let { if (it.lineCount != 2 || it.hasVisualOverflow) wrong += "its words are on ${it.lineCount} lines" }
            tagged("menu")!!
        }
        sides("a menu at the start's edge", 0f, null, content = { Box(Modifier.offset((-12).dp).size(44.dp)) { KozmosMenu(true, {}, short, Modifier.testTag("menu")) } }) { tagged("menu")!! }
        sides("a menu at the end's edge", null, 328f, content = {
            Box(Modifier.fillMaxWidth(), Alignment.TopEnd) { Box(Modifier.offset(12.dp).size(44.dp)) { KozmosMenu(true, {}, short, Modifier.testTag("menu")) } }
        }) { tagged("menu")!! }
        sides("a context menu at the start's edge", 0f, null, { read().merged.first { it.longClick != null }.longClick!!() }, {
            Box(Modifier.offset((-12).dp)) { KozmosContextMenuArea(menu = short, onItemClick = {}) { Box(Modifier.size(200.dp, 120.dp)) } }
        }) { round("Rename", "Share") }
        sides("a split button's menu at the end's edge", null, 328f, { read().named("More options").click!!() }, {
            Box(Modifier.fillMaxWidth(), Alignment.TopEnd) { Box(Modifier.offset(12.dp)) { KozmosSplitButton("Publish", {}, listOf(KozmosSplitContextMenuItem("Save a draft") {})) } }
        }) { round("Save a draft") }
        sides("a select from edge to edge", 0f, 328f, content = {
            Box(Modifier.requiredWidth(352.dp)) { KozmosSelect(true, {}, { KozmosSelectTrigger("L1", "Level") }) { KozmosSelectItem("L1", "L1", {}, {}) } }
        }) { options("L1").second }
        assertEquals("", wrong.joinToString("\n"))
    }

    /** Opened by a press, at its fifteenth row: the row, its fill and its check are drawn, not only laid out. */
    @Test fun aListThatOpensAtALaterRowIsDrawnThere() {
        val names = (1..20).map { "Level $it" }
        fun ListDrawing.isDrawn(way: String) {
            val row = node { "Level 15" in it.texts && it.selected == true }!!
            isChecked("$way: Level 15", row, chosen = true)
            isChecked("$way: Level 14", node { "Level 14" in it.texts && it.selected == false }!!, chosen = false)
            inked("$way: its words", "Level 15")
        }
        each({ Box(Modifier.padding(top = 40.dp)) { KozmosLanguageSwitcher(names.map { KozmosLanguageOption(it, it) }, "Level 15", {}) } }, { read().named("Language, Level 15").click!!() }) { isDrawn("languages, $it") }
        each({ Box(Modifier.width(240.dp)) { KozmosCombobox("Level 15", { _, _ -> }, "", {}, names.map { KozmosListboxOption(it, it) }, label = "Level") } }, { read().named("Open options").click!!() }) { isDrawn("combobox, $it") }
    }

    @Test fun aLanguageSwitchersListIsTheSameOne() = each({
        val languages = listOf(KozmosLanguageOption("en-GB", "English (UK)"), KozmosLanguageOption("tr-TR", "Türkçe"), KozmosLanguageOption("de-DE", "Deutsch", disabled = true))
        Box(Modifier.padding(top = 40.dp)) { KozmosLanguageSwitcher(languages, "tr-TR", {}) }
    }, open = { read().named("Language, Türkçe").click!!() }) { way ->
        val (rows, panel) = options("English (UK)", "Türkçe", "Deutsch")
        val trigger = node { it.role == Role.DropdownList }!!
        isAnOptionsPanel(way, rows, panel, trigger)
        assertTrue("$way: narrower than its trigger", panel.width >= trigger.width - 0.6f)
        rows.forEachIndexed { i, row -> isChecked("$way: row $i", row, chosen = i == 1) }
        inked("$way: a language", "English (UK)")
        inked("$way: one that is closed", "Deutsch", "semantics-disabled-foreground")
        assertEquals("$way: 12 in its row", 12f, along(words("English (UK)")).first - along(rows[0]).first, 0.6f)
    }

    /** The web's sheet: corners of 24 under a line, a 48 by 5 grip 8 under it, over the overlay scrim. */
    @Test fun aSheetIsKozmossPanel() {
        for (dismissible in listOf(true, false)) each({
            KozmosBottomSheet({}, dismissible = dismissible) { Text("Levels", Modifier.testTag("first").padding(16.dp)) }
        }) { way ->
            val what = "$way, ${if (dismissible) "dismissible" else "not dismissible"}"
            val first = tagged("first")!!
            // The grip is 21 with the 8 round it, under the line.
            val sheet = Rect(-16f, first.top - 22f, 344f, first.bottom)
            assertEquals("$what: its corner", 24f, drawing.radius(sheet, atTheRight = false)!!, 2.4f)
            isRole("$what: its line", drawing.ink(Rect(100f, sheet.top, 200f, sheet.top + 1f), role(subtle)), subtle)
            isRole("$what: its fill", drawing.at(20f, first.center.y), background)
            val grip = checkNotNull(drawing.extent(Rect(60f, sheet.top + 3f, 270f, first.top)) { !DrawnPixels.matches(it, role(background), 6) }) { "$what: no grip" }
            assertEquals("$what: the grip", listOf(48f, 5f), listOf(grip.width, grip.height).map { it.round() })
            assertEquals("$what: the grip's middle", 164f, grip.center.x, 0.6f)
            assertEquals("$what: over the grip", 9f, grip.top - sheet.top, 0.6f)
            val mixed = role("primitives-colors-foreground-400").over(role(background), 0.4f)
            assertTrue("$what: the grip is ${DrawnPixels.hex(drawing.at(grip.center.x, grip.center.y))}", DrawnPixels.matches(drawing.at(grip.center.x, grip.center.y), mixed, 5))
            // Half black over the page, whatever the theme.
            assertTrue("$what: the page is ${DrawnPixels.hex(drawing.at(100f, 100f))}", DrawnPixels.matches(drawing.at(100f, 100f), 0xFF000000.toInt().over(role(background), 0.5f), 5))
        }
    }

    private val places = listOf("Map" to KozmosPointrIcons.MarkerPin01, "Saved" to KozmosPointrIcons.Star01, "Settings" to KozmosPointrIcons.Settings01)
        .map { KozmosBottomNavigationItem(it.first, it.second, it.first) }

    /** Material's bar was 80 tall, with a pill behind the icon alone and no line over it. */
    @Test fun aBottomBarIsKozmoss() = each({
        Box(Modifier.fillMaxSize(), Alignment.BottomCenter) { KozmosBottomNavigation(places, "Saved", {}, Modifier.testTag("bar")) }
    }) { way ->
        val bar = tagged("bar")!!
        val tiles = places.map { place -> node { it.role == Role.Tab && place.title in it.texts }!! }
        assertEquals("$way: its height", 64f, bar.height, 0.6f)
        assertEquals("$way: its tiles", listOf(64f, 64f, 64f), tiles.map { it.height.round() })
        val width = (328f - 2 * 8f - 2 * 4f) / 3
        for (tile in tiles) assertEquals("$way: a tile's width", width, tile.width, 0.6f)
        assertEquals("$way: before the first", 8f, along(tiles[0]).first, 0.6f)
        assertEquals("$way: between them", 4f, between(tiles[0], tiles[1]), 0.6f)
        isRole("$way: the line along its top", drawing.ink(Rect(bar.left, bar.top, bar.left + 6f, bar.top + 1f), role(subtle)), subtle)
        isRole("$way: the line runs over the chosen one", drawing.ink(Rect(tiles[1].center.x - 3f, bar.top, tiles[1].center.x + 3f, bar.top + 1f), role(subtle)), subtle)
        // Read at its foot: the bar's line runs over its top.
        assertEquals("$way: the chosen one's corner", 16f, drawing.radius(tiles[1], atTheRight = false, atTheFoot = true)!!, 2.4f)
        isRole("$way: the chosen one's tile", drawing.at(tiles[1].center.x, tiles[1].bottom - 3f), "primitives-colors-background-100")
        isRole("$way: another's", drawing.at(tiles[0].center.x, tiles[0].bottom - 3f), background)
        inked("$way: the chosen one's word", "Saved", "primitives-colors-theme-600")
        inked("$way: another's word", "Map")
        for (place in places) {
            val tile = tiles[places.indexOf(place)]
            val word = words(place.title)
            assertEquals("$way: ${place.title}'s line", 14f, word.height, 0.6f)
            // The icon's box of 24, 4, and the line of 14, in the middle of the tile.
            assertEquals("$way: ${place.title}'s place", tile.center.y + 14f, word.center.y, 0.8f)
            assertEquals("$way: ${place.title} is in the middle", tile.center.x, word.center.x, 0.6f)
        }
        // The gear is drawn over 22 of its icon's 24: at 20, as Figma's and the iPhone's, that is 18.3.
        val gear = checkNotNull(drawing.extent(Rect(tiles[2].left + 4f, tiles[2].top + 4f, tiles[2].right - 4f, words("Settings").top)))
        assertEquals("$way: an icon's size", 22f / 24f * 20f, gear.width, 0.8f)
        assertEquals("$way: the icon's place", tiles[2].center.y - 9f, gear.center.y, 0.8f)
    }
}

private fun Float.round() = Math.round(this).toFloat()

/** This colour at [alpha] over [under]. */
private fun Int.over(under: Int, alpha: Float): Int = listOf(16, 8, 0).fold(0xFF shl 24) { all, at ->
    all or (Math.round((this shr at and 0xFF) * alpha + (under shr at and 0xFF) * (1 - alpha)) shl at)
}
