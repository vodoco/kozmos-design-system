package com.kozmos.components.text

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * React's Text takes a `weight`, and SwiftUI's KozmosText a `weight`;
 * Compose's KozmosText took none, so a bold line in a product's own words
 * reached past it for a raw Text (decision 269, the owner's ruling of 20 Dec
 * 2026; GAP-460). Read off each laid-out text: the weight its words are laid
 * out in is the one given, and with none given it is the style's own.
 */
class KozmosTextWeightTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Test fun theWordsAreLaidOutInTheWeightGiven() {
        val weights = listOf(FontWeight.Normal, FontWeight.Medium, FontWeight.SemiBold, FontWeight.Bold)
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme {
                Column {
                    for (weight in weights) {
                        KozmosText(
                            text = "Gate A12",
                            modifier = Modifier.testTag("weight ${weight.weight}"),
                            style = KozmosTextStyle.Body,
                            weight = weight
                        )
                    }
                    KozmosText("Gate A12", Modifier.testTag("kozmos headline"), style = KozmosTextStyle.Headline)
                    Text("Gate A12", Modifier.testTag("role headline"), style = MaterialTheme.typography.titleMedium)
                }
            }
        }
        val read = tree.unmerged.filter { it.tag != null }.associate { it.tag!! to it.fontWeight }
        for (weight in weights) {
            assertEquals("KozmosText given ${weight.weight}", weight, read["weight ${weight.weight}"])
        }
        assertEquals("with no weight, the style's own", read["role headline"], read["kozmos headline"])
    }
}
