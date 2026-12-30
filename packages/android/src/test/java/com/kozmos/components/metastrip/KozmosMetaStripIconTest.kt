package com.kozmos.components.metastrip

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** GAP-438: React's MetaStripItem `icon`, before the value. */
class KozmosMetaStripIconTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val red = 0xFFFF0000.toInt()

    @Test fun theIconStandsFourBeforeTheValueInItsColourAndIsNotRead() {
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            var ink = 0
            var tint = 0
            val strip = paparazzi.drawPart(frames, dark) {
                ink = KozmosThemeTokens.primitivesColorsForeground0.toArgb()
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    KozmosMetaStrip(listOf(KozmosMetaStripItem("Rating", "4.5", icon = {
                        tint = LocalContentColor.current.toArgb()
                        Box(Modifier.size(16.dp).background(Color.Red).semantics { contentDescription = "star" })
                    })))
                }
            }
            assertEquals("its colour, dark $dark", ink, tint)
            assertEquals(listOf("Rating: 4.5"), strip.tree.merged.mapNotNull { it.words })
            val tile = strip.boxOf(strip.tree.merged.single { it.description == "Rating: 4.5" })
            val mark = strip.extent { DrawnPixels.matches(it, red, 6) }!!
            val words = strip.boxOf(strip.tree.unmerged.last { it.texts == listOf("4.5") })
            assertEquals("right to left $rtl", 4f, if (rtl) mark.left - words.right else words.left - mark.right, 0.6f)
            assertEquals("level", tile.center.y, mark.center.y, 0.8f)
        }
    }

    @Test fun aFactWithNoneIsTheFactItWas() {
        val fact = KozmosMetaStripItem("Rating", "4.5", true)
        assertEquals(null, fact.icon)
        assertEquals(KozmosMetaStripItem("Rating", "4.5", showLabel = true), fact)
    }
}
