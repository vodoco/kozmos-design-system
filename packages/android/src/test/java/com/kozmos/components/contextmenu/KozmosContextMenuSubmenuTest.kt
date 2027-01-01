package com.kozmos.components.contextmenu

import android.os.SystemClock
import android.view.KeyEvent
import android.view.View
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadSemantics
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.live
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuContentType
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.popupWindows
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Rule
import org.junit.Test

/** Decision 342 in a context menu, whose rows are Menu's: with a header over them and without. */
class KozmosContextMenuSubmenuTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val menu = KozmosMenuContent(
        items = listOf(KozmosMenuItem("Edit"), KozmosMenuItem("Move to level", submenuItems = listOf("Level 1", "Level 2"))),
        contentType = KozmosMenuContentType.Submenu
    )
    private val picked = mutableListOf<Pair<String, String?>>()
    private val told = mutableListOf<Boolean>()
    private val sent = mutableListOf<KozmosAnalyticsEvent>()

    @Composable
    private fun Area(state: KozmosContextMenuState, headed: Boolean) = CompositionLocalProvider(
        LocalIndication provides UnpaintedIndication, LocalKozmosAnimatorScale provides 0f, LocalKozmosAnalytics provides { sent += it }
    ) {
        KozmosMaterialTheme {
            Box {
                KozmosContextMenuArea(
                    menu, { picked += it.text to it.parent }, Modifier.size(200.dp, 80.dp), "Show menu", state,
                    header = if (headed) ({ Box(Modifier.fillMaxWidth().height(44.dp)) { Text("Gate A12") } }) else null,
                    menuLabel = "Actions for Gate A12", onOpenChange = { told += it }
                ) { Text("The map") }
            }
        }
    }

    private fun LiveSemantics.menu(): ReadSemantics = readSemanticsOf(popupWindows(view.rootView).single())
    private fun LiveSemantics.rows(): List<String> = menu().merged.filter { it.click != null }.mapNotNull { it.words }
    private suspend fun LiveSemantics.pick(words: String) {
        menu().merged.single { it.click != null && it.words == words }.click!!.invoke()
        frames(4)
    }

    private suspend fun LiveSemantics.back() {
        val popup = popupWindows(view.rootView).single().parent as View
        val now = SystemClock.uptimeMillis()
        for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) popup.dispatchKeyEvent(KeyEvent(now, now, action, KeyEvent.KEYCODE_BACK, 0))
        frames(4)
    }

    @Test fun itsRowsOpenInPlaceUnderItsHeaderAndGoBackAndAPickClosesIt() {
        for (headed in listOf(false, true)) {
            picked.clear(); told.clear(); sent.clear()
            val state = KozmosContextMenuState()
            paparazzi.live(durationMillis = 5000, content = { Area(state, headed) }) {
                state.openAt = IntOffset(30, 30)
                frames(6)
                pick("Move to level")
                assertEquals("headed $headed", listOf("Back, Move to level", "Level 1", "Level 2"), rows())
                assertEquals("headed $headed: what the menu acts on stays over it", if (headed) 1 else 0, menu().merged.count { "Gate A12" in it.texts })
                assertEquals("headed $headed: and its name", listOf("Actions for Gate A12"), menu().merged.mapNotNull { it.paneTitle })
                back()
                assertEquals("headed $headed: Back", listOf("Edit", "Move to level"), rows())
                assertNotNull("headed $headed: still open", state.openAt)
                pick("Move to level")
                pick("Back, Move to level")
                assertEquals("headed $headed: its first row", listOf("Edit", "Move to level"), rows())
                assertEquals("headed $headed: none of it is told", Triple(0, 0, 0), Triple(picked.size, told.size, sent.size))
                pick("Move to level")
                pick("Level 2")
                assertEquals(listOf<Pair<String, String?>>("Level 2" to "Move to level"), picked)
                assertNull("headed $headed: closed", state.openAt)
                assertEquals("headed $headed: told once", listOf(false) to listOf(KozmosAnalyticsEvent("ContextMenu", "menu_item_selected")), told to sent)
                state.openAt = IntOffset(30, 30)
                frames(6)
                assertEquals("headed $headed: opened again", listOf("Edit", "Move to level"), rows())
            }
        }
    }
}
