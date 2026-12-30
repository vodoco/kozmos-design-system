package com.kozmos.components.bottomsheet

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import com.kozmos.components.live
import com.kozmos.components.looks.compositionsIn
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** A sheet reads the way the part that opens it does, though it is a window of its own. */
class KozmosBottomSheetDirectionTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Test fun aSheetReadsTheWayTheAppDoes() {
        for (direction in LayoutDirection.entries) for (dismissible in listOf(true, false)) {
            var first = 0f
            var second = 0f
            var alone = Rect.Zero
            var width = 0f
            paparazzi.live(content = {
                CompositionLocalProvider(LocalLayoutDirection provides direction) {
                    KozmosMaterialTheme {
                        KozmosBottomSheet({}, dismissible = dismissible) {
                            Row(Modifier.fillMaxWidth()) {
                                Text("Level")
                                Text("2")
                            }
                            // As wide as its words: the sheet decides where it starts.
                            Text("Open")
                        }
                    }
                }
            }) {
                frames(20)
                val nodes = compositionsIn(view.rootView).flatMap { readSemanticsOf(it).unmerged }
                first = nodes.single { "Level" in it.texts }.bounds.left
                alone = nodes.single { "Open" in it.texts }.bounds
                width = view.rootView.width.toFloat()
                second = nodes.single { "2" in it.texts }.bounds.left
            }
            assertTrue("$direction, dismissible: $dismissible: \"Level\" at $first, \"2\" at $second", if (direction == LayoutDirection.Ltr) first < second else first > second)
            assertEquals("$direction, dismissible: $dismissible: \"Open\" starts at the sheet's start", 0f, if (direction == LayoutDirection.Ltr) alone.left else width - alone.right, 1f)
        }
    }
}
