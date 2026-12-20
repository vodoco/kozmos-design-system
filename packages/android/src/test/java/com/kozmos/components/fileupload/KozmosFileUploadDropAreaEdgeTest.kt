package com.kozmos.components.fileupload

import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import androidx.core.app.ActivityOptionsCompat
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.android.resources.Density
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldEdge
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * The drop area's edge is dashed, as React's `border border-dashed
 * border-input`: 1 wide, React's `border`, in dashes 5 long with gaps of 5,
 * SwiftUI's, in `border-input` at rest and the status's edge in a status.
 * Along its straight runs the gaps show the fill under it, not the edge's
 * colour. Compose drew it solid and 2 wide, and background/300 at rest.
 *
 * Drawn at 1x, where a dp is a pixel.
 */
class KozmosFileUploadDropAreaEdgeTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_5.copy(
            screenWidth = 360,
            screenHeight = 400,
            xdpi = 160,
            ydpi = 160,
            density = Density.MEDIUM
        ),
        snapshotHandler = frames.handler
    )

    private val noPicker = object : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {}
        }
    }

    /** One straight run of the edge, read pixel by pixel: how much is edge, how much fill, and how often it turns. */
    private class Run(val edge: Int, val fill: Int, val length: Int, val turns: Int, val thickOnEdge: Int)

    /** What one status's drop area drew, and its top and left runs. */
    private fun drawn(dark: Boolean, status: KozmosInputStatus): Pair<Run, Run>? {
        var page = 0
        var edge = 0
        val pixels = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark, LocalActivityResultRegistryOwner provides noPicker) {
                KozmosMaterialTheme {
                    page = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
                    edge = (status.fieldEdge ?: KozmosThemeTokens.semanticsBorderInput).toArgb()
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                        Box(Modifier.padding(24.dp)) { KozmosFileUpload(status = status) {} }
                    }
                }
            }
        }
        // The drop area's box: everything that is not the page.
        var left = Int.MAX_VALUE; var top = Int.MAX_VALUE; var right = -1; var bottom = -1
        for (y in 0 until pixels.height) for (x in 0 until pixels.width) {
            if (!DrawnPixels.matches(pixels.argb(x, y), page, 6)) {
                if (x < left) left = x; if (x > right) right = x
                if (y < top) top = y; if (y > bottom) bottom = y
            }
        }
        if (right < 0) return null
        fun run(points: List<Pair<Int, Int>>, inward: Pair<Int, Int>): Run {
            var edgeSeen = 0; var fillSeen = 0; var turns = 0; var thick = 0
            var last: Boolean? = null
            for ((x, y) in points) {
                val argb = pixels.argb(x, y)
                val onEdge = DrawnPixels.matches(argb, edge, 24)
                val onFill = DrawnPixels.matches(argb, page, 6)
                if (onEdge) {
                    edgeSeen++
                    // 1 wide: the pixel inside it is the fill.
                    if (!DrawnPixels.matches(pixels.argb(x + inward.first, y + inward.second), page, 6)) thick++
                }
                if (onFill) fillSeen++
                if (onEdge || onFill) {
                    if (last != null && last != onEdge) turns++
                    last = onEdge
                }
            }
            return Run(edgeSeen, fillSeen, points.size, turns, thick)
        }
        // The straight runs, clear of the corners.
        val topRun = run(((left + 16)..(right - 16)).map { it to top }, 0 to 1)
        val leftRun = run(((top + 16)..(bottom - 16)).map { left to it }, 1 to 0)
        return topRun to leftRun
    }

    @Test fun theDropAreasEdgeIsDashedAtRestAndInEachStatus() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            for (status in KozmosInputStatus.values()) {
                val at = "$status, ${if (dark) "dark" else "light"}"
                val runs = drawn(dark, status)
                if (runs == null) {
                    wrong += "$at: no drop area drawn"
                    continue
                }
                for ((side, run) in listOf("top" to runs.first, "left side" to runs.second)) {
                    val edgeShare = run.edge.toFloat() / run.length
                    val fillShare = run.fill.toFloat() / run.length
                    // Dashes of 5 and gaps of 5: about half edge and half fill,
                    // turning every 5.
                    if (fillShare < 0.3f) wrong += "$at: the $side's gaps show the fill on ${(fillShare * 100).toInt()}% of it, a dashed edge's some 50%"
                    if (edgeShare < 0.3f) wrong += "$at: the $side draws its edge on ${(edgeShare * 100).toInt()}% of it, a dashed edge's some 50%"
                    val expectedTurns = run.length / 5
                    if (run.turns < expectedTurns * 0.7f || run.turns > expectedTurns * 1.3f) {
                        wrong += "$at: the $side turns between edge and fill ${run.turns} times over ${run.length}, dashes of 5's some $expectedTurns"
                    }
                    if (run.thickOnEdge > run.edge / 10) wrong += "$at: the $side's edge is more than 1 wide at ${run.thickOnEdge} of its ${run.edge} pixels"
                }
            }
        }
        assertEquals("drop areas whose edge is not React's dashed 1", emptyList<String>(), wrong)
    }
}
