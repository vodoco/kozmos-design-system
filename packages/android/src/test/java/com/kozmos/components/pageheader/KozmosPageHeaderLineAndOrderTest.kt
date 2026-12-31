package com.kozmos.components.pageheader

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.traversalOrder
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** GAP-645: what stands beside a page's title is on its first line at every text size, and TalkBack reads the text before the actions. */
class KozmosPageHeaderLineAndOrderTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Composable private fun Box(name: String, width: Int, height: Int = width) = Box(Modifier.size(width.dp, height.dp).semantics { contentDescription = name })

    @Composable private fun Page(width: Int, fontScale: Float = 1f, rtl: Boolean = false, content: @Composable () -> Unit) = CompositionLocalProvider(
        LocalDensity provides Density(LocalDensity.current.density, fontScale),
        LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
    ) { KozmosMaterialTheme { Column(Modifier.requiredWidth(width.dp)) { content() } } }

    @Test fun atEveryTextSizeTheButtonsAreOnTheTitlesLine() {
        for (size in KozmosPageHeaderSize.entries) for (fontScale in listOf(1f, 1.15f, 1.3f, 2f)) for (addon in listOf(false, true)) {
            val on = "$size, text $fontScale, addon $addon"
            paparazzi.live(content = {
                Page(800, fontScale) {
                    KozmosPageHeader("Sites", if (addon) ({ Box("Live", 40, 24) }) else null, description = "Forty buildings.", size = size, info = { Box("About", 28) }, actions = { Box("Save", 90, 44) })
                }
            }) {
                frames(2)
                val tree = read()
                fun middle(name: String): Float = tree.unmerged.first { name in it.texts || it.description == name }.frame.let(Rect::center).y / 3f
                for (name in listOfNotNull("About", "Save", "Live".takeIf { addon })) assertEquals("$on: $name", middle("Sites"), middle(name), 0.5f)
            }
        }
    }

    @Test fun talkBackReadsTheTextAndThenTheActions() {
        for (width in listOf(420, 320)) for (rtl in listOf(false, true)) for (leading in listOf(false, true)) {
            paparazzi.live(content = {
                Page(width, rtl = rtl) {
                    KozmosPageHeader(
                        "Sites", description = "Forty buildings.", breadcrumb = { Text("Home") }, titleAddon = { Box("Live", 40, 24) },
                        info = { Box("About", 44) }, leading = if (leading) ({ Box("Logo", 40) }) else null,
                        actions = { Box("Import", 44); Box("Save", 44) }
                    )
                    Text("Under it")
                }
            }) {
                frames(2)
                assertEquals(
                    "$width wide, right to left $rtl",
                    listOf("Home") + listOfNotNull("Logo".takeIf { leading }) + listOf("Sites", "Live", "About", "Forty buildings.", "Import", "Save", "Under it"),
                    view.traversalOrder()
                )
            }
        }
    }
}
