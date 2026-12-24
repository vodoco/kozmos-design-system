package com.kozmos.components

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tourstep.KozmosTourStep
import com.kozmos.contracts.KozmosPOIDetailDescription
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A link a part places under its own text starts where the text starts: a
 * place card's Read more stood 16 in from the description and a tour step's
 * dismiss 12 in from the title, by the padding a link button has beside
 * other buttons.
 */
class KozmosLinkStartsWithItsTextTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val density get() = paparazzi.context.resources.displayMetrics.density

    private fun read(direction: LayoutDirection, content: @Composable () -> Unit) = paparazzi.readSemantics {
        // Drawn arrived: a frame's place is scaled by the step's zoom and its
        // width is not, so edges read while it arrives do not compare.
        CompositionLocalProvider(LocalLayoutDirection provides direction, LocalKozmosAnimatorScale provides 0f) {
            KozmosMaterialTheme { content() }
        }
    }

    private fun ReadSemantics.words(text: String): Rect = unmerged.first { it.texts == listOf(text) }.frame

    /** [link]'s words start where [over]'s do, under them, in a target of 44 or more each way. */
    private fun assertStartsWith(tree: ReadSemantics, link: String, over: String, direction: LayoutDirection) {
        val below = tree.words(link)
        val above = tree.words(over)
        assertTrue("$direction: \"$link\" is not under \"$over\"", below.top >= above.bottom)
        if (direction == LayoutDirection.Ltr) {
            assertEquals("$direction: \"$link\" does not start with \"$over\"", above.left / density, below.left / density, 0.5f)
        } else {
            assertEquals("$direction: \"$link\" does not start with \"$over\"", above.right / density, below.right / density, 0.5f)
        }
        val target = tree.merged.single { link in it.texts && it.click != null }.frame
        assertTrue("$direction: \"$link\" is ${target.width / density} wide", target.width / density >= 43.5f)
        assertTrue("$direction: \"$link\" is ${target.height / density} tall", target.height / density >= 43.5f)
    }

    @Test
    fun readMoreStartsWithTheDescription() {
        // "Mo" is shorter than Material's least button width, which centres it.
        for (direction in LayoutDirection.entries) for (label in listOf("Read more", "Mo")) {
            val tree = read(direction) {
                Box(Modifier.width(360.dp)) {
                    KozmosPOIDetailPanel(
                        poi = KozmosPOIPresentation(id = "a", name = "Harbour Coffee Co."),
                        actionLabels = emptyMap(),
                        onAction = { _, _ -> },
                        readMoreLabel = label,
                        details = KozmosPOIDetailsPresentation(description = KozmosPOIDetailDescription(preview = "Family-run.", full = "Family-run since 1998."))
                    )
                }
            }
            assertStartsWith(tree, label, "Family-run.", direction)
        }
    }

    @Test
    fun aTourStepsDismissStartsWithItsTitle() {
        for (direction in LayoutDirection.entries) for (label in listOf("Don't show again", "No")) {
            val tree = read(direction) {
                Box(Modifier.fillMaxSize()) {
                    KozmosTourStep(title = "Welcome to the map", target = null, onNext = {}, onDismiss = {}, dismissLabel = label)
                }
            }
            assertStartsWith(tree, label, "Welcome to the map", direction)
        }
    }
}
