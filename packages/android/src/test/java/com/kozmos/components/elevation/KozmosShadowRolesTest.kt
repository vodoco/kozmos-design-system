package com.kozmos.components.elevation

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.arrivalpanel.KozmosArrivalPanel
import com.kozmos.components.card.KozmosCard
import com.kozmos.components.card.KozmosCardContent
import com.kozmos.components.clientappbanner.KozmosClientAppBanner
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.dialog.KozmosDialogPanel
import com.kozmos.components.drawPart
import com.kozmos.components.dynamicisland.KozmosDynamicIsland
import com.kozmos.components.dynamicisland.KozmosDynamicIslandState
import com.kozmos.components.feedbackcard.KozmosFeedbackCard
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButton
import com.kozmos.components.floorselector.KozmosFloorSelector
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButton
import com.kozmos.components.mapcontrolsgroup.KozmosMapControlsGroup
import com.kozmos.components.mapstatuspill.KozmosMapStatusPill
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.poicard.KozmosPOICard
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanelPresentation
import com.kozmos.components.popover.KozmosPickerPanel
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.savelocationcard.KozmosSaveLocationCard
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.toast.KozmosToastContent
import com.kozmos.components.toast.KozmosToastSurface
import com.kozmos.components.wayfindingcard.KozmosWayfindingCard
import com.kozmos.contracts.KozmosPOIPresentation
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * Each part casts its role's shadow, as React names it (`Semantics.Elevation`),
 * and as the token draws it: every layer, its offset, its blur and each
 * theme's alpha, under the part's foot and beside it. Android cast Material's
 * elevation instead, one tighter and darker shadow whatever the role's colour,
 * which was the same in the dark.
 */
class KozmosShadowRolesTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private class Lifted(val name: String, val role: String, val corner: Float, val draw: @Composable (Modifier) -> Unit)

    private val parts = listOf(
        Lifted("Card", "Raised", 20f) { KozmosCard(it.fillMaxWidth()) { KozmosCardContent { Text("Terminal 1") } } },
        Lifted("POICard", "Raised", 20f) { KozmosPOICard("Harbour Coffee", it) },
        Lifted("SearchBar", "Floating", 16f) { KozmosSearchBar("", {}, modifier = it) },
        Lifted("Toast", "Floating", 16f) { KozmosToastSurface(KozmosToastContent("Saved"), it, null, null) },
        Lifted("ClientAppBanner", "Floating", 20f) { KozmosClientAppBanner("Northfield", "Open", {}, it) },
        Lifted("WayfindingCard", "Floating", 20f) { KozmosWayfindingCard(it) { Text("From") } },
        Lifted("FloorSelector's list", "Floating", 20f) { KozmosFloorSelector(listOf("2", "1"), "1", {}, it) },
        Lifted("FloatingActionButton", "Overlay", 28f) { KozmosFloatingActionButton(onClick = {}, modifier = it, contentDescription = "Add") },
        Lifted("FeedbackCard", "Overlay", 24f) { KozmosFeedbackCard(modifier = it) },
        Lifted("RouteSummary", "Overlay", 24f) { KozmosRouteSummary("5 min", "200 m", onEndRoute = {}, modifier = it) },
        Lifted("SaveLocationCard", "Overlay", 24f) { KozmosSaveLocationCard(modifier = it) },
        Lifted("ArrivalPanel", "Overlay", 24f) { KozmosArrivalPanel("Gate 12", {}, it, presentation = KozmosRoutePresentation.Standalone) },
        Lifted("Dialog", "Overlay", 20f) { KozmosDialogPanel(onDismissRequest = {}, content = KozmosDialogContent("Leave the route?"), modifier = it) },
        Lifted("a picker's panel", "Overlay", 16f) { KozmosPickerPanel(it) { Text("Today") } },
        Lifted("DynamicIsland", "Overlay", 100f) { KozmosDynamicIsland(state = KozmosDynamicIslandState.Compact, modifier = it) },
        Lifted("MapControlButton", "Map Control", 16f) { KozmosMapControlButton("Locate me", {}, it, icon = {}) },
        Lifted("MapControlsGroup", "Map Control", 16f) { KozmosMapControlsGroup(it, onZoomIn = {}, onZoomOut = {}) },
        Lifted("MapStatusPill", "Map Control", 16f) { KozmosMapStatusPill("Calculating route", it) }
    )

    @Test fun eachPartCastsItsRolesShadow() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (part in parts) {
            // On white in the dark theme too: a black page shows no shadow.
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f, ground = { Color.White }) { part.draw(Modifier.testTag("part")) }
            val box = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "part" })
            val token = TokenShadow.of(part.role, dark)
            val below = listOf(1f, 2f, 4f, 8f, 12f, 20f, 32f).map { box.width / 2 to box.height + it }
            val beside = listOf(2f, 4f, 8f).map { -it to box.height / 2 }
            fun read(points: List<Pair<Float, Float>>) = points.map { (x, y) -> DrawnPixels.lightness(drawn.at(box.left + x, box.top + y)) / 3 }
            // The token's grey where the pixel read is.
            fun meant(points: List<Pair<Float, Float>>) = points.map { (x, y) ->
                Math.round(token.grey(drawn.middle(box.left + x) - box.left, drawn.middle(box.top + y) - box.top, box.width, box.height, part.corner))
            }
            for ((where, points) in listOf("below" to below, "beside" to beside)) {
                val cast = read(points)
                val role = meant(points)
                if (cast.zip(role).any { (a, b) -> !PartDrawing.near(a.toFloat(), b.toFloat(), 3f) }) {
                    wrong += "${part.name} ${if (dark) "dark" else "light"}, $where: $cast, not $role"
                }
            }
        }
        assertEquals(emptyList<String>(), wrong)
    }

    /** A place's own card lies on the page, or on what holds it, as React's and SwiftUI's: it casts none. */
    @Test fun aPlacesOwnCardCastsNone() {
        val place = KozmosPOIPresentation(id = "a", name = "Harbour Coffee")
        for (presentation in KozmosPOIDetailPanelPresentation.values()) {
            val drawn = paparazzi.drawPart(frames, zoom = 1f, ground = { Color.White }) {
                KozmosPOIDetailPanel(place, emptyMap(), { _, _ -> }, Modifier.testTag("part"), presentation = presentation)
            }
            val box = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "part" })
            val under = listOf(1f, 4f, 8f).map { DrawnPixels.lightness(drawn.at(box.center.x, box.bottom + it)) / 3 }
            assertEquals("$presentation", listOf(255, 255, 255), under)
        }
    }
}
