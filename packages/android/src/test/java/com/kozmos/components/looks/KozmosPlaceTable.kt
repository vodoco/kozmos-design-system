package com.kozmos.components.looks

/** An edge, on [sides] alone where a row names them. */
internal data class PlaceEdge(val width: Float, val role: String, val sides: Set<String>?)

/** One row of `scripts/component-looks/places.json`: what a part of a place or of the map looks like in one state. */
internal data class PlaceLook(
    val width: Float?,
    val height: Float?,
    val corner: Float?,
    val round: Boolean,
    val type: ListType?,
    val edge: PlaceEdge?,
    /** A role, or one laid on at a part of its strength: `primitives-colors-theme-600 5%`. */
    val fill: String?,
    val words: String?,
    val mark: String?,
    val markSize: Float?,
    /** Distances in dp, by the names the table gives them. */
    val measures: Map<String, Float>,
    /** The part of its room that words fill before they take a second line. */
    val share: Float? = null,
    /** A line of 0: none is drawn. */
    val edgeless: Boolean = false,
    /** The token's name, or `none`. */
    val shadow: String? = null
)

/**
 * `scripts/component-looks/places.json`: how places and the map look, the one
 * table the web, the iPhone and Android are held to. Its rows, by `part: state`.
 */
internal object KozmosPlaceTable {
    val rows: Map<String, PlaceLook> by lazy { rowsOf("places.json", ::look) }

    private val known = setOf("width", "height", "corner", "type", "edge", "fill", "words", "mark", "markSize", "measures")

    fun look(name: String, row: Map<*, *>): PlaceLook {
        check(row.keys.all { it in known }) { "$name says something this test does not read: ${row.keys - known}" }
        val type = row["type"] as Map<*, *>?
        val edge = row["edge"] as Map<*, *>?
        return PlaceLook(
            width = if (row["width"] == "room") Room else row["width"] as Float?,
            height = row["height"] as Float?,
            corner = row["corner"] as? Float,
            round = row["corner"] == "round",
            type = type?.let { ListType(it["size"] as Float, it["line"] as Float, (it["weight"] as Float).toInt()) },
            edge = edge?.let { PlaceEdge(it["width"] as Float, it["role"] as String, (it["sides"] as String?)?.split(" ")?.toSet()) },
            fill = row["fill"] as String?,
            words = row["words"] as String?,
            mark = row["mark"] as String?,
            markSize = row["markSize"] as Float?,
            measures = (row["measures"] as Map<*, *>?).orEmpty().entries.associate { (key, value) -> key as String to value as Float }
        )
    }
}

/** [role] in a theme's [roles]: its colour, or a part of its strength over the page's, or over that of a role named after it. */
internal fun roleIn(roles: Map<String, Int>, role: String): Int {
    val said = role.split(" ")
    val colour = roles.getValue(said[0])
    val share = said.getOrNull(1)?.removeSuffix("%")?.toFloat() ?: return colour
    val page = roles.getValue(said.getOrElse(2) { "primitives-colors-background-0" })
    return listOf(24, 16, 8, 0).fold(0) { argb, shift ->
        val (over, under) = (colour ushr shift and 0xFF) to (page ushr shift and 0xFF)
        argb or (Math.round(under + (over - under) * share / 100) shl shift)
    }
}
