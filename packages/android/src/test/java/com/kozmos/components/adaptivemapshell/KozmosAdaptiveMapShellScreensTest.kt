package com.kozmos.components.adaptivemapshell

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import com.android.resources.Density
import com.kozmos.components.live
import com.kozmos.components.looks.tableOf
import com.kozmos.components.manoeuvrecard.KozmosManoeuvreCard
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.contracts.KozmosInstructionPart
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs

/**
 * `scripts/component-looks/screens.json`: where the sheet, the turn and the
 * logo stand on each screen, the one table the web, the iPhone and Android are
 * held to, read off the shell as it is laid out. One pixel to the dp, and the
 * device larger than any of them.
 */
class KozmosAdaptiveMapShellScreensTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Before fun aLargeDeviceOfOnePixelToTheDp() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C.copy(screenWidth = 1400, screenHeight = 1400, density = Density.MEDIUM, xdpi = 160, ydpi = 160))
    }

    private val rows = (tableOf("screens.json")["screens"] as List<*>).map { it as Map<*, *> }

    private fun Map<*, *>.number(key: String) = this[key] as Float
    private fun Map<*, *>.span(key: String) = (this[key] as Map<*, *>).let { it.number("start") to it.number("width") }

    private fun theTable(direction: LayoutDirection) {
        assertTrue("${rows.size} screens", rows.size >= 19)
        var row by mutableStateOf(rows.first())
        var told: KozmosAdaptiveMapLayout? = null
        val wrong = mutableListOf<String>()
        paparazzi.live(durationMillis = 30_000, content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalLayoutDirection provides direction) {
                    KozmosAdaptiveMapShell(
                        map = {},
                        modifier = Modifier.wrapContentSize(Alignment.TopStart, unbounded = true)
                            .requiredSize(row.number("width").dp, row.number("height").dp).testTag("shell"),
                        attribution = { Box(Modifier.size(60.dp, 24.dp).testTag("logo")) },
                        topBar = {
                            KozmosManoeuvreCard(KozmosDirectionKind.Left, listOf(KozmosInstructionPart("Turn left")), false, {}) {}
                        },
                        panel = { Box(Modifier.fillMaxWidth().height(200.dp)) },
                        panelLabel = "Panel",
                        panelDetent = KozmosMapPanelDetent.Collapsed,
                        onLayoutChange = { told = it }
                    )
                }
            }
        }) {
            for (next in rows) {
                row = next
                frames(20)
                val tree = read().unmerged
                val shell = tree.single { it.tag == "shell" }.frame
                fun start(box: Rect) = if (direction == LayoutDirection.Ltr) box.left - shell.left else shell.right - box.right
                fun near(what: String, expected: Float, actual: Float) {
                    if (abs(expected - actual) > 0.5f) wrong += "${next["name"]}: $what at $actual, not $expected"
                }
                for ((part, box) in listOf("sheet" to tree.single { it.description == "Panel" }.frame, "turn" to tree.single { it.description == "Current manoeuvre" }.frame)) {
                    val (start, width) = next.span(part)
                    near("the $part", start, start(box))
                    near("the $part's width", width, box.width)
                }
                near("the logo", next.number("logo"), start(tree.single { it.tag == "logo" }.frame) + 30)
                // What the app is told is where they are.
                val panel = told!!.panelBounds!!
                near("the panel it tells", tree.single { it.description == "Panel" }.frame.left - shell.left, panel.left.value)
                near("its width", next.span("sheet").second, (panel.right - panel.left).value)
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    @Test fun theSheetTheTurnAndTheLogoStandWhereTheTableSays() = theTable(LayoutDirection.Ltr)

    @Test fun andMirroredRightToLeft() = theTable(LayoutDirection.Rtl)
}
