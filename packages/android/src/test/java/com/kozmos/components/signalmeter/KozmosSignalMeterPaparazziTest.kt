package com.kozmos.components.signalmeter

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.snapshotPart
import org.junit.Rule
import org.junit.Test

/** React's SignalMeter stories: strong, fair, weak, and a thing that isn't heard yet. */
class KozmosSignalMeterPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Test fun theTonesInLightMode() = paparazzi.snapshotPart { Tones() }

    @Test fun theTonesInDarkMode() = paparazzi.snapshotPart(dark = true) { Tones() }

    @Test fun rightToLeftAtTwiceTheTextSize() = paparazzi.snapshotPart(rtl = true, fontScale = 2f) {
        Column(Modifier.padding(16.dp), Arrangement.spacedBy(24.dp)) {
            KozmosSignalMeter(
                "قوة الإشارة", 78f, tone = KozmosEmotion.Success, reading = "−58 dBm",
                description = "قوية · على بُعد مترين تقريبًا. يمتلئ الشريط كلما اقتربت."
            )
        }
    }

    @Composable private fun Tones() = Column(Modifier.padding(16.dp), Arrangement.spacedBy(24.dp)) {
        KozmosSignalMeter(
            "Signal of beacon A", 78f, tone = KozmosEmotion.Success, reading = "−58 dBm",
            description = "Strong · about 2 m away. The bar fills as you move closer."
        )
        KozmosSignalMeter("Signal of beacon B", 41f, tone = KozmosEmotion.Alert, reading = "−76 dBm", description = "Fair · about 8 m away")
        KozmosSignalMeter("Signal of beacon C", 12f, tone = KozmosEmotion.Danger, reading = "−92 dBm", description = "Weak · about 20 m away")
        KozmosSignalMeter("Signal of beacon D", 0f, description = "Not heard yet")
    }
}
