package com.kozmos.components.looks

import android.view.View
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.LayoutInfo
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Density
import com.kozmos.components.dialogWindows
import com.kozmos.components.iconbutton.iconButtonCounterStyle
import com.kozmos.components.live
import com.kozmos.components.locationpin.pinNumberStyle
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButton
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButtonLabelPlacement
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButtonPresentation
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.popupWindows
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import java.io.File
import kotlin.math.abs
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Every text of every part, at the size, line and weight it has on the web and
 * the iPhone (decision 300): `scripts/component-looks/text.json`, the one table
 * the three platforms are held to. Each part is drawn and its words are read
 * back as they were laid out.
 *
 * A row that nothing here draws fails [everyRowOfTheTableIsHeld], so a part
 * added to the table is a part to add to [textTableParts], or a reason to
 * write in [notDrawnHere].
 */
class KozmosTextTableTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private data class Type(val size: Float, val line: Float, val weight: Int) {
        override fun toString() = "$size/$line/$weight"
    }

    private val table: Map<String, Type> by lazy {
        val file = generateSequence(File("").absoluteFile) { it.parentFile }
            .map { File(it, "scripts/component-looks/text.json") }.first { it.exists() }
        val rows = linkedMapOf<String, Type>()
        var part = ""
        file.readLines().forEach { line ->
            val row = Regex("""^ {6}"(.+?)": \{ "size": ([\d.]+), "line": ([\d.]+), "weight": (\d+) },?$""").find(line)
            if (row != null) {
                val (piece, size, height, weight) = row.destructured
                rows["$part: $piece"] = Type(size.toFloat(), height.toFloat(), weight.toInt())
            } else {
                Regex("""^ {4}"(.+?)": \{$""").find(line)?.let { part = it.groupValues[1] }
            }
        }
        // Written another way, a row would be passed over and never missed.
        assertEquals("every row of the table is read", Regex("\"size\":").findAll(file.readText()).count(), rows.size)
        rows
    }

    /**
     * The rows no part here draws as a text on its own line, each with why.
     * The last two are held below, by the style they are drawn in.
     */
    private val notDrawnHere = mapOf(
        "BottomSheet: title" to "the sheet's words are the app's: Compose's has no title of its own",
        "BottomSheet: description" to "the sheet's words are the app's: Compose's has no description of its own",
        "FileUpload: instruction" to "Compose's field says its action alone: a phone has no file to drag",
        "FileUpload: limits" to "Compose's field does not say its largest file: an app does, in `helperText`",
        "POIDetailPanel: fact label" to "Compose draws a fact's icon for its label, which TalkBack says",
        "POIMediaGallery: unavailable" to "Compose leaves a photo that did not load out, and draws no words for it",
        "MapControlButton: label" to "its line is a box: aMapControlsLinesAreSixteenApart",
        "IconButton: counter" to "drawn, not laid out: aDrawnNumberIsTheTables",
        "LocationPin: number" to "drawn, not laid out: aDrawnNumberIsTheTables"
    )

    /** Numbers in a pill, which sit in the pill's own height whatever their line. */
    private val linesOfTheirOwn = setOf("Counter: number small", "Tree: section count")

    @Test fun everyRowOfTheTableIsHeld() {
        val held = textTableParts.flatMap { part -> part.pieces.map { "${part.name}: ${it.piece}" } }
        assertEquals("rows no part is held to", emptyList<String>(), table.keys.filter { it !in held && it !in notDrawnHere })
        assertEquals("rows held here that the table does not have", emptyList<String>(), (held + notDrawnHere.keys).filter { it !in table })
        assertEquals("rows both held and said not to be", emptyList<String>(), held.filter { it in notDrawnHere })
    }

    @Test fun everyTextIsTheTables() {
        val wrong = mutableListOf<String>()
        for (part in textTableParts) {
            val texts = laidOut(part.draw)
            for (piece in part.pieces) {
                val row = "${part.name}: ${piece.piece}"
                val meant = table[row] ?: continue
                val drawn = texts.firstNotNullOfOrNull { it.typeOf(piece.words) }
                if (drawn == null) {
                    wrong += "$row: \"${piece.words}\" is not among ${texts.map { it.text.text }}"
                } else if (drawn.copy(line = if (row in linesOfTheirOwn) meant.line else drawn.line) != meant) {
                    wrong += "$row: \"${piece.words}\" is $drawn, not $meant"
                }
            }
        }
        assertEquals("${wrong.size} of ${table.size} rows", "", wrong.joinToString("\n"))
    }

    /** A pin's and an icon button's number, drawn on a canvas: the style each is drawn in. */
    @Test fun aDrawnNumberIsTheTables() {
        var counter: TextStyle? = null
        laidOut { counter = iconButtonCounterStyle() }
        val pin = pinNumberStyle(Density(2f, 1f))
        for ((row, style) in listOf("IconButton: counter" to counter!!, "LocationPin: number" to pin)) {
            val meant = table.getValue(row)
            assertEquals(row, meant.size to meant.weight, style.fontSize.value to style.fontWeight?.weight)
        }
    }

    /** Its words keep their own taller line, so a g keeps its tail; the lines are boxes, as far apart as the table's. */
    @Test fun aMapControlsLinesAreSixteenApart() {
        val meant = table.getValue("MapControlButton: label")
        val texts = laidOut {
            KozmosMapControlButton(
                "Focus", {}, stateLabel = "Off",
                presentation = KozmosMapControlButtonPresentation.Labelled,
                labelPlacement = KozmosMapControlButtonLabelPlacement.Stacked
            )
        }
        val (name, state) = listOf("Focus", "Off").map { words -> texts.first { it.text.text == words } }
        assertEquals(meant.size to meant.weight, name.style.fontSize.value to name.style.fontWeight?.weight)
        assertEquals(meant.line, (state.top - name.top) / name.density, 0.5f)
    }

    /** A text as it was laid out: its words, the style they were given, and its top and height, in pixels. */
    private class LaidOut(val text: AnnotatedString, val style: TextStyle, val top: Float, val height: Int, val density: Float) {
        /**
         * The type [words] are drawn in, with what a span over them changes;
         * null when they are not here. Its line is the one they stand on: a
         * style can ask for 20 and have Material's font padding trim it to 19.
         */
        fun typeOf(words: String): Type? {
            val at = text.text.indexOf(words)
            if (at < 0 || (text.text != words && text.spanStyles.isEmpty())) return null
            val spans = text.spanStyles.filter { it.start <= at && it.end >= at + words.length }.map { it.item }
            val drawn = spans.fold(style) { own, span -> own.merge(span) }
            val size = drawn.fontSize.value
            // The ring's line is a share of its size.
            val line = drawn.lineHeight.let { if (it.isEm) (it.value * size).roundToInt().toFloat() else it.value }
            val stands = height / density / (height / density / line).roundToInt().coerceAtLeast(1)
            return Type(size, if (abs(stands - line) <= 0.5f) line else (stands * 10).roundToInt() / 10f, drawn.fontWeight?.weight ?: 400)
        }
    }

    /** Every text [content] lays out, in its own window and in the popups and dialogs it opens. */
    private fun laidOut(content: @Composable () -> Unit): List<LaidOut> {
        var read = emptyList<LaidOut>()
        paparazzi.live(durationMillis = 400, content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f) { Box { content() } }
            }
        }) {
            frames(4)
            val windows = listOf(view) + popupWindows(view.rootView) + dialogWindows(view.rootView)
            read = windows.distinct().flatMap(::textsOf)
        }
        return read
    }

    /**
     * The texts of one window. By their nodes rather than their semantics: a
     * part that says its words itself clears the semantics of the text that
     * draws them. A field's words are only in its semantics.
     */
    private fun textsOf(view: View): List<LaidOut> {
        val root = (view as ViewRootForTest).semanticsOwner.unmergedRootSemanticsNode
        fun flat(node: SemanticsNode): List<SemanticsNode> = listOf(node) + node.children.flatMap(::flat)
        val fields = flat(root).associate { node ->
            val results = mutableListOf<TextLayoutResult>()
            node.config.getOrNull(SemanticsActions.GetTextLayoutResult)?.action?.invoke(results)
            node.layoutInfo to results.firstOrNull()
        }
        val out = mutableListOf<LaidOut>()
        fun walk(node: LayoutInfo) {
            if (!node.isPlaced) return
            val modifiers = node.getModifierInfo()
            val drawn = modifiers.firstOrNull { it.modifier.javaClass.simpleName in TEXT_ELEMENTS }
            val field = fields[node]
            if (drawn != null) {
                val text = drawn.modifier.read("text")
                // kozmosTightLine's box, just outside the text's layer, where
                // the part gives the words one; else the line they stand on.
                // Not another file's layout: a card's title also has the space
                // that brings it level with the button in the card's corner.
                val tight = modifiers.getOrNull(modifiers.indexOf(drawn) - 2)
                    ?.takeIf { it.modifier.javaClass.simpleName == "LayoutElement" }
                    ?.takeIf { "KozmosTypographyKt" in it.modifier.read("measure").javaClass.name }?.coordinates
                val line = tight?.size?.height ?: field?.lineHeight() ?: drawn.coordinates.size.height
                out += LaidOut(
                    text as? AnnotatedString ?: AnnotatedString(text as String),
                    drawn.modifier.read("style") as TextStyle,
                    (tight ?: drawn.coordinates).top(), line, node.density.density
                )
            } else if (field != null) {
                val input = field.layoutInput
                out += LaidOut(input.text, input.style, node.coordinates.top(), field.lineHeight(), node.density.density)
            }
            node.children().forEach(::walk)
        }
        walk(root.layoutInfo)
        return out
    }

    private fun TextLayoutResult.lineHeight(): Int = (getLineBottom(0) - getLineTop(0)).roundToInt()

    private fun LayoutCoordinates.top(): Float = localToRoot(Offset.Zero).y

    /** What Compose keeps to itself: a text element's words and style, and a node's children. */
    private fun Any.read(field: String): Any =
        javaClass.getDeclaredField(field).apply { isAccessible = true }.get(this)

    private fun LayoutInfo.children(): List<LayoutInfo> =
        (javaClass.methods.first { it.name == "getChildren\$ui_release" }.invoke(this) as List<*>).filterIsInstance<LayoutInfo>()

    private companion object {
        val TEXT_ELEMENTS = setOf("TextStringSimpleElement", "TextAnnotatedStringElement", "SelectableTextAnnotatedStringElement")
    }
}
