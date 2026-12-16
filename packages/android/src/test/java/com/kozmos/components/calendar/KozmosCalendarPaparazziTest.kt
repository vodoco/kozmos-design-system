package com.kozmos.components.calendar

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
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
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.datepicker.KozmosDatePicker
import com.kozmos.components.daterangepicker.KozmosDateRangePicker
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.timepicker.KozmosTimePicker
import com.kozmos.components.timepicker.KozmosTimePickerHourCycle
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test
import java.time.LocalDate
import java.time.LocalTime
import java.util.Locale

/**
 * Kozmos's own calendar (decision 258), drawn as React's Calendar stories
 * draw it: one month with 25 May 2026 chosen, in each theme; a range over
 * two months; bounds, an unavailable day and today; disabled; read only;
 * Egyptian Arabic right to left; twice the text size; and two months
 * stacked where they do not fit. Today is set, so a golden never moves with
 * the date. Until decision 258 these were Material's date pickers.
 *
 * The pickers are drawn held open: Paparazzi draws a Popup's window, which
 * it hosts under the page's.
 */
class KozmosCalendarPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    private val may = { day: Int -> LocalDate.of(2026, 5, day) }
    private val us = Locale.US

    @Test fun oneMonthInLightMode() = snapshotIn(dark = false) {
        KozmosCalendar(value = may(25), onValueChange = {}, locale = us, today = may(22))
    }

    @Test fun oneMonthInDarkMode() = snapshotIn(dark = true) {
        KozmosCalendar(value = may(25), onValueChange = {}, locale = us, today = may(22))
    }

    @Test fun aRangeOverTwoMonths() = snapshotIn(dark = false, tablet = true) {
        KozmosCalendar(
            value = KozmosDateRangeValue(may(27), LocalDate.of(2026, 6, 3)), onValueChange = {},
            months = 2, locale = us, today = may(22)
        )
    }

    @Test fun boundsAnUnavailableDayAndToday() = snapshotIn(dark = false) {
        KozmosCalendar(
            value = may(25), onValueChange = {}, min = may(18), max = LocalDate.of(2026, 6, 12),
            isDateUnavailable = { it == may(28) }, locale = us, today = may(22)
        )
    }

    @Test fun disabled() = snapshotIn(dark = false) {
        KozmosCalendar(value = may(25), onValueChange = {}, disabled = true, locale = us, today = may(22))
    }

    @Test fun readOnly() = snapshotIn(dark = false) {
        KozmosCalendar(value = may(25), onValueChange = {}, readOnly = true, locale = us, today = may(22))
    }

    @Test fun arabicRightToLeft() = snapshotIn(dark = false, rtl = true) {
        KozmosCalendar(value = may(25), onValueChange = {}, locale = Locale.forLanguageTag("ar-EG"), today = may(22))
    }

    @Test fun atTwiceTheTextSize() = snapshotIn(dark = false, fontScale = 2f) {
        KozmosCalendar(value = may(25), onValueChange = {}, locale = us, today = may(22))
    }

    @Test fun twoMonthsStackOnAPhone() = snapshotIn(dark = false) {
        KozmosCalendar(
            value = KozmosDateRangeValue(may(27), LocalDate.of(2026, 6, 3)), onValueChange = {},
            months = 2, locale = us, today = may(22)
        )
    }

    @Test fun theDatePickerOpen() = snapshotIn(dark = false) {
        KozmosDatePicker(date = may(25), onDateSelected = {}, label = "Visit date", locale = us, today = may(22), open = true)
    }

    @Test fun theDateRangePickerOpen() = snapshotIn(dark = false) {
        KozmosDateRangePicker(
            value = KozmosDateRangeValue(may(21), may(27)), onValueChange = {}, label = "Stay",
            locale = us, today = may(22), open = true
        )
    }

    @Test fun theTimeListInLightMode() = timeList(dark = false)

    @Test fun theTimeListInDarkMode() = timeList(dark = true)

    @Test fun theTimeListOnA12HourClock() = timeList(dark = false, hourCycle = KozmosTimePickerHourCycle.H12)

    @Test fun theTimeListRightToLeft() = timeList(dark = false, rtl = true, locale = Locale.forLanguageTag("ar-EG"))

    @Test fun theTimeListAtTwiceTheTextSize() = timeList(dark = false, fontScale = 2f)

    private fun timeList(
        dark: Boolean,
        hourCycle: KozmosTimePickerHourCycle = KozmosTimePickerHourCycle.H23,
        rtl: Boolean = false,
        fontScale: Float = 1f,
        locale: Locale = us
    ) = snapshotIn(dark = dark, rtl = rtl, fontScale = fontScale) {
        KozmosTimePicker(
            time = LocalTime.of(9, 30), onTimeSelected = {}, label = "Arrival", hourCycle = hourCycle, locale = locale,
            open = true, modifier = Modifier.width(280.dp)
        )
    }

    private fun snapshotIn(
        dark: Boolean,
        rtl: Boolean = false,
        fontScale: Float = 1f,
        tablet: Boolean = false,
        content: @Composable () -> Unit
    ) {
        // Two months side by side need a tablet's width: a phone stacks them.
        if (tablet) paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C)
        paparazzi.snapshot {
            val device = LocalDensity.current
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(device.density, fontScale)
            ) {
                KozmosMaterialTheme {
                    // The page's surface under all of it, an open picker's panel too.
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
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
