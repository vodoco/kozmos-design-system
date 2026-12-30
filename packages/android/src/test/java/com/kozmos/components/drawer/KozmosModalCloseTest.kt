package com.kozmos.components.drawer

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.dialog.KozmosDialogPanel
import com.kozmos.components.readSettledSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 251 (GAP-372) on Compose: Drawer's and Dialog's close is one
 * close, a 48 target, Compose's minimum touch target (the web's and SwiftUI's
 * are 44), named by `closeLabel`. A fixed drawer's close and an inline
 * drawer's own were 44; the header's and Dialog's were 48 already. The
 * drawer's close is in its panel's corner, as the web's (decision 313): its
 * 44 as drawn 8 from the top and the end inside the panel's line, so its
 * centre 31 from both.
 *
 * [KozmosModalCloseLookTest] reads its glyph.
 */
class KozmosModalCloseTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var density = 1f

    private fun read(part: @Composable () -> Unit): ReadSemantics {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C)
        return paparazzi.readSettledSemantics {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                Box(Modifier.size(800.dp, 600.dp).semantics { contentDescription = "Region" }) { part() }
            }
        }
    }

    private fun ReadNode.dp() = Rect(frame.left / density, frame.top / density, frame.right / density, frame.bottom / density)
    private fun ReadSemantics.panel(name: String) = merged.first { it.paneTitle == name }.dp()

    @Test fun everyOverlayCloseIsA48TargetAndTheDrawersIsInTheCorner() {
        val wrong = mutableListOf<String>()
        fun check(part: String, tree: ReadSemantics, name: String, pane: String?, at: Float = 31f) {
            // The close, not the fixed drawer's scrim, which is named as it is.
            val close = tree.merged.filter { it.description == name && it.role != null && it.dp().width < 100f }
            if (close.size != 1) {
                wrong += "$part: ${close.size} closes named $name among ${tree.names()}"
                return
            }
            val target = close.single().dp()
            if (kotlin.math.abs(target.width - 48f) > 0.5f || kotlin.math.abs(target.height - 48f) > 0.5f) {
                wrong += "$part: the close's target is ${target.width} by ${target.height}, not 48"
            }
            if (pane != null) {
                val panel = tree.panel(pane)
                val fromTop = target.center.y - panel.top
                val fromEnd = panel.right - target.center.x
                if (kotlin.math.abs(fromTop - at) > 0.5f || kotlin.math.abs(fromEnd - at) > 0.5f) {
                    wrong += "$part: the close's centre is $fromTop from the panel's top and $fromEnd from its end, not $at"
                }
            }
        }
        check(
            "fixed drawer",
            read { KozmosFixedDrawerLayer(KozmosDrawerSide.Right, true, "Filters", "Close drawer", {}) { Text("Levels") } },
            "Close drawer",
            "Filters",
            // Its line is on its start edge alone, the one that faces the page.
            at = 30f
        )
        check(
            "inline drawer",
            read {
                KozmosDrawer(open = true, onDismissRequest = {}, placement = KozmosDrawerPlacement.Inline, label = "Filters",
                    drawerContent = { Text("Levels") }) {}
            },
            "Close drawer",
            "Filters"
        )
        check(
            "inline drawer's header",
            read { KozmosDrawer(open = true, onDismissRequest = {}, title = "Filters", placement = KozmosDrawerPlacement.Inline) {} },
            "Close drawer",
            null
        )
        check(
            "dialog",
            read { KozmosDialogPanel(onDismissRequest = {}, content = KozmosDialogContent(title = "Route")) },
            "Close dialog",
            null
        )
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }

    /** Named by `closeLabel`, "Close drawer" by default, as Dialog's is by its own. */
    @Test fun theDrawersCloseAndScrimAreNamedByCloseLabel() {
        assertEquals("Close drawer", KozmosDrawerContent(title = "Filters").closeLabel)
        val wrong = mutableListOf<String>()
        fun named(part: String, tree: ReadSemantics, closes: Int) {
            val found = tree.merged.count { it.description == "Fermer" }
            if (found != closes) wrong += "$part: $found nodes named Fermer, not $closes, among ${tree.names()}"
            if (tree.merged.any { it.description == "Close drawer" }) wrong += "$part: still named Close drawer"
        }
        // The fixed drawer's close and its scrim, which closes it as the close does.
        named(
            "fixed drawer",
            read { KozmosFixedDrawerLayer(KozmosDrawerSide.Right, true, "Filtres", "Fermer", {}) { Text("Niveaux") } },
            closes = 2
        )
        named(
            "inline drawer",
            read {
                KozmosDrawer(open = true, onDismissRequest = {}, placement = KozmosDrawerPlacement.Inline, label = "Filtres",
                    closeLabel = "Fermer", drawerContent = { Text("Niveaux") }) {}
            },
            closes = 1
        )
        named(
            "inline drawer's header",
            read {
                KozmosDrawer(open = true, onDismissRequest = {}, title = "Filtres", placement = KozmosDrawerPlacement.Inline,
                    closeLabel = "Fermer") {}
            },
            closes = 1
        )
        named(
            "content",
            read {
                KozmosDrawer(open = true, onDismissRequest = {},
                    content = KozmosDrawerContent(title = "Filtres", placement = KozmosDrawerPlacement.Inline, closeLabel = "Fermer"))
            },
            closes = 1
        )
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }
}
