package com.kozmos.components.adaptivemapshell

import androidx.compose.runtime.Composable
import androidx.compose.runtime.RememberObserver
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import com.kozmos.components.surface.KozmosCorner

/**
 * The top corner of the shell's panel, and the parts that put a button in it
 * (decision 316): a place's card, a route's setup, a route's summary. Such a
 * part starts at the panel's very top and keeps its own 16 there; in a sheet
 * the handle is drawn over it, and its button stands beside the handle, 8
 * from the panel's top and its side. Everything else in the panel starts
 * under the handle's row, or 16 down, as it did.
 */
@Stable
internal class KozmosPanelCorner(
    /** The sheet's header has it, above what the panel holds. */
    val inHeader: Boolean = false,
    /** In a header, that the handle is drawn beside its button; what the panel holds reads [LocalKozmosPanelClearanceTop]. */
    val besideHandle: Boolean = false
) {
    private val claims = mutableStateListOf<KozmosPanelCornerClaim>()

    /** Whether a part has it. Read in the shell's measure, so a claim is honoured on its first frame. */
    val held: Boolean get() = claims.any { it.held }

    /** The content's own box, for how far down in it a part is: it may be placed after the part. */
    var content: LayoutCoordinates? = null
        set(value) {
            field = value
            claims.forEach { it.find(value) }
        }

    fun enter(claim: KozmosPanelCornerClaim) {
        claims += claim
    }

    fun leave(claim: KozmosPanelCornerClaim) {
        claims -= claim
    }
}

/**
 * The shell's panel with nothing above its content, or the header of a sheet
 * in a column or in the middle; null under a panel header, whose corner it
 * is, and outside a shell.
 */
internal val LocalKozmosPanelCorner = staticCompositionLocalOf<KozmosPanelCorner?> { null }

/** A part's claim on the corner, kept while it is composed. */
@Stable
internal class KozmosPanelCornerClaim(private val corner: KozmosPanelCorner, private val pad: Float) : RememberObserver {
    val besideHandle: Boolean get() = corner.besideHandle

    /**
     * False once the part is found under something of the product's own: then
     * the corner is not its, and it keeps 16. It does not come back while the
     * part is there, or a scroll that brought the part to the top would move it.
     */
    var held by mutableStateOf(true)
        private set

    var part: LayoutCoordinates? = null
        set(value) {
            field = value
            find(corner.content)
        }

    /** A product may pad the part by the contents' 16: more than that is something over it. */
    fun find(content: LayoutCoordinates?) {
        val placed = part?.takeIf { it.isAttached } ?: return
        if (content?.isAttached == true && content.localPositionOf(placed, Offset.Zero).y > pad + 0.5f) held = false
    }

    override fun onRemembered() = corner.enter(this)

    override fun onForgotten() = corner.leave(this)

    override fun onAbandoned() = Unit
}

/**
 * Claims the panel's corner for the part that calls it; null where there is
 * none to have. A product that puts the part under a row of its own says so
 * with [LocalKozmosPanelInsetTop], and then it is not claimed at all.
 */
@Composable
internal fun kozmosClaimPanelCorner(): KozmosPanelCornerClaim? {
    val corner = LocalKozmosPanelCorner.current ?: return null
    if (!corner.inHeader && LocalKozmosPanelInsetTop.current <= 0.dp) return null
    val pad = with(LocalDensity.current) { KozmosCorner.Pad.toPx() }
    return remember(corner, pad) { KozmosPanelCornerClaim(corner, pad) }
}

/** Says where a part with a [claim] is. */
internal fun Modifier.kozmosPanelCornerPlace(claim: KozmosPanelCornerClaim?): Modifier =
    if (claim == null) this else onPlaced { claim.part = it }

/** Says where the panel's content is, which the parts in it are measured from. */
internal fun Modifier.kozmosPanelCornerContent(corner: KozmosPanelCorner): Modifier = onPlaced { corner.content = it }

/** The side panel's 16 over its content, which a part in its corner has itself. */
internal fun Modifier.kozmosPanelCornerTop(corner: KozmosPanelCorner, top: Dp): Modifier = layout { measurable, constraints ->
    val over = if (corner.held) 0 else top.roundToPx()
    val placeable = measurable.measure(constraints.offset(vertical = -over))
    layout(placeable.width, placeable.height + over) { placeable.place(0, over) }
}
