package com.kozmos.components.fileupload

import android.net.Uri
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.layout.width
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Once files are held, React's FileUpload keeps its drop area or its button,
 * edged in the status and described by the error, with the files listed
 * under it; only an image preview takes its place. Compose's replaced the
 * drop area and the button with the file rows, so after a pick an error had
 * no edge and was said on no control.
 */
class KozmosFileUploadHeldTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val plan = Uri.parse("file:///storage/emulated/0/Documents/plan.pdf")

    private class Picker(private val uris: List<Uri>) : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {
                dispatchResult(requestCode, uris.first())
            }
        }
    }

    /** Every node TalkBack is told about, as Compose builds them: merged, one per control. */
    private fun LiveSemantics.nodes(): List<SemanticsNode> {
        val nodes = mutableListOf<SemanticsNode>()
        fun walk(node: SemanticsNode) { nodes += node; node.children.forEach(::walk) }
        walk((view as ViewRootForTest).semanticsOwner.rootSemanticsNode)
        return nodes
    }

    private fun SemanticsNode.words(): List<String> =
        config.getOrNull(SemanticsProperties.ContentDescription).orEmpty() +
            config.getOrNull(SemanticsProperties.Text).orEmpty().map { it.text }

    /**
     * After a pick, the drop area and the button are still there, first,
     * opening the picker, edged in error and saying the error's words; the
     * file's row, with its remove button, is under it.
     */
    @Test fun theDropAreaAndTheButtonStayOnceAFileIsHeld() {
        for (variant in KozmosFileUploadVariant.values()) {
            val picker = Picker(listOf(plan))
            paparazzi.live(content = {
                CompositionLocalProvider(LocalActivityResultRegistryOwner provides picker) {
                    KozmosMaterialTheme {
                        KozmosFileUpload(browseLabel = "Add plan", variant = variant, errorMessage = "Upload the signed plan.") {}
                    }
                }
            }) {
                frames(2)
                read().merged.single { it.click != null }.click!!.invoke()
                frames(3)
                val nodes = nodes()
                val trigger = nodes.filter { "Add plan" in it.words() && it.config.getOrNull(androidx.compose.ui.semantics.SemanticsActions.OnClick) != null }
                assertEquals("$variant: the trigger once a file is held", 1, trigger.size)
                assertEquals("$variant: the trigger says the error", "Upload the signed plan.", trigger.single().config.getOrNull(SemanticsProperties.Error))
                val row = nodes.filter { "plan.pdf" in it.words() }
                assertEquals("$variant: the file's row", 1, row.size)
                assertTrue("$variant: the row is under the trigger", row.single().boundsInRoot.top >= trigger.single().boundsInRoot.bottom)
                assertEquals("$variant: its remove button", 1, nodes.count { "Remove file: plan.pdf" in it.words() })
                // The trigger still opens the picker: a second pick.
                trigger.single().config[androidx.compose.ui.semantics.SemanticsActions.OnClick].action!!.invoke()
                frames(3)
                assertEquals("$variant: one row after a second pick of the same file", 1, nodes().count { "plan.pdf" in it.words() })
            }
        }
    }

    /** Only an image preview takes the drop area's place, as React's does: Change opens the picker. */
    @Test fun anImagePreviewStillTakesTheDropAreasPlace() {
        val picker = Picker(listOf(Uri.parse("file:///storage/emulated/0/Pictures/acme.png")))
        paparazzi.live(content = {
            CompositionLocalProvider(LocalActivityResultRegistryOwner provides picker) {
                KozmosMaterialTheme { KozmosFileUpload(preview = KozmosFileUploadPreview.Image) {} }
            }
        }) {
            frames(2)
            read().merged.single { it.click != null }.click!!.invoke()
            frames(3)
            val words = nodes().flatMap { it.words() }
            assertTrue("the drop area is gone: $words", "Tap to upload file" !in words)
            assertTrue("Change is there: $words", "Change" in words)
        }
    }

    /**
     * The caller's modifier sizes the outermost layout, as Input's does, and
     * its semantics are the drop area's, the node TalkBack focuses: a width
     * on it holds the label and the message, a message too long for it
     * wrapping inside it, and a tag on it is the drop area's alone.
     */
    @Test fun theCallersSizeIsTheFramesAndItsTagTheDropAreas() {
        val long = "A PDF of the signed floor plan, up to 2 MB, every page in one file."
        val read = paparazzi.readSemantics {
            CompositionLocalProvider(LocalActivityResultRegistryOwner provides Picker(listOf(plan))) {
                KozmosMaterialTheme {
                    KozmosFileUpload(modifier = Modifier.width(200.dp).testTag("upload"), label = "Signed plan", helperText = long) {}
                }
            }
        }
        val tagged = read.unmerged.single { it.tag == "upload" }
        val label = read.unmerged.single { "Signed plan" in it.texts }.bounds
        val message = read.unmerged.single { long in it.texts }.bounds
        assertTrue("the tag is on the drop area: $tagged", tagged.click != null && tagged.description == "Tap to upload file: Signed plan")
        assertTrue("the label $label is over the tagged drop area ${tagged.bounds}", label.bottom <= tagged.bounds.top)
        assertTrue("the message $message is under the tagged drop area ${tagged.bounds}", message.top >= tagged.bounds.bottom)
        assertTrue(
            "the message $message wraps inside the caller's width, the drop area's ${tagged.bounds}",
            message.right <= tagged.bounds.right + 0.5f && message.height > label.height * 1.5f
        )
    }
}
