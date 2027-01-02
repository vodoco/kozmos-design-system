package com.kozmos.components.adaptivemapshell

import android.graphics.Insets
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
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
import com.kozmos.components.live
import com.kozmos.components.manoeuvrecard.KozmosManoeuvreCard
import com.kozmos.components.press
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.contracts.KozmosInstructionPart
import com.kozmos.contracts.KozmosMapCollisionInsets
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs

/**
 * A phone on its side (decision 336) and a tablet (decision 337): the sheet
 * with the turn over it, and what stands on the map beside them. The web's
 * cases in `adaptive-map-shell.test.ts`, laid out, pressed and dragged, one
 * pixel to the dp.
 */
class KozmosAdaptiveMapShellSheetStandTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Before fun aLargeDeviceOfOnePixelToTheDp() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C.copy(screenWidth = 1250, screenHeight = 1250, density = Density.MEDIUM, xdpi = 160, ydpi = 160))
    }

    @OptIn(ExperimentalComposeUiApi::class)
    private val keyboard = object : InputModeManager {
        override val inputMode = InputMode.Keyboard
        override fun requestInputMode(inputMode: InputMode) = false
    }

    private inner class Scene(width: Int, height: Int) {
        var width by mutableStateOf(width)
        var height by mutableStateOf(height)
        var direction by mutableStateOf(LayoutDirection.Ltr)
        var turn by mutableStateOf(true)
        /** A plain top bar this wide in the turn's place. */
        var banner by mutableStateOf<Int?>(null)
        var panel by mutableStateOf(true)
        var panelHeight by mutableStateOf(220)
        var detents by mutableStateOf(listOf<KozmosMapPanelDetent>(KozmosMapPanelDetent.Content, KozmosMapPanelDetent.Large))
        var detent by mutableStateOf<KozmosMapPanelDetent?>(KozmosMapPanelDetent.Content)
        var placement by mutableStateOf(KozmosMapPanelPlacement.Start)
        var presentation by mutableStateOf(KozmosMapPanelPresentation.Auto)
        var corner by mutableStateOf(48)
        var column by mutableStateOf<Int?>(null)
        var status by mutableStateOf(200)
        var words by mutableStateOf("Turn left")
        /** The route's summary, kept in view over what the panel holds. */
        var header by mutableStateOf(false)
        val pressed = mutableListOf<String>()
        var camera = KozmosMapCollisionInsets.Zero
        var told: KozmosAdaptiveMapLayout? = null

        private fun part(tag: String, width: Int, height: Int): @Composable () -> Unit =
            { Box(Modifier.size(width.dp, height.dp).testTag(tag).clickable { pressed += tag }) }

        @OptIn(ExperimentalComposeUiApi::class)
        @Composable fun Draw() = CompositionLocalProvider(LocalLayoutDirection provides direction, LocalInputModeManager provides keyboard) {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(
                    map = { Box(Modifier.fillMaxSize().clickable { pressed += "map" }) },
                    modifier = Modifier.wrapContentSize(Alignment.TopStart, unbounded = true).requiredSize(width.dp, height.dp).testTag("shell"),
                    attribution = { Box(Modifier.size(98.dp, 24.dp).testTag("logo")) },
                    topBar = banner?.let { { Box(Modifier.fillMaxWidth().height(92.dp).testTag("banner")) } } ?: if (turn) ({
                        KozmosManoeuvreCard(KozmosDirectionKind.Left, listOf(KozmosInstructionPart(words)), false, { pressed += "turn" }) {}
                    }) else null,
                    controlsTopEnd = part("top end", 48, 48),
                    controls = column?.let { part("column", 48, it) },
                    controlsBottomStart = part("start", 48, 48),
                    controlsBottomEnd = part("end", corner, 48),
                    bottomControlsPadCamera = true,
                    status = { Box(Modifier.size(status.dp, 40.dp).testTag("status")) },
                    panel = if (panel) ({
                        Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).testTag("scroll")) {
                            Box(Modifier.fillMaxWidth().height(panelHeight.dp).testTag("content").clickable { pressed += "content" })
                        }
                    }) else null,
                    panelLabel = "Panel",
                    panelHeader = if (header) ({
                        Box(Modifier.padding(horizontal = 16.dp).testTag("summary")) {
                            KozmosRouteSummary("Dining Hall", "3 min", "134 m", onEndRoute = { pressed += "end route" }, presentation = KozmosRoutePresentation.Hosted)
                        }
                    }) else null,
                    panelPlacement = placement,
                    panelPresentation = presentation,
                    panelDetents = detents,
                    panelDetent = detent,
                    onPanelDetentChange = { detent = it },
                    onCollisionInsetsChange = { camera = it },
                    onLayoutChange = { told = it }
                )
            }
        }
    }

    private fun run(scene: Scene, duration: Long = 9000, script: suspend LiveSemantics.() -> Unit) =
        paparazzi.live(durationMillis = duration, content = { scene.Draw() }) { settle(); script() }

    private suspend fun LiveSemantics.settle() = frames(20)

    private fun LiveSemantics.insets(left: Int = 0, right: Int = 0, top: Int = 0, bottom: Int = 0) {
        view.dispatchApplyWindowInsets(WindowInsets.Builder().setInsets(WindowInsets.Type.systemBars(), Insets.of(left, top, right, bottom)).build())
    }

    /** Where the shell is in the window: at the right of it, right to left. */
    private fun LiveSemantics.corner(): Offset = read().unmerged.single { it.tag == "shell" }.frame.topLeft

    /** A part's box, from the shell's own corner; null while it is not drawn. */
    private fun LiveSemantics.place(name: String): Rect? =
        read().unmerged.singleOrNull { (it.tag == name || it.description == name) && it.placed }?.frame?.translate(-corner())

    private suspend fun LiveSemantics.tap(at: Offset) = press(at + corner(), Press.Finger)

    /** A route's summary over its steps has the sheet's corner on these screens, as the web's has: its End is beside the grip, 8 from the top and the side. */
    @Test fun aSummaryInTheHeaderHasTheSheetsCorner() {
        for ((size, left, width) in listOf(Triple(844 to 390, 48f, 353f), Triple(834 to 1194, 216f, 402f))) {
            val scene = Scene(size.first, size.second).apply {
                header = true
                detents = listOf(KozmosMapPanelDetent.Collapsed, KozmosMapPanelDetent.Large)
                detent = KozmosMapPanelDetent.Collapsed
            }
            run(scene) {
                val sheet = scene.told!!.panelBounds!!
                val end = read().merged.single { it.placed && it.click != null && ("End" in it.texts || it.description == "End route") }.frame.translate(-corner())
                assertEquals("$size: $end in $sheet", left + width - 8, end.right, 1.5f)
                assertEquals("$size: $end in $sheet", sheet.top.value + 8, end.top, 1.5f)
                assertEquals("$size: the summary", sheet.top.value, place("summary")!!.top, 1.5f)
                tap(end.center)
                assertEquals("$size", listOf("end route"), scene.pressed)
            }
        }
    }

    private fun LiveSemantics.turn() = place("Current manoeuvre")
    private fun LiveSemantics.grip() = read().merged.singleOrNull { it.progressRange != null && it.placed }

    /** What TalkBack and a press can reach of the turn: its one button. */
    private fun LiveSemantics.turnReached() = read().merged.any { it.placed && it.description == "Turn left" }

    private fun assertAt(what: String, left: Float, top: Float?, width: Float, box: Rect?) {
        val near = box != null && abs(box.left - left) <= 0.5f && abs(box.width - width) <= 0.5f && (top == null || abs(box.top - top) <= 1f)
        assertTrue("$what: expected $left, $top, $width wide, was $box", near)
    }

    // A phone on its side (decision 336)

    /** The turn over the sheet in one column, and everything else on the map beside them. */
    @Test fun onAPhoneOnItsSideTheMapBesideTheColumnHasEverythingElse() {
        val scene = Scene(874, 402).apply { column = 100 }
        run(scene) {
            val sheet = place("Panel")!!
            assertAt("the sheet", 48f, null, 353f, sheet)
            assertEquals("flush with the foot", 402f, sheet.bottom, 0.5f)
            assertNotNull("with its grip", grip())
            assertAt("the turn", 48f, 16f, 353f, turn())
            assertTrue("whole, over the sheet: ${turn()}, $sheet", turn()!!.bottom <= sheet.top - 16f)
            // From 401 to 874.
            assertAt("the top corner", 874f - 16 - 48, 16f, 48f, place("top end"))
            assertAt("the controls under it", 874f - 16 - 48, 80f, 48f, place("column"))
            assertAt("the start corner", 417f, 402f - 64, 48f, place("start"))
            assertAt("the end corner", 874f - 64, 402f - 64, 48f, place("end"))
            val middle = (401f + 874f) / 2
            assertAt("the status between them", middle - 100, 402f - 56, 200f, place("status"))
            assertAt("the logo", middle - 49, 402f - 40, 98f, place("logo"))
            assertEquals("the camera", KozmosMapCollisionInsets(top = 0.0, right = 0.0, bottom = 64.0, left = 401.0), scene.camera)
            assertEquals(KozmosMapScreen.Phone, scene.told!!.screen)
            assertEquals(KozmosAdaptiveMapLayout.Presentation.Bottom, scene.told!!.presentation)

            // Right to left, and with the sheet asked for at the end, all of it mirrors.
            for ((direction, placement) in listOf(LayoutDirection.Rtl to KozmosMapPanelPlacement.Start, LayoutDirection.Ltr to KozmosMapPanelPlacement.End)) {
                scene.direction = direction
                scene.placement = placement
                settle()
                assertAt("$direction: the sheet", 874f - 401, null, 353f, place("Panel"))
                assertAt("$direction: the turn", 874f - 401, 16f, 353f, turn())
                assertAt("$direction: the logo", 473f / 2 - 49, 402f - 40, 98f, place("logo"))
                assertAt("$direction: the controls", 16f, 80f, 48f, place("column"))
                assertEquals("$direction: the camera", KozmosMapCollisionInsets(top = 0.0, right = 401.0, bottom = 64.0, left = 0.0), scene.camera)
            }
        }
    }

    /** Decision 349: with a sheet, one pulled up and with none, and it moves for no status (decision 296). */
    @Test fun theLogoStaysInTheMiddleOfTheMapBesideTheColumn() {
        val scene = Scene(844, 390)
        run(scene) {
            val rest = place("logo")
            assertEquals(622.5f, rest!!.center.x, 0.5f)
            assertEquals(390f - 16, rest.bottom, 0.5f)
            scene.detent = KozmosMapPanelDetent.Large
            settle()
            assertEquals("the sheet pulled up", rest, place("logo"))
            scene.detent = KozmosMapPanelDetent.Content
            scene.status = 20
            settle()
            assertEquals("another status", rest, place("logo"))
            scene.panel = false
            settle()
            assertEquals("with no sheet", rest, place("logo"))
            scene.words = "Turn left and follow the long corridor past the stairs, the elevators and the doors to the garden"
            settle()
            assertEquals("under a tall turn", rest, place("logo"))
            // With no sheet the corners have the map's foot, and the turn pads the camera's top.
            assertAt("the start corner", 16f, 390f - 64, 48f, place("start"))
            assertEquals(turn()!!.bottom.toDouble(), scene.camera.top, 0.5)
            assertEquals(0.0, scene.camera.left, 0.5)
        }
    }

    /** The turn keeps its column: the corner at its side was over it. */
    @Test fun withNoSheetTheTopCornerStandsBesideTheTurn() {
        val scene = Scene(844, 390).apply { panel = false }
        run(scene) {
            for ((direction, placement, corner) in listOf(
                Triple(LayoutDirection.Ltr, KozmosMapPanelPlacement.Start, 844f - 64),
                Triple(LayoutDirection.Ltr, KozmosMapPanelPlacement.End, 443f - 64),
                Triple(LayoutDirection.Rtl, KozmosMapPanelPlacement.Start, 16f),
                Triple(LayoutDirection.Rtl, KozmosMapPanelPlacement.End, 417f)
            )) {
                scene.direction = direction
                scene.placement = placement
                settle()
                val onLeft = (placement == KozmosMapPanelPlacement.Start) == (direction == LayoutDirection.Ltr)
                assertAt("$direction, $placement: the turn", if (onLeft) 48f else 443f, 16f, 353f, turn())
                assertAt("$direction, $placement: the top corner", corner, 16f, 48f, place("top end"))
                assertAt("$direction, $placement: the foot is the corners'", if (direction == LayoutDirection.Ltr) 16f else 844f - 64, 390f - 64, 48f, place("start"))
            }
        }
    }

    /** A finger on what the sheet holds moves it from where it stands now, not from where it stood when it was first drawn. */
    @Test fun aListPullsTheSheetFromWhereItStandsNow() {
        val scene = Scene(390, 844).apply {
            detents = listOf(KozmosMapPanelDetent.Collapsed, KozmosMapPanelDetent.Medium, KozmosMapPanelDetent.Large); detent = KozmosMapPanelDetent.Medium; panelHeight = 1600
        }
        run(scene, duration = 12_000) {
            scene.detent = KozmosMapPanelDetent.Collapsed
            settle()
            val put = place("Panel")!!
            assertEquals(844 * 0.2f, put.height, 1f)
            // 250 up from 169 is nearest medium's 456. From medium it was nearest large's 793.
            // No whole pixels: Compose gives a list no move that leaves the finger where it was in it.
            drag(Offset(put.center.x, put.bottom - 20), List(10) { -25.3f })
            assertEquals(KozmosMapPanelDetent.Medium, scene.detent)
            assertEquals(844 * 0.54f, place("Panel")!!.height, 1f)
        }
    }

    /** Pulled up, the sheet slides over the turn: still drawn while it moves, then not drawn and not reached, and back. */
    @Test fun theSheetPulledUpCoversTheTurn() {
        val scene = Scene(844, 390)
        run(scene, duration = 12_000) {
            assertTrue("the turn can be reached", turnReached())
            scene.detent = KozmosMapPanelDetent.Large
            frames(3)
            assertNotNull("while the sheet is on its way", turn())
            settle()
            assertEquals("94 % of the map, over where the turn was", 390f * 0.06f, place("Panel")!!.top, 1f)
            assertNull("covered", turn())
            assertTrue("TalkBack reaches it", !turnReached())
            val pressed = scene.pressed.size
            tap(Offset(224f, 21f))
            assertTrue("a press over the sheet reached it: ${scene.pressed.drop(pressed)}", "turn" !in scene.pressed.drop(pressed))

            scene.detent = KozmosMapPanelDetent.Content
            settle()
            assertAt("back", 48f, 16f, 353f, turn())
            assertTrue(turnReached())
            tap(turn()!!.center)
            assertEquals("turn", scene.pressed.last())
        }
    }

    /** A keyboard's focus in the turn goes to the grip of the sheet that has come over it. */
    @Test fun aKeyboardsFocusInTheTurnGoesToTheGripThatCoversIt() {
        val scene = Scene(844, 390)
        run(scene) {
            read().merged.single { it.description == "Turn left" }.requestFocus!!.invoke()
            settle()
            assertEquals(true, read().merged.single { it.description == "Turn left" }.focused)
            scene.detent = KozmosMapPanelDetent.Large
            settle()
            assertEquals("the grip", true, grip()!!.focused)
            // And only then: from anywhere else it stays.
            scene.detent = KozmosMapPanelDetent.Content
            settle()
            read().merged.single { it.tag == "end" }.requestFocus!!.invoke()
            settle()
            scene.detent = KozmosMapPanelDetent.Large
            settle()
            assertEquals(true, read().merged.single { it.tag == "end" }.focused)
        }
    }

    /** A turn taller than what the sheet leaves over it scrolls there, clear of the sheet. */
    @Test fun aTurnTallerThanItsRoomStopsOverTheSheet() {
        val scene = Scene(844, 390).apply { words = "Turn left and follow the long corridor past the stairs, the elevators and the doors to the garden at the end of it" }
        run(scene) {
            val sheet = place("Panel")!!
            val scroller = read().unmerged.single { it.placed && it.scrollBy != null && it.tag != "scroll" }.frame
            assertEquals("16 over the sheet", sheet.top - 16f, scroller.bottom, 1f)
            assertEquals(16f, scroller.top, 0.5f)
            scene.panelHeight = 60
            settle()
            assertTrue("with room it is whole", read().unmerged.none { it.placed && it.scrollBy != null && it.tag != "scroll" })
            assertTrue(turn()!!.bottom <= place("Panel")!!.top - 16f)
        }
    }

    /** The column stands clear of a cutout wider than its 48, and the map beside it keeps the other side's. */
    @Test fun theColumnStandsClearOfAWiderSafeArea() {
        val scene = Scene(844, 390)
        run(scene) {
            insets(left = 30, right = 30, bottom = 21)
            settle()
            assertAt("48 clears 30", 48f, null, 353f, place("Panel"))
            assertEquals("the sheet's own foot is the screen's", 390f, place("Panel")!!.bottom, 0.5f)
            assertAt("its content is its own width, inside its line", 49f, null, 351f, place("content"))
            insets(left = 62, right = 40, bottom = 21)
            settle()
            assertAt("62", 62f, null, 353f, place("Panel"))
            assertAt("and the turn with it", 62f, 16f, 353f, turn())
            assertAt("the end corner", 844f - 40 - 64, 390f - 21 - 64, 48f, place("end"))
            assertEquals("the logo", (62f + 353 + 844 - 40) / 2, place("logo")!!.center.x, 0.5f)
            assertEquals(KozmosMapCollisionInsets(top = 0.0, right = 40.0, bottom = 85.0, left = 415.0), scene.camera)
            scene.direction = LayoutDirection.Rtl
            settle()
            assertAt("right to left it clears its own side's", 844f - 48 - 353, null, 353f, place("Panel"))
        }
    }

    /** With no room between a small phone's corners, a status stands over them (the web's `statusLift`). */
    @Test fun aSmallPhonesStatusStandsOverItsCorners() {
        val scene = Scene(667, 375)
        run(scene) {
            // 266 of map: 106 between the corners and the 16 beside each, where a status asks for 128.
            assertEquals("in the middle of the map", 534f, place("status")!!.center.x, 0.5f)
            assertEquals("over the corners", 375f - 16 - 48 - 16, place("status")!!.bottom, 0.5f)
            assertTrue("the logo is clear of them", place("logo")!!.left > place("start")!!.right && place("logo")!!.right < place("end")!!.left)
        }
    }

    /** Any other top bar is across the map that is left, with the corner under it. */
    @Test fun anyOtherTopBarIsAcrossTheMapBesideTheColumn() {
        val scene = Scene(874, 402).apply { banner = 92 }
        run(scene) {
            assertAt("the bar", 417f, 16f, 441f, place("banner"))
            assertEquals(16f + 92 + 16, place("top end")!!.top, 0.5f)
            assertEquals(108.0, scene.camera.top, 0.5)
        }
    }

    // A tablet (decision 337)

    /** The sheet and the turn in the middle; the corners and the controls at the map's own corners, where each takes its press. */
    @Test fun onATabletTheCornersStandBesideTheSheet() {
        for ((width, height) in listOf(834 to 1210, 1194 to 834)) for (direction in LayoutDirection.values()) {
            val scene = Scene(width, height).apply { column = 200; this.direction = direction; detents = listOf(KozmosMapPanelDetent.Content, KozmosMapPanelDetent.Large) }
            run(scene) {
                val what = "$width by $height, $direction"
                val sheet = place("Panel")!!
                val left = (width - 402) / 2f
                assertAt("$what: the sheet", left, null, 402f, sheet)
                assertEquals("$what: flush with the foot", height.toFloat(), sheet.bottom, 0.5f)
                assertAt("$what: the turn", left, 16f, 402f, turn())
                fun x(start: Float, size: Float) = if (direction == LayoutDirection.Ltr) start else width - start - size
                assertAt("$what: the top corner", x(width - 64f, 48f), 16f, 48f, place("top end"))
                assertAt("$what: the controls", x(width - 64f, 48f), 80f, 48f, place("column"))
                assertAt("$what: the start corner", x(16f, 48f), height - 64f, 48f, place("start"))
                assertAt("$what: the end corner", x(width - 64f, 48f), height - 64f, 48f, place("end"))
                assertAt("$what: the status over the sheet", width / 2f - 100, sheet.top - 56, 200f, place("status"))
                assertAt("$what: the logo on it", width / 2f - 49, sheet.top - 40, 98f, place("logo"))
                for (tag in listOf("top end", "column", "start", "end")) {
                    tap(place(tag)!!.center)
                    assertEquals("$what: a press on the $tag", tag, scene.pressed.last())
                }
                assertEquals("$what: the camera", KozmosMapCollisionInsets(top = turn()!!.bottom.toDouble(), right = 0.0, bottom = height - sheet.top + 40.0, left = 0.0), scene.camera)
                assertEquals(KozmosMapScreen.Tablet, scene.told!!.screen)
                assertEquals(KozmosAdaptiveMapLayout.Presentation.Bottom, scene.told!!.presentation)
                // Its side of the map says nothing of a sheet in the middle.
                val before = listOf("Panel", "column", "start", "end", "top end", "logo").map { place(it) }
                scene.placement = KozmosMapPanelPlacement.End
                settle()
                assertEquals("$what: at the end", before, listOf("Panel", "column", "start", "end", "top end", "logo").map { place(it) })
            }
        }
    }

    /** One too wide to stand beside the sheet has them all over it, under the turn, as on an upright phone. */
    @Test fun aCornerTooWideStandsThemAllOverTheSheet() {
        val scene = Scene(669, 951).apply { corner = 120 }
        run(scene) {
            val sheet = place("Panel")!!
            assertEquals(sheet.top - 16, place("end")!!.bottom, 0.5f)
            assertEquals(sheet.top - 16, place("start")!!.bottom, 0.5f)
            assertEquals(turn()!!.bottom + 16, place("top end")!!.top, 0.5f)
            scene.corner = 48
            settle()
            assertEquals("48 fits", 951f - 16, place("end")!!.bottom, 0.5f)
            assertEquals(16f, place("top end")!!.top, 0.5f)
        }
    }

    /** The tallest sheet leaves the turn and the logo their room over it. */
    @Test fun theTallestSheetStopsUnderTheLogoAndTheTurn() {
        val scene = Scene(834, 1210).apply { detent = KozmosMapPanelDetent.Large; panelHeight = 2000 }
        run(scene) {
            assertEquals(place("Panel")!!.top - 16, place("logo")!!.bottom, 0.5f)
            assertTrue(place("logo")!!.top >= turn()!!.bottom + 16)
            assertTrue("the corners are still beside it", place("end")!!.bottom > place("Panel")!!.top)
        }
    }

    @Test fun anyOtherTopBarOnATabletIsAsWideAsItWas() {
        val scene = Scene(834, 1210).apply { banner = 92 }
        run(scene) {
            assertAt("the bar", 81f, 16f, 672f, place("banner"))
            assertEquals("the corner is under it", 16f + 92 + 16, place("top end")!!.top, 0.5f)
        }
    }

    /** Asked for beside the map, a panel still is; and nothing else stands like a sheet. */
    @Test fun aPanelAskedForBesideTheMapStillIs() {
        for ((width, height) in listOf(844 to 390, 1194 to 834)) {
            val scene = Scene(width, height).apply { presentation = KozmosMapPanelPresentation.Side; panelHeight = 120 }
            run(scene) {
                val panel = minOf(416f, width * 0.42f)
                assertAt("$width: the panel", 16f, 16f, panel, place("Panel"))
                assertNull("$width: with no grip", grip())
                assertEquals("$width: the logo in the map's middle", width / 2f, place("logo")!!.center.x, 0.5f)
                assertEquals(KozmosAdaptiveMapLayout.Presentation.Side, scene.told!!.presentation)
                assertEquals((panel + 32).toDouble(), scene.camera.left, 1.0)
                scene.placement = KozmosMapPanelPlacement.End
                settle()
                assertAt("$width: at the end", width - 16 - panel, 16f, panel, place("Panel"))
            }
        }
    }

    // A sheet fitted to its content

    /** It can be put away by its grip, and has none where it holds no more than it shows put away. */
    @Test fun onATabletAFittedSheetIsNeverTallerThanWhatItHolds() {
        val scene = Scene(834, 1194).apply { detents = listOf(KozmosMapPanelDetent.Content, KozmosMapPanelDetent.Collapsed); panelHeight = 400 }
        run(scene, duration = 12_000) {
            assertNotNull(grip())
            val fitted = place("Panel")!!.height
            assertTrue("what it holds and what is round it: $fitted", fitted in 430f..440f)
            scene.detent = KozmosMapPanelDetent.Collapsed
            settle()
            assertEquals("put away", 1194 * 0.2f, place("Panel")!!.height, 1f)
            scene.detent = KozmosMapPanelDetent.Content
            scene.panelHeight = 150
            settle()
            assertNull("nowhere to go", grip())
            assertEquals("150, and 16 and its line over and under it", 184f, place("Panel")!!.height, 1f)
            scene.panelHeight = 400
            settle()
            assertNotNull("and back", grip())
            assertEquals(fitted, place("Panel")!!.height, 1f)
        }
    }

    // A finger

    private suspend fun LiveSemantics.drag(from: Offset, steps: List<Float>) {
        view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        (view.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        val down = SystemClock.uptimeMillis()
        fun send(action: Int, y: Float) = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, from.x, y, 0).let { view.dispatchTouchEvent(it); it.recycle() }
        send(MotionEvent.ACTION_DOWN, from.y)
        frames(2)
        var y = from.y
        for (step in steps) { y += step; send(MotionEvent.ACTION_MOVE, y); frames(4) }
        frames(8)
        send(MotionEvent.ACTION_UP, y)
        settle()
    }

    private fun LiveSemantics.scrolled() = place("scroll")!!.top - place("content")!!.top

    /** In its column and in the middle: dragged by its grip and by what it holds, which scrolls only once the sheet is at its largest. */
    @Test fun aFingerMovesTheSheetAndThenScrollsInIt() {
        for ((width, height) in listOf(844 to 390, 1194 to 834)) {
            val scene = Scene(width, height).apply {
                detents = listOf(KozmosMapPanelDetent.Collapsed, KozmosMapPanelDetent.Large); detent = KozmosMapPanelDetent.Collapsed; panelHeight = 1600
            }
            run(scene, duration = 20_000) {
                val what = "$width by $height"
                val put = place("Panel")!!
                val up = List(10) { -(height * 0.06f + 0.3f) }
                drag(Offset(put.center.x, put.top + 8), up)
                assertEquals("$what: by its grip", KozmosMapPanelDetent.Large, scene.detent)
                val open = place("Panel")!!
                assertEquals("$what: as wide as it was", put.width, open.width, 0.5f)
                assertTrue("$what: $open", open.top < put.top - height * 0.3f)

                val inIt = Offset(open.center.x, open.top + open.height * 0.7f)
                drag(inIt, List(4) { -30.3f })
                assertTrue("$what: what it holds scrolled ${scrolled()}", scrolled() > 60f)
                assertEquals("$what: and the sheet stayed", open, place("Panel"))
                // Back to its top, and then the sheet.
                drag(Offset(open.center.x, open.top + 60), List(8) { (height * 0.1f + 0.3f) })
                assertEquals("$what: back to its top", 0f, scrolled(), 1f)
                assertEquals("$what: then the sheet", KozmosMapPanelDetent.Collapsed, scene.detent)
                assertEquals("$what: put away", put, place("Panel"))
                // From what it holds, the sheet moves first.
                drag(Offset(put.center.x, put.bottom - 20), up)
                assertEquals("$what: by what it holds", KozmosMapPanelDetent.Large, scene.detent)
                assertEquals("$what: which did not scroll", 0f, scrolled(), 1f)
            }
        }
    }
}
