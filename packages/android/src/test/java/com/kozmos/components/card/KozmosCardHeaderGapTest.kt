package com.kozmos.components.card

import com.kozmos.components.ReadSemantics
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import androidx.compose.ui.platform.LocalDensity
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** A card's description is 6 under its title, as the web's and SwiftUI's; it was 4. */
class KozmosCardHeaderGapTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun ReadSemantics.words(words: String) = unmerged.single { words in it.texts }.bounds

    @Test fun theDescriptionIsSixUnderTheTitle() {
        var density = 1f
        val tree = paparazzi.readSemantics {
            density = LocalDensity.current.density
            KozmosMaterialTheme { KozmosCard { KozmosCardHeader { KozmosCardTitle("Lunch nearby"); KozmosCardDescription("Three places") } } }
        }
        assertEquals(6f, (tree.words("Three places").top - tree.words("Lunch nearby").bottom) / density, 0.5f)
    }
}
