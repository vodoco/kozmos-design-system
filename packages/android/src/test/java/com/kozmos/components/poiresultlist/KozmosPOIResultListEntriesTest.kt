package com.kozmos.components.poiresultlist

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultAction
import com.kozmos.contracts.KozmosPOIResultActionPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** What stands over a list's results, and the groups among them (GAP-442). */
class KozmosPOIResultListEntriesTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun PartDrawing.tagged(tag: String): Rect = boxOf(tree.unmerged.single { it.tag == tag })
    private fun PartDrawing.card(name: String): Rect = boxOf(tree.merged.single { it.click != null && it.words?.contains(name) == true })

    private val notice: @Composable () -> Unit = { Box(Modifier.fillMaxWidth().height(30.dp).testTag("notice")); Box(Modifier.fillMaxWidth().height(10.dp).testTag("second")) }

    /** The header is the list's first thing, 12 over its first result, or its empty state; what it holds stands together. */
    @Test fun aHeaderStandsTwelveOverTheFirstResult() {
        val bare = paparazzi.drawPart(frames) { KozmosPOIResultList(listOf(item(1), item(2)), "2 results", {}) }
        val drawing = paparazzi.drawPart(frames) { KozmosPOIResultList(listOf(item(1), item(2)), "2 results", {}, header = notice) }
        assertEquals("at the top", 0f, drawing.tagged("notice").top, 0.5f)
        assertEquals("its own things together", 30f, drawing.tagged("second").top, 0.5f)
        assertEquals("the first result", bare.card("Place 1.").top + 52f, drawing.card("Place 1.").top, 0.5f)
        assertEquals("and the rest as they were", bare.card("Place 2.").top + 52f, drawing.card("Place 2.").top, 0.5f)
        val empty = paparazzi.drawPart(frames) {
            KozmosPOIResultList(emptyList<KozmosPOIResultListEntry>(), "None", {}, emptyState = { Box(Modifier.testTag("empty")) { Text("Nothing here") } }, header = notice)
        }
        assertEquals("over the empty state's padding", 52f + 24f, empty.tagged("empty").top, 1f)
    }

    /** TalkBack hears it after the count and before the results. */
    @Test fun aHeaderIsReadBeforeTheResults() {
        val tree = paparazzi.readSemantics { KozmosMaterialTheme { KozmosPOIResultList(listOf(item(1)), "1 result", {}, header = { Text("Sorted by distance") }) } }
        val said = tree.merged.mapNotNull { it.words }.filter { it == "1 result" || it == "Sorted by distance" || "Place 1." in it }
        assertEquals(said.toString(), listOf("1 result", "Sorted by distance"), said.take(2))
        assertTrue(said.toString(), "Place 1." in said[2])
    }

    /** Under a sheet's grip it is the header that keeps clear of it, and the first result stands under that. */
    @Test fun underAGripTheHeaderTakesItsClearance() {
        fun top(header: (@Composable () -> Unit)?, tag: String): Float {
            val tree = paparazzi.readSemantics {
                KozmosMaterialTheme {
                    KozmosAdaptiveMapShell(map = { Box(Modifier.fillMaxSize()) }, panel = {
                        Column(Modifier.testTag("panel")) { KozmosPOIResultList(listOf(item(1)), "1 result", {}, header = header) }
                    })
                }
            }
            val at = if (tag == "card") tree.merged.single { it.click != null && it.words?.contains("Place 1.") == true } else tree.unmerged.single { it.tag == tag }
            return at.frame.top - tree.unmerged.single { it.tag == "panel" }.frame.top
        }
        val clear = top(null, "card")
        assertTrue("a grip keeps $clear", clear > 0f)
        assertEquals(clear, top(notice, "notice"), 1f)
    }

    private val mixed = listOf(
        item(1),
        KozmosPOIResultListGroup("coffee", listOf(item(2), item(3), item(4)), label = "Coffee", collapsedCount = 2),
        item(5)
    )

    /** A group is drawn among the results, in the product's order, 12 from both. */
    @Test fun aGroupStandsAmongTheResultsInTheirOrder() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) { KozmosPOIResultList(mixed, "5 results", {}) }
        val group = drawing.boxOf(drawing.tree.unmerged.single { it.description == "Coffee" })
        val (over, under) = listOf("Place 1.", "Place 5.").map { drawing.card(it) }
        assertTrue("$over $group $under", over.bottom < group.top && group.bottom < under.top)
        // The cards' own boxes: 12 from the group's line to theirs.
        assertEquals(12f, group.top - over.bottom, 1f)
        assertEquals(12f, under.top - group.bottom, 1f)
        assertEquals("closed, two of its three", listOf(true, true, false), (2..4).map { n -> drawing.tree.merged.any { it.words?.contains("Place $n.") == true } })
    }

    /** Its button is in the product's words, and tells the product which group is to be open. */
    @Test fun aGroupsButtonSaysTheProductsWordsAndTellsItWhichGroup() {
        val told = mutableListOf<Pair<String, Boolean>>()
        val chosen = mutableListOf<String>()
        paparazzi.live(durationMillis = 4000, content = {
            KozmosMaterialTheme {
                KozmosPOIResultList(mixed, "5 results", { chosen += it }, showMoreLabel = { "Encore $it" }, hideLabel = "Masquer", onGroupExpandedChange = { id, open -> told += id to open })
            }
        }) {
            read().merged.single { "Encore 1" in it.texts }.click!!()
            frames(26)
            assertEquals(listOf("coffee" to true), told)
            assertTrue("its third is drawn", read().merged.any { it.words?.contains("Place 4.") == true })
            read().merged.single { it.click != null && it.words?.contains("Place 4.") == true }.click!!()
            assertEquals(listOf("4"), chosen)
            read().merged.single { "Masquer" in it.texts }.click!!()
            frames(26)
            assertEquals(listOf("coffee" to true, "coffee" to false), told)
        }
    }

    /** One whose `expanded` the product holds asks, and stays as it is held. */
    @Test fun aHeldGroupStaysAsItIsHeld() {
        var open by mutableStateOf(false)
        val told = mutableListOf<Boolean>()
        paparazzi.live(durationMillis = 4000, content = {
            KozmosMaterialTheme {
                KozmosPOIResultList(listOf(KozmosPOIResultListGroup("coffee", listOf(item(2), item(3)), expanded = open)), "2 results", {}, onGroupExpandedChange = { _, to -> told += to })
            }
        }) {
            read().merged.single { "Show 1 more" in it.texts }.click!!()
            frames(26)
            assertEquals(listOf(true), told)
            assertTrue("it opened by itself", read().merged.any { "Show 1 more" in it.texts })
            open = true
            frames(26)
            assertTrue(read().merged.any { "Hide" in it.texts })
        }
    }

    /** What the list is given for its results, a group's members have too. */
    @Test fun aGroupsMembersTakeWhatTheListGivesItsResults() {
        val told = mutableListOf<String>()
        val action = item(2).let { it.copy(result = it.result.copy(actions = listOf(KozmosPOIResultActionPresentation(KozmosPOIResultAction.Navigate, "Go")))) }
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosPOIResultList(
                    listOf(KozmosPOIResultListGroup("coffee", listOf(action), label = "Coffee")), "1 result", {}, selectedPoiId = "2", numbered = true,
                    onOpen = { told += "open $it" }, openLabel = "Ouvrir", onAction = { what, id -> told += "$what $id" }
                )
            }
        }
        tree.merged.single { "Go" in it.texts }.click!!()
        assertEquals(listOf("Navigate 2"), told)
        val card = tree.merged.single { it.click != null && it.words?.contains("Place 2.") == true }
        assertEquals("it is the one selected", true, card.selected)
        assertTrue("its number: ${card.words}", tree.unmerged.any { "2" in it.texts } || card.words!!.contains("2"))
        assertTrue("its open action", card.customActions.keys.any { "Ouvrir" in it })
    }

    private fun item(index: Int) = KozmosPOIResultListItem(
        KozmosPOIPresentation(id = "$index", name = "Place $index."), KozmosPOIResultPresentation(poiId = "$index", resultIndex = index)
    )
}
