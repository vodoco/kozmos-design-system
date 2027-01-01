package com.kozmos.components.completionburst

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.heading.KozmosHeading
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.snapshotPart
import org.junit.Rule
import org.junit.Test

/** React's CompletionBurst stories, where the sparks land: with an app's words, and with its icon. */
class KozmosCompletionBurstPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Test fun inLightMode() = paparazzi.snapshotPart { Done("All 24 beacons installed") }

    @Test fun inDarkMode() = paparazzi.snapshotPart(dark = true) { Done("All 24 beacons installed") }

    @Test fun withAnIconOfTheApps() = paparazzi.snapshotPart { Done("Signed off") { KozmosIcon("lock-01") } }

    @Test fun rightToLeftAtTwiceTheTextSize() = paparazzi.snapshotPart(rtl = true, fontScale = 2f) { Done("تم تركيب جميع الأجهزة") }

    @Composable private fun Done(words: String, icon: (@Composable () -> Unit)? = null) = Column(
        Modifier.fillMaxWidth().padding(16.dp), Arrangement.spacedBy(12.dp), Alignment.CenterHorizontally
    ) {
        KozmosCompletionBurst(icon = icon)
        KozmosHeading(words, level = KozmosHeadingLevel.H3)
    }
}
