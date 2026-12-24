package com.kozmos.components.elevation

import java.io.File
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/**
 * An elevation role as `packages/tokens/src` holds it, and what CSS makes of
 * it: a layer of blur B is a gaussian of sigma B/2 round the shape, moved by
 * the layer's offset, one layer over the next. Read from the token files, not
 * from `KozmosShadows`, so a wrong number there is seen.
 */
internal class TokenShadow private constructor(private val layers: List<Layer>) {
    private class Layer(val x: Float, val y: Float, val blur: Float, val alpha: Float)

    /** How far the farthest layer is drawn below the shape: to where it is too faint to see. */
    val reach: Float get() = layers.maxOf { it.y + 1.5f * it.blur }

    /**
     * What is left of a white page, 0 to 255, at [px], [py] from the top left
     * corner of a [width] by [height] box whose corners are [corner] round.
     */
    fun grey(px: Float, py: Float, width: Float, height: Float, corner: Float): Float {
        var left = 255f
        for (layer in layers) left *= 1 - layer.alpha * cover(px - layer.x, py - layer.y, width, height, corner, layer.blur / 2)
        return left
    }

    private fun cover(px: Float, py: Float, width: Float, height: Float, corner: Float, sigma: Float): Float {
        val round = min(corner, min(width, height) / 2)
        val step = min(sigma / 8, 0.5f)
        var sum = 0.0
        var y = step / 2
        while (y < height) {
            // How far in the shape starts on this row.
            val up = max(round - min(y, height - y), 0f)
            val inset = round - sqrt(max(round * round - up * up, 0f))
            val z = ((y - py) / sigma).toDouble()
            sum += step * exp(-z * z / 2) / (sigma * ROOT_TWO_PI) * (phi((width - inset - px) / sigma) - phi((inset - px) / sigma))
            y += step
        }
        return sum.toFloat()
    }

    companion object {
        private const val ROOT_TWO_PI = 2.5066282746

        private fun phi(z: Float): Double {
            // Abramowitz and Stegun 26.2.17, right to 7.5e-8.
            val t = 1 / (1 + 0.2316419 * kotlin.math.abs(z))
            val tail = exp(-z * z / 2.0) / ROOT_TWO_PI *
                t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
            return if (z >= 0) 1 - tail else tail
        }

        /** `Semantics.Elevation`'s [role], "Raised" or "Map Control", in the light or the dark file. */
        fun of(role: String, dark: Boolean): TokenShadow {
            val name = "packages/tokens/src/tokens-${if (dark) "dark" else "light"}.json"
            val json = generateSequence(File(System.getProperty("user.dir")).absoluteFile) { it.parentFile }
                .map { File(it, name) }.first { it.isFile }.readText()
            val primitive = Regex("\"$role\"\\s*:\\s*\\{[^{}]*\"\\\$value\"\\s*:\\s*\"\\{shadow\\.(\\w+)\\}\"").find(json)!!.groupValues[1]
            val value = Regex("\"$primitive\"\\s*:\\s*\\{[^{}]*\"\\\$value\"\\s*:\\s*\"([^\"]*rgba?\\([^\"]*)\"").find(json)!!.groupValues[1]
            return TokenShadow(value.split(Regex(",(?![^(]*\\))")).map { layer ->
                val alpha = Regex("rgba\\(0,\\s*0,\\s*0,\\s*([\\d.]+)\\)").find(layer)!!.groupValues[1].toFloat()
                val (x, y, blur) = Regex("-?[\\d.]+").findAll(layer.substringBefore("rgba")).map { it.value.toFloat() }.toList()
                Layer(x, y, blur, alpha)
            })
        }
    }
}
