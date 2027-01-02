package com.kozmos.components.aicompanionpanel

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.adaptivemapshell.KozmosMapPanelDetent
import com.kozmos.components.adaptivemapshell.KozmosMapPanelPresentation
import com.kozmos.components.aiinputbar.KozmosAIInputBar
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.aimessagelist.KozmosAIMessageList
import com.kozmos.components.notice.KozmosNotice
import com.kozmos.components.notice.KozmosNoticeTone
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.usermessage.KozmosUserMessage
import com.kozmos.contracts.KozmosAIMessageStatus
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * React's AICompanionPanel stories, drawn by Compose: the conversation with a
 * close, with the Story 14 banner, and with no close (Story 18), in each
 * theme; right to left at twice the text size; and in AdaptiveMapShell's
 * panel, which it fills, beside the map on a tablet and in a phone's sheet.
 */
class KozmosAICompanionPanelPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Composable private fun Conversation(closable: Boolean = true, banner: Boolean = false) {
        KozmosAICompanionPanel(
            onClose = if (closable) ({}) else null,
            banner = if (banner) ({ KozmosNotice("Answers can be wrong. Check opening hours with the shop.", tone = KozmosNoticeTone.Info) }) else null
        ) {
            KozmosAIMessageList {
                KozmosUserMessage("Where's the nearest pharmacy?")
                KozmosAIMessage("Boots, on Level 1, about 2 minutes' walk.")
                KozmosUserMessage("Is it open now?")
                KozmosAIMessage(activity = "Looking through this building", status = KozmosAIMessageStatus.Streaming)
            }
            KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, onVoiceStart = {})
        }
    }

    @Test fun lightMode() = snapshotIn(dark = false) { Conversation() }

    @Test fun darkMode() = snapshotIn(dark = true) { Conversation() }

    @Test fun withABannerInLightMode() = snapshotIn(dark = false) { Conversation(banner = true) }

    @Test fun withABannerInDarkMode() = snapshotIn(dark = true) { Conversation(banner = true) }

    @Test fun withNoClose() = snapshotIn(dark = false) { Conversation(closable = false) }

    @Test fun rightToLeftAtTwiceTheTextSize() = snapshotIn(dark = false, rtl = true, fontScale = 2f) {
        KozmosAICompanionPanel(title = "المساعد", onClose = {}, closeLabel = "إغلاق المساعد") {
            KozmosAIMessageList(label = "المحادثة") {
                KozmosUserMessage("أين أقرب صيدلية؟", speakerLabel = "قلت")
                KozmosAIMessage("صيدلية بوتس في الطابق الأول.", speakerLabel = "قال المساعد")
            }
            KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, placeholder = "اسأل أي شيء", onVoiceStart = {})
        }
    }

    @Test fun fillingTheShellsSidePanel() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C)
        shell(KozmosMapPanelDetent.Medium, KozmosMapPanelPresentation.Side)
    }

    @Test fun fillingTheShellsSheet() = shell(KozmosMapPanelDetent.Medium)

    private fun shell(detent: KozmosMapPanelDetent, presentation: KozmosMapPanelPresentation = KozmosMapPanelPresentation.Auto) {
        paparazzi.snapshot {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides false) {
                KozmosMaterialTheme {
                    KozmosAdaptiveMapShell(
                        map = { Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground100)) },
                        panel = { Conversation() },
                        panelDetent = detent,
                        panelPresentation = presentation
                    )
                }
            }
        }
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
                    Box(Modifier.width(400.dp).height(720.dp).background(KozmosThemeTokens.primitivesColorsBackground100)) { content() }
                }
            }
        }
    }
}
