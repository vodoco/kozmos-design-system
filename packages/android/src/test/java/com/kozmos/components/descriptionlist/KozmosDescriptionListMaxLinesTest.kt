package com.kozmos.components.descriptionlist

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.traversalOrder
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-331: a long value is held to its first lines, with a link under it that
 * shows the rest and folds it again, and only where the words are cut.
 */
class KozmosDescriptionListMaxLinesTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val notes = "Leased until March. The north wall is glazed and takes no fixings. Deliveries come through the loading bay on Level 0, before nine."
    private var density = 1f

    private fun run(
        rtl: Boolean = false,
        fontScale: Float = 1f,
        width: () -> Int = { 240 },
        item: @Composable () -> Unit,
        script: suspend LiveSemantics.() -> Unit
    ) = paparazzi.live(content = {
        CompositionLocalProvider(
            LocalDensity provides Density(LocalDensity.current.density, fontScale),
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
        ) {
            density = LocalDensity.current.density
            KozmosMaterialTheme { Column { Box(Modifier.width(width().dp)) { item() } } }
        }
    }, script = script)

    private fun LiveSemantics.words(): ReadNode = read().unmerged.single { it.texts == listOf(notes) }
    private fun LiveSemantics.link(words: String): ReadNode? = read().merged.singleOrNull { it.click != null && it.texts == listOf(words) }

    @Test fun aLongValueIsCutAndItsLinkShowsTheRestAndFoldsItAgain() = run(item = { KozmosDescriptionListItem("Notes", notes, maxLines = 2) }) {
        assertEquals("cut at two lines", 2, words().textLayout!!.lineCount)
        assertTrue("with an ellipsis", words().textLayout!!.isLineEllipsized(1))
        val more = checkNotNull(link("Read more")) { "no link: ${read().merged.map { it.texts }}" }
        assertNotNull("said to be closed", more.expand)
        assertNull(more.collapse)
        more.click!!()
        frames(4)
        assertTrue("whole: ${words().textLayout!!.lineCount} lines", words().textLayout!!.lineCount > 3)
        assertNull("one link", link("Read more"))
        val less = checkNotNull(link("Read less"))
        assertNotNull("said to be open", less.collapse)
        assertEquals("the same control, so it keeps the focus", more.id, less.id)
        less.collapse!!()
        frames(4)
        assertEquals("cut again", 2, words().textLayout!!.lineCount)
        assertNotNull(link("Read more"))
    }

    /** An item gives its value's text the ink, and its link took that too. */
    @Test fun theLinkIsInALinksColour() {
        for (dark in listOf(false, true)) run(item = {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    Column {
                        KozmosDescriptionListItem("Notes", notes, maxLines = 2)
                        KozmosButton(onClick = {}, variant = KozmosButtonVariant.Link) { Text("A link") }
                    }
                }
            }
        }) {
            fun style(words: String) = read().unmerged.single { it.texts == listOf(words) && it.textLayout != null }.textLayout!!.layoutInput.style
            assertEquals("dark $dark", style("A link").color, style("Read more").color)
            assertTrue("dark $dark: not the value's", style("Read more").color != style(notes).color)
        }
    }

    @Test fun aValueThatFitsHasNoLink() = run(item = {
        Column {
            KozmosDescriptionListItem("Name", "Gate A12", maxLines = 2)
            KozmosDescriptionListItem("Notes", notes, maxLines = 20)
        }
    }) { assertTrue(read().merged.none { it.click != null }) }

    @Test fun theLinkComesAndGoesWithTheWidth() {
        var width by mutableStateOf(900)
        run(width = { width }, item = { KozmosDescriptionListItem("Notes", notes, maxLines = 3) }) {
            assertNull("wide enough", link("Read more"))
            width = 200
            frames(4)
            assertNotNull("cut", link("Read more"))
            width = 900
            frames(4)
            assertNull("whole again", link("Read more"))
        }
    }

    @Test fun theLinksWordsStartWhereTheValuesDo() {
        for (rtl in listOf(false, true)) for (scale in listOf(1f, 2f)) run(rtl, scale, item = { KozmosDescriptionListItem("Notes", notes, maxLines = 2, readMoreLabel = "More") }) {
            val on = "rtl $rtl, text $scale"
            val value = words().frame
            val said = read().unmerged.single { it.texts == listOf("More") }.frame
            if (rtl) assertEquals(on, value.right, said.right, 1f) else assertEquals(on, value.left, said.left, 1f)
            val target = checkNotNull(link("More")).frame
            assertTrue("$on: ${target.height / density} tall", target.height / density >= 44f)
            assertTrue("$on: under the words", said.top >= value.bottom)
        }
    }

    @Test fun itTakesTheAppsWords() = run(item = {
        KozmosDescriptionListItem("Notlar", notes, maxLines = 1, readMoreLabel = "Devam\u0131", readLessLabel = "Daha az")
    }) {
        checkNotNull(link("Devam\u0131")).click!!()
        frames(4)
        assertNotNull(link("Daha az"))
    }

    @Test fun theActionStandsOnTheMiddleOfTheValueAndItsLink() = run(item = {
        KozmosDescriptionListItem("Notes", notes, maxLines = 2, action = { Box(Modifier.size(28.dp).semantics { contentDescription = "Copy" }) })
    }) {
        val copy = read().merged.single { it.description == "Copy" }.frame
        val top = words().frame.top
        val bottom = checkNotNull(link("Read more")).frame.bottom
        assertEquals((top + bottom) / 2, copy.center.y, 2 * density)
    }

    /** The link is known of as the words are laid out, a frame before it is drawn. */
    @Test fun nothingUnderItMovesAsTheLinkComes() {
        for (scale in listOf(1f, 2f)) {
            val heights = mutableListOf<Float>()
            run(fontScale = scale, item = {
                Column(Modifier.testTag("item")) { KozmosDescriptionListItem("Notes", notes, maxLines = 2) }
            }) {
                repeat(5) { heights += read().unmerged.single { it.tag == "item" }.frame.height; frames(1) }
            }
            assertEquals("text $scale: $heights", 1, heights.distinct().size)
        }
    }

    @Test fun talkBackHearsTheLabelAndAllOfTheValueThenTheLink() = run(item = { KozmosDescriptionListItem("Notes", notes, maxLines = 2) }) {
        assertEquals(listOf("Notes, $notes", "Read more"), view.traversalOrder())
    }

    @Test fun withNoLinesAskedForItIsTheItemItWas() {
        val drawn = listOf<@Composable () -> Unit>(
            { KozmosDescriptionListItem("Notes", notes) },
            { KozmosDescriptionListItem("Notes", notes, maxLines = null) },
            { KozmosDescriptionListItem("Notes", notes, maxLines = 0) }
        ).map { item ->
            var read = emptyList<Pair<List<String>, androidx.compose.ui.geometry.Rect>>()
            run(item = item) { read = read().unmerged.filter { it.texts.isNotEmpty() }.map { it.texts to it.frame } }
            read
        }
        assertEquals(drawn[0], drawn[1])
        assertEquals(drawn[0], drawn[2])
        assertEquals(2, drawn[0].size)
    }
}
