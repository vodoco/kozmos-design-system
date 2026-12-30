package com.kozmos.components.looks

/** How words are set. */
internal data class ListType(val size: Float, val line: Float, val weight: Int)

/** One row of `scripts/component-looks/lists.json`: what a list, a notice or a way about looks like in one state. */
internal data class ListLook(
    val width: Float?,
    val height: Float?,
    val corner: Float?,
    val round: Boolean,
    val type: ListType?,
    val edge: ControlEdge?,
    val fill: String?,
    val words: String?,
    val mark: String?,
    val markSize: Float?,
    /** Distances in dp, by the names the table gives them. */
    val measures: Map<String, Float>
)

/**
 * `scripts/component-looks/lists.json`: how lists, notices and navigation
 * look, the one table the web, the iPhone and Android are held to. Its rows,
 * by `part: state`.
 */
internal object KozmosListTable {
    val rows: Map<String, ListLook> by lazy { rowsOf("lists.json", ::look) }

    private val known = setOf("width", "height", "corner", "type", "edge", "fill", "words", "mark", "markSize", "measures")

    private fun look(name: String, row: Map<*, *>): ListLook {
        check(row.keys.all { it in known }) { "$name says something this test does not read: ${row.keys - known}" }
        val type = row["type"] as Map<*, *>?
        val edge = row["edge"] as Map<*, *>?
        return ListLook(
            width = if (row["width"] == "room") Room else row["width"] as Float?,
            height = row["height"] as Float?,
            corner = row["corner"] as? Float,
            round = row["corner"] == "round",
            type = type?.let { ListType(it["size"] as Float, it["line"] as Float, (it["weight"] as Float).toInt()) },
            edge = edge?.let { ControlEdge(it["width"] as Float, it["role"] as String?) },
            fill = row["fill"] as String?,
            words = row["words"] as String?,
            mark = row["mark"] as String?,
            markSize = row["markSize"] as Float?,
            measures = (row["measures"] as Map<*, *>?).orEmpty().entries.associate { (key, value) -> key as String to value as Float }
        )
    }
}
