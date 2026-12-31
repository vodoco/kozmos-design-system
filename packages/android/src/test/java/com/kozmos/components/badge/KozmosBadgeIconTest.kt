package com.kozmos.components.badge

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** GAP-407: React's Badge `icon`, 16 before the words, concentric with the Badge's end (decision 238). */
class KozmosBadgeIconTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val red = 0xFFFF0000.toInt()
    private var tint = 0

    /** An icon that fills its box, and notes the colour it is given. */
    private val icon: @androidx.compose.runtime.Composable () -> Unit = {
        tint = LocalContentColor.current.toArgb()
        Box(Modifier.fillMaxSize().background(Color.Red).semantics { contentDescription = "drawing" })
    }

    private fun drawn(size: KozmosBadgeSize, rtl: Boolean = false, dark: Boolean = false, withIcon: Boolean = true) = paparazzi.drawPart(frames, dark) {
        CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
            KozmosBadge(
                "Open", KozmosBadgeVariant.Secondary, Modifier.semantics(mergeDescendants = true) {}, size,
                icon = icon.takeIf { withIcon }
            )
        }
    }

    @Test fun theIconStandsAsFarFromTheEndAsFromTheTopAndFourFromTheWords() {
        for ((size, height) in listOf(KozmosBadgeSize.Sm to 28f, KozmosBadgeSize.Default to 32f, KozmosBadgeSize.Lg to 36f)) for (rtl in listOf(false, true)) {
            val badge = drawn(size, rtl)
            val box = badge.boxOf(badge.tree.merged.single { it.texts == listOf("Open") })
            val mark = badge.extent { DrawnPixels.matches(it, red, 6) }!!
            val words = badge.boxOf(badge.tree.unmerged.last { it.texts == listOf("Open") })
            assertEquals("$size: its height", height, box.height, 0.6f)
            assertEquals("$size: 16 across", 16f, mark.width, 0.6f)
            assertEquals("$size: its room, right to left $rtl", (height - 16) / 2, if (rtl) box.right - mark.right else mark.left - box.left, 0.6f)
            assertEquals("$size: before the words, right to left $rtl", 4f, if (rtl) mark.left - words.right else words.left - mark.right, 0.6f)
        }
    }

    @Test fun itIsInTheWordsColourAndTalkBackHearsTheWordsAlone() {
        for (dark in listOf(false, true)) {
            var ink = 0
            paparazzi.drawPart(frames, dark) { ink = KozmosThemeTokens.primitivesColorsForeground0.toArgb() }
            val badge = drawn(KozmosBadgeSize.Default, dark = dark)
            assertEquals("dark $dark", ink, tint)
            assertEquals(listOf("Open"), badge.tree.merged.mapNotNull { it.words })
        }
    }

    @Test fun atSizeIconItIsAnImageNamedByTheWords() {
        val badge = drawn(KozmosBadgeSize.Icon)
        val image = badge.tree.merged.single { it.role == Role.Image }
        assertEquals("Open", image.description)
        assertEquals(emptyList<String>(), badge.tree.unmerged.flatMap { it.texts })
        val mark = badge.extent { DrawnPixels.matches(it, red, 6) }!!
        assertEquals("in its middle", badge.boxOf(image).center.x, mark.center.x, 0.6f)
    }

    @Test fun withNoneTheWordsStandWhereTheyDid() {
        val badge = drawn(KozmosBadgeSize.Default, withIcon = false)
        val box = badge.boxOf(badge.tree.merged.single { it.texts == listOf("Open") })
        val words = badge.boxOf(badge.tree.unmerged.last { it.texts == listOf("Open") })
        assertEquals(16f, words.left - box.left, 0.6f)
        assertEquals(16f, box.right - words.right, 0.6f)
    }
}
