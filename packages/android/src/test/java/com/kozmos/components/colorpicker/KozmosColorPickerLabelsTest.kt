package com.kozmos.components.colorpicker

import com.kozmos.components.ReadNode
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** What TalkBack is told of the picker's square, in the app's language. */
class KozmosColorPickerLabelsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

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
}
