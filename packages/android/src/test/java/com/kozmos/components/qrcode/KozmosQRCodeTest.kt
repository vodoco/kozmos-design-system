package com.kozmos.components.qrcode

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.absolutePadding
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.AbsoluteAlignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.android.resources.Density
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.drawn
import com.kozmos.components.filmPart
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** What is drawn of a code, pixel by pixel, and what TalkBack is given (GAP-126). */
class KozmosQRCodeTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, snapshotHandler = frames.handler)

    private val route = "https://example.com/r/4x9k2"
    private val opens = "Opens the route on your phone"

    /** A screen of [scale] pixels to a dp, and no more than 1,000 of them: Paparazzi scales a larger one. */
    private fun screenAt(scale: Int) = paparazzi.unsafeUpdateConfig(
        SMALL_PHONE.copy(screenWidth = 960, screenHeight = 1000, xdpi = 160 * scale, ydpi = 160 * scale, density = if (scale == 2) Density.XHIGH else Density.XXHIGH)
    )

    /** The [wide] by [tall] pixels the code is given, 16 in from the page's corner: black `#`, white `.`, anything else `?`. */
    private fun painted(scale: Int, wide: Int, tall: Int = wide, dark: Boolean = false, rtl: Boolean = false, code: @Composable () -> Unit): List<String> {
        screenAt(scale)
        val page = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark, LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground50), AbsoluteAlignment.TopLeft) {
                        Box(Modifier.absolutePadding(left = 16.dp, top = 16.dp)) { code() }
                    }
                }
            }
        }
        assertEquals("the screen's own pixels", 960 to 1000, page.width to page.height)
        return List(tall) { y -> String(CharArray(wide) { x -> page.mark(16 * scale + x, 16 * scale + y) }) }
    }

    private fun DrawnPixels.mark(x: Int, y: Int) = when (argb(x, y)) {
        0xFF000000.toInt() -> '#'
        0xFFFFFFFF.toInt() -> '.'
        else -> '?'
    }

    /** The code inside its light edge, and how wide that is: top, left, bottom, right. */
    private fun inside(tile: List<String>): Pair<List<String>, List<Int>> {
        val rows = tile.indices.filter { '#' in tile[it] }
        val left = rows.minOf { tile[it].indexOf('#') }
        val right = rows.maxOf { tile[it].lastIndexOf('#') }
        return tile.slice(rows.first()..rows.last()).map { it.substring(left, right + 1) } to
            listOf(rows.first(), left, tile.size - 1 - rows.last(), tile[0].length - 1 - right)
    }

    /** Every pixel the code should have: each of the encoder's squares as [square] by [square] of them. */
    private fun wanted(square: Int, level: KozmosQRErrorCorrection = KozmosQRErrorCorrection.Medium): List<String> {
        val squares = encodeQR(route, level)
        return List(squares.size * square) { y ->
            String(CharArray(squares.size * square) { x -> if (squares.isDark(x / square, y / square)) '#' else '.' })
        }
    }

    @Test fun everyPixelIsTheEncodersInLightAndDarkAndRightToLeft() {
        for ((scale, square) in listOf(2 to 7, 3 to 10)) for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            val on = "${scale}x, dark $dark, rtl $rtl"
            val (squares, edges) = inside(painted(scale, 132 * scale, dark = dark, rtl = rtl) { KozmosQRCode(route, opens) })
            assertEquals(on, wanted(square), squares)
            assertTrue("$on: four light squares on every side: $edges", edges.all { it >= 4 * square })
        }
    }

    @Test fun theTileIsWhiteToItsEdgesInDarkButForItsCorners() {
        val tile = painted(2, 264, dark = true) { KozmosQRCode(route, opens) }
        assertEquals(30, inside(tile).second.min())
        // A corner of 8: the dark at its very tip, and white 3 in from both edges.
        for ((x, y) in listOf(0 to 0, 263 to 0, 0 to 263, 263 to 263)) assertEquals("$x, $y", '?', tile[y][x])
        for ((x, y) in listOf(6 to 6, 257 to 6, 6 to 257, 257 to 257)) assertEquals("$x, $y", '.', tile[y][x])
        for (along in 16 until 248) {
            assertEquals("$along", "....", String(charArrayOf(tile[0][along], tile[263][along], tile[along][0], tile[along][263])))
        }
    }

    @Test fun eachLevelIsItsOwnCode() {
        for (level in KozmosQRErrorCorrection.entries) {
            val (squares, _) = inside(painted(2, 264) { KozmosQRCode(route, opens, errorCorrection = level) })
            assertEquals("$level", wanted(264 / (encodeQR(route, level).size + 8), level), squares)
        }
    }

    @Test fun whereNotOnePixelFitsASquareTheCodeIsStillInsideItsTile() {
        // 37 squares in 32 pixels.
        val tile = painted(2, 32) { KozmosQRCode(route, opens, size = 16.dp) }
        val (_, edges) = inside(tile)
        assertTrue("an edge on every side: $edges", edges.all { it in 2..4 })
        assertTrue("no grey between squares", tile.drop(4).dropLast(4).none { '?' in it.drop(4).dropLast(4) })
    }

    @Test fun inLessRoomItIsASmallerTileAndInMoreItIsInTheMiddle() {
        val narrow = painted(2, 200, 264) { Box(Modifier.width(100.dp)) { KozmosQRCode(route, opens) } }
        assertEquals(wanted(5), inside(narrow).first)
        val wide = painted(2, 400, 264) { Box(Modifier.width(200.dp)) { KozmosQRCode(route, opens, Modifier.fillMaxWidth()) } }
        val (squares, edges) = inside(wide)
        assertEquals(wanted(7), squares)
        assertEquals("68 of the page each side", listOf(30, 98), listOf(edges[0], edges[1]))
    }

    @Test fun noTextAndOneNoCodeHoldsDrawNothing() {
        for (text in listOf("", "x".repeat(2332))) {
            val drawn = paparazzi.filmPart(frames, 200, content = { KozmosQRCode(text, opens) })
            assertNull("${text.length}", drawn.extent())
            assertTrue("${text.length}", drawn.tree.merged.none { it.description != null })
        }
    }

    @Test fun talkBackFindsOneImageWithTheName() {
        val drawn = paparazzi.filmPart(frames, 200, content = { KozmosQRCode(route, opens) })
        val node = drawn.tree.merged.single { it.description != null || it.texts.isNotEmpty() || it.click != null }
        assertEquals(opens, node.description)
        assertEquals(Role.Image, node.role)
        assertNull("nothing to press", node.click)
        assertEquals("the whole tile", 132f to 132f, drawn.boxOf(node).let { it.width to it.height })
    }
}
