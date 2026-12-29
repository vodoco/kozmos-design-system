package com.kozmos.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.badge.KozmosBadgeVariant
import com.kozmos.components.badge.KozmosBadge
import com.kozmos.components.chip.KozmosChipVariant
import com.kozmos.components.chip.KozmosChip
import com.kozmos.components.counter.KozmosCounterTone
import com.kozmos.components.counter.KozmosCounter
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconColor
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.icon.resolveIconTint
import com.kozmos.components.routepreviewpanel.KozmosRoutePreviewPanel
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.tag.KozmosTag
import com.kozmos.components.tag.KozmosTagVariant
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosRouteReadiness
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import kotlin.math.roundToInt
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Compose draws what React's recipes draw (decision 256, the owner's ruling
 * of 13 Dec 2026) and what the status-colour audit of that day found it did
 * not (items 1, 2, 6 and 7). Each part is drawn on the page, background/0, at
 * twice the density, in light and dark, and read back: its fill, its words'
 * ink and its edge are the tokens React's recipe names, read through to the
 * token, and the words read 4.5:1 or more on the fill they are drawn on.
 *
 * - Tag `Secondary` is `bg-secondary text-secondary-foreground`
 *   (`packages/react/src/recipes/tag.ts`): background/200 under foreground/0.
 *   It was foreground/900 on background/100, 1.00:1 light and 1.02:1 dark.
 * - Tag `Outline` is `text-foreground` on no fill, edged in the container
 *   edge, `--semantics-border-subtle`. Its words were foreground/900, 1.27:1
 *   on white.
 * - Badge, Counter and Tag `Destructive` are `bg-destructive` under
 *   foreground/1000: danger 600. Badge and Counter drew the Button's danger
 *   fill, danger 700; Tag drew Data.Red, a chart colour.
 * - Badge `Secondary` is `bg-secondary text-secondary-foreground` and
 *   `Outline` `border border-input bg-background` under the page's words
 *   (decision 256, extended on 13 Dec). Secondary was the neutral Button's
 *   fill, background/300 in the dark; outline drew theme 700 words and edge.
 * - Chip `Destructive` at rest is danger 600 at 10 %, edged in it at 30 %,
 *   under danger's onSurface; selected, danger 600 edged in it under
 *   foreground/1000. At rest it drew danger 0 edged in danger 200 under the
 *   Button's danger words; selected, the Button's danger fill.
 * - Icon `Destructive` is `text-destructive-text`, the danger role; it drew
 *   danger 600.
 * - RoutePreviewPanel's alert slot is the alert emotion's surface under its
 *   onSurface words; it was alert 500 at 15 % under the page's words.
 * - RouteSummary's End is the filled destructive icon button React and
 *   SwiftUI draw: the danger Button's fill under its foreground. It was a bare
 *   X in danger 600 on the card.
 */
class KozmosRecipeParityPixelsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private class Drawn(val pixels: DrawnPixels, val tree: ReadSemantics, val scale: Float, val density: Float)

    private fun draw(dark: Boolean, content: @Composable () -> Unit): Drawn {
        var canvas = IntSize(1, 1)
        var density = 1f
        val tree = paparazzi.readSemantics {
            val base = LocalDensity.current
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalDensity provides Density(base.density * 2f, base.fontScale)
            ) {
                density = LocalDensity.current.density
                KozmosMaterialTheme {
                    Box(
                        Modifier.fillMaxSize()
                            .background(KozmosThemeTokens.primitivesColorsBackground0)
                            .onGloballyPositioned { canvas = it.size }
                    ) { Box(Modifier.padding(16.dp)) { content() } }
                }
            }
        }
        val pixels = DrawnPixels(checkNotNull(frames.last))
        return Drawn(pixels, tree, pixels.width.toFloat() / canvas.width, density)
    }

    /** The colour drawn [x]dp in from [box]'s start, on its centre line. */
    private fun Drawn.at(box: Rect, x: Float, y: Float = (box.bottom - box.top) / 2 / density): Int =
        pixels.argb(((box.left + x * density) * scale).roundToInt(), ((box.top + y * density) * scale).roundToInt())

    /** The commonest colour in [box] that is not [fill]: the ink drawn there. */
    private fun Drawn.inkIn(box: Rect, fill: Int): Int {
        val counts = HashMap<Int, Int>()
        for (y in (box.top * scale).roundToInt() until (box.bottom * scale).roundToInt()) {
            for (x in (box.left * scale).roundToInt() until (box.right * scale).roundToInt()) {
                val argb = pixels.argb(x, y)
                if (!DrawnPixels.matches(argb, fill, 40)) counts[argb] = (counts[argb] ?: 0) + 1
            }
        }
        return counts.maxByOrNull { it.value }?.key ?: fill
    }

    private fun Drawn.textBox(words: String): Rect = tree.unmerged.first { it.texts == listOf(words) }.frame

    private fun Drawn.tagged(tag: String): Rect = tree.unmerged.single { it.tag == tag }.frame

    private fun luminance(argb: Int): Double {
        fun channel(c: Int): Double = (c / 255.0).let { if (it <= 0.03928) it / 12.92 else Math.pow((it + 0.055) / 1.055, 2.4) }
        return 0.2126 * channel((argb shr 16) and 0xff) + 0.7152 * channel((argb shr 8) and 0xff) + 0.0722 * channel(argb and 0xff)
    }

    private fun contrast(a: Int, b: Int): Double {
        val (hi, lo) = listOf(luminance(a), luminance(b)).sortedDescending()
        return (hi + 0.05) / (lo + 0.05)
    }

    private fun mode(dark: Boolean) = if (dark) "dark" else "light"

    /** One part to read: its tag, its words, where its fill is, and what each should be. */
    private class Case(
        val tag: String,
        val words: String,
        val fillAt: Float,
        val fill: Int,
        val ink: Int,
        val edge: Int? = null
    )

    /**
     * Draws [parts] in each theme and checks each [Case] they give: the fill
     * [Case.fillAt] dp in on the centre line, the words' ink, the edge half a
     * dp in, and the words' ratio on the fill as drawn.
     */
    private fun check(parts: @Composable (MutableList<Case>) -> Unit) {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val cases = mutableListOf<Case>()
            val drawn = draw(dark) {
                cases.clear()
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) { parts(cases) }
            }
            for (case in cases) {
                val name = "${mode(dark)} ${case.tag}"
                val box = drawn.tagged(case.tag)
                val fill = drawn.at(box, case.fillAt)
                val ink = drawn.inkIn(drawn.textBox(case.words), fill)
                val ratio = contrast(fill, ink)
                println("Recipe parity, $name: fill ${DrawnPixels.hex(fill)}, words ${DrawnPixels.hex(ink)}, ${"%.2f".format(ratio)}:1")
                if (!DrawnPixels.matches(fill, case.fill, 3)) wrong += "$name: the fill is ${DrawnPixels.hex(fill)}, not ${DrawnPixels.hex(case.fill)}"
                if (!DrawnPixels.matches(ink, case.ink, 8)) wrong += "$name: the words are ${DrawnPixels.hex(ink)}, not ${DrawnPixels.hex(case.ink)}"
                if (ratio < 4.5) wrong += "$name: the words read ${"%.2f".format(ratio)}:1 on the fill, under 4.5:1"
                case.edge?.let { want ->
                    val edge = drawn.at(box, 0.5f)
                    if (!DrawnPixels.matches(edge, want, 12)) wrong += "$name: the edge is ${DrawnPixels.hex(edge)}, not ${DrawnPixels.hex(want)}"
                }
            }
        }
        assertTrue(wrong.joinToString("; "), wrong.isEmpty())
    }

    /** Audit items 1 and 2: Tag's secondary and outline words were invisible. */
    @Test fun tagSecondaryAndOutlineAreReactsAndReadOnTheirFillInBothThemes() = check { cases ->
        cases += Case("Tag secondary", "Overridden", 4f,
            KozmosThemeTokens.primitivesColorsBackground200.toArgb(), KozmosThemeTokens.primitivesColorsForeground0.toArgb())
        KozmosTag(text = "Overridden", variant = KozmosTagVariant.Secondary, modifier = Modifier.testTag("Tag secondary"))
        cases += Case("Tag outline", "Default", 4f,
            KozmosThemeTokens.primitivesColorsBackground0.toArgb(), KozmosThemeTokens.primitivesColorsForeground0.toArgb(),
            edge = KozmosThemeTokens.semanticsBorderSubtle.toArgb())
        KozmosTag(text = "Default", variant = KozmosTagVariant.Outline, modifier = Modifier.testTag("Tag outline"))
    }

    /** Decision 256: Tag, Badge and Counter destructive are React's danger fill under foreground/1000. */
    @Test fun destructiveTagBadgeAndCounterAreDanger600UnderForeground1000InBothThemes() = check { cases ->
        val fill = KozmosThemeTokens.primitivesColorsEmotionalDanger600.toArgb()
        val ink = KozmosThemeTokens.primitivesColorsForeground1000.toArgb()
        cases += Case("Tag destructive", "Blocked", 4f, fill, ink)
        KozmosTag(text = "Blocked", variant = KozmosTagVariant.Destructive, modifier = Modifier.testTag("Tag destructive"))
        cases += Case("Badge destructive", "Closed", 6f, fill, ink)
        KozmosBadge(text = "Closed", variant = KozmosBadgeVariant.Destructive, modifier = Modifier.testTag("Badge destructive"))
        cases += Case("Counter destructive", "128", 3f, fill, ink)
        KozmosCounter(text = "128", tone = KozmosCounterTone.Destructive, modifier = Modifier.testTag("Counter destructive"))
    }

    /**
     * Decision 256, extended by the owner on 13 Dec: Badge `Secondary` is
     * React's `bg-secondary text-secondary-foreground`, background/200 under
     * foreground/0; `Outline` is `border border-input bg-background` under the
     * page's words, foreground/0, edged in the input edge.
     */
    @Test fun badgeSecondaryAndOutlineAreReactsInBothThemes() = check { cases ->
        val ink = KozmosThemeTokens.primitivesColorsForeground0.toArgb()
        cases += Case("Badge secondary", "Draft", 6f, KozmosThemeTokens.primitivesColorsBackground200.toArgb(), ink)
        KozmosBadge(text = "Draft", variant = KozmosBadgeVariant.Secondary, modifier = Modifier.testTag("Badge secondary"))
        cases += Case("Badge outline", "Optional", 6f, KozmosThemeTokens.primitivesColorsBackground0.toArgb(), ink,
            edge = KozmosThemeTokens.semanticsBorderInput.toArgb())
        KozmosBadge(text = "Optional", variant = KozmosBadgeVariant.Outline, modifier = Modifier.testTag("Badge outline"))
    }

    /** Decision 256: Chip destructive, at rest and selected, is React's recipe. */
    @Test fun destructiveChipIsReactsRecipeAtRestAndSelectedInBothThemes() = check { cases ->
        val page = KozmosThemeTokens.primitivesColorsBackground0
        val danger = KozmosThemeTokens.primitivesColorsEmotionalDanger600
        val tint = danger.copy(alpha = 0.1f).compositeOver(page)
        cases += Case("Chip destructive", "Remove all", 6f, tint.toArgb(),
            KozmosThemeTokens.semanticsEmotionDangerOnsurface.toArgb(),
            edge = danger.copy(alpha = 0.3f).compositeOver(tint).toArgb())
        KozmosChip(text = "Remove all", variant = KozmosChipVariant.Destructive, modifier = Modifier.testTag("Chip destructive"), onClick = {})
        cases += Case("Chip destructive selected", "Remove some", 6f, danger.toArgb(),
            KozmosThemeTokens.primitivesColorsForeground1000.toArgb(), edge = danger.toArgb())
        KozmosChip(text = "Remove some", variant = KozmosChipVariant.Destructive, selected = true,
            modifier = Modifier.testTag("Chip destructive selected"), onClick = {})
    }

    /** Decision 256: Icon destructive is the danger role, React's `text-destructive-text`. */
    @Test fun iconDestructiveIsTheDangerRoleInBothThemes() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            var tint = 0
            var role = 0
            val drawn = draw(dark) {
                tint = resolveIconTint(KozmosIconColor.Destructive).toArgb()
                role = KozmosThemeTokens.semanticsEmotionDangerText.toArgb()
                KozmosIcon(name = "bluetooth-off", size = KozmosIconSize.Xl, color = KozmosIconColor.Destructive,
                    modifier = Modifier.testTag("icon"))
            }
            if (tint != role) wrong += "${mode(dark)}: Icon destructive is ${DrawnPixels.hex(tint)}, not the danger role ${DrawnPixels.hex(role)}"
            val box = drawn.tagged("icon")
            var inked = 0
            for (y in (box.top * drawn.scale).roundToInt() until (box.bottom * drawn.scale).roundToInt()) {
                for (x in (box.left * drawn.scale).roundToInt() until (box.right * drawn.scale).roundToInt()) {
                    if (DrawnPixels.matches(drawn.pixels.argb(x, y), role, 6)) inked++
                }
            }
            if (inked < 20) wrong += "${mode(dark)}: $inked pixels of the icon are the danger role ${DrawnPixels.hex(role)}"
        }
        assertTrue(wrong.joinToString("; "), wrong.isEmpty())
    }

    /** Audit item 6: the alert slot is the alert emotion's surface under its onSurface words. */
    @Test fun routePreviewAlertSlotIsTheAlertSurfaceUnderItsOnSurfaceWordsInBothThemes() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            var surface = 0
            var onSurface = 0
            val drawn = draw(dark) {
                surface = KozmosThemeTokens.semanticsEmotionAlertSurface.toArgb()
                onSurface = KozmosThemeTokens.semanticsEmotionAlertOnsurface.toArgb()
                Box(Modifier.width(360.dp)) {
                    KozmosRoutePreviewPanel(
                        destinationName = "Gate 12", options = emptyList(), status = KozmosRouteReadiness.Idle,
                        backLabel = "Back", continueLabel = "Continue",
                        onOptionSelect = {}, onBack = {}, onContinue = {},
                        alert = { Text("Step-free route unavailable") }
                    )
                }
            }
            val words = drawn.textBox("Step-free route unavailable")
            // Beside the words, inside the slot's 12dp of padding.
            val fill = drawn.pixels.argb(((words.left - 6 * drawn.density) * drawn.scale).roundToInt(),
                ((words.top + words.bottom) / 2 * drawn.scale).roundToInt())
            // The slot: every pixel of its fill, and the words' ink inside it.
            var x0 = Int.MAX_VALUE; var y0 = Int.MAX_VALUE; var x1 = -1; var y1 = -1
            for (y in 0 until drawn.pixels.height) for (x in 0 until drawn.pixels.width) {
                if (DrawnPixels.matches(drawn.pixels.argb(x, y), fill, 2)) {
                    x0 = minOf(x0, x); y0 = minOf(y0, y); x1 = maxOf(x1, x); y1 = maxOf(y1, y)
                }
            }
            val ink = drawn.inkIn(Rect(x0 / drawn.scale, y0 / drawn.scale, (x1 + 1) / drawn.scale, (y1 + 1) / drawn.scale), fill)
            val ratio = contrast(fill, ink)
            println("Recipe parity, ${mode(dark)} RoutePreviewPanel alert: fill ${DrawnPixels.hex(fill)}, words ${DrawnPixels.hex(ink)}, ${"%.2f".format(ratio)}:1")
            if (!DrawnPixels.matches(fill, surface, 3)) wrong += "${mode(dark)}: the alert's fill is ${DrawnPixels.hex(fill)}, not its surface ${DrawnPixels.hex(surface)}"
            if (!DrawnPixels.matches(ink, onSurface, 8)) wrong += "${mode(dark)}: the alert's words are ${DrawnPixels.hex(ink)}, not its onSurface ${DrawnPixels.hex(onSurface)}"
            if (ratio < 4.5) wrong += "${mode(dark)}: the alert's words read ${"%.2f".format(ratio)}:1"
        }
        assertTrue(wrong.joinToString("; "), wrong.isEmpty())
    }

    /**
     * Audit item 7: RouteSummary's End is the filled destructive icon button
     * React (`variant="destructive" size="icon"`) and SwiftUI
     * (`KozmosIconButton(variant: .destructive)`) draw: the danger Button's
     * fill, 48 square (decision 314), under its foreground.
     */
    @Test fun routeSummaryEndIsTheFilledDestructiveIconButtonInBothThemes() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            var fill = 0
            var ink = 0
            val drawn = draw(dark) {
                fill = KozmosThemeTokens.componentsPrimaryButtonsDangerButtonBackgroundIdle.toArgb()
                ink = KozmosThemeTokens.componentsPrimaryButtonsDangerButtonForegroundContentIdle.toArgb()
                Box(Modifier.width(360.dp)) {
                    KozmosRouteSummary(etaText = "4 min", distanceText = "201 m", onEndRoute = {})
                }
            }
            val end = drawn.tree.named("End route").bounds
            val centreX = (end.left + end.right) / 2
            val centreY = (end.top + end.bottom) / 2
            // Below the 20dp glyph and inside the 48dp square: 14dp under the centre.
            val under = drawn.pixels.argb((centreX * drawn.scale).roundToInt(),
                ((centreY + 14 * drawn.density) * drawn.scale).roundToInt())
            // 20dp from the centre on its middle line: still on it, 4dp inside its edge.
            val side = drawn.pixels.argb(((centreX - 20 * drawn.density) * drawn.scale).roundToInt(),
                (centreY * drawn.scale).roundToInt())
            val glyph = Rect(centreX - 8 * drawn.density, centreY - 8 * drawn.density,
                centreX + 8 * drawn.density, centreY + 8 * drawn.density)
            val mark = drawn.inkIn(glyph, under)
            println("Recipe parity, ${mode(dark)} RouteSummary End: fill ${DrawnPixels.hex(under)}, beside ${DrawnPixels.hex(side)}, mark ${DrawnPixels.hex(mark)}")
            if (!DrawnPixels.matches(under, fill, 3)) wrong += "${mode(dark)}: under End's mark is ${DrawnPixels.hex(under)}, not the danger fill ${DrawnPixels.hex(fill)}"
            if (!DrawnPixels.matches(side, fill, 3)) wrong += "${mode(dark)}: End's disc is not 44 across: ${DrawnPixels.hex(side)} 20dp from its centre"
            if (!DrawnPixels.matches(mark, ink, 8)) wrong += "${mode(dark)}: End's mark is ${DrawnPixels.hex(mark)}, not the danger foreground ${DrawnPixels.hex(ink)}"
        }
        assertTrue(wrong.joinToString("; "), wrong.isEmpty())
    }
}
