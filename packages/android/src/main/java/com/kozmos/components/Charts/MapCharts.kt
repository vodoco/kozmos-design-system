package com.kozmos.components.charts

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import com.kozmos.tokens.KozmosThemeTokens
import java.math.BigDecimal
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.sqrt

/** A place on the map, as GeoJSON writes it: the longitude first. */
@Immutable
data class KozmosLngLat(val longitude: Double, val latitude: Double)

/** A place by name and what it has, or null where nothing was measured. */
@Immutable
data class KozmosMapChartValue(val id: String, val label: String, val value: Number?)

/** A place on the map and what it has: see [KozmosMapChart.placesByValue]. */
@Immutable
data class KozmosMapChartPlace(val id: String, val label: String, val at: KozmosLngLat, val value: Number?)

/** One of many points, and how much it weighs beside the others: see [KozmosMapChart.heatmap]. */
@Immutable
data class KozmosMapChartPoint(val at: KozmosLngLat, val value: Number = 1)

/**
 * How much went from place to place: see [KozmosMapChart.flows].
 *
 * @param path The way it went: at least two places. With two, it is drawn as a curve.
 */
@Immutable
data class KozmosMapChartFlow(val id: String, val label: String, val value: Number?, val path: List<KozmosLngLat>)

/**
 * The colours of a chart on a map. A map keeps the ones it is given, so draw
 * the chart again when the theme changes.
 *
 * @param ramp One hue, from the least to the most.
 * @param mark A circle's or a flow's colour.
 * @param surface What is round a mark, so it stands off the map.
 * @param empty A space with no value.
 */
@Immutable
data class KozmosMapChartColours(val ramp: List<Color>, val mark: Color, val surface: Color, val empty: Color) {
    companion object {
        /** Kozmos's own: the theme it is read in, light or dark, and the client's colour. */
        val current: KozmosMapChartColours
            @Composable get() = KozmosMapChartColours(
                ramp = listOf(
                    KozmosThemeTokens.primitivesColorsTheme100,
                    KozmosThemeTokens.primitivesColorsTheme300,
                    KozmosThemeTokens.primitivesColorsTheme400,
                    KozmosThemeTokens.primitivesColorsTheme600,
                    KozmosThemeTokens.primitivesColorsTheme800
                ),
                mark = KozmosThemeTokens.primitivesColorsTheme600,
                surface = KozmosThemeTokens.primitivesColorsBackground0,
                empty = KozmosThemeTokens.primitivesColorsBackground100
            )
    }
}

/**
 * A layer of a chart on a map, named as MapLibre's style names it.
 *
 * @param type `fill`, `line`, `circle` or `heatmap`.
 * @param paint What each property is: words, a number or, as a list, an
 * expression, which MapLibre's `Expression.raw` reads as JSON.
 */
@Immutable
data class KozmosMapChartLayer(
    val id: String,
    val type: String,
    val source: String,
    val sourceLayer: String? = null,
    val layout: Map<String, Any> = emptyMap(),
    val paint: Map<String, Any>
)

/** What a map's colours or sizes stand for. */
internal sealed interface MapChartKeys {
    /** From [from], up to but not with [to]; null where there is no end. */
    data class Step(val colour: Color, val from: Double?, val to: Double?)

    /** @param empty What a space with no value is filled with, when there is one. */
    data class Steps(val steps: List<Step>, val empty: Color?) : MapChartKeys
    data class Ramp(val colours: List<Color>) : MapChartKeys
    data class Sizes(val circle: Boolean, val colour: Color, val sizes: List<Pair<Double, Double>>) : MapChartKeys
}

/**
 * A chart on a map: sources and layers for the map the app has, in the shape
 * MapLibre's style has them in. Nothing here loads MapLibre. Its colours or
 * sizes are read with a [KozmosMapChartLegend].
 */
@Immutable
class KozmosMapChart internal constructor(
    /** GeoJSON, by its source's id. Empty where the layers colour a source the map already has. */
    val sources: Map<String, String>,
    /** In the order they are drawn. */
    val layers: List<KozmosMapChartLayer>,
    /** What the map shows, place by place: what its table lists. */
    val rows: List<KozmosMapChartValue>,
    internal val keys: MapChartKeys
) {
    companion object {
        /**
         * Each space filled by its value, one hue from light to dark. A space
         * with no value, or one that is not in [spaces], is [KozmosMapChartColours.empty].
         *
         * @param source The source the map already draws its spaces from.
         * @param idProperty The property of a space's feature that holds its id.
         * @param limits Where each step after the first starts, rising: one fewer
         * than there are colours at most. Round numbers from the values by
         * default; give your own when a few spaces are far over the rest.
         */
        fun spacesByValue(
            id: String,
            source: String,
            idProperty: String,
            spaces: List<KozmosMapChartValue>,
            colours: KozmosMapChartColours,
            sourceLayer: String? = null,
            limits: List<Double>? = null
        ): KozmosMapChart {
            val ramp = colours.ramp
            val starts = (limits ?: valueAxis(spaces.map { it.value.known }, parts = ramp.size).ticks.drop(1).dropLast(1))
                .distinct().sorted().take(ramp.size - 1)
            // Fewer steps than colours still run from the ramp's one end to the other.
            fun colour(step: Int) = if (starts.isEmpty()) ramp.last() else ramp[rounded(step * (ramp.size - 1.0) / starts.size, 0).toInt()]
            val ids = List(starts.size + 1) { mutableSetOf<String>() }
            spaces.forEach { space -> space.value.known?.let { value -> ids[starts.count { value >= it }] += space.id } }
            val filled = ids.flatMapIndexed { at, step -> if (step.isEmpty()) emptyList() else listOf(step.toList(), colour(at).hex) }
            return KozmosMapChart(
                sources = emptyMap(),
                layers = listOf(
                    KozmosMapChartLayer(
                        "$id-fill", "fill", source, sourceLayer,
                        paint = mapOf(
                            "fill-color" to if (filled.isEmpty()) colours.empty.hex
                            else listOf("match", listOf("get", idProperty)) + filled + colours.empty.hex
                        )
                    ),
                    KozmosMapChartLayer("$id-edge", "line", source, sourceLayer, paint = mapOf("line-color" to colours.surface.hex, "line-width" to 2.0))
                ),
                rows = spaces,
                keys = MapChartKeys.Steps(
                    ids.indices.map { MapChartKeys.Step(colour(it), starts.getOrNull(it - 1), starts.getOrNull(it)) },
                    colours.empty.takeIf { spaces.any { space -> space.value.known == null } }
                )
            )
        }

        /**
         * Where things gather: warmth from many points.
         *
         * @param rows What the table says, since the points have no names: visits by area, say.
         * @param reach How far a point's warmth reaches at zoom 18.
         */
        fun heatmap(
            id: String,
            points: List<KozmosMapChartPoint>,
            rows: List<KozmosMapChartValue>,
            colours: KozmosMapChartColours,
            reach: Double = 24.0
        ): KozmosMapChart {
            val warm = points.mapNotNull { point -> point.value.known?.takeIf { it > 0 }?.let { point.at to it } }
            val most = warm.maxOfOrNull { it.second } ?: 0.0
            val last = max(1, colours.ramp.size - 1)
            return KozmosMapChart(
                sources = mapOf(id to collection(warm.map { (at, value) -> feature(mapOf("weight" to rounded(value / most, 4)), "Point", at.pair) })),
                layers = listOf(
                    KozmosMapChartLayer(
                        "$id-heat", "heatmap", id,
                        paint = mapOf(
                            "heatmap-weight" to listOf("get", "weight"),
                            "heatmap-color" to listOf("interpolate", listOf("linear"), listOf("heatmap-density"), 0.0, colours.ramp.first().clear) +
                                colours.ramp.flatMapIndexed { at, colour -> listOf(rounded(0.1 + 0.9 * at / last, 4), colour.hex) },
                            // Twice as far for each step in, so the warmth keeps to its place.
                            "heatmap-radius" to listOf(
                                "interpolate", listOf("exponential", 2.0), listOf("zoom"),
                                14.0, rounded(max(2.0, reach / 16)), 22.0, reach * 16
                            ),
                            "heatmap-opacity" to 0.8
                        )
                    )
                ),
                rows = rows,
                keys = MapChartKeys.Ramp(colours.ramp)
            )
        }

        /**
         * A circle on each place, its area its value. The largest are drawn
         * first, so none hides a smaller one. A place with nothing, or less, has
         * no circle and stays in the table.
         *
         * @param largest How wide the largest circle is.
         */
        fun placesByValue(id: String, places: List<KozmosMapChartPlace>, colours: KozmosMapChartColours, largest: Double = 48.0): KozmosMapChart {
            val shown = places.shown { it.value }
            val most = shown.firstOrNull()?.second ?: 0.0
            fun size(value: Double) = rounded(max(SmallestCircle, sqrt(value / most) * largest))
            return KozmosMapChart(
                sources = mapOf(
                    id to collection(shown.map { (place, value) ->
                        feature(mapOf("id" to place.id, "value" to value, "radius" to rounded(size(value) / 2)), "Point", place.at.pair)
                    })
                ),
                layers = listOf(
                    KozmosMapChartLayer(
                        "$id-circles", "circle", id,
                        layout = mapOf("circle-sort-key" to LargestFirst),
                        paint = mapOf(
                            "circle-radius" to listOf("get", "radius"),
                            "circle-color" to colours.mark.hex,
                            "circle-opacity" to 0.8,
                            "circle-stroke-color" to colours.surface.hex,
                            "circle-stroke-width" to 2.0
                        )
                    )
                ),
                rows = places.map { KozmosMapChartValue(it.id, it.label, it.value) },
                keys = MapChartKeys.Sizes(circle = true, colours.mark, named(most).map { it to size(it) })
            )
        }

        /**
         * How much goes from place to place, or along each path: the thicker, the more.
         *
         * @param thickest How thick the largest flow is.
         */
        fun flows(id: String, flows: List<KozmosMapChartFlow>, colours: KozmosMapChartColours, thickest: Double = 12.0): KozmosMapChart {
            val shown = flows.filter { it.path.size > 1 }.shown { it.value }
            val most = shown.firstOrNull()?.second ?: 0.0
            fun width(value: Double) = rounded(max(ThinnestFlow, value / most * thickest))
            fun line(part: String, colour: Color, width: Any) = KozmosMapChartLayer(
                "$id-$part", "line", id,
                layout = mapOf("line-cap" to "round", "line-join" to "round", "line-sort-key" to LargestFirst),
                paint = mapOf("line-color" to colour.hex, "line-width" to width)
            )
            return KozmosMapChart(
                sources = mapOf(
                    id to collection(shown.map { (flow, value) ->
                        val path = if (flow.path.size == 2) curve(flow.path[0], flow.path[1]) else flow.path
                        feature(mapOf("id" to flow.id, "value" to value, "width" to width(value)), "LineString", path.map { it.pair })
                    })
                ),
                layers = listOf(
                    line("edge", colours.surface, listOf("+", listOf("get", "width"), 4.0)),
                    line("lines", colours.mark, listOf("get", "width"))
                ),
                rows = flows.map { KozmosMapChartValue(it.id, it.label, it.value) },
                keys = MapChartKeys.Sizes(circle = false, colours.mark, named(most).map { it to width(it) })
            )
        }
    }
}

private const val SmallestCircle = 8.0
private const val ThinnestFlow = 2.0
private const val CurveParts = 24
private val LargestFirst = listOf("-", 0.0, listOf("get", "value"))

internal val Number?.known: Double? get() = this?.toDouble()?.takeIf(Double::isFinite)

/** What has a value over nothing, the largest first. */
private fun <T> List<T>.shown(value: (T) -> Number?): List<Pair<T, Double>> =
    mapNotNull { one -> value(one).known?.takeIf { it > 0 }?.let { one to it } }.sortedByDescending { it.second }

/** The least and the most round number up to [most]. */
private fun named(most: Double): List<Double> {
    if (most == 0.0) return emptyList()
    val ticks = valueAxis(listOf(most)).ticks.filter { it > 0 && it <= most }
    return listOfNotNull(ticks.firstOrNull(), ticks.lastOrNull()).distinct()
}

/** As the web rounds: a half goes up. */
private fun rounded(value: Double, places: Int = 2): Double = 10.0.pow(places).let { floor(value * it + 0.5) / it } + 0.0

private val KozmosLngLat.pair get() = listOf(longitude, latitude)

/**
 * A curve from one place to another that bends to the right of its own way, so
 * a flow there and a flow back stand side by side.
 */
private fun curve(from: KozmosLngLat, to: KozmosLngLat): List<KozmosLngLat> {
    // A degree of longitude is shorter than one of latitude, away from the equator.
    val squash = cos((from.latitude + to.latitude) / 2 * PI / 180).takeIf { it != 0.0 } ?: 1.0
    val across = (to.longitude - from.longitude) * squash
    val up = to.latitude - from.latitude
    val bend = KozmosLngLat((from.longitude + to.longitude) / 2 + up * 0.2 / squash, (from.latitude + to.latitude) / 2 - across * 0.2)
    return List(CurveParts + 1) {
        val t = it / CurveParts.toDouble()
        fun on(axis: (KozmosLngLat) -> Double) = rounded((1 - t).pow(2) * axis(from) + 2 * t * (1 - t) * axis(bend) + t.pow(2) * axis(to), 7)
        KozmosLngLat(on(KozmosLngLat::longitude), on(KozmosLngLat::latitude))
    }
}

/** `#rrggbb`, which MapLibre reads on every platform. */
private val Color.hex get() = "#%06x".format(java.util.Locale.ROOT, toArgb() and 0xFFFFFF)

/** The same colour with nothing of it seen. */
private val Color.clear get() = toArgb().let { "rgba(${it shr 16 and 0xFF},${it shr 8 and 0xFF},${it and 0xFF},0)" }

private fun feature(properties: Map<String, Any>, shape: String, coordinates: Any) =
    mapOf("type" to "Feature", "properties" to properties, "geometry" to mapOf("type" to shape, "coordinates" to coordinates))

private fun collection(features: List<Any>): String = json(mapOf("type" to "FeatureCollection", "features" to features))

private fun json(value: Any?): String = when (value) {
    is Map<*, *> -> value.entries.joinToString(",", "{", "}") { (name, one) -> json(name) + ":" + json(one) }
    is List<*> -> value.joinToString(",", "[", "]", transform = ::json)
    // 60, never 60.0 or 6E1.
    is Double -> BigDecimal.valueOf(value).stripTrailingZeros().toPlainString()
    else -> value.toString().map { sign ->
        when {
            sign == '"' || sign == '\\' -> "\\$sign"
            sign < ' ' -> "\\u%04x".format(java.util.Locale.ROOT, sign.code)
            else -> sign.toString()
        }
    }.joinToString("", "\"", "\"")
}
