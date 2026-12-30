package com.kozmos.components.bottomsheet

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.R as MaterialR
import androidx.compose.material3.SheetState
import androidx.compose.material3.SheetValue
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosEdge
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.edgeLine
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import kotlinx.coroutines.launch

/**
 * Material's sheet, its drag, Back and TalkBack, in Kozmos's look (decision
 * 307), as React's and Figma's: the panel's corner at its top with a line
 * there, a 48 by 5 grip, and the overlay scrim over the page.
 *
 * @param dismissible false refuses every dismissal but the caller's own
 *   (decision 273): a drag down, a tap on the scrim and back, which TalkBack's
 *   back gesture sends, leave the sheet open, and the
 *   caller's state, taking the sheet away, still closes it. Its grab bar
 *   then offers TalkBack no Dismiss, only the expand or collapse a
 *   dismissible sheet's offers. Last before the content, as a trailing
 *   lambda must be last.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun KozmosBottomSheet(
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    dismissible: Boolean = true,
    content: @Composable ColumnScope.() -> Unit
) {
    val canDismiss by rememberUpdatedState(dismissible)
    // A drag down and the scrim ask the sheet's state before they hide it.
    val modalBottomSheetState = rememberModalBottomSheetState(
        confirmValueChange = { it != SheetValue.Hidden || canDismiss }
    )
    // Back does not ask: Material 3 1.1.2's sheet hides on back, then calls
    // onDismissRequest, without asking confirmValueChange (its popup window
    // takes the key itself, before any BackHandler). Refused, the sheet is
    // sent back up as soon as it starts down, which ends the hide before it
    // has moved, and the request that follows is not passed on. Without this
    // the sheet slides away and leaves its window, unseen, over the app:
    // KozmosOverlayDismissibleTest reads the sheet back on screen after back,
    // which pins this to the Material 3 it was written against.
    LaunchedEffect(modalBottomSheetState) {
        snapshotFlow {
            !canDismiss &&
                modalBottomSheetState.currentValue != SheetValue.Hidden &&
                modalBottomSheetState.targetValue == SheetValue.Hidden
        }.collect { refused ->
            // Launched on its own: a show cut short by another drag ends that
            // show alone, not this watch.
            if (refused) launch { modalBottomSheetState.show() }
        }
    }

    // Material 3 1.1.2's sheet window reads the phone's direction, not the
    // caller's: in an app that sets its own, the sheet stayed left to right.
    val direction = LocalLayoutDirection.current

    ModalBottomSheet(
        onDismissRequest = { if (canDismiss) onDismissRequest() },
        sheetState = modalBottomSheetState,
        // Material 3's grab bar offers TalkBack a Dismiss that a refused
        // sheet cannot do; refused, the sheet draws its own bar in the same
        // place, first in its column, with only the expand or collapse.
        dragHandle = if (dismissible) ({ SheetGrip() }) else null,
        shape = SheetShape,
        containerColor = KozmosThemeTokens.primitivesColorsBackground0,
        contentColor = KozmosInk.Default,
        tonalElevation = 0.dp,
        scrimColor = KozmosThemeTokens.semanticsOverlayScrim,
        modifier = modifier
    ) {
        if (!dismissible) RefusedSheetGrabBar(modalBottomSheetState)
        CompositionLocalProvider(LocalLayoutDirection provides direction) { content() }
    }
}

private val SheetShape = RoundedCornerShape(topStart = KozmosCorner.Radius, topEnd = KozmosCorner.Radius)

/**
 * The sheet's grip, a pill 48 by 5 with 8 over it and under it, and the line
 * along the sheet's top, which Material's sheet has no place for: it is drawn
 * from here, the first thing in the sheet, as wide as the sheet is, and round
 * its corners, which are taller than this. Named in Material's own words.
 */
@Composable
private fun SheetGrip() {
    val description = stringResource(MaterialR.string.bottom_sheet_drag_handle_description)
    val line = KozmosThemeTokens.semanticsBorderSubtle
    Box(
        Modifier
            .fillMaxWidth()
            .drawWithCache {
                val edge = edgeLine(KozmosEdge.Top, SheetShape, Size(size.width, KozmosCorner.Radius.toPx() * 2))
                onDrawBehind { drawPath(edge, line) }
            }
            .kozmosInsideEdge(KozmosEdge.Top)
            .padding(vertical = KozmosDimensions.primitivesLayoutSpacing100),
        contentAlignment = Alignment.Center
    ) {
        Box(
            Modifier
                .semantics { contentDescription = description }
                .size(width = 48.dp, height = 5.dp)
                .background(KozmosThemeTokens.primitivesColorsForeground400.copy(alpha = 0.4f), CircleShape)
        )
    }
}

/**
 * The grab bar of a sheet that refuses a dismissal: a dismissible one's, with
 * its expand and collapse and without its Dismiss.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ColumnScope.RefusedSheetGrabBar(state: SheetState) {
    val scope = rememberCoroutineScope()
    // Material's own words for its grab bar's expand and collapse, so a refused
    // sheet is heard in the phone's language as a dismissible one is
    // (KozmosRefusedSheetGrabBarWordsTest reads both on a Turkish phone).
    // They are Material 3 1.1.2's private resources, in its R.txt and not its
    // public.txt: a Material upgrade that renames them (1.2 gives its strings
    // an `m3c_` prefix) stops this file compiling, loudly, never silently.
    val expandLabel = stringResource(MaterialR.string.bottom_sheet_expand_description)
    val collapseLabel = stringResource(MaterialR.string.bottom_sheet_collapse_description)
    Box(
        Modifier
            .align(Alignment.CenterHorizontally)
            .semantics(mergeDescendants = true) {
                if (state.currentValue == SheetValue.PartiallyExpanded) {
                    expand(expandLabel) { scope.launch { state.expand() }; true }
                } else if (state.hasPartiallyExpandedState) {
                    collapse(collapseLabel) { scope.launch { state.partialExpand() }; true }
                }
            }
    ) {
        SheetGrip()
    }
}

/**
 * The signature before `dismissible` (decision 273), kept for a call that
 * passes the content by position after `modifier`.
 */
@Composable
fun KozmosBottomSheet(
    onDismissRequest: () -> Unit,
    modifier: Modifier,
    content: @Composable ColumnScope.() -> Unit
) = KozmosBottomSheet(onDismissRequest, modifier, dismissible = true, content = content)
