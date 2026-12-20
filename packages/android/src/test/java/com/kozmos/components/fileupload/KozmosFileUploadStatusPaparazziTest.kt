package com.kozmos.components.fileupload

import android.net.Uri
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.core.app.ActivityOptionsCompat
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * React's FileUpload `status` (GAP-376), the cases SwiftUI's
 * KozmosFileUploadStatusSnapshotTests draws: the drop area and the button
 * form, labelled and with a message, in each status, light and dark. The
 * drop area and the button are edged in the status's colour, danger/600,
 * alert/800 or success/800, and the label and the message are its text role
 * (decision 255); and the files held under each, in error. On the page's
 * surface: Paparazzi's own window is dark.
 */
class KozmosFileUploadStatusPaparazziTest {
    @get:Rule
    val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_5.copy(screenHeight = 2600),
        maxPercentDifference = 0.0
    )

    private val noPicker = object : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {}
        }
    }

    @Composable
    private fun Statuses(variant: KozmosFileUploadVariant) {
        Column(
            modifier = Modifier.fillMaxWidth().background(KozmosThemeTokens.semanticsSurface0).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(20.dp)
        ) {
            for (status in KozmosInputStatus.entries) {
                KozmosFileUpload(
                    browseLabel = if (variant == KozmosFileUploadVariant.Button) "Add logo" else null,
                    variant = variant,
                    label = "Client logo",
                    helperText = "PNG or SVG, up to 2 MB.",
                    status = status
                ) {}
            }
        }
    }

    private fun snapshot(variant: KozmosFileUploadVariant, dark: Boolean) {
        paparazzi.snapshot(name = "${variant.name.lowercase()}-${if (dark) "dark" else "light"}") {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark, LocalActivityResultRegistryOwner provides noPicker) {
                KozmosMaterialTheme { Statuses(variant) }
            }
        }
    }

    @Test fun theDropAreaInEachStatus() {
        snapshot(KozmosFileUploadVariant.Dropzone, dark = false)
        snapshot(KozmosFileUploadVariant.Dropzone, dark = true)
    }

    @Test fun theButtonInEachStatus() {
        snapshot(KozmosFileUploadVariant.Button, dark = false)
        snapshot(KozmosFileUploadVariant.Button, dark = true)
    }

    /**
     * Files held under the drop area and the button, in error, as SwiftUI's
     * `testTheFilesHeldUnderTheDropAreaAndTheButton` draws them: the drop
     * area and the button stay, edged in danger/600, with the files listed
     * 12 under them, 8 apart, each React's row (`FILE_UPLOAD_ITEM_CLASS`):
     * edged in the container border on the card, its icon, its name, its
     * size and its remove button; the words under the list.
     */
    @Test fun theFilesHeldUnderTheDropAreaAndTheButton() {
        val plan = KozmosFileUploadHeldFile(Uri.parse("content://com.example.documents/document/2"), "Grundriss Ebene 2.pdf", 1_536_000L)
        val site = KozmosFileUploadHeldFile(Uri.parse("content://com.example.documents/document/1"), "Lageplan.pdf", 2048L)
        for (dark in listOf(false, true)) {
            paparazzi.snapshot(name = "held-${if (dark) "dark" else "light"}") {
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark, LocalActivityResultRegistryOwner provides noPicker) {
                    KozmosMaterialTheme {
                        Column(
                            modifier = Modifier.fillMaxWidth().background(KozmosThemeTokens.semanticsSurface0).padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(20.dp)
                        ) {
                            CompositionLocalProvider(LocalKozmosFileUploadHeldAtStart provides listOf(plan, site)) {
                                KozmosFileUpload(multiple = true, label = "Floor plans", errorMessage = "Upload the signed plans.") {}
                            }
                            CompositionLocalProvider(LocalKozmosFileUploadHeldAtStart provides listOf(plan)) {
                                KozmosFileUpload(
                                    variant = KozmosFileUploadVariant.Button,
                                    label = "Signed plan",
                                    errorMessage = "Upload the signed plan."
                                ) {}
                            }
                        }
                    }
                }
            }
        }
    }
}
