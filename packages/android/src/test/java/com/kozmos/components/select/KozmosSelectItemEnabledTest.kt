package com.kozmos.components.select

import androidx.compose.foundation.layout.Column
import androidx.compose.ui.graphics.toArgb
import com.kozmos.components.KeptFrames
import com.kozmos.components.Press
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-451: an option that is listed and cannot be chosen, React's `disabled`. */
class KozmosSelectItemEnabledTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** By a finger and by a click TalkBack may still send: Compose 1.6 leaves it in a disabled node. */
    @Test fun aDisabledOptionIsSaidAndTakesNoPress() {
        val heard = mutableListOf<String>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Column {
                    KozmosSelectItem("ground", "Ground", { heard += it }, { heard += "closed" }, selected = false, enabled = false)
                    KozmosSelectItem("first", "First", { heard += it }, { heard += "closed" }, selected = false)
                }
            }
        }) {
            fun row(name: String) = read().merged.single { name in it.texts }
            assertEquals(false to true, row("Ground").enabled to row("First").enabled)
            press(row("Ground").bounds.center, Press.Finger)
            row("Ground").click?.invoke()
            frames(3)
            assertEquals(emptyList<String>(), heard)
            row("First").click!!()
            assertEquals("the others are as they were", listOf("first", "closed"), heard)
        }
    }

    @Test fun itsWordsAreTheDisabledGrey() {
        for (dark in listOf(false, true)) {
            var grey = 0
            var ink = 0
            fun greyAndInk(enabled: Boolean): Pair<Boolean, Boolean> {
                val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                    grey = KozmosDisabled.Ink.toArgb()
                    ink = KozmosThemeTokens.primitivesColorsForeground0.toArgb()
                    KozmosSelectItem("ground", "Ground", {}, {}, enabled = enabled)
                }
                val words = drawn.boxOf(drawn.tree.unmerged.last { "Ground" in it.texts })
                return (drawn.count(grey, words, tolerance = 3) > 10) to (drawn.count(ink, words, tolerance = 3) > 10)
            }
            assertEquals("disabled, dark $dark", true to false, greyAndInk(false))
            assertTrue("the default is what it was, dark $dark", greyAndInk(true).second)
        }
    }
}
