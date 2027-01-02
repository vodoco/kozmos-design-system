package com.kozmos.components.adaptivemapshell

import android.graphics.Insets
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.DpRect
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import com.android.resources.Density
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosMapCollisionInsets
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

/**
 * Where the shell stands, where its panel does and what it says of the two
 * (GAP-404), on a device of one pixel to the dp, so what is read is in dp.
 * The shell is at the window's bottom left, which is where a keyboard comes.
 */
class KozmosAdaptiveMapShellLayoutTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Before fun aLargeDeviceOfOnePixelToTheDp() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C.copy(screenWidth = 1000, screenHeight = 1000, density = Density.MEDIUM, xdpi = 160, ydpi = 160))
    }

    private inner class Scene {
        var width by mutableStateOf(390)
        var height by mutableStateOf(800)
        var direction by mutableStateOf(LayoutDirection.Ltr)
        var panel by mutableStateOf(true)
        var panelHeight by mutableStateOf(300)
        var detents by mutableStateOf(KozmosDefaultPanelDetents)
        var detent by mutableStateOf<KozmosMapPanelDetent?>(null)
        var placement by mutableStateOf(KozmosMapPanelPlacement.Start)
        var presentation by mutableStateOf(KozmosMapPanelPresentation.Auto)
        var safeArea by mutableStateOf(KozmosMapCollisionInsets.Zero)
        var regions by mutableStateOf<List<DpRect>?>(null)
        var followsKeyboard by mutableStateOf(false)
        val told = mutableListOf<KozmosAdaptiveMapLayout>()
        var camera = KozmosMapCollisionInsets.Zero

        /** How often the panel's own content was started: once, however it moves. */
        var started = 0

        @Composable fun Draw() = KozmosMaterialTheme {
            CompositionLocalProvider(LocalLayoutDirection provides direction) {
                Box(Modifier.fillMaxSize()) {
                    KozmosAdaptiveMapShell(
                        map = { Box(Modifier.fillMaxSize().testTag("map")) },
                        modifier = Modifier.align(androidx.compose.ui.BiasAbsoluteAlignment(-1f, 1f)).wrapContentSize(Alignment.TopStart, unbounded = true).requiredSize(width.dp, height.dp).testTag("shell"),
                        attribution = { Box(Modifier.size(60.dp, 16.dp).testTag("logo")) },
                        controlsBottomEnd = { Box(Modifier.size(44.dp).testTag("corner")) },
                        panel = if (panel) ({
                            remember { started++ }
                            Box(Modifier.fillMaxWidth().height(panelHeight.dp).testTag("content"))
                        }) else null,
                        panelLabel = "Panel",
                        panelPlacement = placement,
                        panelDetents = detents,
                        panelDetent = detent,
                        panelPresentation = presentation,
                        safeAreaInsets = safeArea,
                        usableRegions = regions,
                        followsKeyboard = followsKeyboard,
                        onCollisionInsetsChange = { camera = it },
                        onLayoutChange = { told += it }
                    )
                }
            }
        }
    }

    private fun run(scene: Scene, duration: Long = 9000, script: suspend LiveSemantics.() -> Unit) =
        paparazzi.live(durationMillis = duration, content = { scene.Draw() }) {
            insets()
            frames(12)
            script()
        }

    /** The window's own insets: 24 of status bar, 16 of navigation bar, and the keyboard's. */
    private fun LiveSemantics.insets(keyboard: Int = 0, status: Int = 24, navigation: Int = 16) {
        view.dispatchApplyWindowInsets(
            WindowInsets.Builder()
                .setInsets(WindowInsets.Type.statusBars(), Insets.of(0, status, 0, 0))
                .setInsets(WindowInsets.Type.navigationBars(), Insets.of(0, 0, 0, navigation))
                .setInsets(WindowInsets.Type.ime(), Insets.of(0, 0, 0, keyboard))
                .build()
        )
    }

    private suspend fun LiveSemantics.settle() = frames(20)

    /** A part's box, from the shell's own corner; null while it is not drawn. */
    private fun LiveSemantics.place(tag: String): Rect? {
        val tree = read().unmerged
        val shell = tree.single { it.tag == "shell" }.frame
        return tree.singleOrNull { it.tag == tag && it.placed }?.frame?.translate(-shell.left, -shell.top)
    }

    private fun LiveSemantics.panel(): Rect? {
        val tree = read().unmerged
        val shell = tree.single { it.tag == "shell" }.frame
        return tree.singleOrNull { it.description == "Panel" && it.placed }?.frame?.translate(-shell.left, -shell.top)
    }

    private fun LiveSemantics.grip() = read().merged.singleOrNull { it.progressRange != null && it.placed }

    private fun at(left: Int, top: Int, width: Int, height: Int) = Rect(left.toFloat(), top.toFloat(), (left + width).toFloat(), (top + height).toFloat())

    private fun assertNear(expected: Rect, actual: Rect?, message: String = "") {
        val near = actual != null && listOf(expected.left - actual.left, expected.top - actual.top, expected.right - actual.right, expected.bottom - actual.bottom).all { kotlin.math.abs(it) <= 1f }
        assertTrue("$message: expected $expected, was $actual", near)
    }

    private fun Rect.told() = DpRect(left.dp, top.dp, right.dp, bottom.dp)

    private fun assertTold(map: Rect, panel: Rect?, how: KozmosAdaptiveMapLayout.Presentation, told: KozmosAdaptiveMapLayout) {
        assertEquals(how, told.presentation)
        assertNear(map, Rect(told.mapBounds.left.value, told.mapBounds.top.value, told.mapBounds.right.value, told.mapBounds.bottom.value), "the map")
        if (panel == null) assertNull(told.panelBounds)
        else assertNear(panel, told.panelBounds?.let { Rect(it.left.value, it.top.value, it.right.value, it.bottom.value) }, "the panel")
    }

    // Where the panel is

    /** Asked for, either way, whatever the map's width; a tablet's sheet is 402 wide in the middle (decision 337). */
    @Test fun aNarrowMapTakesASidePanelAndAWideOneASheet() {
        val scene = Scene()
        run(scene) {
            assertNear(at(0, 368, 390, 432), panel(), "a sheet, 54 %")
            assertTrue(grip() != null)

            scene.presentation = KozmosMapPanelPresentation.Side
            settle()
            // 42 % of 390, 16 from the start and 16 under the status bar.
            assertNear(at(16, 40, 164, 334), panel(), "beside a narrow map")
            assertNull("a side panel has no grip", grip())
            assertEquals("the camera's start", 164.0 + 32, scene.camera.left, 1.0)
            scene.direction = LayoutDirection.Rtl
            settle()
            assertNear(at(210, 40, 164, 334), panel(), "beside a narrow map, right to left")

            scene.direction = LayoutDirection.Ltr
            scene.width = 900
            settle()
            assertNear(at(16, 40, 378, 334), panel(), "beside a wide one, 42 %")
            scene.presentation = KozmosMapPanelPresentation.Bottom
            settle()
            assertNear(at(249, 368, 402, 432), panel(), "a sheet on a wide one")
            assertTrue(grip() != null)
            assertEquals("the logo is 16 over it, in the middle", Offset(450f, 352f), place("logo")!!.bottomCenter)
            assertEquals("what the panel holds was started once, wherever it was", 1, scene.started)
        }
    }

    /** Told nothing, it is a sheet: a phone's across the map, and a tablet's, from 600, in the middle (decision 337). */
    @Test fun aSheetUnlessItIsToldOtherwise() {
        val scene = Scene()
        run(scene) {
            for ((width, sheet) in listOf(599 to at(0, 368, 599, 432), 600 to at(99, 368, 402, 432), 599 to at(0, 368, 599, 432))) {
                scene.width = width
                settle()
                assertNear(sheet, panel(), "$width wide")
                assertTrue("$width wide, with its grip", grip() != null)
            }
            assertEquals(1, scene.started)
        }
    }

    // What the product keeps for itself

    /** The map and all that stands over it are in what the strips leave, and keep the device's safe areas in there. */
    @Test fun aStripAtTheEdgesIsTheProducts() {
        val scene = Scene()
        run(scene) {
            scene.safeArea = KozmosMapCollisionInsets(top = 40.0, right = 20.0, bottom = 60.0, left = 10.0)
            settle()
            assertNear(at(10, 40, 360, 700), place("map"), "the map")
            // 54 % of the 700 there are, on the strip.
            assertNear(at(10, 362, 360, 378), panel(), "the sheet")
            assertEquals("the logo is in the map's middle, over the sheet", Offset(190f, 346f), place("logo")!!.bottomCenter)
            assertEquals("the camera is told from the map's own edge", 378.0 + 16 + 16, scene.camera.bottom, 1.0)
            assertEquals("and the status bar in there", 24.0, scene.camera.top, 0.5)

            scene.panel = false
            settle()
            assertEquals("with no sheet it keeps the navigation bar's 16 and its own", Offset(190f, 708f), place("logo")!!.bottomCenter)
            scene.direction = LayoutDirection.Rtl
            settle()
            assertNear(at(10, 40, 360, 700), place("map"), "physical, right to left")
            assertNear(at(26, 664, 44, 44), place("corner"), "its end corner")

            scene.width = 620
            scene.panel = true
            settle()
            assertNear(at(10, 40, 590, 700), place("map"), "a wide shell")
            assertNear(at(104, 362, 402, 378), panel(), "a tablet's sheet, by the shell's own 620")
        }
    }

    // Either side of a hinge

    @Test fun halfFoldedTheMapIsOverThePanel() {
        val scene = Scene().apply { width = 700; height = 900 }
        run(scene) {
            scene.regions = listOf(DpRect(0.dp, 470.dp, 700.dp, 900.dp), DpRect(0.dp, 0.dp, 700.dp, 430.dp))
            settle()
            assertNear(at(0, 0, 700, 430), place("map"), "the map")
            assertNear(at(0, 470, 700, 430), panel(), "the panel fills the lower")
            assertNull("with no grip", grip())
            // Inside its line, 16 down: the status bar is not in this region.
            assertNear(at(1, 487, 698, 300), place("content"), "what it holds")
            assertEquals("the logo at the map's own bottom, no bar there", Offset(350f, 414f), place("logo")!!.bottomCenter)
            assertEquals(0.0 + 16 + 44, scene.camera.bottom, 32.0)
            assertTold(at(0, 0, 700, 430), at(0, 470, 700, 430), KozmosAdaptiveMapLayout.Presentation.Separated, scene.told.last())
            assertEquals(1, scene.started)
        }
    }

    @Test fun openedLikeABookThePanelIsWhereItIsPlaced() {
        val scene = Scene().apply { width = 840 }
        val (left, right) = at(0, 0, 400, 800) to at(440, 0, 400, 800)
        run(scene) {
            scene.regions = listOf(left.told(), right.told())
            for (direction in LayoutDirection.values()) for (placement in KozmosMapPanelPlacement.values()) {
                scene.direction = direction
                scene.placement = placement
                settle()
                val panelLeft = (placement == KozmosMapPanelPlacement.Start) == (direction == LayoutDirection.Ltr)
                assertNear(if (panelLeft) left else right, panel(), "$direction, $placement: the panel")
                assertNear(if (panelLeft) right else left, place("map"), "$direction, $placement: the map")
            }
            // The status bar reaches into both.
            assertEquals(24f + 16f + 1f, place("content")!!.top, 1f)
        }
    }

    /** With none that can be used nothing is drawn or read, and all of it is as it was once one can. */
    @Test fun withNoUsableRegionNothingIsDrawnAndAllIsKept() {
        val scene = Scene()
        run(scene) {
            scene.regions = emptyList()
            settle()
            val tree = read()
            assertTrue("read: ${tree.merged.mapNotNull { it.description }}", tree.merged.none { it.placed && it.description in listOf("Map", "Panel", "Panel height") })
            assertNull(place("map"))
            assertNull(place("content"))
            assertEquals(0.dp, scene.told.last().mapBounds.let { it.right - it.left })
            assertNull(scene.told.last().panelBounds)
            scene.regions = null
            settle()
            assertNear(at(0, 368, 390, 432), panel(), "back")
            assertEquals(1, scene.started)
        }
    }

    // What it says of the two

    /** Told once it is measured, and then once for each change, however many frames that takes. */
    @Test fun itIsToldOnceForEachChange() {
        val scene = Scene()
        run(scene, duration = 14000) {
            assertEquals(1, scene.told.size)
            val map = at(0, 0, 390, 800)
            val bottom = KozmosAdaptiveMapLayout.Presentation.Bottom
            assertTold(map, panel(), bottom, scene.told.last())
            settle()
            assertEquals("nothing changed", 1, scene.told.size)

            // A detent: where it is going, not the frames on the way.
            scene.detent = KozmosMapPanelDetent.Collapsed
            settle()
            assertEquals(2, scene.told.size)
            assertTold(map, at(0, 640, 390, 160), bottom, scene.told.last())
            assertTold(map, panel(), bottom, scene.told.last())

            // A turn of the screen, with all that it moves: a phone's sheet is in its column there (decision 336).
            scene.width = 800; scene.height = 390
            settle()
            assertEquals(3, scene.told.size)
            // A fifth of 390 is less than a collapsed sheet's least, 112.
            assertTold(at(0, 0, 800, 390), at(48, 278, 353, 112), bottom, scene.told.last())
            assertTold(at(0, 0, 800, 390), panel(), bottom, scene.told.last())
            assertEquals(KozmosMapScreen.Phone, scene.told.last().screen)
            scene.width = 390; scene.height = 800
            settle()
            assertEquals(4, scene.told.size)
            assertEquals("back as it was", scene.told[1], scene.told[3])

            scene.panel = false
            settle()
            assertEquals(5, scene.told.size)
            assertTold(map, null, bottom, scene.told.last())
            scene.panel = true
            settle()
            assertEquals(6, scene.told.size)
            assertEquals(scene.told[3], scene.told[5])
        }
    }

    /** What the panel holds growing in a fitted sheet, over many frames, is told once it has. */
    @Test fun aFittedSheetIsToldAsItsContentChanges() {
        val scene = Scene().apply { detents = listOf(KozmosMapPanelDetent.Content) }
        run(scene) {
            assertEquals(1, scene.told.size)
            for (height in 310..400 step 10) { scene.panelHeight = height; frames(1) }
            settle()
            assertEquals(2, scene.told.size)
            assertTold(at(0, 0, 390, 800), panel(), KozmosAdaptiveMapLayout.Presentation.Bottom, scene.told.last())
        }
    }

    /** By steps of no whole pixel, as a finger's are: Compose 1.6 passes over a move that leaves the finger where it was on a part that moves with it. */
    private suspend fun LiveSemantics.drag(from: Offset, steps: List<Float>, each: suspend () -> Unit = {}) {
        view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        (view.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        val down = SystemClock.uptimeMillis()
        fun send(action: Int, y: Float) = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, from.x, y, 0).let { view.dispatchTouchEvent(it); it.recycle() }
        send(MotionEvent.ACTION_DOWN, from.y)
        frames(2)
        var y = from.y
        for (step in steps) { y += step; send(MotionEvent.ACTION_MOVE, y); frames(4); each() }
        // Held still, so that nothing is flung.
        frames(8)
        send(MotionEvent.ACTION_UP, y)
        frames(2)
    }

    /** Under a finger each step, as the web's; let go, where it comes to rest, once. */
    @Test fun aSheetUnderAFingerTellsEachStepAndThenItsRest() {
        val scene = Scene()
        run(scene, duration = 12000) {
            val grip = grip()!!.frame
            val seen = mutableListOf<Pair<Rect?, KozmosAdaptiveMapLayout>>()
            drag(Offset(grip.center.x, grip.bottom - 8f), listOf(-30.3f, -40.3f, -40.3f, -40.3f)) { seen += panel() to scene.told.last() }
            assertTrue("told ${scene.told.size}", scene.told.size in 4..6)
            for ((drawn, told) in seen) assertTold(at(0, 0, 390, 800), drawn, KozmosAdaptiveMapLayout.Presentation.Bottom, told)
            assertTrue("each a step on: ${seen.map { it.second.panelBounds!!.top }}", seen.map { it.second.panelBounds!!.top }.zipWithNext().all { (one, next) -> next < one })
            val underTheFinger = scene.told.size
            settle()
            settle()
            assertEquals("its rest, once", underTheFinger + 1, scene.told.size)
            assertTold(at(0, 0, 390, 800), panel(), KozmosAdaptiveMapLayout.Presentation.Bottom, scene.told.last())
        }
    }

    // A column of controls too tall for its room (GAP-548)

    /** With the logo and without: not drawn and not read, and as it was once there is room. 16 at its top, and 16 under it. */
    @Test fun aColumnTooTallForItsRoomIsNotDrawnWithALogoOrWithout() {
        for (logo in listOf(true, false)) {
            var height by mutableStateOf(200)
            var column by mutableStateOf(180)
            var started = 0
            paparazzi.live(durationMillis = 6000, content = {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize()) {
                        KozmosAdaptiveMapShell(
                            map = {}, modifier = Modifier.size(390.dp, height.dp).testTag("shell"),
                            attribution = if (logo) ({ Box(Modifier.size(60.dp, 16.dp)) }) else null,
                            controls = { remember { started++ }; Box(Modifier.size(44.dp, column.dp).testTag("column")) }
                        )
                    }
                }
            }) {
                insets(status = 0, navigation = 0)
                settle()
                assertNull("logo $logo: 180 in 168", place("column"))
                assertTrue("logo $logo: read", read().merged.none { it.placed && it.description == "Map controls" })
                column = 168
                settle()
                assertNear(at(330, 16, 44, 168), place("column"), "logo $logo: one that fills its room")
                column = 180
                height = 300
                settle()
                assertNear(at(330, 16, 44, 180), place("column"), "logo $logo: with room for it")
                assertTrue("logo $logo: named", read().merged.any { it.placed && it.description == "Map controls" })
                assertEquals("logo $logo", 1, started)
            }
        }
    }

    /** One with no height of its own takes its room, as it did, and one that scrolls can be asked its height. */
    @Test fun aColumnThatTakesWhatItIsGivenIsDrawn() {
        for (logo in listOf(true, false)) for (scrolls in listOf(true, false)) paparazzi.live(durationMillis = 3000, content = {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize()) {
                    KozmosAdaptiveMapShell(
                        map = {}, modifier = Modifier.size(390.dp, 300.dp).testTag("shell"),
                        attribution = if (logo) ({ Box(Modifier.size(60.dp, 16.dp)) }) else null,
                        controls = {
                            Box((if (scrolls) Modifier.verticalScroll(rememberScrollState()) else Modifier).testTag("column")) {
                                Box(Modifier.size(44.dp, if (scrolls) 200.dp else 40.dp))
                                if (!scrolls) Box(Modifier.fillMaxHeight())
                            }
                        }
                    )
                }
            }
        }) {
            insets(status = 0, navigation = 0)
            settle()
            assertNear(at(330, 16, 44, if (scrolls) 200 else 268), place("column"), "logo $logo, scrolls $scrolls")
        }
    }

    // The keyboard

    /** As it was: a sheet stays where it is as the keyboard comes over it, and with none the logo stands on the keyboard. */
    @Test fun unlessAskedASheetStaysWhereItIsUnderTheKeyboard() {
        val scene = Scene()
        run(scene, duration = 12000) {
            val rest = panel()
            insets(keyboard = 300)
            settle()
            assertNear(rest!!, panel(), "the sheet")
            assertNear(at(0, 0, 390, 800), place("map"), "the map")
            assertEquals("the layout is not told: nothing moved", 1, scene.told.size)

            // Fitted, what it holds ends 16 over the keyboard, so the sheet grows by what the keyboard adds.
            scene.detents = listOf(KozmosMapPanelDetent.Content)
            insets()
            settle()
            val fitted = panel()!!.height
            insets(keyboard = 300)
            settle()
            assertEquals(fitted + 300 - 16, panel()!!.height, 1f)

            scene.panel = false
            settle()
            assertEquals("with no sheet the logo is 16 over the keyboard", 800f - 300 - 16, place("logo")!!.bottom, 1f)
        }
    }

    /** Asked to, the shell ends on the keyboard: the sheet, its grip and what stands over the map. Told once. */
    @Test fun askedToTheShellStandsOnTheKeyboard() {
        val scene = Scene().apply { followsKeyboard = true }
        run(scene, duration = 14000) {
            val rest = panel()!!
            assertNear(at(0, 368, 390, 432), rest, "no keyboard, as it is without")
            for (up in 60..300 step 60) { insets(keyboard = up); frames(1) }
            settle()
            // 54 % of the 500 the keyboard leaves, on the keyboard.
            assertNear(at(0, 0, 390, 500), place("map"), "the map")
            assertNear(at(0, 230, 390, 270), panel(), "the sheet")
            assertEquals("once, for all the frames it took", 2, scene.told.size)
            assertTold(at(0, 0, 390, 500), at(0, 230, 390, 270), KozmosAdaptiveMapLayout.Presentation.Bottom, scene.told.last())
            // The navigation bar is under the keyboard: 16, and its line, is all there is at the content's end.
            scene.detents = listOf(KozmosMapPanelDetent.Content)
            settle()
            assertEquals(500f - 17f, place("content")!!.bottom, 1f)

            scene.detents = KozmosDefaultPanelDetents
            scene.safeArea = KozmosMapCollisionInsets(bottom = 80.0)
            settle()
            assertNear(at(0, 0, 390, 500), place("map"), "the product's 80 are under the keyboard")
            scene.safeArea = KozmosMapCollisionInsets.Zero
            insets()
            settle()
            assertNear(rest, panel(), "back")
        }
    }

    @Test fun whatStandsUnderTheShellIsCoveredByTheKeyboardFirst() {
        val told = mutableListOf<KozmosAdaptiveMapLayout>()
        paparazzi.live(durationMillis = 6000, content = {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize()) {
                    KozmosAdaptiveMapShell(
                        map = {}, modifier = Modifier.size(390.dp, 900.dp).testTag("shell"), followsKeyboard = true,
                        attribution = { Box(Modifier.size(80.dp, 20.dp).testTag("logo")) }, onLayoutChange = { told += it }
                    )
                }
            }
        }) {
            // The window is 1000 tall, and the shell its top 900.
            insets()
            settle()
            val rest = place("logo")
            // One no taller than what stands under the shell covers none of it.
            insets(keyboard = 90)
            settle()
            assertEquals("the logo", rest, place("logo"))
            assertEquals("nothing to tell", 1, told.size)
            insets(keyboard = 300)
            settle()
            assertTold(at(0, 0, 390, 700), null, KozmosAdaptiveMapLayout.Presentation.Bottom, told.last())
        }
    }

    // The grip's words

    @Test fun theGripSaysTheProductsWords() {
        paparazzi.live(durationMillis = 6000, content = {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize()) {
                    KozmosAdaptiveMapShell(
                        map = {}, modifier = Modifier.size(390.dp, 800.dp), panel = { Box(Modifier.height(100.dp)) },
                        panelHandleLabel = "Hauteur du panneau",
                        panelDetentLabel = { if (it == KozmosMapPanelDetent.Medium) "Moitié" else if (it == KozmosMapPanelDetent.Large) "Plein" else "Réduit" }
                    )
                }
            }
        }) {
            settle()
            assertEquals("Hauteur du panneau" to "Moitié", grip()!!.let { it.description to it.stateDescription })
            grip()!!.click!!.invoke()
            settle()
            assertEquals("Plein", grip()!!.stateDescription)
        }
    }

    @Test fun andItsOwnWithoutThem() {
        run(Scene()) { assertEquals("Panel height" to KozmosMapPanelDetent.Medium.description, grip()!!.let { it.description to it.stateDescription }) }
    }
}
