package com.kozmos.components.bottomsheet

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.material3.BottomSheetDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.R as MaterialR
import androidx.compose.material3.SheetState
import androidx.compose.material3.SheetValue
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.semantics
import kotlinx.coroutines.launch

/**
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

    ModalBottomSheet(
        onDismissRequest = { if (canDismiss) onDismissRequest() },
        sheetState = modalBottomSheetState,
        // Material 3's grab bar offers TalkBack a Dismiss that a refused
        // sheet cannot do; refused, the sheet draws its own bar in the same
        // place, first in its column, with only the expand or collapse.
        dragHandle = if (dismissible) ({ BottomSheetDefaults.DragHandle() }) else null,
        modifier = modifier
    ) {
        if (!dismissible) RefusedSheetGrabBar(modalBottomSheetState)
        content()
    }
}

/**
 * The grab bar of a sheet that refuses a dismissal: Material 3 1.1.2's, with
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
        BottomSheetDefaults.DragHandle()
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
