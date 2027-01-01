package com.kozmos.components.treeselect

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.width
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.fieldwrapper.KozmosFieldDescription
import com.kozmos.components.fieldwrapper.KozmosFieldLabel
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.kozmosFieldLabelColor
import com.kozmos.components.fieldwrapper.kozmosFieldName
import com.kozmos.components.fieldwrapper.kozmosInError
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.listbox.kozmosOptionPanel
import com.kozmos.components.select.KozmosSelectPanel
import com.kozmos.components.select.SelectListHeight
import com.kozmos.components.select.SelectTriggerField
import com.kozmos.components.tree.KozmosTree
import com.kozmos.components.tree.KozmosTreeDensity
import com.kozmos.components.tree.KozmosTreeNode
import com.kozmos.components.tree.KozmosTreeStateLabels
import com.kozmos.components.tree.TreeChoice
import com.kozmos.components.tree.TreeDrawing
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions

/** Between two names of the path: drawn, and not said. Right to left it points the other way, as its letters do. */
private const val PathMark = " › "

/**
 * [names] as they are drawn. Right to left each is isolated (U+2068 to
 * U+2069), as the web's is a `bdi`, so the path runs from the right whatever
 * its letters: names in Latin letters would join into one run that reads from
 * the left, with the choice at the right. The two marks of direction after
 * each `›` have no width. Android, putting a line's runs in order, passes over
 * the second run after one it has turned, which left a name of two scripts in
 * the wrong order; that run is now one of these.
 */
internal fun drawnPath(names: List<String>, rtl: Boolean): String =
    if (rtl) names.joinToString("$PathMark\u200E\u200F") { "\u2068$it\u2069" } else names.joinToString(PathMark)

/** A tree needs more room than a short field gives it: the web's 16rem. */
private val PanelMinWidth = 256.dp

/**
 * A field that picks one item of a tree (GAP-322), React's `TreeSelect`: a
 * client's type under its sector, a place under its building. It is
 * `KozmosSelectTrigger`'s field, showing the names from the top of the tree to
 * the choice, and a [KozmosTree] in the panel a select opens. For a flat list
 * use `KozmosSelect`, or `KozmosCombobox` to search one; it has no search.
 *
 * [value] is the chosen node's `id`, or `""` for none, and one that is not in
 * [data] shows the [placeholder]. A path longer than the field is cut at its
 * start, so the choice itself is whole. [onValueChange] is given the id and
 * its node; the choice it has already closes the list and is no change.
 *
 * The list opens at the choice, with the branches over it open and its row in
 * view, and each row keeps a place for the choice's check at its end, after
 * the node's meta. A row draws its node's own icon: the folder and the file a
 * tree draws where a node says none are not drawn.
 *
 * Every row can be chosen, and a parent opens by its arrow. With [leavesOnly]
 * only a row with nothing under it can be, and a press anywhere on a parent
 * opens or closes it. A `disabled` node is never chosen. From a keyboard Up
 * and Down move through the rows, Right and Left open and close a branch,
 * letters find a row and Enter or Space chooses it; moving never chooses.
 *
 * It draws [label], [description] and [errorMessage] itself, and takes its
 * name from a `KozmosFieldWrapper` round it that hides its label. TalkBack
 * hears one drop-down named by its label, with the path as its value,
 * "Healthcare, Clinic". [readOnly], it has a read-only field's grey, its words
 * stay in full ink and it does not open; TalkBack says [readOnlyLabel].
 *
 * Whether the list is open is the field's own until [expanded] is given; it
 * asks [onExpandedChange] either way. Not [enabled] or [readOnly] it closes,
 * and stays closed when it can be used again.
 *
 * [stateLabels] is what TalkBack says of the list's rows in the app's own
 * words, as [KozmosTree] takes it; null, "Selected, Expanded" in English.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun KozmosTreeSelect(
    data: List<KozmosTreeNode>,
    value: String,
    onValueChange: (String, KozmosTreeNode) -> Unit,
    modifier: Modifier = Modifier,
    leavesOnly: Boolean = false,
    label: String? = null,
    placeholder: String = "Select option",
    description: String? = null,
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    error: Boolean = false,
    errorMessage: String? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    readOnlyLabel: String = KozmosFieldState.READ_ONLY_LABEL,
    expanded: Boolean? = null,
    defaultExpanded: Boolean = false,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    stateLabels: KozmosTreeStateLabels? = null
) {
    var held by rememberSaveable { mutableStateOf(defaultExpanded) }
    val opens = enabled && !readOnly
    val setExpanded: (Boolean) -> Unit = { next ->
        if (expanded == null) held = next
        onExpandedChange?.invoke(next)
    }
    LaunchedEffect(opens) { if (!opens && (expanded ?: held)) setExpanded(false) }

    val path = remember(data, value) { treePath(data, value) }
    val rows = remember(data) { withOwnIconsOnly(data) }
    val name = kozmosFieldName(label)
    val track = LocalKozmosAnalytics.current
    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)
    ) {
        if (!label.isNullOrBlank()) KozmosFieldLabel(
            text = label,
            required = required,
            color = kozmosFieldLabelColor(if (kozmosInError(error, errorMessage)) KozmosInputStatus.Error else KozmosInputStatus.Default),
            // The field carries this name; heard here too, it is said twice.
            modifier = Modifier.clearAndSetSemantics { }
        )
        KozmosFieldDescription(description)
        KozmosSelectPanel(
            expanded = (expanded ?: held) && opens,
            onExpandedChange = setExpanded,
            trigger = {
                SelectTriggerField(
                    value = path.lastOrNull()?.name,
                    placeholder = placeholder,
                    modifier = if (name == null) Modifier else Modifier.semantics { contentDescription = name },
                    enabled = enabled,
                    readOnly = readOnly,
                    error = error,
                    errorMessage = errorMessage,
                    required = required,
                    requiredLabel = requiredLabel,
                    height = Modifier.height(44.dp),
                    padding = PaddingValues(horizontal = KozmosDimensions.primitivesLayoutSpacing150),
                    readOnlyLabel = readOnlyLabel
                ) { color -> TreePath(path.map { it.name }, color) }
            },
            modifier = Modifier
        ) { surface, field ->
            // Drawn once the field's width is known, and so the list's own.
            field ?: return@KozmosSelectPanel
            KozmosTree(
                data = rows,
                modifier = surface
                    .width(with(LocalDensity.current) { maxOf(PanelMinWidth, field.width.toDp()) })
                    .exposedDropdownSize(matchTextFieldWidth = false)
                    .heightIn(max = SelectListHeight)
                    .kozmosOptionPanel(),
                density = KozmosTreeDensity.Compact,
                selectedIds = setOf(value),
                // The choice is made below; this says that the rows have one.
                onSelectedIdsChange = { },
                initiallyExpandedIds = path.dropLast(1).mapTo(HashSet()) { it.id },
                label = name ?: placeholder,
                drawing = TreeDrawing(choice = TreeChoice(leavesOnly) { row ->
                    if (row.id != value) {
                        track(KozmosAnalyticsEvent(component = "TreeSelect", eventName = "option_selected", properties = mapOf("value" to row.id)))
                        treePath(data, row.id).lastOrNull()?.let { onValueChange(row.id, it) }
                    }
                    setExpanded(false)
                }, labels = stateLabels)
            )
        }
    }
}

/** From the top of the tree to the node [id], or none where it is not in it. A section is a heading over its items, and none of their path. */
internal fun treePath(nodes: List<KozmosTreeNode>, id: String): List<KozmosTreeNode> {
    for (node in nodes) {
        if (!node.section && node.id == id) return listOf(node)
        val under = treePath(node.children, id)
        if (under.isNotEmpty()) return if (node.section) under else listOf(node) + under
    }
    return emptyList()
}

/** A navigation tree's folder and file say nothing about a choice. */
private fun withOwnIconsOnly(nodes: List<KozmosTreeNode>): List<KozmosTreeNode> = nodes.map { node ->
    node.copy(
        icon = node.icon.takeUnless { it == KozmosPointrIcons.Folder || it == KozmosPointrIcons.File01 },
        children = withOwnIconsOnly(node.children)
    )
}

/**
 * The path on one line, cut at its start where it is too long, between two
 * letters, with the mark of a cut before it. Compose 1.6 cuts at the end
 * alone. The start is the right in a right-to-left layout ([drawnPath]).
 * TalkBack hears the names whole, and none of what orders them.
 */
@Composable
private fun TreePath(names: List<String>, color: Color) {
    val style = MaterialTheme.typography.bodyMedium
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val cut = rememberTextMeasurer(1).measure("…", style.copy(color = color), softWrap = false)
    val line = remember(rtl) { PathLine(rtl) }
    Text(
        text = drawnPath(names, rtl),
        style = style,
        color = color,
        maxLines = 1,
        softWrap = false,
        onTextLayout = { line.words = it },
        modifier = Modifier
            .clearAndSetSemantics { text = AnnotatedString(names.joinToString(", ")) }
            .drawWithContent {
                val from = line.cutAt(size.width, cut.size.width.toFloat()) ?: return@drawWithContent drawContent()
                if (line.endsAtTheLeft) clipRect(right = from) { this@drawWithContent.drawContent() }
                else clipRect(left = from) { this@drawWithContent.drawContent() }
                drawText(cut, topLeft = Offset(if (line.endsAtTheLeft) from else from - cut.size.width, 0f))
            }
            // As long as it is, from the end the choice is at.
            .layout { measurable, constraints ->
                val words = measurable.measure(constraints.copy(minWidth = 0, maxWidth = Constraints.Infinity))
                val width = words.width.coerceIn(constraints.minWidth, constraints.maxWidth)
                layout(width, words.height) { words.place(if (line.endsAtTheLeft) 0 else width - words.width, 0) }
            }
    )
}

/** The path as it was laid out. */
private class PathLine(private val rtl: Boolean) {
    var words: TextLayoutResult? = null

    val endsAtTheLeft: Boolean get() = rtl || words?.let { it.layoutInput.text.isNotEmpty() && it.getBoundingBox(it.layoutInput.text.length - 1).left < it.getBoundingBox(0).left } == true

    /** Where in a [room] this wide it is cut, with [mark] of it for the cut: at the first letter that is whole there. Null where it all fits. */
    fun cutAt(room: Float, mark: Float): Float? {
        val words = words ?: return null
        val whole = words.multiParagraph.width
        if (whole <= room + 0.5f) return null
        val kept = words.layoutInput.text.indices.map { at ->
            words.getBoundingBox(at).let { if (endsAtTheLeft) it.right else whole - it.left }
        }.filter { it <= room - mark }.maxOrNull() ?: 0f
        return if (endsAtTheLeft) kept else room - kept
    }
}
