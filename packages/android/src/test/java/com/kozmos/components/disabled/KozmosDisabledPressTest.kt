package com.kozmos.components.disabled

import android.net.Uri
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.core.app.ActivityOptionsCompat
import com.kozmos.components.Press
import com.kozmos.components.fileupload.KozmosFileUpload
import com.kozmos.components.fileupload.KozmosFileUploadHeldFile
import com.kozmos.components.fileupload.KozmosFileUploadPreview
import com.kozmos.components.fileupload.KozmosFileUploadVariant
import com.kozmos.components.fileupload.LocalKozmosFileUploadHeldAtStart
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.tabs.KozmosTabsList
import com.kozmos.components.tabs.KozmosTabsTrigger
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.togglebutton.KozmosToggleButton
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A toggle, a tab and a file field that are not enabled (GAP-465, GAP-459,
 * GAP-425) take no press, a finger's or TalkBack's, and TalkBack is told they
 * are disabled. Each took no `enabled` at all. Enabled, each takes both, so
 * what is seen here is seen to be `enabled`'s doing.
 */
class KozmosDisabledPressTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var taken = 0

    /** A picker that is only counted. */
    private val picker = object : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {
                taken++
            }
        }
    }

    private val plan = KozmosFileUploadHeldFile(Uri.parse("content://a"), "plan.pdf", 1_024)

    /** Each part, by the words of the control pressed in it. */
    private val parts: List<Triple<String, String, @Composable (enabled: Boolean) -> Unit>> = listOf(
        Triple("a toggle", "Labels") { KozmosToggleButton(false, { taken++ }, label = "Labels", enabled = it) },
        Triple("a mixed toggle", "Labels") { KozmosToggleButton(false, { taken++ }, label = "Labels", mixed = true, enabled = it) },
        Triple("a tab", "Map") { enabled ->
            KozmosTabsList { listOf("List", "Map").forEach { KozmosTabsTrigger(it, it, "List", { taken++ }, enabled = enabled) } }
        },
        Triple("a drop area", "Tap to upload file") { KozmosFileUpload(enabled = it) {} },
        Triple("a file button", "Choose file") { KozmosFileUpload(variant = KozmosFileUploadVariant.Button, enabled = it) {} },
        Triple("a held file's remove button", "Remove file: plan.pdf") { enabled ->
            CompositionLocalProvider(LocalKozmosFileUploadHeldAtStart provides listOf(plan)) {
                KozmosFileUpload(onFileRemoved = { taken++ }, enabled = enabled) {}
            }
        },
        Triple("a preview's Change", "Change") { enabled ->
            CompositionLocalProvider(LocalKozmosFileUploadHeldAtStart provides listOf(plan)) {
                KozmosFileUpload(preview = KozmosFileUploadPreview.Image, enabled = enabled) {}
            }
        }
    )

    /** For each part, whether TalkBack is told it is enabled, and how many of a finger's and a click's presses it took. */
    private fun pressed(enabled: Boolean): Map<String, Pair<Boolean, Int>> = parts.associate { (name, words, part) ->
        taken = 0
        var said = !enabled
        paparazzi.live(content = {
            CompositionLocalProvider(LocalActivityResultRegistryOwner provides picker) { KozmosMaterialTheme { part(enabled) } }
        }) {
            frames(3)
            fun control() = read().merged.single { it.description == words || words in it.texts }
            said = control().enabled
            press(control().bounds.center, Press.Finger)
            // A file's remove button goes with its file.
            if (taken == 0) control().click?.invoke()
            frames(3)
        }
        name to (said to taken)
    }

    @Test fun enabledEachTakesAPress() = assertEquals(parts.associate { it.first to (true to 1) }, pressed(enabled = true))

    @Test fun disabledNoneTakesAPressAndEachSaysSo() = assertEquals(parts.associate { it.first to (false to 0) }, pressed(enabled = false))

    /** Back to mixed is an edit too: once turned on, a disabled toggle does not offer it. */
    @Test fun aDisabledToggleOffersNoReset() {
        for (enabled in listOf(true, false)) {
            paparazzi.live(content = {
                KozmosMaterialTheme { KozmosToggleButton(true, {}, label = "Labels", onResetMixed = {}, enabled = enabled) }
            }) {
                frames(3)
                assertEquals("enabled $enabled", if (enabled) 2 else 1, read().merged.count { it.click != null })
            }
        }
    }
}
