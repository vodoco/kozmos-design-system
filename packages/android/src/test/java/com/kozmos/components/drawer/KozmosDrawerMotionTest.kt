package com.kozmos.components.drawer

import android.graphics.Insets
import android.view.KeyEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.DialogWindowProvider
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.dialogWindows
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.search.hardwareKey
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosMotion
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * KozmosDrawer comes from its edge in 300 and goes in 200 while its scrim
 * fades, as the web's (GAP-620): read frame by frame, from where its panel is.
 */
class KozmosDrawerMotionTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** What the app says of the drawer: made anew for each run, as a state written outside a frame stops the frames of the tests that follow. */
    private class App(open: Boolean, side: KozmosDrawerSide, title: String = "") {
        var open by mutableStateOf(open)
        var side by mutableStateOf(side)
        var title by mutableStateOf(title)
    }
    private var app = App(false, KozmosDrawerSide.Right)
    private var asked = 0
    private var pressed = 0
    private var density = 1f
    private var panel: LayoutCoordinates? = null

    /** The direction where the panel is: this host gives a window of its own the phone's. */
    private var reads = LayoutDirection.Ltr

    @Composable
    private fun Drawer(placement: KozmosDrawerPlacement, rtl: Boolean, scale: Float) {
        density = LocalDensity.current.density
        CompositionLocalProvider(
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
            LocalKozmosAnimatorScale provides scale,
            LocalIndication provides UnpaintedIndication
        ) {
            KozmosMaterialTheme {
                KozmosDrawer(app.open, { asked++; app.open = false }, side = app.side, placement = placement, label = "Filters", drawerContent = {
                    reads = LocalLayoutDirection.current
                    Box(Modifier.fillMaxWidth().height(200.dp).onGloballyPositioned { panel = it }.clickable { pressed++ }) { Text("Levels") }
                }) { Text("Page", Modifier.fillMaxSize().background(Color.White)) }
            }
        }
    }

    private fun drawer(
        at: KozmosDrawerSide = KozmosDrawerSide.Right,
        placement: KozmosDrawerPlacement = KozmosDrawerPlacement.Fixed,
        rtl: Boolean = false,
        scale: Float = 1f,
        from: Boolean = false,
        script: suspend LiveSemantics.() -> Unit
    ) {
        app = App(from, at)
        asked = 0
        pressed = 0
        panel = null
        paparazzi.live(content = { Drawer(placement, rtl, scale) }, script = script)
    }

    private fun LiveSemantics.window(): View? = dialogWindows(view.rootView).singleOrNull()

    /** Where the panel's contents are now, in dp; null where there is no panel. */
    private fun place(): Offset? = panel?.takeIf { it.isAttached }?.positionInRoot()?.div(density)
    private fun size() = panel!!.size.let { Offset(it.width / density, it.height / density) }

    /** Each of [count] frames' time, in ms, and where the panel was. */
    private suspend fun watch(count: Int): List<Pair<Float, Offset?>> = List(count) { withFrameNanos { it } / 1e6f to place() }

    /** When a move over [span] from 0 to 1 on the standard curve began, by each frame that is part of the way: the same time by all of them, if it is that move. */
    private fun begun(seen: List<Pair<Float, Float>>, span: Float, until: Float): List<Float> = seen.filter { it.second > .01f && it.second < until }.map { (time, done) ->
        var (low, high) = 0f to 1f
        repeat(24) { ((low + high) / 2).let { if (KozmosMotion.semanticsMotionEasingStandard.transform(it) < done) low = it else high = it } }
        time - low * span
    }

    private fun assertMove(what: String, seen: List<Pair<Float, Float>>, span: Float, least: Int, until: Float = .99f) {
        val starts = begun(seen, span, until)
        assertTrue("$what was seen part of the way in ${starts.size} frames", starts.size >= least)
        assertTrue("$what is no move of $span on the standard curve: it began at $starts", starts.max() - starts.min() < 5f)
    }

    @Test fun itComesFromItsEdgeInThreeHundredAndGoesInTwoHundred() {
        for (placement in KozmosDrawerPlacement.values()) for (at in KozmosDrawerSide.values()) for (rtl in listOf(false, true)) {
            val what = "$placement $at, right to left $rtl"
            drawer(at, placement, rtl) {
                frames(2)
                assertNull("$what, closed", place())
                app.open = true
                val came = watch(14).mapNotNull { (time, where) -> where?.let { time to it } }
                val rest = came.last().second
                val (width, height) = size()
                val outside = came.first().second - rest
                // Past the edge it stands at, with the 16 each side of its contents.
                val sideways = at == KozmosDrawerSide.Left || at == KozmosDrawerSide.Right
                val way = if (sideways) outside.x else outside.y
                assertEquals("$what: straight out", 0f, if (sideways) outside.y else outside.x, .1f)
                val toTheStart = if (sideways) (at == KozmosDrawerSide.Left) == (reads == LayoutDirection.Ltr) else at == KozmosDrawerSide.Top
                val floats = if (placement == KozmosDrawerPlacement.Inline && sideways) 16f else 0f
                assertEquals("$what: the whole of it, from the side it stands at", (if (toTheStart) -1 else 1) * ((if (sideways) width else height) + 33f + floats), way, 1.5f)
                fun away(where: Offset) = (where - rest).let { if (sideways) it.x else it.y } / way
                assertMove("$what, coming,", came.map { (time, where) -> time to 1 - away(where) }, 300f, least = 7)
                app.open = false
                val went = watch(10)
                assertMove("$what, going,", went.mapNotNull { (time, where) -> where?.let { time to away(it) } }, 200f, least = 4)
                assertNull("$what is gone", place())
                assertNull("$what has left its window", window())
            }
        }
    }

    @Test fun itsScrimFadesInAHundredAndFiftyEachWay() {
        for (into in listOf(true, false)) drawer(KozmosDrawerSide.Bottom, from = !into) {
            frames(4)
            app.open = into
            // The page over the drawer in the frame drawn before each, while the drawer has its window,
            // behind which this host keeps a dim of its own that a phone's window has none of.
            val seen = List(14) {
                val time = withFrameNanos { it } / 1e6f
                time to DrawnPixels(checkNotNull(frames.last)).let { DrawnPixels.lightness(it.argb(it.width / 2, it.height / 5)) }
            }.filter { it.second < 700 }
            val (full, clear) = seen.minOf { it.second } to seen.maxOf { it.second }
            assertTrue("the scrim is seen: $seen", clear - full > 100 && seen.first().second == if (into) clear else full)
            assertMove("the scrim, coming $into,", seen.map { (time, light) -> time to (if (into) clear - light else light - full) / (clear - full).toFloat() }, 150f, least = 3, until = .96f)
        }
    }

    @Test fun nothingMovesWhereThingsAreKeptStill() {
        for (placement in KozmosDrawerPlacement.values()) drawer(placement = placement, scale = 0f) {
            app.open = true
            val came = watch(12).mapNotNull { it.second }
            assertTrue("$placement: ${came.distinct()}", came.takeLast(8).distinct().size == 1 && came.distinct().size <= 2)
            app.open = false
            val went = watch(5).map { it.second }
            assertEquals("$placement stands until it is gone", listOf(came.last()), went.filterNotNull().distinct())
            assertNull("$placement is gone at once", went.last())
        }
    }

    @Test fun openFromTheStartItIsThere() {
        for (placement in KozmosDrawerPlacement.values()) drawer(placement = placement, from = true) {
            assertEquals("$placement", 1, (listOf(place()) + watch(12).map { it.second }).filterNotNull().distinct().size)
        }
    }

    private fun decorOf(window: View): View = generateSequence(window) { it.parent as? View }.last { it.javaClass.name.endsWith("DecorView") }

    private fun back(window: View) = listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP).forEach { decorOf(window).dispatchKeyEvent(hardwareKey(it, KeyEvent.KEYCODE_BACK)) }

    @Test fun onItsWayOutItIsClosedForAllButTheEye() {
        val asleep = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        drawer {
            app.open = true
            frames(14)
            val window = checkNotNull(window())
            fun flags() = (window.parent as DialogWindowProvider).window.attributes.flags and asleep
            assertEquals("open, its window is the one in front", 0, flags())
            assertTrue(readSemanticsOf(window).merged.any { it.paneTitle == "Filters" })
            back(window)
            frames(3)
            assertEquals("back closes it", 1 to false, asked to app.open)
            assertNotNull("its window waits for it to go", window())
            assertEquals("the page has its touches and its keys", asleep, flags())
            assertEquals("nor does TalkBack find it", emptyList<Any>(), readSemanticsOf(window).merged.filter { it.paneTitle != null || it.words != null })
            back(window)
            assertEquals("it is asked for once", 1, asked)
            // Asked for again, it turns back from where it is.
            val before = place()!!
            app.open = true
            val turned = watch(14).mapNotNull { it.second }
            assertEquals("it is there all along", 14, turned.size)
            assertTrue("from where it was by then, $before, and not from its edge: $turned", turned.maxOf { it.x } in before.x..before.x + 200 && turned.last().x < before.x)
            assertEquals("the same window, awake", 0, flags())
            back(window)
            frames(12)
            assertEquals(2, asked)
            assertNull(window())
        }
        drawer(placement = KozmosDrawerPlacement.Inline) {
            app.open = true
            frames(14)
            press((place()!! + Offset(20f, 20f)) * density, Press.Finger)
            assertEquals("open, it is pressed", 1, pressed)
            app.open = false
            frames(2)
            press((place()!! + Offset(20f, 20f)) * density, Press.Finger)
            assertEquals("inline too it is not pressed as it goes", 1, pressed)
        }
    }

    /** Between the panel and the screen's edge a phone on its side has its own bar: the panel goes past that too. */
    @Test fun itGoesPastThePhonesOwnBar() = drawer(from = true) {
        frames(4)
        checkNotNull(window()).dispatchApplyWindowInsets(
            WindowInsets.Builder().setInsets(WindowInsets.Type.systemBars(), Insets.of(0, 0, (48 * density).toInt(), 0)).build()
        )
        frames(4)
        val rest = place()!!
        val way = size().x + 33 + 48
        app.open = false
        assertMove("it", watch(10).mapNotNull { (time, where) -> where?.let { time to (it.x - rest.x) / way } }, 200f, least = 4)
    }

    /** An app often clears what the drawer showed as it closes it. */
    @Test fun itLeavesTheWayItCameWithTheWordsItHad() {
        drawer(at = KozmosDrawerSide.Left) {
            app.open = true
            frames(14)
            val rest = place()!!
            app.open = false
            app.side = KozmosDrawerSide.Right
            val went = watch(5).mapNotNull { it.second }
            assertTrue("it went by the side it stands at: $went", went.size > 3 && went.all { it.x <= rest.x } && went.last().x < rest.x - 40)
        }
        app = App(true, KozmosDrawerSide.Right, "Filters for this floor")
        paparazzi.live(content = {
            CompositionLocalProvider(LocalKozmosAnimatorScale provides 1f) {
                KozmosMaterialTheme { KozmosDrawer(app.open, {}, app.title, showCloseButton = false) { Box(Modifier.fillMaxSize().background(Color.White)) } }
            }
        }) {
            frames(6)
            app.open = false
            app.title = ""
            frames(3)
            val drawn = DrawnPixels(checkNotNull(frames.last))
            // To its end: a run that stops on the way leaves the tests that follow without frames.
            frames(10)
            val gone = DrawnPixels(checkNotNull(frames.last))
            fun DrawnPixels.ink() = (0 until height / 5).sumOf { y -> (0 until width).count { x -> DrawnPixels.lightness(argb(x, y)) < 120 } }
            assertTrue("its title is drawn as it goes: ${drawn.ink()}, and ${gone.ink()} once it has", drawn.ink() > 40 && gone.ink() == 0)
        }
    }
}
