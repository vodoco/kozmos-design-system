package com.kozmos.components.colorpicker

import androidx.compose.foundation.LocalIndication
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.live
import com.kozmos.components.popupWindows
import com.kozmos.components.press
import com.kozmos.components.readSemantics
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** The picker's own words, each in the app's language (GAP-623). */
class KozmosColorPickerLabelsTest {
    /** On a Turkish phone, whose own words for a list, open or closed, are then not taken for the picker's. */
    @get:Rule val paparazzi = semanticsPaparazzi("tr")

    private fun square(labels: KozmosColorPickerLabels?): ReadNode = paparazzi.readSemantics {
        KozmosMaterialTheme {
            if (labels == null) KozmosColorPicker("#135BEC", {}, defaultExpanded = true)
            else KozmosColorPicker("#135BEC", {}, defaultExpanded = true, labels = labels)
        }
    }.merged.single { it.customActions.isNotEmpty() }

    private fun ReadNode.said() = listOf(description, stateDescription) + customActions.keys

    @Test fun theSquareIsReadInTheAppsWords() {
        assertEquals(
            listOf("Choose saturation and lightness", "85 percent saturation, 50 percent lightness", "Lighter", "Darker", "More saturated", "Less saturated"),
            square(null).said()
        )
        val german = KozmosColorPickerLabels(
            area = "Sättigung und Helligkeit", areaValue = { saturation, lightness -> "Sättigung $saturation, Helligkeit $lightness" },
            lighter = "Heller", darker = "Dunkler", moreSaturated = "Kräftiger", lessSaturated = "Blasser"
        )
        assertEquals(
            listOf("Sättigung und Helligkeit", "Sättigung 85, Helligkeit 50", "Heller", "Dunkler", "Kräftiger", "Blasser"), square(german).said()
        )
    }

    /** Every word its own, so that one said in another's place is seen. */
    private val omega = KozmosColorPickerLabels(
        area = "Ωarea", areaValue = { saturation, lightness -> "ΩareaValue $saturation $lightness" },
        lighter = "Ωlighter", darker = "Ωdarker", moreSaturated = "ΩmoreSaturated", lessSaturated = "ΩlessSaturated",
        field = "Ωfield", show = "Ωshow", hide = "Ωhide", hue = "Ωhue", opacity = "Ωopacity", format = "Ωformat", palette = "Ωpalette",
        hexValue = "ΩhexValue", redValue = "ΩredValue", greenValue = "ΩgreenValue", blueValue = "ΩblueValue", hueValue = "ΩhueValue",
        saturationValue = "ΩsaturationValue", lightnessValue = "ΩlightnessValue", opacityValue = "ΩopacityValue", preset = { "Ωpreset $it" }
    )

    @Composable
    private fun Picker(format: KozmosColorPickerFormat, open: Boolean = true, label: String? = null, readOnly: Boolean = false, panel: Boolean = true) =
        KozmosMaterialTheme {
            CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                KozmosColorPicker(
                    "#135BEC", {}, label = label, presets = listOf("#1492A6"), paletteLabel = "ΩpaletteLabel", format = format, expanded = open,
                    readOnly = readOnly, required = true, requiredLabel = "ΩrequiredLabel", readOnlyLabel = "ΩreadOnlyLabel",
                    showPickerPanel = panel, labels = omega
                )
            }
        }

    /** All that a service is given of a tree to say, but for what stands for a colour, and the phone's own "Expanded" and "Collapsed". */
    private fun ReadSemantics.words(): Set<String> = (merged + unmerged)
        .flatMap { listOf(it.description, it.stateDescription, it.editableText, it.paneTitle, it.clickLabel, it.longClickLabel) + it.texts + it.customActions.keys }
        .filterNotNull().flatMap { it.split(", ") }
        .filterNot { it.isEmpty() || Regex("#[0-9A-F]{6}|[0-9]+|HEX|RGB|HSL|Genişletilmiş|Daraltılmış").matches(it) }.toSet()

    @Test fun nothingIsSaidThatIsNotInTheAppsWords() {
        val heard = mutableSetOf<String>()
        for (format in KozmosColorPickerFormat.values()) for (open in listOf(true, false)) for (readOnly in listOf(true, false)) {
            heard += paparazzi.readSemantics { Picker(format, open, readOnly = readOnly) }.words()
        }
        for (readOnly in listOf(true, false)) {
            val typed = paparazzi.readSemantics { Picker(KozmosColorPickerFormat.Hex, readOnly = readOnly, panel = false) }.words()
            assertEquals("the field without a panel", listOfNotNull("Ωfield", "ΩrequiredLabel", "ΩreadOnlyLabel".takeIf { readOnly }).toSet(), typed)
        }
        val given = omega.toString().removeSurrounding("KozmosColorPickerLabels(", ")").split(", ").map { it.substringBefore("=") }
        val said = given.map { if (it == "areaValue") "ΩareaValue 85 50" else if (it == "preset") "Ωpreset #1492A6" else "Ω$it" }
        assertEquals("every word, and no other", (said + listOf("ΩpaletteLabel", "ΩrequiredLabel", "ΩreadOnlyLabel")).toSortedSet(), heard.toSortedSet())
    }

    /** Each of the two lists, open, is a window of its own. */
    @Test fun norInTheTwoLists() {
        val heard = mutableMapOf<String, Set<String>>()
        paparazzi.live(durationMillis = 4000, content = { Picker(KozmosColorPickerFormat.Hsl) }) {
            for (list in listOf("Ωformat", "Ωpalette")) {
                view.requestFocus()
                press(read().merged.single { it.description == list }.frame.center, Press.Finger)
                frames(12)
                heard[list] = popupWindows(view.rootView).flatMap { readSemanticsOf(it).words() }.toSet()
                assertEquals("nor on the page while $list is open", emptyList<String>(), read().words().filterNot { it.startsWith("Ω") })
                press(read().merged.single { it.description == list }.frame.center, Press.Finger)
                frames(12)
            }
        }
        assertEquals(mapOf("Ωformat" to emptySet(), "Ωpalette" to setOf("ΩpaletteLabel")), heard)
    }

    @Test fun withoutALabelTheFieldIsCalledAColour() {
        fun field(label: String?, panel: Boolean) = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosColorPicker("#135BEC", {}, label = label, showPickerPanel = panel) }
        }.merged.let { nodes -> nodes.first { "#135BEC" in it.texts || it.editableText != null } }.let { it.description to it.stateDescription }
        assertEquals("Color, Show color picker" to null, field(null, panel = true))
        assertEquals("its label is read over it", "Show color picker" to null, field("Brand", panel = true))
        assertEquals("typed in, its name does not hide what it holds", "Color" to "#135BEC", field(null, panel = false))
        assertEquals(null to null, field("Brand", panel = false))
    }
}
