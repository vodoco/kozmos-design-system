package com.kozmos.components.menu

import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.toggleableState
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.kozmos.components.icon.KozmosPartMarks
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.tourstep.rememberTouchExploration
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.kozmosTextStyle

enum class KozmosMenuContentType {
    Basic,
    Checkbox,
    Radio,
    Submenu
}

/**
 * @param external The item leaves the app (decision 152, as `KozmosLink`'s
 *   `external`): Pointr's new-tab icon, `link-external-01`, at the row's end,
 *   mirrored right to left, and [externalLabel] as the click's label. Where it
 *   goes is still `onItemClick`'s.
 * @param externalLabel The click's label when [external], which TalkBack reads
 *   as "Double-tap to open in your browser": "open in your browser" by
 *   default. Pass the product's own words; empty, TalkBack says its own.
 * @param enabled Whether it can be picked (GAP-437). One that cannot is
 *   listed in grey, its mark, its shortcut and its icon with its words, and
 *   TalkBack says that it is disabled; a press on it does nothing and leaves
 *   the menu open. Say why in its own words, or leave it out: "Map content:
 *   add a building first".
 * @param inset Its words start 32 in, where a checkbox or a radio item's do,
 *   and not 8, so that they line up with a menu's that are ticked. It does
 *   nothing on a checkbox or a radio item, which are there already.
 * @param submenuItems In a [KozmosMenuContentType.Submenu] menu, the items of
 *   the menu inside this one (decision 342). A press on the row shows them in
 *   the menu's own place, under a row that goes back, and `onItemClick` hears
 *   of the one picked there, not of this row. With none it is an item as any.
 * @param parent On an item `onItemClick` is given, the words of the row whose
 *   [submenuItems] it was picked from, which tell two of the same words apart;
 *   null on one from the menu's own list. It does nothing on an item you list.
 */
data class KozmosMenuItem(
    val text: String,
    val shortcut: String? = null,
    val checked: Boolean = false,
    val selected: Boolean = false,
    val submenuItems: List<String> = emptyList(),
    val external: Boolean = false,
    val externalLabel: String = "open in your browser",
    val enabled: Boolean = true,
    val inset: Boolean = false,
    val parent: String? = null
)

/**
 * @param labelInset The [label] starts 32 in, over the words of rows that are ticked or [KozmosMenuItem.inset] (GAP-437).
 * @param backLabel What TalkBack says before the words of the row that goes
 *   back from a [KozmosMenuItem.submenuItems] list: "Back, Move to". "Back" by
 *   default; pass the product's own word.
 */
data class KozmosMenuContent(
    val label: String? = null,
    val items: List<KozmosMenuItem>,
    val contentType: KozmosMenuContentType = KozmosMenuContentType.Basic,
    val labelInset: Boolean = false,
    val backLabel: String = "Back"
)

@Composable
fun KozmosMenu(
    expanded: Boolean,
    onDismissRequest: () -> Unit,
    items: List<String>,
    onItemClick: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    KozmosMenu(
        expanded = expanded,
        onDismissRequest = onDismissRequest,
        content = KozmosMenuContent(
            items = items.map { KozmosMenuItem(text = it) }
        ),
        modifier = modifier,
        onItemClick = { item -> onItemClick(item.text) }
    )
}

@Composable
fun KozmosMenu(
    expanded: Boolean,
    onDismissRequest: () -> Unit,
    content: KozmosMenuContent,
    modifier: Modifier = Modifier,
    onItemClick: (KozmosMenuItem) -> Unit = {}
) {
    val level = rememberKozmosMenuLevel(expanded)
    KozmosMenuPopup(
        expanded = expanded,
        onDismissRequest = onDismissRequest,
        modifier = modifier,
        level = level
    ) {
        KozmosMenuItems(content = content, onItemClick = onItemClick, onDismissRequest = onDismissRequest, level = level)
    }
}

/**
 * A menu's label and items, as [KozmosMenu] and `KozmosContextMenuArea` both
 * draw them inside a [KozmosMenuPopup]. Picking an item calls [onItemClick],
 * then [onDismissRequest]. [component] is the menu analytics is told of; a row
 * that is ticked, or that opens a submenu, is not told, as React's are not.
 *
 * A row with [KozmosMenuItem.submenuItems] shows them here instead (decision
 * 342), which [level] holds, and picks and closes nothing. The label is the
 * menu's own list's, as the web's and the iPhone's inner lists have none.
 */
@Composable
internal fun ColumnScope.KozmosMenuItems(
    content: KozmosMenuContent,
    onItemClick: (KozmosMenuItem) -> Unit,
    onDismissRequest: () -> Unit,
    component: String = "Menu",
    level: KozmosMenuLevel = remember { KozmosMenuLevel() }
) {
    val trackEvent = LocalKozmosAnalytics.current
    val parent = level.openIn(content)
    if (parent != null) {
        KozmosSubmenuItems(parent, content.backLabel, level) { words ->
            trackEvent(KozmosAnalyticsEvent(component = component, eventName = "menu_item_selected"))
            onItemClick(KozmosMenuItem(text = words, parent = parent.text))
            onDismissRequest()
        }
        return
    }
    SideEffect { level.ownShows() }
    content.label?.let { label ->
        KozmosMenuLabel(label, inset = content.labelInset)
        KozmosMenuSeparator()
    }

    content.items.forEachIndexed { index, item ->
        val submenu = item.opensIn(content)
        val open = { level.open(index, item) }
        KozmosMenuRow(
            text = item.text,
            modifier = if (!submenu) Modifier else Modifier
                .onSizeChanged { level.width = it.width }
                .kozmosMenuKeys(ahead = open)
                .kozmosTakesFocusAsItComes { level.returnsTo(index, content) },
            onClick = {
                if (submenu) {
                    open()
                } else {
                    val ticked = content.contentType == KozmosMenuContentType.Checkbox || content.contentType == KozmosMenuContentType.Radio
                    if (!ticked) trackEvent(KozmosAnalyticsEvent(component = component, eventName = "menu_item_selected"))
                    onItemClick(item)
                    onDismissRequest()
                }
            },
            enabled = item.enabled,
            // An external item labels its click, as KozmosLink's does.
            clickLabel = item.externalLabel.takeIf { item.external && it.isNotEmpty() },
            // The column is a checkbox or a radio menu's alone: every other
            // menu's words stood 36 in from an empty one.
            mark = when (content.contentType) {
                KozmosMenuContentType.Checkbox -> {
                    { if (item.checked) Icon(KozmosPointrIcons.Check, contentDescription = null, modifier = Modifier.requiredSize(16.dp)) }
                }
                KozmosMenuContentType.Radio -> {
                    { if (item.selected) Icon(KozmosPartMarks.CircleFilled, contentDescription = null, modifier = Modifier.size(8.dp)) }
                }
                else -> if (item.inset) ({}) else null
            },
            state = when (content.contentType) {
                KozmosMenuContentType.Checkbox -> {
                    { role = Role.Checkbox; toggleableState = ToggleableState(item.checked) }
                }
                KozmosMenuContentType.Radio -> {
                    { role = Role.RadioButton; selected = item.selected }
                }
                // TalkBack says "Collapsed", in the phone's language, as it does of a tree's closed parent.
                else -> if (submenu && item.enabled) ({ expand { open(); true } }) else null
            },
            end = if (!submenu && !item.external && item.shortcut == null) null else {
                {
                    if (submenu) {
                        Icon(KozmosPartMarks.ChevronForward, contentDescription = null, modifier = Modifier.size(16.dp))
                    } else {
                        item.shortcut?.let { KozmosMenuShortcut(it, item.enabled) }
                        if (item.external) KozmosMenuNewTabIcon()
                    }
                }
            }
        )
    }
}

/**
 * What a menu shows in place of its own list (decision 342): a row that goes
 * back, the parent's own words after an arrow, the line under it, and the
 * [parent]'s items. Left, or right to left Right, goes back from any row, as
 * on the web, and so does Escape, as the phone's Back does.
 */
@Composable
private fun ColumnScope.KozmosSubmenuItems(parent: KozmosMenuItem, backLabel: String, level: KozmosMenuLevel, onPick: (String) -> Unit) {
    val back: () -> Unit = { level.back() }
    val keys = Modifier.kozmosMenuKeys(behind = back)
    KozmosMenuRow(
        text = parent.text,
        modifier = keys
            .kozmosTakesFocusAsItComes()
            .widthIn(min = with(LocalDensity.current) { level.width.toDp() }),
        onClick = back,
        icon = { Icon(KozmosPartMarks.ChevronBack, contentDescription = null) },
        name = if (backLabel.isEmpty()) null else "$backLabel, ${parent.text}"
    )
    KozmosMenuSeparator()
    parent.submenuItems.forEach { words -> KozmosMenuRow(text = words, modifier = keys, onClick = { onPick(words) }) }
}

/** The arrow keys of a row that opens a list, [ahead], or of one inside it, [behind], which Escape is too. */
@Composable
private fun Modifier.kozmosMenuKeys(ahead: (() -> Unit)? = null, behind: (() -> Unit)? = null): Modifier {
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    return onKeyEvent { event ->
        val does = when (event.key) {
            Key.DirectionRight -> if (rtl) behind else ahead
            Key.DirectionLeft -> if (rtl) ahead else behind
            Key.Escape -> behind
            else -> null
        }
        if (event.type == KeyEventType.KeyDown) does?.invoke()
        does != null
    }
}

/**
 * Takes the focus as its row comes in place of the one that had it, where it
 * [takes] it: from a keyboard, and for TalkBack, whose own focus goes where
 * this one does, in touch mode too, where a row takes none. A finger's user
 * has none to keep.
 */
@Composable
private fun Modifier.kozmosTakesFocusAsItComes(takes: () -> Boolean = { true }): Modifier {
    val focus = remember { FocusRequester() }
    var handed by remember { mutableStateOf(false) }
    val input = LocalInputModeManager.current
    val exploring = rememberTouchExploration()
    LaunchedEffect(Unit) {
        if (!takes()) return@LaunchedEffect
        // A frame on, once TalkBack has the row: Compose says nothing of a focus a row came with.
        withFrameNanos { }
        if (input.inputMode == InputMode.Touch) {
            if (!exploring()) return@LaunchedEffect
            handed = true
        }
        focus.requestFocus()
    }
    // Outside the row's own rule, which gives way to it.
    return focusProperties { if (handed) canFocus = true }
        .focusRequester(focus)
        .onFocusChanged { if (!it.isFocused) handed = false }
}

/** The keys that pick a row, small and wide at half the words' strength, as React's; a disabled row's are its grey, whole. */
@Composable
private fun KozmosMenuShortcut(keys: String, enabled: Boolean) = Text(
    text = keys,
    style = kozmosTextStyle(12.sp, weight = FontWeight.Normal).copy(letterSpacing = 0.1.em),
    color = if (enabled) KozmosInk.Default.copy(alpha = 0.5f) else KozmosDisabled.Ink
)

/**
 * Pointr's new-tab icon, `link-external-01`, at a menu item's end in the
 * item's icon colour, pointing to the row's end: mirrored right to left, as
 * KozmosLink's is.
 */
@Composable
private fun KozmosMenuNewTabIcon() {
    Icon(KozmosPartMarks.LinkExternal, contentDescription = null, modifier = Modifier.size(16.dp))
}
