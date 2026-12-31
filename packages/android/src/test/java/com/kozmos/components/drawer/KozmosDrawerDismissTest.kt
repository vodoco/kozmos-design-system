package com.kozmos.components.drawer

import android.view.KeyEvent
import android.view.View
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.Role
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadSemantics
import com.kozmos.components.dialogWindows
import com.kozmos.components.live
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.search.hardwareKey
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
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
 * still has a named way out. Each is read in the drawer's own window, where
 * an open fixed drawer is drawn (KozmosDrawerWindowTest).
 */
class KozmosDrawerDismissTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    /** The open drawer's window: the one composition in a Dialog's window. */
    private fun LiveSemantics.drawerWindows(): List<View> = dialogWindows(view.rootView)

    /** What TalkBack is told in the open drawer's window. */
    private fun readDrawer(drawer: @Composable () -> Unit): ReadSemantics {
        var tree: ReadSemantics? = null
        paparazzi.live(content = { KozmosMaterialTheme { drawer() } }) {
            frames(4)
            val windows = drawerWindows()
            assertEquals("the open drawer is not in one window of its own: $windows", 1, windows.size)
            tree = readSemanticsOf(windows.single())
        }
        return checkNotNull(tree)
    }

    @Test
    fun backClosesAFixedDrawerOnlyWhileItIsOpen() {
        var open by mutableStateOf(true)
        var dismissed = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosDrawer(
                    open = open,
                    onDismissRequest = { dismissed++; open = false },
                    title = "Filters",
                    showCloseButton = false
                ) { Text("Page") }
            }
        }) {
            frames(3)
            // Back goes to the window in front, the drawer's, as a
            // keyboard's and TalkBack's back gesture do.
            val window = checkNotNull(drawerWindows().singleOrNull()) { "the open drawer has no window of its own" }
            val decor = generateSequence(window) { it.parent as? View }.last { it.javaClass.name.endsWith("DecorView") }
            decor.dispatchKeyEvent(hardwareKey(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_BACK))
            decor.dispatchKeyEvent(hardwareKey(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_BACK))
            // Its window goes with it, once it has slid away (GAP-620).
            frames(10)
            assertEquals("back did not close the drawer", 1, dismissed)
            assertTrue("a closed drawer keeps its window, which takes the back press", drawerWindows().isEmpty())
        }
    }

    @Test
    fun theScrimIsANamedCloseButton() {
        val tree = readDrawer {
            KozmosDrawer(
                open = true,
                onDismissRequest = {},
                title = "Filters",
                showCloseButton = false
            ) { Text("Page") }
        }
        // With no close drawn, the one node named "Close drawer" is the scrim.
        val scrim = tree.named("Close drawer")
        assertEquals("the scrim is not a button", Role.Button, scrim.role)
        assertNotNull("the scrim does not close", scrim.click)
        assertEquals("the scrim's action is not named", "Close drawer", scrim.clickLabel)
    }

    @Test
    fun thePanelIsAPaneNamedByItsTitle() {
        val titled = readDrawer {
            KozmosDrawer(open = true, onDismissRequest = {}, title = "Filters") { Text("Page") }
        }
        assertTrue(
            "the titled fixed drawer is no pane named Filters: ${titled.merged.mapNotNull { it.paneTitle }}",
            titled.merged.any { it.paneTitle == "Filters" }
        )
    }

    @Test
    fun thePanelIsAPaneNamedByItsLabel() {
        val labelled = readDrawer {
            KozmosDrawer(
                open = true,
                onDismissRequest = {},
                label = "Layers",
                drawerContent = { Text("Body") }
            ) { Text("Page") }
        }
        assertTrue(
            "the labelled fixed drawer is no pane named Layers: ${labelled.merged.mapNotNull { it.paneTitle }}",
            labelled.merged.any { it.paneTitle == "Layers" }
        )
    }
}
