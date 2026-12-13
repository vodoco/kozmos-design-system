package com.kozmos.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.poidetailpanel.KozmosPOIActionState
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poiresultcard.KozmosPOIResultCard
import com.kozmos.components.poiresultcard.KozmosPOIResultPresentationStyle
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosPOIAction
import com.kozmos.contracts.KozmosPOIAvailability
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A place's status words in the emotions' text roles, as React draws them
 * (the status colour audit of 13 Dec 2026, items 4 and 5): POIDetailPanel's
 * "Open" is `text-success-text`, its error message `text-destructive-text`,
 * and POIResultCard's opening hours are the success and alert roles in its
 * legacy presentation as in the SDK's. They were Button fills, success and
 * alert 800, and raw danger 600, which as words read under 4.5:1 on
 * background 100.
 */
class KozmosPOIStatusWordsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun count(dark: Boolean, role: @Composable () -> Color, content: @Composable () -> Unit): Int {
        var ink = 0
        val drawn = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    ink = role().toArgb()
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                        Box(Modifier.padding(16.dp).width(328.dp)) { content() }
                    }
                }
            }
        }
        var n = 0
        for (y in 0 until drawn.height) for (x in 0 until drawn.width) if (DrawnPixels.matches(drawn.argb(x, y), ink, 10)) n++
        return n
    }

    @Test fun thePanelsOpenAndItsErrorMessageAreTheTextRoles() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            val open = count(dark, { KozmosThemeTokens.semanticsEmotionSuccessText }) {
                KozmosPOIDetailPanel(
                    poi = KozmosPOIPresentation(
                        id = "cafe", name = "Harbour Coffee", floorLabel = "Level 2",
                        availability = KozmosPOIAvailability.Open, availabilityLabel = "Open now"
                    ),
                    actionLabels = emptyMap(),
                    onAction = { _, _ -> },
                    onClose = {}
                )
            }
            if (open <= 10) wrong += "\"Open\", $theme: $open pixels of the success text role"
            val failed = count(dark, { KozmosThemeTokens.semanticsEmotionDangerText }) {
                KozmosPOIDetailPanel(
                    poi = KozmosPOIPresentation(id = "cafe", name = "Harbour Coffee", floorLabel = "Level 2", actions = listOf(KozmosPOIAction.Navigate)),
                    actionLabels = mapOf(KozmosPOIAction.Navigate to "Go"),
                    onAction = { _, _ -> },
                    actionStates = mapOf(
                        KozmosPOIAction.Navigate to KozmosPOIActionState(
                            message = "We couldn't find your location indoors.",
                            messageTone = KozmosPOIActionState.MessageTone.Error
                        )
                    ),
                    onClose = {}
                )
            }
            if (failed <= 10) wrong += "the error message, $theme: $failed pixels of the danger text role"
        }
        assertEquals("POIDetailPanel's status words not in their text roles", emptyList<String>(), wrong)
    }

    @Test fun theCardsOpeningHoursAreTheTextRolesInEveryPresentation() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            for (style in KozmosPOIResultPresentationStyle.values()) {
                for ((availability, label, role) in listOf<Triple<KozmosPOIAvailability, String, @Composable () -> Color>>(
                    Triple(KozmosPOIAvailability.Open, "Open now") { KozmosThemeTokens.semanticsEmotionSuccessText },
                    Triple(KozmosPOIAvailability.ClosingSoon, "Closing soon") { KozmosThemeTokens.semanticsEmotionAlertText }
                )) {
                    val inked = count(dark, role) {
                        KozmosPOIResultCard(
                            presentationStyle = style,
                            poi = KozmosPOIPresentation(
                                id = "cafe", name = "Harbour Coffee", floorLabel = "Level 2",
                                availability = availability, availabilityLabel = label
                            ),
                            result = KozmosPOIResultPresentation(poiId = "cafe", resultIndex = 1),
                            onSelect = {}
                        )
                    }
                    if (inked <= 10) wrong += "$label, $style, $theme: $inked pixels of its text role"
                }
            }
        }
        assertEquals("POIResultCard's opening hours not in their text roles", emptyList<String>(), wrong)
    }
}
