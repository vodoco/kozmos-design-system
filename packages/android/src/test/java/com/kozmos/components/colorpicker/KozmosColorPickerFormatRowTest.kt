package com.kozmos.components.colorpicker

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs

/**
 * The open colour picker's format row, as React's flex row lays it out: the
 * format's Select 72 wide, then a box of 44 for each value, a hex's of 96, 8
 * apart, each wider where its text is; the boxes share what is left evenly, so
 * the row fills the panel, and those that find no room fill the next line. It
 * was as wide as its texts, with a "%" after the opacity's box.
 *
 * Read off the laid-out tree (`FormatRowReading`): a part's box is its layout
 * node's outermost bounds, its text the node's own, and whether the text is
 * cut or broken comes from the layout result its semantics give TalkBack.
 * Theme cannot move a part, so each case is read in both, and right to left is
 * read from the inline start, so it must match left to right.
 */
class KozmosColorPickerFormatRowTest {
    @get:Rule val paparazzi = formatRowPaparazzi()

    private val widths = listOf(320f, 343f, 359f, 390f, 430f)
    private val largeText = listOf(1.3f, 1.5f, 2f)

    /** The default colour, and one whose channels are all three digits wide. */
    private val values = listOf("#135BEC", "#FFEEDD")

    private fun words(format: KozmosColorPickerFormat, value: String): List<String> = when (value to format) {
        "#135BEC" to KozmosColorPickerFormat.Hsl -> listOf("HSL", "220", "85", "50")
        "#135BEC" to KozmosColorPickerFormat.Rgb -> listOf("RGB", "19", "91", "236")
        "#135BEC" to KozmosColorPickerFormat.Hex -> listOf("HEX", "#135BEC")
        "#FFEEDD" to KozmosColorPickerFormat.Hsl -> listOf("HSL", "30", "100", "93")
        "#FFEEDD" to KozmosColorPickerFormat.Rgb -> listOf("RGB", "255", "238", "221")
        "#FFEEDD" to KozmosColorPickerFormat.Hex -> listOf("HEX", "#FFEEDD")
        else -> error("no words for $value $format")
    } + "100"

    private fun names(format: KozmosColorPickerFormat): List<String> = listOf("Color format") + when (format) {
        KozmosColorPickerFormat.Hex -> listOf("Hex value")
        KozmosColorPickerFormat.Rgb -> listOf("Red value", "Green value", "Blue value")
        KozmosColorPickerFormat.Hsl -> listOf("Hue value", "Saturation value", "Lightness value")
    } + "Opacity value"

    private class Case(val row: FormatRow, val value: String, val dark: Boolean) {
        override fun toString(): String = "${row.format} ${value}${if (dark) " dark" else ""} at ${row.width}dp, " +
            "font scale ${row.fontScale}, ${if (row.rtl) "right to left" else "left to right"}"
    }

    /** Every width, format, direction, theme and colour at [fontScale]. */
    private fun cases(fontScale: Float): List<Case> =
        values.flatMap { value ->
            KozmosColorPickerFormat.values().flatMap { format ->
                widths.flatMap { width ->
                    listOf(false, true).flatMap { rtl ->
                        listOf(false, true).map { dark ->
                            Case(paparazzi.formatRow(width, fontScale, rtl, format, dark = dark, value = value), value, dark)
                        }
                    }
                }
            }
        }

    private val FormatRow.gap: Float get() = rounded(8f)

    /** How wide a part is before the boxes share the rest: 72, 96 or 44, or its text and what is round it. */
    private fun FormatRow.wanted(index: Int): Float {
        val text = parts[index].textOneLineWidth
        return when {
            // Its chevron, 16, 8 after the word.
            index == 0 -> maxOf(rounded(72f), text + 2 * rounded(9f) + rounded(8f) + rounded(16f))
            format == KozmosColorPickerFormat.Hex && index == 1 -> maxOf(rounded(96f), text + 2 * rounded(9f))
            else -> maxOf(rounded(44f), text + 2 * rounded(9f))
        }
    }

    /** The parts by line, as flex breaks them. */
    private fun FormatRow.broken(): List<List<Int>> {
        val room = innerEnd - innerStart + 0.01f
        val out = mutableListOf<MutableList<Int>>()
        for (index in parts.indices) {
            val line = out.lastOrNull()
            if (line == null || line.sumOf { wanted(it).toDouble() } + gap * line.size + wanted(index) > room) out += mutableListOf(index) else line += index
        }
        return out
    }

    private fun near(expected: Float, actual: Float, within: Float = 0.01f) = abs(expected - actual) <= within

    /** Each line from the panel's start to its end, the boxes sharing its room, and each text in the middle of its box. */
    private fun layoutProblems(case: Case): List<String> {
        val row = case.row
        val problems = mutableListOf<String>()
        val expected = row.broken()
        val laidOut = row.lines.map { line -> line.map { row.parts.indexOf(it) } }
        if (laidOut != expected) return listOf("$case: lines $laidOut, not $expected")
        val pixel = 1.01f / row.px
        expected.forEachIndexed { at, line ->
            val boxes = line.filter { it > 0 }
            val left = row.innerEnd - row.innerStart - line.sumOf { row.wanted(it).toDouble() }.toFloat() - row.gap * (line.size - 1)
            var x = row.innerStart
            line.forEach { index ->
                val part = row.parts[index]
                val width = row.wanted(index) + if (index > 0) left / boxes.size else 0f
                if (!near(width, part.width, pixel)) problems += "\"${part.words}\" is ${part.width}dp, not $width"
                if (!near(x, part.start, pixel * line.size)) problems += "\"${part.words}\" starts at ${part.start}, not $x"
                x += width + row.gap
            }
            if (boxes.isNotEmpty() && !near(row.innerEnd, row.parts[line.last()].end)) problems += "line ${at + 1} ends at ${row.parts[line.last()].end}, not ${row.innerEnd}"
            val tall = line.map { row.parts[it].height }
            val text = line.maxOf { row.parts[it].linesHeight }
            if (tall.any { !near(tall.first(), it, pixel) }) problems += "line ${at + 1}'s boxes are $tall tall"
            if (!near(maxOf(row.rounded(36f), text + 2 * row.rounded(6f)), tall.first(), pixel)) problems += "line ${at + 1} is ${tall.first()} tall for $text of text"
        }
        row.parts.drop(1).forEach {
            val over = it.textTop - it.top
            val under = it.bottom - (it.textTop + it.textHeight)
            if (!near(over, under, pixel)) problems += "\"${it.words}\" text is $over under its box's top and $under over its foot"
            val before = it.textStart - it.start
            val after = it.end - (it.textStart + it.textWidth)
            if (!near(before, after, pixel)) problems += "\"${it.words}\" text is $before from its box's start and $after from its end"
            if (it.monospaced || it.features != "tnum") problems += "\"${it.words}\" is not in the text's face with tabular digits"
        }
        return problems.map { "$case: $it" }
    }

    /** Every part holds its text on one line, uncut, inside the panel. */
    private fun holdingProblems(case: Case): List<String> {
        val row = case.row
        val problems = mutableListOf<String>()
        row.parts.forEach { part ->
            val name = "\"${part.words}\""
            if (part.lines != 1) problems += "$name breaks over ${part.lines} lines"
            if (part.overflows) problems += "$name is cut: ${part.linesHeight}dp of text in ${part.textHeight}"
            if (part.start < row.innerStart - 0.01f || part.end > row.innerEnd + 0.01f) problems += "$name is ${part.start}–${part.end}, outside the panel's ${row.innerStart}–${row.innerEnd}"
            if (part.top <= row.above || part.bottom >= row.below) problems += "$name is ${part.top}–${part.bottom}, over the slider or the palette's list"
        }
        return problems.map { "$case: $it" }
    }

    /**
     * What TalkBack reads, and in what order: each part by its name, as
     * React's fields are, with the value it shows; every value's box is typed
     * in, and the Select is not.
     */
    private fun readingProblems(case: Case): List<String> {
        val row = case.row
        val expected = words(row.format, case.value)
        val problems = mutableListOf<String>()
        if (row.parts.map { it.words } != expected) problems += "composed ${row.parts.map { it.words }}"
        val read = row.lines.flatten().map { it.words }
        if (read != expected) problems += "read by place as $read"
        if (row.spoken.map { it.words } != expected) problems += "TalkBack is given ${row.spoken.map { it.words }}"
        if (row.spoken.map { it.typed } != expected.indices.map { it > 0 }) problems += "typed in ${row.spoken.map { it.typed }}"
        if (row.spoken.map { it.description } != names(row.format)) problems += "names ${row.spoken.map { it.description }}"
        if (row.spoken.drop(1).map { it.state } != expected.drop(1)) problems += "values ${row.spoken.map { it.state }}"
        return problems.map { "$case: $it" }
    }

    @Test
    fun theRowFillsThePanelOnOneLine() {
        val cases = cases(1f)
        val problems = cases.flatMap { case ->
            (if (case.row.broken().size == 1) emptyList() else listOf("$case: does not fit on one line")) +
                layoutProblems(case) + holdingProblems(case) + readingProblems(case)
        }
        assertTrue(problems.joinToString("\n"), problems.isEmpty())
        // 16 under the opacity's track: 12, and the 4 the web gives a finger.
        val hsl = cases.first { it.value == "#135BEC" && it.row.format == KozmosColorPickerFormat.Hsl }.row
        assertEquals("under the opacity's words, 6, its track's 20 and 16", 42f, hsl.parts.first().top - hsl.above, 0.75f)
        assertEquals("over the palette's word, 12 and what is over it", 12f + 8f, hsl.below - hsl.parts.first().bottom, 0.75f)
    }

    /**
     * From font scale 1.3 every box holds its text: on one line, uncut, and
     * inside the panel, the row broken where it finds no room.
     */
    @Test
    fun atLargeTextEveryBoxHoldsItsTextAndTheRowWraps() {
        val all = largeText.flatMap(::cases)
        val problems = all.flatMap { holdingProblems(it) + layoutProblems(it) }
        assertTrue(problems.joinToString("\n"), problems.isEmpty())
        fun lines(format: KozmosColorPickerFormat) = all.first {
            it.value == "#135BEC" && it.row.format == format && it.row.fontScale == 2f && it.row.width < 321f && !it.row.rtl
        }.row.lines.map { line -> line.map { it.words } }
        assertEquals(listOf(listOf("HSL", "220", "85", "50"), listOf("100")), lines(KozmosColorPickerFormat.Hsl))
        assertEquals(listOf(listOf("HEX", "#135BEC"), listOf("100")), lines(KozmosColorPickerFormat.Hex))
        // Where it wrapped, it wrapped somewhere: the test is not passing on
        // rows that all fit.
        assertTrue(all.count { it.row.broken().size > 1 } > 0)
    }

    /** TalkBack is given the same words, in reading order, whether the row is one line or wrapped, in either direction. */
    @Test
    fun theRowIsReadInTheOrderItIsComposed() {
        val problems = listOf(1f, 2f).flatMap { scale -> cases(scale).flatMap(::readingProblems) }
        assertTrue(problems.joinToString("\n"), problems.isEmpty())
    }
}
