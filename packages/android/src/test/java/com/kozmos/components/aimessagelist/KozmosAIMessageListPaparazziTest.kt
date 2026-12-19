package com.kozmos.components.aimessagelist

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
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
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.usermessage.KozmosUserMessage
import com.kozmos.contracts.KozmosAIMessageStatus
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * React's AIMessageList stories, drawn by Compose: a conversation of four
 * turns, the last streaming, 16 in and 16 apart, in each theme, and right
 * to left at twice the text size. A snapshot is the first frame, before the
 * thread scrolls to its latest turn, so it is drawn from the top, and before
 * its jump control can show. That control (decision 261) is drawn on its
 * own: plain, and with its dot, in each theme and right to left at twice the
 * text size.
 */
class KozmosAIMessageListPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Composable private fun Conversation() {
        KozmosAIMessageList {
            KozmosAIMessage("Hello! Ask me anything about this building.")
            KozmosUserMessage("Where's the nearest pharmacy?")
            KozmosAIMessage("Boots, on Level 1, about 2 minutes' walk.")
            KozmosUserMessage("Is it open now?")
            KozmosAIMessage("It opens", status = KozmosAIMessageStatus.Streaming)
        }
    }

    @Test fun lightMode() = snapshotIn(dark = false) { Conversation() }

    @Test fun darkMode() = snapshotIn(dark = true) { Conversation() }

    @Test fun rightToLeftAtTwiceTheTextSize() = snapshotIn(dark = false, rtl = true, fontScale = 2f) {
        KozmosAIMessageList(label = "المحادثة") {
            KozmosUserMessage("أين أقرب صيدلية؟", speakerLabel = "قلت")
            KozmosAIMessage("صيدلية بوتس في الطابق الأول.", speakerLabel = "قال المساعد")
        }
    }

    @Composable private fun JumpControls() {
        Row(Modifier.padding(24.dp), horizontalArrangement = Arrangement.spacedBy(24.dp)) {
            KozmosThreadJumpControl(label = "Jump to latest", news = null, onClick = {})
            KozmosThreadJumpControl(label = "Jump to latest", news = "New messages below", onClick = {})
        }
    }

    @Test fun jumpToLatestLightMode() = snapshotIn(dark = false) { JumpControls() }

    @Test fun jumpToLatestDarkMode() = snapshotIn(dark = true) { JumpControls() }

    @Test fun jumpToLatestRightToLeftAtTwiceTheTextSize() = snapshotIn(dark = false, rtl = true, fontScale = 2f) {
        JumpControls()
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
                    Box(Modifier.width(400.dp).height(640.dp).background(KozmosThemeTokens.primitivesColorsBackground0)) { content() }
                }
            }
        }
    }
}
