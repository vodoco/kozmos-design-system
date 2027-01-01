package com.kozmos.components.hotspot

import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.ReadSemantics
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tourstep.KozmosTourStep
import com.kozmos.components.tourstep.kozmosTourTarget
import com.kozmos.components.tourstep.rememberKozmosTourTarget
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-324: a dot on the corner of the control to press. Read off what is
 * drawn: its sizes, its colours and its times are the web's.
 */
class KozmosHotspotTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private var density = 1f
    private var theme = Color.Unspecified

    /** The last frame of [millis] of it, [content] 100 in from the top left of a white page, or a black one. */
    private fun film(
        millis: Long,
        dark: Boolean = false,
        rtl: Boolean = false,
        scale: Float = 1f,
        content: @Composable () -> Unit,
        script: suspend LiveSemantics.() -> Unit = {}
    ): PartDrawing {
        var canvas = IntSize(1, 1)
        var page = 0
        var drawn: ReadSemantics? = null
        frames.last = null
        paparazzi.live(durationMillis = millis, content = {
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalKozmosAnimatorScale provides scale,
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
            ) {
                KozmosMaterialTheme {
                    density = LocalDensity.current.density
                    theme = KozmosThemeTokens.primitivesColorsTheme500
                    page = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
                    Box(Modifier.fillMaxSize().onSizeChanged { canvas = it }.background(KozmosThemeTokens.primitivesColorsBackground0)) { content() }
                }
            }
        }) {
            view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
            (view.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
            script()
            drawn = read()
        }
        val pixels = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
        return PartDrawing(pixels, checkNotNull(drawn), pixels.width.toFloat() / canvas.width * density, density, page)
    }

    /** What marks a place and draws nothing: 80 by 44, 100 in and 100 down from [PartDrawing]'s 16. */
    @Composable private fun Marked(modifier: Modifier = Modifier, visible: Boolean = true, control: Modifier = Modifier) =
        Box(Modifier.padding(116.dp).then(modifier).size(80.dp, 44.dp).kozmosHotspot(visible).then(control))

    private fun PartDrawing.is_(x: Float, y: Float, opacity: Float, ground: Int = page, by: Int = 5) =
        DrawnPixels.matches(at(x, y), theme.copy(alpha = opacity).compositeOver(Color(ground)).toArgb(), by)

    /** How much of theme 500 is at a point of the page. */
    private fun PartDrawing.strength(x: Float, y: Float): Float {
        fun red(argb: Int) = argb shr 16 and 0xFF
        return (red(at(x, y)) - red(page)) / (red(theme.toArgb()) - red(page)).toFloat()
    }

    /** CSS's own numbers: `cubic-bezier(0.42, 0, 0.58, 1)` at each time over 1.6 s for the size, and over 1.2 s for the fade. */
    @Test fun aRippleGrowsAndFadesAsTheWebs() {
        for ((millis, across, opacity) in listOf(
            Triple(0f, 8f, 0.35f), Triple(400f, 11.1f, 0.2689f), Triple(700f, 17.44f, 0.1256f),
            Triple(1000f, 24.97f, 0.0196f), Triple(1200f, 28.9f, 0f), Triple(1500f, 31.8f, 0f), Triple(2300f, 17.44f, 0.1256f)
        )) {
            assertEquals("$millis ms: across", across, KozmosHotspotLook.across(millis).value, 0.05f)
            assertEquals("$millis ms: opacity", opacity, KozmosHotspotLook.opacity(millis), 0.001f)
        }
    }

    @Test fun atRestItIsADotOfEightInACircleOfTwentyFourOnTheCorner() {
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            val on = "dark $dark, rtl $rtl"
            val drawn = film(100, dark, rtl, scale = 0f, content = { Marked() })
            val circle = checkNotNull(drawn.extent()) { on }
            assertEquals("$on: 24 across", 24f, circle.width, 0.7f)
            assertEquals("$on: 24 tall", 24f, circle.height, 0.7f)
            assertEquals("$on: its middle on the control's top", 100f, circle.center.y, 0.5f)
            // Right to left, the box is 116 in from the other side.
            val corner = if (rtl) drawn.sheet.right - 116f - 80f else 180f
            assertEquals("$on: at the line's end", corner, circle.center.x, 0.5f)
            val dot = checkNotNull(drawn.extent { DrawnPixels.matches(it, theme.toArgb(), 6) })
            assertEquals("$on: the dot is 8 across", 8f, dot.width, 0.7f)
            assertEquals("$on: in the middle", circle.center.x, dot.center.x, 0.5f)
            assertTrue("$on: the circle is a quarter of the colour", drawn.is_(circle.center.x, circle.center.y - 8f, 0.25f))
        }
    }

    /** The three: at each time, how wide the ripple is and how strong, and no circle round it. */
    @Test fun itRipplesThreeTimesAsItArrivesAndThenTheCircleStays() {
        // A frame or two pass before the first is timed.
        val late = 70f
        for (at in listOf(700f, 900f, 700f + 1600f, 700f + 3200f)) {
            val drawn = film(at.toLong(), content = { Marked() })
            val ripple = checkNotNull(drawn.extent { !DrawnPixels.matches(it, drawn.page, 2) })
            val widest = KozmosHotspotLook.across(at).value
            assertTrue("$at ms: ${ripple.width} across, for $widest", ripple.width in KozmosHotspotLook.across(at - late).value - 1f..widest + 0.7f)
            val strength = drawn.strength(180f, 100f - 6.5f)
            assertTrue("$at ms: $strength strong", strength in KozmosHotspotLook.opacity(at) - 0.02f..KozmosHotspotLook.opacity(at - late) + 0.02f)
        }
        val rest = film(1500, content = { Marked() })
        assertEquals("between two, the dot alone", 8f, checkNotNull(rest.extent()).width, 0.7f)
        val done = film(5000, content = { Marked() })
        assertEquals("after three, the circle", 24f, checkNotNull(done.extent()).width, 0.7f)
        assertEquals("at a quarter", 0.25f, done.strength(180f, 92f), 0.02f)
    }

    @Test fun withTheAnimationsOffItIsStillAndAsksForNoFrame() {
        var waits = true
        film(300, scale = 0f, content = { Marked() }) {
            frames(4)
            waits = hasPendingWork
        }
        assertTrue("nothing waits for a frame", !waits)
        val drawn = film(700, scale = 0f, content = { Marked() })
        assertEquals("no ripple, the circle", 24f, checkNotNull(drawn.extent()).width, 0.7f)
    }

    /** A phone whose animations take twice as long. */
    @Test fun itKeepsThePhonesOwnPace() {
        val slow = film(1400, scale = 2f, content = { Marked() })
        val width = checkNotNull(slow.extent { !DrawnPixels.matches(it, slow.page, 2) }).width
        assertTrue("$width", width in KozmosHotspotLook.across(660f).value - 1f..KozmosHotspotLook.across(700f).value + 0.7f)
    }

    private fun LiveSemantics.mouse(at: Offset, action: Int) {
        val now = SystemClock.uptimeMillis()
        val event = MotionEvent.obtain(
            now, now, action, 1,
            arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = MotionEvent.TOOL_TYPE_MOUSE }),
            arrayOf(MotionEvent.PointerCoords().apply { x = at.x; y = at.y; pressure = 1f; size = 1f }),
            0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_MOUSE, 0
        )
        view.dispatchGenericMotionEvent(event)
        event.recycle()
    }

    @Test fun hoveredOrFocusedItRipplesOnceMoreWithItsCircle() {
        val middle = { Offset(156f * density, 138f * density) }
        // 150 frames are the 5 s of the arrival; the ripple is 0.8 s old at the end, and 1.6 s later it is over.
        for ((name, ask) in listOf<Pair<String, suspend LiveSemantics.() -> Unit>>(
            "hovered" to { mouse(middle(), MotionEvent.ACTION_HOVER_ENTER) },
            "focused" to { checkNotNull(read().unmerged.single { it.tag == "control" }.requestFocus).invoke() }
        )) {
            fun after(millis: Long, times: Int = 1) = film(5000 + millis, content = { Marked(control = Modifier.testTag("control").focusable()) }) {
                frames(149)
                repeat(times) { ask(); frames(1) }
            }
            // A pointer that stays, or one that comes again while it ripples, starts no other.
            for (times in listOf(1, 2)) {
                val drawn = after(1000, times)
                val width = checkNotNull(drawn.extent { !DrawnPixels.matches(it, drawn.page, 2) }).width
                assertTrue("$name: $width across a second on", width in 24.5f - 1f..KozmosHotspotLook.across(1000f).value + 0.7f)
                assertTrue("$name: over the circle", drawn.strength(180f, 92f) >= 0.25f)
            }
            val young = after(700)
            assertTrue("$name: stronger where both are: ${young.strength(180f, 94f)}", young.strength(180f, 94f) > 0.3f)
            assertEquals("$name: then the circle again", 0.25f, after(2000).strength(180f, 92f), 0.02f)
        }
    }

    @Test fun itFadesOutAndComesBackRippling() {
        var visible by mutableStateOf(true)
        fun leaving(millis: Long, scale: Float = 1f): PartDrawing {
            visible = true
            return film(5000 + millis, scale = scale, content = { Marked(visible = visible) }) {
                frames(149)
                visible = false
            }
        }
        val half = leaving(170)
        val strength = half.strength(180f, 100f)
        assertTrue("part way out: $strength", strength in 0.05f..0.95f)
        assertEquals("the dot and its circle fade as one", strength * 0.25f, half.strength(180f, 92f), 0.03f)
        assertNull("gone", leaving(300).extent())
        assertNull("with the animations off, at once", leaving(70, scale = 0f).extent())
        visible = true
        val back = film(6500, content = { Marked(visible = visible) }) {
            frames(149)
            visible = false
            frames(20)
            visible = true
        }
        assertTrue("back: it ripples, with no circle", back.strength(180f, 88.5f) < 0.2f)
        visible = false
        assertNull("never shown", film(300, content = { Marked(visible = visible) }).extent())
    }

    @Test fun itGoesWhereItsControlGoesInTheSameFrame() {
        var down by mutableIntStateOf(0)
        for (moved in listOf(0, 60)) {
            down = 0
            // The last frame but one: what the frame that lays the control out draws.
            val drawn = film(300, scale = 0f, content = { Marked(Modifier.offset(y = down.dp)) }) { frames(5); down = moved }
            assertEquals("$moved down", 100f + moved, checkNotNull(drawn.extent()).center.y, 0.5f)
        }
        var there by mutableStateOf(true)
        assertNull("and leaves with it", film(300, scale = 0f, content = { if (there) Marked() }) { frames(4); there = false }.extent())
    }

    @Test fun scrolledOutOfItsListItIsNotDrawn() {
        // A list 100 tall, 100 down; the control 60 down it.
        fun scrolled(by: Int): Rect? = film(100, scale = 0f, content = {
            val state = ScrollState((by * density).toInt())
            Box(Modifier.padding(top = 116.dp, start = 116.dp)) {
                Column(Modifier.size(100.dp, 100.dp).verticalScroll(state)) {
                    Box(Modifier.height(60.dp))
                    Box(Modifier.size(40.dp).kozmosHotspot())
                    Box(Modifier.height(400.dp))
                }
            }
        }).extent()
        assertEquals("in view", 160f, checkNotNull(scrolled(0)).center.y, 0.5f)
        assertEquals("its corner at the list's edge: whole, over it", 24f, checkNotNull(scrolled(60)).height, 0.7f)
        assertNull("its corner scrolled out, the control still in part", scrolled(80))
        assertNull("all of it", scrolled(200))
    }

    @Test fun aCardThatCutsWhatIsInItDoesNotCutTheDot() {
        val drawn = film(100, scale = 0f, content = {
            Box(Modifier.padding(100.dp).clip(RoundedCornerShape(16.dp))) { Box(Modifier.size(44.dp).kozmosHotspot()) }
        })
        assertEquals(24f, checkNotNull(drawn.extent()).width, 0.7f)
        assertEquals(24f, checkNotNull(drawn.extent()).height, 0.7f)
    }

    /** A Kozmos button of 44 stands in the 48 a finger is given. */
    @Test fun onAButtonItIsOnTheCornerTheReaderSees() {
        val drawn = film(100, scale = 0f, content = {
            Box(Modifier.padding(116.dp)) { KozmosButton(onClick = {}, modifier = Modifier.testTag("button").kozmosHotspot()) { Text("Draw a room") } }
        })
        val button = drawn.boxOf(drawn.tree.unmerged.single { it.tag == "button" })
        assertEquals("as it is drawn", 44f, button.height, 0.5f)
        // The still circle's top, over the page.
        val top = generateSequence(button.top - 20f) { it + 0.25f }.first { drawn.strength(button.right, it) > 0.12f }
        assertEquals(button.top - 12f, top, 0.6f)
    }

    @Test fun itIsOverATourStepsDimAndUnderItsCard() {
        @Composable fun Tour(hotspot: Boolean, under: Boolean) = Box(Modifier.fillMaxSize()) {
            val room = rememberKozmosTourTarget()
            val marked = if (hotspot) Modifier.kozmosHotspot() else Modifier
            Box(Modifier.padding(60.dp).size(80.dp, 44.dp).kozmosTourTarget(room).then(if (under) Modifier else marked))
            // Another control, where the step's card is.
            if (under) Box(Modifier.padding(start = 100.dp, top = 170.dp).size(60.dp, 44.dp).then(marked))
            KozmosTourStep(title = "Draw a room", target = room, body = "Press each corner.", onNext = {})
        }
        val dimmed = film(600, scale = 0f, content = { Tour(hotspot = false, under = false) })
        val drawn = film(600, scale = 0f, content = { Tour(hotspot = true, under = false) })
        // Its corner is at 140, 60 on the page: 124, 44 here. The circle reaches out of the hole at its top right.
        val out = Offset(124f + 7.5f, 44f - 7.5f)
        val scrim = dimmed.at(out.x, out.y)
        assertTrue("the dim is there without it", !DrawnPixels.matches(scrim, dimmed.page, 20))
        assertTrue("the circle is over the dim", drawn.is_(out.x, out.y, 0.25f, ground = scrim))
        assertTrue("the dot is whole", drawn.is_(124f, 44f, 1f))

        val (bare, covered) = listOf(false, true).map { film(600, scale = 0f, content = { Tour(it, under = true) }) }
        val card = checkNotNull(covered.tree.merged.firstOrNull { it.paneTitle != null }) { "no card" }.let(covered::boxOf)
        val corner = Offset(160f - 16f, 170f - 16f)
        assertTrue("the control's corner is under the card: $corner in $card", card.deflate(20f).contains(corner))
        for (x in -12..12 step 3) for (y in -12..12 step 3) {
            assertEquals("the card is over it at $x, $y", bare.at(corner.x + x, corner.y + y), covered.at(corner.x + x, corner.y + y))
        }
    }

    @Test fun talkBackHearsNothingOfItAndItTakesNoTouch() {
        val said = listOf(false, true).map { hotspot ->
            film(300, content = { Box(Modifier.padding(116.dp)) { KozmosButton(onClick = {}, modifier = if (hotspot) Modifier.kozmosHotspot() else Modifier) { Text("Draw a room") } } }).tree.unmerged.map { it.copy(click = null, requestFocus = null, textLayout = null) }
        }
        assertEquals("the same nodes, saying the same", said[0].map { listOf(it.texts, it.role, it.description, it.frame) }, said[1].map { listOf(it.texts, it.role, it.description, it.frame) })

        var under = 0
        var control = 0
        film(600, content = {
            CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                Box(Modifier.size(300.dp).clickable { under++ })
                Box(Modifier.padding(116.dp).size(80.dp, 60.dp).kozmosHotspot().clickable { control++ })
            }
        }) {
            press(Offset((196f + 3f) * density, (116f - 3f) * density), Press.Pointer)
            assertEquals("on the dot, past the control: what is under it", 1 to 0, under to control)
            press(Offset((196f - 3f) * density, (116f + 3f) * density), Press.Pointer)
            assertEquals("on the dot, in the control: the control", 1 to 1, under to control)
        }
    }
}
