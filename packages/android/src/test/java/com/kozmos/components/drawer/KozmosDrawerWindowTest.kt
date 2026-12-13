package com.kozmos.components.drawer

import android.view.View
import android.view.WindowManager
import androidx.compose.material3.Text
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.window.DialogWindowProvider
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.live
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotSame
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-372's target on Compose: an open fixed KozmosDrawer is hosted in a
 * window of its own, as KozmosDialog is, so TalkBack walks the drawer alone.
 * The page's controls under its scrim are in the page's window, which the
 * drawer's covers. It was drawn in its caller's box, in the page's own
 * window, where TalkBack reached the page's controls past the scrim.
 */
class KozmosDrawerWindowTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    @Test
    fun talkBackStaysInAnOpenFixedDrawer() {
        var drawerView: View? = null
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosDrawer(
                    open = true,
                    onDismissRequest = {},
                    label = "Filters",
                    drawerContent = {
                        drawerView = LocalView.current
                        Text("Levels")
                    }
                ) {
                    KozmosButton(onClick = {}) { Text("Open map") }
                }
            }
        }) {
            frames(4)
            val window = checkNotNull(drawerView) { "the drawer drew nothing" }
            val drawer = readSemanticsOf(window)
            assertTrue(
                "the drawer's tree holds no pane named Filters: ${drawer.merged.mapNotNull { it.paneTitle }}",
                drawer.merged.any { it.paneTitle == "Filters" }
            )
            assertTrue(
                "TalkBack reaches the page's Open map from the open drawer: ${drawer.merged.flatMap { it.texts }}",
                drawer.merged.none { "Open map" in it.texts }
            )
            assertTrue("the drawer's close is not in its tree", drawer.merged.any { it.description == "Close drawer" })
            assertNotSame("the drawer is drawn in the page's window", view, window)
            val page = read()
            assertTrue("the page still has its control", page.merged.any { "Open map" in it.texts })
            assertTrue(
                "the page's window holds the drawer: ${page.merged.mapNotNull { it.paneTitle }}",
                page.merged.none { it.paneTitle == "Filters" }
            )

            // The window adds nothing to the drawer's look: no dim of its
            // own over the drawer's scrim, and none of a dialog's motion.
            val attributes = checkNotNull((window.parent as? DialogWindowProvider)?.window) {
                "the drawer is not in a Dialog's window"
            }.attributes
            assertEquals("the window dims behind the drawer's own scrim", 0, attributes.flags and WindowManager.LayoutParams.FLAG_DIM_BEHIND)
            assertEquals("the window opens with a dialog's animation", 0, attributes.windowAnimations)
        }
    }
}
