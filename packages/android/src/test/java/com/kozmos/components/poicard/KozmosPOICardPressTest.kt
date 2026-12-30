package com.kozmos.components.poicard

import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.readSemantics
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** A quick card's badges, and the press that chooses its place (GAP-440). */
class KozmosPOICardPressTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val told = mutableListOf<String>()
    private val events = mutableListOf<KozmosAnalyticsEvent>()

    @Composable
    private fun Card(
        onClick: (() -> Unit)? = { told += "place" },
        selectionLabel: String? = null,
        badges: (@Composable () -> Unit)? = null,
        picture: (@Composable () -> Unit)? = { Box(Modifier.fillMaxSize().background(Color.Red).semantics { contentDescription = "The counter" }) }
    ) = KozmosPOICard(
        title = "Quay Bakery", category = "Level 1", modifier = Modifier.testTag("card"),
        description = { Text("Bread and pastries.") }, imageContent = picture,
        actions = { KozmosButton({ told += "go" }) { Text("Go") }; KozmosButton({ told += "share" }) { Text("Share") } },
        onClose = { told += "close" }, badges = badges, onClick = onClick, selectionLabel = selectionLabel
    )

    private fun PartDrawing.words(said: String): Rect = boxOf(tree.unmerged.single { said in it.texts })
    private fun PartDrawing.tagged(tag: String): Rect = boxOf(tree.unmerged.single { it.tag == tag })

    /** 12 under the subtitle and over the description, 8 apart both ways, and a third goes to the next line. */
    @Test fun badgesStandTwelveUnderTheSubtitleEightApartAndWrap() {
        for (onClick in listOf(null, {})) {
            val drawing = paparazzi.drawPart(frames, zoom = 1f) {
                Card(onClick, badges = { for (n in 1..3) Box(Modifier.size(width = 140.dp, height = 24.dp).testTag("badge $n")) })
            }
            val (one, two, three) = (1..3).map { drawing.tagged("badge $it") }
            assertEquals("under the subtitle", 12f, one.top - drawing.words("Level 1").bottom, 0.75f)
            assertEquals("level with the words", drawing.words("Quay Bakery").left, one.left, 0.75f)
            assertEquals("beside each other", 8f, two.left - one.right, 0.75f)
            assertEquals("on one line", one.top, two.top, 0.1f)
            assertEquals("the third is under the first", one.left, three.left, 0.1f)
            assertEquals("and 8 from it", 8f, three.top - one.bottom, 0.75f)
            assertEquals("over the description", 12f, drawing.words("Bread and pastries.").top - three.bottom, 1.5f)
        }
    }

    /** A Tag's 24 beside a Badge's 32: each its own height, on one middle line. */
    @Test fun aShorterBadgeStandsOnTheRowsMiddle() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            Card(badges = {
                Box(Modifier.size(width = 60.dp, height = 32.dp).testTag("tall"))
                Box(Modifier.size(width = 60.dp, height = 24.dp).testTag("short"))
            })
        }
        val (tall, short) = listOf("tall", "short").map { drawing.tagged(it) }
        assertEquals(32f, tall.height, 0.75f)
        assertEquals(24f, short.height, 0.75f)
        assertEquals("beside it", 8f, short.left - tall.right, 0.75f)
        assertEquals("on its middle line", tall.center.y, short.center.y, 0.75f)
    }

    /** With none of the options, and with a press alone, the card is drawn as it was. */
    @Test fun aPressDrawsNothingUntilItIsPressed() {
        val before = paparazzi.drawPart(frames, zoom = 1f) { Card(onClick = null) }
        val sheet = before.tagged("card").inflate(12f)
        fun PartDrawing.points() = buildList { var y = sheet.top; while (y < sheet.bottom) { var x = sheet.left; while (x < sheet.right) { add(at(x, y)); x += 1.5f }; y += 1.5f } }
        val was = before.points()
        val now = paparazzi.drawPart(frames, zoom = 1f) { Card() }
        assertEquals(before.tagged("card"), now.tagged("card"))
        assertEquals("points drawn otherwise", 0, was.zip(now.points()).count { (a, b) -> a != b })
    }

    /** The press, then the close, then each action, each one stop; the press says the picture's name and the words in it. */
    @Test fun talkBackStopsOnThePressAndOnEachButton() {
        val tree = paparazzi.readSemantics { KozmosMaterialTheme { Card(badges = { Text("Open now") }) } }
        val stops = tree.merged.filter { it.click != null }
        assertEquals(listOf(listOf("Quay Bakery", "Level 1", "Open now", "Bread and pastries."), emptyList(), listOf("Go"), listOf("Share")), stops.map { it.texts })
        assertEquals(listOf("The counter", "Close", null, null), stops.map { it.description })
        assertEquals(Role.Button, stops[0].role)
        for (stop in stops) stop.click!!()
        assertEquals(listOf("place", "close", "go", "share"), told)
    }

    /** With no press there is none to stop on. */
    @Test fun withoutAPressOnlyItsButtonsAreStops() {
        val tree = paparazzi.readSemantics { KozmosMaterialTheme { Card(onClick = null, selectionLabel = "Not read") } }
        assertEquals(listOf("Close", "Go", "Share"), tree.merged.filter { it.click != null }.map { it.words })
        assertTrue("its words are read one by one", tree.merged.any { it.texts == listOf("Quay Bakery") })
        assertFalse(tree.names().contains("Not read"))
    }

    /** Named by the product, the press says that alone: not one of the words it holds, and the close keeps its name. */
    @Test fun aNamedPressSaysItsNameAndNoneOfItsWords() {
        val tree = paparazzi.readSemantics { KozmosMaterialTheme { Card(selectionLabel = "Choose Quay Bakery", badges = { Text("Open now") }) } }
        assertEquals(listOf("Choose Quay Bakery", "Close", "Go", "Share"), tree.merged.filter { it.click != null }.map { it.words })
        assertEquals("heard beside them", listOf("Choose Quay Bakery", "Close", "Go", "Share"), tree.merged.flatMap { it.texts + listOfNotNull(it.description) })
    }

    /** A finger on the picture, the words or the room beside them chooses the place; on the close or in the actions' row it does not. */
    @Test fun aFingerAnywhereButOnItsButtonsChoosesThePlace() = live {
        val card = box("card")
        val go = read().merged.single { it.texts == listOf("Go") }.bounds
        val close = read().merged.single { it.description == "Close" }.bounds
        val words = read().unmerged.single { "Level 1" in it.texts }.bounds
        for ((what, at) in mapOf(
            "the picture" to Offset(card.center.x, card.top + 40 * dp),
            "the words" to words.center,
            "the card's edge beside them" to Offset(card.left + 3 * dp, words.center.y),
            "the room under the description" to Offset(card.center.x, go.top - 6 * dp)
        )) {
            told.clear()
            press(at, Press.Pointer)
            assertEquals(what, listOf("place"), told)
        }
        assertEquals("told to analytics", KozmosAnalyticsEvent("POICard", "poi_selected", mapOf("title" to "Quay Bakery", "subtitle" to "Level 1")), events.last { it.component == "POICard" })
        for ((what, at) in mapOf("close" to close.center, "go" to go.center)) {
            told.clear()
            press(at, Press.Finger)
            assertEquals(listOf(what), told)
        }
        told.clear()
        press(Offset(card.right - 6 * dp, go.center.y), Press.Pointer)
        assertEquals("the room beside the actions", emptyList<String>(), told)
    }

    /** Under a mouse the picture grows to 105 % inside its frame, as on the web, and goes back: read by where a mark a quarter in from its side is. */
    @Test fun thePictureGrowsUnderAPointerAndGoesBack() {
        // From the frame's middle: a quarter of 318 is 79.5 out, and 83.5 at 105 %.
        assertEquals("at rest", 79.5f, markFromTheMiddle(), 0.7f)
        assertEquals("under a pointer", 83.5f, markFromTheMiddle { point(it) }, 0.7f)
        assertEquals("once it has gone", 79.5f, markFromTheMiddle { over ->
            point(over)
            for (y in listOf(200f, 330f, 360f)) point(Offset(over.x, y * dp))
        }, 0.7f)
    }

    private fun markFromTheMiddle(script: suspend LiveSemantics.(Offset) -> Unit = {}): Float {
        var picture = Rect.Zero
        val drawing = drawnAfter(picture = {
            Row(Modifier.fillMaxSize().background(Color.Red)) {
                Box(Modifier.fillMaxHeight().fillMaxWidth(0.25f))
                Box(Modifier.fillMaxSize().background(Color.Blue))
            }
        }) {
            picture = read().unmerged.single { it.tag == "card" }.bounds.let { Rect(it.left + dp, it.top + dp, it.right - dp, it.top + 141 * dp) }
            script(picture.center)
            // Half a second, and a little.
            frames(20)
        }
        val y = picture.center.y
        val edge = generateSequence(picture.left) { it + 0.25f * dp }.first { DrawnPixels.matches(drawing(Offset(it, y)), Color.Blue.toArgb(), 40) }
        // The card behind it is not drawn where the picture is: it is clipped, and still as wide.
        assertTrue("the frame", DrawnPixels.matches(drawing(Offset(picture.center.x, picture.bottom + 3 * dp)), Color.White.toArgb(), 40))
        return (picture.center.x - edge) / dp
    }

    /** A keyboard's focus on the press is the web's ring, 2 inside its box and so not round the actions. */
    @Test fun aKeyboardsFocusIsARingInsideThePress() {
        for (focus in listOf(false, true)) {
            var press = Rect.Zero
            val drawing = drawnAfter {
                press = read().merged.first { it.click != null }.bounds
                if (focus) assertTrue(read().merged.first { it.click != null }.requestFocus!!())
                frames(6)
            }
            fun ringed(at: Offset) = DrawnPixels.matches(drawing(at), ring, 24)
            assertEquals("the side, focus $focus", focus, ringed(Offset(press.left + dp, press.center.y)))
            assertEquals("over the actions, focus $focus", focus, ringed(Offset(press.center.x, press.bottom - dp)))
            assertFalse("under it", ringed(Offset(press.center.x, press.bottom + dp)))
            assertFalse("further in", ringed(Offset(press.left + 4 * dp, press.center.y)))
        }
    }

    private var ring = 0
    private var dp = 1f

    private fun LiveSemantics.box(tag: String) = read().unmerged.single { it.tag == tag }.bounds

    private suspend fun LiveSemantics.point(at: Offset) {
        val now = SystemClock.uptimeMillis()
        val event = MotionEvent.obtain(
            now, now, MotionEvent.ACTION_HOVER_MOVE, 1,
            arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = MotionEvent.TOOL_TYPE_MOUSE }),
            arrayOf(MotionEvent.PointerCoords().apply { x = at.x; y = at.y }), 0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_MOUSE, 0
        )
        view.dispatchGenericMotionEvent(event)
        event.recycle()
        frames(3)
    }

    /** The last frame [script] leaves, by a point of the composition's own pixels. Its own ripple is not drawn: it takes layoutlib's renderer down. */
    private fun drawnAfter(picture: @Composable () -> Unit = {}, script: suspend LiveSemantics.() -> Unit): (Offset) -> Int {
        var canvas = IntSize(1, 1)
        live(picture, { canvas = it }, script)
        val drawn = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
        val scale = drawn.width.toFloat() / canvas.width
        return { drawn.argb((it.x * scale).roundToInt(), (it.y * scale).roundToInt()) }
    }

    @OptIn(ExperimentalComposeUiApi::class)
    private val keyboard = object : InputModeManager {
        override val inputMode = InputMode.Keyboard
        override fun requestInputMode(inputMode: InputMode) = false
    }

    private fun live(
        picture: @Composable () -> Unit = { Box(Modifier.fillMaxSize().background(Color.Red)) },
        canvas: (IntSize) -> Unit = {},
        script: suspend LiveSemantics.() -> Unit
    ) = paparazzi.live(durationMillis = 6000, content = {
        KozmosMaterialTheme {
            CompositionLocalProvider(
                LocalKozmosAnalytics provides { events += it }, LocalKozmosAnimatorScale provides 1f,
                LocalInputModeManager provides keyboard, LocalIndication provides UnpaintedIndication
            ) {
                ring = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                dp = LocalDensity.current.density
                Box(Modifier.fillMaxSize().background(Color.White).onGloballyPositioned { canvas(it.size) }) {
                    Box(Modifier.width(320.dp)) { Card(picture = picture) }
                }
            }
        }
    }, script = script)
}
