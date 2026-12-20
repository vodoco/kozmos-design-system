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
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.app.ActivityOptionsCompat
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.android.resources.Density
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.sqrt

/**
 * The drop area is React's (`fileUploadDropzoneClass`), at rest and in each
 * status: at least 144 tall (`min-h-36`), rounded the container radius, 20
 * (`rounded-container`), filled background/0 (`bg-background`), and padded
 * 16 across and 24 down inside its 1 wide edge (`border px-4 py-6`), so its
 * words start 17 and 25 in from its outer edge, as React's do with
 * border-box sizing. Its mark is 12 above its words (`mb-3`), and its words,
 * the browse action, are React's `FILE_UPLOAD_DROPZONE_BROWSE_CLASS`:
 * `font-semibold text-foreground`, at `text-sm`, 14 on a 20 line.
 * Compose drew it 120 tall, rounded 16, unfilled and unpadded, 8 between
 * its mark and words, which were medium and muted.
 *
 * Drawn at 1x, where a dp is a pixel.
 */
class KozmosFileUploadDropAreaTest {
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

    /** A page no token draws, to tell the drop area's fill from it. */
    private val elsewhere = Color(0xFFFF00FF)

    /** Words that wrap at the padding, a word's width at most from it. */
    private val long = List(36) { "aa" }.joinToString(" ")

    private fun distance(a: Int, b: Int): Int =
        max(abs((a shr 16 and 0xFF) - (b shr 16 and 0xFF)), max(abs((a shr 8 and 0xFF) - (b shr 8 and 0xFF)), abs((a and 0xFF) - (b and 0xFF))))

    /** Draws [content] 24 in on a page of [page], background/0 unless given: what was drawn and the page's colour. */
    private fun draw(dark: Boolean, page: Color? = null, content: @Composable () -> Unit): Pair<DrawnPixels, Int> {
        var ground = 0
        val pixels = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark, LocalActivityResultRegistryOwner provides noPicker) {
                KozmosMaterialTheme {
                    val colour = page ?: KozmosThemeTokens.primitivesColorsBackground0
                    ground = colour.toArgb()
                    Box(Modifier.fillMaxSize().background(colour)) {
                        Box(Modifier.padding(24.dp)) { content() }
                    }
                }
            }
        }
        return pixels to ground
    }

    /** The box, left, top, right and bottom, of what is not the page; null when nothing is. */
    private fun box(pixels: DrawnPixels, page: Int, where: (Int) -> Boolean = { distance(it, page) > 6 }): IntArray? {
        var left = Int.MAX_VALUE; var top = Int.MAX_VALUE; var right = -1; var bottom = -1
        for (y in 0 until pixels.height) for (x in 0 until pixels.width) {
            if (where(pixels.argb(x, y))) {
                if (x < left) left = x; if (x > right) right = x
                if (y < top) top = y; if (y > bottom) bottom = y
            }
        }
        return if (right < 0) null else intArrayOf(left, top, right, bottom)
    }

    /**
     * A corner's radius, read from the silhouette: in each row 2 to 8 in from
     * the corner, the first pixel well off the page lies on a circle of the
     * radius r round (r, r), so r = x + y + √(2xy).
     */
    private fun radius(pixels: DrawnPixels, page: Int, box: IntArray, topLeft: Boolean): Float {
        val (l, t, r, b) = box.toList()
        val estimates = (2..8).mapNotNull { dy ->
            val y = if (topLeft) t + dy else b - dy
            val xs = if (topLeft) (l..l + 30) else (r downTo r - 30)
            xs.firstOrNull { x -> distance(pixels.argb(x, y), page) > 64 }?.let { x ->
                val px = abs(x - if (topLeft) l else r) + 0.5f
                val py = dy + 0.5f
                px + py + sqrt(2f * px * py)
            }
        }.sorted()
        return if (estimates.isEmpty()) 0f else estimates[estimates.size / 2]
    }

    /** Runs of rows with ink in [region], top to bottom, each its first and last row. */
    private fun bands(pixels: DrawnPixels, page: Int, region: IntArray): List<IntRange> {
        val (l, t, r, b) = region.toList()
        val inked = (t..b).filter { y -> (l..r).any { x -> distance(pixels.argb(x, y), page) > 40 } }
        val runs = mutableListOf<IntRange>()
        for (y in inked) {
            if (runs.isNotEmpty() && runs.last().last == y - 1) runs[runs.size - 1] = runs.last().first..y else runs += y..y
        }
        return runs
    }

    /** The ink of rows [rows] in columns [l]..[r], the pixel furthest from the page, and its pixels half way to it, from their own top left. */
    private fun mark(pixels: DrawnPixels, page: Int, l: Int, r: Int, rows: IntRange): Pair<Int, Set<Pair<Int, Int>>> {
        val points = (l..r).flatMap { x -> rows.map { y -> x to y } }
        val ink = points.maxByOrNull { (x, y) -> distance(pixels.argb(x, y), page) }!!.let { (x, y) -> pixels.argb(x, y) }
        val reach = distance(ink, page)
        val mask = points.filter { (x, y) -> distance(pixels.argb(x, y), page) * 2 >= reach }
        val left = mask.minOf { it.first }; val top = mask.minOf { it.second }
        return ink to mask.map { (x, y) -> (x - left) to (y - top) }.toSet()
    }

    @Composable private fun browseWords(words: String) = Text(
        words,
        style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
        color = KozmosThemeTokens.primitivesColorsForeground0
    )

    @Test fun theDropAreaIsReactsBoxAtRestAndInEachStatus() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            for (status in KozmosInputStatus.values()) {
                val at = "$status, ${if (dark) "dark" else "light"}"
                var fill = 0
                val (pixels, page) = draw(dark, elsewhere) {
                    fill = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
                    KozmosFileUpload(status = status) {}
                }
                val box = box(pixels, page)
                if (box == null) {
                    wrong += "$at: no drop area drawn"
                    continue
                }
                val (l, t, r, b) = box.toList()
                val height = b - t + 1
                if (height != 144) wrong += "$at: it is $height tall, React's min-h-36 144"
                for (topLeft in listOf(true, false)) {
                    val round = radius(pixels, page, box, topLeft)
                    if (abs(round - 20f) > 1.5f) wrong += "$at: its ${if (topLeft) "top left" else "bottom right"} corner is rounded $round, React's rounded-container 20"
                }
                for (x in listOf(l + 8, r - 8)) {
                    val inside = pixels.argb(x, (t + b) / 2)
                    if (distance(inside, fill) > 3) wrong += "$at: it is filled #${Integer.toHexString(inside)} at ${x - l} in, React's bg-background, background/0 #${Integer.toHexString(fill)}"
                }
            }
        }
        assertEquals("drop areas that are not React's box", emptyList<String>(), wrong)
    }

    @Test fun theDropAreasWordsAreReactsBrowseAction() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            // The reference first: React's browse words drawn alone.
            val (alone, alonePage) = draw(dark) { browseWords("Tap to upload file") }
            val aloneBox = checkNotNull(box(alone, alonePage))
            val (wordsInk, wordsMask) = mark(alone, alonePage, aloneBox[0], aloneBox[2], aloneBox[1]..aloneBox[3])
            val (pixels, page) = draw(dark) { KozmosFileUpload {} }
            val box = checkNotNull(box(pixels, page))
            // Inside the edge, and clear of its corners across.
            val inside = intArrayOf(box[0] + 24, box[1] + 4, box[2] - 24, box[3] - 4)
            val lines = bands(pixels, page, inside)
            if (lines.size != 2) {
                wrong += "$theme: ${lines.size} runs of ink inside it, its mark and its words' 2"
                continue
            }
            val (ink, drawn) = mark(pixels, page, inside[0], inside[2], lines[1])
            if (distance(ink, wordsInk) > 10) wrong += "$theme: its words are #${Integer.toHexString(ink)}, React's text-foreground, foreground/0 #${Integer.toHexString(wordsInk)}"
            val shared = (drawn intersect wordsMask).size.toFloat() / max((drawn union wordsMask).size, 1)
            if (shared < 0.9f) wrong += "$theme: its words share ${(shared * 100).toInt()}% of their pixels with React's text-sm font-semibold"
        }
        assertEquals("drop area words that are not React's browse action", emptyList<String>(), wrong)
    }

    @Test fun theDropAreaIsPaddedAsReacts() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            // The references first: the mark's ink in its 28 box, and the
            // words' ink on their line, each drawn alone.
            val (icon, iconPage) = draw(dark) {
                Icon(KozmosPointrIcons.Upload01, contentDescription = null, tint = KozmosThemeTokens.primitivesColorsForeground400, modifier = Modifier.size(28.dp))
            }
            val iconInk = checkNotNull(box(icon, iconPage))
            val iconAbove = iconInk[1] - 24
            val iconBelow = 24 + 28 - 1 - iconInk[3]
            var lineFill = 0
            val (line, linePage) = draw(dark, elsewhere) {
                lineFill = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
                Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0)) { browseWords("aa") }
            }
            val lineBox = checkNotNull(box(line, linePage))
            val lineInk = checkNotNull(box(line, linePage) { distance(it, linePage) > 6 && distance(it, lineFill) > 40 })
            val wordsAbove = lineInk[1] - lineBox[1]
            val wordsBelow = lineBox[3] - lineInk[3]

            val (pixels, page) = draw(dark) { KozmosFileUpload(browseLabel = long) {} }
            val box = checkNotNull(box(pixels, page))
            val (l, t, r, b) = box.toList()
            // Inside the edge, and clear of its corners across.
            val inside = intArrayOf(l + 24, t + 4, r - 24, b - 4)
            val runs = bands(pixels, page, inside)
            if (runs.size < 3) {
                wrong += "$theme: ${runs.size} runs of ink inside it, its mark and its words' lines"
                continue
            }
            val above = runs.first().first - iconAbove - t
            if (above != 25) wrong += "$theme: its mark's box is $above under its outer edge, React's border 1 and py-6 24"
            val under = (runs[1].first - wordsAbove) - (runs.first().last + iconBelow + 1)
            if (under != 12) wrong += "$theme: its words are $under under its mark, React's mb-3 12"
            val below = b - (runs.last().last + wordsBelow)
            if (below != 25) wrong += "$theme: its words end $below over its outer edge, React's py-6 24 and border 1"
            val words = runs.drop(1)
            val columns = (l + 4..r - 4).filter { x -> words.any { rows -> rows.any { y -> distance(pixels.argb(x, y), page) > 40 } } }
            val fromLeft = columns.first() - l
            val fromRight = r - columns.last()
            if (fromLeft < 17 || fromRight < 17) wrong += "$theme: its words reach $fromLeft and $fromRight from its sides, inside React's border 1 and px-4 16"
            if (fromLeft > 17 + 24 || fromRight > 17 + 24) wrong += "$theme: its words wrap $fromLeft and $fromRight from its sides, a word past React's border 1 and px-4 16"
        }
        assertEquals("drop areas not padded as React's", emptyList<String>(), wrong)
    }
}
