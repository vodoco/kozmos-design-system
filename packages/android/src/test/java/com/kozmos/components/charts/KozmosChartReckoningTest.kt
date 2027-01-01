package com.kozmos.components.charts

import com.kozmos.components.KozmosEmotion
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * The charts reckon as the web's do (GAP-038): an axis, a bar's outline, a
 * line, a ring and what each step says are read beside what React's core
 * answered, path for path and word for word, from the one file both read.
 */
class KozmosChartReckoningTest {
    private val english = numberFormat(Locale.US)

    /** Doubles to a billionth, everything else as it is: a sum is added in the order it is written. */
    private fun same(what: String, expected: Any?, actual: Any?) {
        when {
            expected is Double && actual is Double -> assertEquals(what, expected, actual, 1e-9)
            expected is List<*> && actual is List<*> -> {
                assertEquals("$what: how many", expected.size, actual.size)
                expected.zip(actual).forEachIndexed { at, (one, other) -> same("$what [$at]", one, other) }
            }
            expected is Map<*, *> && actual is Map<*, *> -> {
                assertEquals("$what: its names", expected.keys, actual.keys)
                expected.forEach { (name, one) -> same("$what.$name", one, actual[name]) }
            }
            else -> assertEquals(what, expected, actual)
        }
    }

    private fun ValueAxis.read() = mapOf("min" to min, "max" to max, "ticks" to ticks)

    private fun domainOf(row: Map<String, Any?>) = row["domain"]?.numbers?.let { (from, to) -> from..to }

    @Test fun anAxisStartsEndsAndIsCutWhereTheWebsIs() {
        val axes = chartFixture.rows("axes")
        for (row in axes) {
            val values = row.getValue("values").items.map { it as Double? }
            val axis = valueAxis(values, (row["parts"] as Double?)?.toInt() ?: 4, domainOf(row))
            same("the axis of $values", row["axis"], axis.read())
        }
        assertEquals(12, axes.size)
    }

    @Test fun barsAndPointsStandWhereTheWebsDo() {
        for (row in chartFixture.rows("bands")) {
            val bands = bands(row.number("steps").toInt(), row.number("length"), row.number("beside").toInt())
            same("bands", row["bands"], mapOf("centres" to bands.centres, "offsets" to bands.offsets, "thickness" to bands.thickness, "group" to bands.group, "slot" to bands.slot))
        }
        for (row in chartFixture.rows("points")) {
            same("points", row["places"], pointPlaces(row.number("steps").toInt(), row.number("length")))
        }
        for (row in chartFixture.rows("nearest")) {
            assertEquals(row.number("step").toInt(), nearestStep(row.number("at"), row.getValue("places").numbers))
        }
        assertEquals(-1, nearestStep(10.0, emptyList()))
    }

    @Test fun aBarIsRoundOnTheSideItsValueIsOn() {
        val bars = chartFixture.rows("bars")
        for (row in bars) assertEquals(row["path"], barPath(10.0, 20.0, 24.0, 80.0, row.one<BarEnd>("end")!!))
        assertEquals(BarEnd.entries.size, bars.size)
    }

    @Test fun aBarInPartsGrowsBothWaysFromZero() {
        for (row in chartFixture.rows("stacks")) {
            val values = row.getValue("values").fields
            val parts = stack(listOf("a", "b", "c")) { values[it] as Double? }
            val axis = valueAxis(parts.map { it.to })
            same("the axis of $values", row["axis"], axis.read())
            same("the parts of $values", row["parts"], drawnParts(parts) { placeOnAxis(it, axis, 200.0, 0.0) }.map {
                mapOf("id" to it.part.id, "from" to it.part.from, "to" to it.part.to, "end" to it.part.end, "start" to it.start, "length" to it.length)
            })
        }
    }

    private fun RingSegment.read() = mapOf("id" to id, "share" to share, "from" to from, "to" to to)

    @Test fun aRingTurnsAsTheWebsDoes() {
        for (row in chartFixture.rows("rings")) {
            val values = row.getValue("values").numbers
            val segments = ringSegments(values.mapIndexed { at, value -> "$at" to value }, row.number("around"))
            same("the ring of $values", row["segments"], segments.map { it.read() })
            same("the arcs of $values", row["arcs"], segments.map { arcPath(76.0, 62.0, it.from, it.to) })
        }
    }

    @Test fun seriesTakeTheWebsColoursAndStatesTheirGlyphs() {
        for (row in chartFixture.rows("colours")) {
            assertEquals(row.rows("inks").map { it.ink() }, seriesInks(row.rows("series").map { it.series().coloured }))
        }
        val glyphs = KozmosEmotion.values().mapNotNull { tone -> tone.glyph?.let { tone.name.lowercase() to it } }.toMap()
        assertEquals(chartFixture["glyphs"], glyphs)
    }

    @Test fun aWholePlotIsTheWebsPathForPathAndWordForWord() {
        val plots = chartFixture.rows("plots")
        for ((at, row) in plots.withIndex()) {
            val what = "plot $at"
            val data = row.rows("data").map { it.point() }
            val series = row.rows("series").map { it.series() }
            val width = row.number("width")
            val height = row.number("height")
            val bars = row["chart"] == "bar"
            val layout = row.one<KozmosBarLayout>("layout") ?: KozmosBarLayout.Parts
            val plot = if (bars) barPlot(data, series, width, height, row.one<KozmosBarDirection>("direction") ?: KozmosBarDirection.Up, layout)
                else linePlot(data, series, width, height, row["area"] == true, domainOf(row))
            val read = mutableMapOf<String, Any?>(
                "axis" to plot.axis.read(),
                "ticks" to plot.ticks.map { mapOf("value" to it.value, "at" to it.at) },
                "baseline" to plot.baseline,
                "centres" to plot.centres,
                "slot" to plot.slot,
                "band" to plot.band,
                "marks" to plot.marks.map { mapOf("id" to it.id, "ink" to it.ink, "kind" to it.kind.name.lowercase(), "path" to it.path) }
            )
            if (bars) read["totals"] = plot.totals.map { mapOf("key" to it.key, "value" to it.value, "centre" to it.centre, "end" to it.end, "under" to it.under) }
            else read["points"] = plot.points.map { line -> line.map { point -> point?.let { listOf(it.x, it.y) } } }
            val expected = row.getValue("plot").fields.toMutableMap()
            expected["marks"] = expected["marks"].items.map { mark -> mark.fields + ("ink" to mark.fields["ink"].fields.ink()) }
            same(what, expected, read)

            val words = row.getValue("words").fields
            assertEquals("$what in a sentence", words["summary"], chartSummary(data, series, english))
            val total = "Total".takeIf { bars && layout == KozmosBarLayout.Parts && series.size > 1 }
            assertEquals("$what step by step", words["steps"], data.map { stepWords(it, series, english, total) })
        }
        assertEquals(11, plots.size)
    }

    @Test fun aDonutsPartIsTheOneUnderTheFinger() {
        val donuts = chartFixture.rows("donuts")
        for (row in donuts) {
            val parts = row.rows("parts").map { it.part() }
            val size = row.number("size")
            val thickness = row.number("thickness")
            val segments = donutPlot(parts, size, thickness)
            same("its segments", row.rows("segments").map { it + ("ink" to it["ink"].fields.ink()) }, segments.map { it.ring.read() + mapOf("ink" to it.ink, "path" to it.path) })
            for (probe in row.rows("at")) {
                val part = partAt(probe.number("x"), probe.number("y"), segments.map { it.ring }, size, thickness, probe.number("reach"))
                assertEquals("the part at $probe", probe["part"], part)
            }
        }
        assertEquals(3, donuts.size)
    }

    @Test fun theNamesThatFitAreTheWebs() {
        for (row in chartFixture.rows("names")) {
            val placed = placedNames(row.getValue("widths").numbers, row.getValue("centres").numbers, row.number("length"), before = row.number("before"))
            same("names", row["placed"], placed.map { mapOf("step" to it.step.toDouble(), "centre" to it.centre) })
        }
    }

    @Test fun aBarsNumberStandsWhereTheWebsDoes() {
        val rows = chartFixture.rows("numbers")
        for (row in rows) {
            val placed = standingNumber(
                row.number("centre"), row.number("end"), row["under"] == true, row.number("width"), row.number("height"), row.number("length"),
                before = row.number("before")
            )
            same("numbers", row["placed"], mapOf("centre" to placed.centre, "top" to placed.top, "width" to placed.width, "height" to placed.height))
        }
        assertEquals(6, rows.size)
    }

    @Test fun aGridlineStopsBesideANumberAsTheWebsDoes() {
        val rows = chartFixture.rows("lines")
        for (row in rows) {
            val number = StandingNumber(row.number("centre"), row.number("top"), row.number("width"), row.number("height"))
            val runs = lineRuns(row.number("at"), row.number("length"), number)
            same("lines", row["runs"], runs.map { mapOf("start" to it.start, "end" to it.endInclusive) })
        }
        assertEquals(6, rows.size)
    }

    @Test fun theArrowsGoWhereTheWebsDo() {
        val rows = chartFixture.rows("keys")
        for (row in rows) {
            // "Enter" is no key of a chart's.
            val key = ChartKey.entries.firstOrNull { it.name == row["key"] }
            val step = key?.let { stepForKey(it, row.number("at").toInt(), row.number("steps").toInt(), row.one<StepDirection>("along")!!, row["rtl"] == true) }
            assertEquals("$row", (row["step"] as Double?)?.toInt(), step)
        }
        assertTrue(rows.size > 100)
    }

    @Test fun aShareIsNeverNoneOrAllOfIt() {
        for (row in chartFixture.rows("shares")) assertEquals(row["words"], shareFormat(Locale.US)(row.number("share")))
    }

    @Test fun numbersAreWrittenAsTheAppsLanguageDoes() {
        assertEquals("1,260.5", english(1260.5))
        assertEquals("1.260,5", numberFormat(Locale.GERMANY)(1260.5))
        // Half goes up, as the web's Intl writes it.
        assertEquals("0.125", english(0.1245 + 0.0005))
        assertEquals("2.001", english(2.0005))
    }

    @Test fun theSmallPartsFoldIntoOne() {
        val parts = (1..8).map { KozmosDonutPart("p$it", "Part $it", if (it == 3) 90 else it) }
        val folded = foldSmall(parts, KozmosDonutPart("rest", "Everything else", 0))
        assertEquals(listOf("p3", "p5", "p6", "p7", "p8", "rest"), folded.map { it.id })
        assertEquals(1.0 + 2 + 4, folded.last().amount, 0.0)
        assertEquals("few enough are left as they are", parts, foldSmall(parts, KozmosDonutPart("rest", "", 0), most = 8))
    }
}
