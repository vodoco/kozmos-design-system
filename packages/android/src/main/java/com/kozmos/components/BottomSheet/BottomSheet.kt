package com.kozmos.components.bottomsheet

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.zIndex
import com.kozmos.components.drawer.KozmosModalCloseButton
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosEdge
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.edgeLine
import com.kozmos.components.surface.kozmosCornerClose
import com.kozmos.components.surface.kozmosCornerTitle
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.launch

/**
 * Material's sheet, its drag, Back and TalkBack, in Kozmos's look (decision
 * 307), as React's and Figma's: the panel's corner at its top with a line
 * there, a 48 by 5 grip, and the overlay scrim over the page.
 *
 * A sheet that is typed in is fully open while the keyboard is up, over it,
 * and stays so after, until it is moved (GAP-621).
 *
 * @param dismissible false refuses every dismissal but the caller's own
 *   (decision 273): a drag down, a tap on the scrim and back, which TalkBack's
 *   back gesture sends, leave the sheet open, and the
 *   caller's state, taking the sheet away, still closes it. Its grab bar
 *   then offers TalkBack no Dismiss, only the expand or collapse a
 *   dismissible sheet's offers.
 * @param title drawn at the sheet's top, level with its close, and the sheet's
 *   name to TalkBack (GAP-409), as React's BottomSheetTitle: a heading, 16 in.
 *   The [content] starts where it ends, and the room round it is still yours:
 *   with 16 of its own it stands 16 under the title.
 * @param label the sheet's name where its own words show it, drawn nowhere, as
 *   React's `title`. Beside a [title] it is the name in its place.
 * @param showCloseButton true draws the close in the sheet's corner, 8 from
 *   the top and the side, beside the grip (decision 316). It slides the sheet
 *   away and then asks for the dismissal, and closes one that is not
 *   [dismissible] too. With no [title] it has a row of its own.
 * @param closeLabel the close's name: "Close bottom sheet" by default.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun KozmosBottomSheet(
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    dismissible: Boolean = true,
    title: String? = null,
    label: String? = null,
    showCloseButton: Boolean = false,
    closeLabel: String = "Close bottom sheet",
    content: @Composable ColumnScope.() -> Unit
) {
    val canDismiss by rememberUpdatedState(dismissible)
    val dismissed by rememberUpdatedState(onDismissRequest)
    // The close's own way down, which a sheet that refuses the others takes.
    var closing by remember { mutableStateOf(false) }
    // While it is typed in over a keyboard the sheet is fully open, and is not half open.
    val held = remember { mutableStateOf(false) }
    // A drag down and the scrim ask the sheet's state before they hide it.
    val modalBottomSheetState = rememberModalBottomSheetState(
        confirmValueChange = {
            when (it) {
                SheetValue.Hidden -> canDismiss
                SheetValue.PartiallyExpanded -> !held.value
                SheetValue.Expanded -> true
            }
        }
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
            !canDismiss && !closing &&
                modalBottomSheetState.currentValue != SheetValue.Hidden &&
                modalBottomSheetState.targetValue == SheetValue.Hidden
        }.collect { refused ->
            // Launched on its own: a show cut short by another drag ends that
            // show alone, not this watch.
            if (refused) launch { modalBottomSheetState.show() }
        }
    }

    // React's bottom sheet is its drawer and sends by that name (GAP-648).
    val trackEvent = LocalKozmosAnalytics.current
    val closedByVisitor = { trackEvent(KozmosAnalyticsEvent(component = "Drawer", eventName = "drawer_closed")) }

    val scope = rememberCoroutineScope()
    val close: () -> Unit = {
        if (!closing) {
            closing = true
            closedByVisitor()
            scope.launch {
                try {
                    // A second press, or a drag, catches the sheet on its way
                    // down and ends the hide; it was closed, so it goes on.
                    while (true) {
                        try {
                            modalBottomSheetState.hide()
                            break
                        } catch (caught: CancellationException) {
                            ensureActive()
                            withFrameNanos { }
                        }
                    }
                    dismissed()
                    // An app that keeps the sheet has it back: hidden, its
                    // window would lie over the page, unseen.
                    repeat(3) { withFrameNanos { } }
                    modalBottomSheetState.show()
                } finally {
                    closing = false
                }
            }
        }
    }
    val name = label ?: title
    // Material 3 1.1.2's sheet window reads the phone's direction, not the
    // caller's: in an app that sets its own, the sheet stayed left to right.
    val direction = LocalLayoutDirection.current

    ModalBottomSheet(
        onDismissRequest = {
            if (canDismiss) {
                // Its close has said so already, and a drag as it leaves is no second closing.
                if (!closing) closedByVisitor()
                onDismissRequest()
            }
        },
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
        // Before Material's own name for it, "Bottom Sheet", which this replaces.
        modifier = (if (name == null) modifier else modifier.semantics { paneTitle = name })
            .heldOverKeyboard(modalBottomSheetState, held)
    ) {
        if (!dismissible) RefusedSheetGrabBar(modalBottomSheetState, held.value)
        val inside: @Composable ColumnScope.() -> Unit = {
            if (title != null || showCloseButton) SheetHeader(title, closeLabel, close.takeIf { showCloseButton })
            content()
        }
        if (LocalLayoutDirection.current == direction) {
            inside()
        } else {
            // In a column of its own: Material's still starts at the phone's
            // start, where whatever does not fill the sheet would stand.
            CompositionLocalProvider(LocalLayoutDirection provides direction) {
                Column(Modifier.fillMaxWidth(), content = inside)
            }
        }
    }
}

/**
 * The sheet's title and its close (GAP-409). They are placed from the sheet's
 * own top, with the grip over them (decision 316): the title's first line and
 * the close's middle are 30 under it, as in every card with a button in its
 * corner. What follows starts under the title, or, with none, under the close.
 */
@Composable
private fun SheetHeader(title: String?, closeLabel: String, onClose: (() -> Unit)?) {
    Box(
        Modifier
            // Over what follows, where the close reaches past a title of one line.
            .zIndex(1f)
            .fillMaxWidth()
            .fromTheSheetsTop()
            .kozmosInsideEdge(KozmosEdge.Top)
    ) {
        if (title != null) {
            val style = kozmosTextStyle(18.sp, line = 24.sp, weight = FontWeight.SemiBold)
            Text(
                text = title,
                style = style,
                color = KozmosInk.Default,
                modifier = Modifier
                    .padding(
                        start = KozmosCorner.Pad,
                        top = KozmosCorner.Pad,
                        end = KozmosCorner.Pad + if (onClose == null) 0.dp else KozmosCorner.Room
                    )
                    .kozmosCornerTitle(style)
                    .semantics { heading() }
            )
        }
        if (onClose != null) {
            KozmosModalCloseButton(
                onClose,
                closeLabel,
                Modifier
                    .align(Alignment.TopEnd)
                    .then(if (title == null) Modifier else Modifier.overWhatFollows())
                    .kozmosCornerClose()
            )
        }
    }
}

/** The grip with the 8 round it, under the sheet's line: what stands before the first thing in the sheet. */
private val SheetGripHeight = KozmosDimensions.primitivesLayoutSpacing100 * 2 + 5.dp + KozmosCorner.Edge

/** Laid out from the sheet's own top, where the grip is, and not from under it. */
private fun Modifier.fromTheSheetsTop(): Modifier = layout { measurable, constraints ->
    val header = measurable.measure(constraints)
    val grip = SheetGripHeight.roundToPx()
    layout(header.width, (header.height - grip).coerceAtLeast(0)) { header.place(0, -grip) }
}

/** As wide as it is, and no height: it lies over what follows. */
private fun Modifier.overWhatFollows(): Modifier = layout { measurable, constraints ->
    val button = measurable.measure(constraints)
    layout(button.width, 0) { button.place(0, 0) }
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
private fun ColumnScope.RefusedSheetGrabBar(state: SheetState, held: Boolean) {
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
                } else if (state.hasPartiallyExpandedState && !held) {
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

/**
 * The signature before `title`, `label`, `showCloseButton` and `closeLabel`
 * (GAP-409), kept for a call that passes the content by position after
 * `dismissible`.
 */
@Composable
fun KozmosBottomSheet(
    onDismissRequest: () -> Unit,
    modifier: Modifier,
    dismissible: Boolean,
    content: @Composable ColumnScope.() -> Unit
) = KozmosBottomSheet(onDismissRequest, modifier, dismissible, title = null, content = content)
