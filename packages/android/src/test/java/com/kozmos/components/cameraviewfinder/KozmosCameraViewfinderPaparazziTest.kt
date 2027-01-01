package com.kozmos.components.cameraviewfinder

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.scannerviewfinder.Wall
import com.kozmos.components.snapshotPart
import org.junit.Rule
import org.junit.Test

/** React's CameraViewfinder stories in a small phone's window: over a wall, and while the app takes the picture. */
class KozmosCameraViewfinderPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Test fun overAWallInLightMode() = paparazzi.snapshotPart { Camera() }

    @Test fun busyInDarkMode() = paparazzi.snapshotPart(dark = true) { Camera(shutter = "Taking the photo", busy = true) }

    @Test fun rightToLeft() = paparazzi.snapshotPart(rtl = true) { Camera("صورة الجهاز", "ضع الجهاز داخل المربع بحيث يظهر الملصق.", "التقط الصورة") }

    @Test fun atTwiceTheTextSize() = paparazzi.snapshotPart(fontScale = 2f) { Camera() }

    @Composable private fun Camera(
        title: String = "Photo of the beacon", hint: String = "Frame the beacon with its label in view.", shutter: String = "Take the photo", busy: Boolean = false
    ) = Box(Modifier.fillMaxWidth().height(500.dp)) {
        KozmosCameraViewfinder(title = title, closeLabel = "Close the camera", onClose = {}, hint = hint, shutterLabel = shutter, onShutter = {}, busy = busy) { Wall() }
    }
}
