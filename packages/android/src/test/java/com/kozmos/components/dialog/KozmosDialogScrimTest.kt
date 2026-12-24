package com.kozmos.components.dialog

import android.view.View
import android.view.WindowManager
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.window.DialogWindowProvider
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosColors
import com.kozmos.tokens.KozmosColorsDark
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The page behind a dialog is dimmed by the overlay scrim token, as React's
 * and SwiftUI's dialogs dim it. An Android dialog's window dims by its
 * theme's own amount, 60 % black where the token is 50 %.
 */
class KozmosDialogScrimTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    private fun dimOf(dark: Boolean, dialog: @Composable (@Composable () -> Unit) -> Unit): Float {
        var inside: View? = null
        var dim = -1f
        paparazzi.live(content = {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    dialog {
                        inside = LocalView.current
                        Text("Level 2 holds 48 places.")
                    }
                }
            }
        }) {
            frames(4)
            val view = checkNotNull(inside) { "the dialog drew nothing" }
            val attributes = checkNotNull((view.parent as? DialogWindowProvider)?.window) {
                "the dialog is not in a Dialog's window"
            }.attributes
            assertTrue(
                "the dialog's window dims nothing",
                attributes.flags and WindowManager.LayoutParams.FLAG_DIM_BEHIND != 0
            )
            dim = attributes.dimAmount
        }
        return dim
    }

    @Test
    fun aDialogDimsThePageByTheScrimToken() {
        val light = dimOf(dark = false) { KozmosDialog(onDismissRequest = {}, content = it) }
        assertEquals(KozmosColors.semanticsOverlayScrim.alpha, light, 0.001f)
    }

    @Test
    fun inTheDarkToo() {
        val dark = dimOf(dark = true) { KozmosDialog(onDismissRequest = {}, content = it) }
        assertEquals(KozmosColorsDark.semanticsOverlayScrim.alpha, dark, 0.001f)
    }

    @Test
    fun aFullDialogDoesToo() {
        val full = dimOf(dark = false) {
            KozmosDialog(onDismissRequest = {}, size = KozmosDialogSize.Full, content = it)
        }
        assertEquals(KozmosColors.semanticsOverlayScrim.alpha, full, 0.001f)
    }

    @Test
    fun aDialogWithATitleAndActionsDoesToo() {
        val titled = dimOf(dark = false) {
            KozmosDialog(
                onDismissRequest = {},
                title = "Delete this level?",
                primaryActionText = "Delete level",
                media = KozmosDialogMedia(label = null) { it() }
            )
        }
        assertEquals(KozmosColors.semanticsOverlayScrim.alpha, titled, 0.001f)
    }
}
