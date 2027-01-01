package com.kozmos.components.fieldwrapper

import android.os.Bundle
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.HeardNode
import com.kozmos.components.KeptFrames
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.chipinput.KozmosChipInput
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.drawPart
import com.kozmos.components.fileupload.KozmosFileUpload
import com.kozmos.components.heardNodes
import com.kozmos.components.heardOn
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.numberinput.KozmosNumberInput
import com.kozmos.components.otpinput.KozmosOTPInput
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.slider.KozmosSlider
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A FieldWrapper that hides its label draws none, and TalkBack still hears it,
 * once, with the control (GAP-493): as the control's own name where it says
 * its label itself, and right before any other, where a drawn label is read.
 * It was heard nowhere. Read from the info the view gives TalkBack for each
 * node, and in the order it is told to go from one to the next.
 */
class KozmosHiddenLabelTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** What TalkBack hears at each of its stops in [content], in its own order. */
    private fun stops(content: @Composable () -> Unit): List<List<String>> {
        val after = mutableMapOf<Int, Int>()
        val all = paparazzi.heardNodes({ KozmosMaterialTheme { Column { content() } } }) {
            frames(3)
            // The node each node comes before, as Compose sets it for TalkBack:
            // only while a screen reader is on, which layoutlib never is, so
            // its own switch for a test says so.
            val delegate = view.javaClass.getDeclaredField("composeAccessibilityDelegate").apply { isAccessible = true }.get(view)
            delegate.javaClass.getMethod("setAccessibilityForceEnabledForTesting\$ui_release", Boolean::class.javaPrimitiveType).invoke(delegate, true)
            delegate.javaClass.getDeclaredField("currentSemanticsNodesInvalidated").apply { isAccessible = true }.setBoolean(delegate, true)
            val provider = checkNotNull(view.accessibilityNodeProvider)
            for (id in read().unmerged.map { it.id }) {
                val info = provider.createAccessibilityNodeInfo(id) ?: continue
                provider.addExtraDataToAccessibilityNodeInfo(id, info, TraversalBefore, Bundle())
                val next = info.extras.getInt(TraversalBefore, -1)
                if (next != -1) after[id] = next
            }
        }
        return all.inOrder(after).filter { it.isStop }.map { all.heardOn(it) }
    }

    /** [this] as TalkBack walks it: each node before the one it is said to come before. */
    private fun List<HeardNode>.inOrder(before: Map<Int, Int>): List<HeardNode> {
        val byId = associateBy { it.id }
        val first = before.keys.filter { it !in before.values }
        val walked = first.flatMap { start -> generateSequence(start) { before[it] }.mapNotNull(byId::get) }
        return walked + filter { it !in walked }
    }

    /** No picker is opened here; FileUpload only asks that there be one. */
    private val picker = object : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) = Unit
        }
    }

    /** Each control that says a label itself, with none of its own. */
    private val naming: List<Pair<String, @Composable () -> Unit>> = listOf(
        "Search" to { KozmosSearch(value = "Gate 12", onValueChange = {}) },
        "Textarea" to { KozmosTextarea(value = "The lift was out", onValueChange = {}) },
        "Combobox" to { KozmosCombobox("", { _, _ -> }, "", {}, emptyList()) },
        "OTPInput" to { KozmosOTPInput("", {}, length = 2) },
        "ChipInput" to { KozmosChipInput(emptyList(), {}) },
        "Slider" to { KozmosSlider(value = 0.5f, onValueChange = {}) },
        "FileUpload" to { CompositionLocalProvider(LocalActivityResultRegistryOwner provides picker) { KozmosFileUpload {} } }
    )

    /** Each that has no name of its own to give it, and one of an app's own. */
    private val beside: List<Pair<String, @Composable () -> Unit>> = listOf(
        "Input" to { KozmosInput(value = "Harbour", onValueChange = {}) },
        "PasswordInput" to { KozmosPasswordInput(value = "secret", onValueChange = {}) },
        "NumberInput" to { KozmosNumberInput(value = 3.0, onValueChange = {}) },
        "MultiSelect" to { KozmosMultiSelect(emptyList(), {}, "", {}, emptyList()) },
        "an app's own" to { KozmosButton(onClick = {}) { Text("Pick") } }
    )

    private fun List<List<String>>.saying(label: String) = withIndex().filter { (_, said) -> said.any { it.contains(label) } }

    @Test fun aHiddenLabelNamesTheControlThatSaysItsOwn() {
        val wrong = mutableListOf<String>()
        for ((part, control) in naming) {
            val heard = stops { KozmosFieldWrapper(label = "Where to", hideLabel = true, content = control) }
            val saying = heard.saying("Where to")
            // The control is the only stop that says it, and says more than it alone.
            if (saying.size != 1) wrong += "$part: said ${saying.size} times, $heard"
            else if (part != "Slider" && part != "OTPInput" && part != "ChipInput" && saying.single().value == listOf("Where to")) wrong += "$part: a stop of its own, $heard"
            else if (heard.size != stops { control() }.size) wrong += "$part: a stop more, $heard"
        }
        assertEquals("hidden labels that do not name their control", emptyList<String>(), wrong)
    }

    @Test fun aHiddenLabelIsSaidRightBeforeAnyOtherControl() {
        val wrong = mutableListOf<String>()
        for ((part, control) in beside) {
            for (described in listOf(false, true)) {
                val heard = stops {
                    KozmosFieldWrapper(label = "Where to", hideLabel = true, description = "As the door says it.".takeIf { described }, content = control)
                }
                if (heard.firstOrNull() != listOf("Where to")) wrong += "$part, described $described: not first, $heard"
                if (heard.saying("Where to").size != 1) wrong += "$part, described $described: not once, $heard"
                if (described && heard.getOrNull(1) != listOf("As the door says it.")) wrong += "$part: the description is not next, $heard"
            }
        }
        assertEquals("hidden labels not read before their control", emptyList<String>(), wrong)
    }

    /** A control with a label of its own keeps it as its name, and the wrapper's is said before it, as a drawn one is. */
    @Test fun aControlsOwnLabelStaysItsName() {
        val heard = stops { KozmosFieldWrapper(label = "Where to", hideLabel = true) { KozmosSearch("Gate 12", {}, label = "Destination") } }
        assertEquals(listOf("Where to"), heard.first())
        assertTrue("$heard", heard.last().containsAll(listOf("Destination", "Gate 12")))
        assertEquals("$heard", 1, heard.saying("Where to").size)
    }

    /** A group has the name; a drawn label is said as it was, and names nothing twice. */
    @Test fun aGroupAndADrawnLabelAreHeardAsBefore() {
        val group = paparazzi.heardNodes({ KozmosMaterialTheme { KozmosFieldWrapper(label = "Hours", hideLabel = true, group = true) { KozmosSearch("9", {}) } } })
        assertEquals("$group", 1, group.count { it.said == "Hours" })
        val drawn = stops { KozmosFieldWrapper(label = "Where to") { KozmosSearch("Gate 12", {}) } }
        assertEquals("$drawn", 1, drawn.saying("Where to").size)
    }

    /** A control that goes hands the label back to the wrapper, and one that comes takes it. */
    @Test fun theLabelIsStillSaidOnceAsTheControlChanges() {
        var search by mutableStateOf(true)
        val heard = paparazzi.heardNodes({
            KozmosMaterialTheme {
                KozmosFieldWrapper(label = "Where to", hideLabel = true) {
                    if (search) KozmosSearch("Gate 12", {}) else Spacer(Modifier.size(44.dp).semantics { contentDescription = "A map" })
                }
            }
        }) {
            frames(3)
            search = false
            frames(3)
        }
        assertEquals("$heard", listOf("A map", "Where to"), heard.mapNotNull { it.said }.sorted())
    }

    /** It is not drawn: the control stands where it stands with no label at all. */
    @Test fun aHiddenLabelTakesNoRoom() {
        fun top(label: String?): Float {
            val drawn = paparazzi.drawPart(frames, zoom = 1f) {
                KozmosFieldWrapper(label = label, hideLabel = true) { Spacer(Modifier.height(44.dp).semantics { contentDescription = "control" }) }
            }
            return drawn.boxOf(drawn.tree.unmerged.single { it.description == "control" }).top
        }
        assertEquals(top(null), top("Where to"), 0f)
    }

    private companion object {
        /** Compose's own key for it, in `AndroidComposeViewAccessibilityDelegateCompat`. */
        const val TraversalBefore = "android.view.accessibility.extra.EXTRA_DATA_TEST_TRAVERSALBEFORE_VAL"
    }
}
