package com.kozmos.components.charts

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.live
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import com.android.resources.Density as Pixels

private fun colour(hex: String) = Color(hex.drop(1).toLong(16) or 0xFF000000)

private val given = chartFixture.getValue("maps").fields
private val colours = given.getValue("colours").fields.let { of ->
    KozmosMapChartColours(of.getValue("ramp").items.map { colour(it as String) }, colour(of.words("mark")), colour(of.words("surface")), colour(of.words("empty")))
}
private val places = given.rows("places").map { KozmosMapChartPlace(it.words("id"), it.words("label"), lngLat(it.getValue("lngLat")), it["value"] as Double?) }
private val values = places.map { KozmosMapChartValue(it.id, it.label, it.value) }

private fun lngLat(at: Any?) = at.numbers.let { (longitude, latitude) -> KozmosLngLat(longitude, latitude) }

/** The charts on a map are the web's, layer for layer (GAP-038): one map's style can hold either's. */
class KozmosMapChartTest {
    /** A chart as the web writes it: its GeoJSON read back, and every whole number a double. */
    private fun KozmosMapChart.read(): Map<String, Any?> = mapOf(
        "sources" to sources.mapValues { mapOf("type" to "geojson", "data" to JsonReader(it.value).read()) },
        "layers" to layers.map { layer ->
            buildMap {
                put("id", layer.id)
                put("type", layer.type)
                put("source", layer.source)
                layer.sourceLayer?.let { put("source-layer", it) }
                if (layer.layout.isNotEmpty()) put("layout", layer.layout)
                put("paint", layer.paint)
            }
        },
        "legend" to when (val keys = keys) {
            is MapChartKeys.Ramp -> mapOf("kind" to "ramp", "colours" to keys.colours.map { it.hex() })
            is MapChartKeys.Sizes -> mapOf(
                "kind" to "sizes", "shape" to if (keys.circle) "circle" else "line", "colour" to keys.colour.hex(),
                "sizes" to keys.sizes.map { (value, size) -> mapOf("value" to value, "size" to size) }
            )
            is MapChartKeys.Steps -> mapOf(
                "kind" to "steps", "empty" to keys.empty?.hex(),
                "steps" to keys.steps.map { mapOf("colour" to it.colour.hex(), "from" to it.from, "to" to it.to) }
            )
        },
        "rows" to rows.map { mapOf("id" to it.id, "label" to it.label, "value" to it.value?.toDouble()) }
    )

    private fun Color.hex() = DrawnPixels.hex(toArgb()).lowercase()

    @Test fun spacesAreFilledAsTheWebsAre() =
        assertEquals(given["spacesByValue"], KozmosMapChart.spacesByValue("visits", "map", "fid", values, colours, sourceLayer = "units").read())

    @Test fun warmthIsTheWebs() =
        assertEquals(given["heatmap"], KozmosMapChart.heatmap("heat", places.map { KozmosMapChartPoint(it.at, it.value ?: 0) }, values, colours).read())

    @Test fun circlesAreAsLargeAsTheWebs() = assertEquals(given["placesByValue"], KozmosMapChart.placesByValue("places", places, colours).read())

    @Test fun flowsBendAsTheWebsDo() {
        fun at(x: Int, y: Int) = KozmosLngLat((-1276 + x) / 1e4, (515072 + y) / 1e4)
        val flows = listOf(
            KozmosMapChartFlow("in", "In", 30, listOf(at(0, 0), at(4, 3))),
            KozmosMapChartFlow("out", "Out", 60, listOf(at(4, 3), at(0, 0))),
            KozmosMapChartFlow("walk", "Walk", 1, listOf(at(0, 0), at(4, 0), at(4, 3)))
        )
        assertEquals(given["flows"], KozmosMapChart.flows("flows", flows, colours).read())
    }

    @Test fun aMapsWordsAreTheWebs() {
        val english = numberFormat(Locale.US)
        assertEquals(chartFixture["placesSummary"], placesSummary(values, english))
        val ranges = chartFixture.rows("ranges")
        ranges.forEach { assertEquals("$it", it.words("words"), stepRange(it["from"] as Double?, it["to"] as Double?, english, it["whole"] as Boolean)) }
        assertEquals(8, ranges.size)
    }

    @Test fun aSpaceWithoutAValueIsNotAStep() {
        fun of(vararg value: Number?, limits: List<Double>? = null) =
            KozmosMapChart.spacesByValue("v", "map", "fid", value.mapIndexed { at, it -> KozmosMapChartValue("$at", "$at", it) }, colours, limits = limits)
        assertEquals("nothing measured", "#e3e4e8", of(null, Double.NaN).layers[0].paint["fill-color"])
        assertEquals(null, (of(1, 2).keys as MapChartKeys.Steps).empty)
        val three = of(5, 60, 900, limits = listOf(500.0, 50.0, 50.0)).keys as MapChartKeys.Steps
        assertEquals("its own limits, in order, from one end of the ramp to the other", listOf(null to colours.ramp[0], 50.0 to colours.ramp[2], 500.0 to colours.ramp[4]), three.steps.map { it.from to it.colour })
    }

    /** A place's id is the app's own words. */
    @Test fun whatIsInAnIdStaysInIt() {
        val name = "a \"b\" \\ c\n– é"
        val source = KozmosMapChart.placesByValue("p", listOf(KozmosMapChartPlace(name, "", places[0].at, 60)), colours).sources.getValue("p")
        assertTrue(source, source.contains("""{"id":"a \"b\" \\ c\u000a– é","value":60,"radius":24}"""))
    }
}

/** The legend of a chart on a map: how it is drawn, and what TalkBack reads of it. */
class KozmosMapChartLegendTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_5.copy(screenWidth = 860, screenHeight = 900, xdpi = 320, ydpi = 320, density = Pixels.XHIGH, softButtons = false),
        snapshotHandler = frames.handler
    )

    private fun draw(
        width: Int = 350,
        direction: LayoutDirection = LayoutDirection.Ltr,
        font: Float = 1f,
        dark: Boolean = false,
        script: suspend LiveSemantics.() -> Unit = { },
        legend: @Composable () -> Unit
    ): DrawnPixels {
        frames.last = null
        paparazzi.live(content = {
            CompositionLocalProvider(LocalLayoutDirection provides direction, LocalDensity provides Density(2f, font), LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme { Box(Modifier.fillMaxSize().background(Color.White).padding(40.dp)) { Box(Modifier.width(width.dp)) { legend() } } }
            }
        }, script = script)
        return DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
    }

    /** The box round every run of [colour], in dp from the legend's corner. One pixel alone is another colour's soft edge. */
    private fun DrawnPixels.box(colour: Color): Rect {
        fun on(x: Int, y: Int) = x in 0 until width && DrawnPixels.matches(argb(x, y), colour.toArgb(), 1)
        val found = (0 until height).flatMap { y -> (0 until width).filter { on(it, y) && (on(it - 1, y) || on(it + 1, y)) }.map { it to y } }
        check(found.isNotEmpty()) { "nothing is ${DrawnPixels.hex(colour.toArgb())}" }
        fun dp(at: Int) = at / 2f - 40
        return Rect(dp(found.minOf { it.first }), dp(found.minOf { it.second }), dp(found.maxOf { it.first } + 1), dp(found.maxOf { it.second } + 1))
    }

    private val spaces = KozmosMapChart.spacesByValue("visits", "map", "fid", values, colours, limits = listOf(50.0, 100.0, 200.0, 400.0))
    private val steps: @Composable () -> Unit = { KozmosMapChartLegend(spaces, "Visits by space", stepLabel = "Space", valueLabel = "Visits") }

    @Test fun theStepsShareTheRoomAndAreAListWhereItIsNarrow() {
        val wide = draw(350, legend = steps)
        val bars = colours.ramp.map { wide.box(it) }
        bars.forEach { assertEquals("a fifth of it, 2 between: $it", (350 - 8) / 5f, it.width, 0.6f) }
        assertEquals("from its start", 0f, bars.first().left, 0.1f)
        assertEquals("to its end", 350f, bars.last().right, 0.1f)
        assertEquals("8 high", 8f, bars[2].height, 0.1f)
        assertEquals("the unmeasured under them: 8, 4, 16, 8, then 3 to a square of 10", Rect(0f, 39f, 10f, 49f), wide.box(colours.empty))

        val narrow = draw(280, legend = steps)
        colours.ramp.forEachIndexed { at, one -> assertEquals("a square of 10 in a line of 16, 8 apart", Rect(0f, 3f + 24 * at, 10f, 13f + 24 * at), narrow.box(one)) }
        assertEquals("and the unmeasured after them", 3f + 24 * 5, narrow.box(colours.empty).top, 0.1f)
        assertEquals("large words make it narrow sooner", 20f, draw(350, font = 2f, legend = steps).box(colours.ramp[0]).width, 0.1f)
    }

    @Test fun rightToLeftTheLeastIsOnTheRight() {
        val turned = draw(350, LayoutDirection.Rtl, legend = steps)
        assertEquals(350f, turned.box(colours.ramp[0]).right, 0.1f)
        assertEquals(0f, turned.box(colours.ramp[4]).left, 0.1f)
        val warmth: @Composable () -> Unit = { KozmosMapChartLegend(KozmosMapChart.heatmap("heat", emptyList(), values, colours), "Warmth") }
        assertTrue("the cool end first", draw(350, legend = warmth).box(colours.ramp[0]).left < 5)
        assertTrue("and from the right", draw(350, LayoutDirection.Rtl, legend = warmth).box(colours.ramp[0]).right > 345)
    }

    @Test fun circlesAndFlowsAreTheSizeTheyAreOnTheMap() {
        val circles: @Composable () -> Unit = { KozmosMapChartLegend(KozmosMapChart.placesByValue("places", places, colours), "Visits by place") }
        val largest = (draw(font = 2f, legend = circles)).let { it.box(colours.mark.copy(alpha = 0.8f).over(Color.White)) }
        assertEquals("400's circle, whatever size the words are", 44.76f, largest.height, 1f)
        val walks = KozmosMapChart.flows("walks", listOf(KozmosMapChartFlow("in", "In", 400, places.map { it.at })), colours)
        val lines = draw(legend = { KozmosMapChartLegend(walks, "Walks") }).box(colours.mark)
        assertEquals("the thickest", 12f, lines.height, 0.6f)
    }

    private fun Color.over(under: Color) = Color(
        red * alpha + under.red * (1 - alpha), green * alpha + under.green * (1 - alpha), blue * alpha + under.blue * (1 - alpha)
    )

    @Test fun talkBackReadsEachPlaceFromOneValue() {
        val said = mutableListOf<String?>()
        fun LiveSemantics.value(): ReadNode = read().merged.single { it.progressRange != null }
        draw(script = {
            said += value().description
            for (step in 0..3) {
                said += value().stateDescription
                value().setProgress?.invoke(step + 1f)
                frames(2)
            }
            assertEquals("its colours and ranges are not read one by one", 1, read().merged.count { it.description != null || it.texts.isNotEmpty() })
        }, legend = steps)
        assertEquals(listOf("Visits by space. Highest 460, Gate A; lowest 0, Desk.", "Gate A: 460", "Café: 180", "Desk: 0", "Store: –"), said)
    }

    @Test fun itsPlacesAreATableAndWithNoneItSaysSo() {
        draw(script = {
            assertEquals(listOf("Gate A: 460", "Café: 180", "Desk: 0", "Store: –"), read().merged.mapNotNull { it.description }.filter { ": " in it })
        }) { KozmosMapChartLegend(spaces, "Visits by space", view = KozmosChartView.Table, stepLabel = "Space", valueLabel = "Visits") }
        val nothing = KozmosMapChart.spacesByValue("v", "map", "fid", listOf(KozmosMapChartValue("a", "A", null)), colours)
        draw(script = { assertEquals(listOf("Visits: No data"), read().merged.mapNotNull { it.description }) }) { KozmosMapChartLegend(nothing, "Visits") }
    }

    @Test fun itsColoursAreTheThemesItIsReadIn() {
        val read = mutableListOf<KozmosMapChartColours>()
        for (dark in listOf(false, true)) draw(dark = dark) {
            val now = KozmosMapChartColours.current
            if (now !in read) read += now
        }
        fun hexes(of: KozmosMapChartColours) = of.ramp.map { DrawnPixels.hex(it.toArgb()).lowercase() }
        assertEquals(listOf("#cad9fc", "#7ea2f6", "#5887f3", "#1051e8", "#0b369c"), hexes(read.first()))
        assertEquals(listOf("#082975", "#0d44c2", "#1051e8", "#5887f3", "#a4bef9"), hexes(read.last()))
    }
}
