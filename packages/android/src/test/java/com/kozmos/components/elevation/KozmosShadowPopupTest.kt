package com.kozmos.components.elevation

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.PopupPositionProvider
import com.kozmos.components.Press
import com.kozmos.components.floorselector.KozmosFloorSwitcher
import com.kozmos.components.live
import com.kozmos.components.popover.KozmosPopover
import com.kozmos.components.popupWindows
import com.kozmos.components.press
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.surface.PopupRoom
import com.kozmos.components.surface.PopupRoomPosition
import com.kozmos.components.surface.popupRoom
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosFloorPresentation
import com.kozmos.tokens.KozmosShadowRole
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A popup's window has room for the shadow of what it shows, and the room
 * changes nothing else: the part is where its popover or column belongs, on
 * the screen, as large as it was, and a press beside it is one outside it.
 */
class KozmosShadowPopupTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** Read in the popup's own window, from the parts that open one. */
    @Test fun eachPartsPopupHasRoomForItsShadow() {
        val floors = listOf("3", "2", "1").map { KozmosFloorPresentation(it, "Level $it", it) }
        val parts = mapOf<String, Pair<Float, @Composable () -> Unit>>(
            // Its levels are 4 inside its edge.
            "Level 3" to (60f + 4f to { KozmosFloorSwitcher(floors, "1", expanded = true, onExpandedChange = {}, onChoose = {}) }),
            "Closed today" to (32f + 16f to { KozmosPopover(isExpanded = true, onDismissRequest = {}) { Text("Closed today") } })
        )
        for ((words, part) in parts) {
            var density = 1f
            paparazzi.live(content = {
                density = LocalDensity.current.density
                KozmosMaterialTheme { Box { Box(Modifier.size(360.dp, 500.dp), contentAlignment = Alignment.Center) { part.second() } } }
            }) {
                frames(4)
                val window = popupWindows(view.rootView).single()
                val shown = readSemanticsOf(window).unmerged.first { it.description?.startsWith(words) == true || words in it.texts }.frame
                assertEquals("$words: above it", part.first, shown.top / density, 1f)
                assertTrue("$words: beside it, ${shown.left / density}", shown.left / density >= part.first - 1f)
            }
        }
    }

    private val screen = IntRect(0, 50, 1000, 1900)

    private fun corner(part: IntSize, room: PopupRoom, wanted: IntOffset): IntOffset {
        var measured: IntSize? = null
        val position = object : PopupPositionProvider {
            override fun calculatePosition(anchorBounds: IntRect, windowSize: IntSize, layoutDirection: LayoutDirection, popupContentSize: IntSize): IntOffset {
                measured = popupContentSize
                return wanted
            }
        }
        val at = PopupRoomPosition(position, room) { screen }.calculatePosition(
            IntRect.Zero, IntSize(1000, 1850), LayoutDirection.Ltr, IntSize(part.width + 2 * room.x, part.height + 2 * room.y)
        )
        assertEquals("the part's own size places it", part, measured)
        return at + IntOffset(room.x, room.y)
    }

    @Test fun thePartGoesWhereItsPositionPutsItAndStaysOnTheScreen() {
        val room = PopupRoom().apply { x = 60; y = 40 }
        val part = IntSize(200, 300)
        assertEquals(IntOffset(500, 700), corner(part, room, IntOffset(500, 700)))
        assertEquals("beside an edge, its room past it", IntOffset(796, 1590), corner(part, room, IntOffset(796, 1590)))
        assertEquals("under the status bar", IntOffset(500, 50), corner(part, room, IntOffset(500, -20)))
        assertEquals("past the end and the foot", IntOffset(800, 1600), corner(part, room, IntOffset(900, 1800)))
    }

    /** The map controls' shadow reaches 60 below its shape: 24 down, and 36 of blur. */
    @Test fun theRoomIsTheShadowsReachAndAPressInItIsOutside() {
        val room = PopupRoom()
        var density = 1f
        var outside = 0
        paparazzi.live(content = {
            density = LocalDensity.current.density
            Box { Box(Modifier.popupRoom(KozmosShadowRole.MapControl, room) { outside++ }) { Box(Modifier.size(48.dp, 200.dp).testTag("part")) } }
        }) {
            val part = read().unmerged.first { it.tag == "part" }.frame
            assertEquals("room beside", 60f, room.x / density, 0.5f)
            assertEquals("room above", 60f, room.y / density, 0.5f)
            assertEquals("the part's width", 48f, part.width / density, 0.5f)
            press(part.center, Press.Finger)
            assertEquals("a press on the part is not outside it", 0, outside)
            for (at in listOf(Offset(part.left - 4 * density, part.center.y), Offset(part.center.x, part.bottom + 30 * density))) press(at, Press.Finger)
            assertEquals("a press beside it, and one under it, are", 2, outside)
        }
    }

    /** A panel as wide as the window keeps its width, and has the room that is left. */
    @Test fun aWidePartTakesTheRoomThatIsLeft() {
        val room = PopupRoom()
        var density = 1f
        paparazzi.live(content = {
            density = LocalDensity.current.density
            // The window's root stretches what is outermost to its own size.
            Box {
                Box(Modifier.size(300.dp, 400.dp)) {
                    Box(Modifier.popupRoom(KozmosShadowRole.Overlay, room) {}) { Box(Modifier.size(280.dp, 100.dp).testTag("part")) }
                }
            }
        }) {
            assertEquals("its own width", 280f, read().unmerged.first { it.tag == "part" }.frame.width / density, 0.5f)
            assertEquals("half of what is left", 10f, room.x / density, 0.5f)
            assertTrue("all of it below", room.y / density > 31f)
        }
    }
}
