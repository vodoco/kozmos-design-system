package com.kozmos.components.cameraviewfinder

import android.view.KeyEvent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.filmPart
import com.kozmos.components.press
import com.kozmos.components.scannerviewfinder.PHONES
import com.kozmos.components.scannerviewfinder.Plain
import com.kozmos.components.scannerviewfinder.whiteWordsRead
import com.kozmos.components.traversalOrder
import com.kozmos.providers.LocalKozmosAnalytics
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

private const val HINT = "Frame the beacon fixed in place with its label in view, so it can be checked."
private const val FRAME = "Hold the beacon inside the square"
private const val TAKE = "Take the photo"
private const val TAKING = "Taking the photo"

/** What is drawn over a camera while a person takes a photo (GAP-246): the scanner's frame with a wider square, and the shutter. */
class KozmosCameraViewfinderTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = Paparazzi(deviceConfig = PHONES, snapshotHandler = frames.handler)

    private var taken = 0
    private var closed = 0

    @Composable private fun Camera(busy: Boolean = false, title: String = "Photo of the beacon", colour: Long = 0xFF3A424E) = KozmosCameraViewfinder(
        title = title, closeLabel = "Close the camera", onClose = { closed++ }, hint = HINT, shutterLabel = if (busy) TAKING else TAKE,
        onShutter = { taken++ }, frameLabel = FRAME, busy = busy
    ) { Plain(colour) }

    private fun film(
        wide: Int = 390, tall: Int = 844, fontScale: Float = 1f, millis: Long = 600, animations: Float = 0f,
        script: suspend LiveSemantics.() -> Unit = {}, content: @Composable () -> Unit = { Camera() }
    ): PartDrawing = paparazzi.filmPart(frames, millis, fontScale = fontScale, animations = animations, script = script, content = { Box(Modifier.size(wide.dp, tall.dp)) { content() } })

    private fun PartDrawing.named(name: String): Rect = boxOf(tree.merged.single { it.description == name })
    private fun PartDrawing.words(text: String): ReadNode = tree.unmerged.single { text in it.texts }

    private fun LiveSemantics.shutter(): ReadNode = read().merged.single { it.description == TAKE || it.description == TAKING }

    @Test fun theSquareIs326AndGivesWayToTheShutterInALowBox() {
        val drawn = film()
        val square = drawn.named(FRAME)
        assertEquals(326f, square.width, 0.5f)
        assertEquals(326f, square.height, 0.5f)
        assertEquals("a little above the middle", 16 + 0.4f * 812 + 19, square.center.y, 1f)
        val small = film(320, 568)
        val less = small.named(FRAME)
        assertTrue("smaller on a phone 320 by 568: $less", less.height in 255f..275f && less.width == less.height)
        assertTrue("16 under the title: $less", less.top - 3 - small.named("Close the camera").bottom >= 15.5f)
        // The card starts 16 over its hint.
        assertTrue("16 over the card: $less", small.boxOf(small.words(HINT)).top - 16 - less.bottom - 3 >= 15.5f)
    }

    @Test fun onAPhoneOnItsSideTheShutterStandsUnderTheCardBesideTheSquare() {
        val drawn = film(740, 360)
        val (square, shutter, title) = listOf(drawn.named(FRAME), drawn.named(TAKE), drawn.boxOf(drawn.words("Photo of the beacon")))
        val hint = drawn.boxOf(drawn.words(HINT))
        assertEquals("as tall as there is room for: $square", 310f, square.width, 0.5f)
        assertEquals("$square", 180f, square.center.y, 1f)
        assertEquals("the shutter in the middle of its column of 180", 740f - 16 - 90, shutter.center.x, 1f)
        assertTrue("under the card: $hint, $shutter", shutter.top >= hint.bottom + 15.5f)
        assertTrue("the title is clear of the square: $title, $square", title.right <= square.left - 3 - 15.5f)
        assertTrue("all of it is in the window: $shutter", hint.top >= 16f && shutter.bottom <= 344f)
    }

    @Test fun theShutterIs72AWhiteRingOf4RoundAWhiteDiscOf56WithItsWordsUnderIt() {
        val drawn = film()
        val shutter = drawn.named(TAKE)
        assertEquals("$shutter", 72f, shutter.width, 0.5f)
        assertEquals("$shutter", 72f, shutter.height, 0.5f)
        val (x, y) = shutter.center.x to shutter.center.y
        assertEquals("in the middle", 195f, x, 0.5f)
        for (away in listOf(0f, 20f, 26f)) assertEquals("the disc, $away out", WHITE, drawn.at(x + away, y))
        for (away in listOf(30f, 31f)) assertEquals("the room round it, $away out", DIM, drawn.at(x + away, y))
        for (away in listOf(33f, 34f)) assertEquals("the ring, $away out", WHITE, drawn.at(x + away, y))
        for (away in listOf(38f, 42f)) assertEquals("past it, $away out", DIM, drawn.at(x + away, y))
        val label = drawn.extent(Rect(x - 80, shutter.bottom + 4, x + 80, 828f)) { DrawnPixels.matches(it, WHITE, 40) }!!
        assertEquals("its words in the middle: $label", x, label.center.x, 1.5f)
        // 8 under it, on a line of 20 that ends 16 from the foot.
        assertEquals("$shutter", 844f - 16 - 20 - 8, shutter.bottom, 1f)
    }

    @Test fun whileTheAppTakesThePictureAnArcTurnsOnTheShutter() {
        val busy = film { Camera(busy = true) }
        val middle = busy.named(TAKING).center
        val arc = checkNotNull(busy.extent(Rect(middle.x - 18, middle.y - 18, middle.x + 18, middle.y + 18)) { it != WHITE }) { "no arc" }
        // Of 32: a path of radius 12 and a line of 2.67.
        assertEquals("$arc", 26.7f, arc.height, 1.5f)
        assertTrue("half black on the white", busy.count(0xFF7F7F7F.toInt(), arc, 4) > 20)
        assertTrue("it stands still with the animations off", busy.at(middle.x + 12, middle.y) != WHITE && busy.at(middle.x - 8.5f, middle.y - 8.5f) == WHITE)
        val turned = listOf(600L, 900L).map { film(millis = it, animations = 1f) { Camera(busy = true) } }
        val same = (-16..16).all { dx -> (-16..16).all { dy -> turned[0].at(middle.x + dx, middle.y + dy) == turned[1].at(middle.x + dx, middle.y + dy) } }
        assertTrue("it turns", !same)
        assertEquals("none at rest", null, film().let { it.extent(Rect(middle.x - 18, middle.y - 18, middle.x + 18, middle.y + 18)) { pixel -> pixel != WHITE } })
    }

    @Test fun busyItHearsNoPressKeepsFocusAndCanStillBeClosed() {
        var busy by mutableStateOf(false)
        val told = mutableListOf<String>()
        film(millis = 4000, script = {
            suspend fun enter() {
                for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) view.dispatchKeyEvent(KeyEvent(action, KeyEvent.KEYCODE_ENTER))
                frames(3)
            }
            val at = shutter().frame.center
            press(at, Press.Finger)
            assertEquals("a press", 1, taken)
            shutter().requestFocus!!()
            frames(2)
            enter()
            assertEquals("a keyboard's", 2, taken)
            assertEquals(true, shutter().focused)
            busy = true
            frames(3)
            assertEquals("it keeps focus", true, shutter().focused)
            assertEquals("TalkBack hears it can't be pressed", false, shutter().enabled)
            press(at, Press.Finger)
            enter()
            shutter().click?.invoke()
            frames(2)
            assertEquals("no second press", 2, taken)
            assertEquals("nor is one told", 2, told.size)
            press(read().merged.single { it.description == "Close the camera" }.frame.center, Press.Finger)
            assertEquals("it closes", 1, closed)
            busy = false
            frames(3)
            press(at, Press.Finger)
            assertEquals("and takes another", 3, taken)
            assertEquals(true, shutter().enabled)
        }) { CompositionLocalProvider(LocalKozmosAnalytics provides { told += it.eventName }) { Camera(busy = busy) } }
    }

    @Test fun aKeyboardsFocusIsARingRoundTheShutter() {
        val drawn = film(script = { shutter().requestFocus!!(); frames(3) })
        val shutter = drawn.named(TAKE)
        // 2 of the page's colour, then 2 of the theme's, as round every Kozmos button.
        assertEquals("the gap", WHITE, drawn.at(195f, shutter.top - 1.5f))
        assertTrue("the ring: ${DrawnPixels.hex(drawn.at(195f, shutter.top - 3f))}", DrawnPixels.matches(drawn.at(195f, shutter.top - 3f), 0xFF1051E8.toInt(), 60))
        assertEquals("none without", DIM, film().at(195f, shutter.top - 3f))
    }

    @Test fun talkBackHearsTheShutterOnceAsAButton() {
        var order: List<String> = emptyList()
        val drawn = film(script = { order = view.traversalOrder() })
        assertEquals(listOf("Close the camera", "Photo of the beacon", FRAME, HINT, TAKE), order)
        assertEquals(Role.Button, drawn.tree.merged.single { it.description == TAKE }.role)
        assertEquals("its words are not read again", 0, drawn.tree.unmerged.count { TAKE in it.texts })
        val busy = film { Camera(busy = true) }
        assertEquals("nor is the arc", 5, busy.tree.merged.count { it.words != null })
    }

    @Test fun atTwiceTheTextSizeTheSquareGivesWayAndNothingIsCut() {
        for ((wide, tall) in listOf(390 to 844, 320 to 568)) {
            val drawn = film(wide, tall, fontScale = 2f)
            val words = drawn.tree.unmerged.filter { it.textLayout != null }
            assertEquals(2, words.size)
            for (node in words) assertTrue("$wide: ${node.texts} is whole", !node.textLayout!!.hasVisualOverflow && node.textLayout.layoutInput.density.fontScale == 2f)
            val square = drawn.named(FRAME)
            val title = drawn.boxOf(drawn.tree.unmerged.single { it.heading })
            assertTrue("$wide: $title, $square", title.bottom + 15 <= square.top - 3)
            assertTrue("$wide: $square", drawn.boxOf(drawn.words(HINT)).top - 16 - 15 >= square.bottom + 3)
            assertTrue("$wide: the shutter keeps its size", drawn.tree.unmerged.single { it.description == TAKE }.frame.height == 72f)
        }
    }

    private companion object {
        const val WHITE = -1
        /** #3A424E under 45 % black. */
        val DIM = 0xFF20242B.toInt()
    }
}

/** The shutter's words over a picture as white as they are, at two pixels a dp. */
class KozmosShutterWordsTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, snapshotHandler = frames.handler)

    @Test fun theShuttersWordsReadOverAWhitePicture() {
        val drawn = paparazzi.filmPart(frames, 600, animations = 0f, content = {
            Box(Modifier.size(320.dp, 460.dp)) { KozmosCameraViewfinder("Photo", "Close", {}, "Frame it.", TAKE, {}) { Plain(0xFFFFFFFF) } }
        })
        val shutter = drawn.boxOf(drawn.tree.merged.single { it.description == TAKE })
        val reads = drawn.whiteWordsRead(Rect(shutter.center.x - 50, shutter.bottom + 8, shutter.center.x + 50, shutter.bottom + 28))
        assertTrue("$reads to 1", reads >= 4.5)
    }
}
