package com.kozmos.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.fieldwrapper.KozmosFieldWrapper
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.slider.KozmosSlider
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * React's `error` on Textarea, Search, Slider, SegmentedControl (GAP-375)
 * and Select (GAP-377), the cases SwiftUI's KozmosFieldErrorSnapshotTests
 * draws: each part labelled, at rest, in error by the flag, and in error with
 * words, light and dark. In error each is edged in danger/600 and its label
 * and its words are the danger text role (decision 255). On the page's
 * surface: Paparazzi's own window is dark.
 */
@OptIn(ExperimentalMaterial3Api::class)
class KozmosFieldErrorPaparazziTest {
    @get:Rule
    val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_5.copy(screenHeight = 2600),
        maxPercentDifference = 0.0
    )

    private enum class Form { Rest, Flag, Words }

    @Composable
    private fun Parts(form: Form) {
        val error = form == Form.Flag
        val words = if (form == Form.Words) "Choose a level." else null
        Column(
            modifier = Modifier.fillMaxWidth().background(KozmosThemeTokens.semanticsSurface0).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(20.dp)
        ) {
            KozmosTextarea(value = "The lift on level 2 was out of order.", onValueChange = {}, label = "Feedback",
                error = error, errorMessage = words)
            KozmosSearch(value = "Gate 12", onValueChange = {}, label = "Destination", error = error, errorMessage = words)
            KozmosSlider(value = 0.6f, onValueChange = {}, label = "Opacity", error = error, errorMessage = words)
            KozmosSegmentedControl(options = listOf("Walk", "Lift"), selectedIndex = 0, onOptionSelected = {}, label = "Route",
                error = error, errorMessage = words)
            // Compose's Select takes its label from a FieldWrapper.
            KozmosFieldWrapper(label = "Floor", error = error || words != null) {
                KozmosSelect(expanded = false, onExpandedChange = {}, trigger = {
                    KozmosSelectTrigger(value = "Level 2", placeholder = "Choose a floor", error = error, errorMessage = words)
                }) {}
            }
        }
    }

    private fun snapshot(form: Form, dark: Boolean) {
        paparazzi.snapshot(name = "${form.name.lowercase()}-${if (dark) "dark" else "light"}") {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme { Parts(form) }
            }
        }
    }

    @Test fun atRest() {
        snapshot(Form.Rest, dark = false)
        snapshot(Form.Rest, dark = true)
    }

    @Test fun inErrorByTheFlag() {
        snapshot(Form.Flag, dark = false)
        snapshot(Form.Flag, dark = true)
    }

    @Test fun inErrorWithWords() {
        snapshot(Form.Words, dark = false)
        snapshot(Form.Words, dark = true)
    }
}
