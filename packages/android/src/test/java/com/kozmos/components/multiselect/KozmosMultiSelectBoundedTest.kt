package com.kozmos.components.multiselect

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * In a parent that bounds its height, MultiSelect is as tall as in a form,
 * its message under the field, as every other field is. Its search field
 * filled the height its Row was given (`fillMaxHeight`, in a Row of no
 * height of its own): in a scrolling column that is no bound, but in a box
 * of fixed height the field stretched to the box's foot and pushed the
 * message off it, with no height left.
 */
class KozmosMultiSelectBoundedTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val options = listOf(KozmosListboxOption("a", "Gate A"), KozmosListboxOption("b", "Gate B"))

    private var density = 1f
    private var whole = Rect.Zero

    @Composable
    private fun Field(selected: List<String>) {
        density = LocalDensity.current.density
        KozmosMultiSelect(
            selectedValues = selected,
            onValueChange = {},
            searchValue = "",
            onSearchValueChange = {},
            options = options,
            label = "Gates",
            helperText = "Pick every gate",
            expanded = false,
            modifier = Modifier.onGloballyPositioned { whole = it.boundsInRoot() }
        )
    }

    private fun dp(px: Float) = "%.1f".format(px / density)

    @Test fun inABoundedParentItIsAsTallAsInAFormWithItsMessageUnderTheField() {
        val measured = mutableMapOf<String, String>()
        val expected = mutableMapOf<String, String>()
        for (selected in listOf(emptyList(), listOf("a"))) {
            val case = if (selected.isEmpty()) "nothing chosen" else "Gate A chosen"
            val inForm = paparazzi.readSemantics {
                KozmosMaterialTheme {
                    Column(Modifier.verticalScroll(rememberScrollState()).padding(24.dp).width(320.dp)) { Field(selected) }
                }
            }
            val form = whole
            val formMessage = inForm.saying("Pick every gate").frame
            val inBox = paparazzi.readSemantics {
                KozmosMaterialTheme {
                    Box(Modifier.padding(24.dp).size(width = 320.dp, height = 400.dp)) { Field(selected) }
                }
            }
            val box = whole
            val boxMessage = inBox.saying("Pick every gate").frame
            measured["$case: its height"] = dp(box.height)
            expected["$case: its height"] = dp(form.height)
            measured["$case: the message's height"] = dp(boxMessage.height)
            expected["$case: the message's height"] = dp(formMessage.height)
            measured["$case: the message, from its top"] = dp(boxMessage.top - box.top)
            expected["$case: the message, from its top"] = dp(formMessage.top - form.top)
        }
        println("MultiSelect Android, in a bounded parent: $measured")
        assertEquals(expected, measured)
    }
}
