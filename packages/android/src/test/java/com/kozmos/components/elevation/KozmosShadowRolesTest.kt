package com.kozmos.components.elevation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.card.KozmosCard
import com.kozmos.components.card.KozmosCardContent
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.dialog.KozmosDialogPanel
import com.kozmos.components.drawPart
import com.kozmos.components.dynamicisland.KozmosDynamicIsland
import com.kozmos.components.dynamicisland.KozmosDynamicIslandState
import com.kozmos.components.feedbackcard.KozmosFeedbackCard
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButton
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.popover.KozmosPickerPanel
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.savelocationcard.KozmosSaveLocationCard
import com.kozmos.tokens.KozmosShadows
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Each part casts its role's shadow (`Semantics.Elevation`), as React's names
 * it: the part's shadow is compared, point by point below its foot, with one a
 * plain box of its size casts from the role. Parts wrote their own numbers, 6,
 * 12 and 20 dp, which no check saw, and a Card cast none.
 */
class KozmosShadowRolesTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private class Lifted(val name: String, val role: Dp, val corner: Dp, val draw: @Composable (Modifier) -> Unit)

    private val panel = 24.dp

    private val parts = listOf(
        Lifted("Card", KozmosShadows.semanticsElevationRaised, 20.dp) { KozmosCard(it.fillMaxWidth()) { KozmosCardContent { Text("Terminal 1") } } },
        Lifted("FloatingActionButton", KozmosShadows.semanticsElevationOverlay, 28.dp) {
            KozmosFloatingActionButton(onClick = {}, modifier = it, contentDescription = "Add")
        },
        Lifted("FeedbackCard", KozmosShadows.semanticsElevationOverlay, panel) { KozmosFeedbackCard(modifier = it) },
        Lifted("RouteSummary", KozmosShadows.semanticsElevationOverlay, panel) { KozmosRouteSummary("5 min", "200 m", onEndRoute = {}, modifier = it) },
        Lifted("SaveLocationCard", KozmosShadows.semanticsElevationOverlay, panel) { KozmosSaveLocationCard(modifier = it) },
        Lifted("Dialog", KozmosShadows.semanticsElevationOverlay, 20.dp) {
            KozmosDialogPanel(onDismissRequest = {}, content = KozmosDialogContent("Leave the route?"), modifier = it)
        },
        Lifted("a picker's panel", KozmosShadows.semanticsElevationOverlay, 16.dp) { KozmosPickerPanel(it) { Text("Today") } },
        Lifted("DynamicIsland", KozmosShadows.semanticsElevationOverlay, 100.dp) {
            KozmosDynamicIsland(state = KozmosDynamicIslandState.Compact, modifier = it)
        }
    )

    @Test fun eachPartCastsItsRolesShadow() {
        val wrong = mutableListOf<String>()
        for (part in parts) {
            val drawn = paparazzi.drawPart(frames, zoom = 1f) { part.draw(Modifier.testTag("part")) }
            val box = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "part" })
            val meant = paparazzi.drawPart(frames, zoom = 1f) {
                Box(Modifier.padding(start = box.left.dp, top = box.top.dp)) {
                    val shape = RoundedCornerShape(part.corner)
                    Box(
                        Modifier.size(box.width.dp, box.height.dp).shadow(part.role, shape)
                            .background(KozmosThemeTokens.primitivesColorsBackground0, shape)
                    )
                }
            }
            val below = (2..20 step 2).map { box.bottom + it }
            val cast = below.map { DrawnPixels.lightness(drawn.at(box.center.x, it)) / 3 }
            val role = below.map { DrawnPixels.lightness(meant.at(box.center.x, it)) / 3 }
            assertTrue("${part.name}: the role casts nothing here", role.any { it < 253 })
            if (cast.zip(role).any { (a, b) -> kotlin.math.abs(a - b) > 1 }) wrong += "${part.name}: $cast, not $role"
        }
        assertEquals(emptyList<String>(), wrong)
    }
}
