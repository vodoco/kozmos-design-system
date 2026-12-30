package com.kozmos.components.looks

import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.savelocationcard.KozmosSaveLocationCard
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** The buttons of a route's setup and of a saved place that are not the main one: black in the subtle edge (decision 303). */
class KozmosPlaceButtonInkTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private class Colours(val ink: Int, val edge: Int, val themed: Int, val save: Int, val guide: Int)

    private fun draw(dark: Boolean, content: @Composable () -> Unit): Pair<PartDrawing, Colours> {
        lateinit var colours: Colours
        val drawn = paparazzi.drawPart(frames, dark, zoom = 1.5f) {
            colours = Colours(
                KozmosInk.Default.toArgb(), KozmosThemeTokens.semanticsBorderSubtle.toArgb(),
                KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle.toArgb(),
                KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb(), KozmosThemeTokens.componentsPrimaryButtonsSuccessButtonBackgroundIdle.toArgb()
            )
            content()
        }
        return drawn to colours
    }

    /** The button called [name], to the outside of its line. */
    private fun PartDrawing.button(name: String): Rect =
        boxOf(tree.merged.first { it.click != null && (it.description == name || name in it.texts) }).let { checkNotNull(extent(it)) { "$name is not drawn" } }

    /** What of the button called [name] is not black in the subtle edge. */
    private fun PartDrawing.notBlack(name: String, colours: Colours, dark: Boolean): List<String> {
        val button = button(name)
        val side = Rect(button.left - 1f, button.center.y - 5f, button.left + 3f, button.center.y + 5f)
        val theme = if (dark) "dark" else "light"
        return listOfNotNull(
            "$name, $theme: its words and icon are not black".takeIf { count(colours.ink, button.deflate(4f), tolerance = 3) <= 20 },
            "$name, $theme: its edge is not the subtle one".takeIf { count(colours.edge, side, tolerance = 3) < 10 },
            "$name, $theme: some of it is the theme's colour".takeIf { count(colours.themed, button, tolerance = 3) > 0 }
        )
    }

    /** Its X is 20 too, as a place's card's: 12 of it is drawn. */
    @Test fun theCloseOfARoutesSetupIsBlackInTheSubtleEdge() {
        val faults = listOf(false, true).flatMap { dark ->
            val (drawn, colours) = draw(dark) {
                KozmosRouteSetupPanel(true, {}, {}, title = "Set up", closeLabel = "Close", presentation = KozmosRoutePresentation.Standalone) { Text("From") }
            }
            val cross = checkNotNull(drawn.extent(drawn.button("Close").deflate(8f)) { !DrawnPixels.matches(it, drawn.page, 40) })
            drawn.notBlack("Close", colours, dark) + listOfNotNull("Close, dark $dark: its X is ${cross.width} wide, not 12".takeIf { !PartDrawing.near(cross.width, 12f) })
        }
        assertEquals(emptyList<String>(), faults)
    }

    @Test fun removingASavedPlaceIsBlackAndTheOthersKeepTheirColour() {
        val faults = listOf(false, true).flatMap { dark ->
            val (saved, colours) = draw(dark) { KozmosSaveLocationCard(Modifier.width(208.dp), isSaved = true, onSaveToggle = {}, onRouteToLocation = {}) }
            val (unsaved, _) = draw(dark) { KozmosSaveLocationCard(Modifier.width(208.dp), onSaveToggle = {}) }
            saved.notBlack("Remove Location", colours, dark) + listOfNotNull(
                "Guide Me, dark $dark: not in its own colour".takeIf { saved.count(colours.guide, saved.button("Guide Me"), tolerance = 3) < 500 },
                "Save Location, dark $dark: not in the theme's colour".takeIf { unsaved.count(colours.save, unsaved.button("Save Location"), tolerance = 3) < 500 }
            )
        }
        assertEquals(emptyList<String>(), faults)
    }
}
