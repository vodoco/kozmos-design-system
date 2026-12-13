package com.kozmos.components.dialog

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 245 (GAP-360) on Compose: KozmosDialog's close is Drawer's, a
 * borderless target of 44 at least (48, Compose's minimum, since decision
 * 251) named "Close dialog" (or `closeLabel`), drawn by default, and
 * `showCloseButton = false` draws none, so a confirmation its own actions
 * close has no close in its corner; its actions are still there to close it.
 *
 * Read off the dialog's surface laid out in a 340 by 560 window, as its Dialog
 * window holds it (`KozmosDialogPanel`).
 */
class KozmosDialogCloseTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun read(showCloseButton: Boolean, closeLabel: String? = null) = run {
        var density = 0f
        val tree = paparazzi.readSemantics {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                Box(Modifier.size(340.dp, 560.dp)) {
                    KozmosDialogPanel(
                        onDismissRequest = {},
                        content = KozmosDialogContent(
                            title = "Delete this source?",
                            description = "Its floors and places stop updating.",
                            primaryActionText = "Delete",
                            secondaryActionText = "Keep it",
                            showCloseButton = showCloseButton
                        ).let { if (closeLabel != null) it.copy(closeLabel = closeLabel) else it },
                        onPrimaryAction = {},
                        onSecondaryAction = {}
                    )
                }
            }
        }
        density to tree
    }

    @Test fun theCloseIsDrawnByDefaultAsOneFortyFourTarget() {
        val (d, tree) = read(showCloseButton = true)
        val closes = tree.merged.filter { it.description == "Close dialog" }
        assertEquals("one close, named for TalkBack", 1, closes.size)
        assertTrue("its target is 44 at least, read ${closes[0].frame.width / d}", closes[0].frame.width >= 44f * d - 1f)
    }

    /** Named as Drawer's close is, and by the product's words when given. */
    @Test fun theCloseIsNamedByCloseLabelCloseDialogByDefault() {
        assertEquals("Close dialog", KozmosDialogContent(title = "Route").closeLabel)
        val (_, tree) = read(showCloseButton = true, closeLabel = "Fermer")
        assertEquals(
            "the close is named by closeLabel: ${tree.merged.map { it.description }}",
            1,
            tree.merged.count { it.description == "Fermer" }
        )
        assertTrue("and not by the default", tree.merged.none { it.description == "Close dialog" })
    }

    @Test fun showCloseButtonFalseDrawsNoCloseAndKeepsTheActions() {
        val (_, tree) = read(showCloseButton = false)
        assertTrue(
            "no close: ${tree.merged.filter { it.description == "Close dialog" }}",
            tree.merged.none { it.description == "Close dialog" }
        )
        assertTrue("Keep it is still there to close it", tree.merged.any { it.texts.contains("Keep it") })
        assertTrue("and Delete", tree.merged.any { it.texts.contains("Delete") })
    }
}
