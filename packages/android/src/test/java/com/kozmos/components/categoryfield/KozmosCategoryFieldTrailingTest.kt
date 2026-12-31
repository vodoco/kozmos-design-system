package com.kozmos.components.categoryfield

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** What sits beside a chosen category, at the end of the search row (GAP-412). */
class KozmosCategoryFieldTrailingTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun PartDrawing.tagged(tag: String): Rect = boxOf(tree.unmerged.single { it.tag == tag })
    private fun PartDrawing.field(): Rect = boxOf(tree.unmerged.single { it.description == "Coffee, 12 places" })

    @Composable
    private fun Field(trailing: (@Composable () -> Unit)?, width: Int = 320) =
        KozmosCategoryField("Coffee", {}, Modifier.width(width.dp).testTag("row"), count = 12, trailing = trailing) { Box(Modifier.size(28.dp).background(Color.Red)) }

    private val button: @Composable () -> Unit = { Box(Modifier.size(44.dp).background(Color.Blue).testTag("button")) }

    /** The field takes what the button leaves, 8 between them, both on one middle line; mirrored right to left. */
    @Test fun theFieldTakesWhatIsLeftAndTheButtonStandsEightFromIt() {
        for (direction in LayoutDirection.values()) for (width in listOf(320, 240)) {
            val drawing = paparazzi.drawPart(frames, zoom = 1f) { CompositionLocalProvider(LocalLayoutDirection provides direction) { Field(button, width) } }
            val (row, inner, beside) = Triple(drawing.tagged("row"), drawing.field(), drawing.tagged("button"))
            // Its node is inside its padding, 13 at the start and 2 at the end.
            val field = if (direction == LayoutDirection.Ltr) Rect(inner.left - 13f, inner.top, inner.right + 2f, inner.bottom) else Rect(inner.left - 2f, inner.top, inner.right + 13f, inner.bottom)
            assertEquals("$direction: the row is as wide as it is told", width.toFloat(), row.width, 0.5f)
            assertEquals("$direction: the field", width - 52f, field.width, 0.5f)
            assertEquals("$direction: its height", 48f, field.height, 0.5f)
            assertEquals("$direction: between them", 8f, if (direction == LayoutDirection.Ltr) beside.left - field.right else field.left - beside.right, 0.5f)
            assertEquals("$direction: at the row's end", if (direction == LayoutDirection.Ltr) row.right else row.left, if (direction == LayoutDirection.Ltr) beside.right else beside.left, 0.5f)
            assertEquals("$direction: on one line", field.center.y, beside.center.y, 0.5f)
        }
    }

    /** Without it the field is the row, and a lone trailing lambda is still the icon. */
    @Test fun withoutOneTheFieldIsAsItWas() {
        val drawing = paparazzi.drawPart(frames) { Field(null) }
        assertEquals(drawing.tagged("row"), drawing.field())
        assertEquals("the icon", 28f, drawing.extent { DrawnPixels.matches(it, Color.Red.toArgb(), 3) }!!.width, 0.5f)
    }

    /** TalkBack hears the field, its clear and then the button. */
    @Test fun theButtonIsReadAfterTheClear() {
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme { Field({ KozmosIconButton(KozmosPointrIcons.Heart, {}, "Ask the assistant") }) }
        }
        assertEquals(listOf("Clear category", "Ask the assistant"), tree.merged.filter { it.click != null }.map { it.description })
    }
}
