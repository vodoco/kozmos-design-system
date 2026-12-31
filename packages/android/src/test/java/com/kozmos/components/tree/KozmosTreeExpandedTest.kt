package com.kozmos.components.tree

import android.view.KeyEvent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-467: the app can hold which of a tree's rows are open, React's `expandedIds` and `onExpandedChange`. */
class KozmosTreeExpandedTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val data = listOf(
        KozmosTreeNode("b1", "B1", listOf(KozmosTreeNode("l0", "L0"), KozmosTreeNode("l1", "L1"))),
        KozmosTreeNode("b2", "B2", listOf(KozmosTreeNode("m0", "M0"))),
        KozmosTreeNode("p", "P")
    )
    private val asked = mutableListOf<Set<String>>()

    private fun tree(content: @Composable () -> Unit): @Composable () -> Unit = { KozmosMaterialTheme { Box(Modifier.size(300.dp, 400.dp)) { content() } } }

    /** The rows drawn: a lazy list keeps the last ones it took out, to use again. */
    private fun LiveSemantics.rows() = read().merged.filter { it.click != null && it.placed }.map { it.texts.first() }

    private fun LiveSemantics.row(name: String) = read().merged.single { name in it.texts && it.click != null }

    private suspend fun LiveSemantics.key(code: Int) {
        view.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, code))
        view.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_UP, code))
        frames(3)
    }

    @Test fun theAppHoldsWhichRowsAreOpen() {
        var open by mutableStateOf(setOf("b1"))
        paparazzi.live(content = tree { KozmosTree(data, expandedIds = open, onExpandedChange = { asked += it }) }) {
            frames(2)
            assertEquals("open from the start", listOf("B1", "L0", "L1", "B2", "P"), rows())
            row("B1").click!!()
            frames(3)
            row("B1").collapse!!()
            row("B2").expand!!()
            frames(3)
            assertEquals("each asks, with the whole set", listOf(emptySet(), emptySet(), setOf("b1", "b2")), asked)
            assertEquals("and changes nothing by itself", listOf("B1", "L0", "L1", "B2", "P"), rows())
            open = setOf("b2")
            frames(3)
            assertEquals("the app's set does", listOf("B1", "B2", "M0", "P"), rows())
            assertTrue("and is said", row("B1").expand != null && row("B2").collapse != null)
        }
    }

    @Test fun theKeysAskToo() {
        var open by mutableStateOf(emptySet<String>())
        paparazzi.live(content = tree { KozmosTree(data, expandedIds = open, onExpandedChange = { asked += it; open = it }) }) {
            frames(2)
            row("B1").requestFocus!!()
            frames(2)
            key(KeyEvent.KEYCODE_NUMPAD_MULTIPLY)
            assertEquals("every parent beside it, in one set", listOf(setOf("b1", "b2")), asked)
            assertEquals(listOf("B1", "L0", "L1", "B2", "M0", "P"), rows())
            key(KeyEvent.KEYCODE_DPAD_LEFT)
            assertEquals(setOf("b2"), asked.last())
            assertEquals(listOf("B1", "B2", "M0", "P"), rows())
        }
    }

    @Test fun aRowLeavesTheSelectionOnceTheAppHasClosedItsParent() {
        var open by mutableStateOf(setOf("b1", "b2"))
        var selected by mutableStateOf(setOf("l0", "m0"))
        val told = mutableListOf<Set<String>>()
        paparazzi.live(content = tree {
            KozmosTree(
                data, selectionMode = KozmosTreeSelectionMode.Multiple, selectedIds = selected, onSelectedIdsChange = { told += it; selected = it },
                expandedIds = open, onExpandedChange = { asked += it }
            )
        }) {
            frames(3)
            row("B1").collapse!!()
            frames(3)
            assertEquals("asked, and not yet closed", listOf(setOf("b2")), asked)
            assertEquals("the row that stays open keeps its rows", emptyList<Set<String>>(), told)
            open = setOf("b2")
            frames(3)
            assertEquals("closed, it lets go of its own, once", listOf(setOf("m0")), told)
        }
    }

    @Test fun theTreeTellsWhatItOpensAndStillHoldsIt() {
        paparazzi.live(content = tree { KozmosTree(data, onExpandedChange = { asked += it }) }) {
            frames(2)
            row("B1").click!!()
            frames(3)
            assertEquals(listOf("B1", "L0", "L1", "B2", "P"), rows())
            row("B2").expand!!()
            frames(3)
            row("B1").collapse!!()
            frames(3)
            assertEquals(listOf("B1", "B2", "M0", "P"), rows())
            assertEquals(listOf(setOf("b1"), setOf("b1", "b2"), setOf("b2")), asked)
        }
    }

    @Test fun aComposedItemsRowsAreTheAppsToo() {
        var open by mutableStateOf<Set<String>?>(setOf("b1"))
        paparazzi.live(content = tree { KozmosTreeItem(data[0], 0, expandedIds = open, onExpandedChange = { asked += it }) }) {
            frames(2)
            assertEquals(listOf("B1", "L0", "L1"), rows())
            row("B1").click!!()
            frames(3)
            assertEquals("asked", listOf(emptySet<String>()), asked)
            assertEquals("and still open", listOf("B1", "L0", "L1"), rows())
            open = null
            frames(30)
            assertEquals("the item's own, from closed", listOf("B1"), rows())
            row("B1").click!!()
            frames(30)
            assertEquals(listOf("B1", "L0", "L1"), rows())
            assertEquals("and told", listOf(emptySet(), setOf("b1")), asked)
        }
    }

    @Test fun withNothingGivenTheTreeOpensAndClosesByItself() {
        paparazzi.live(content = tree { KozmosTree(data) }) {
            frames(2)
            assertEquals(listOf("B1", "B2", "P"), rows())
            row("B1").click!!()
            frames(3)
            assertEquals(listOf("B1", "L0", "L1", "B2", "P"), rows())
            row("B1").click!!()
            frames(3)
            assertEquals(listOf("B1", "B2", "P"), rows())
        }
    }
}
