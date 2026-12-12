package com.kozmos.components.drawer

import androidx.activity.OnBackPressedDispatcher
import androidx.activity.OnBackPressedDispatcherOwner
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.semantics.Role
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleRegistry
import com.kozmos.components.live
import com.kozmos.components.readSettledSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A fixed KozmosDrawer is left the ways the platform offers (review of
 * decision 245, GAP-372): back, which TalkBack's back gesture sends, closes
 * it while it is open, as its scrim and its close do; the scrim is a named
 * action, "Close drawer", the close's own words, not an unnamed node; and
 * the panel is a pane named by its title or label, as Compose's own sheets
 * announce themselves. So a drawer drawn with `showCloseButton = false`
 * still has a named way out. TalkBack still reaches the page under the
 * scrim: the drawer is drawn in its caller's box, not a window.
 */
class KozmosDrawerDismissTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    /** A host's back dispatcher, resumed, as an Activity gives one. */
    private class BackOwner : OnBackPressedDispatcherOwner {
        private val registry = LifecycleRegistry.createUnsafe(this).apply {
            currentState = Lifecycle.State.RESUMED
        }
        override val lifecycle: Lifecycle get() = registry
        override val onBackPressedDispatcher = OnBackPressedDispatcher()
    }

    @Test
    fun backClosesAFixedDrawerOnlyWhileItIsOpen() {
        val owner = BackOwner()
        var open by mutableStateOf(true)
        var dismissed = 0
        paparazzi.live(content = {
            CompositionLocalProvider(
                LocalOnBackPressedDispatcherOwner provides owner,
                LocalLifecycleOwner provides owner
            ) {
                KozmosMaterialTheme {
                    KozmosDrawer(
                        open = open,
                        onDismissRequest = { dismissed++; open = false },
                        title = "Filters",
                        showCloseButton = false
                    ) { Text("Page") }
                }
            }
        }) {
            frames(3)
            val dispatcher = owner.onBackPressedDispatcher
            assertTrue("an open fixed drawer takes no back press", dispatcher.hasEnabledCallbacks())
            dispatcher.onBackPressed()
            assertEquals("back did not close the drawer", 1, dismissed)
            frames(3)
            assertFalse("a closed drawer still takes the back press", dispatcher.hasEnabledCallbacks())
        }
    }

    @Test
    fun theScrimIsANamedCloseButton() {
        val tree = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosDrawer(
                    open = true,
                    onDismissRequest = {},
                    title = "Filters",
                    showCloseButton = false
                ) { Text("Page") }
            }
        }
        // With no close drawn, the one node named "Close drawer" is the scrim.
        val scrim = tree.named("Close drawer")
        assertEquals("the scrim is not a button", Role.Button, scrim.role)
        assertNotNull("the scrim does not close", scrim.click)
        assertEquals("the scrim's action is not named", "Close drawer", scrim.clickLabel)
    }

    // One read to a test: a second composition in the same test gets no
    // frames (SemanticsReading.kt).
    @Test
    fun thePanelIsAPaneNamedByItsTitle() {
        val titled = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosDrawer(open = true, onDismissRequest = {}, title = "Filters") { Text("Page") }
            }
        }
        assertTrue(
            "the titled fixed drawer is no pane named Filters: ${titled.merged.mapNotNull { it.paneTitle }}",
            titled.merged.any { it.paneTitle == "Filters" }
        )
    }

    @Test
    fun thePanelIsAPaneNamedByItsLabel() {
        val labelled = paparazzi.readSettledSemantics {
            KozmosMaterialTheme {
                KozmosDrawer(
                    open = true,
                    onDismissRequest = {},
                    label = "Layers",
                    drawerContent = { Text("Body") }
                ) { Text("Page") }
            }
        }
        assertTrue(
            "the labelled fixed drawer is no pane named Layers: ${labelled.merged.mapNotNull { it.paneTitle }}",
            labelled.merged.any { it.paneTitle == "Layers" }
        )
    }
}
