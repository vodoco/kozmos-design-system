package com.kozmos.components.looks

/** A side that is all the room the part is given. */
internal const val Room = Float.POSITIVE_INFINITY

/** How words are set. [size] and [line] are null where they are those of the text round the part. */
internal data class SmallType(val size: Float?, val line: Float?, val ofTheText: Boolean, val weight: Int)

/** The line between a split button's halves: how wide, and its colour, which is a token's at [strength] over the fill. */
internal data class SmallLine(val width: Float, val role: String, val strength: Float)

/** What passes over a skeleton while it loads. */
internal data class SmallBand(val role: String, val seconds: Float)

/** One row of `scripts/component-looks/small-parts.json`: what a small part looks like in one state. */
internal data class SmallLook(
    val width: Float?,
    val height: Float?,
    val corner: Float?,
    val round: Boolean,
    /** From its edge, inside its line, to the first thing in it, and after the last word in it. */
    val side: Float?,
    val end: Float?,
    val gap: Float?,
    val rows: Float?,
    val type: SmallType?,
    val edge: ControlEdge?,
    val fill: String?,
    val words: String?,
    val mark: String?,
    val markSize: Float?,
    val underline: Boolean?,
    val shadow: String?,
    val line: SmallLine?,
    val band: SmallBand?
)

/**
 * `scripts/component-looks/small-parts.json`: how the small parts look, the
 * one table the web, the iPhone and Android are held to. Its rows, by
 * `part: state`.
 */
internal object KozmosSmallPartTable {
    val rows: Map<String, SmallLook> by lazy { rowsOf("small-parts.json", ::look) }

    private val known = setOf(
        "width", "height", "corner", "side", "end", "gap", "rows", "type", "edge", "fill", "words", "mark", "markSize",
        "underline", "shadow", "line", "band"
    )

    private fun look(name: String, row: Map<*, *>): SmallLook {
        check(row.keys.all { it in known }) { "$name says something this test does not read: ${row.keys - known}" }
        fun length(key: String) = if (row[key] == "room") Room else row[key] as Float?
        val type = row["type"] as Map<*, *>?
        val edge = row["edge"] as Map<*, *>?
        val line = row["line"] as Map<*, *>?
        val band = row["band"] as Map<*, *>?
        return SmallLook(
            width = length("width"),
            height = length("height"),
            corner = row["corner"] as? Float,
            round = row["corner"] == "round",
            side = length("side"),
            end = length("end"),
            gap = length("gap"),
            rows = length("rows"),
            type = type?.let { SmallType(it["size"] as? Float, it["line"] as? Float, it["size"] == "text", (it["weight"] as Float).toInt()) },
            edge = edge?.let { ControlEdge(it["width"] as Float, it["role"] as String?) },
            fill = row["fill"] as String?,
            words = row["words"] as String?,
            mark = row["mark"] as String?,
            markSize = length("markSize"),
            underline = row["underline"] as Boolean?,
            shadow = row["shadow"] as String?,
            line = line?.let { SmallLine(it["width"] as Float, it["role"] as String, it["strength"] as Float) },
            band = band?.let { SmallBand(it["role"] as String, it["seconds"] as Float) }
        )
    }
}
