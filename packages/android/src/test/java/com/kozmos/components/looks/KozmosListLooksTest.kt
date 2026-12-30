package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.KeptFrames
import com.kozmos.components.breadcrumb.KozmosBreadcrumb
import com.kozmos.components.drawPart
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * What the lists, the notices and the navigation look like where the table of
 * [KozmosListTableTest] says nothing: each measured against what the web
 * draws, left to right and right to left.
 */
class KozmosListLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = Paparazzi(deviceConfig = DeviceConfig.NEXUS_5.copy(screenHeight = 1200), snapshotHandler = frames.handler)

    /** Draws [content] in 328 of width, and reads it in both directions. */
    private fun eachWay(state: String = "rest", dark: Boolean = false, content: @Composable () -> Unit, read: ListDrawing.(String) -> Unit) {
        val roles = paparazzi.rolesDrawn(frames, dark)
        for (rtl in listOf(false, true)) {
            val drawing = paparazzi.drawPart(frames, dark, zoom = 1f) {
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    Box(Modifier.fillMaxWidth().testTag(Whole)) { content() }
                }
            }
            ListDrawing(drawing, state, rtl) { roles.getValue(it) }.read(if (rtl) "right to left" else "left to right")
        }
    }

    /** One line that ran off the end cut the page the visitor is on; the trail began 4 in, and a chevron stood 6 from its words. */
    @Test fun aTrailStartsAtTheEdgeAndGoesOnToAnotherLine() = eachWay(content = { KozmosBreadcrumb(listOf("Boston Logan Airport", "Terminal B", "Level 2 Departures", "Settings"), {}) }) { way ->
        val (airport, terminal, level, settings) = listOf("Boston Logan Airport", "Terminal B", "Level 2 Departures", "Settings").map(::words)
        fun start(box: Rect) = start(if (rtl) box.right else box.left)
        assertEquals("$way: the trail's start", 0f, start(airport), 0.6f)
        assertEquals("$way: the second line's start", 0f, start(level), 0.6f)
        assertEquals("$way: from one line to the next", 8f, level.top - airport.bottom, 0.6f)
        assertEquals("$way: the page the visitor is on is on it", level.center.y, settings.center.y, 0.6f)
        // 8, the chevron's box of 14, and 8.
        assertEquals("$way: from name to name", 30f, between(airport, terminal), 0.6f)
        assertEquals("$way: every name whole", listOf(20f, 20f, 20f, 20f), listOf(airport, terminal, level, settings).map { it.height })
    }
}
