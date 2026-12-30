package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.ReadNode
import com.kozmos.components.avatar.KozmosAvatar
import com.kozmos.components.avatar.KozmosAvatarSize
import com.kozmos.components.badge.KozmosBadge
import com.kozmos.components.badge.KozmosBadgeSize
import com.kozmos.components.badge.KozmosBadgeVariant
import com.kozmos.components.chip.KozmosChip
import com.kozmos.components.chip.KozmosChipGroup
import com.kozmos.components.chip.KozmosChipSize
import com.kozmos.components.chip.KozmosChipVariant
import com.kozmos.components.counter.KozmosCounter
import com.kozmos.components.counter.KozmosCounterSize
import com.kozmos.components.counter.KozmosCounterTone
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButton
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButtonSize
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonSize
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.link.KozmosLink
import com.kozmos.components.progress.KozmosProgress
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControlSize
import com.kozmos.components.separator.KozmosSeparator
import com.kozmos.components.separator.KozmosSeparatorOrientation
import com.kozmos.components.skeleton.KozmosSkeleton
import com.kozmos.components.skeleton.KozmosSkeletonShape
import com.kozmos.components.splitbutton.KozmosSplitButton
import com.kozmos.components.splitbutton.KozmosSplitContextMenuItem
import com.kozmos.components.togglebutton.KozmosToggleButton
import com.kozmos.components.togglebutton.KozmosToggleButtonSize
import com.kozmos.components.togglebutton.KozmosToggleButtonVariant
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle

/**
 * A small part of the table as Compose draws it: [draw] in a state, by its
 * name in the table, and where in the drawing its box, its words and its mark
 * are.
 */
internal class SmallPart(
    val name: String,
    /** Where the part's own box is, with nothing else that is drawn. */
    val box: ControlDrawing.() -> Rect? = { drawing.extent() },
    /** Its words, by which they are found. */
    val words: String? = null,
    /** Its mark, given its box and its fill. */
    val mark: ControlDrawing.(Rect, Int) -> Rect? = { _, _ -> null },
    /** The room it is given, for a side that takes all of it. */
    val room: Size = Size(148f, 148f),
    val zoom: Float = 2f,
    /** Its first corner stands in another's, or is square where it meets another. */
    val cornerAtTheRight: Boolean = false,
    /** What it is drawn on in a state: the page, but under a part in the page's own colour. */
    val ground: @Composable (String) -> Color = { KozmosThemeTokens.primitivesColorsBackground0 },
    val draw: @Composable (String) -> Unit
)

/** An icon that is all of its box, so where it is drawn is where it stands. */
internal val WholeIcon: ImageVector = ImageVector.Builder("Whole", 24.dp, 24.dp, 24f, 24f).apply {
    path(fill = SolidColor(Color.Black)) {
        moveTo(0f, 0f)
        horizontalLineTo(24f)
        verticalLineTo(24f)
        horizontalLineTo(0f)
        close()
    }
}.build()

/** The size of the text round a link, and its line. */
internal const val LinkTextSize = 18f

private val sizes = mapOf("small" to 0, "large" to 2)

private inline fun <reified T : Enum<T>> sizeOf(state: String, small: T, default: T, large: T): T =
    when (sizes[state]) {
        0 -> small
        2 -> large
        else -> default
    }

/** Where a text that starts with [words] draws them, and the node that does. */
internal fun ControlDrawing.wordsOf(words: String): Pair<Rect, ReadNode>? {
    val node = drawing.tree.unmerged.firstOrNull { it.placed && it.textLayout != null && it.texts.any { text -> text.startsWith(words) } } ?: return null
    val layout = node.textLayout!!
    val box = drawing.boxOf(node)
    val dp = box.width / node.frame.width
    // Letter by letter: right to left, a line of Latin words begins at its right end.
    val letters = words.indices.map(layout::getBoundingBox)
    return Rect(box.left + letters.minOf { it.left } * dp, box.top, box.left + letters.maxOf { it.right } * dp, box.bottom) to node
}

/** What is drawn on [fill] between the part's edge and the first of [words]. */
private fun beforeTheWords(words: String): ControlDrawing.(Rect, Int) -> Rect? = { box, fill ->
    wordsOf(words)?.let { (at) -> drawnIn(Rect(box.left + 5f, box.center.y - 9f, at.left - 1f, box.center.y + 9f), fill) }
}

/** A mixed mark's dash is 10.7 of its 16. */
private fun dashBefore(words: String): ControlDrawing.(Rect, Int) -> Rect? = { box, fill ->
    beforeTheWords(words)(box, fill)?.let { Rect(it.left - 16f / 6, it.center.y - 8f, it.right + 16f / 6, it.center.y + 8f) }
}

private fun badgeVariant(state: String) = KozmosBadgeVariant.entries.firstOrNull { it.name.lowercase() == state } ?: KozmosBadgeVariant.Default

@Composable private fun Split(state: String) =
    KozmosSplitButton("Publish", {}, listOf(KozmosSplitContextMenuItem("Save draft") {}), enabled = state != "disabled")

@Composable private fun Segments(state: String) = KozmosSegmentedControl(
    listOf("List", "Map"), 0, {},
    size = sizeOf(state, KozmosSegmentedControlSize.Sm, KozmosSegmentedControlSize.Default, KozmosSegmentedControlSize.Lg)
)

@Composable private fun Bar() = Box(Modifier.width(120.dp)) { KozmosProgress(0.4f) }

/**
 * A split button's menu half: from its end, over the chevron, to where what is
 * drawn is not its fill any more.
 */
private val menuHalf: ControlDrawing.() -> Rect? = {
    drawing.extent()?.let { all ->
        val y = all.top + 10f
        val fill = drawing.at(all.right - 4f, y)
        val from = generateSequence(all.right - 4f) { it - TableStep }.takeWhile { it > all.left && DrawnPixels.matches(drawing.at(it, y), fill, 6) }.last()
        Rect(from, all.top, all.right, all.bottom)
    }
}

/** The box a part was given a tag for, where nothing it draws says how large it is. */
private val tagged: ControlDrawing.() -> Rect? = { drawing.tree.unmerged.firstOrNull { it.tag == Tag }?.let(drawing::boxOf) }
private const val Tag = "part"

internal val smallPartTableParts: List<SmallPart> = listOf(
    SmallPart("Badge", words = "Level 2", box = tagged) {
        KozmosBadge("Level 2", badgeVariant(it), Modifier.testTag(Tag), size = sizeOf(it, KozmosBadgeSize.Sm, KozmosBadgeSize.Default, KozmosBadgeSize.Lg))
    },
    SmallPart(
        "Badge counter",
        words = "2",
        box = {
            // Round its number, on the badge's own fill.
            wordsOf("2")?.let { (at) -> drawnIn(Rect(at.center.x - 10.5f, at.center.y - 10.5f, at.center.x + 10.5f, at.center.y + 10.5f), drawing.at(6f, at.center.y)) }
        }
    ) { KozmosBadge("New", badgeVariant(it), counter = "2", showCounter = true) },
    SmallPart("Counter", words = "12", ground = { KozmosThemeTokens.primitivesColorsBackground100 }) { state ->
        KozmosCounter(
            "12",
            tone = KozmosCounterTone.entries.firstOrNull { it.name.lowercase() == state } ?: KozmosCounterTone.Neutral,
            size = if (state == "small") KozmosCounterSize.Sm else KozmosCounterSize.Default
        )
    },
    SmallPart(
        "Link",
        words = "opening hours",
        box = { wordsOf("opening hours")?.let { (_, node) -> drawing.boxOf(node) } },
        mark = { box, fill -> wordsOf("opening hours")?.let { (at) -> drawnIn(Rect(at.right + 3f, box.top, box.right + 2f, box.bottom), fill) } }
    ) {
        ProvideTextStyle(kozmosTextStyle(LinkTextSize.sp)) { KozmosLink("opening hours", {}, external = it == "external") }
    },
    SmallPart("Avatar", words = "AA") {
        KozmosAvatar(null, "AA", size = if (it == "small") KozmosAvatarSize.Sm else KozmosAvatarSize.Default)
    },
    SmallPart("Separator", room = Size(120f, 40f)) {
        Box(Modifier.size(120.dp, 40.dp)) {
            KozmosSeparator(orientation = if (it == "vertical") KozmosSeparatorOrientation.Vertical else KozmosSeparatorOrientation.Horizontal)
        }
    },
    SmallPart("ToggleButton", words = "Labels", mark = { box, fill -> (if (state.mixed) dashBefore("Labels") else beforeTheWords("Labels"))(box, fill) }) {
        KozmosToggleButton(
            checked = it == "on" || it == "outline-on", onCheckedChange = {}, label = "Labels", mixed = it == "mixed",
            icon = if (it == "rest" || it == "on") WholeIcon else null,
            variant = if (it.startsWith("outline")) KozmosToggleButtonVariant.Outline else KozmosToggleButtonVariant.Default,
            size = sizeOf(it, KozmosToggleButtonSize.Small, KozmosToggleButtonSize.Default, KozmosToggleButtonSize.Large)
        )
    },
    SmallPart(
        "IconButton",
        box = { node { it.description == "Add" } },
        mark = { box, fill -> drawnIn(Rect(box.center.x - 13f, box.center.y - 13f, box.center.x + 13f, box.center.y + 13f), fill) },
        // An outline one is filled with the page's own colour.
        ground = { if (it.startsWith("outline")) KozmosThemeTokens.primitivesColorsBackground200 else KozmosThemeTokens.primitivesColorsBackground0 }
    ) {
        val variant = it.removeSuffix("disabled").removeSuffix("-")
        KozmosIconButton(
            WholeIcon, {}, contentDescription = "Add", enabled = !it.endsWith("disabled"),
            variant = KozmosIconButtonVariant.entries.firstOrNull { known -> known.name.lowercase() == variant } ?: KozmosIconButtonVariant.Ghost,
            size = if (variant == "large") KozmosIconButtonSize.Lg else KozmosIconButtonSize.Default
        )
    },
    SmallPart("SplitButton", words = "Publish") { Split(it) },
    SmallPart(
        "SplitButton menu half", box = menuHalf, cornerAtTheRight = true,
        mark = { _, _ -> drawing.tree.unmerged.lastOrNull { it.description == "More options" }?.let(drawing::boxOf) }
    ) { Split(it) },
    SmallPart("SplitButton line", box = menuHalf) { Split(it) },
    SmallPart("Chip", words = "Cafes", mark = beforeTheWords("Cafes")) {
        KozmosChip(
            "Cafes", selected = it == "on", onClick = {},
            variant = if (it == "brand") KozmosChipVariant.Brand else KozmosChipVariant.Neutral,
            size = sizeOf(it, KozmosChipSize.Sm, KozmosChipSize.Default, KozmosChipSize.Lg),
            leadingIcon = if (it == "icon") ({ Icon(WholeIcon, contentDescription = null) }) else null
        )
    },
    SmallPart("ChipGroup", zoom = 1f) {
        KozmosChipGroup { listOf("Wheelchairs", "Baby changing", "Cafes", "Lockers", "Taxis").forEach { KozmosChip(it, onClick = {}) } }
    },
    SmallPart("SegmentedControl", words = "Map") { Segments(it) },
    SmallPart(
        "SegmentedControl chosen", words = "List", cornerAtTheRight = true,
        box = { node { it.role == Role.RadioButton && it.selected == true } }
    ) { Segments(it) },
    SmallPart("Progress bar", room = Size(120f, 148f), cornerAtTheRight = true) { Bar() },
    SmallPart(
        "Progress done",
        // What is not the bar's own fill, short of the bar's round end.
        box = { drawing.extent()?.let { all -> drawnIn(Rect(all.left, all.top, all.right - 20f, all.bottom), drawing.at(all.right - 8f, all.center.y)) } }
    ) { Bar() },
    SmallPart("Skeleton") { KozmosSkeleton(shape = if (it == "circle") KozmosSkeletonShape.Circle else KozmosSkeletonShape.Line) },
    SmallPart(
        "FloatingActionButton",
        // Its shadow is round it: the button is its semantics' own box.
        box = { node { it.description == "Add" } },
        mark = { box, fill -> drawnIn(Rect(box.center.x - 15f, box.center.y - 15f, box.center.x + 15f, box.center.y + 15f), fill) }
    ) {
        KozmosFloatingActionButton(
            {}, icon = WholeIcon, contentDescription = "Add",
            size = if (it == "small") KozmosFloatingActionButtonSize.Sm else KozmosFloatingActionButtonSize.Default
        )
    }
)
