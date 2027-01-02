package com.kozmos.components.looks

import androidx.compose.runtime.Composable
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.tokens.KozmosThemeTokens
import java.io.File
import kotlin.math.abs
import kotlin.math.sqrt

/*
 * What the tests of `scripts/component-looks` share: the tables' rows, the
 * tokens they name, and how a part's fill, line, corner and ink are read off
 * the pixels it draws.
 */

/** A table in `scripts/component-looks`. */
internal fun tableOf(table: String): Map<*, *> = Json(
    generateSequence(File("").absoluteFile) { it.parentFile }
        .map { File(it, "scripts/component-looks/$table") }.first { it.exists() }.readText()
).read() as Map<*, *>

/** The rows of a table in `scripts/component-looks`, by `part: state`, each as [look] reads it. */
internal fun <T> rowsOf(table: String, look: (name: String, row: Map<*, *>) -> T): Map<String, T> {
    return (tableOf(table)["parts"] as Map<*, *>).entries.flatMap { (part, states) ->
        (states as Map<*, *>).entries.map { (state, row) -> "$part: $state" to look("$part: $state", row as Map<*, *>) }
    }.toMap()
}

/** As much JSON as the tables are written in. The unit tests' `org.json` is Android's stub. */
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
        '[' -> buildList {
            at++
            while (peek() != ']') {
                add(read())
                if (peek() == ',') at++
            }
            at++
        }
        '"' -> string()
        else -> Regex("""true|false|-?[\d.]+""").matchAt(text, at)!!.also { at = it.range.last + 1 }.value
            .let { it.toBooleanStrictOrNull() ?: it.toFloat() }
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

/** How far apart the points read are, in dp. */
internal const val TableStep = 0.125f

/** The colours of the points from [from] to [to], [TableStep] apart. */
internal fun PartDrawing.along(from: Float, to: Float, y: Float): List<Int> =
    generateSequence(from) { it + TableStep }.takeWhile { it < to }.map { at(it, y) }.toList()

internal fun PartDrawing.each(within: Rect, see: (Int) -> Unit) {
    val box = within.intersect(sheet)
    var y = box.top + TableStep
    while (y < box.bottom) {
        var x = box.left + TableStep
        while (x < box.right) {
            see(at(x, y))
            x += 2 * TableStep
        }
        y += 2 * TableStep
    }
}

/** The colour most of [box] is in: what a part is filled with, whatever is drawn on it. */
internal fun PartDrawing.commonest(box: Rect): Int {
    val seen = HashMap<Int, Int>()
    each(box) { seen.merge(it, 1, Int::plus) }
    return seen.maxByOrNull { it.value }?.key ?: page
}

/** The colour in [box] least like [fill]: the ink itself, where a letter's edges are mixed with what is under them. */
internal fun PartDrawing.farthest(box: Rect, fill: Int): Int {
    var far = fill
    each(box) { if (apart(it, fill) > apart(far, fill)) far = it }
    return far
}

/** The colour in [box] most like [wanted]. */
internal fun PartDrawing.ink(box: Rect, wanted: Int): Int {
    var near: Int? = null
    each(box) { if (near == null || apart(it, wanted) < apart(near!!, wanted)) near = it }
    return near ?: page
}

internal fun apart(a: Int, b: Int): Int = listOf(16, 8, 0).sumOf { abs((a shr it and 0xFF) - (b shr it and 0xFF)) }

/**
 * The radius of [box]'s corner, from how far down its diagonal the part
 * begins; null where nothing is seen to begin: a part in its page's own
 * colour, with no line, has no corner to see. A round one begins by 0.15 of
 * its height; past a quarter of it is what stands in the part.
 */
internal fun PartDrawing.radius(box: Rect, atTheRight: Boolean, atTheFoot: Boolean = false): Float? {
    fun down(by: Float) = at(if (atTheRight) box.right - by else box.left + by, if (atTheFoot) box.bottom - by else box.top + by)
    val outside = down(0.4f)
    val begins = generateSequence(0.4f) { it + TableStep / 2 }.takeWhile { it < box.height * 0.25f }
        .firstOrNull { apart(down(it), outside) > 24 } ?: return null
    return begins / (1 - 1 / sqrt(2f))
}

/** The middle of each run of columns that has [counts] in it. */
internal fun PartDrawing.columns(counts: (Int) -> Boolean): List<Float> {
    val all = extent(counts = counts) ?: return emptyList()
    val runs = mutableListOf<Pair<Float, Float>>()
    var x = all.left + TableStep
    var start: Float? = null
    while (x < all.right + 2) {
        val drawn = x < all.right && generateSequence(all.top) { it + TableStep }.takeWhile { it < all.bottom }.any { counts(at(x, it)) }
        if (drawn && start == null) start = x
        if (!drawn && start != null) {
            runs += start!! to x
            start = null
        }
        x += TableStep
    }
    return runs.map { (it.first + it.second) / 2 }
}

/** What each token the tables name is in this theme. */
internal fun Paparazzi.rolesDrawn(frames: KeptFrames, dark: Boolean): Map<String, Int> {
    val read = mutableMapOf<String, Int>()
    drawPart(frames, dark) { roleReaders.forEach { (role, colour) -> read[role] = colour().toArgb() } }
    return read
}

private val roleReaders: Map<String, @Composable () -> Color> = mapOf(
    "primitives-colors-background-0" to { KozmosThemeTokens.primitivesColorsBackground0 },
    "primitives-colors-background-50" to { KozmosThemeTokens.primitivesColorsBackground50 },
    "primitives-colors-background-100" to { KozmosThemeTokens.primitivesColorsBackground100 },
    "primitives-colors-background-200" to { KozmosThemeTokens.primitivesColorsBackground200 },
    "primitives-colors-background-300" to { KozmosThemeTokens.primitivesColorsBackground300 },
    "primitives-colors-background-400" to { KozmosThemeTokens.primitivesColorsBackground400 },
    "primitives-colors-background-500" to { KozmosThemeTokens.primitivesColorsBackground500 },
    "primitives-colors-foreground-0" to { KozmosThemeTokens.primitivesColorsForeground0 },
    "primitives-colors-foreground-100" to { KozmosThemeTokens.primitivesColorsForeground100 },
    "primitives-colors-foreground-300" to { KozmosThemeTokens.primitivesColorsForeground300 },
    "primitives-colors-foreground-400" to { KozmosThemeTokens.primitivesColorsForeground400 },
    "primitives-colors-foreground-500" to { KozmosThemeTokens.primitivesColorsForeground500 },
    "primitives-colors-foreground-1000" to { KozmosThemeTokens.primitivesColorsForeground1000 },
    "primitives-colors-theme-0" to { KozmosThemeTokens.primitivesColorsTheme0 },
    "primitives-colors-theme-200" to { KozmosThemeTokens.primitivesColorsTheme200 },
    // Theme 500 as a fill: the themed button's own token, which is theme 500's
    // and which a part here draws it by (decision 59).
    "primitives-colors-theme-500" to { KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle },
    // And by its own token, as the visitor's bubble is.
    "primitives-colors-theme-500-itself" to { KozmosThemeTokens.primitivesColorsTheme500 },
    "primitives-colors-theme-600" to { KozmosThemeTokens.primitivesColorsTheme600 },
    "primitives-colors-theme-700" to { KozmosThemeTokens.primitivesColorsTheme700 },
    "primitives-colors-emotional-danger-600" to { KozmosThemeTokens.primitivesColorsEmotionalDanger600 },
    "primitives-colors-emotional-success-800" to { KozmosThemeTokens.primitivesColorsEmotionalSuccess800 },
    "semantics-accent-fill" to { KozmosThemeTokens.semanticsAccentFill },
    "semantics-border-input" to { KozmosThemeTokens.semanticsBorderInput },
    "semantics-border-subtle" to { KozmosThemeTokens.semanticsBorderSubtle },
    "semantics-data-yellow" to { KozmosThemeTokens.semanticsDataYellow },
    "semantics-disabled-fill" to { KozmosThemeTokens.semanticsDisabledFill },
    "semantics-disabled-foreground" to { KozmosThemeTokens.semanticsDisabledForeground },
    "semantics-emotion-danger-text" to { KozmosThemeTokens.semanticsEmotionDangerText },
    "semantics-emotion-alert-fill" to { KozmosThemeTokens.semanticsEmotionAlertFill },
    "semantics-emotion-alert-on-fill" to { KozmosThemeTokens.semanticsEmotionAlertOnfill },
    "semantics-emotion-alert-surface" to { KozmosThemeTokens.semanticsEmotionAlertSurface },
    "semantics-emotion-alert-on-surface" to { KozmosThemeTokens.semanticsEmotionAlertOnsurface },
    "semantics-emotion-alert-text" to { KozmosThemeTokens.semanticsEmotionAlertText },
    "semantics-emotion-informative-surface" to { KozmosThemeTokens.semanticsEmotionInformativeSurface },
    "semantics-emotion-informative-on-surface" to { KozmosThemeTokens.semanticsEmotionInformativeOnsurface },
    "semantics-emotion-success-text" to { KozmosThemeTokens.semanticsEmotionSuccessText },
    "semantics-emotion-themed-text" to { KozmosThemeTokens.semanticsEmotionThemedText },
    "semantics-emotion-themed-surface" to { KozmosThemeTokens.semanticsEmotionThemedSurface },
    "semantics-emotion-themed-on-surface" to { KozmosThemeTokens.semanticsEmotionThemedOnsurface },
    "semantics-map-marker-dot" to { KozmosThemeTokens.semanticsMapMarkerDot },
    "semantics-map-marker-ring" to { KozmosThemeTokens.semanticsMapMarkerRing },
    "semantics-result-selected-surface" to { KozmosThemeTokens.semanticsResultSelectedSurface },
    "semantics-surface-300" to { KozmosThemeTokens.semanticsSurface300 },
    "components-primary-buttons-themed-button-foreground-content-idle" to { KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle },
    "components-primary-buttons-neutral-button-background-idle" to { KozmosThemeTokens.componentsPrimaryButtonsNeutralButtonBackgroundIdle },
    "components-primary-buttons-neutral-button-foreground-content-idle" to { KozmosThemeTokens.componentsPrimaryButtonsNeutralButtonForegroundContentIdle },
    "components-primary-buttons-danger-button-background-idle" to { KozmosThemeTokens.componentsPrimaryButtonsDangerButtonBackgroundIdle },
    "components-primary-buttons-danger-button-foreground-content-idle" to { KozmosThemeTokens.componentsPrimaryButtonsDangerButtonForegroundContentIdle },
    "components-secondary-buttons-themed-button-foreground-content-idle" to { KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle },
    "components-secondary-buttons-danger-button-foreground-content-idle" to { KozmosThemeTokens.componentsSecondaryButtonsDangerButtonForegroundContentIdle },
    "components-secondary-buttons-neutral-button-foreground-content-idle" to { KozmosThemeTokens.componentsSecondaryButtonsNeutralButtonForegroundContentIdle },
    "components-primary-buttons-neutral-button-foreground-content-idle" to { KozmosThemeTokens.componentsPrimaryButtonsNeutralButtonForegroundContentIdle }
)
