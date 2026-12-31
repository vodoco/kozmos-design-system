package com.kozmos.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onPlaced

/**
 * The parts inside another, in the order they stand in, top first: a list's
 * items, which take their numbers from it, and a reply's words, which are said
 * in it. Compose composes a part added in the middle last, so the order they
 * came in is only what they go by until they are laid out. Their places are
 * read from the part round them, so scrolling the whole moves none.
 *
 * Snapshot state: what reads it while it draws or tells TalkBack what it says
 * does so again when a part comes, goes or moves.
 */
@Stable
internal class KozmosPlacedOrder<T : Any> {
    private class Placed<T>(val part: T) {
        var top by mutableFloatStateOf(Float.POSITIVE_INFINITY)
    }

    private val placed = mutableStateListOf<Placed<T>>()
    private var around: LayoutCoordinates? = null

    /** The parts, top first. */
    val parts: List<T> get() = placed.sortedBy { it.top }.map { it.part }

    val size: Int get() = placed.size

    /** Where [part] stands among them, from 0. */
    fun placeOf(part: T): Int = parts.indexOfFirst { it === part }.coerceAtLeast(0)

    /** On the part round them all. */
    fun around(modifier: Modifier): Modifier = modifier.onPlaced { around = it }

    /** On each of them: it is one of them for as long as it is composed. */
    @Composable
    fun holding(part: T, modifier: Modifier): Modifier {
        DisposableEffect(this, part) {
            val held = Placed(part)
            placed += held
            onDispose { placed -= held }
        }
        return modifier.onGloballyPositioned { at ->
            val from = around?.takeIf { it.isAttached } ?: return@onGloballyPositioned
            placed.firstOrNull { it.part === part }?.top = from.localPositionOf(at, Offset.Zero).y
        }
    }
}
