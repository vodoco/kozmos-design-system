package com.kozmos.components.charts

import com.kozmos.components.KozmosEmotion
import java.io.File

/** What the web's charts answer (`packages/charts/fixtures/charts.json`), as maps, lists, words, doubles and nulls. */
internal val chartFixture: Map<String, Any?> by lazy {
    val text = generateSequence(File("").absoluteFile) { it.parentFile }
        .map { File(it, "packages/charts/fixtures/charts.json") }.first { it.exists() }.readText()
    JsonReader(text).read().fields
}

@Suppress("UNCHECKED_CAST")
internal val Any?.fields: Map<String, Any?> get() = this as Map<String, Any?>
internal val Any?.items: List<Any?> get() = this as List<Any?>
internal val Any?.numbers: List<Double> get() = items.map { it as Double }
internal fun Map<String, Any?>.rows(name: String): List<Map<String, Any?>> = getValue(name).items.map { it.fields }
internal fun Map<String, Any?>.number(name: String): Double = getValue(name) as Double
internal fun Map<String, Any?>.words(name: String): String = getValue(name) as String

/** "beside" as the enum's own name for it. */
internal inline fun <reified E : Enum<E>> Map<String, Any?>.one(name: String): E? =
    (this[name] as String?)?.let { word -> enumValues<E>().first { it.name.equals(word, ignoreCase = true) } }

internal fun Map<String, Any?>.series() = KozmosChartSeries(words("id"), this["label"] as String? ?: "", one<KozmosEmotion>("tone"), (this["place"] as Double?)?.toInt())
internal fun Map<String, Any?>.point() = KozmosChartPoint(words("id"), words("label"), getValue("values").fields.mapValues { it.value as Double? })
internal fun Map<String, Any?>.part() = KozmosDonutPart(words("id"), words("label"), number("value"), one<KozmosEmotion>("tone"))
internal fun Map<String, Any?>.ink(): SeriesInk = when (words("kind")) {
    "tone" -> SeriesInk.Tone(one<KozmosEmotion>("tone")!!)
    "order" -> SeriesInk.Order(one<SeriesColour>("colour")!!)
    else -> SeriesInk.Rest
}

/** JSON as the fixture is written in. The unit tests' `org.json` is Android's stub. */
internal class JsonReader(private val text: String) {
    private var at = 0

    fun read(): Any? = when (val sign = peek()) {
        '{' -> buildMap {
            each('}') {
                val name = string()
                expect(':')
                put(name, read())
            }
        }
        '[' -> buildList { each(']') { add(read()) } }
        '"' -> string()
        else -> if (sign.isLetter()) {
            when (word("[a-z]+")) { "true" -> true; "false" -> false; else -> null }
        } else word("-?[0-9.]+([eE][-+]?[0-9]+)?").toDouble()
    }

    private fun each(end: Char, one: () -> Unit) {
        at++
        while (peek() != end) {
            one()
            if (peek() == ',') at++
        }
        at++
    }

    private fun word(like: String) = checkNotNull(Regex(like).matchAt(text, at)) { "nothing to read at $at" }.also { at = it.range.last + 1 }.value

    private fun string(): String {
        expect('"')
        return buildString {
            while (text[at] != '"') {
                check(text[at] != '\\') { "the fixture has no escapes, and one at $at" }
                append(text[at++])
            }
            at++
        }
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
