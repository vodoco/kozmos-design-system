package com.kozmos.components.routinginputgroup

import android.os.SystemClock
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import androidx.activity.OnBackPressedDispatcher
import androidx.activity.OnBackPressedDispatcherOwner
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleRegistry
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tourstep.LocalKozmosTouchExploration
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 345: a route's points as places, each in a field of its own. What a
 * press and a key do, where the focus goes, and what TalkBack is told, as
 * React's `RoutePointFields.test.tsx` holds the web's.
 */
class KozmosRoutePointFieldsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun on(route: HeldRoute, status: () -> String? = { null }, around: @Composable (@Composable () -> Unit) -> Unit = { it() }, script: suspend LiveSemantics.() -> Unit) =
        paparazzi.live(durationMillis = 6000, content = { around { RouteSheet(route, status = status()) } }) {
            view.requestFocus()
            script()
        }

    private fun LiveSemantics.pressable() = read().merged.filter { it.click != null && it.placed }
    private fun LiveSemantics.names() = pressable().map { it.description ?: it.texts.joinToString() }
    private fun LiveSemantics.focused() = read().merged.filter { it.focused == true }.map { it.description ?: it.texts.joinToString() }
    private fun LiveSemantics.control(name: String): ReadNode = pressable().filter { it.description == name || name in it.texts }.let {
        check(it.size == 1) { "expected one $name among ${names()}" }
        it.single()
    }
    private suspend fun LiveSemantics.press(name: String) { control(name).click!!(); frames(4) }
    private suspend fun LiveSemantics.focus(name: String) { assertTrue("$name takes the focus", control(name).requestFocus!!()); frames(3) }
    private suspend fun LiveSemantics.key(code: Int, meta: Int = 0) {
        val now = SystemClock.uptimeMillis()
        for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) view.dispatchKeyEvent(KeyEvent(now, now, action, code, 0, meta))
        frames(5)
    }
    private suspend fun LiveSemantics.mouse(at: Offset, action: Int) {
        view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        val now = SystemClock.uptimeMillis()
        val event = MotionEvent.obtain(
            now, now, action, 1,
            arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = MotionEvent.TOOL_TYPE_MOUSE }),
            arrayOf(MotionEvent.PointerCoords().apply { x = at.x; y = at.y }),
            0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_MOUSE, 0
        )
        view.dispatchGenericMotionEvent(event)
        event.recycle()
        frames(3)
    }
    private fun LiveSemantics.field() = read().merged.single { it.setText != null }
    /** What is said politely, as it is now. */
    private fun LiveSemantics.said() = read().unmerged.filter { it.liveRegion == LiveRegionMode.Polite }.mapNotNull { it.description }

    @Test fun eachPointIsAButtonNamedByItsEndItsPlaceAndWhereThatIs() = on(HeldRoute("coffee")) {
        assertEquals(
            listOf(
                "Close directions", "From, Door 6, Ground floor", "Move Door 6", "Stop, Coffee, Ground floor", "Remove Coffee", "Move Coffee",
                "To, Dining Hall, Level 2", "Move Dining Hall", "Add a stop", "Show route"
            ), names()
        )
        // A list of three, each told its place in it; what is drawn inside a field is not said again.
        assertEquals(listOf(3), read().unmerged.mapNotNull { it.collectionRows })
        assertEquals(listOf(0, 1, 2), read().merged.mapNotNull { it.collectionItem?.first })
        assertEquals(emptyList<ReadNode>(), read().merged.filter { node -> node.texts.any { "Ground floor" in it } })
    }

    @Test fun twoPointsAreTurnedRoundByOneButton() {
        val route = HeldRoute()
        on(route) {
            assertEquals(listOf("Close directions", "From, Door 6, Ground floor", "To, Dining Hall, Level 2", "Swap route points", "Add a stop", "Show route"), names())
            press("Swap route points")
            assertEquals(listOf("Dining Hall", "Door 6"), route.names)
            assertEquals("the names stay with the places in the list", listOf("From, Dining Hall, Level 2", "To, Door 6, Ground floor"), names().subList(1, 3))
        }
    }

    @Test fun aStopIsAddedAsAFieldBeingTypedInWithWhatIsOnTheWay() {
        val route = HeldRoute()
        on(route) {
            press("Add a stop")
            assertEquals("the field is typed in, and named as the point", "Stop", field().description)
            assertEquals(listOf("Stop"), focused())
            val tree = read()
            assertTrue("the group's name is over the places", tree.merged.single { "On your way" in it.texts }.heading)
            assertEquals(
                listOf(listOf("Coffee", "Ground floor", "+1 min"), listOf("Pharmacy", "Ground floor", "+2 min"), listOf("Library", "Level 2", "+3 min")),
                tree.merged.filter { it.selected != null }.map { it.texts }
            )
            // Only the search is left: no swap, no add, no Show route, and the ends are still there to press.
            assertEquals(listOf("Close directions", "From, Door 6, Ground floor", "Stop", "Cancel Stop", "To, Dining Hall, Level 2"), names().filter { name -> tree.merged.none { it.selected != null && it.texts.joinToString() == name } })
        }
    }

    @Test fun enterPicksTheFirstPlaceFoundOnceWordsAreTyped() {
        val route = HeldRoute()
        on(route) {
            press("Add a stop")
            key(KeyEvent.KEYCODE_ENTER)
            assertEquals("what is on the way is offered, not picked", listOf("add"), route.asked)
            field().setText!!("li")
            frames(4)
            key(KeyEvent.KEYCODE_ENTER)
            assertEquals(listOf("add", "type li", "choose library"), route.asked)
            assertEquals("the place has the focus its field had", listOf("Stop, Library, Level 2"), focused())
        }
    }

    @Test fun theKeyboardsSearchChoosesAsEnterDoes() {
        val route = HeldRoute()
        on(route) {
            press("Add a stop")
            field().setText!!("ph")
            frames(4)
            val info = EditorInfo()
            val keyboard = checkNotNull(view.onCreateInputConnection(info))
            assertEquals(EditorInfo.IME_ACTION_SEARCH, info.imeOptions and EditorInfo.IME_MASK_ACTION)
            keyboard.performEditorAction(EditorInfo.IME_ACTION_SEARCH)
            frames(4)
            assertEquals("choose pharmacy", route.asked.last())
        }
    }

    @Test fun theArrowsGoAlongThePlacesWhileTheFieldKeepsTheFocus() {
        for ((keys, place) in listOf(
            listOf(KeyEvent.KEYCODE_DPAD_DOWN) to "coffee",
            listOf(KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_DPAD_DOWN) to "pharmacy",
            listOf(KeyEvent.KEYCODE_DPAD_UP) to "library",
            listOf(KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN) to "coffee"
        )) {
            val route = HeldRoute()
            on(route) {
                press("Add a stop")
                for (code in keys) { key(code); assertEquals(listOf("Stop"), focused()) }
                key(KeyEvent.KEYCODE_ENTER)
                assertEquals("choose $place", route.asked.last())
            }
        }
    }

    /** The place an arrow goes to comes into view, and the field keeps the focus. A mouse over a place moves nothing: another would come under it. */
    @Test fun theSheetFollowsTheArrowsAndNotAMouse() {
        val sheet = ScrollState(0)
        val places = List(30) { KozmosListboxOption("$it", "Place $it", "Level 1") }
        var chosen: String? = null
        paparazzi.live(durationMillis = 6000, content = {
            KozmosMaterialTheme {
                Box { Box(Modifier.height(400.dp)) { Column(Modifier.verticalScroll(sheet)) {
                    KozmosRoutingInputGroup(listOf(KozmosRoutePoint("a", "Door 6"), KozmosRoutePoint("b", "")), { _, _ -> }, {}, editingPointId = "b", options = places, onSelectPlace = { _, place -> chosen = place.value })
                } } }
            }
        }) {
            fun place(index: Int) = read().merged.single { "Place $index" in it.texts }.frame
            view.requestFocus()
            field().requestFocus!!()
            frames(3)
            key(KeyEvent.KEYCODE_DPAD_UP)
            frames(30)
            val last = place(29)
            assertTrue("the last is in the 400: $last, the sheet at ${sheet.value}", sheet.value > 0 && last.bottom <= 400 * 3 + 1f && last.top >= 0f)
            assertEquals(listOf("To"), focused())

            val top = last.bottom - 256 * 3
            val cut = (0..29).first { place(it).bottom > top + 30f }
            assertTrue("a place is cut by the list's top", place(cut).top < top - 3f)
            for (action in listOf(MotionEvent.ACTION_HOVER_ENTER, MotionEvent.ACTION_HOVER_MOVE)) mouse(Offset(place(cut).center.x, place(cut).bottom - 9f), action)
            frames(20)
            assertEquals("the list stays", last, place(29))
            key(KeyEvent.KEYCODE_ENTER)
            assertEquals("and the mouse is at one", "$cut", chosen)
        }
    }

    @Test fun aPlaceIsChosenByAPress() {
        val route = HeldRoute("coffee")
        on(route) {
            press("Stop, Coffee, Ground floor")
            read().merged.single { "Pharmacy" in it.texts && it.selected != null }.click!!()
            frames(4)
            assertEquals(listOf("edit stop-1", "choose pharmacy"), route.asked)
            assertEquals(listOf("Stop, Pharmacy, Ground floor"), focused())
        }
    }

    @Test fun cancelAndEscapeTakeTheNewStopAwayAndGiveTheFocusBack() {
        for (byKey in listOf(false, true)) {
            val route = HeldRoute()
            on(route) {
                focus("Add a stop")
                press("Add a stop")
                if (byKey) key(KeyEvent.KEYCODE_ESCAPE) else { focus("Cancel Stop"); press("Cancel Stop") }
                assertEquals(listOf("add", "cancel stop-1"), route.asked)
                assertEquals(listOf("Door 6", "Dining Hall"), route.names)
                assertEquals("Escape $byKey", listOf("Add a stop"), focused())
            }
        }
    }

    /** Back is the phone's Escape: it gives the search up, and is the app's again once there is none. */
    @Test fun backGivesTheSearchUp() {
        val route = HeldRoute()
        val dispatcher = OnBackPressedDispatcher()
        val owner = object : OnBackPressedDispatcherOwner {
            override val lifecycle = LifecycleRegistry.createUnsafe(this).apply { currentState = Lifecycle.State.RESUMED }
            override val onBackPressedDispatcher = dispatcher
        }
        on(route, around = { CompositionLocalProvider(LocalOnBackPressedDispatcherOwner provides owner, LocalLifecycleOwner provides owner, content = it) }) {
            assertFalse(dispatcher.hasEnabledCallbacks())
            press("Add a stop")
            assertTrue(dispatcher.hasEnabledCallbacks())
            dispatcher.onBackPressed()
            frames(4)
            assertEquals(listOf("add", "cancel stop-1"), route.asked)
            assertFalse(dispatcher.hasEnabledCallbacks())
        }
    }

    @Test fun aChangeGivenUpKeepsThePlace() {
        val route = HeldRoute("coffee")
        on(route) {
            press("Stop, Coffee, Ground floor")
            key(KeyEvent.KEYCODE_ESCAPE)
            assertEquals(listOf("Door 6", "Coffee", "Dining Hall"), route.names)
            assertEquals(listOf("Stop, Coffee, Ground floor"), focused())
        }
    }

    @Test fun anotherPointPressedGivesUpTheSearch() {
        val route = HeldRoute()
        on(route) {
            press("Add a stop")
            press("To, Dining Hall, Level 2")
            assertEquals(listOf("add", "cancel stop-1", "edit to"), route.asked)
            assertEquals("To", field().description)
            assertEquals(listOf("To"), focused())
        }
    }

    /** A field open from the start takes no focus, and raises no keyboard: nobody asked for it. */
    @Test fun aSearchThatWasOpenTakesNoFocus() {
        val route = HeldRoute("coffee").apply { edit("stop-1") }
        on(route) {
            frames(4)
            assertEquals("Stop", field().description)
            assertEquals(emptyList<String>(), focused())
        }
    }

    @Test fun whatTheSearchHasToSayIsSaidPolitely() {
        var status by mutableStateOf<String?>(null)
        on(HeldRoute(), status = { status }) {
            status = "No places found"
            frames(3)
            assertEquals("nothing while nothing is looked for", emptyList<String>(), said())
            press("Add a stop")
            assertEquals(listOf("No places found"), said())
            assertTrue("and drawn", read().unmerged.any { it.texts == listOf("No places found") })
            val regions = read().unmerged.filter { it.liveRegion != null }.map { it.id }
            status = "3 places"
            frames(3)
            assertEquals(listOf("3 places"), said())
            assertEquals("the region was there before its words", regions, read().unmerged.filter { it.liveRegion != null }.map { it.id })
        }
    }

    @Test fun aStopIsTakenOutNeverAnEndAndTheFocusGoesOn() {
        val route = HeldRoute("coffee", "pharmacy")
        on(route) {
            assertEquals(listOf("Remove Coffee", "Remove Pharmacy"), names().filter { it.startsWith("Remove") })
            focus("Remove Coffee")
            press("Remove Coffee")
            assertEquals(listOf("Door 6", "Pharmacy", "Dining Hall"), route.names)
            assertEquals("the point that took its place", listOf("Stop, Pharmacy, Ground floor"), focused())
        }
    }

    @Test fun theArrowsOnAHandleMoveItsPointAndItIsSaid() {
        val route = HeldRoute("coffee", "pharmacy")
        on(route) {
            focus("Move Coffee")
            key(KeyEvent.KEYCODE_DPAD_DOWN)
            assertEquals(listOf("Door 6", "Pharmacy", "Coffee", "Dining Hall"), route.names)
            assertEquals(listOf("Coffee moved to 3 of 4"), said())
            assertEquals("the handle goes with its point", listOf("Move Coffee"), focused())
            key(KeyEvent.KEYCODE_DPAD_UP)
            key(KeyEvent.KEYCODE_DPAD_UP)
            assertEquals("a stop goes past an end too", listOf("Coffee", "Door 6", "Pharmacy", "Dining Hall"), route.names)
            assertEquals(listOf("Coffee moved to 1 of 4"), said())
            key(KeyEvent.KEYCODE_DPAD_UP)
            assertEquals("no further than the first, and the focus stays", listOf("Move Coffee"), focused())
            key(KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.META_ALT_ON or KeyEvent.META_ALT_LEFT_ON)
            assertEquals("not with Alt", 3, route.asked.size)
        }
    }

    @Test fun aPressOnAHandleGivesMoveUpAndMoveDown() {
        val route = HeldRoute("coffee", "pharmacy")
        on(route) {
            focus("Move Coffee")
            press("Move Coffee")
            assertEquals("in the place of the row's buttons", listOf("Stop 1, Coffee, Ground floor", "Move up", "Move down", "Stop 2, Pharmacy, Ground floor"), names().subList(3, 7))
            assertEquals(listOf("Move up"), focused())
            focus("Move down")
            press("Move down")
            assertEquals(listOf("Move down"), focused())
            press("Move down")
            assertEquals("last, it has only up, and that has the focus", listOf("Move up"), names().filter { it == "Move up" || it == "Move down" })
            assertEquals(listOf("Move up"), focused())
            assertEquals(listOf("Coffee moved to 4 of 4"), said())
            repeat(3) { press("Move up") }
            assertEquals(listOf("Coffee", "Door 6", "Pharmacy", "Dining Hall"), route.names)
            assertEquals("first, only down", listOf("Move down"), names().filter { it == "Move up" || it == "Move down" })
            assertEquals(listOf("Move down"), focused())
            key(KeyEvent.KEYCODE_ESCAPE)
            assertEquals("Escape gives it its own buttons, and the handle the focus", listOf("Move Coffee"), focused())
            assertFalse("Move down" in names())
        }
    }

    @Test fun aPointHasItsButtonsAgainOnceSomethingElseIsPressedOrFocused() {
        on(HeldRoute("coffee", "pharmacy")) {
            press("Move Coffee")
            press(control("To, Dining Hall, Level 2").frame.let { it.centerLeft.copy(x = it.left - 30f) }, Press.Finger)
            frames(3)
            assertFalse("a press beside the points", "Move up" in names())
            press("Move Coffee")
            press(control("Move up").frame.center, Press.Finger)
            frames(3)
            assertTrue("a press on a step keeps them", "Move down" in names())
            press("Move Dining Hall")
            assertEquals("one point at a time", listOf("Move up"), names().filter { it == "Move up" || it == "Move down" })
            focus("Add a stop")
            frames(4)
            assertFalse("the focus elsewhere", "Move up" in names())
            assertEquals(listOf("Add a stop"), focused())
        }
    }

    @Test fun nothingIsSaidOfAnOrderTheAppDidNotTake() {
        val route = HeldRoute("coffee").apply { refuses = true }
        on(route) {
            focus("Move Coffee")
            key(KeyEvent.KEYCODE_DPAD_UP)
            assertEquals(listOf("move stop-1 to 0"), route.asked)
            assertEquals(emptyList<String>(), said())
            // And not later, as another order comes.
            route.remove("stop-1")
            frames(4)
            assertEquals(emptyList<String>(), said())
        }
    }

    /** TalkBack moves a point with no drag: both ways are actions of its field, and only the ways there are. */
    @Test fun talkBackHasMoveUpAndMoveDownOnThePoint() {
        val route = HeldRoute("coffee")
        on(route) {
            fun actions(name: String) = control(name).customActions.keys.toList()
            assertEquals(listOf("Move down"), actions("From, Door 6, Ground floor"))
            assertEquals(listOf("Move up", "Move down"), actions("Stop, Coffee, Ground floor"))
            assertEquals(listOf("Move up"), actions("To, Dining Hall, Level 2"))
            val id = control("Stop, Coffee, Ground floor").id
            assertTrue(control("Stop, Coffee, Ground floor").customActions.getValue("Move down")())
            frames(4)
            assertEquals(listOf("Door 6", "Dining Hall", "Coffee"), route.names)
            assertEquals(listOf("Coffee moved to 3 of 3"), said())
            assertEquals("the same node, so TalkBack stays on it", id, control("To, Coffee, Ground floor").id)
            press("To, Coffee, Ground floor")
            assertEquals("none while a place is looked for", emptyList<String>(), actions("From, Door 6, Ground floor"))
        }
        on(HeldRoute()) { assertEquals("nor with two points", emptyMap<String, () -> Boolean>(), control("To, Dining Hall, Level 2").customActions) }
    }

    @OptIn(ExperimentalComposeUiApi::class)
    private val touch = object : InputModeManager {
        override val inputMode = InputMode.Touch
        override fun requestInputMode(inputMode: InputMode) = false
    }

    /** With TalkBack on a touch screen, where a button takes no focus, the field or the button it was on is read next. */
    @Test fun talkBackIsTakenWhereTheFocusWouldGo() {
        for (reads in listOf(true, false)) {
            val route = HeldRoute("coffee")
            on(route, around = { CompositionLocalProvider(LocalInputModeManager provides touch, LocalKozmosTouchExploration provides reads, content = it) }) {
                press("Stop, Coffee, Ground floor")
                read().merged.single { "Library" in it.texts && it.selected != null }.click!!()
                frames(5)
                val place = read().unmerged.filter { it.focused == true }
                assertEquals("TalkBack $reads", if (reads) 1 else 0, place.size)
                if (reads) assertEquals(control("Stop, Library, Level 2").frame, place.single().frame)
            }
        }
    }

    @Test fun eachThingDoneIsReportedOnceAndNoPressBesides() {
        val sent = mutableListOf<String>()
        fun report(route: HeldRoute, script: suspend LiveSemantics.() -> Unit): List<String> {
            sent.clear()
            on(route, around = { content -> CompositionLocalProvider(LocalKozmosAnalytics provides { event: KozmosAnalyticsEvent -> sent += listOfNotNull(event.component, event.eventName, event.properties?.get("pointId")).joinToString(" ") }, content = content) }, script = script)
            return sent.toList()
        }
        assertEquals(listOf("RoutingInputGroup points_swapped"), report(HeldRoute()) { press("Swap route points") })
        assertEquals(listOf("RoutingInputGroup point_added", "Button button_clicked"), report(HeldRoute()) { press("Add a stop"); press("Cancel Stop") })
        assertEquals(listOf("RoutingInputGroup point_removed stop-1"), report(HeldRoute("coffee")) { press("Remove Coffee") })
        assertEquals(emptyList<String>(), report(HeldRoute("coffee")) { press("Stop, Coffee, Ground floor") })
        assertEquals(
            listOf("RoutingInputGroup point_moved stop-1", "RoutingInputGroup point_moved from"),
            report(HeldRoute("coffee")) { press("Move Coffee"); press("Move up"); control("Stop, Door 6, Ground floor").customActions.getValue("Move down")() }
        )
    }

    /** Without what each needs there is no control for it, and the points are as they were. */
    @Test fun whatTheAppDoesNotTakeIsNotOffered() {
        val points = listOf(KozmosRoutePoint("a", "Door 6"), KozmosRoutePoint("b", "Coffee"), KozmosRoutePoint("c", ""))
        paparazzi.live(content = { KozmosMaterialTheme { Column {
            KozmosRoutingInputGroup(points, { _, _ -> }, { })
            KozmosRoutingInputGroup(points.take(2), { _, _ -> }, { }, editingPointId = "b")
            KozmosButton(onClick = {}) { Text("After") }
        } } }) {
            assertEquals(listOf("From, Door 6", "Stop, Coffee", "To, Search for a destination", "From, Door 6", "To", "After"), names())
            assertNull("no list with nothing to offer", read().merged.firstOrNull { it.selected != null })
        }
    }
}
