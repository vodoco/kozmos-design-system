package com.kozmos.components.aimessage

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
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
import com.kozmos.components.actioncard.KozmosActionCard
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosAIMessageStatus
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * React's AIMessage stories, drawn by Compose: complete, streaming before
 * and after its first words, timed out with and without words, the
 * product's control beside it and an action card under it, in each theme; a
 * long answer; what it is doing, plain with the system's animations off and
 * with the light half way over it; and right to left at twice the text size.
 */
class KozmosAIMessagePaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    private val long = "Boots is on Level 1, past the food court on the left, next to the lifts by the north entrance. " +
        "It opens at 8 and closes at 22, every day but Sunday, when it opens at 10. There is a step-free route from " +
        "every entrance; the one from the car park takes about four minutes."

    @Composable private fun States() {
        KozmosAIMessage("Boots, on Level 1, about 2 minutes' walk.")
        KozmosAIMessage(status = KozmosAIMessageStatus.Streaming)
        KozmosAIMessage(activity = "Looking through this building", status = KozmosAIMessageStatus.Streaming)
        KozmosAIMessage(status = KozmosAIMessageStatus.TimedOut)
        KozmosAIMessage("Boots is on", status = KozmosAIMessageStatus.TimedOut)
        KozmosAIMessage(
            "Boots, on Level 1, about 2 minutes' walk. It opens at 8.",
            trailing = { KozmosIconButton(KozmosPointrIcons.VolumeMax, onClick = {}, contentDescription = "Read aloud", variant = KozmosIconButtonVariant.Ghost) }
        )
        KozmosAIMessage("I found 2 pharmacies near you.", actionCard = {
            KozmosActionCard(title = "2 results") {
                Text("Boots · Level 1 · 2 min", style = MaterialTheme.typography.bodyMedium)
                Text("Superdrug · Level 2 · 5 min", style = MaterialTheme.typography.bodyMedium)
            }
        })
    }

    @Test fun theStatesInLightMode() = snapshotIn(dark = false) { States() }

    @Test fun theStatesInDarkMode() = snapshotIn(dark = true) { States() }

    @Test fun aLongAnswer() = snapshotIn(dark = false) { KozmosAIMessage(long) }

    @Test fun streamingWithAnimationsOff() = snapshotIn(dark = false) {
        CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f) {
            KozmosAIMessage(activity = "Looking through this building", status = KozmosAIMessageStatus.Streaming)
        }
    }

    @Test fun theLightHalfWayInLightMode() = snapshotIn(dark = false) { KozmosActivityWords("Looking through this building", at = 0.5f) }

    @Test fun theLightHalfWayInDarkMode() = snapshotIn(dark = true) { KozmosActivityWords("Looking through this building", at = 0.5f) }

    @Test fun rightToLeftAtTwiceTheTextSize() = snapshotIn(dark = false, rtl = true, fontScale = 2f) {
        KozmosAIMessage("صيدلية بوتس في الطابق الأول، على بعد دقيقتين سيرًا.", speakerLabel = "قال المساعد")
        KozmosAIMessage(activity = "أبحث في هذا المبنى", status = KozmosAIMessageStatus.Streaming, streamingLabel = "المساعد يرد", speakerLabel = "قال المساعد")
    }

    private fun snapshotIn(dark: Boolean, rtl: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit) {
        paparazzi.snapshot {
            val device = LocalDensity.current
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(device.density, fontScale)
            ) {
                KozmosMaterialTheme {
                    // The ink a product's surface gives its own text, as
                    // AICompanionPanel does: the card's rows are the product's
                    // Material Text, which would else draw Material's default
                    // black, unread on the dark theme's fill.
                    CompositionLocalProvider(LocalContentColor provides KozmosThemeTokens.primitivesColorsForeground0) {
                        // The thread's muted fill, so the bubble's card fill and edge show.
                        Column(
                            modifier = Modifier.width(400.dp).background(KozmosThemeTokens.primitivesColorsBackground100).padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(16.dp)
                        ) { content() }
                    }
                }
            }
        }
    }
}
