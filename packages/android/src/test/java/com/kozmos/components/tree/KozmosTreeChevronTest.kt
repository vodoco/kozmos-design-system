package com.kozmos.components.tree

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.heardNodes
import com.kozmos.components.heardOn
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** GAP-647: what a checkable tree's chevron takes a press on, and that TalkBack and the keyboard do not stop at it. */
class KozmosTreeChevronTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val clients = listOf(
        KozmosTreeNode("acme", "Acme", listOf(KozmosTreeNode("berlin", "Berlin", listOf(KozmosTreeNode("lab", "Lab"))))),
        KozmosTreeNode("globex", "Globex, whose name is as long as the row it stands in", listOf(KozmosTreeNode("east", "East")))
    )

    /** New for each page. */
    private class Held {
        var open by mutableStateOf(setOf("acme"))
        var checked by mutableStateOf(emptySet<String>())
    }

    /** 300 wide, all of the page's 360 less 30 at each side. */
    @Composable private fun Page(held: Held, position: KozmosTreeDisclosurePosition, rtl: Boolean, item: Boolean) =
        CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize().padding(30.dp)) {
                    if (item) Column(Modifier.width(300.dp)) {
                        clients.forEach { KozmosTreeItem(it, 0, checked = it.id in held.checked, onCheckedChange = { _ -> held.checked = setOf(it.id) }, disclosurePosition = position, expandedIds = held.open, onExpandedChange = { ids -> held.open = ids }) }
                    } else Box(Modifier.size(300.dp, 400.dp)) {
                        KozmosTree(clients, checkable = true, selectedIds = held.checked, onSelectedIdsChange = { held.checked = it }, disclosurePosition = position, expandedIds = held.open, onExpandedChange = { held.open = it })
                    }
                }
            }
        }

    /** What a press [from] the end of a row its chevron is at does, [down] from its middle. */
    private suspend fun LiveSemantics.does(held: Held, row: Int, from: Float, down: Float, atLeft: Boolean, how: Press): String {
        held.open = setOf("acme")
        held.checked = emptySet()
        frames(3)
        val box = read().merged.filter { it.texts.isNotEmpty() && it.click != null }[row].frame
        press(Offset(if (atLeft) box.left + from * 3f else box.right - from * 3f, box.center.y + down * 3f), how)
        return if (held.open != setOf("acme")) "opens" else if (held.checked.isNotEmpty()) "checks" else "nothing"
    }

    @Test fun itsPressIs44EachWayAndIsNeitherTheChecksNorTheNames() {
        for (item in listOf(false, true)) for (position in KozmosTreeDisclosurePosition.entries) for (rtl in listOf(false, true)) {
            val held = Held()
            val atLeft = (position == KozmosTreeDisclosurePosition.Start) != rtl
            paparazzi.live(durationMillis = 20_000, content = { Page(held, position, rtl, item) }) {
                frames(4)
                // Its glyph is 8 to 24 from the row's end, and what is beside it, the check or the name, from 32.
                for (row in listOf(0, 2)) {
                    val on = "item $item, $position, right to left $rtl, row $row"
                    for ((from, down) in listOf(-13f to 0f, 29f to 0f, 8f to -21f, 8f to 21f)) assertEquals("$on: a pointer $from in, $down from its middle", "opens", does(held, row, from, down, atLeft, Press.Pointer))
                    for (from in listOf(-15f, 31f)) assertEquals("$on: a finger $from in", "opens", does(held, row, from, 0f, atLeft, Press.Finger))
                    for (how in Press.entries) for (from in listOf(33f, 40f)) assertEquals("$on: a $how $from in is the row's", "checks", does(held, row, from, 0f, atLeft, how))
                }
            }
        }
    }

    @Test fun aRowUnderAnotherHasItsOwnToo() {
        val held = Held()
        paparazzi.live(content = { Page(held, KozmosTreeDisclosurePosition.Start, rtl = false, item = false) }) {
            frames(4)
            for (from in listOf(-13f, 29f)) assertEquals("Berlin's, a step of 20 in", "opens", does(held, 1, 20f + from, 0f, true, Press.Pointer))
            for (from in listOf(-20f, 33f)) assertEquals("beside it", "checks", does(held, 1, 20f + from, 0f, true, Press.Pointer))
        }
    }

    @Test fun talkBackAndTheKeyboardStopAtTheRowAlone() {
        for (item in listOf(false, true)) {
            val held = Held()
            val content: @Composable () -> Unit = { Page(held, KozmosTreeDisclosurePosition.Start, rtl = false, item = item) }
            val heard = paparazzi.heardNodes(content)
            assertEquals("item $item", listOf(listOf("Acme"), listOf("Berlin"), listOf(clients[1].name)), heard.filter { it.isStop }.map { heard.heardOn(it) })
            paparazzi.live(content = content) {
                frames(3)
                assertEquals("item $item: what takes the keyboard", listOf(listOf("Acme"), listOf("Berlin"), listOf(clients[1].name)), read().merged.filter { it.focused != null && it.placed }.map { it.texts })
                assertEquals("item $item: the row opens and shuts", listOf(true, false), read().merged.first { "Acme" in it.texts }.let { listOf(it.collapse != null, it.expand != null) })
            }
        }
    }
}
