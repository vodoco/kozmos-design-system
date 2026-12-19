package com.kozmos.components.fieldwrapper

import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.fileupload.KozmosFileUpload
import com.kozmos.components.fileupload.KozmosFileUploadVariant
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.slider.KozmosSlider
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Rule
import org.junit.Test

/**
 * React's `error`, a flag or words, on Textarea, Search, Slider and
 * SegmentedControl (GAP-375), Select (GAP-377) and FileUpload (GAP-376):
 * TalkBack hears the words on the part itself, as its error, as each
 * field's (GAP-236), read from the node TalkBack focuses: the text field,
 * the slider, each option, the trigger, the drop area or the button. A part
 * at rest carries none.
 */
@OptIn(ExperimentalMaterial3Api::class)
class KozmosFieldErrorSemanticsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val noPicker = object : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {}
        }
    }

    /** What the nodes [focused] picks say: each one's error and name. */
    private data class Said(val errors: List<String?>, val names: List<String?>)

    private fun said(focused: (SemanticsNode) -> Boolean, content: @Composable () -> Unit): Said {
        var said: Said? = null
        paparazzi.snapshot {
            val view = LocalView.current
            Box(Modifier.onGloballyPositioned {
                val owner = (view as ViewRootForTest).semanticsOwner
                val nodes = mutableListOf<SemanticsNode>()
                fun walk(node: SemanticsNode) { nodes += node; node.children.forEach(::walk) }
                walk(owner.rootSemanticsNode)
                val picked = nodes.filter(focused)
                said = Said(
                    picked.map { it.config.getOrNull(SemanticsProperties.Error) },
                    picked.map { it.config.getOrNull(SemanticsProperties.ContentDescription)?.joinToString() }
                )
            }) {
                CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) {
                    KozmosMaterialTheme { content() }
                }
            }
        }
        return checkNotNull(said)
    }

    private val textField: (SemanticsNode) -> Boolean = {
        it.config.getOrNull(SemanticsActions.SetText) != null || it.config.getOrNull(SemanticsProperties.EditableText) != null
    }
    private val slider: (SemanticsNode) -> Boolean = { it.config.getOrNull(SemanticsActions.SetProgress) != null }
    private fun role(role: Role): (SemanticsNode) -> Boolean = { it.config.getOrNull(SemanticsProperties.Role) == role }
    private val clickable: (SemanticsNode) -> Boolean = { it.config.getOrNull(SemanticsActions.OnClick) != null }

    /** Each part, in error with [words], or by [flag], or at rest, and the nodes TalkBack focuses on it. */
    private fun every(flag: Boolean, words: String?): Map<String, Said> = mapOf(
        "Textarea" to said(textField) { KozmosTextarea(value = "", onValueChange = {}, error = flag, errorMessage = words) },
        "Search" to said(textField) { KozmosSearch(value = "", onValueChange = {}, error = flag, errorMessage = words) },
        "Slider" to said(slider) { KozmosSlider(value = 0.5f, onValueChange = {}, error = flag, errorMessage = words) },
        "SegmentedControl" to said(role(Role.RadioButton)) {
            KozmosSegmentedControl(options = listOf("Walk", "Lift"), selectedIndex = 0, onOptionSelected = {}, error = flag, errorMessage = words)
        },
        "Select" to said(role(Role.DropdownList)) {
            KozmosSelect(expanded = false, onExpandedChange = {}, trigger = {
                KozmosSelectTrigger(value = "Level 2", placeholder = "Choose a floor", error = flag, errorMessage = words)
            }) {}
        },
        "FileUpload" to said(clickable) { KozmosFileUpload(error = flag, errorMessage = words) {} },
        "FileUpload, the button" to said(clickable) {
            KozmosFileUpload(variant = KozmosFileUploadVariant.Button, error = flag, errorMessage = words) {}
        }
    )

    @Test fun eachPartInErrorWithWordsCarriesThemOnWhatTalkBackFocuses() {
        every(flag = false, words = "Choose a level.").forEach { (name, said) ->
            assertEquals("$name: what TalkBack focuses", true, said.errors.isNotEmpty())
            said.errors.forEach { assertEquals(name, "Choose a level.", it) }
        }
    }

    @Test fun theFlagAlonePutsEachPartInError() {
        every(flag = true, words = null).forEach { (name, said) ->
            assertEquals("$name: what TalkBack focuses", true, said.errors.isNotEmpty())
            said.errors.forEach { assertEquals("$name is not in error by the flag", "", it) }
        }
    }

    @Test fun aPartAtRestCarriesNoError() {
        every(flag = false, words = null).forEach { (name, said) ->
            said.errors.forEach { assertNull("$name carried an error at rest", it) }
        }
        // Empty words are no error, as React's.
        every(flag = false, words = "").forEach { (name, said) ->
            said.errors.forEach { assertNull("$name carried an error for empty words", it) }
        }
    }

    /**
     * A labelled Textarea and Search are named by their label, as React's
     * `<label htmlFor>` names the field, with words typed in them or none;
     * TalkBack heard no name at all once there was a value. Without a label
     * they are named as they were: by nothing but the placeholder's text.
     */
    @Test fun aTextareasAndASearchsLabelNamesTheField() {
        for (value in listOf("", "The lift on level 2")) {
            val textarea = said(textField) { KozmosTextarea(value = value, onValueChange = {}, label = "Feedback") }
            assertEquals("Textarea holding \"$value\"", listOf("Feedback"), textarea.names)
            val search = said(textField) { KozmosSearch(value = value, onValueChange = {}, label = "Destination") }
            assertEquals("Search holding \"$value\"", listOf("Destination"), search.names)
        }
        // In error too: the words are its error, the label its name.
        val inError = said(textField) { KozmosSearch(value = "Gate 99", onValueChange = {}, label = "Destination", errorMessage = "No place matches.") }
        assertEquals(listOf("Destination"), inError.names)
        assertEquals(listOf<String?>("No place matches."), inError.errors)
        val unlabelled = said(textField) { KozmosSearch(value = "Gate 12", onValueChange = {}, placeholder = "Search places") }
        assertEquals("an unlabelled Search keeps its naming", listOf<String?>(null), unlabelled.names)
        val unlabelledArea = said(textField) { KozmosTextarea(value = "", onValueChange = {}, placeholder = "What happened?") }
        assertEquals("an unlabelled Textarea keeps its naming", listOf<String?>(null), unlabelledArea.names)
    }

    /** A labelled slider is named its label, as React's thumb is. */
    @Test fun aSlidersLabelNamesIt() {
        val named = said(slider) { KozmosSlider(value = 0.5f, onValueChange = {}, label = "Opacity") }
        assertEquals(listOf("Opacity"), named.names)
    }

    /**
     * FileUpload's drop area and button are named its browse words and its
     * label, as React's `aria-label`; its status is in error while it says
     * words in error, a refused pick first (GAP-376, GAP-280).
     */
    @Test fun fileUploadIsNamedAsReactsAndResolvesItsStatus() {
        val drop = said(clickable) { KozmosFileUpload(browseLabel = "Add logo", label = "Client logo") {} }
        assertEquals(listOf("Add logo: Client logo"), drop.names)
        val button = said(clickable) { KozmosFileUpload(browseLabel = "Add logo", variant = KozmosFileUploadVariant.Button, label = "Client logo") {} }
        assertEquals(listOf("Add logo: Client logo"), button.names)
        assertEquals(KozmosInputStatus.Warning, com.kozmos.components.fileupload.fileUploadStatus(null, false, null, KozmosInputStatus.Warning))
        assertEquals(KozmosInputStatus.Error, com.kozmos.components.fileupload.fileUploadStatus(null, false, "Upload a logo.", KozmosInputStatus.Success))
        assertEquals(KozmosInputStatus.Error, com.kozmos.components.fileupload.fileUploadStatus(null, true, null, KozmosInputStatus.Default))
        assertEquals(KozmosInputStatus.Error, com.kozmos.components.fileupload.fileUploadStatus("Select up to 3 files.", false, null, KozmosInputStatus.Success))
        assertEquals("Select up to 3 files.", com.kozmos.components.fileupload.fileUploadMessage("Select up to 3 files.", "Upload a logo.", "PNG."))
        assertEquals("Upload a logo.", com.kozmos.components.fileupload.fileUploadMessage(null, "Upload a logo.", "PNG."))
        assertEquals("PNG.", com.kozmos.components.fileupload.fileUploadMessage(null, "", "PNG."))
    }
}
