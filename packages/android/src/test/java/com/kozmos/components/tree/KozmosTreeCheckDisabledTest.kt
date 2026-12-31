package com.kozmos.components.tree

import android.os.SystemClock
import android.view.KeyEvent
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A row that opens but cannot be checked (GAP-533), as React's
 * `checkDisabled`: a client that already has a role, whose sites can still be
 * chosen. And the words under a name, 4 clear of it (GAP-505).
 */
class KozmosTreeCheckDisabledTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val clients = listOf(
        KozmosTreeNode("acme", "Acme", listOf(KozmosTreeNode("acme-hq", "Acme HQ"), KozmosTreeNode("acme-lab", "Acme Lab")), checkDisabled = true),
        KozmosTreeNode("globex", "Globex", listOf(KozmosTreeNode("globex-east", "Globex East"))),
        KozmosTreeNode("initech", "Initech", checkDisabled = true)
    )

    private var checked by mutableStateOf(emptySet<String>())

    @Composable
    private fun Still(content: @Composable () -> Unit) = KozmosMaterialTheme {
        CompositionLocalProvider(LocalIndication provides UnpaintedIndication, content = content)
    }

    private fun tree(menu: Boolean = false, checkable: Boolean = true): @Composable () -> Unit = {
        Still {
            Box { Box(Modifier.size(300.dp, 500.dp)) {
                KozmosTree(
                    clients,
                    selectionMode = KozmosTreeSelectionMode.Multiple,
                    selectedIds = checked,
                    onSelectedIdsChange = { checked = it },
                    checkable = checkable,
                    contextMenu = if (menu) ({ KozmosMenuContent(items = listOf(KozmosMenuItem("Copy"))) }) else null
                )
            } }
        }
    }

    private fun LiveSemantics.row(name: String): ReadNode = read().merged.single { it.placed && name in it.texts && it.focused != null }

    /** Whether [name]'s first site is drawn. */
    private fun LiveSemantics.open(name: String) = read().merged.any { it.placed && it.texts.any { words -> words.startsWith("$name ") } }

    private suspend fun LiveSemantics.key(code: Int) {
        val now = SystemClock.uptimeMillis()
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, code, 0))
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, code, 0))
        frames(3)
    }

    @Test fun aPressOpensAndShutsItAndNeverChecksIt() = paparazzi.live(content = tree()) {
        frames(2)
        press(row("Acme").frame.center, Press.Finger)
        assertEquals("pressed, it opens", true, open("Acme"))
        press(row("Acme").frame.center, Press.Finger)
        assertEquals("pressed again, it shuts", false, open("Acme"))
        press(row("Initech").frame.center, Press.Finger)
        assertEquals("a leaf has nothing to do", emptySet<String>(), checked)
        assertNull(row("Initech").click)
        press(row("Globex").frame.center, Press.Finger)
        assertEquals("the others are checked as ever", setOf("globex"), checked)
        assertEquals(false, open("Globex"))
    }

    @Test fun spaceEnterAndTheArrowsOpenItAndALeafTakesTheFocus() = paparazzi.live(durationMillis = 5000, content = tree()) {
        frames(2)
        row("Acme").requestFocus!!.invoke()
        frames(2)
        for ((code, open) in listOf(
            KeyEvent.KEYCODE_SPACE to true, KeyEvent.KEYCODE_ENTER to false,
            KeyEvent.KEYCODE_DPAD_RIGHT to true, KeyEvent.KEYCODE_DPAD_LEFT to false
        )) {
            key(code)
            assertEquals(KeyEvent.keyCodeToString(code), open, open("Acme"))
        }
        key(KeyEvent.KEYCODE_MOVE_END)
        assertEquals("the leaf has the focus", true, row("Initech").focused)
        key(KeyEvent.KEYCODE_SPACE)
        key(KeyEvent.KEYCODE_ENTER)
        assertEquals(emptySet<String>(), checked)
    }

    @Test fun talkBackHearsItsCheckAndThatItIsOffAndCanStillOpenIt() {
        checked = setOf("initech")
        paparazzi.live(content = tree()) {
            frames(2)
            val acme = row("Acme")
            assertEquals(ToggleableState.Off, acme.toggleableState)
            assertEquals("Not checked, Disabled, Collapsed", acme.stateDescription)
            assertEquals("a disabled node's actions are none to TalkBack", true, acme.enabled)
            checkNotNull(acme.expand).invoke()
            frames(2)
            assertEquals("Not checked, Disabled, Expanded", row("Acme").stateDescription)
            assertNotNull(row("Acme").collapse)
            val initech = row("Initech")
            assertEquals(ToggleableState.On, initech.toggleableState)
            assertEquals(false, initech.enabled)
            assertEquals("Not checked, Collapsed", row("Globex").stateDescription)
        }
    }

    @Test fun itsMenuStillOpensAndChecksNothing() = paparazzi.live(content = tree(menu = true)) {
        frames(2)
        for (name in listOf("Acme", "Initech", "Globex")) {
            assertEquals(name, true, row(name).enabled)
            checkNotNull(row(name).longClick) { "$name has no menu" }.invoke()
            frames(2)
            assertEquals("$name: its menu checked it", emptySet<String>(), checked)
        }
        assertEquals("Not checked, Disabled", row("Initech").stateDescription)
    }

    @Test fun itsCheckStaysAsTheAppHasIt() {
        val exclusive = KozmosTreeCheckRule.Exclusive
        assertEquals("checking a site", setOf("acme", "acme-hq"), toggleTreeCheck("acme-hq", clients, setOf("acme"), exclusive))
        val site = listOf(KozmosTreeNode("c", "C", listOf(KozmosTreeNode("a", "A", checkDisabled = true), KozmosTreeNode("b", "B"))))
        assertEquals("checking its client", setOf("a", "c"), toggleTreeCheck("c", site, setOf("a", "b"), exclusive))
    }

    @Test fun noParentCountsItNorChecksIt() {
        val independent = KozmosTreeCheckRule.Independent
        fun client(vararg sites: KozmosTreeNode) = listOf(KozmosTreeNode("c", "C", sites.toList()))
        val data = client(KozmosTreeNode("a", "A"), KozmosTreeNode("b", "B"), KozmosTreeNode("off", "Off", checkDisabled = true))
        assertEquals("the two that can be are checked", emptySet<String>(), mixedTreeIds(data, setOf("a", "b")))
        assertEquals("only the one that is off is", emptySet<String>(), mixedTreeIds(data, setOf("off")))
        assertEquals(setOf("c"), mixedTreeIds(data, setOf("a")))
        assertEquals("a mixed parent checks the rest", setOf("a", "b", "c"), toggleTreeCheck("c", data, setOf("a"), independent))
        assertEquals("clearing one leaves it", setOf("off"), toggleTreeCheck("c", data, setOf("a", "b", "c", "off"), independent))
    }

    @Test fun onlyItsBoxIsDrawnDisabled() {
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            var edge = 0; var fill = 0; var ink = 0; var offInk = 0
            val drawing = paparazzi.drawPart(frames, dark = dark, zoom = 1f) {
                edge = KozmosDisabled.Edge.toArgb(); fill = KozmosDisabled.Fill.toArgb(); offInk = KozmosDisabled.Ink.toArgb(); ink = KozmosInk.Default.toArgb()
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    KozmosTree(clients, selectionMode = KozmosTreeSelectionMode.Multiple, selectedIds = setOf("initech"), checkable = true)
                }
            }
            fun row(name: String) = drawing.boxOf(drawing.tree.merged.single { name in it.texts && it.toggleableState != null })
            // The box: past the chevron's column, 20 square.
            fun box(name: String) = row(name).let { r ->
                val from = 12f + 16f + 8f
                if (rtl) androidx.compose.ui.geometry.Rect(r.right - from - 20, r.center.y - 10, r.right - from, r.center.y + 10)
                else androidx.compose.ui.geometry.Rect(r.left + from, r.center.y - 10, r.left + from + 20, r.center.y + 10)
            }
            val why = "dark $dark, right to left $rtl"
            assertTrue("$why: a checked one's fill", drawing.count(fill, box("Initech"), 4) > 200)
            assertTrue("$why: an unchecked one's edge", drawing.count(edge, box("Acme"), 10) > 40)
            assertEquals("$why: an enabled one has the disabled edge", 0, drawing.count(edge, box("Globex"), 2))
            for (name in listOf("Acme", "Initech")) {
                val words = drawing.boxOf(drawing.tree.unmerged.single { name in it.texts })
                assertTrue("$why: $name's own colour", drawing.count(ink, words, 24) > 5)
                assertNotNull(drawing.extent(words) { DrawnPixels.matches(it, ink, 24) })
            }
            check(offInk != ink)
        }
    }

    @Test fun aRowOfItsOwnTakesItToo() {
        var presses = 0
        paparazzi.live(content = {
            Still {
                Column {
                    KozmosTreeItem(clients[0], 0, checked = false, onCheckedChange = { presses++ })
                    KozmosTreeItem(clients[2], 0, checked = true, onCheckedChange = { presses++ })
                    KozmosTreeItem(clients[2].copy(id = "plain", name = "Plain"), 0)
                }
            }
        }) {
            frames(2)
            press(row("Acme").frame.center, Press.Finger)
            assertEquals("pressed, it opens", true, open("Acme"))
            press(row("Initech").frame.center, Press.Finger)
            assertEquals(0, presses)
            assertEquals(false, row("Initech").enabled)
            assertEquals("without a check it is a plain row", true, row("Plain").enabled)
        }
    }

    @Test fun inATreeThatIsNotCheckableItIsAPlainRow() = paparazzi.live(content = tree(checkable = false)) {
        frames(2)
        press(row("Initech").frame.center, Press.Finger)
        assertEquals(setOf("initech"), checked)
        assertEquals(true, row("Initech").enabled)
    }

    @Test fun theWordsUnderANameStand4ClearOfIt() {
        for (density in KozmosTreeDensity.entries) {
            val drawing = paparazzi.drawPart(frames, zoom = 1f) {
                KozmosTree(listOf(KozmosTreeNode("a", "Terminal A", meta = "Changes to review")), metaPlacement = KozmosTreeMetaPlacement.Below, density = density)
            }
            fun line(words: String) = drawing.boxOf(drawing.tree.unmerged.single { words in it.texts })
            assertEquals("$density", 4f, line("Changes to review").top - line("Terminal A").bottom, 0.4f)
        }
    }
}
