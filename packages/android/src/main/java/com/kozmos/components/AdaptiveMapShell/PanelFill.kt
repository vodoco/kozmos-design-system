package com.kozmos.components.adaptivemapshell

import androidx.compose.runtime.Composable
import androidx.compose.runtime.RememberObserver
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout

/**
 * A part that fills the shell's panel, as React's `MapShellPanelFillContext`
 * (GAP-124): the assistant, whose header and input stay put while only its
 * thread scrolls. Beside the map the panel then takes its whole height, not
 * its content's, and in a sheet the content is the sheet's height at every
 * detent; either way the shell keeps no 16 below it, as React's, since the
 * part ends itself (a sheet still keeps the navigation bar clear).
 */
@Stable
internal class KozmosPanelFill {
    /** How many parts fill the panel now. Read in the shell's measure, so a claim is honoured on its first frame. */
    var claims by mutableIntStateOf(0)

    val fills: Boolean get() = claims > 0
}

internal val LocalKozmosPanelFill = staticCompositionLocalOf<KozmosPanelFill?> { null }

/** A part's claim on the panel's height, held while it is composed. */
private class KozmosPanelFillClaim(private val fill: KozmosPanelFill) : RememberObserver {
    override fun onRemembered() {
        fill.claims += 1
    }

    override fun onForgotten() {
        fill.claims -= 1
    }

    override fun onAbandoned() = Unit
}

/**
 * Claims the shell's panel for the part that calls it, while it is
 * composed: KozmosAICompanionPanel calls it while it is open. Nothing outside
 * a shell.
 */
@Composable
internal fun KozmosClaimPanelFill() {
    val fill = LocalKozmosPanelFill.current ?: return
    remember(fill) { KozmosPanelFillClaim(fill) }
}

/**
 * The side panel's height: its content's, up to the cap it is given, or,
 * while a part fills it, the whole cap. Read while measuring.
 */
internal fun Modifier.kozmosPanelFillHeight(fill: KozmosPanelFill): Modifier = layout { measurable, constraints ->
    val fixed = if (fill.fills && constraints.hasBoundedHeight) constraints.copy(minHeight = constraints.maxHeight) else constraints
    val placeable = measurable.measure(fixed)
    layout(placeable.width, placeable.height) { placeable.place(0, 0) }
}
