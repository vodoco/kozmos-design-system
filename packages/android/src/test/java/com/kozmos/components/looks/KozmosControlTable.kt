package com.kozmos.components.looks

import java.io.File

/** A line round a part: how thick, and the token it is drawn in, where the table names one. */
internal data class ControlEdge(val width: Float, val role: String?)

/** One row of `scripts/component-looks/controls.json`: what a part looks like in one state. */
internal data class ControlLook(
    val height: Float?,
    /** Its radius, or null where the table names none; [round] is half its height. */
    val corner: Float?,
    val round: Boolean,
    val edge: ControlEdge?,
    val fill: String?,
    val words: String?,
    val mark: String?,
    val apart: Float?
)

/**
 * `scripts/component-looks/controls.json`: how every control and field looks
 * when it is disabled, read-only or in error (decisions 301, 310 and 311), the
 * one table the web, the iPhone and Android are held to. Its rows, by
 * `part: state`.
 */
internal object KozmosControlTable {
    val rows: Map<String, ControlLook> by lazy {
        val text = generateSequence(File("").absoluteFile) { it.parentFile }
            .map { File(it, "scripts/component-looks/controls.json") }.first { it.exists() }.readText()
        val parts = Json(text).read() as Map<*, *>
        (parts["parts"] as Map<*, *>).entries.flatMap { (part, states) ->
            (states as Map<*, *>).entries.map { (state, row) -> "$part: $state" to look("$part: $state", row as Map<*, *>) }
        }.toMap()
    }

    private val known = setOf("height", "corner", "edge", "fill", "words", "mark", "apart")

    private fun look(name: String, row: Map<*, *>): ControlLook {
        check(row.keys.all { it in known }) { "$name says something this test does not read: ${row.keys - known}" }
        val edge = row["edge"] as Map<*, *>?
        return ControlLook(
            height = row["height"] as Float?,
            corner = row["corner"] as? Float,
            round = row["corner"] == "round",
            edge = edge?.let { ControlEdge(it["width"] as Float, it["role"] as String?) },
            fill = row["fill"] as String?,
            words = row["words"] as String?,
            mark = row["mark"] as String?,
            apart = row["apart"] as Float?
        )
    }

    /** As much JSON as the table is written in. The unit tests' `org.json` is Android's stub. */
    private class Json(private val text: String) {
        private var at = 0

        fun read(): Any = when (peek()) {
            '{' -> buildMap {
                at++
                while (peek() != '}') {
                    val key = string()
                    expect(':')
                    put(key, read())
                    if (peek() == ',') at++
                }
                at++
            }
            '"' -> string()
            else -> Regex("""-?[\d.]+""").matchAt(text, at)!!.also { at = it.range.last + 1 }.value.toFloat()
        }

        private fun string(): String {
            expect('"')
            val end = generateSequence(text.indexOf('"', at)) { text.indexOf('"', it + 1) }.first { text[it - 1] != '\\' }
            return text.substring(at, end).also { at = end + 1 }
        }

        private fun peek(): Char {
            while (text[at].isWhitespace()) at++
            return text[at]
        }

        private fun expect(sign: Char) {
            check(peek() == sign) { "expected $sign at $at" }
            at++
        }
    }
}
