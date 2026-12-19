package com.kozmos.components.fieldwrapper

import android.view.accessibility.AccessibilityNodeInfo
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import com.kozmos.components.live
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * TalkBack hears the words typed in a labelled Textarea or Search on the
 * field, and the label right before it. Read from the AccessibilityNodeInfo
 * Compose builds for each node, through the view's node provider: what
 * TalkBack is given, not Compose's semantics tree.
 *
 * A content description on an editable field can be read in place of its
 * words (the Accessibility Test Framework's `EditableContentDescCheck`).
 * Compose named both fields by their label with one, which TalkBack never
 * got: Compose 1.6 leaves a merging node's description out of its node info
 * when the node has children, as Material's OutlinedTextField always has. A
 * field with none, a bare BasicTextField, does carry it beside its words, to
 * be read in their place. So the field carries no description, and its label
 * is its own line, read right before it, as KozmosInput's is.
 */
class KozmosFieldWordsHeardTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** What TalkBack is given: each node's info, in the order it reads them. */
    private class Heard(val node: SemanticsNode, val info: AccessibilityNodeInfo?)

    private fun heard(content: @Composable () -> Unit): List<Heard> {
        var heard: List<Heard>? = null
        paparazzi.live(content = { KozmosMaterialTheme { Column { content() } } }) {
            frames(3)
            val owner = (view as ViewRootForTest).semanticsOwner
            val provider = checkNotNull(view.accessibilityNodeProvider) { "Compose gave no node provider" }
            val nodes = mutableListOf<SemanticsNode>()
            fun walk(node: SemanticsNode) { nodes += node; node.children.forEach(::walk) }
            walk(owner.unmergedRootSemanticsNode)
            heard = nodes.map { Heard(it, provider.createAccessibilityNodeInfo(it.id)) }
        }
        return checkNotNull(heard)
    }

    private fun Heard.isField() = node.config.getOrNull(SemanticsProperties.EditableText) != null

    @Test fun aLabelledTextareaAndSearchSayTheirWordsAfterTheirLabel() {
        val wrong = mutableListOf<String>()
        val cases: List<Triple<String, String, @Composable () -> Unit>> = listOf(
            Triple("Textarea", "Feedback") { KozmosTextarea(value = "The lift was out", onValueChange = {}, label = "Feedback") },
            Triple("Search", "Destination") { KozmosSearch(value = "Gate 12", onValueChange = {}, label = "Destination") },
            Triple("Search in error", "Destination") {
                KozmosSearch(value = "Gate 99", onValueChange = {}, label = "Destination", errorMessage = "No place matches.")
            }
        )
        val words = listOf("The lift was out", "Gate 12", "Gate 99")
        cases.forEachIndexed { index, (part, label, content) ->
            val all = heard(content)
            val field = all.singleOrNull { it.isField() }
            if (field == null) {
                wrong += "$part: ${all.count { it.isField() }} fields"
                return@forEachIndexed
            }
            val info = field.info
            if (info?.className != "android.widget.EditText") wrong += "$part: the field is a ${info?.className}"
            if (info?.text?.toString() != words[index]) wrong += "$part: TalkBack is given \"${info?.text}\" as the field's words, not \"${words[index]}\""
            if (info?.contentDescription != null) wrong += "$part: the field's info is described \"${info.contentDescription}\", read in place of its words"
            val described = field.node.config.getOrNull(SemanticsProperties.ContentDescription)
            if (described != null) {
                wrong += "$part: the field is described $described, which a field with no child carries to TalkBack in place of its words"
            }
            // The line read right before the field is its label.
            val before = all.takeWhile { it !== field }.lastOrNull { it.info?.isScreenReaderFocusable == true }
            if (before?.info?.text?.toString() != label) {
                wrong += "$part: TalkBack reads \"${before?.info?.text ?: before?.info?.contentDescription}\" right before the field, not its label \"$label\""
            }
        }
        assertEquals("labelled fields whose words TalkBack may not hear", emptyList<String>(), wrong)
    }

    /** Empty, the field is heard by its placeholder, its child, as it always was. */
    @Test fun anEmptyLabelledFieldIsHeardByItsPlaceholder() {
        val wrong = mutableListOf<String>()
        for ((part, content) in listOf<Pair<String, @Composable () -> Unit>>(
            "Textarea" to { KozmosTextarea(value = "", onValueChange = {}, placeholder = "What happened?", label = "Feedback") },
            "Search" to { KozmosSearch(value = "", onValueChange = {}, placeholder = "What happened?", label = "Destination") }
        )) {
            val all = heard(content)
            val field = all.single { it.isField() }
            if (field.info?.text?.toString().orEmpty().isNotEmpty()) wrong += "$part: an empty field is given \"${field.info?.text}\""
            if (field.info?.contentDescription != null) wrong += "$part: an empty field is described \"${field.info?.contentDescription}\""
            val placeholder = all.dropWhile { it !== field }.drop(1).firstOrNull { it.info?.text?.toString() == "What happened?" }
            if (placeholder == null) wrong += "$part: the placeholder is not heard with the field"
            else if (placeholder.info?.isScreenReaderFocusable == true) wrong += "$part: the placeholder is a line of its own, not the field's"
        }
        assertEquals("empty labelled fields not heard by their placeholder", emptyList<String>(), wrong)
    }
}
