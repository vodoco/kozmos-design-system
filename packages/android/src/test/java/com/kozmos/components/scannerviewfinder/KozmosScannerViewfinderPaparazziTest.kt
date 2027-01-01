package com.kozmos.components.scannerviewfinder

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.snapshotPart
import org.junit.Rule
import org.junit.Test

/** React's ScannerViewfinder stories in a small phone's window: over a wall, when a code is read, and before there is a picture. */
class KozmosScannerViewfinderPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Test fun overAWallInLightMode() = paparazzi.snapshotPart { Scanner() }

    @Test fun aCodeIsReadInDarkMode() = paparazzi.snapshotPart(dark = true) { Scanner(hint = "Code found.", detected = true) }

    @Test fun rightToLeft() = paparazzi.snapshotPart(rtl = true) { Scanner("امسح رمزًا", "وجّه الكاميرا إلى الرمز على الحائط.", "أدخل رمزًا بدلاً من ذلك") }

    @Test fun atTwiceTheTextSize() = paparazzi.snapshotPart(fontScale = 2f) { Scanner() }

    @Test fun beforeThereIsAPicture() = paparazzi.snapshotPart { Scanner(feed = {}) }

    @Composable private fun Scanner(
        title: String = "Scan a code", hint: String = "Point the camera at the code on the wall.", action: String = "Enter a code instead",
        detected: Boolean = false, feed: @Composable () -> Unit = { Wall() }
    ) = Box(Modifier.fillMaxWidth().height(500.dp)) {
        KozmosScannerViewfinder(
            title = title, closeLabel = "Close the scanner", onClose = {}, hint = hint, detected = detected,
            action = { KozmosButton({}, variant = KozmosButtonVariant.Link) { Text(action) } }, feed = feed
        )
    }
}
