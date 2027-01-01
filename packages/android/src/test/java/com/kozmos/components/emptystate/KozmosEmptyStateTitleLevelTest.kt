package com.kozmos.components.emptystate

import androidx.compose.material3.Text
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-326: an empty state that is a page's main message has a title TalkBack
 * finds by headings. With no level it is the text it was, and it looks the
 * same either way.
 */
class KozmosEmptyStateTitleLevelTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun headings(level: KozmosHeadingLevel?) = paparazzi.readSemantics {
        KozmosMaterialTheme {
            KozmosEmptyState(title = "Page not found", description = "It may have moved.", titleLevel = level, action = { Text("Go home") })
        }
    }.merged.filter { it.heading }.map { it.texts }

    @Test fun withALevelTheTitleAloneIsAHeading() {
        for (level in KozmosHeadingLevel.entries) assertEquals("$level", listOf(listOf("Page not found")), headings(level))
    }

    @Test fun withNoneItIsTheTextItWas() {
        assertEquals("none", emptyList<List<String>>(), headings(null))
        val before = paparazzi.readSemantics { KozmosMaterialTheme { KozmosEmptyState("Page not found", "It may have moved.") } }
        assertTrue("a call that names no level", before.merged.none { it.heading })
    }

    @Test fun aHeadingLooksAsTheTextDoes() {
        for (dark in listOf(false, true)) {
            val (text, heading) = listOf(null, KozmosHeadingLevel.H2).map { level ->
                paparazzi.drawPart(frames, dark, zoom = 1f) { KozmosEmptyState("Page not found", "It may have moved.", titleLevel = level) }
            }
            var drawn = 0
            for (y in 0..150) for (x in 0..320) {
                val at = text.at(x.toFloat(), y.toFloat())
                if (at != text.page) drawn++
                assertEquals("dark $dark, $x, $y", at, heading.at(x.toFloat(), y.toFloat()))
            }
            assertTrue("something is drawn: $drawn", drawn > 200)
        }
    }
}
