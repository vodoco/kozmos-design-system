package com.kozmos.components.routinginputgroup

import com.kozmos.components.listbox.KozmosListboxOption
import java.text.NumberFormat
import java.util.Locale

/**
 * The words of a route whose points are places, each the product's to
 * translate; React's English by default, with its numbers as the app's
 * language writes them.
 */
data class KozmosRoutePlaceLabels(
    /**
     * A point's name by where it stands, for one with no `label` of its own:
     * it changes as the point is moved. From, To and Stop by default, and with
     * more than one stop Stop 1 and Stop 2.
     */
    val point: ((index: Int, count: Int) -> String)? = null,
    val swap: String = "Swap route points",
    val addPoint: String = "Add a stop",
    val removePoint: (KozmosRoutePoint) -> String = { "Remove ${it.named ?: "stop"}" },
    /** The search's Cancel, said before the name of the point being looked for. */
    val cancelEdit: String = "Cancel",
    val movePoint: (KozmosRoutePoint) -> String = { "Move ${it.named ?: "point"}" },
    val moveUp: String = "Move up",
    val moveDown: String = "Move down",
    /** Said once a point has moved: "Coffee moved to 2 of 4". [position] starts at 1. */
    val movedPoint: ((point: KozmosRoutePoint, position: Int, count: Int) -> String)? = null
)

/** What a point is called in a sentence: its place, or else its own name. */
private val KozmosRoutePoint.named: String? get() = value.ifEmpty { null } ?: label?.ifEmpty { null }

/** What a point's field shows and says, as React's recipe puts it together (`recipes/route-points.ts`). */
internal class RoutePointWords(private val labels: KozmosRoutePlaceLabels, private val locale: Locale) {
    private fun number(value: Int) = NumberFormat.getIntegerInstance(locale).format(value.toLong())

    fun name(point: KozmosRoutePoint, index: Int, count: Int): String = point.label?.ifEmpty { null }
        ?: labels.point?.invoke(index, count)
        ?: when (index) {
            0 -> "From"
            count - 1 -> "To"
            else -> if (count > 3) "Stop ${number(index)}" else "Stop"
        }

    fun placeholder(point: KozmosRoutePoint, index: Int, count: Int): String = point.placeholder?.ifEmpty { null } ?: when (index) {
        0 -> "Search for a starting point"
        count - 1 -> "Search for a destination"
        else -> "Search for a stop"
    }

    /** The line over a place: "From · Ground floor". */
    fun line(point: KozmosRoutePoint, name: String): String =
        if (point.value.isEmpty() || point.description.isNullOrEmpty()) name else "$name · ${point.description}"

    /** What the field is called: "From, Door 6, Ground floor". */
    fun said(point: KozmosRoutePoint, name: String, placeholder: String): String =
        listOfNotNull(name, point.value.ifEmpty { placeholder }, point.description.takeIf { point.value.isNotEmpty() })
            .filter { it.isNotEmpty() }.joinToString(comma)

    fun moved(point: KozmosRoutePoint, position: Int, count: Int): String = labels.movedPoint?.invoke(point, position, count)
        ?: "${point.named ?: "Point"} moved to ${number(position)} of ${number(count)}"

    /** What stands between words in a row, in the app's language. */
    private val comma: String = when (locale.language) {
        "ar", "ckb", "fa", "ps", "sd", "ug", "ur" -> "، "
        "ja", "zh" -> "、"
        else -> ", "
    }
}

/**
 * The place Enter would choose: the one moved to, or with words typed the first
 * that can be chosen. Nothing typed and nothing moved to, it is none: what is
 * on the way is offered, not picked.
 */
internal fun routeActivePlace(places: List<KozmosListboxOption>, movedTo: String?, query: String): String? {
    val open = places.filter { !it.disabled }.map { it.value }
    return movedTo?.takeIf { it in open } ?: open.firstOrNull().takeIf { query.isNotBlank() }
}

/** The place an arrow moves to from [active], or from none: round from the last to the first. */
internal fun routeNextPlace(places: List<KozmosListboxOption>, active: String?, by: Int): String? {
    val open = places.filter { !it.disabled }.map { it.value }
    if (open.isEmpty()) return null
    val at = open.indexOf(active)
    return if (at < 0) (if (by > 0) open.first() else open.last()) else open[(at + by).mod(open.size)]
}
