package com.kozmos.components.tree

import android.view.KeyEvent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonSize
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-467: buttons at a row's end and when they show, meta the app draws, and
 * a level's step: React's `renderActions`, `actionsVisibility`, `renderMeta`
 * and `indent`.
 */
class KozmosTreeActionsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val leaf = listOf(KozmosTreeNode("a", "Gate"))
    private val parent = listOf(KozmosTreeNode("g", "Ground", listOf(KozmosTreeNode("a", "Gate"))))

    private fun PartDrawing.tagged(tag: String) = boxOf(tree.unmerged.single { it.tag == tag })
    private fun PartDrawing.row(name: String) = boxOf(tree.merged.first { name in it.texts && it.click != null })

    /** An action as the web's stories draw one: [side] square, or [side] wide. */
    @Composable private fun Action(tag: String, side: Dp = 28.dp) =
        Box(Modifier.testTag(tag).size(side, 28.dp).background(Color.Red).clickable { })

    @Composable private fun IconAction(name: String, enabled: Boolean = true, onClick: () -> Unit = {}) =
        KozmosIconButton(KozmosPointrIcons.Eye, onClick, name, size = KozmosIconButtonSize.Sm, enabled = enabled)

    @Test fun actionsStandAtTheRowsEndAsTheWebsDoOnTouch() {
        for (density in KozmosTreeDensity.entries) for (rtl in listOf(false, true)) {
            val drawing = paparazzi.drawPart(frames, zoom = 1f) {
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    Box(Modifier.height(200.dp)) { KozmosTree(leaf, density = density, renderActions = { Action("one"); Action("two") }) }
                }
            }
            val row = drawing.row("Gate")
            val (one, two) = listOf("one", "two").map { drawing.tagged(it) }
            fun fromEnd(box: Rect) = if (rtl) box.left - row.left else row.right - box.right
            assertEquals("8 from the row's end, $density rtl $rtl", 8f, fromEnd(two), 0.6f)
            assertEquals("16 between them", 16f, if (rtl) one.left - two.right else two.left - one.right, 0.6f)
            assertEquals("in the row's middle", row.center.y, two.center.y, 0.6f)
            assertEquals("the row is no taller", 44f, row.height, 0.6f)
        }
    }

    @Test fun anIconButtonHasItsTargetAndAWiderOneItsRoom() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            Column {
                Box(Modifier.height(60.dp)) { KozmosTree(leaf, renderActions = { IconAction("Hide"); IconAction("Edit") }) }
                Box(Modifier.height(60.dp)) { KozmosTree(listOf(KozmosTreeNode("w", "Wide")), renderActions = { Action("wide", 80.dp); Action("end") }) }
            }
        }
        val row = drawing.row("Gate")
        val buttons = listOf("Hide", "Edit").map { name -> drawing.boxOf(drawing.tree.merged.single { it.description == name }) }
        assertEquals("44 apart", 44f, buttons[1].center.x - buttons[0].center.x, 0.6f)
        assertEquals("the last one's 44 ends on the row's edge", 22f, row.right - buttons[1].center.x, 0.6f)
        assertEquals("the row is no taller", 44f, row.height, 0.6f)
        assertEquals("a wide one stands 16 from the next", 16f, drawing.tagged("end").left - drawing.tagged("wide").right, 0.6f)
    }

    @Test fun actionsStandBeforeAChevronAtTheEnd() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            Box(Modifier.height(100.dp)) { KozmosTree(parent, disclosurePosition = KozmosTreeDisclosurePosition.End, renderActions = { Action("one") }) }
        }
        val row = drawing.row("Ground")
        assertEquals("8, the chevron's 16 and 8", 32f, row.right - drawing.tagged("one").right, 0.6f)
        assertNotNull("the chevron is there", drawing.extent(Rect(row.right - 24, row.center.y - 8, row.right - 8, row.center.y + 8)))
    }

    @Test fun aRowWithNoActionsOfItsOwnKeepsItsRoom() {
        fun width(actions: (@Composable (KozmosTreeNode) -> Unit)?) = paparazzi.drawPart(frames, zoom = 1f) {
            Box(Modifier.height(100.dp)) {
                KozmosTree(listOf(KozmosTreeNode("a", "Gate", meta = "Open")), renderActions = actions)
            }
        }.let { drawing -> drawing.boxOf(drawing.tree.unmerged.last { "Open" in it.texts }).right }
        assertEquals("its meta ends where it did", width(null), width { }, 0.6f)
        assertEquals("and 44 sooner beside one, whose 44 takes the row's 8", width(null) - 36, width { Action("one") }, 0.6f)
    }

    private val pressed = mutableListOf<String>()

    private fun live(visibility: KozmosTreeActionsVisibility = KozmosTreeActionsVisibility.Always, selected: () -> Set<String> = { emptySet() }): @Composable () -> Unit = {
        KozmosMaterialTheme {
            Box(Modifier.size(320.dp, 200.dp)) {
                KozmosTree(
                    parent, selectedIds = selected(), onSelectedIdsChange = { pressed += "row" }, actionsVisibility = visibility,
                    renderActions = { node ->
                        IconAction("Hide ${node.name}") { pressed += "Hide ${node.name}" }
                        Box(Modifier.width(60.dp))
                        IconAction("Lock ${node.name}", enabled = false) { pressed += "Lock" }
                    }
                )
            }
        }
    }

    private fun LiveSemantics.named(name: String) = read().merged.single { it.description == name }

    @Test fun aPressOnAnActionIsNotTheRows() {
        paparazzi.live(content = live()) {
            frames(2)
            val hide = named("Hide Ground")
            val lock = named("Lock Ground")
            val density = view.resources.displayMetrics.density
            press(hide.bounds.center, Press.Finger)
            press(hide.bounds.center.copy(x = (hide.bounds.right + lock.bounds.left) / 2), Press.Finger)
            for (down in listOf(-20f, 0f, 20f)) press(lock.bounds.center.let { it.copy(y = it.y + down * density) }, Press.Finger)
            assertEquals("its own, and between them and on a disabled one nobody's", listOf("Hide Ground"), pressed)
            assertNotNull("the row stayed closed", read().merged.first { "Ground" in it.texts && it.click != null }.expand)
            press(read().merged.first { "Ground" in it.texts && it.click != null }.bounds.let { it.center.copy(x = it.left + 80 * density) }, Press.Finger)
            assertEquals("the row's is its own", listOf("Hide Ground", "row"), pressed)
        }
    }

    @Test fun talkBackStopsAtEachActionAfterItsRow() {
        paparazzi.live(content = live()) {
            frames(2)
            val stops = read().merged.filter { it.click != null || it.description != null }.map { it.description ?: it.texts.first() }
            assertEquals(listOf("Ground", "Hide Ground", "Lock Ground"), stops.filter { it.endsWith("Ground") })
            named("Hide Ground").click!!()
            assertEquals(listOf("Hide Ground"), pressed)
        }
    }

    @Test fun theTreesKeysAreNotAnActions() {
        paparazzi.live(content = live()) {
            frames(2)
            named("Hide Ground").requestFocus!!()
            frames(2)
            assertEquals(true, named("Hide Ground").focused)
            for (code in listOf(KeyEvent.KEYCODE_SPACE, KeyEvent.KEYCODE_NUMPAD_MULTIPLY)) {
                view.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, code)); view.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_UP, code))
                frames(3)
            }
            assertNotNull("the row did not open", read().merged.first { "Ground" in it.texts && it.click != null }.expand)
            assertTrue("nor was it chosen: $pressed", "row" !in pressed)
            read().merged.first { "Ground" in it.texts && it.click != null }.requestFocus!!()
            frames(2)
            view.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_NUMPAD_MULTIPLY))
            frames(3)
            assertNotNull("on the row they are its own", read().merged.first { "Ground" in it.texts && it.click != null }.collapse)
        }
    }

    @Test fun autoShowsThemOnTheRowThatIsChosen() {
        fun red(chosen: Boolean, visibility: KozmosTreeActionsVisibility) = paparazzi.drawPart(frames, zoom = 1f) {
            Box(Modifier.height(100.dp)) {
                KozmosTree(leaf, selectedIds = if (chosen) setOf("a") else emptySet(), onSelectedIdsChange = {}, actionsVisibility = visibility, renderActions = { Action("one") })
            }
        }.let { it.count(Color.Red.toArgb(), it.tagged("one")) }
        val shown = red(chosen = false, KozmosTreeActionsVisibility.Always)
        assertTrue("$shown", shown > 500)
        assertEquals("hidden, in their room", 0, red(chosen = false, KozmosTreeActionsVisibility.Auto))
        assertEquals(shown, red(chosen = true, KozmosTreeActionsVisibility.Auto))
    }

    @Test fun hiddenActionsAreTheRowsToAFingerAndStillThereForTalkBack() {
        var selected by mutableStateOf(emptySet<String>())
        paparazzi.live(content = live(KozmosTreeActionsVisibility.Auto) { selected }) {
            frames(2)
            val hide = named("Hide Ground")
            press(hide.bounds.center, Press.Finger)
            assertEquals("the row's press", listOf("row"), pressed)
            hide.click!!()
            assertEquals("TalkBack's reaches it", listOf("row", "Hide Ground"), pressed)
            selected = setOf("g")
            frames(20)
            press(named("Hide Ground").bounds.center, Press.Finger)
            assertEquals("shown, a finger's too", listOf("row", "Hide Ground", "Hide Ground"), pressed)
        }
    }

    @Test fun autoShowsThemUnderTheKeyboard() {
        paparazzi.live(content = live(KozmosTreeActionsVisibility.Auto)) {
            frames(2)
            read().merged.first { "Ground" in it.texts && it.click != null }.requestFocus!!()
            frames(20)
            press(named("Hide Ground").bounds.center, Press.Finger)
            assertEquals(listOf("Hide Ground"), pressed)
        }
    }

    @Test fun metaCanBeDrawnWhereANodeHasNoWords() {
        for (placement in KozmosTreeMetaPlacement.entries) {
            var muted = Color.Unspecified
            val drawing = paparazzi.drawPart(frames, zoom = 1f) {
                muted = KozmosThemeTokens.primitivesColorsForeground400
                Box(Modifier.height(200.dp)) {
                    KozmosTree(
                        listOf(KozmosTreeNode("a", "Gate"), KozmosTreeNode("b", "Desk", meta = "Closed"), KozmosTreeNode("c", "Lift")),
                        metaPlacement = placement,
                        renderMeta = { node -> if (node.id != "c") Box(Modifier.testTag("own ${node.id}")) { Text("Own") } }
                    )
                }
            }
            val row = drawing.row("Gate")
            val own = drawing.tagged("own a")
            if (placement == KozmosTreeMetaPlacement.Inline) {
                assertEquals("at the row's end", 8f, row.right - own.right, 0.6f)
                assertEquals("on the name's line", row.center.y, own.center.y, 1.1f)
            } else {
                val name = drawing.boxOf(drawing.tree.unmerged.last { "Gate" in it.texts })
                assertEquals("4 under the name", 4f, own.top - name.bottom, 0.6f)
                assertEquals("where the name starts", name.left, own.left, 0.6f)
            }
            assertTrue("in meta's grey", drawing.count(muted.toArgb(), own, tolerance = 40) > 3)
            assertEquals("and size", 12f, drawing.tree.unmerged.last { "Own" in it.texts }.textLayout!!.layoutInput.style.fontSize.value, 0f)
            assertTrue("a node's own words win", drawing.tree.unmerged.none { it.tag == "own b" })
            assertEquals("a row with none is as it was", 44f, drawing.row("Lift").height, 0.6f)
        }
    }

    @Test fun aLevelStepsInByTheIndent() {
        fun starts(indent: Dp?) = paparazzi.drawPart(frames, zoom = 1f) {
            val data = listOf(KozmosTreeNode("s", "Section", section = true, children = parent))
            Column {
                Box(Modifier.height(150.dp)) {
                    if (indent == null) KozmosTree(data, initiallyExpandedIds = setOf("g")) else KozmosTree(data, expandedIds = setOf("g"), indent = indent)
                }
                if (indent == null) KozmosTreeItem(KozmosTreeNode("i", "Item"), 2) else KozmosTreeItem(KozmosTreeNode("i", "Item"), 2, indent = indent)
                if (indent == null) KozmosTreeSectionRow("Heading", depth = 2) else KozmosTreeSectionRow("Heading", depth = 2, indent = indent)
            }
        }.let { drawing ->
            val names = listOf("Ground", "Gate", "Item").map { name -> drawing.boxOf(drawing.tree.unmerged.last { name in it.texts }).left }
            names + listOf(drawing.boxOf(drawing.tree.unmerged.last { "Heading" in it.texts }).left)
        }
        // The row's 8, the chevron's 16, 8, the icon's 16 and 8.
        assertEquals("20 a level by default", listOf(56f, 76f, 96f, 48f), starts(null).map { Math.round(it).toFloat() })
        assertEquals(listOf(56f, 68f, 80f, 32f), starts(12.dp).map { Math.round(it).toFloat() })
    }

    @Test fun aComposedItemTakesThemAll() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            KozmosTreeItem(
                parent[0], 0, expandedIds = setOf("g"), indent = 12.dp,
                renderMeta = { Box(Modifier.testTag("meta ${it.id}")) { Text("Own") } }, renderActions = { Action("act ${it.id}") }
            )
        }
        for (id in listOf("g", "a")) {
            assertEquals(8f, 328f - drawing.tagged("act $id").right, 0.6f)
            assertEquals("8 between its meta and the action", 8f, drawing.tagged("act $id").left - drawing.tagged("meta $id").right, 0.6f)
        }
    }
}
