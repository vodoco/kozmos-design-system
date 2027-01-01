package com.kozmos.components.drawer

import android.graphics.Insets
import android.view.WindowInsets
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.statusBars
import androidx.compose.material3.DrawerState
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * Decision 341: a side drawer starts 16 under the status bar, where the tall
 * bottom sheet stops, so the bar is on the page's one colour, and runs to the
 * foot under the navigation bar, as SwiftUI's does. It started on the status
 * bar's own edge and stopped over the navigation bar.
 */
class KozmosDrawerStatusBarTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var density = 1f

    private fun Rect.dp() = Rect(left / density, top / density, right / density, bottom / density)
    private fun ReadSemantics.pane(name: String) = merged.single { it.paneTitle == name }.bounds.dp()

    private fun LiveSemantics.give(status: Int, navigation: Int) {
        view.dispatchApplyWindowInsets(
            WindowInsets.Builder()
                .setInsets(WindowInsets.Type.statusBars(), Insets.of(0, (status * density).toInt(), 0, 0))
                .setInsets(WindowInsets.Type.navigationBars(), Insets.of(0, 0, 0, (navigation * density).toInt()))
                .build()
        )
    }

    private val phones = listOf(0 to 0, 24 to 24, 24 to 48, 40 to 24, 0 to 48)

    /** Where the panel, its close and what fills it are, for each phone's bars. */
    private fun read(side: KozmosDrawerSide, way: LayoutDirection, each: (what: String, bars: Pair<Int, Int>, screen: Float, panel: Rect, close: Rect, inside: Rect) -> Unit) {
        paparazzi.live(content = {
            density = LocalDensity.current.density
            CompositionLocalProvider(LocalLayoutDirection provides way) {
                KozmosMaterialTheme {
                    KozmosFixedDrawerLayer(side, true, "Filters", "Close it", {}) {
                        val fill = if (side == KozmosDrawerSide.Left || side == KozmosDrawerSide.Right) Modifier.fillMaxHeight() else Modifier.height(80.dp)
                        Box(Modifier.fillMaxWidth().then(fill).semantics { contentDescription = "Inside" })
                    }
                }
            }
        }) {
            for (bars in phones) {
                give(bars.first, bars.second)
                frames(4)
                val tree = read()
                // The scrim has the close's name too: the close is the small one.
                val close = tree.merged.filter { it.description == "Close it" }.map { it.bounds.dp() }.minBy { it.width }
                each("$side, $way, bars $bars", bars, view.height / density, tree.pane("Filters"), close, tree.named("Inside").bounds.dp())
            }
        }
    }

    private val wrong = mutableListOf<String>()
    private fun near(what: String, got: Float, want: Float) {
        if (kotlin.math.abs(got - want) > 0.6f) wrong += "$what: $got, not $want"
    }

    @Test fun aSideDrawerStartsSixteenUnderTheStatusBarAndRunsToTheFoot() {
        for (side in listOf(KozmosDrawerSide.Left, KozmosDrawerSide.Right)) for (way in LayoutDirection.values()) read(side, way) { what, (status, navigation), screen, panel, close, inside ->
            near("$what: its top", panel.top, if (status == 0) 0f else status + 16f)
            near("$what: its foot", panel.bottom, screen)
            // Its line is a point more where its top faces the page. The close is 48 to press, 44 to see.
            val line = if (status == 0) 0f else 1f
            near("$what: the close under its top", close.top - panel.top, 6f + line)
            near("$what: what it holds, under its top", inside.top - panel.top, 16f + line)
            near("$what: what it holds, over the navigation bar", inside.bottom, screen - navigation - 16f)
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    @Test fun oneAtTheFootRunsUnderTheNavigationBarAndOneAtTheTopIsAsItWas() {
        read(KozmosDrawerSide.Bottom, LayoutDirection.Ltr) { what, (_, navigation), screen, panel, _, inside ->
            near("$what: its foot", panel.bottom, screen)
            near("$what: its height", panel.height, 80f + 32f + 1f + navigation)
            near("$what: what it holds, over the navigation bar", inside.bottom, screen - navigation - 16f)
        }
        read(KozmosDrawerSide.Top, LayoutDirection.Ltr) { what, (status, _), _, panel, _, _ ->
            near("$what: its top", panel.top, status.toFloat())
            near("$what: its height", panel.height, 80f + 32f + 1f)
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    /** The drawer on Material's state too, but where a page's own bar already keeps it under the phone's. */
    @Test fun theDrawerOnMaterialsStateStartsThereToo() {
        for (kept in listOf(false, true)) {
            val state = DrawerState(DrawerValue.Open)
            paparazzi.live(content = {
                density = LocalDensity.current.density
                KozmosMaterialTheme {
                    val page = if (kept) Modifier.consumeWindowInsets(androidx.compose.foundation.layout.WindowInsets.statusBars) else Modifier
                    Box(page.fillMaxSize()) {
                        KozmosDrawer({ Box(Modifier.fillMaxWidth().height(80.dp).semantics { contentDescription = "Sheet" }) }, drawerState = state) { Text("Page") }
                    }
                }
            }) {
                for ((status, navigation) in phones) {
                    give(status, navigation)
                    frames(6)
                    near("kept clear $kept, bars $status and $navigation", read().named("Sheet").bounds.dp().top, if (kept || status == 0) 0f else status + 16f)
                }
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }
}
