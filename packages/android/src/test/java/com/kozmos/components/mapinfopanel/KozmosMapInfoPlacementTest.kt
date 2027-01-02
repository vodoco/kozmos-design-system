package com.kozmos.components.mapinfopanel

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import com.android.resources.Density
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.dialogWindows
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test

/**
 * Where the map's information opens and where its button stands (GAP-557):
 * over the map's end from 600 wide, a phone on its side too, and the button in
 * the map shell's own corner where the product asks for it. One pixel to the dp.
 */
class KozmosMapInfoPlacementTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Before fun aLargeDeviceOfOnePixelToTheDp() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C.copy(screenWidth = 1250, screenHeight = 1250, density = Density.MEDIUM, xdpi = 160, ydpi = 160))
    }

    @OptIn(ExperimentalComposeUiApi::class)
    private val keyboard = object : InputModeManager {
        override val inputMode = InputMode.Keyboard
        override fun requestInputMode(inputMode: InputMode) = false
    }

    private inner class Scene(width: Int, height: Int, val placement: KozmosMapInfoTriggerPlacement = KozmosMapInfoTriggerPlacement.Overlay) {
        var width by mutableStateOf(width)
        var height by mutableStateOf(height)
        var open by mutableStateOf(false)
        var exit by mutableStateOf(false)
        var direction by mutableStateOf(LayoutDirection.Ltr)
        val pressed = mutableListOf<String>()
        /** How often the map was started: once, however the information opens. */
        var started = 0

        @OptIn(ExperimentalComposeUiApi::class)
        @Composable fun Draw() = CompositionLocalProvider(LocalLayoutDirection provides direction, LocalInputModeManager provides keyboard) {
            KozmosMaterialTheme {
                KozmosMapInfo(
                    isOpen = open, onOpenChange = { open = it }, content = KozmosMapInfoContent("About this map", credits = listOf(KozmosMapInfoEntry("map", "Map data"))),
                    modifier = Modifier.wrapContentSize(Alignment.TopStart, unbounded = true).requiredSize(width.dp, height.dp).testTag("host"),
                    triggerPlacement = placement
                ) {
                    remember { started++ }
                    KozmosAdaptiveMapShell(
                        map = { Box(Modifier.fillMaxSize().testTag("map").clickable { pressed += "map" }) },
                        controlsTopEnd = if (exit) ({ Box(Modifier.size(160.dp, 48.dp).testTag("exit")) }) else null,
                        controlsBottomEnd = { Box(Modifier.size(48.dp).testTag("zoom").clickable { pressed += "zoom" }) },
                        panel = { Box(Modifier.fillMaxWidth().height(200.dp)) }
                    )
                }
            }
        }
    }

    private fun run(scene: Scene, script: suspend LiveSemantics.() -> Unit) =
        paparazzi.live(durationMillis = 9000, content = { scene.Draw() }) { frames(20); script() }

    private fun LiveSemantics.corner() = read().unmerged.single { it.tag == "host" }.frame.topLeft
    private fun LiveSemantics.place(name: String): Rect? =
        read().unmerged.firstOrNull { (it.tag == name || it.description == name || it.paneTitle == name) && it.placed }?.frame?.translate(-corner())
    private fun LiveSemantics.button() = read().merged.singleOrNull { it.placed && it.description == "Information" }

    @Test fun itOpensOverTheMapsEndAndTheMapKeepsItsSize() {
        for ((width, height) in listOf(600 to 960, 844 to 390, 834 to 1194, 1194 to 834)) for (direction in LayoutDirection.values()) {
            val scene = Scene(width, height).apply { this.direction = direction }
            run(scene) {
                val what = "$width by $height, $direction"
                val map = place("map")
                assertEquals(Rect(0f, 0f, width.toFloat(), height.toFloat()), map)
                val zoom = place("zoom")!!
                scene.open = true
                frames(12)
                assertEquals("$what: the map", map, place("map"))
                assertEquals("$what: nothing on it moved", zoom, place("zoom"))
                assertEquals("$what: the map was started once", 1, scene.started)
                val left = if (direction == LayoutDirection.Ltr) width - 384f else 0f
                assertEquals("$what: the information", Rect(left, 0f, left + 384f, height.toFloat()), place("About this map"))
                assertNull("$what: its button", button())
                assertTrue("$what: over all of it", dialogWindows(view.rootView).isEmpty())
                // What is under it takes no press, and the map beside it does.
                press(zoom.center + corner(), Press.Finger)
                assertEquals("$what: $zoom", emptyList<String>(), scene.pressed)
                press(Offset(if (direction == LayoutDirection.Ltr) 20f else width - 20f, 20f) + corner(), Press.Finger)
                assertEquals(what, listOf("map"), scene.pressed)
            }
        }
    }

    @Test fun onAnythingNarrowerItIsOverAllOfIt() {
        val scene = Scene(599, 900)
        run(scene) {
            scene.open = true
            frames(12)
            val window = dialogWindows(view.rootView).single()
            assertTrue(readSemanticsOf(window).merged.any { "About this map" in it.texts })
            assertNull(place("About this map"))
        }
    }

    /** In the shell's corner it is 16 in from the map's edges, and 16 under what the corner holds. */
    @Test fun itsButtonStandsInTheShellsCorner() {
        for ((width, height) in listOf(390 to 844, 844 to 390, 834 to 1194)) for (direction in LayoutDirection.values()) {
            val scene = Scene(width, height, KozmosMapInfoTriggerPlacement.Shell).apply { this.direction = direction }
            run(scene) {
                val what = "$width by $height, $direction"
                fun end(size: Float) = if (direction == LayoutDirection.Ltr) width - 16 - size else 16f
                assertEquals("$what: alone", Offset(end(48f), 16f), place("Information")!!.topLeft)
                scene.exit = true
                frames(8)
                assertEquals("$what: Exit building", Offset(end(160f), 16f), place("exit")!!.topLeft)
                assertEquals("$what: under it", Offset(end(48f), 16f + 48 + 16), place("Information")!!.topLeft)
            }
        }
    }

    /** Over the map by default, where it meets what the shell has in its corner. */
    @Test fun unaskedItsButtonIsOverTheMapsCorner() {
        val scene = Scene(834, 1194).apply { exit = true }
        run(scene) { assertEquals(Offset(834f - 64, 16f), place("Information")!!.topLeft) }
    }

    /** While the information is open the button is kept, unseen and unheard, so the corner stays as it was; closed, it takes the focus back. */
    @Test fun openTheButtonKeepsItsPlaceAndClosedItTakesTheFocus() {
        for (placement in KozmosMapInfoTriggerPlacement.entries) {
            val scene = Scene(844, 390, placement).apply { exit = true }
            run(scene) {
                val exit = place("exit")
                button()!!.click!!.invoke()
                frames(12)
                assertTrue(scene.open)
                assertNull("$placement: still read", button())
                assertEquals("$placement: the corner moved", exit, place("exit"))
                read().merged.single { it.description == "Close information" }.click!!.invoke()
                frames(12)
                assertTrue(!scene.open)
                assertNotNull("$placement: back", button())
                assertEquals("$placement: the focus", true, button()!!.focused)
            }
        }
    }
}
