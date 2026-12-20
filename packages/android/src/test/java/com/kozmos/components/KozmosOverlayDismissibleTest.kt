package com.kozmos.components

import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.getOrNull
import com.kozmos.components.bottomsheet.KozmosBottomSheet
import com.kozmos.components.dialog.KozmosDialog
import com.kozmos.components.drawer.KozmosDrawer
import com.kozmos.components.popover.KozmosPopover
import com.kozmos.components.search.hardwareKey
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 273 (the owner's ruling of 20 Dec 2026, GAP-476): each overlay
 * can refuse a dismissal. With `dismissible = false`, back, which TalkBack's
 * back gesture sends, and a press outside leave KozmosDialog, KozmosDrawer,
 * KozmosPopover and KozmosBottomSheet open, and a drag down or the scrim
 * leaves the sheet open; the overlay's own close and the caller's state
 * still close it. Each is pressed in its own window, where it is drawn, and
 * each refusal is read beside the same press on the same overlay left
 * dismissible, which closes it: a press that reached nothing proves nothing.
 */
class KozmosOverlayDismissibleTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** The views under [root] of the class named [className]: an overlay's window. */
    private fun windowsOf(root: View, className: String): List<View> = buildList {
        fun walk(view: View) {
            if (view.javaClass.name == className) add(view)
            if (view is ViewGroup) for (i in 0 until view.childCount) walk(view.getChildAt(i))
        }
        walk(root)
    }

    /** A Dialog window's decor, which takes its keys and its touches. */
    private fun decorOf(window: View): View =
        generateSequence(window) { it.parent as? View }.last { it.javaClass.name.endsWith("DecorView") }

    private fun back(target: View) {
        target.dispatchKeyEvent(hardwareKey(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_BACK))
        target.dispatchKeyEvent(hardwareKey(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_BACK))
    }

    /**
     * A press, down and up, above and before [target]'s window, past the
     * window's touch slop: outside it.
     */
    private fun pressOutside(target: View) {
        val down = SystemClock.uptimeMillis()
        for ((action, time) in listOf(MotionEvent.ACTION_DOWN to down, MotionEvent.ACTION_UP to down + 50)) {
            val event = MotionEvent.obtain(down, time, action, -200f, -200f, 0)
            target.dispatchTouchEvent(event)
            event.recycle()
        }
    }

    private enum class Way { Back, Outside }

    /** How many times [overlay], open, asked to be dismissed after [way]; and whether it still shows. */
    private fun dismissals(
        way: Way,
        windowClass: String,
        target: (View) -> View,
        overlay: @Composable (open: Boolean, dismiss: () -> Unit) -> Unit
    ): Pair<Int, Boolean> {
        var open by mutableStateOf(true)
        var asked = 0
        var stillShown = false
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize()) {
                    Text("Page")
                    overlay(open) { asked++; open = false }
                }
            }
        }) {
            frames(20)
            val window = checkNotNull(windowsOf(view.rootView, windowClass).singleOrNull()) {
                "the open overlay is not in one $windowClass"
            }
            when (way) {
                Way.Back -> back(target(window))
                Way.Outside -> pressOutside(target(window))
            }
            frames(40)
            stillShown = open && windowsOf(view.rootView, windowClass).isNotEmpty()
        }
        return asked to stillShown
    }

    private fun assertRefused(what: String, way: Way, refused: Pair<Int, Boolean>, allowed: Pair<Int, Boolean>) {
        assertEquals("$what, dismissible, did not close on $way: the press reached nothing", 1, allowed.first)
        assertEquals("$what, not dismissible, asked to be dismissed on $way", 0, refused.first)
        assertTrue("$what, not dismissible, is gone after $way", refused.second)
    }

    private val dialogWindow = "androidx.compose.ui.window.DialogLayout"
    private val popupWindow = "androidx.compose.ui.window.PopupLayout"
    private val sheetWindow = "androidx.compose.material3.ModalBottomSheetWindow"

    private fun dialog(way: Way, dismissible: Boolean) = dismissals(way, dialogWindow, ::decorOf) { open, dismiss ->
        if (open) KozmosDialog(onDismissRequest = dismiss, title = "Leave the route?", dismissible = dismissible)
    }

    @Test fun aDialogThatIsNotDismissibleStaysOpenOnBack() =
        assertRefused("the dialog", Way.Back, dialog(Way.Back, false), dialog(Way.Back, true))

    @Test fun aDialogThatIsNotDismissibleStaysOpenOnAPressOutside() =
        assertRefused("the dialog", Way.Outside, dialog(Way.Outside, false), dialog(Way.Outside, true))

    private fun drawer(way: Way, dismissible: Boolean) = dismissals(way, dialogWindow, ::decorOf) { open, dismiss ->
        KozmosDrawer(open = open, onDismissRequest = dismiss, title = "Filters", dismissible = dismissible) { Text("Page") }
    }

    @Test fun aDrawerThatIsNotDismissibleStaysOpenOnBack() =
        assertRefused("the drawer", Way.Back, drawer(Way.Back, false), drawer(Way.Back, true))

    /** A fixed drawer's scrim is its outside: refused, it is no control. */
    @Test fun aDrawerThatIsNotDismissibleHasNoScrimToClose() {
        val trees = listOf(true, false).associateWith { dismissible ->
            var tree: ReadSemantics? = null
            paparazzi.live(content = {
                KozmosMaterialTheme {
                    KozmosDrawer(open = true, onDismissRequest = {}, title = "Filters", dismissible = dismissible) { Text("Page") }
                }
            }) {
                frames(4)
                tree = readSemanticsOf(dialogWindows(view.rootView).single())
            }
            checkNotNull(tree)
        }
        // Its close, named as the scrim was, is the one control left by that name.
        val closes = { dismissible: Boolean -> trees.getValue(dismissible).merged.count { it.description == "Close drawer" && it.click != null } }
        assertEquals("dismissible: the scrim and the close", 2, closes(true))
        assertEquals("not dismissible: the close alone", 1, closes(false))
    }

    @Test fun aDrawerThatIsNotDismissibleStillClosesFromItsClose() {
        var open by mutableStateOf(true)
        var asked = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosDrawer(open = open, onDismissRequest = { asked++; open = false }, title = "Filters", dismissible = false) { Text("Page") }
            }
        }) {
            frames(4)
            val close = readSemanticsOf(dialogWindows(view.rootView).single()).named("Close drawer")
            checkNotNull(close.click).invoke()
            frames(4)
            assertEquals("its close did not close it", 1, asked)
            assertTrue("the drawer is still open after its close", dialogWindows(view.rootView).isEmpty())
        }
    }

    private fun popover(way: Way, dismissible: Boolean) = dismissals(way, popupWindow, { it }) { open, dismiss ->
        KozmosPopover(isExpanded = open, onDismissRequest = dismiss, title = "Step-free", dismissible = dismissible)
    }

    @Test fun aPopoverThatIsNotDismissibleStaysOpenOnBack() =
        assertRefused("the popover", Way.Back, popover(Way.Back, false), popover(Way.Back, true))

    @Test fun aPopoverThatIsNotDismissibleStaysOpenOnAPressOutside() =
        assertRefused("the popover", Way.Outside, popover(Way.Outside, false), popover(Way.Outside, true))

    private fun sheetBack(dismissible: Boolean) = dismissals(Way.Back, sheetWindow, { it }) { open, dismiss ->
        if (open) KozmosBottomSheet(onDismissRequest = dismiss, dismissible = dismissible) { Text("Levels") }
    }

    @Test fun aSheetThatIsNotDismissibleStaysOpenOnBack() =
        assertRefused("the sheet", Way.Back, sheetBack(false), sheetBack(true))

    /** A finger's press, or its drag from [from] to [to], in [target]'s pixels, with frames between. */
    private suspend fun LiveSemantics.touch(target: View, from: Offset, to: Offset = from) {
        val down = SystemClock.uptimeMillis()
        val steps = if (from == to) 0 else 12
        val points = listOf(MotionEvent.ACTION_DOWN to from) +
            (1..steps).map { MotionEvent.ACTION_MOVE to (from + (to - from) * (it / steps.toFloat())) } +
            listOf(MotionEvent.ACTION_UP to to)
        points.forEachIndexed { i, (action, at) ->
            val event = MotionEvent.obtain(down, down + i * 16L, action, at.x, at.y, 0)
            target.dispatchTouchEvent(event)
            event.recycle()
            frames(1)
        }
    }

    private enum class SheetWay { Scrim, Drag, Dismiss }

    /**
     * Each way out of a sheet that asks the sheet's state first: a press on
     * the scrim above it, a drag down from its grab bar, and the grab bar's
     * Dismiss, which TalkBack offers for the drag.
     */
    private fun sheet(way: SheetWay, dismissible: Boolean): Pair<Int, Boolean> {
        var open by mutableStateOf(true)
        var asked = 0
        var stillShown = false
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize()) {
                    Text("Page")
                    if (open) KozmosBottomSheet(onDismissRequest = { asked++; open = false }, dismissible = dismissible) { Text("Levels") }
                }
            }
        }) {
            frames(20)
            val window = windowsOf(view.rootView, sheetWindow).single()
            val nodes = composeViewsIn(window).flatMap { (it as ViewRootForTest).semanticsOwner.rootSemanticsNode.allNodes() }
            val grip = nodes.first { it.config.getOrNull(SemanticsActions.Dismiss) != null }
            when (way) {
                SheetWay.Scrim -> touch(window, Offset(window.width / 2f, 40f))
                SheetWay.Drag -> grip.boundsInWindow.center.let { touch(window, it, Offset(it.x, window.height - 2f)) }
                SheetWay.Dismiss -> checkNotNull(grip.config.getOrNull(SemanticsActions.Dismiss)?.action).invoke()
            }
            frames(40)
            stillShown = open && windowsOf(view.rootView, sheetWindow).isNotEmpty()
        }
        return asked to stillShown
    }

    @Test fun aSheetThatIsNotDismissibleStaysOpenOnAPressOnItsScrim() =
        assertRefused("the sheet", Way.Outside, sheet(SheetWay.Scrim, false), sheet(SheetWay.Scrim, true))

    @Test fun aSheetThatIsNotDismissibleStaysOpenOnADragDown() {
        val refused = sheet(SheetWay.Drag, false)
        val allowed = sheet(SheetWay.Drag, true)
        assertEquals("the sheet, dismissible, did not close on a drag down: the drag reached nothing", 1, allowed.first)
        assertEquals("the sheet, not dismissible, asked to be dismissed on a drag down", 0, refused.first)
        assertTrue("the sheet, not dismissible, is gone after a drag down", refused.second)
    }

    @Test fun aSheetThatIsNotDismissibleStaysOpenOnTalkBacksDismiss() {
        val refused = sheet(SheetWay.Dismiss, false)
        val allowed = sheet(SheetWay.Dismiss, true)
        assertEquals("the sheet, dismissible, did not close on Dismiss", 1, allowed.first)
        assertEquals("the sheet, not dismissible, asked to be dismissed on Dismiss", 0, refused.first)
        assertTrue("the sheet, not dismissible, is gone after Dismiss", refused.second)
    }

    private fun composeViewsIn(root: View): List<View> = buildList {
        fun walk(view: View) {
            if (view is ViewRootForTest) add(view)
            if (view is ViewGroup) for (i in 0 until view.childCount) walk(view.getChildAt(i))
        }
        walk(root)
    }

    private fun SemanticsNode.allNodes(): List<SemanticsNode> = listOf(this) + children.flatMap { it.allNodes() }
}
