package com.kozmos.components.segmentedcontrol

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A SegmentedControl keeps its options as its words come and go (GAP-375):
 * choosing an option the product refuses puts the control in error, with
 * words under the track, and the option chosen must stay the node TalkBack
 * is on. The track was drawn bare with no label and no message and in a
 * column with one, so the words composed every option anew, and TalkBack's
 * focus, on the option just chosen, was lost.
 */
class KozmosSegmentedWordsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun LiveSemantics.option(words: String): SemanticsNode {
        val nodes = mutableListOf<SemanticsNode>()
        fun walk(node: SemanticsNode) { nodes += node; node.children.forEach(::walk) }
        walk((view as ViewRootForTest).semanticsOwner.rootSemanticsNode)
        return nodes.single { node ->
            node.config.getOrNull(SemanticsActions.OnClick) != null &&
                node.config.getOrNull(SemanticsProperties.Text).orEmpty().any { it.text == words }
        }
    }

    @Test fun anOptionThatBringsWordsIsTheSameNodeAfterThem() {
        for (label in listOf(null, "Route")) {
            var chosen by mutableIntStateOf(0)
            val ids = mutableListOf<Int>()
            var error: String? = null
            paparazzi.live(content = {
                KozmosMaterialTheme {
                    KozmosSegmentedControl(
                        options = listOf("Walk", "Stairs"),
                        selectedIndex = chosen,
                        onOptionSelected = { chosen = it },
                        label = label,
                        // The product refuses stairs on a step-free route.
                        errorMessage = if (chosen == 1) "This route is step-free." else null
                    )
                }
            }) {
                frames(2)
                ids += option("Stairs").id
                option("Stairs").config[SemanticsActions.OnClick].action!!.invoke()
                frames(3)
                ids += option("Stairs").id
                error = option("Stairs").config.getOrNull(SemanticsProperties.Error)
                // And back: the words go, the option stays.
                option("Walk").config[SemanticsActions.OnClick].action!!.invoke()
                frames(3)
                ids += option("Stairs").id
            }
            assertEquals("label $label: the option says the words", "This route is step-free.", error)
            assertEquals("label $label: the option chosen was composed anew as the words came or went: $ids", listOf(ids[0], ids[0], ids[0]), ids)
        }
    }
}
