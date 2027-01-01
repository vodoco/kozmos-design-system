package com.kozmos.components.colorpicker

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.live
import com.kozmos.components.popupWindows
import com.kozmos.components.press
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.LocalKozmosAnalytics
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The panel's two lists, the format's and the palette's, are Kozmos's own
 * Select: a press opens one, a row of it chooses, and the row that is chosen
 * already tells nothing. The format was a box that moved on at each press,
 * and the palette only looked like a list.
 */
class KozmosColorPickerListsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val told = mutableListOf<Any?>()
    private var density = 1f

    private fun picker(enabled: Boolean = true, readOnly: Boolean = false, script: suspend LiveSemantics.() -> Unit) {
        told.clear()
        paparazzi.live(content = {
            density = LocalDensity.current.density
            CompositionLocalProvider(
                LocalIndication provides UnpaintedIndication,
                LocalKozmosAnalytics provides { told += it.eventName to it.properties?.get("value") }
            ) {
                KozmosMaterialTheme {
                    Box(Modifier.wrapContentSize(Alignment.TopStart).width(338.dp)) {
                        KozmosColorPicker("#135BEC", { told += it }, paletteLabel = "Brand palette", presets = emptyList(), defaultExpanded = true,
                            enabled = enabled, readOnly = readOnly, onFormatChange = { told += it })
                    }
                }
            }
        }, script = script)
    }

    private fun LiveSemantics.list(name: String): ReadNode = read().merged.single { it.description == name }

    @Test fun eachIsNamedAndSaysItsChoice() = picker {
        assertEquals(listOf("HSL"), list("Color format").texts)
        assertEquals(listOf("Brand palette"), list("Color palette").texts)
        assertTrue(list("Color format").enabled && list("Color palette").enabled)
    }

    /** The rows of the open list, in its own window. */
    private fun LiveSemantics.rows(): List<ReadNode> =
        popupWindows(view.rootView).flatMap { readSemanticsOf(it).merged }.filter { it.click != null && it.texts.isNotEmpty() }

    @Test fun aPressIn44OpensTheFormatsList() {
        for (off in listOf(0f, -21f, 21f)) picker {
            val box = list("Color format").frame
            assertEquals("36 as it is drawn", 36f, box.height / density, 0.5f)
            press(Offset(box.center.x, box.center.y + off * density), Press.Finger)
            frames(12)
            assertEquals("$off from its middle", listOf("HEX", "RGB", "HSL"), rows().map { it.texts.single() })
            assertEquals("nothing told yet", emptyList<Any?>(), told)
        }
    }

    @Test fun aRowChoosesTheFormatAndTheChosenOneTellsNothing() = picker {
        press(list("Color format").frame.center, Press.Finger)
        frames(12)
        checkNotNull(rows().single { it.texts == listOf("HSL") }.click)()
        frames(12)
        assertEquals("the one it is", emptyList<Any?>(), told)
        assertEquals("closed", emptyList<ReadNode>(), rows())
        press(list("Color format").frame.center, Press.Finger)
        frames(12)
        checkNotNull(rows().single { it.texts == listOf("RGB") }.click)()
        frames(12)
        assertEquals(listOf("RGB"), list("Color format").texts)
        assertEquals(listOf<Any?>("select_value_changed" to "RGB", KozmosColorPickerFormat.Rgb), told)
    }

    @Test fun thePalettesRowClosesItsListAndTellsNothing() = picker {
        press(list("Color palette").frame.center, Press.Finger)
        frames(12)
        checkNotNull(rows().single { it.texts == listOf("Brand palette") }.click)()
        frames(12)
        assertEquals(emptyList<ReadNode>(), rows())
        assertEquals(emptyList<Any?>(), told)
    }

    @Test fun neitherOpensInAPickerThatCannotBeUsed() {
        for ((enabled, readOnly) in listOf(false to false, true to true)) picker(enabled, readOnly) {
            for (name in listOf("Color format", "Color palette")) {
                assertFalse("$name is said to be usable", list(name).enabled)
                press(list(name).frame.center, Press.Finger)
                frames(12)
                assertEquals(name, emptyList<ReadNode>(), rows())
            }
        }
    }
}
