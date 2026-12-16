package com.kozmos.components.actioncard

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.kozmos.components.ReadSemantics
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The turn's rich content, React's ActionCard (decision 70): an optional
 * title over what the product puts in it, 8 apart, the turn's width.
 */
class KozmosActionCardTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var density = 1f

    private fun read(title: String?): ReadSemantics = paparazzi.readSemantics {
        density = LocalDensity.current.density
        KozmosMaterialTheme {
            Box(Modifier.width(360.dp)) {
                KozmosActionCard(title = title) {
                    Box(Modifier.fillMaxWidth().height(44.dp).semantics { contentDescription = "Boots, Level 1" })
                }
            }
        }
    }

    @Test fun theTitleIsReadBeforeTheContent8Above() {
        val tree = read("2 results")
        val title = tree.saying("2 results").bounds
        val result = tree.named("Boots, Level 1").bounds
        assertTrue("the title comes first", tree.merged.indexOfFirst { it.words == "2 results" } < tree.merged.indexOfFirst { it.description == "Boots, Level 1" })
        assertEquals("8 between the title and the content", 8f, (result.top - title.bottom) / density, 0.5f)
        assertEquals("the content is the card's width", 360f, result.width / density, 0.5f)
    }

    @Test fun withNoTitleThereIsOnlyTheContent() {
        for (title in listOf(null, "")) {
            val tree = read(title)
            assertEquals("title $title: nothing but the content is read", listOf("Boots, Level 1"), tree.merged.mapNotNull { it.words })
            assertEquals("title $title: the content starts at the top", 0f, tree.named("Boots, Level 1").bounds.top / density, 0.5f)
        }
    }
}
