package com.kozmos.components.menu

import androidx.compose.foundation.ScrollState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue

/**
 * Which list a menu shows (decision 342): its own, or the one a row of it
 * opens in its place. The row is known by its words, and by its place where
 * two have the same, so the app's items can change under it.
 */
@Stable
internal class KozmosMenuLevel {
    private class Row(val index: Int, val text: String)

    private var opened by mutableStateOf<Row?>(null)
    private var left: Row? = null
    private var expanded = false

    // Each list scrolls by itself: the inner one starts at its first row, and
    // the menu's own is where it was left.
    private var own by mutableStateOf(ScrollState(0))
    private var inner by mutableStateOf(ScrollState(0))
    val scroll: ScrollState get() = if (opened == null) own else inner

    /** Whether the list has changed since the menu opened: the panel keeps its corner from then on. */
    var changed = false
        private set

    /** How wide the menu's own rows are, in pixels: the inner list's are no narrower. */
    var width = 0

    /** Told of every [now]: a menu that opens starts at its own list, and one that closes fades away as it is. */
    fun follow(now: Boolean) {
        if (now && !expanded) {
            opened = null
            left = null
            changed = false
            own = ScrollState(0)
        }
        expanded = now
    }

    fun open(index: Int, item: KozmosMenuItem) {
        inner = ScrollState(0)
        opened = Row(index, item.text)
        changed = true
    }

    /** Back to the menu's own list; false where that is what shows, and Back is the menu's. */
    fun back(): Boolean {
        val from = opened ?: return false
        left = from
        opened = null
        return true
    }

    /** The row of [content] whose list shows, or null for the menu's own. */
    fun openIn(content: KozmosMenuContent): KozmosMenuItem? = content.items.getOrNull(content.indexOf(opened))

    /** Whether the row at [index] is the one just gone back to, which takes the focus again: once. */
    fun returnsTo(index: Int, content: KozmosMenuContent): Boolean =
        (content.indexOf(left) == index).also { if (it) left = null }

    /** The menu's own list shows: where the row whose list did has gone, there is nothing to go back from. */
    fun ownShows() {
        if (opened != null) opened = null
    }

    private fun KozmosMenuContent.indexOf(row: Row?): Int {
        if (row == null) return -1
        fun KozmosMenuItem.isIt() = text == row.text && enabled && opensIn(this@indexOf)
        return if (items.getOrNull(row.index)?.isIt() == true) row.index else items.indexOfFirst { it.isIt() }
    }
}

/** A menu's [KozmosMenuLevel], from its own list each time [expanded] turns true. */
@Composable
internal fun rememberKozmosMenuLevel(expanded: Boolean): KozmosMenuLevel = remember { KozmosMenuLevel() }.also { it.follow(expanded) }

/** Whether a row of [content] opens a list, and is not an item itself. */
internal fun KozmosMenuItem.opensIn(content: KozmosMenuContent): Boolean =
    content.contentType == KozmosMenuContentType.Submenu && submenuItems.isNotEmpty()
