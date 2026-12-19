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
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldEdge
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * FileUpload's button form in a status draws one outline, the Button's own
 * at its 44dp edge, in the status's colour, as React's `border-destructive`
 * swaps the outline's colour (GAP-376). It drew two: the status's edge on
 * the 48dp box Material's minimum interactive size lays round the button,
 * 2dp above and below the Button's own 1dp outline, which kept its theme
 * colour.
 */
class KozmosFileUploadButtonEdgeTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val noPicker = object : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {}
        }
    }

    /** What one status's button drew: the status's edge's box, in dp, and the Button's own outline colour seen on its edge. */
    private class Edges(val danger: Pair<Float, Float>?, val ownOutlineOnTheEdge: Int)

    private fun drawn(dark: Boolean, status: KozmosInputStatus): Edges {
        var canvas = IntSize(1, 1)
        var density = 1f
        var edge = 0
        var own = 0
        val drawn = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark, LocalActivityResultRegistryOwner provides noPicker) {
                KozmosMaterialTheme {
                    density = LocalDensity.current.density
                    edge = checkNotNull(status.fieldEdge).toArgb()
                    own = KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle.toArgb()
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0).onGloballyPositioned { canvas = it.size }) {
                        Box(Modifier.padding(24.dp)) {
                            KozmosFileUpload(variant = KozmosFileUploadVariant.Button, status = status) {}
                        }
                    }
                }
            }
        }
        // Pixels per dp in the drawn frame, which Paparazzi scales.
        val scale = drawn.width.toFloat() / canvas.width * density
        var top = Int.MAX_VALUE
        var bottom = -1
        var left = Int.MAX_VALUE
        var right = -1
        for (y in 0 until drawn.height) for (x in 0 until drawn.width) {
            if (DrawnPixels.matches(drawn.argb(x, y), edge, 6)) {
                if (y < top) top = y
                if (y > bottom) bottom = y
                if (x < left) left = x
                if (x > right) right = x
            }
        }
        if (bottom < 0) return Edges(null, 0)
        // Down the middle of the button, from the status's edge's top to 4dp
        // under it: the Button's own outline would be 2dp under a second edge.
        val middle = (left + right) / 2
        var ownSeen = 0
        for (y in top..(top + (4 * scale).toInt()).coerceAtMost(drawn.height - 1)) {
            if (DrawnPixels.matches(drawn.argb(middle, y), own, 12)) ownSeen++
        }
        return Edges((bottom - top + 1) / scale to (right - left + 1) / scale, ownSeen)
    }

    @Test fun theButtonFormInAStatusDrawsOneOutlineAtItsOwnEdge() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            for (status in listOf(KozmosInputStatus.Error, KozmosInputStatus.Warning, KozmosInputStatus.Success)) {
                val drawn = drawn(dark, status)
                val box = drawn.danger
                val theme = if (dark) "dark" else "light"
                if (box == null) {
                    wrong += "$status, $theme: no edge in the status's colour"
                    continue
                }
                if (kotlin.math.abs(box.first - 44f) > 1f) {
                    wrong += "$status, $theme: the status's edge is ${box.first}dp tall, not the Button's 44"
                }
                if (drawn.ownOutlineOnTheEdge > 0) {
                    wrong += "$status, $theme: the Button's own outline colour is drawn under the status's edge"
                }
            }
        }
        assertEquals("the button form's outline in a status", emptyList<String>(), wrong)
    }
}

