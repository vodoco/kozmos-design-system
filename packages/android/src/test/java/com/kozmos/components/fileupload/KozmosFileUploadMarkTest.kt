package com.kozmos.components.fileupload

import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.core.app.ActivityOptionsCompat
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.android.resources.Density
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs
import kotlin.math.max

/**
 * The drop area and the button draw Pointr's upload-01, as React's draw
 * `Upload01` (`FILE_UPLOAD_DROPZONE_ICON_CLASS`, 28, and
 * `FILE_UPLOAD_BUTTON_ICON_CLASS`, 16). Compose drew Material's UploadFile,
 * a filled page with an arrow, at 32 and 16. Each mark is compared, pixel by
 * pixel, with upload-01 drawn alone at React's size in the mark's own ink.
 *
 * Drawn at 1x, where a dp is a pixel.
 */
class KozmosFileUploadMarkTest {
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

    private fun distance(a: Int, b: Int): Int =
        max(abs((a shr 16 and 0xFF) - (b shr 16 and 0xFF)), max(abs((a shr 8 and 0xFF) - (b shr 8 and 0xFF)), abs((a and 0xFF) - (b and 0xFF))))

    /** Draws [content] on background/0 and returns what was drawn, with the page's colour. */
    private fun draw(dark: Boolean, content: @Composable () -> Unit): Pair<DrawnPixels, Int> {
        var page = 0
        val pixels = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark, LocalActivityResultRegistryOwner provides noPicker) {
                KozmosMaterialTheme {
                    page = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                        Box(Modifier.padding(24.dp)) { content() }
                    }
                }
            }
        }
        return pixels to page
    }

    /** The box of what is not the page, inset by [inset]: 12 is clear of the drop area's 20 corner, 6 of the button's. */
    private fun box(pixels: DrawnPixels, page: Int, inset: Int): IntArray? {
        var left = Int.MAX_VALUE; var top = Int.MAX_VALUE; var right = -1; var bottom = -1
        for (y in 0 until pixels.height) for (x in 0 until pixels.width) {
            if (!DrawnPixels.matches(pixels.argb(x, y), page, 6)) {
                if (x < left) left = x; if (x > right) right = x
                if (y < top) top = y; if (y > bottom) bottom = y
            }
        }
        return if (right < 0) null else intArrayOf(left + inset, top + inset, right - inset, bottom - inset)
    }

    /**
     * The first run of rows ([byRows]) or columns with ink in [region], and
     * its pixels at least half way from the page to the ink, from their own
     * top left: the mark, above the drop area's words or before the
     * button's.
     */
    private fun firstMark(pixels: DrawnPixels, page: Int, region: IntArray, byRows: Boolean): Pair<Int, Set<Pair<Int, Int>>> {
        val (l, t, r, b) = region.toList()
        fun inked(x: Int, y: Int) = distance(pixels.argb(x, y), page) > 40
        val lines = if (byRows) (t..b) else (l..r)
        val across = if (byRows) (l..r) else (t..b)
        val hit = lines.filter { line -> across.any { if (byRows) inked(it, line) else inked(line, it) } }
        if (hit.isEmpty()) return 0 to emptySet()
        val first = hit.first()
        var last = first
        while (last + 1 in hit) last++
        val points = (if (byRows) (l..r).flatMap { x -> (first..last).map { y -> x to y } } else (first..last).flatMap { x -> (t..b).map { y -> x to y } })
        val ink = points.maxByOrNull { (x, y) -> distance(pixels.argb(x, y), page) }!!.let { (x, y) -> pixels.argb(x, y) }
        val reach = distance(ink, page)
        val mask = points.filter { (x, y) -> distance(pixels.argb(x, y), page) * 2 >= reach }
        val left = mask.minOf { it.first }; val top = mask.minOf { it.second }
        return ink to mask.map { (x, y) -> (x - left) to (y - top) }.toSet()
    }

    /** upload-01 drawn alone at [size] in [ink], as a mask from its own top left. */
    private fun upload01(dark: Boolean, size: Dp, ink: Int): Set<Pair<Int, Int>> {
        val (pixels, page) = draw(dark) {
            Icon(KozmosPointrIcons.Upload01, contentDescription = null, tint = Color(ink), modifier = Modifier.size(size))
        }
        val region = checkNotNull(box(pixels, page, 0)) { "upload-01 drew nothing" }
        return firstMark(pixels, page, region, byRows = true).second
    }

    private fun shared(a: Set<Pair<Int, Int>>, b: Set<Pair<Int, Int>>): Float =
        (a intersect b).size.toFloat() / max((a union b).size, 1)

    @Test fun theDropAreaAndTheButtonDrawUpload01AtReactsSizes() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            // The drop area: its mark is the first ink under its edge, above its words.
            val (area, areaPage) = draw(dark) { KozmosFileUpload {} }
            val areaBox = checkNotNull(box(area, areaPage, 12))
            val (areaInk, areaMark) = firstMark(area, areaPage, areaBox, byRows = true)
            val areaShared = shared(areaMark, upload01(dark, 28.dp, areaInk))
            if (areaShared < 0.85f) wrong += "the drop area, $theme: its mark is not Pointr's upload-01 at 28: ${(areaShared * 100).toInt()}% of their pixels shared"
            // The button: its mark is the first ink inside its outline, before its words.
            val (button, buttonPage) = draw(dark) { KozmosFileUpload(variant = KozmosFileUploadVariant.Button) {} }
            val buttonBox = checkNotNull(box(button, buttonPage, 6))
            val (buttonInk, buttonMark) = firstMark(button, buttonPage, buttonBox, byRows = false)
            val buttonShared = shared(buttonMark, upload01(dark, 16.dp, buttonInk))
            if (buttonShared < 0.85f) wrong += "the button, $theme: its mark is not Pointr's upload-01 at 16: ${(buttonShared * 100).toInt()}% of their pixels shared"
        }
        assertEquals("FileUpload marks that are not React's upload-01", emptyList<String>(), wrong)
    }
}
