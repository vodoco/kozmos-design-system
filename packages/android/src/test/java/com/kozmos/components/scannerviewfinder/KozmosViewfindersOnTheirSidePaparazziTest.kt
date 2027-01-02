package com.kozmos.components.scannerviewfinder

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.android.resources.ScreenOrientation
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.cameraviewfinder.KozmosCameraViewfinder
import com.kozmos.components.snapshotPart
import org.junit.Rule
import org.junit.Test

/** The two viewfinders on a phone on its side, 740 by 360 (GAP-655): the square keeps its size, with the card beside it. */
class KozmosViewfindersOnTheirSidePaparazziTest {
    @get:Rule val paparazzi = Paparazzi(
        deviceConfig = SMALL_PHONE.copy(screenWidth = 720, screenHeight = 1480, orientation = ScreenOrientation.LANDSCAPE),
        maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
    )

    @Test fun aScanner() = paparazzi.snapshotPart {
        Box(Modifier.fillMaxWidth().height(360.dp)) {
            KozmosScannerViewfinder(
                title = "Scan a code", closeLabel = "Close the scanner", onClose = {}, hint = "Point the camera at the code on the wall.",
                action = { KozmosButton({}, variant = KozmosButtonVariant.Link) { Text("Enter a code instead") } }, feed = { Wall() }
            )
        }
    }

    @Test fun aCameraRightToLeftInDarkMode() = paparazzi.snapshotPart(dark = true, rtl = true) {
        Box(Modifier.fillMaxWidth().height(360.dp)) {
            KozmosCameraViewfinder(
                title = "صورة الجهاز", closeLabel = "Close the camera", onClose = {}, hint = "ضع الجهاز داخل المربع بحيث يظهر الملصق.",
                shutterLabel = "التقط الصورة", onShutter = {}
            ) { Wall() }
        }
    }

    @Test fun aCamera() = paparazzi.snapshotPart {
        Box(Modifier.fillMaxWidth().height(360.dp)) {
            KozmosCameraViewfinder(
                title = "Photo of the beacon", closeLabel = "Close the camera", onClose = {}, hint = "Fit the whole beacon in the square.",
                shutterLabel = "Take the photo", onShutter = {}
            ) { Wall() }
        }
    }
}
