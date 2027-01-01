package com.kozmos.components.charts

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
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
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test
import com.android.resources.Density as Pixels

/**
 * The charts as they were agreed on 31 December 2026 (decision 332), with the
 * numbers the web's stories have. Each is drawn in light, in dark and from
 * right to left, 360 wide and at twice its size, small enough that Paparazzi
 * does not shrink it.
 */
class KozmosChartsPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_5.copy(screenWidth = 720, screenHeight = 1000, xdpi = 320, ydpi = 320, density = Pixels.XHIGH, softButtons = false),
        maxPercentDifference = 0.0
    )

    @Test fun barsThatStand() = draw {
        KozmosBarChart(ChartSamples.week, ChartSamples.visits, "Visits a day")
        KozmosBarChart(ChartSamples.floors, ChartSamples.people, "People by level")
    }

    @Test fun barsThatLieAndBarsBeside() = draw {
        KozmosBarChart(ChartSamples.jobs, ChartSamples.states, "Boarding by gate", direction = KozmosBarDirection.Along)
        KozmosBarChart(ChartSamples.months.takeLast(4), ChartSamples.years, "Visits a month", layout = KozmosBarLayout.Beside, formatValue = ChartSamples.thousands)
    }

    @Test fun lines() = draw {
        KozmosLineChart(ChartSamples.months, ChartSamples.years, "Visits a month", formatValue = ChartSamples.thousands)
        KozmosLineChart(ChartSamples.broken, ChartSamples.visits, "Visits an hour")
    }

    @Test fun anAreaAndValuesUnderZero() = draw {
        KozmosLineChart(ChartSamples.months, ChartSamples.years.take(1), "Visits a month", area = true, formatValue = ChartSamples.thousands)
        KozmosBarChart(ChartSamples.change, ChartSamples.visits, "Change on last week")
    }

    @Test fun rings() = draw {
        KozmosDonutChart(ChartSamples.levels, "Levels by status", totalLabel = "levels")
        KozmosDonutChart(ChartSamples.devices, "Devices by kind", totalLabel = "devices")
        KozmosDonutChart(emptyList(), "Levels by status")
    }

    @Test fun legendsOfAMap() = draw {
        val colours = KozmosMapChartColours.current
        fun at(x: Int) = KozmosLngLat(x / 1e4, 51.5)
        KozmosMapChartLegend(
            KozmosMapChart.spacesByValue("visits", "map", "fid", spaces, colours, limits = listOf(50.0, 100.0, 200.0, 400.0)),
            "Visits by space"
        )
        KozmosMapChartLegend(KozmosMapChart.heatmap("heat", emptyList(), spaces, colours), "Where people gather")
        KozmosMapChartLegend(
            KozmosMapChart.placesByValue("places", spaces.mapIndexed { x, it -> KozmosMapChartPlace(it.id, it.label, at(x), it.value) }, colours),
            "Visits by place"
        )
        KozmosMapChartLegend(
            KozmosMapChart.flows("flows", listOf(KozmosMapChartFlow("in", "In", 300, listOf(at(0), at(4)))), colours),
            "From place to place"
        )
    }

    @Test fun tables() = draw {
        KozmosBarChart(ChartSamples.floors, ChartSamples.people, "People by level", view = KozmosChartView.Table, stepLabel = "Level")
        KozmosDonutChart(ChartSamples.levels, "Levels by status", view = KozmosChartView.Table, stepLabel = "Status")
    }

    /** Words twice as large: they take the room they need, and the marks keep theirs. */
    @Test fun wordsTwiceAsLarge() {
        paparazzi.snapshot("bars") { Page(font = 2f) { KozmosBarChart(ChartSamples.week, ChartSamples.visits, "Visits a day") } }
        paparazzi.snapshot("ring") { Page(font = 2f) { KozmosDonutChart(ChartSamples.devices.take(2), "Devices by kind", totalLabel = "devices") } }
    }

    private val spaces = listOf("Atrium" to 31, "Café" to 180, "Gate A" to 460, "Store" to 95, "Clinic" to 240, "Desk" to null)
        .map { (name, value) -> KozmosMapChartValue(name, name, value) }

    private fun draw(charts: @Composable () -> Unit) {
        paparazzi.snapshot("light") { Page(charts = charts) }
        paparazzi.snapshot("dark") { Page(dark = true, charts = charts) }
        paparazzi.snapshot("right to left") { Page(LayoutDirection.Rtl, charts = charts) }
    }

    @Composable
    private fun Page(direction: LayoutDirection = LayoutDirection.Ltr, dark: Boolean = false, font: Float = 1f, charts: @Composable () -> Unit) {
        CompositionLocalProvider(
            LocalKozmosUseDarkTokens provides dark,
            LocalLayoutDirection provides direction,
            LocalDensity provides Density(LocalDensity.current.density, font)
        ) {
            KozmosMaterialTheme {
                Column(
                    Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(24.dp)
                ) { charts() }
            }
        }
    }
}
