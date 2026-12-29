package com.kozmos.components.theme

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.kozmos.components.accordion.KozmosAccordionTrigger
import com.kozmos.components.badge.KozmosBadge
import com.kozmos.components.categoryfield.KozmosCategoryField
import com.kozmos.components.chip.KozmosChip
import com.kozmos.components.chip.KozmosChipSize
import com.kozmos.components.counter.KozmosCounter
import com.kozmos.components.counter.KozmosCounterSize
import com.kozmos.components.descriptionlist.KozmosDescriptionListItem
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.dialog.KozmosDialogPanel
import com.kozmos.components.drawer.KozmosDrawer
import com.kozmos.components.drawer.KozmosDrawerPlacement
import com.kozmos.components.emptystate.KozmosEmptyState
import com.kozmos.components.heading.KozmosHeading
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.menu.KozmosMenuItems
import com.kozmos.components.readSemantics
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tooltip.KozmosTooltipSide
import com.kozmos.components.tooltip.TooltipBubble
import com.kozmos.components.tree.KozmosTreeItem
import com.kozmos.components.tree.KozmosTreeNode
import com.kozmos.components.tree.TreeCount
import com.kozmos.tokens.KozmosTypography
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The line and the tracking of every text a part sizes for itself, or gave no
 * style at all. Material's `Text` keeps the style round it, 16 on 24 with 0.5
 * of tracking, so a wrapped 36 heading set its lines 24 apart, one over the
 * other, a 14 caption 24, and a Dialog's title drew as body text.
 *
 * Read in Kozmos's theme and in an app's own `MaterialTheme`: a part's words
 * are the part's, whatever theme is round it.
 */
class KozmosTypeLinesTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private data class Words(val text: String, val size: Int, val line: Number, val weight: FontWeight? = null)

    private class Part(val name: String, vararg val words: Words, val draw: @Composable () -> Unit)

    private val parts = KozmosHeadingLevel.entries.zip(listOf(40, 36, 32, 28, 28, 24)) { level, line ->
        Part("Heading $level", Words("Terminal 1", level.fontSize, line)) { KozmosHeading("Terminal 1", level = level) }
    } + listOf(
        Part("Badge", Words("New", 14, 20)) { KozmosBadge("New") },
        Part("Chip", Words("Food", 14, 20)) { KozmosChip("Food") },
        Part("small Chip", Words("Food", 12, 16)) { KozmosChip("Food", size = KozmosChipSize.Sm) },
        Part("Counter", Words("8", 12, 16)) { KozmosCounter("8") },
        Part("small Counter", Words("8", 11, 14)) { KozmosCounter("8", size = KozmosCounterSize.Sm) },
        Part("SegmentedControl", Words("Map", 14, 20), Words("List", 14, 20)) {
            KozmosSegmentedControl(options = listOf("Map", "List"), selectedIndex = 0, onOptionSelected = {})
        },
        Part("CategoryField", Words("Coffee", 15, 22.5), Words("8", 12, 16)) {
            KozmosCategoryField(label = "Coffee", count = 8, onClear = {})
        },
        Part("DescriptionList", Words("Opened", 12, 16)) { KozmosDescriptionListItem("Opened") {} },
        Part("EmptyState", Words("No places", 16, 24), Words("Try another word.", 14, 20)) {
            KozmosEmptyState(title = "No places", description = "Try another word.")
        },
        Part("Tree's count", Words("8", 12, 16)) { TreeCount(8) },
        Part("Tree's meta", Words("Published", 12, 16)) {
            KozmosTreeItem(KozmosTreeNode(id = "a", name = "Terminal 1", meta = "Published"), depth = 0)
        },
        // The parts below gave their words no style: Figma's.
        Part("Accordion", Words("Opening hours", 16, 24, FontWeight.Medium)) {
            KozmosAccordionTrigger(value = "a", selectedValue = null, onValueChange = {}, title = "Opening hours")
        },
        Part(
            "Dialog",
            Words("Leave the route?", 18, 24, FontWeight.SemiBold),
            Words("You are nearly there.", 14, 22.75, FontWeight.Normal),
            Words("The route is not kept.", 16, 24, FontWeight.Normal)
        ) {
            KozmosDialogPanel(
                onDismissRequest = {},
                content = KozmosDialogContent("Leave the route?", "You are nearly there.", "The route is not kept.")
            )
        },
        Part(
            "Drawer",
            Words("Filters", 18, 24, FontWeight.SemiBold),
            Words("What to show.", 14, 20, FontWeight.Normal),
            Words("Everything is on.", 16, 24, FontWeight.Normal)
        ) {
            KozmosDrawer(
                open = true, onDismissRequest = {}, title = "Filters", description = "What to show.",
                bodyText = "Everything is on.", placement = KozmosDrawerPlacement.Inline
            ) {}
        },
        Part("Menu", Words("Map", 14, 20, FontWeight.SemiBold)) {
            Column { KozmosMenuItems(KozmosMenuContent(items = listOf(KozmosMenuItem("Share")), label = "Map"), {}, {}) }
        },
        Part("Tooltip", Words("Your location", 14, 20, FontWeight.Normal)) {
            TooltipBubble("Your location", KozmosTooltipSide.Top)
        }
    )

    @Test fun aPartsWordsSitOnTheirOwnSizesLineWithNoTracking() {
        val wrong = mutableListOf<String>()
        val themes = listOf<Pair<String, @Composable (@Composable () -> Unit) -> Unit>>(
            "Kozmos's theme" to { KozmosMaterialTheme(content = it) },
            "an app's own" to { MaterialTheme(content = it) }
        )
        for ((theme, wrap) in themes) for (part in parts) {
            val nodes = paparazzi.readSemantics { wrap { Box { part.draw() } } }.unmerged.filter { it.textLayout != null }
            for (words in part.words) {
                val node = nodes.firstOrNull { words.text in it.texts }
                assertTrue("${part.name}: \"${words.text}\" is not drawn", node != null)
                val style = node!!.textLayout!!.layoutInput.style
                val drawn = "${style.fontSize.value}/${style.lineHeight.value}, tracking ${style.letterSpacing.value}" +
                    if (words.weight != null) ", ${style.fontWeight?.weight ?: 400}" else ""
                val meant = "${words.size.toFloat()}/${words.line.toFloat()}, tracking 0.0" +
                    if (words.weight != null) ", ${words.weight.weight}" else ""
                if (drawn != meant) wrong += "$theme, ${part.name}, \"${words.text}\": $drawn, not $meant"
            }
        }
        assertEquals(emptyList<String>(), wrong)
    }

    @Test fun aWrappedHeadingsLinesDoNotOverlap() {
        val level = KozmosHeadingLevel.H1
        val node = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosHeading("Terminal 1 departures and arrivals, on every level of the building", level = level) }
        }.unmerged.first { it.textLayout != null }
        val layout = node.textLayout!!
        assertTrue("the heading needs three lines", layout.lineCount > 2)
        // The second line, clear of what the first's top and the last's foot are trimmed by.
        val apart = (layout.getLineBottom(1) - layout.getLineBottom(0)) / layout.layoutInput.density.density
        assertEquals("the lines are this far apart", 40f, apart, 0.5f)
    }

    @Test fun theScaleHasNoTrackingAndAnAppsOwnKeepsIts() {
        val scale = KozmosTypography.typography()
        val roles = with(scale) {
            listOf(
                displayLarge, displayMedium, displaySmall, headlineLarge, headlineMedium, headlineSmall,
                titleLarge, titleMedium, titleSmall, bodyLarge, bodyMedium, bodySmall, labelLarge, labelMedium, labelSmall
            )
        }
        assertEquals(List(15) { 0f }, roles.map { it.letterSpacing.value })
        assertEquals("11 on 14", 11.sp to 14.sp, scale.labelSmall.fontSize to scale.labelSmall.lineHeight)
        val own = Typography()
        val carried = KozmosTypography.typography(own)
        assertEquals(own.bodyLarge.letterSpacing, carried.bodyLarge.letterSpacing)
        assertEquals(own.labelSmall.lineHeight, carried.labelSmall.lineHeight)
    }
}
