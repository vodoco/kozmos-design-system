package com.kozmos.components.menu

import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.toggleableState
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.kozmos.components.icon.KozmosPartMarks
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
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
    val inset: Boolean = false
)

/** @param labelInset The [label] starts 32 in, over the words of rows that are ticked or [KozmosMenuItem.inset] (GAP-437). */
data class KozmosMenuContent(
    val label: String? = null,
    val items: List<KozmosMenuItem>,
    val contentType: KozmosMenuContentType = KozmosMenuContentType.Basic,
    val labelInset: Boolean = false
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
    KozmosMenuPopup(
        expanded = expanded,
        onDismissRequest = onDismissRequest,
        modifier = modifier
    ) {
        KozmosMenuItems(content = content, onItemClick = onItemClick, onDismissRequest = onDismissRequest)
    }
}

/**
 * A menu's label and items, as [KozmosMenu] and `KozmosContextMenuArea` both
 * draw them inside a [KozmosMenuPopup]. Picking an item calls [onItemClick],
 * then [onDismissRequest]. [component] is the menu analytics is told of; a row
 * that is ticked, or that opens a submenu, is not told, as React's are not.
 */
@Composable
internal fun ColumnScope.KozmosMenuItems(
    content: KozmosMenuContent,
    onItemClick: (KozmosMenuItem) -> Unit,
    onDismissRequest: () -> Unit,
    component: String = "Menu"
) {
    val trackEvent = LocalKozmosAnalytics.current
    content.label?.let { label ->
        KozmosMenuLabel(label, inset = content.labelInset)
        KozmosMenuSeparator()
    }

    content.items.forEach { item ->
        val submenu = content.contentType == KozmosMenuContentType.Submenu && item.submenuItems.isNotEmpty()
        KozmosMenuRow(
            text = item.text,
            onClick = {
                val ticked = content.contentType == KozmosMenuContentType.Checkbox || content.contentType == KozmosMenuContentType.Radio
                if (!ticked && !submenu) trackEvent(KozmosAnalyticsEvent(component = component, eventName = "menu_item_selected"))
                onItemClick(item)
                onDismissRequest()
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
                else -> null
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
