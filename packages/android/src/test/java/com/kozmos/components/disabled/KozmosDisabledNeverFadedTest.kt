package com.kozmos.components.disabled

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * What is disabled is drawn in the disabled greys and never faded (decision
 * 301). `KozmosControlTableTest` reads each part of the shared table as it is
 * drawn; this reads the sources, so a part the table does not have yet cannot
 * fade itself unseen: every opacity in the package that is not a plain number
 * is one of [kept], with why, or it is named here.
 */
class KozmosDisabledNeverFadedTest {
    private val sources: List<Pair<String, String>> by lazy {
        val folder = generateSequence(File("").absoluteFile) { it.parentFile }
            .flatMap { sequenceOf(File(it, "src/main/java/com/kozmos/components"), File(it, "packages/android/src/main/java/com/kozmos/components")) }
            .first { it.exists() }
        folder.walkTopDown().filter { it.extension == "kt" && !it.name.endsWith(".figma.kt") }
            .map { it.name to it.readText().replace(Regex("""(?s)/\*.*?\*/"""), "").replace(Regex("""(?m)//.*$"""), "") }.toList()
    }

    /** An opacity set by something other than a number: a modifier's, a layer's or a drawing's. */
    private val opacity = Regex("""(?:\.alpha\(|\.fadedWithShadow\(|(?<!copy\()\balpha = )(?!\d)[^\n]*|\.copy\(alpha = if[^\n]*|(?<=if \()[^\n]*\.alpha\(\d[^\n]*""")

    /** What is drawn less than whole, and why it is not a disabled part's. */
    private val kept = mapOf(
        "ColorPicker.kt: alpha = alpha," to "the opacity being picked",
        "CompletionBurst.kt: alpha = out.value" to "the sparks on their way out",
        "DonutChart.kt: alpha = if (read == null" to "a donut's other parts while one is read",
        "Drawer.kt: alpha = move?.shaded" to "the page's dim, on its way in or out",
        "FloorSelector.kt: .alpha(if (visible) 1f else 0f)" to "the arrow for floors out of sight, there or not",
        "Hotspot.kt: alpha = (paint.alpha * opacity).roundToInt()" to "a ripple going out, and the circle that stays",
        "ImageCropper.kt" to "the photo being cropped has no grey of ours",
        "LayeredGlyph.kt" to "an icon's own layers",
        "LocationPin.kt: .alpha(KozmosDisabled.pictureAlpha(enabled))" to "a logo has no grey of ours",
        "MapControlButton.kt: .alpha(if (isLoading) 0f else 1f)" to "the icon a spinner stands in for",
        "MenuPopup.kt: alpha = shown" to "a menu on its way in or out",
        "PlotChart.kt: alpha = if (value == 0.0)" to "a chart's gridlines, lighter than the line at zero",
        "POIResultCard.kt: .alpha(KozmosDisabled.pictureAlpha(available, KozmosDisabled.ResultPicture))" to "a place's photo has no grey of ours",
        "Radio.kt: .alpha(KozmosDisabled.pictureAlpha(enabled))" to "a card's or a tile's media is a picture as often as an icon",
        "SearchBar.kt: .alpha(if (clearTakesPress) 1f else KozmosDisabled.Clear)" to "the bar's own ruling, decision 267",
        "SpriteIcon.kt: .alpha(LocalKozmosPictureAlpha.current)" to "a picture in a disabled card or tile has no grey of ours",
        "Table.kt" to "a row's highlight, going out",
        "Tree.kt: alpha = strength }" to "a row's actions on their way in or out",
        "TourStep.kt" to "a step on its way in",
        "UserLocationMarker.kt" to "the visitor's pulse"
    )

    @Test fun nothingDisabledIsFaded() {
        assertTrue("the package's sources are read", sources.size > 150)
        val fades = sources.flatMap { (file, text) -> opacity.findAll(text).map { "$file: ${it.value.trim()}" } }
        assertEquals("", fades.filter { fade -> kept.keys.none { fade.startsWith(it) } }.joinToString("\n"))
        assertEquals("kept, and no longer there", emptyList<String>(), kept.keys.filter { key -> fades.none { it.startsWith(key) } })
    }

    /** Material fades what it is told is disabled: a part that hands it `enabled` names the colours it draws it in. */
    @Test fun nothingIsLeftToMaterialToFade() {
        val parts = listOf("DropdownMenuItem", "IconButton", "OutlinedButton", "OutlinedIconButton", "TextButton", "OutlinedTextField", "TextField", "Slider", "Checkbox", "TriStateCheckbox", "RadioButton", "Switch")
        val left = sources.flatMap { (file, text) ->
            parts.flatMap { part ->
                Regex("""(?<![\w.])$part\(""").findAll(text).map { it.range.last }.map { call(text, it) }
                    .filter { Regex("""\benabled = (?!true\b)""").containsMatchIn(it) && !it.contains("disabled") && !it.contains("colors = ") && !it.contains("track = ") }
                    .map { "$file: $part leaves its disabled look to Material" }
            }
        }
        assertEquals("", left.joinToString("\n"))
    }

    /** A call's own words, from its bracket to the one that closes it. */
    private fun call(text: String, from: Int): String {
        var open = 0
        for (at in from until text.length) {
            if (text[at] == '(') open++
            if (text[at] == ')' && --open == 0) return text.substring(from, at)
        }
        return text.substring(from)
    }
}
