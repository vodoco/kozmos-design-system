package com.kozmos.components.tourstep

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * React's TourStep stories, drawn by Compose over a screen: a step under its
 * target with Back and Next, Next waiting on a warning, the welcome card in
 * the middle with the dismiss link, a coachmark, the card beside an anchor
 * apart from what is lit, each in light and dark, and right to left at twice
 * the text size. Drawn inline over the screen, not in a popup, so Paparazzi
 * draws the dim, the cut-out, its ring and the arrow with the card.
 */
class KozmosTourStepPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Test fun aStepUnderItsTargetInLightMode() = snapshotIn(dark = false) { layers, _ -> Step(layers) }

    @Test fun aStepUnderItsTargetInDarkMode() = snapshotIn(dark = true) { layers, _ -> Step(layers) }

    @Test fun nextWaitsOnAWarning() = snapshotIn(dark = false) { _, search ->
        KozmosTourStep(
            title = "Find a place", target = search, align = KozmosTourStepAlign.End,
            tourLabel = "Map tour", step = 3, stepCount = 5,
            instruction = "Search needs a connection.", instructionTone = KozmosTourStepInstructionTone.Warning,
            onBack = {}, onNext = {}, nextDisabled = true, onClose = {}
        )
    }

    @Test fun theWelcomeCardInTheMiddle() = snapshotIn(dark = false) { _, _ ->
        KozmosTourStep(
            title = "Welcome to the map", tourLabel = "Map tour", step = 1, stepCount = 5,
            body = "A short tour of what the map can do.", onNext = {}, onSecondary = {}, onDismiss = {}, onClose = {}
        )
    }

    @Test fun aCoachmark() = snapshotIn(dark = false) { layers, _ ->
        KozmosTourStep(
            title = "New: map layers", target = layers, align = KozmosTourStepAlign.Start,
            body = "Turn the heat map on here.", onClose = {}
        )
    }

    @Test fun theCardBesideAnAnchorApartFromWhatIsLit() = snapshotIn(dark = false) { layers, search ->
        KozmosTourStep(
            title = "Change what the map shows", target = layers, anchor = search, align = KozmosTourStepAlign.End,
            tourLabel = "Map tour", step = 2, stepCount = 5, onBack = {}, onNext = {}, onClose = {}
        )
    }

    @Test fun rightToLeftAtTwiceTheTextSize() = snapshotIn(dark = false, rtl = true, fontScale = 2f) { layers, _ ->
        KozmosTourStep(
            title = "غيّر ما تعرضه الخريطة", target = layers, align = KozmosTourStepAlign.Start,
            tourLabel = "جولة الخريطة", step = 2, stepCount = 5,
            positionLabel = { step, count -> "$step من $count" },
            body = "تعرض الطبقات التسميات والمسارات.",
            onBack = {}, onNext = {}, onClose = {}, backLabel = "رجوع", nextLabel = "التالي", closeLabel = "إغلاق"
        )
    }

    @Composable private fun Step(layers: KozmosTourTarget) {
        KozmosTourStep(
            title = "Change what the map shows", target = layers, align = KozmosTourStepAlign.Start,
            tourLabel = "Map tour", step = 2, stepCount = 5,
            body = "Layers turns the map's labels, routes and heat on and off.",
            instruction = "Tap Layers to open it.", onBack = {}, onNext = {}, onClose = {}
        )
    }

    private fun snapshotIn(
        dark: Boolean,
        rtl: Boolean = false,
        fontScale: Float = 1f,
        step: @Composable (layers: KozmosTourTarget, search: KozmosTourTarget) -> Unit
    ) {
        paparazzi.snapshot {
            val density = LocalDensity.current
            CompositionLocalProvider(
                // Drawn arrived: Paparazzi draws one frame, and the card's
                // arrival would be at its start in it.
                LocalKozmosAnimatorScale provides 0f,
                LocalKozmosUseDarkTokens provides dark,
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(density.density, fontScale)
            ) {
                KozmosMaterialTheme {
                    val layers = rememberKozmosTourTarget()
                    val search = rememberKozmosTourTarget()
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.semanticsSurface0)) {
                        Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                KozmosButton(onClick = {}, variant = KozmosButtonVariant.Outline, modifier = Modifier.kozmosTourTarget(layers)) {
                                    Text("Layers")
                                }
                                KozmosButton(onClick = {}, variant = KozmosButtonVariant.Outline, modifier = Modifier.kozmosTourTarget(search)) {
                                    Text("Search")
                                }
                            }
                            Text("Floor plan", color = KozmosThemeTokens.primitivesColorsForeground100)
                        }
                        step(layers, search)
                    }
                }
            }
        }
    }
}
