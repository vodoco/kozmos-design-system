package com.kozmos.components

import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.unit.dp
import com.kozmos.components.bottomsheet.KozmosBottomSheet
import com.kozmos.components.dialog.KozmosDialog
import com.kozmos.components.drawer.KozmosDrawer
import com.kozmos.components.popover.KozmosPopover
import com.kozmos.components.search.hardwareKey
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs

/**
 * Decision 273 (the owner's ruling of 20 Dec 2026, GAP-476): each overlay
 * can refuse a dismissal. With `dismissible = false`, back, which TalkBack's
 * back gesture sends, and a press outside leave KozmosDialog, KozmosDrawer,
 * KozmosPopover and KozmosBottomSheet open, and a drag down or the scrim
 * leaves the sheet open, on screen where it was; the overlay's own close and
 * the caller's state still close it. Each is pressed in its own window,
 * where it is drawn, and each refusal is read beside the same press on the
 * same overlay left dismissible, which closes it: a press that reached
 * nothing proves nothing.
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
            // It slides away first (GAP-620).
            frames(10)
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

    private enum class SheetWay { Back, Scrim, Drag, Dismiss }

    /** The nodes of the sheet's window, merged as TalkBack walks them or not. */
    private fun sheetNodes(window: View, merged: Boolean): List<SemanticsNode> = composeViewsIn(window).flatMap {
        val owner = (it as ViewRootForTest).semanticsOwner
        (if (merged) owner.rootSemanticsNode else owner.unmergedRootSemanticsNode).allNodes()
    }

    /** The sheet's grab bar, as TalkBack is given it. */
    private fun grabBar(window: View): SemanticsNode = sheetNodes(window, merged = true).single {
        it.config.getOrNull(SemanticsProperties.ContentDescription)?.contains("Drag handle") == true
    }

    /** Where the sheet's own words, "Levels", are drawn in its window. */
    private fun levelsIn(window: View): Rect = sheetNodes(window, merged = false).single {
        it.config.getOrNull(SemanticsProperties.Text)?.any { text -> text.text == "Levels" } == true
    }.boundsInWindow

    /**
     * How many times a sheet, open, asked to be dismissed after [way]; and
     * whether it is still shown: still the caller's, its window still there,
     * and its words back where they were drawn before, on screen. A sheet that
     * slid away and left its window, unseen, over the app is not shown.
     */
    private fun sheet(way: SheetWay, dismissible: Boolean): Pair<Int, Boolean> {
        var open by mutableStateOf(true)
        var asked = 0
        var stillShown = false
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize()) {
                    Text("Page")
                    // A row's height: the finger stops at the window's foot,
                    // and one word's line left it too short a way to close.
                    if (open) KozmosBottomSheet(onDismissRequest = { asked++; open = false }, dismissible = dismissible) {
                        Text("Levels", Modifier.heightIn(min = 48.dp))
                    }
                }
            }
        }) {
            frames(20)
            val window = windowsOf(view.rootView, sheetWindow).single()
            val resting = levelsIn(window)
            check(resting.top < window.height) { "the sheet's words were never on screen: $resting in ${window.height}" }
            when (way) {
                SheetWay.Back -> back(window)
                SheetWay.Scrim -> touch(window, Offset(window.width / 2f, 40f))
                SheetWay.Drag -> grabBar(window).boundsInWindow.center.let { touch(window, it, Offset(it.x, window.height - 2f)) }
                SheetWay.Dismiss -> checkNotNull(grabBar(window).config.getOrNull(SemanticsActions.Dismiss)?.action) {
                    "the grab bar offers no Dismiss"
                }.invoke()
            }
            frames(40)
            val after = windowsOf(view.rootView, sheetWindow).singleOrNull()
            stillShown = open && after != null && levelsIn(after).let { abs(it.top - resting.top) <= 1f && it.top < after.height }
        }
        return asked to stillShown
    }

    @Test fun aSheetThatIsNotDismissibleStaysOpenOnBack() =
        assertRefused("the sheet", Way.Back, sheet(SheetWay.Back, false), sheet(SheetWay.Back, true))

    @Test fun aSheetThatIsNotDismissibleStaysOpenOnAPressOnItsScrim() =
        assertRefused("the sheet", Way.Outside, sheet(SheetWay.Scrim, false), sheet(SheetWay.Scrim, true))

    @Test fun aSheetThatIsNotDismissibleStaysOpenOnADragDown() {
        val refused = sheet(SheetWay.Drag, false)
        val allowed = sheet(SheetWay.Drag, true)
        assertEquals("the sheet, dismissible, did not close on a drag down: the drag reached nothing", 1, allowed.first)
        assertEquals("the sheet, not dismissible, asked to be dismissed on a drag down", 0, refused.first)
        assertTrue("the sheet, not dismissible, is gone after a drag down", refused.second)
    }

    /**
     * TalkBack's Dismiss on the grab bar: a dismissible sheet's closes it,
     * and a sheet that refuses a dismissal offers none, its grab bar drawn
     * and named in the same place.
     */
    @Test fun aSheetThatIsNotDismissibleOffersTalkBackNoDismiss() {
        val allowed = sheet(SheetWay.Dismiss, true)
        assertEquals("the sheet, dismissible, did not close on Dismiss", 1, allowed.first)
        val bars = listOf(true, false).associateWith { dismissible ->
            var bar: Pair<Boolean, Rect>? = null
            paparazzi.live(content = {
                KozmosMaterialTheme {
                    KozmosBottomSheet(onDismissRequest = {}, dismissible = dismissible) { Text("Levels") }
                }
            }) {
                frames(20)
                val grip = grabBar(windowsOf(view.rootView, sheetWindow).single())
                bar = (grip.config.getOrNull(SemanticsActions.Dismiss) != null) to grip.boundsInWindow
            }
            checkNotNull(bar)
        }
        assertTrue("the dismissible sheet's grab bar offers no Dismiss", bars.getValue(true).first)
        assertFalse("the sheet that is not dismissible offers TalkBack a Dismiss it refuses", bars.getValue(false).first)
        assertEquals("the refused sheet's grab bar moved", bars.getValue(true).second, bars.getValue(false).second)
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
