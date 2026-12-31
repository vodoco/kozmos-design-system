package com.kozmos.components.colorpicker

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.SaverScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Rule
import org.junit.Test

/**
 * The hue is held when a colour goes to grey or black and comes back with the
 * colour, whichever control moved it, and a new colour from the app wins
 * (GAP-604).
 */
class KozmosColorPickerHeldHueTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Test fun aColourIsReadAsTheWebReadsIt() {
        for ((hex, hsl) in listOf(
            "#135BEC" to HslColor(220, 85, 50), "#747B8B" to HslColor(222, 9, 50), "#FFEEDD" to HslColor(30, 100, 93),
            "#000000" to HslColor(0, 0, 0), "#FFFFFF" to HslColor(0, 0, 100), "#FF00FF" to HslColor(300, 100, 50)
        )) assertEquals(hex, hsl, rgbToHsl(hexToRgb(hex)))
        // Rounded, not cut, as React's are.
        assertEquals("#1351EC", rgbToHex(hslToRgb(HslColor(223, 85, 50))))
        assertEquals("#808080", rgbToHex(hslToRgb(HslColor(0, 0, 50))))
        assertEquals("#070B0D", rgbToHex(hslToRgb(HslColor(200, 30, 4))))
    }

    @Test fun whatWasChosenIsHeldWhileItsColourIsTheApps() {
        val dark = HslColor(200, 30, 2)
        val read = rgbToHsl(hexToRgb(rgbToHex(hslToRgb(dark))))
        assertNotEquals("the hex of this one cannot keep it, or this proves nothing", dark, read)
        assertEquals(dark, heldHsl(rgbToHex(hslToRgb(dark)), dark, 200))
        assertEquals("a hue of 360", 360, heldHsl("#FF0000", HslColor(360, 100, 50), 360).h)
        assertEquals("black", HslColor(200, 80, 0), heldHsl("#000000", HslColor(200, 80, 0), 200))
        assertEquals("another grey keeps the hue alone", HslColor(200, 0, 40), heldHsl("#666666", HslColor(200, 80, 0), 200))
        assertEquals("another colour is read afresh", HslColor(300, 100, 50), heldHsl("#FF00FF", HslColor(200, 80, 0), 200))
        assertEquals("none was shown", HslColor(0, 0, 40), heldHsl("#666666", null, null))
    }

    @Test fun itIsKeptThroughATurnOfThePhone() {
        val scope = SaverScope { it is IntArray }
        with(HslColorSaver) {
            assertEquals(HslColor(200, 80, 0), restore(checkNotNull(scope.save(HslColor(200, 80, 0)))))
        }
    }

    private var value by mutableStateOf("#808080")
    private val told = mutableListOf<String>()

    private fun picker(script: suspend LiveSemantics.() -> Unit) = paparazzi.live(content = {
        KozmosMaterialTheme {
            Box(Modifier.wrapContentSize(Alignment.TopStart).width(338.dp)) {
                KozmosColorPicker(value, { told += it; value = it }, presets = listOf("#000000", "#1492A6"), defaultExpanded = true)
            }
        }
    }, script = script)

    private fun LiveSemantics.nodes(): List<SemanticsNode> {
        val all = mutableListOf<SemanticsNode>()
        fun walk(node: SemanticsNode) { all += node; node.children.forEach(::walk) }
        walk((view as ViewRootForTest).semanticsOwner.rootSemanticsNode)
        return all
    }

    private fun LiveSemantics.named(name: String) =
        nodes().first { name in it.config.getOrNull(SemanticsProperties.ContentDescription).orEmpty() }

    private fun LiveSemantics.hue() = nodes().first { it.config.getOrNull(SemanticsActions.SetProgress) != null }

    private fun LiveSemantics.hueSaid() = hue().config[SemanticsProperties.ProgressBarRangeInfo].current

    private suspend fun LiveSemantics.setHue(to: Float) {
        checkNotNull(hue().config[SemanticsActions.SetProgress].action)(to)
        frames(2)
    }

    private suspend fun LiveSemantics.press(name: String) {
        checkNotNull(named(name).config[SemanticsActions.OnClick].action)()
        frames(2)
    }

    @Test fun onAGreyTheHueSliderStaysWhereItIsPut() {
        value = "#808080"
        picker {
            assertEquals(0f, hueSaid())
            setHue(200f)
            assertEquals("the hue", 200f, hueSaid())
            assertEquals("a grey has none to show", listOf("#808080"), told)
        }
    }

    @Test fun aGreyPresetKeepsTheHueThereWasAndAColourBringsItsOwn() {
        value = "#7C3AED"
        picker {
            val before = hueSaid()
            assertEquals(262f, before)
            press("Use #000000")
            assertEquals("on black", before, hueSaid())
            assertEquals("said to be the one chosen", listOf(true, false), listOf("Use #000000", "Use #1492A6").map { named(it).config[SemanticsProperties.Selected] })
            press("Use #1492A6")
            assertEquals("its own", 188f, hueSaid())
        }
        assertEquals(listOf("#000000", "#1492A6"), told)
    }

    @Test fun everyStepOfTheHueIsHeldOnADarkColour() {
        value = rgbToHex(hslToRgb(HslColor(200, 30, 4)))
        picker {
            setHue(100f)
            for (next in 101..112) {
                setHue(hueSaid() + 1)
                assertEquals(next.toFloat(), hueSaid())
            }
        }
    }

    /** A swipe goes a twentieth of the way, as it did, and says the hue's own number, as its box does. */
    @Test fun talkBackCrossesTheHueInTwentySwipes() {
        value = "#808080"
        picker {
            val said = hue().config
            assertEquals("steps to count", 0, said[SemanticsProperties.ProgressBarRangeInfo].steps)
            assertEquals("0", said[SemanticsProperties.StateDescription])
            setHue(18.4f)
            assertEquals("in whole numbers", 18f, hueSaid())
            assertEquals("18", hue().config[SemanticsProperties.StateDescription])
        }
    }

    @Test fun aNewColourFromTheAppWins() {
        value = "#808080"
        picker {
            setHue(200f)
            value = "#FF00FF"
            frames(2)
            assertEquals("its hue", 300f, hueSaid())
            value = "#777777"
            frames(2)
            assertEquals("a grey of the app's after it keeps that one's", 300f, hueSaid())
        }
    }
}
