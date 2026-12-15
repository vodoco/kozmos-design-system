package com.kozmos.components.calendar

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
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
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test
import java.time.LocalDate
import java.util.Locale

/**
 * React's Calendar stories, drawn by Compose's Material pickers in Kozmos's
 * tokens: one month with 25 May 2026 chosen, in each theme; a range, 21 to
 * 25 May; bounds; unavailable weekends; disabled; read only; German; and
 * Arabic right to left at 1.5 times the text size. May 2026 is drawn
 * whatever today is, so a golden never moves with the date (today is in no
 * month drawn here).
 */
class KozmosCalendarPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    private val may = { day: Int -> LocalDate.of(2026, 5, day) }

    @Test fun oneMonthInLightMode() = snapshotIn(dark = false) {
        KozmosCalendar(value = may(25), onValueChange = {})
    }

    @Test fun oneMonthInDarkMode() = snapshotIn(dark = true) {
        KozmosCalendar(value = may(25), onValueChange = {})
    }

    @Test fun aRange() = snapshotIn(dark = false) {
        KozmosCalendar(value = KozmosDateRangeValue(may(21), may(25)), onValueChange = {})
    }

    // One calendar to a picture: a month needs the most of a phone's height.

    @Test fun bounds() = snapshotIn(dark = false) {
        KozmosCalendar(value = may(25), onValueChange = {}, min = may(18), max = LocalDate.of(2026, 6, 12))
    }

    @Test fun unavailableDays() = snapshotIn(dark = false) {
        KozmosCalendar(value = may(25), onValueChange = {}, isDateUnavailable = { it.dayOfWeek.value >= 6 })
    }

    @Test fun disabled() = snapshotIn(dark = false) {
        KozmosCalendar(value = may(25), onValueChange = {}, disabled = true)
    }

    @Test fun readOnly() = snapshotIn(dark = false) {
        KozmosCalendar(value = may(25), onValueChange = {}, readOnly = true)
    }

    @Test fun inGerman() = snapshotIn(dark = false) {
        KozmosCalendar(value = may(25), onValueChange = {}, locale = Locale.GERMANY)
    }

    @Test fun arabicRightToLeftAtOneAndAHalfTimesTheTextSize() =
        snapshotIn(dark = false, rtl = true, fontScale = 1.5f) {
            KozmosCalendar(value = may(25), onValueChange = {}, locale = Locale.forLanguageTag("ar-EG"))
        }

    private fun snapshotIn(
        dark: Boolean,
        rtl: Boolean = false,
        fontScale: Float = 1f,
        content: @Composable () -> Unit
    ) {
        paparazzi.snapshot {
            val device = LocalDensity.current
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(device.density, fontScale)
            ) {
                KozmosMaterialTheme {
                    Column(
                        modifier = Modifier
                            .background(KozmosThemeTokens.semanticsSurface0)
                            .padding(12.dp)
                    ) {
                        content()
                    }
                }
            }
        }
    }
}
