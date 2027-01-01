package com.kozmos.components.qrcode

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.snapshotPart
import org.junit.Rule
import org.junit.Test

/** React's QRCode stories: three sizes, and the four levels of error correction. */
class KozmosQRCodePaparazziTest {
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Test fun theSizesAndLevelsInLightMode() = paparazzi.snapshotPart { Codes() }

    @Test fun theSizesAndLevelsInDarkMode() = paparazzi.snapshotPart(dark = true) { Codes() }

    @Composable private fun Codes() = Column(Modifier.padding(16.dp), Arrangement.spacedBy(16.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            Code(96)
            Code(132)
        }
        KozmosQRErrorCorrection.entries.chunked(2).forEach { levels ->
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) { levels.forEach { Code(112, it) } }
        }
    }

    @Composable private fun Code(size: Int, level: KozmosQRErrorCorrection = KozmosQRErrorCorrection.Medium) =
        KozmosQRCode("https://example.com/r/4x9k2", "Opens the route on your phone", size = size.dp, errorCorrection = level)
}
