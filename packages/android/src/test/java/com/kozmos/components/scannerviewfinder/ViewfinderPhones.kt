package com.kozmos.components.scannerviewfinder

import android.graphics.Insets
import android.view.WindowInsets
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import app.cash.paparazzi.DeviceConfig
import com.android.resources.Density
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import kotlin.math.pow

/** What the two viewfinders' tests share: a window that holds a phone upright or on its side, a pixel a dp, and what stands in for a camera. */
internal val PHONES: DeviceConfig = DeviceConfig.NEXUS_5.copy(screenWidth = 800, screenHeight = 900, xdpi = 160, ydpi = 160, density = Density.MEDIUM)

/** One colour for the camera's picture. */
@Composable internal fun Plain(colour: Long) = Canvas(Modifier.fillMaxSize()) { drawRect(Color(colour)) }

/** The stories' stand-in for a camera's picture: a wall, and a label with a code on it, to the left of the middle. */
@Composable internal fun Wall() = Canvas(Modifier.fillMaxSize()) {
    drawRect(Color(0xFF4A5562))
    for (i in 1..3) drawRect(Color(0xFF39434E), Offset(0f, size.height * i / 4), Size(size.width, 3f))
    val label = Size(110f * density, 110f * density)
    drawRoundRect(Color(0xFFE4E7EA), Offset(size.width * 0.3f, size.height * 0.4f), label, CornerRadius(16f * density))
    drawRect(Color(0xFF17191C), Offset(size.width * 0.3f + 18 * density, size.height * 0.4f + 18 * density), Size(24 * density, 24 * density))
}

internal fun LiveSemantics.bars(status: Int = 0, navigation: Int = 0, left: Int = 0, right: Int = 0) {
    val density = view.resources.displayMetrics.density
    fun of(left: Int, top: Int, right: Int, bottom: Int) = Insets.of((left * density).toInt(), (top * density).toInt(), (right * density).toInt(), (bottom * density).toInt())
    view.dispatchApplyWindowInsets(
        WindowInsets.Builder()
            .setInsets(WindowInsets.Type.statusBars(), of(0, status, 0, 0))
            .setInsets(WindowInsets.Type.navigationBars(), of(0, 0, 0, navigation))
            .setInsets(WindowInsets.Type.displayCutout(), of(left, 0, right, 0))
            .build()
    )
}

/**
 * How well white words in [box] read on what is drawn round them: for each
 * point of a letter's edge, the darkest within 1.5 dp of it, which is past the
 * edge's own soft pixels; the contrast nine in ten of them reach.
 */
internal fun PartDrawing.whiteWordsRead(box: Rect): Double {
    fun red(x: Float, y: Float) = at(x, y) shr 16 and 0xFF
    val step = 0.5f
    val seen = mutableListOf<Int>()
    var y = box.top
    while (y < box.bottom) {
        var x = box.left
        while (x < box.right) {
            val near = listOf(-step to 0f, step to 0f, 0f to -step, 0f to step)
            if (red(x, y) == 255 && near.any { (dx, dy) -> red(x + dx, y + dy) < 255 }) {
                seen += near.minOf { (dx, dy) -> (1..3).minOf { red(x + dx * it, y + dy * it) } }
            }
            x += step
        }
        y += step
    }
    check(seen.size > 50) { "no white words in $box" }
    val ground = seen.sorted()[seen.size * 9 / 10] / 255.0
    val light = if (ground <= 0.03928) ground / 12.92 else ((ground + 0.055) / 1.055).pow(2.4)
    return 1.05 / (light + 0.05)
}
