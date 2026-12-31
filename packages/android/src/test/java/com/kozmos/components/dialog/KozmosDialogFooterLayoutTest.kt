package com.kozmos.components.dialog

import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.dialogWindows
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A dialog's buttons one under the other at every width, the main one first,
 * as React's `DialogFooter layout="stacked"` (GAP-422). Unless it is asked
 * for, they are the row they were.
 */
class KozmosDialogFooterLayoutTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private class Drawn(val said: List<String>, val main: Rect?, val other: Rect?)

    /** In a room of 328 a dialog is 296 wide, and its contents 262: 17 in from each side. */
    private fun draw(
        layout: KozmosDialogFooterLayout?,
        main: String? = "Try again",
        other: String? = "Explore map",
        direction: LayoutDirection = LayoutDirection.Ltr,
        scale: Float = 1f
    ): Drawn {
        val plain = KozmosDialogContent("No route found", primaryActionText = main, secondaryActionText = other)
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            CompositionLocalProvider(LocalLayoutDirection provides direction, LocalDensity provides Density(LocalDensity.current.density, scale)) {
                KozmosDialogPanel({}, if (layout == null) plain else plain.copy(footerLayout = layout), Modifier, {}, {})
            }
        }
        val buttons = drawing.tree.merged.filter { it.click != null && it.texts.isNotEmpty() }
        // What is drawn of a button: its target is 48 tall, and it 44.
        fun box(words: String?) = buttons.singleOrNull { words in it.texts }?.let { node ->
            drawing.boxOf(node).let { if (it.height > 47f && scale == 1f) it.deflate((it.height - 44f) / 2).copy(left = it.left, right = it.right) else it }
        }
        return Drawn(buttons.map { it.texts.single() }, box(main), box(other))
    }

    @Test fun stackedEachIsAsWideAsTheContentsAndTheMainOneIsFirst() {
        for (direction in LayoutDirection.entries) {
            val drawn = draw(KozmosDialogFooterLayout.Stacked, direction = direction)
            val main = checkNotNull(drawn.main)
            val other = checkNotNull(drawn.other)
            assertEquals("$direction: read in the order they stand", listOf("Try again", "Explore map"), drawn.said)
            for ((name, button) in listOf("main" to main, "other" to other)) {
                assertEquals("$direction, $name: as wide as the contents", Contents, button.width, 0.7f)
                assertEquals("$direction, $name: its height", 44f, button.height, 0.7f)
            }
            assertEquals("$direction: 8 apart", 8f, other.top - main.bottom, 0.7f)
        }
    }

    @Test fun stackedOneAloneIsAsWideToo() {
        assertEquals(Contents, draw(KozmosDialogFooterLayout.Stacked, other = null).main!!.width, 0.7f)
        assertEquals(Contents, draw(KozmosDialogFooterLayout.Stacked, main = null).other!!.width, 0.7f)
    }

    @Test fun stackedALongLabelTakesAnotherLineAtTheLargestText() {
        val drawn = draw(KozmosDialogFooterLayout.Stacked, main = "Choose another starting point on the map", scale = 2f)
        val main = checkNotNull(drawn.main)
        assertEquals(Contents, main.width, 0.7f)
        assertTrue("two lines or more: ${main.height}", main.height > 80f)
        assertTrue("and the next clears it", drawn.other!!.top >= main.bottom)
    }

    @Test fun withNothingSaidTheyAreTheRowTheyWere() {
        for (layout in listOf(null, KozmosDialogFooterLayout.Responsive)) {
            val drawn = draw(layout)
            val main = checkNotNull(drawn.main)
            val other = checkNotNull(drawn.other)
            assertEquals("$layout", listOf("Explore map", "Try again"), drawn.said)
            assertEquals("$layout: level", other.center.y, main.center.y, 0.5f)
            assertEquals("$layout: 8 apart", 8f, main.left - other.right, 0.7f)
            assertEquals("$layout: at the contents' end", 279f, main.right, 0.7f)
        }
    }

    /** The form with a title hands it on: its own window. */
    @Test fun theFormWithATitleTakesItToo() {
        fun widths(layout: KozmosDialogFooterLayout): List<Float> {
            var got = emptyList<Float>()
            paparazzi.live(content = {
                KozmosMaterialTheme { KozmosDialog({}, "No route found", Modifier.width(320.dp), primaryActionText = "Try again", secondaryActionText = "Explore map", onPrimaryAction = {}, onSecondaryAction = {}, footerLayout = layout) }
            }) {
                frames(6)
                val density = view.resources.displayMetrics.density
                got = readSemanticsOf(dialogWindows(view.rootView).single()).merged.filter { it.click != null && it.texts.isNotEmpty() }.map { it.bounds.width / density }
            }
            return got
        }
        assertEquals(listOf(286f, 286f), widths(KozmosDialogFooterLayout.Stacked))
        assertTrue(widths(KozmosDialogFooterLayout.Responsive).none { it == 286f })
    }

    private companion object {
        const val Contents = 262f
    }
}
