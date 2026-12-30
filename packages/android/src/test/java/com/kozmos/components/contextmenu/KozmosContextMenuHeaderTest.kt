package com.kozmos.components.contextmenu

import android.os.SystemClock
import android.view.KeyEvent
import android.view.View
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import com.kozmos.components.ReadSemantics
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.drawPart
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.live
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.menu.KozmosMenuPanel
import com.kozmos.components.menu.KozmosMenuItems
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.popupWindows
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectItem
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A context menu's header (GAP-499), as React's: the picker of what the menu
 * acts on over its rows, a Combobox or a Select. Choosing in it leaves the
 * menu open, Down goes from it to the rows and Up back, and the menu is named
 * for the one chosen.
 */
class KozmosContextMenuHeaderTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val menu = KozmosMenuContent(items = listOf(KozmosMenuItem("Edit"), KozmosMenuItem("Copy")))
    private val features = listOf("Gate A12", "Gate A14", "Security desk")

    private var feature by mutableStateOf("Gate A12")
    private var typed by mutableStateOf("Gate A12")
    private val picked = mutableListOf<String>()

    @Composable
    private fun FeatureCombobox() = KozmosCombobox(
        value = feature, onValueChange = { value, _ -> feature = value },
        inputValue = typed, onInputValueChange = { typed = it },
        options = features.map { KozmosListboxOption(it, it) },
        placeholder = "Map feature", clearable = false
    )

    private var listOpen by mutableStateOf(false)

    @OptIn(ExperimentalMaterial3Api::class)
    @Composable
    private fun FeatureSelect() = KozmosSelect(listOpen, { listOpen = it }, { KozmosSelectTrigger(feature, "Map feature") }) {
        features.forEach { name -> KozmosSelectItem(name, name, { feature = it }, { listOpen = false }, selected = name == feature) }
    }

    @Composable
    private fun Area(state: KozmosContextMenuState, header: (@Composable () -> Unit)?) = KozmosMaterialTheme {
        CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
            Box { KozmosContextMenuArea(menu, { picked += "${it.text} $feature" }, Modifier.size(200.dp, 80.dp), "Show menu", state, header = header, menuLabel = "Actions for $feature") { Text("The map") } }
        }
    }

    private fun LiveSemantics.window(): View = popupWindows(view.rootView).first()
    private fun LiveSemantics.menu(): ReadSemantics = readSemanticsOf(window())
    @Test fun choosingLeavesTheMenuOpenAndTheRowsActOnTheOneChosen() {
        val state = KozmosContextMenuState()
        paparazzi.live(durationMillis = 5000, content = { Area(state) { FeatureCombobox() } }) {
            state.openAt = IntOffset(30, 30)
            frames(12)
            assertEquals(listOf("Actions for Gate A12"), menu().merged.mapNotNull { it.paneTitle })
            menu().named("Open options").click!!()
            typed = ""
            frames(4)
            menu().merged.single { "Security desk" in it.texts && it.click != null }.click!!()
            frames(4)
            assertEquals("Security desk", feature)
            assertNotNull("choosing shut the menu", state.openAt)
            assertEquals(listOf("Actions for Security desk"), menu().merged.mapNotNull { it.paneTitle })
            menu().merged.single { "Copy" in it.texts && it.click != null }.click!!()
            frames(2)
            assertEquals(listOf("Copy Security desk"), picked)
            assertNull("picking a row shuts it", state.openAt)
        }
    }

    @Test fun aSelectChoosesInAWindowOfItsOwnOverTheMenu() {
        val state = KozmosContextMenuState()
        paparazzi.live(durationMillis = 5000, content = { Area(state) { FeatureSelect() } }) {
            state.openAt = IntOffset(30, 30)
            frames(12)
            menu().merged.first { it.click != null }.click!!()
            frames(12)
            val list = popupWindows(view.rootView).map(::readSemanticsOf).last()
            list.merged.single { "Gate A14" in it.texts && it.click != null }.click!!()
            // While the list still fades: this host fails to take away a popup over a popup.
            frames(3)
            assertEquals("Gate A14", feature)
            assertNotNull("choosing shut the menu", state.openAt)
            assertEquals(listOf("Actions for Gate A14"), menu().merged.mapNotNull { it.paneTitle })
        }
    }

    private var asked by mutableStateOf(false)

    /** Shows the [Panel], in a view that has the focus, as a popup's window has. */
    private suspend fun LiveSemantics.ask() {
        view.requestFocus()
        frames(2)
        asked = true
        frames(6)
    }

    /**
     * The panel on its own, in a window whose user last pressed a key, or a
     * finger: a popup's window has its own answer, which here is always a key.
     */
    @OptIn(ExperimentalComposeUiApi::class)
    @Composable
    private fun Panel(keys: Boolean, header: @Composable () -> Unit) = KozmosMaterialTheme {
        val mode = object : InputModeManager {
            override val inputMode get() = if (keys) InputMode.Keyboard else InputMode.Touch
            override fun requestInputMode(inputMode: InputMode) = false
        }
        CompositionLocalProvider(LocalInputModeManager provides mode, LocalIndication provides UnpaintedIndication) {
            Box { if (asked) KozmosContextMenuPanel(menu, {}, {}, header) }
        }
    }

    private fun LiveSemantics.focused(): String? = read().merged.singleOrNull { it.focused == true }?.let { it.description ?: it.texts.firstOrNull() }

    private suspend fun LiveSemantics.key(code: Int) {
        view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        (view.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        val now = SystemClock.uptimeMillis()
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, code, 0))
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, code, 0))
        frames(3)
    }

    @Test fun aKeyGivesTheHeaderTheFocusAndDownAndUpGoBetweenItAndTheRows() =
        paparazzi.live(durationMillis = 5000, content = { Panel(keys = true) { FeatureCombobox() } }) {
            ask()
            assertEquals("the header", "Map feature", focused())
            assertTrue("its list is shut", read().merged.none { "Security desk" in it.texts })
            for ((code, at) in listOf(
                KeyEvent.KEYCODE_DPAD_DOWN to listOf("Edit"), KeyEvent.KEYCODE_DPAD_DOWN to listOf("Copy"),
                KeyEvent.KEYCODE_DPAD_UP to listOf("Edit"), KeyEvent.KEYCODE_DPAD_UP to listOf("Map feature", "Open options"),
                KeyEvent.KEYCODE_DPAD_DOWN to listOf("Edit")
            )) {
                key(code)
                assertTrue("after ${KeyEvent.keyCodeToString(code)}: ${focused()}, not $at", focused() in at)
            }
        }

    @Test fun aFingerGivesTheFieldNoFocusWhichWouldBringUpTheKeyboard() =
        paparazzi.live(content = { Panel(keys = false) { FeatureCombobox() } }) {
            ask()
            assertTrue("the header is there", read().merged.any { it.description == "Map feature" })
            assertNull(focused())
        }

    private val block = Color(0xFFFF00FF)

    private fun drawn(rtl: Boolean = false, dark: Boolean = false, scale: Float = 1f, rows: KozmosMenuContent = menu): PartDrawing =
        paparazzi.drawPart(frames, dark = dark, zoom = 1f) {
            CompositionLocalProvider(
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(LocalDensity.current.density, scale)
            ) {
                Box { KozmosContextMenuPanel(rows, {}, {}, header = { Box(Modifier.fillMaxWidth().height(44.dp).background(block).testTag("field")) }, menuLabel = "Actions", surface = Modifier.testTag("panel")) }
            }
        }

    @Test fun thePanelIs256WideWithTheHeader8InAndTheRows12In() {
        for (rtl in listOf(false, true)) for (dark in listOf(false, true)) for (scale in listOf(1f, 2f)) {
            val drawing = drawn(rtl, dark, scale)
            fun tagged(tag: String) = drawing.boxOf(drawing.tree.unmerged.first { it.tag == tag })
            val panel = tagged("panel")
            val field = tagged("field")
            val rows = drawing.tree.merged.filter { it.click != null }.map(drawing::boxOf)
            val why = "right to left $rtl, dark $dark, text $scale"
            // The panel's line is 1, inside it, as the web's border is.
            assertEquals("$why: the panel", 256f, panel.width, 0.6f)
            assertEquals("$why: the header, from the side", 9f, field.left - panel.left, 0.4f)
            assertEquals("$why: the header, from the top", 9f, field.top - panel.top, 0.4f)
            assertEquals("$why: the header fills it", 238f, field.width, 0.8f)
            for (row in rows) {
                assertEquals("$why: a row, from the left", 13f, row.left - panel.left, 0.6f)
                assertEquals("$why: a row, from the right", 13f, panel.right - row.right, 0.6f)
            }
            assertEquals("$why: the first row, under the header", 8f, rows.first().top - field.bottom, 0.6f)
            assertEquals("$why: the last row, over the panel's end", 13f, panel.bottom - rows.last().bottom, 0.8f)
            // The panel's corner, 24: at 45 degrees it is 7 in from the box's own corner.
            assertTrue("$why: the corner", (0 until 5).all { drawing.at(panel.left + it, panel.top + it) != block.toArgb() })
        }
    }

    @Test fun aLongRowMakesThePanelWider() {
        val long = KozmosMenuContent(items = listOf(KozmosMenuItem("Copy the link to this map feature and to its level")))
        val drawing = drawn(rows = long)
        val row = drawing.boxOf(drawing.tree.merged.single { it.click != null })
        val field = drawing.boxOf(drawing.tree.unmerged.first { it.tag == "field" })
        assertTrue("$row", row.width > 238f)
        assertEquals("the header is as wide as the rows and what is round them", row.width + 8f, field.width, 0.8f)
    }

    @Test fun aMenuWithNoHeaderIsThePanelItWas() {
        fun picture(content: @Composable () -> Unit): List<Int> {
            val drawing = paparazzi.drawPart(frames, zoom = 1f) { Box { content() } }
            return (-15 until 230).flatMap { y -> (-15 until 340).map { x -> drawing.at(x.toFloat(), y.toFloat()) } }
        }
        assertEquals(
            picture { KozmosMenuPanel { KozmosMenuItems(menu, {}, {}) } },
            picture { KozmosContextMenuPanel(menu, {}, {}) }
        )
    }

    @Test fun aMenuWithNoHeaderTakesANameToo() {
        val state = KozmosContextMenuState()
        paparazzi.live(content = { Area(state, header = null) }) {
            state.openAt = IntOffset(30, 30)
            frames(12)
            assertEquals(listOf("Actions for Gate A12"), menu().merged.mapNotNull { it.paneTitle })
        }
    }
}
