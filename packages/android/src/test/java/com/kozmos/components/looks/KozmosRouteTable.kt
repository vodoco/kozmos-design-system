package com.kozmos.components.looks

/**
 * `scripts/component-looks/routes.json`: how the routes and the assistant
 * look, the one table the web, the iPhone and Android are held to. Its rows, by
 * `part: state`, each read as a row of places.json with a few keys more.
 */
internal object KozmosRouteTable {
    val rows: Map<String, PlaceLook> by lazy { rowsOf("routes.json", ::look) }

    /** What a fill drawn at a part of its strength is on, where that is not the page's own colour. */
    private val under = mapOf("ManoeuvreCard grip" to "primitives-colors-theme-500")

    private fun look(name: String, row: Map<*, *>): PlaceLook {
        val edge = row["edge"]
        val tint = row["tint"] as Map<*, *>?
        fun percent(strength: Any?) = "${(strength as Float) * 100}%"
        val fill = when {
            tint != null -> "${tint["role"]} ${percent(tint["strength"])} ${row["fill"]}"
            row["strength"] != null -> listOfNotNull(row["fill"], percent(row["strength"]), under[name.substringBefore(": ")]).joinToString(" ")
            // Drawn by the theme's own token, not by the themed button's of the same colour.
            name.startsWith("UserMessage") -> "${row["fill"]}-itself"
            else -> row["fill"] as String?
        }
        return KozmosPlaceTable.look(name, row - setOf("strength", "tint", "share", "shadow", "edge", "fill") + listOfNotNull(edge.takeIf { it is Map<*, *> }?.let { "edge" to it })).copy(
            fill = fill, share = row["share"] as Float?, edgeless = edge == 0f, shadow = row["shadow"] as String?
        )
    }
}
