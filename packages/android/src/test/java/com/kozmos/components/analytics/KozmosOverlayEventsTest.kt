package com.kozmos.components.analytics

import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.bottomsheet.KozmosBottomSheet
import com.kozmos.components.dialog.KozmosDialog
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.drawer.KozmosDrawer
import com.kozmos.components.drawer.KozmosDrawerContent
import com.kozmos.components.drawer.KozmosDrawerHeader
import com.kozmos.components.drawer.KozmosDrawerPlacement
import com.kozmos.components.live
import com.kozmos.components.looks.compositionsIn
import com.kozmos.components.press
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.search.hardwareKey
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * GAP-648: a dialog, a drawer and a bottom sheet say they were closed when the
 * visitor closes them, by the close, the scrim, back or a drag, once and
 * before the app is asked, as React's do. What the app opens or closes by
 * itself sends nothing.
 */
class KozmosOverlayEventsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** What was sent, and "asked" where the app was asked to close it, in their order. */
    private val heard = mutableListOf<Any>()
    private val asked = "asked"

    private val dialogClosed = KozmosAnalyticsEvent("Dialog", "dialog_closed")
    private val drawerClosed = KozmosAnalyticsEvent("Drawer", "drawer_closed")

    /** One of them, the class of the window it is in, or null for one in the page, and its close's words. */
    private class Overlay(val window: String?, val closeLabel: String, val content: @Composable (open: Boolean, dismiss: () -> Unit, dismissible: Boolean) -> Unit)

    private val inADialog = "androidx.compose.ui.window.DialogLayout"
    private val inASheet = "androidx.compose.material3.ModalBottomSheetWindow"

    private val dialogs = mapOf(
        "a dialog" to Overlay(inADialog, "Close dialog") { open, dismiss, dismissible ->
            if (open) KozmosDialog(dismiss, title = "Leave the route?", dismissible = dismissible)
        },
        "a dialog by its content" to Overlay(inADialog, "Close dialog") { open, dismiss, dismissible ->
            if (open) KozmosDialog(dismiss, KozmosDialogContent("Leave the route?", dismissible = dismissible))
        }
    )
    private val ownDialog = Overlay(inADialog, "") { open, dismiss, dismissible ->
        if (open) KozmosDialog(dismiss, dismissible = dismissible) { Text("Leave the route?") }
    }
    private val drawers = mapOf(
        "a drawer" to Overlay(inADialog, "Close drawer") { open, dismiss, dismissible ->
            KozmosDrawer(open, dismiss, "Filters", dismissible = dismissible) { Text("Page") }
        },
        "a drawer by its content" to Overlay(inADialog, "Close drawer") { open, dismiss, dismissible ->
            KozmosDrawer(open, dismiss, KozmosDrawerContent("Filters", dismissible = dismissible))
        },
        "a drawer with its own words" to Overlay(inADialog, "Close drawer") { open, dismiss, dismissible ->
            KozmosDrawer(open, dismiss, dismissible = dismissible, drawerContent = { Text("Levels") }) { Text("Page") }
        }
    )
    private val inPlace = mapOf(
        "a drawer in place" to Overlay(null, "Close drawer") { open, dismiss, _ ->
            KozmosDrawer(open, dismiss, "Filters", placement = KozmosDrawerPlacement.Inline) { Text("Page") }
        },
        "one with its own words" to Overlay(null, "Close drawer") { open, dismiss, _ ->
            KozmosDrawer(open, dismiss, placement = KozmosDrawerPlacement.Inline, drawerContent = { Text("Levels") }) { Text("Page") }
        },
        "one with its own header" to Overlay(null, "Close drawer") { open, dismiss, _ ->
            KozmosDrawer(open, dismiss, placement = KozmosDrawerPlacement.Inline, showCloseButton = false, drawerContent = {
                KozmosDrawerHeader("Filters", showCloseButton = true, onDismissRequest = dismiss)
            }) { Text("Page") }
        }
    )
    private val sheet = Overlay(inASheet, "Close bottom sheet") { open, dismiss, dismissible ->
        if (open) KozmosBottomSheet(dismiss, title = "Levels", showCloseButton = true, dismissible = dismissible) {
            Text("Departures", Modifier.heightIn(min = 48.dp))
        }
    }

    private fun windowsOf(root: View, className: String): List<View> = buildList {
        fun walk(view: View) {
            if (view.javaClass.name == className) add(view)
            if (view is ViewGroup) for (i in 0 until view.childCount) walk(view.getChildAt(i))
        }
        walk(root)
    }

    /** [overlay] shown, or not yet with [open] false, then [act] on its window; and what was heard. */
    private fun heardOf(overlay: Overlay, dismissible: Boolean = true, open: Boolean = true, act: suspend LiveSemantics.(View, MutableState<Boolean>) -> Unit): List<Any> {
        heard.clear()
        val shown = mutableStateOf(open)
        paparazzi.live(durationMillis = 10_000, content = {
            CompositionLocalProvider(LocalKozmosAnalytics provides { heard += it }, LocalIndication provides UnpaintedIndication) {
                KozmosMaterialTheme { Box(Modifier.fillMaxSize()) { overlay.content(shown.value, { heard += asked; shown.value = false }, dismissible) } }
            }
        }) {
            frames(20)
            act(if (open && overlay.window != null) windowsOf(view.rootView, overlay.window).single() else view, shown)
            frames(40)
        }
        return heard.toList()
    }

    private fun LiveSemantics.nodes(): List<ReadNode> = compositionsIn(view.rootView).flatMap { readSemanticsOf(it).merged }

    /** The close itself, not the scrim of the same name, which is as large as the window. */
    private fun LiveSemantics.close(label: String): () -> Unit {
        val close = nodes().filter { it.description == label && it.click != null }.minBy { it.bounds.width }
        return { close.click!!() }
    }

    private fun decorOf(window: View): View = generateSequence(window) { it.parent as? View }.last { it.javaClass.name.endsWith("DecorView") }

    private fun back(window: View) {
        val takesKeys = if (window.javaClass.name == inADialog) decorOf(window) else window
        for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) takesKeys.dispatchKeyEvent(hardwareKey(action, KeyEvent.KEYCODE_BACK))
    }

    /** A press over a dialog's window and before it, past its touch slop. */
    private fun outside(window: View) {
        val down = SystemClock.uptimeMillis()
        for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP))
            MotionEvent.obtain(down, down + action * 50L, action, -200f, -200f, 0).let { decorOf(window).dispatchTouchEvent(it); it.recycle() }
    }

    private suspend fun LiveSemantics.dragDown(window: View) {
        val from = nodes().single { it.description?.contains("Drag handle") == true }.bounds.center
        val down = SystemClock.uptimeMillis()
        for (i in 0..13) {
            val action = when (i) { 0 -> MotionEvent.ACTION_DOWN; 13 -> MotionEvent.ACTION_UP; else -> MotionEvent.ACTION_MOVE }
            val y = from.y + (window.height - 2f - from.y) * minOf(i / 12f, 1f)
            MotionEvent.obtain(down, down + i * 16L, action, from.x, y, 0).let { window.dispatchTouchEvent(it); it.recycle() }
            frames(1)
        }
    }

    @Test fun aDialogTheVisitorClosesSaysSoOnce() {
        val once = listOf(dialogClosed, asked)
        for ((what, dialog) in dialogs) {
            assertEquals("$what, by its close", once, heardOf(dialog) { _, _ -> close(dialog.closeLabel)() })
            assertEquals("$what, by back", once, heardOf(dialog) { window, _ -> back(window) })
            assertEquals("$what, by a press outside", once, heardOf(dialog) { window, _ -> outside(window) })
        }
        assertEquals("one with its own words, by back", once, heardOf(ownDialog) { window, _ -> back(window) })
        assertEquals("one with its own words, by a press outside", once, heardOf(ownDialog) { window, _ -> outside(window) })
    }

    /** The action is the app's: its press is a button's, and what the app does next is not the visitor's closing. */
    @Test fun aDialogsActionIsItsButtonsAlone() {
        val dialog = Overlay(inADialog, "") { open, dismiss, _ -> if (open) KozmosDialog({}, "Leave the route?", primaryActionText = "Leave", onPrimaryAction = dismiss) }
        val sent = heardOf(dialog) { _, _ -> nodes().single { "Leave" in it.texts && it.click != null }.click!!() }
        assertEquals(listOf("Button button_clicked", asked), sent.map { if (it is KozmosAnalyticsEvent) "${it.component} ${it.eventName}" else it })
    }

    @Test fun aDrawerTheVisitorClosesSaysSoOnce() {
        val once = listOf(drawerClosed, asked)
        for ((what, drawer) in drawers) {
            assertEquals("$what, by its close", once, heardOf(drawer) { _, _ -> close(drawer.closeLabel)() })
            assertEquals("$what, by back", once, heardOf(drawer) { window, _ -> back(window) })
            assertEquals("$what, by its close twice, as it leaves", once, heardOf(drawer) { _, _ -> close(drawer.closeLabel).let { it(); frames(2); it() } })
            assertEquals("$what, in the strip beside it", once, heardOf(drawer) { window, _ -> press(Offset(24f, window.height / 2f), Press.Finger, on = window) })
        }
    }

    @Test fun aDrawerInPlaceSaysSoToo() {
        for ((what, drawer) in inPlace) assertEquals(what, listOf(drawerClosed, asked), heardOf(drawer) { _, _ -> close(drawer.closeLabel)() })
    }

    /** By React's name: its bottom sheet is a drawer, and sends as one. */
    @Test fun aBottomSheetTheVisitorClosesSaysSoOnceAsADrawer() {
        val once = listOf(drawerClosed, asked)
        assertEquals("by its close", once, heardOf(sheet) { _, _ -> close(sheet.closeLabel)() })
        assertEquals("by its close twice, as it leaves", once, heardOf(sheet) { _, _ -> close(sheet.closeLabel).let { it(); frames(3); it() } })
        assertEquals("by back", once, heardOf(sheet) { window, _ -> back(window) })
        assertEquals("by its scrim", once, heardOf(sheet) { window, _ -> press(Offset(window.width / 2f, 40f), Press.Finger, on = window) })
        assertEquals("by its scrim twice", once, heardOf(sheet) { window, _ -> repeat(2) { press(Offset(window.width / 2f, 40f), Press.Finger, on = window) } })
        assertEquals("by a drag down", once, heardOf(sheet) { window, _ -> dragDown(window) })
        assertEquals("by its close and then a drag, as it leaves", once, heardOf(sheet) { window, _ -> close(sheet.closeLabel)(); frames(1); dragDown(window) })
    }

    @Test fun oneThatRefusesSaysNothingUntilItsClose() {
        for ((what, one) in dialogs + drawers + ("a sheet" to sheet)) {
            val dialog = one in dialogs.values
            assertEquals("$what, on back", emptyList<Any>(), heardOf(one, dismissible = false) { window, _ -> back(window) })
            assertEquals("$what, outside it", emptyList<Any>(), heardOf(one, dismissible = false) { window, _ -> if (dialog) outside(window) else press(Offset(24f, 40f), Press.Finger, on = window) })
            assertEquals("$what, by its close", listOf(if (dialog) dialogClosed else drawerClosed, asked), heardOf(one, dismissible = false) { _, _ -> close(one.closeLabel)() })
        }
    }

    @Test fun whatTheAppOpensAndClosesIsNotTheVisitors() {
        for ((what, one) in dialogs + drawers + inPlace + ("a dialog with its own words" to ownDialog) + ("a sheet" to sheet))
            assertEquals(what, emptyList<Any>(), heardOf(one, open = false) { _, shown -> shown.value = true; frames(30); shown.value = false })
    }
}
