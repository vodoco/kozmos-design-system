package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.PartDrawing
import com.kozmos.components.accordion.KozmosAccordion
import com.kozmos.components.accordion.KozmosAccordionContent
import com.kozmos.components.accordion.KozmosAccordionItem
import com.kozmos.components.accordion.KozmosAccordionTrigger
import com.kozmos.components.alert.KozmosAlert
import com.kozmos.components.alert.KozmosAlertContent
import com.kozmos.components.alert.KozmosAlertDescription
import com.kozmos.components.alert.KozmosAlertIcon
import com.kozmos.components.alert.KozmosAlertTitle
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.dialog.KozmosDialogPanel
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.pagination.KozmosPagination
import com.kozmos.components.pagination.KozmosPaginationEllipsis
import com.kozmos.components.pagination.KozmosPaginationLink
import com.kozmos.components.pagination.KozmosPaginationPrevious
import com.kozmos.components.stepper.KozmosStepper
import com.kozmos.components.tabs.KozmosTabs
import com.kozmos.components.tabs.KozmosTabsList
import com.kozmos.components.tabs.KozmosTabsTrigger
import com.kozmos.components.timeline.KozmosTimeline
import com.kozmos.components.timeline.KozmosTimelineDensity
import com.kozmos.components.timeline.KozmosTimelineDescription
import com.kozmos.components.timeline.KozmosTimelineItem
import com.kozmos.components.timeline.KozmosTimelineTime
import com.kozmos.components.timeline.KozmosTimelineTitle
import com.kozmos.components.toast.KozmosToastStore
import com.kozmos.components.toast.KozmosToaster
import com.kozmos.components.toast.toast
import com.kozmos.components.tree.KozmosTree
import com.kozmos.components.tree.KozmosTreeDensity
import com.kozmos.components.tree.KozmosTreeNode
import kotlin.math.abs
import kotlin.time.Duration

/**
 * A part of the table as Compose draws it: [draw] in a state, by its name in
 * the table, and where in the drawing its box, its words and its mark are.
 */
internal class ListPart(
    val name: String,
    /** Where the part's own box is. */
    val box: ListDrawing.() -> Rect? = { null },
    /** Its words, by which they are found, in a state. */
    val words: (String) -> String? = { null },
    /** Where its mark is drawn, and nothing else is. */
    val mark: ListDrawing.() -> Rect? = { null },
    /** The icon its mark is, whose own drawing says how large it is drawn; null, the mark is all of its box. */
    val icon: ImageVector? = null,
    /** The distances the table names. */
    val measures: ListDrawing.() -> Map<String, Float> = { emptyMap() },
    val draw: @Composable (String) -> Unit
)

/** A drawing of a part in the room it was given, in either reading direction. */
internal class ListDrawing(val drawing: PartDrawing, val state: String, val rtl: Boolean, val role: (String) -> Int) {
    private val controls = ControlDrawing(drawing, ControlState("rest"), role)

    val room: Rect = tagged(Whole)!!

    fun tagged(tag: String): Rect? = drawing.tree.unmerged.firstOrNull { it.tag == tag }?.let(drawing::boxOf)

    /** From the start edge of the room to [x]. */
    fun start(x: Float) = if (rtl) room.right - x else x - room.left

    /** Between two boxes in a row, [first] the nearer the start. */
    fun between(first: Rect, second: Rect) = if (rtl) first.left - second.right else second.left - first.right

    fun wordsOf(words: String) = controls.wordsOf(words)

    fun words(words: String): Rect = checkNotNull(wordsOf(words)) { "\"$words\" is not among ${drawing.tree.unmerged.flatMap { it.texts }}" }.first

    fun drawnIn(within: Rect, role: String): Rect? = controls.drawnIn(within, role)

    fun drawnIn(within: Rect, page: Int = drawing.page): Rect? = controls.drawnIn(within, page)

    fun button(words: String): Rect = checkNotNull(node { it.role == Role.Button && it.texts.any { text -> text == words } }) { "no button \"$words\"" }

    fun node(which: (com.kozmos.components.ReadNode) -> Boolean): Rect? = controls.node(which)

    fun nodes(which: (com.kozmos.components.ReadNode) -> Boolean): List<Rect> = drawing.tree.merged.filter { it.placed && which(it) }.map(drawing::boxOf)
}

/** What a part is drawn in: all the room there is for it. */
internal const val Whole = "room"

private const val Subtle = "semantics-border-subtle"
private const val Theme600 = "primitives-colors-theme-600"

/** The box between the start of the first of two things in a row and the end of the other, whichever way it is read. */
private fun across(a: Rect, b: Rect) = Rect(minOf(a.right, b.right), minOf(a.top, b.top), maxOf(a.left, b.left), maxOf(a.bottom, b.bottom))

@Composable private fun Notice() = KozmosAlert {
    KozmosAlertIcon(customIcon = WholeIcon)
    KozmosAlertContent {
        KozmosAlertTitle("Level 3 is closed")
        KozmosAlertDescription("It opens again on Monday")
    }
}

/** What is drawn in an alert before its words, inside its line. */
private val alertsMark: ListDrawing.() -> Rect? = {
    val title = words("Level 3 is closed")
    // Clear of the curve of the alert's own corner.
    val (top, bottom) = room.top + 8f to room.top + 60f
    drawnIn(if (rtl) Rect(title.right + 1f, top, room.right - 8f, bottom) else Rect(room.left + 8f, top, title.left - 1f, bottom), drawing.at(room.center.x, room.top + 4f))
}

@Composable private fun Question(state: String) = KozmosAccordion {
    val open = if (state == "open") "a" else null
    KozmosAccordionItem(disabled = state == "disabled") {
        KozmosAccordionTrigger("a", open, {}, "When is the desk open?", loading = state == "loading")
        KozmosAccordionContent("a", open) { Text("From nine to six") }
    }
}

private val question: ListDrawing.() -> Rect? = { node { it.role == Role.Button } }

@Composable private fun Steps() = KozmosStepper(listOf("Building", "Level", "Room"), currentStep = 1)

/** The line from one step's circle, 32 round over its name, to the next one's: after a step that is done, or the current one. */
private val stepsLine: ListDrawing.() -> Rect? = {
    val (a, b) = (if (state == "done") listOf("Building", "Level") else listOf("Level", "Room")).map { words(it).center.x }
        .map { Rect(it - 16.5f, 0f, it + 16.5f, 32f) }
    drawnIn(across(a, b))
}

private val events = listOf("Created", "Reviewed", "Published")

@Composable private fun Events(state: String) = KozmosTimeline(density = if (state == "compact") KozmosTimelineDensity.Compact else KozmosTimelineDensity.Default) {
    events.forEachIndexed { index, title ->
        KozmosTimelineItem(isLast = index == events.lastIndex) {
            if (state != "no time") KozmosTimelineTime("1$index:00")
            KozmosTimelineTitle(title)
            KozmosTimelineDescription("Line $index about it")
        }
    }
}

/** What is drawn before a timeline's words in a role's colour, to its own edges. */
private fun ListDrawing.beforeTheWords(role: String, top: Float, bottom: Float): Rect? {
    val words = words("Created")
    return drawnIn(if (rtl) Rect(words.right + 1f, top, room.right + 1f, bottom) else Rect(room.left - 1f, top, words.left - 1f, bottom), role)
        ?.let { drawnIn(it.inflate(0.6f)) }
}

private fun ListDrawing.eventsWords(index: Int): List<Rect> =
    listOf("1$index:00", events[index], "Line $index").mapNotNull { wordsOf(it)?.first }

private fun ListDrawing.dot(index: Int): Rect? = eventsWords(index).let { beforeTheWords(Theme600, it.first().top - 4f, it.last().bottom) }

private val timelineMeasures: ListDrawing.() -> Map<String, Float> = {
    val (first, second, last) = events.indices.map { eventsWords(it) }
    val dots = events.indices.map { dot(it) ?: Rect.Zero }
    val line = beforeTheWords(Subtle, dots[0].bottom, dots[1].top) ?: Rect.Zero
    check(beforeTheWords(Subtle, dots[2].bottom, last.last().bottom + 40f) == null) { "the last event draws a line" }
    mapOf(
        "dot" to start(dots[0].center.x),
        "words" to start(if (rtl) first[0].right else first[0].left),
        "dotOffLine" to dots.zip(listOf(first, second, last)).map { (dot, words) -> dot.center.y - words[0].center.y }.maxByOrNull(::abs)!!,
        "lineGap" to listOf(line.top - dots[0].bottom, dots[1].top - line.bottom).maxByOrNull { abs(it - 4f) }!!,
        "between" to first.zipWithNext { above, below -> below.top - above.bottom }.max(),
        "under" to second.first().top - first.last().bottom
    )
}

/** Notices, questions, steps and what happened when. */
private val notices = listOf(
    ListPart(
        "Alert", words = { "Level 3 is closed" }, mark = alertsMark,
        measures = {
            val (title, mark) = words("Level 3 is closed") to (alertsMark() ?: Rect.Zero)
            mapOf(
                "markToWords" to between(mark, title),
                "between" to words("It opens").top - title.bottom,
                "level" to mark.center.y - title.center.y
            )
        }
    ) { Notice() },
    ListPart("Alert description", words = { "It opens again on Monday" }) { Notice() },
    ListPart(
        "Accordion", box = question, words = { "When is the desk open?" }, icon = KozmosPointrIcons.ChevronDown,
        mark = { question()?.let { box -> drawnIn(if (rtl) Rect(box.left - 1f, box.top + 8f, box.left + 22f, box.bottom - 8f) else Rect(box.right - 22f, box.top + 8f, box.right + 1f, box.bottom - 8f)) } }
    ) { Question(it) },
    ListPart(
        "Accordion answer", words = { "From nine to six" },
        measures = {
            val answer = words("From nine")
            mapOf("under" to (drawnIn(Rect(room.center.x, answer.bottom, room.right, answer.bottom + 40f), Subtle)?.top ?: Float.NaN) - (answer.center.y + 10f))
        }
    ) { Question("open") },
    ListPart("Stepper line", box = stepsLine, measures = { mapOf("level" to (stepsLine()?.center?.y ?: Float.NaN) - words("2").center.y) }) { Steps() },
    ListPart("Timeline", measures = timelineMeasures) { Events(it) },
    ListPart("Timeline dot", box = { dot(0) }) { Events(it) },
    ListPart("Timeline line", box = { beforeTheWords(Subtle, dot(0)!!.bottom, dot(1)!!.top) }) { Events(it) },
    ListPart("Timeline time", words = { "10:00" }) { Events(it) },
    ListPart("Timeline title", words = { "Created" }) { Events(it) },
    ListPart("Timeline description", words = { "Line 0 about it" }) { Events(it) }
)

/**
 * The row of pages: Previous, a page, the current one and more pages. The
 * table's "disabled" is a page and a Previous that take no press.
 */
@Composable private fun Pages(state: String) = KozmosPagination {
    val enabled = state != "disabled"
    KozmosPaginationPrevious({}, enabled = enabled)
    KozmosPaginationLink("1", onClick = {}, enabled = enabled)
    KozmosPaginationLink("2", isActive = true, onClick = {})
    KozmosPaginationEllipsis()
}

private fun ListDrawing.pressable(words: String): Rect = checkNotNull(node { it.click != null && words in it.texts }) { "nothing to press says \"$words\"" }

private val morePages: ListDrawing.() -> Rect? = { node { it.description == "..." } }

/** Moving about. */
private val ways = listOf(
    ListPart("Pagination page", box = { pressable(if (state == "current") "2" else "1") }, words = { if (it == "current") "2" else "1" }, measures = {
        // Its dots are drawn in the middle of a box 36 wide, which takes no press.
        val dots = morePages()!!.center.x.let { Rect(it - 18f, 0f, it + 18f, 44f) }
        val row = listOf(pressable("Previous"), pressable("1"), pressable("2"), dots)
        mapOf(
            "apart" to row.zipWithNext(::between).maxByOrNull { abs(it - 4f) }!!,
            "offCentre" to (row.minOf { it.left } + row.maxOf { it.right }) / 2 - room.center.x
        )
    }) { Pages(it) },
    ListPart(
        "Pagination previous", box = { pressable("Previous") }, words = { "Previous" }, icon = KozmosPointrIcons.ChevronLeft,
        mark = {
            val (all, words) = pressable("Previous") to words("Previous")
            val fill = drawing.at(all.center.x, all.top + 3f)
            drawnIn(if (rtl) Rect(words.right + 1f, all.top + 12f, all.right - 4f, all.bottom - 12f) else Rect(all.left + 4f, all.top + 12f, words.left - 1f, all.bottom - 12f), fill)
        }
    ) { Pages(it) },
    ListPart("Pagination more pages", mark = { morePages()?.let { drawnIn(it.inflate(3f)) } }, icon = KozmosPointrIcons.DotsHorizontal) { Pages(it) }
)

/** What a dialog's two actions say: the table's own words where they are too long for one row. */
private fun answers(state: String) =
    if (state == "long labels") "Keep it and go back to the list" to "Delete it and every pin on it" else "Keep it" to "Delete"

private const val Panel = "panel"

/** What a [KozmosToaster] shows, with no motion, over a page 400 tall. */
@Composable internal fun Toasts(vararg titles: String, height: Int = 400) {
    remember {
        KozmosToastStore.reset()
        titles.forEach { toast(it, duration = Duration.INFINITE) }
    }
    CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f) { Box(Modifier.fillMaxWidth().height(height.dp).testTag(Panel)) { KozmosToaster() } }
}

internal val toastsShown: ListDrawing.() -> List<Rect> = { drawing.tree.unmerged.filter { it.liveRegion != null }.map(drawing::boxOf).sortedBy { it.top } }

/** What is laid over the page. */
private val overlays = listOf(
    ListPart("Dialog footer", measures = {
        val (keep, delete) = answers(state).let { button(it.first) to button(it.second) }
        val rows = if (abs(keep.center.y - delete.center.y) < 1f) 1 else 2
        check(rows == 1 || delete.top < keep.top) { "the main action is not on top" }
        // A button takes a press 2 past its drawing, above and below.
        val (above, below) = if (delete.top < keep.top) delete to keep else keep to delete
        // Inside the dialog's line and its 16.
        val contents = tagged(Panel)!!.deflate(17f)
        mapOf(
            "apart" to if (rows == 1) between(keep, delete) else below.top - above.bottom + (above.height - 44f) / 2 + (below.height - 44f) / 2,
            "end" to listOf(keep, delete).map { if (rtl) it.left - contents.left else contents.right - it.right }.let { if (rows == 1) it[1] else it.maxByOrNull(::abs)!! },
            "rows" to rows.toFloat()
        )
    }) {
        val (keep, delete) = answers(it)
        KozmosDialogPanel(
            {}, KozmosDialogContent("Delete this map?", "Its pins go too", primaryActionText = delete, secondaryActionText = keep),
            Modifier.testTag(Panel), {}, {}
        )
    },
    ListPart("Toast", measures = {
        val (page, toast) = tagged(Panel)!! to toastsShown().single()
        mapOf("start" to start(if (rtl) toast.right else toast.left), "end" to page.width - start(if (rtl) toast.left else toast.right), "bottom" to page.bottom - toast.bottom)
    }) { Toasts("Link copied") }
)

private val floors = listOf(KozmosTreeNode("a", "Ground"), KozmosTreeNode("b", "First"))

/** What a reader moves through. */
private val places = listOf(
    ListPart("Tabs", box = { tagged(Panel) }, measures = {
        nodes { it.role == Role.Tab }.map { it.width }.let { mapOf("widestLessNarrowest" to it.max() - it.min()) }
    }) {
        KozmosTabs { KozmosTabsList(Modifier.testTag(Panel)) { listOf("Map", "Directions", "Saved").forEach { KozmosTabsTrigger(it, it, "Map", {}) } } }
    },
    ListPart("Tree row", box = { node { "Ground" in it.texts && it.click != null } }) {
        Box(Modifier.height(120.dp)) { KozmosTree(floors, density = if (it == "compact") KozmosTreeDensity.Compact else KozmosTreeDensity.Default) }
    }
)

internal val listTableParts: List<ListPart> = notices + ways + places + overlays
