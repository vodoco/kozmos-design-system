package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import com.kozmos.components.HeardNode
import com.kozmos.components.childrenOf
import com.kozmos.components.heardNodes
import com.kozmos.components.heardOn
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * TalkBack hears a labelled Textarea or Search by its label and its words on
 * the field, and the label line right before it. Read from the
 * AccessibilityNodeInfo Compose builds for every node it lists, through the
 * view's node provider: what TalkBack is given, not Compose's semantics tree.
 *
 * A content description on an editable field can be read in place of its
 * words (the Accessibility Test Framework's `EditableContentDescCheck`). The
 * fields' label is their description, which Compose 1.6 leaves out of a
 * merging node's own info once the node has children, as Material's
 * OutlinedTextField always has, and hands TalkBack as a node of its own, the
 * field's first child, which TalkBack does not stop on: the field's info
 * keeps its words as its text, and the label is heard with it, as Material's
 * own label slot, also a child, is. Walking Compose's semantics tree instead
 * misses that child, and read as though the label never reached TalkBack.
 */
class KozmosFieldWordsHeardTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun heard(content: @Composable () -> Unit): List<HeardNode> =
        paparazzi.heardNodes(content = { KozmosMaterialTheme { Column { content() } } })

    private fun HeardNode.isField() = info.className == "android.widget.EditText"

    /** What is wrong with how [field] is heard: its own [words], and its [label] heard with it, said by a child. */
    private fun List<HeardNode>.wrongWith(part: String, field: HeardNode, words: String, label: String): List<String> {
        val wrong = mutableListOf<String>()
        if (field.text.orEmpty() != words) wrong += "$part: TalkBack is given \"${field.text}\" as the field's words, not \"$words\""
        if (field.description != null) wrong += "$part: the field's own info is described \"${field.description}\", read in place of its words"
        val naming = childrenOf(field).firstOrNull { it.said == label }
        when {
            naming == null -> wrong += "$part: no child of the field says its label \"$label\": TalkBack hears ${heardOn(field)} on it"
            naming.isStop -> wrong += "$part: the label inside the field is a stop of its own, not heard with the field"
        }
        return wrong
    }

    @Test fun aLabelledTextareaAndSearchAreHeardByTheirLabelAndTheirWords() {
        val wrong = mutableListOf<String>()
        val cases: List<Triple<String, Pair<String, String>, @Composable () -> Unit>> = listOf(
            Triple("Textarea", "Feedback" to "The lift was out") {
                KozmosTextarea(value = "The lift was out", onValueChange = {}, label = "Feedback")
            },
            Triple("Search", "Destination" to "Gate 12") { KozmosSearch(value = "Gate 12", onValueChange = {}, label = "Destination") },
            Triple("Search in error", "Destination" to "Gate 99") {
                KozmosSearch(value = "Gate 99", onValueChange = {}, label = "Destination", errorMessage = "No place matches.")
            }
        )
        for ((part, said, content) in cases) {
            val (label, words) = said
            val all = heard(content)
            val field = all.singleOrNull { it.isField() }
            if (field == null) {
                wrong += "$part: ${all.count { it.isField() }} fields"
                continue
            }
            wrong += all.wrongWith(part, field, words, label)
            // The line read right before the field is its label.
            val before = all.takeWhile { it !== field }.lastOrNull { it.isStop }
            if (before?.text != label) wrong += "$part: TalkBack reads \"${before?.said}\" right before the field, not its label \"$label\""
        }
        assertEquals("labelled fields TalkBack does not hear by their label and their words", emptyList<String>(), wrong)
    }

    /** Empty, the field is heard by its label and its placeholder, both its children. */
    @Test fun anEmptyLabelledFieldIsHeardByItsLabelAndItsPlaceholder() {
        val wrong = mutableListOf<String>()
        for ((part, content) in listOf<Pair<String, @Composable () -> Unit>>(
            "Textarea" to { KozmosTextarea(value = "", onValueChange = {}, placeholder = "What happened?", label = "Feedback") },
            "Search" to { KozmosSearch(value = "", onValueChange = {}, placeholder = "What happened?", label = "Destination") }
        )) {
            val all = heard(content)
            val field = all.single { it.isField() }
            wrong += all.wrongWith(part, field, "", if (part == "Textarea") "Feedback" else "Destination")
            val placeholder = all.dropWhile { it !== field }.drop(1).firstOrNull { it.text == "What happened?" }
            if (placeholder == null) wrong += "$part: the placeholder is not heard with the field"
            else if (placeholder.isStop) wrong += "$part: the placeholder is a line of its own, not the field's"
        }
        assertEquals("empty labelled fields not heard by their label and placeholder", emptyList<String>(), wrong)
    }
}
