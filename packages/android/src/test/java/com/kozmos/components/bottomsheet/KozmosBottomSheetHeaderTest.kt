package com.kozmos.components.bottomsheet

import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.looks.ListDrawing
import com.kozmos.components.looks.commonest
import com.kozmos.components.looks.compositionsIn
import com.kozmos.components.looks.drawOverlay
import com.kozmos.components.looks.farthest
import com.kozmos.components.looks.rolesDrawn
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A bottom sheet's own title, its name, and its close (GAP-409): the title is
 * drawn level with the close, which is in the sheet's corner beside the grip
 * (decision 316), and TalkBack hears the title as the sheet's name. A sheet
 * that is given none of them is what it was.
 */
class KozmosBottomSheetHeaderTest {
    private val frames = KeptFrames()

    private val phone = DeviceConfig.NEXUS_5.copy(screenHeight = 1440)

    @get:Rule val paparazzi = Paparazzi(deviceConfig = phone, snapshotHandler = frames.handler, supportsRtl = true)

    @Composable private fun Words() = Text("On level 2", Modifier.testTag("first").fillMaxWidth().padding(16.dp))

    private fun each(scale: Float = 1f, themes: List<Boolean> = listOf(false, true), content: @Composable () -> Unit, read: ListDrawing.(String) -> Unit) {
        // The phone's own setting: the sheet is a window, and takes no text size from the page.
        if (scale != 1f) paparazzi.unsafeUpdateConfig(deviceConfig = phone.copy(fontScale = scale))
        for (dark in themes) for (rtl in listOf(false, true)) {
            val roles = paparazzi.rolesDrawn(frames, dark)
            paparazzi.drawOverlay(frames, dark, rtl, roles = roles, content = content).read((if (dark) "dark" else "light") + if (rtl) ", right to left" else "")
        }
    }

    /** The sheet's top, inside its line: the grip is 8 under it. */
    private fun ListDrawing.top() = drawing.boxOf(drawing.tree.unmerged.first { "handle" in it.description.orEmpty() }).top - 8f

    /** From the sheet's start edge, the window's own: 16 before the room. */
    private fun ListDrawing.fromStart(x: Float) = start(x) + 16f

    private fun ListDrawing.close(label: String = "Close bottom sheet"): Rect? = node { it.role == Role.Button && it.description == label }

    /** The cross as it is drawn: the target's own corner reaches past the sheet's curve. */
    private fun ListDrawing.cross(): Rect = checkNotNull(drawnIn(checkNotNull(close()) { "no close" }.deflate(10f), drawing.at(180f, top() + 1.5f)))

    private fun ListDrawing.firstLine(words: String): Float {
        val (box, node) = checkNotNull(wordsOf(words)) { "no \"$words\"" }
        val line = checkNotNull(node.textLayout)
        return box.top + box.height * (line.getLineTop(0) + line.getLineBottom(0)) / 2 / line.size.height
    }

    @Test fun theTitleIsLevelWithTheCloseInTheSheetsCorner() = each(content = {
        KozmosBottomSheet({}, title = "Directions", showCloseButton = true) { Words() }
    }) { way ->
        val top = top()
        val title = words("Directions")
        assertEquals("$way: the title's middle", 30f, firstLine("Directions") - top, 0.7f)
        assertEquals("$way: 16 in", 16f, fromStart(if (rtl) title.right else title.left), 0.7f)
        val style = wordsOf("Directions")!!.second.textLayout!!.layoutInput.style
        assertEquals("$way: its size, line and weight", listOf(18f, 24f, 600f), listOf(style.fontSize.value, style.lineHeight.value, style.fontWeight!!.weight.toFloat()))
        val ink = drawing.farthest(title, drawing.commonest(title))
        assertTrue("$way: its ink is ${DrawnPixels.hex(ink)}", DrawnPixels.matches(ink, role("primitives-colors-foreground-0"), 4))

        val cross = cross()
        assertEquals("$way: the close's middle", 30f, cross.center.y - top, 0.7f)
        assertEquals("$way: and as far from the side", 330f, fromStart(cross.center.x), 0.7f)
        val grey = drawing.farthest(cross, role("primitives-colors-background-0"))
        assertTrue("$way: the cross is ${DrawnPixels.hex(grey)}", DrawnPixels.matches(grey, role("primitives-colors-foreground-400"), 6))
        val target = close()!!
        assertTrue("$way: its target is ${target.width} by ${target.height}", target.width >= 44f && target.height >= 44f)

        assertEquals("$way: what follows starts where the title ends", title.bottom, tagged("first")!!.top, 0.7f)
        assertEquals("$way: as wide as the sheet", 360f, tagged("first")!!.width, 0.7f)
    }

    @Test fun theTitleIsInTheSamePlaceWithNoClose() = each(themes = listOf(false), content = {
        KozmosBottomSheet({}, title = "Directions") { Words() }
    }) { way ->
        assertNull("$way: a close", close())
        assertEquals("$way: the title's middle", 30f, firstLine("Directions") - top(), 0.7f)
        assertEquals("$way: what follows", words("Directions").bottom, tagged("first")!!.top, 0.7f)
    }

    @Test fun theCloseAloneHasARowOfItsOwn() = each(themes = listOf(false), content = {
        KozmosBottomSheet({}, showCloseButton = true) { Words() }
    }) { way ->
        assertEquals("$way: the close's middle", 30f, cross().center.y - top(), 0.7f)
        assertEquals("$way: what follows is under it", 52f, tagged("first")!!.top - top(), 0.7f)
    }

    @Test fun aLongTitleTakesAnotherLineTwelveBeforeTheClose() {
        val long = "Getting to the outpatients' department from the north car park"
        for (scale in listOf(1f, 2f)) each(scale, listOf(false), {
            KozmosBottomSheet({}, title = long, showCloseButton = true) { Words() }
        }) { way ->
            val what = "$way at $scale"
            val (title, node) = wordsOf(long)!!
            assertTrue("$what: more than one line", node.textLayout!!.lineCount > scale)
            assertFalse("$what: all of it", node.textLayout!!.hasVisualOverflow)
            // The close is drawn 8 from the side and 44 wide, and the words end 12 before it.
            assertTrue("$what: it ends ${fromStart(if (rtl) title.left else title.right)} in", fromStart(if (rtl) title.left else title.right) <= 360f - 8f - 44f - 12f + 0.7f)
            assertEquals("$what: the close keeps its corner", 30f, cross().center.y - top(), 0.7f)
            assertTrue("$what: under the grip", title.top >= top() + 13f)
            assertEquals("$what: what follows", title.bottom, tagged("first")!!.top, 0.7f)
        }
    }

    @Test fun aSheetGivenNoneOfThemIsWhatItWas() = each(themes = listOf(false), content = {
        KozmosBottomSheet({}) { Words() }
    }) { way ->
        assertNull("$way: a close", close())
        assertEquals("$way: what is first is 8 under the grip", 21f, tagged("first")!!.top - top(), 0.6f)
        assertTrue("$way: a heading", drawing.tree.merged.none { it.heading })
    }

    // Heard.

    private class Heard(val names: List<String>, val headings: List<String>)

    private fun heard(content: @Composable () -> Unit): Heard {
        var got: Heard? = null
        paparazzi.live(content = { KozmosMaterialTheme { content() } }) {
            frames(20)
            val nodes = compositionsIn(view.rootView).flatMap { readSemanticsOf(it).unmerged }
            got = Heard(nodes.mapNotNull { it.paneTitle }, nodes.filter { it.heading }.flatMap { it.texts })
        }
        return checkNotNull(got)
    }

    @Test fun talkBackHearsTheTitleAsTheSheetsNameAndAsAHeading() {
        val titled = heard { KozmosBottomSheet({}, title = "Directions") { Text("Levels") } }
        assertEquals(listOf("Directions"), titled.names)
        assertEquals(listOf("Directions"), titled.headings)

        val named = heard { KozmosBottomSheet({}, label = "Directions to Gate 4") { Text("Levels") } }
        assertEquals("a name alone is said", listOf("Directions to Gate 4"), named.names)
        assertEquals("and drawn nowhere", emptyList<String>(), named.headings)

        val both = heard { KozmosBottomSheet({}, title = "Directions", label = "Directions to Gate 4") { Text("Levels") } }
        assertEquals("a name beside a title is said in its place", listOf("Directions to Gate 4"), both.names)
        assertEquals(listOf("Directions"), both.headings)

        // Material's own name for a sheet with none, in the phone's language.
        assertEquals(listOf("Bottom Sheet"), heard { KozmosBottomSheet({}) { Text("Levels") } }.names)
    }

    /** Compose works the order out only while a screen reader is on, which layoutlib never is: its own switch for a test says so. */
    private fun hearing(sheet: View) {
        val delegate = sheet.javaClass.getDeclaredField("composeAccessibilityDelegate").apply { isAccessible = true }.get(sheet)
        delegate.javaClass.getMethod("setAccessibilityForceEnabledForTesting\$ui_release", Boolean::class.javaPrimitiveType).invoke(delegate, true)
        delegate.javaClass.getDeclaredField("currentSemanticsNodesInvalidated").apply { isAccessible = true }.setBoolean(delegate, true)
    }

    /** The order TalkBack goes in, by what each stop says: Compose tells it which one comes before which. */
    private fun order(content: @Composable () -> Unit): List<String> {
        var said = emptyList<String>()
        paparazzi.live(content = { KozmosMaterialTheme { content() } }) {
            frames(20)
            val sheet = compositionsIn(checkNotNull(sheetWindow(view.rootView))).single()
            hearing(sheet)
            val provider = checkNotNull(sheet.accessibilityNodeProvider)
            val key = "android.view.accessibility.extra.EXTRA_DATA_TEST_TRAVERSALBEFORE_VAL"
            val names = mutableMapOf<Int, String>()
            val next = mutableMapOf<Int, Int>()
            fun walk(node: SemanticsNode) {
                val words = node.config.getOrNull(SemanticsProperties.Text)?.joinToString { it.text } ?: node.config.getOrNull(SemanticsProperties.ContentDescription)?.joinToString()
                if (words != null) names[node.id] = words
                provider.createAccessibilityNodeInfo(node.id)?.let { info ->
                    provider.addExtraDataToAccessibilityNodeInfo(node.id, info, key, null)
                    if (info.extras.containsKey(key)) next[node.id] = info.extras.getInt(key)
                }
                node.children.forEach(::walk)
            }
            walk((sheet as ViewRootForTest).semanticsOwner.rootSemanticsNode)
            val first = checkNotNull(next.keys.firstOrNull { it !in next.values }) { "no order: $names" }
            said = generateSequence(first) { next[it] }.mapNotNull { names[it] }.toList()
        }
        return said
    }

    @Test fun talkBackReadsTheTitleAndTheCloseBeforeWhatIsUnderThem() {
        for (dismissible in listOf(true, false)) assertEquals(
            "dismissible: $dismissible",
            listOf("Drag handle", "Directions", "Close bottom sheet", "On level 2", "Lift 4"),
            order {
                KozmosBottomSheet({}, dismissible = dismissible, title = "Directions", showCloseButton = true) {
                    // From the sheet's very edge, and level with the close's foot.
                    Text("On level 2", Modifier.fillMaxWidth().height(80.dp).clickable { })
                    Text("Lift 4", Modifier.padding(16.dp))
                }
            }
        )
    }

    // Pressed.

    private fun sheetWindow(root: View): View? {
        if (root.javaClass.name == "androidx.compose.material3.ModalBottomSheetWindow") return root
        if (root is ViewGroup) for (i in 0 until root.childCount) sheetWindow(root.getChildAt(i))?.let { return it }
        return null
    }

    private suspend fun LiveSemantics.touch(window: View, at: Offset) {
        // In software: a ripple takes layoutlib's hardware renderer down.
        for (each in listOf(window, view)) each.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        val down = SystemClock.uptimeMillis()
        for ((action, time) in listOf(MotionEvent.ACTION_DOWN to down, MotionEvent.ACTION_UP to down + 50)) {
            val event = MotionEvent.obtain(down, time, action, at.x, at.y, 0)
            window.dispatchTouchEvent(event)
            event.recycle()
            frames(2)
        }
    }

    private class Pressed(val asked: Int, val shown: Boolean, val under: Int)

    /** A finger on the close of a sheet, [twice] for an impatient one; [keeps] for an app that leaves the sheet where it is. */
    private fun pressTheClose(dismissible: Boolean, keeps: Boolean = false, twice: Boolean = false, title: String? = "Directions"): Pressed {
        var open by mutableStateOf(true)
        var asked = 0
        var under = 0
        var got: Pressed? = null
        paparazzi.live(durationMillis = 4000, content = {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize()) {
                    if (open) KozmosBottomSheet({ asked++; if (!keeps) open = false }, dismissible = dismissible, title = title, showCloseButton = true, closeLabel = "Done") {
                        // A row right under the title, where the close reaches down to.
                        Text("On level 2", Modifier.fillMaxWidth().height(80.dp).clickable { under++ })
                    }
                }
            }
        }) {
            frames(20)
            val window = checkNotNull(sheetWindow(view.rootView)) { "no sheet" }
            fun words() = compositionsIn(window).flatMap { readSemanticsOf(it).unmerged }.first { "On level 2" in it.texts }.bounds
            val rest = words()
            val close = compositionsIn(window).flatMap { readSemanticsOf(it).merged }.single { it.description == "Done" }.bounds
            // Low in the close, where it lies over the row.
            val at = Offset(close.center.x, close.bottom - 4 * view.resources.displayMetrics.density)
            touch(window, at)
            if (twice) touch(window, at)
            frames(90)
            val after = sheetWindow(view.rootView)
            got = Pressed(asked, after != null && kotlin.math.abs(words().top - rest.top) <= 1f, under)
        }
        return checkNotNull(got)
    }

    @Test fun theCloseClosesTheSheetAndAsksOnce() {
        for (dismissible in listOf(true, false)) for (title in listOf("Directions", null)) {
            val pressed = pressTheClose(dismissible, title = title)
            assertEquals("dismissible: $dismissible, $title: asked", 1, pressed.asked)
            assertFalse("dismissible: $dismissible, $title: it is still there", pressed.shown)
            assertEquals("dismissible: $dismissible, $title: the row under it took the press", 0, pressed.under)
        }
        assertEquals("pressed twice", 1, pressTheClose(dismissible = true, twice = true).asked)
    }

    @Test fun anAppThatKeepsTheSheetHasItBackWhereItWas() {
        for (dismissible in listOf(true, false)) {
            val pressed = pressTheClose(dismissible, keeps = true)
            assertEquals("dismissible: $dismissible: asked", 1, pressed.asked)
            assertTrue("dismissible: $dismissible: it is gone from the screen, and its window is over the page", pressed.shown)
        }
    }

    @Test fun theCloseSaysItsName() {
        var names = emptyList<String?>()
        paparazzi.live(content = { KozmosMaterialTheme { KozmosBottomSheet({}, showCloseButton = true) { Text("Levels") } } }) {
            frames(20)
            names = compositionsIn(view.rootView).flatMap { readSemanticsOf(it).merged }.filter { it.role == Role.Button }.map { it.description }
        }
        assertEquals(listOf("Close bottom sheet"), names)
    }
}
