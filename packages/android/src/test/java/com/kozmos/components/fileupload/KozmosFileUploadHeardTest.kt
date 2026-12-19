package com.kozmos.components.fileupload

import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.HeardNode
import com.kozmos.components.childrenOf
import com.kozmos.components.heardNodes
import com.kozmos.components.heardOn
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * What TalkBack hears on FileUpload's drop area and its button, read from the
 * AccessibilityNodeInfo Compose builds for each node, through the view's node
 * provider, every node it lists: what TalkBack is given, not Compose's
 * semantics tree.
 *
 * Labelled, React's trigger is a button named `aria-label` "Tap to upload
 * file: Signed plan", with its click and its error. Compose's trigger was a
 * merging node with children, the drawn words cleared so as not to be said
 * twice: Compose 1.6 leaves such a node's description and role out of its own
 * info and hands TalkBack each as a node of its own among its children. The
 * trigger itself was given no name and, as a drop area, no role at all.
 */
class KozmosFileUploadHeardTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val noPicker = object : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {}
        }
    }

    private fun heard(content: @Composable () -> Unit): List<HeardNode> = paparazzi.heardNodes(content = {
        CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) {
            KozmosMaterialTheme { Column { content() } }
        }
    })

    private val forms = listOf(
        Triple("drop area", KozmosFileUploadVariant.Dropzone, "Tap to upload file"),
        Triple("button", KozmosFileUploadVariant.Button, "Choose file")
    )

    @Test fun aLabelledTriggerIsNamedAsReactsAButtonWithItsClickAndItsError() {
        val wrong = mutableListOf<String>()
        for ((form, variant, words) in forms) {
            for (errorMessage in listOf(null, "Upload the signed plan.")) {
                val case = "$form, ${if (errorMessage == null) "at rest" else "in error"}"
                val all = heard {
                    KozmosFileUpload(variant = variant, label = "Signed plan", errorMessage = errorMessage) {}
                }
                val triggers = all.filter { it.clicks }
                val trigger = triggers.singleOrNull()
                if (trigger == null) {
                    wrong += "$case: ${triggers.size} nodes take a click: $triggers"
                    continue
                }
                val name = "$words: Signed plan"
                // The name, the role, the click and the error on the trigger's
                // own info: nothing left to a node Compose makes for TalkBack.
                if (trigger.description != name) wrong += "$case: TalkBack is given the trigger as $trigger, not named \"$name\""
                if (trigger.info.className != "android.widget.Button") wrong += "$case: the trigger is a ${trigger.info.className}, not a button"
                if (!trigger.isStop) wrong += "$case: TalkBack does not stop on the trigger"
                if (errorMessage != null) {
                    if (!trigger.info.isContentInvalid || trigger.info.error?.toString() != errorMessage) {
                        wrong += "$case: the trigger's error is \"${trigger.info.error}\", not \"$errorMessage\""
                    }
                } else if (trigger.info.isContentInvalid) {
                    wrong += "$case: the trigger is in error at rest"
                }
                // The drawn words are in the name: nothing else is heard on
                // the trigger, nor are they heard again elsewhere.
                val under = all.heardOn(trigger).drop(1)
                if (under.isNotEmpty()) wrong += "$case: TalkBack hears $under on the trigger after its name"
                if (all.childrenOf(trigger).isNotEmpty()) wrong += "$case: the trigger has children: ${all.childrenOf(trigger)}"
                val again = all.filter { it !== trigger && it.said == words }
                if (again.isNotEmpty()) wrong += "$case: the drawn words are heard again: $again"
            }
        }
        assertEquals("labelled triggers TalkBack does not hear as React names them", emptyList<String>(), wrong)
    }

    /** Unlabelled, the trigger is heard by its drawn words, as it always was. */
    @Test fun anUnlabelledTriggerIsHeardByItsWords() {
        val wrong = mutableListOf<String>()
        for ((form, variant, words) in forms) {
            val all = heard { KozmosFileUpload(variant = variant) {} }
            val trigger = all.singleOrNull { it.clicks }
            if (trigger == null) {
                wrong += "$form: ${all.count { it.clicks }} nodes take a click"
                continue
            }
            if (!trigger.isStop) wrong += "$form: TalkBack does not stop on the trigger"
            val heardWords = all.heardOn(trigger)
            if (heardWords != listOf(words)) wrong += "$form: TalkBack hears $heardWords on the trigger, not \"$words\" ($trigger)"
            if (trigger.info.className != "android.widget.Button") wrong += "$form: the trigger is a ${trigger.info.className}, not a button"
        }
        assertEquals("unlabelled triggers not heard by their words", emptyList<String>(), wrong)
    }
}
