package com.kozmos.components.fieldwrapper

import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.unit.dp
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.HeardNode
import com.kozmos.components.childrenOf
import com.kozmos.components.fileupload.KozmosFileUpload
import com.kozmos.components.fileupload.KozmosFileUploadVariant
import com.kozmos.components.heardNodes
import com.kozmos.components.heardOn
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.slider.KozmosSlider
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A caller's semantics on a framed part's modifier, a name and a test tag,
 * reach the node TalkBack focuses, as they did before the parts drew their
 * own label and message: the slider, the text field, the drop area or the
 * button, and SegmentedControl's track, the options' group's parent. Read from the AccessibilityNodeInfo
 * Compose builds for each node, through the view's node provider, the tag as
 * its resource id, as UI Automator finds it.
 *
 * Since every framed part was one layout whatever its words, the modifier
 * was the frame's, sizing and semantics alike, and a caller's name was given
 * to the frame, a box TalkBack never stops on: ImageCropper's zoom slider,
 * named "Zoom" so, reached TalkBack unnamed.
 *
 * Select's trigger never moved its modifier: the caller's name is its one
 * stop's, given TalkBack as a node inside it before its choice or its
 * placeholder, in place of the menu anchor's own "Dropdown menu".
 */
@OptIn(ExperimentalComposeUiApi::class, ExperimentalMaterial3Api::class)
class KozmosFieldCallerModifierTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val noPicker = object : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {}
        }
    }

    private val caller = Modifier.width(280.dp).testTag("caller").semantics { contentDescription = "Caller's name" }

    private fun heard(content: @Composable () -> Unit): List<HeardNode> = paparazzi.heardNodes(content = {
        CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) {
            KozmosMaterialTheme { Column(Modifier.semantics { testTagsAsResourceId = true }) { content() } }
        }
    })

    private fun HeardNode.isClass(name: String) = info.className == name

    /** Each part, with its words and without, and the node the caller's semantics belong on. */
    private val parts: List<Triple<String, (HeardNode, List<HeardNode>) -> Boolean, @Composable (Boolean) -> Unit>> = listOf(
        Triple("Slider", { node, _ -> node.isClass("android.widget.SeekBar") }, { worded ->
            KozmosSlider(value = 0.4f, onValueChange = {}, modifier = caller, label = "Opacity".takeIf { worded },
                errorMessage = "Keep it under a half.".takeIf { worded })
        }),
        Triple("Slider with its value", { node, _ -> node.isClass("android.widget.SeekBar") }, { worded ->
            KozmosSlider(value = 0.4f, onValueChange = {}, modifier = caller, showValue = true, label = "Opacity".takeIf { worded })
        }),
        Triple("Textarea", { node, _ -> node.isClass("android.widget.EditText") }, { worded ->
            KozmosTextarea(value = "The lift was out", onValueChange = {}, modifier = caller, label = "Feedback".takeIf { worded })
        }),
        Triple("Search", { node, _ -> node.isClass("android.widget.EditText") }, { worded ->
            KozmosSearch(value = "Gate 12", onValueChange = {}, modifier = caller, label = "Destination".takeIf { worded })
        }),
        // The track, as it always was: the options' group's parent. Each
        // option merges its words, so Compose gives TalkBack its radio role
        // as a node of its own under it.
        Triple("SegmentedControl", { node, all ->
            val options = all.filter { option -> all.childrenOf(option).any { it.isClass("android.widget.RadioButton") } }
            val group = options.map { it.parentId }.distinct().singleOrNull()
            options.size == 2 && group != null && all.single { it.id == group }.parentId == node.id
        }, { worded ->
            KozmosSegmentedControl(options = listOf("Walk", "Lift"), selectedIndex = 0, onOptionSelected = {}, modifier = caller,
                label = "Route".takeIf { worded })
        }),
        Triple("FileUpload", { node, _ -> node.clicks }, { worded ->
            KozmosFileUpload(modifier = caller, label = "Signed plan".takeIf { worded }) {}
        }),
        Triple("FileUpload's button", { node, _ -> node.clicks }, { worded ->
            KozmosFileUpload(modifier = caller, variant = KozmosFileUploadVariant.Button, label = "Signed plan".takeIf { worded }) {}
        }),
        Triple("Select's trigger", { node, _ -> node.clicks }, { worded ->
            KozmosSelect(expanded = false, onExpandedChange = {}, trigger = {
                KozmosSelectTrigger(value = "Level 2".takeIf { worded }, placeholder = "Choose a level", modifier = caller,
                    errorMessage = "Choose a level.".takeIf { worded })
            }) {}
        })
    )

    @Test fun aCallersSemanticsReachTheNodeTalkBackFocuses() {
        val wrong = mutableListOf<String>()
        for ((part, isTarget, content) in parts) {
            for (worded in listOf(false, true)) {
                val case = "$part, ${if (worded) "with its words" else "bare"}"
                val all = heard { content(worded) }
                val target = all.filter { isTarget(it, all) }.singleOrNull()
                if (target == null) {
                    wrong += "$case: ${all.count { isTarget(it, all) }} nodes the caller's semantics belong on"
                    continue
                }
                val tagged = all.filter { it.info.viewIdResourceName == "caller" }
                if (tagged != listOf(target)) wrong += "$case: the caller's tag is on $tagged, not on $target"
                if ("Caller's name" !in all.heardOn(target)) wrong += "$case: TalkBack hears ${all.heardOn(target)} on $target, not the caller's name"
                val elsewhere = all.filter { it !== target && it.parentId != target.id && it.description == "Caller's name" }
                if (elsewhere.isNotEmpty()) wrong += "$case: the caller's name is also on $elsewhere"
            }
        }
        assertEquals("framed parts whose caller's semantics miss the node TalkBack focuses", emptyList<String>(), wrong)
    }
}
