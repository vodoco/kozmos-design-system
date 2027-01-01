package com.kozmos.components.mapheaderscrim

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.heading.KozmosHeading
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.locationpin.kozmosLocationPinAt
import com.kozmos.components.snapshotPart
import com.kozmos.components.surface.LocalKozmosGlassIsWhole
import com.kozmos.components.text.KozmosText
import com.kozmos.components.text.KozmosTextStyle
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Rule
import org.junit.Test

/** React's MapHeaderScrim stories: the blur under a header's words, and the fade it is with transparency reduced. */
class KozmosMapHeaderScrimPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Test fun theBlurInLightMode() = paparazzi.snapshotPart { OnTheMap() }

    @Test fun theBlurInDarkMode() = paparazzi.snapshotPart(dark = true) { OnTheMap() }

    @Test fun rightToLeftAtTwiceTheTextSize() = paparazzi.snapshotPart(rtl = true, fontScale = 2f) { OnTheMap("المبنى الشمالي · الطابق 1", "التركيب") }

    @Test fun withTransparencyReduced() = paparazzi.snapshotPart {
        CompositionLocalProvider(LocalKozmosGlassIsWhole provides true) { OnTheMap() }
    }

    @Composable private fun OnTheMap(place: String = "North building · Level 1", title: String = "Installation") = Box(Modifier.fillMaxWidth().height(360.dp)) {
        KozmosMapHeaderScrim {
            Box(Modifier.fillMaxWidth().height(360.dp).background(KozmosThemeTokens.primitivesColorsBackground200)) {
                for (i in 0 until 15) {
                    val fill = if (i % 4 == 1) KozmosThemeTokens.semanticsEmotionThemedSurface else KozmosThemeTokens.primitivesColorsBackground0
                    Box(Modifier.offset((12 + i % 3 * 116).dp, (12 + i / 3 * 84).dp).size(104.dp, 72.dp).background(fill))
                }
                for ((i, at) in listOf(86 to 74, 220 to 52, 158 to 250).withIndex()) {
                    KozmosLocationPin(
                        number = i + 1, label = "Beacon ${i + 1}",
                        modifier = Modifier.kozmosLocationPinAt { IntOffset(at.first.dp.roundToPx(), at.second.dp.roundToPx()) }
                    )
                }
            }
        }
        Column(Modifier.padding(16.dp), Arrangement.spacedBy(4.dp)) {
            KozmosText(place, style = KozmosTextStyle.Subheadline)
            KozmosHeading(title, level = KozmosHeadingLevel.H3)
        }
    }
}
