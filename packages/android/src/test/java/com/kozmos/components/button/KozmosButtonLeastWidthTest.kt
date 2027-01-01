package com.kozmos.components.button

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A button is as wide as its words and its padding, never under 44: Material
 * kept every button 58 wide at least, so "Go" was wider than the web's and the
 * iPhone's (GAP-612).
 */
class KozmosButtonLeastWidthTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    private var density = 1f

    /** The button's drawn width and that of its words, in dp. */
    private fun widths(button: @Composable (Modifier, @Composable () -> Unit) -> Unit): Pair<Float, Float> {
        var words = Rect.Zero
        val read = paparazzi.readSemantics {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                Column { button(Modifier) { Text("Go", Modifier.onGloballyPositioned { words = it.boundsInRoot() }) } }
            }
        }
        val drawn = read.merged.single { "Go" in it.texts }.bounds
        return drawn.width / density to words.width / density
    }

    @Test
    fun aShortWordsButtonIsItsWordsAndItsPadding() {
        for (variant in KozmosButtonVariant.entries) {
            val (drawn, words) = widths { modifier, label -> KozmosButton({}, modifier, variant) { label() } }
            assertEquals("$variant", maxOf(44f, words + 32f), drawn, 0.5f)
            assertTrue("$variant is $drawn", drawn < 55f)
        }
    }

    @Test
    fun noButtonIsUnder44AndEachTakes48() {
        for (variant in KozmosButtonVariant.entries) {
            var taken = 0
            val read = paparazzi.readSemantics {
                density = LocalDensity.current.density
                KozmosMaterialTheme {
                    Column {
                        Column(Modifier.onGloballyPositioned { taken = it.size.width }) {
                            KozmosButton({}, variant = variant, size = KozmosButtonSize.Sm) { Text("1") }
                        }
                    }
                }
            }
            assertEquals("$variant drawn", 44f, read.merged.single { "1" in it.texts }.bounds.width / density, 0.5f)
            assertEquals("$variant to touch", 48f, taken / density, 0.5f)
        }
    }

    @Test
    fun aWidthTheAppGivesIsTheButtons() {
        for (width in listOf(30.dp, 200.dp)) {
            val (drawn, _) = widths { _, label -> KozmosButton({}, Modifier.width(width)) { label() } }
            assertEquals(width.value, drawn, 0.5f)
        }
    }
}
