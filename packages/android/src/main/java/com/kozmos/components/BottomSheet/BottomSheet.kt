package com.kozmos.components.bottomsheet

import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.material3.BottomSheetDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.SheetValue
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import kotlinx.coroutines.launch

/**
 * @param dismissible false refuses every dismissal but the caller's own
 *   (decision 273): a drag down, a tap on the scrim and back, which TalkBack's
 *   back gesture sends, leave the sheet open, and the
 *   caller's state, taking the sheet away, still closes it. Last before the
 *   content, as a trailing lambda must be last.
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
    // has moved, and the request that follows is not passed on.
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
        dragHandle = { BottomSheetDefaults.DragHandle() },
        modifier = modifier,
        content = content
    )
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
