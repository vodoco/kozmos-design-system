package com.kozmos.components.charts

import com.kozmos.components.KozmosEmotion

/** The numbers the web's stories and pictures are drawn with (`packages/charts/fixtures/samples.ts`), so the two can be laid side by side. */
internal object ChartSamples {
    private fun steps(names: String, vararg values: Pair<String, List<Number?>>) =
        names.split(",").mapIndexed { at, label -> KozmosChartPoint(label, label, values.associate { (id, all) -> id to all[at] }) }

    val levels = listOf(
        KozmosDonutPart("published", "Published", 11, KozmosEmotion.Success),
        KozmosDonutPart("review", "In review", 4, KozmosEmotion.Alert),
        KozmosDonutPart("failed", "Failed", 2, KozmosEmotion.Danger),
        KozmosDonutPart("none", "Not started", 3, KozmosEmotion.Neutral)
    )
    val devices = listOf(
        KozmosDonutPart("beacon", "Beacons", 1240),
        KozmosDonutPart("gateway", "Gateways", 310),
        KozmosDonutPart("tag", "Asset tags", 185)
    )
    val visits = listOf(KozmosChartSeries("visits", "Visits"))
    /** Its highest bar ends just under a gridline, which its number stands on. */
    val close = steps("Mon,Tue,Wed,Thu,Fri", "visits" to listOf(820, 940, 1400, 980, 410))
    val week = steps("Mon,Tue,Wed,Thu,Fri,Sat,Sun", "visits" to listOf(820, 940, 1010, 980, 1260, 640, 410))
    val people = listOf(
        KozmosChartSeries("visitors", "Visitors"),
        KozmosChartSeries("staff", "Staff"),
        KozmosChartSeries("contractors", "Contractors")
    )
    val floors = steps(
        "Level 3,Level 2,Level 1,Ground",
        "visitors" to listOf(120, 210, 260, 340),
        "staff" to listOf(60, 90, 140, 180),
        "contractors" to listOf(40, 55, 70, 95)
    )
    val years = listOf(KozmosChartSeries("this", "This year"), KozmosChartSeries("last", "Last year"))
    val months = steps(
        "January,February,March,April,May,June,July,August,September,October,November,December",
        "this" to listOf(32, 38, 41, 37, 48, 55, 52, 61, 66, 63, 72, 78),
        "last" to listOf(28, 27, 31, 34, 33, 36, 41, 39, 44, 43, 46, 45)
    )
    val change = steps("Mon,Tue,Wed,Thu,Fri", "visits" to listOf(12, -8, 4, -19, 7))
    val broken = steps("08,09,10,11,12,13,14,15", "visits" to listOf(40, 52, null, null, 61, null, 58, 49))
    val states = listOf(
        KozmosChartSeries("ok", "On time", KozmosEmotion.Success),
        KozmosChartSeries("late", "Late", KozmosEmotion.Alert),
        KozmosChartSeries("missed", "Missed", KozmosEmotion.Danger)
    )
    val jobs = steps(
        "Gate A,Gate B,Gate C,International arrivals",
        "ok" to listOf(42, 30, 51, 18),
        "late" to listOf(6, 11, 3, 9),
        "missed" to listOf(2, 0, 1, 4)
    )
    val nothing = steps("Mon,Tue,Wed", "visits" to listOf(null, null, null))
    val thousands: (Double) -> String = { if (it == 0.0) "0" else "${it.toInt()}K" }
}
