package com.kozmos.components.drawer

import android.view.WindowManager
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.layout.layout
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.DrawerState
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosLineToPx
import com.kozmos.tokens.kozmosTextStyle

enum class KozmosDrawerSide {
    Left,
    Right,
    Top,
    Bottom
}

/** Where a drawer is drawn (GAP-198), as React's `placement`. */
enum class KozmosDrawerPlacement {
    /**
     * Over the whole window from its edge, over a scrim that closes it: a
     * window of its own while it is open, as `KozmosDialog` is, so TalkBack
     * stays in it (GAP-372).
     */
    Fixed,

    /**
     * In place, over the box it is given, with no scrim: a panel beside the
     * page, so a header above the box stays usable and the page keeps its
     * touches. A left or right one floats there (decisions 139 and 148).
     */
    Inline
}

/** A floating inline drawer's widest, and its distance from every edge of its region. */
internal val KozmosDrawerInlineMaxWidth = 420.dp
internal val KozmosDrawerInlineEdge = KozmosDimensions.primitivesLayoutSpacing200

/**
 * The close's words by default, and the scrim's, which closes a fixed drawer
 * as the close does: `closeLabel` gives the product's own (GAP-372).
 */
internal const val KozmosDrawerCloseLabel = "Close drawer"

/** The close's target on Compose: its minimum touch target, 48 (decision 251). */
internal val KozmosModalCloseTarget = 48.dp

/** The close's icon, 16, `Drawer/close/icon/size` in Figma (decision 251). */
internal val KozmosModalCloseIconSize = 16.dp

/**
 * How far in a drawer's own close sits: its centre 38 from the panel's top
 * and end, where a 44 target 16 in put it and where the web's sits.
 */
private val KozmosDrawerCloseInset =
    KozmosDimensions.primitivesLayoutSpacing200 - (KozmosModalCloseTarget - 44.dp) / 2

/**
 * A drawer's words and its close.
 *
 * @param closeLabel the close's name, read by TalkBack, and a fixed drawer's
 *   scrim's: "Close drawer" by default, as React's `closeLabel` is and
 *   `KozmosDialogContent`'s is "Close dialog" (GAP-372).
 */
data class KozmosDrawerContent(
    val title: String,
    val description: String? = null,
    val bodyText: String? = null,
    val side: KozmosDrawerSide = KozmosDrawerSide.Right,
    val showCloseButton: Boolean = true,
    val placement: KozmosDrawerPlacement = KozmosDrawerPlacement.Fixed,
    val closeLabel: String = KozmosDrawerCloseLabel,
    /**
     * False refuses every dismissal but the drawer's own (decision 273): back,
     * which TalkBack's back gesture sends, and a tap
     * on the scrim leave a fixed drawer open; its close and the caller's
     * state still close it.
     */
    val dismissible: Boolean = true
)

@Composable
fun KozmosDrawer(
    open: Boolean,
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    side: KozmosDrawerSide = KozmosDrawerSide.Right,
    showCloseButton: Boolean = true,
    /** [KozmosDrawerPlacement.Inline]: a panel in this box, with no scrim (GAP-198). */
    placement: KozmosDrawerPlacement = KozmosDrawerPlacement.Fixed,
    /** The panel's name, its pane title: what a screen reader calls it, fixed or inline. */
    label: String? = null,
    /**
     * The close's name, and a fixed drawer's scrim's: "Close drawer" by
     * default (GAP-372). Before the lambdas, as Kotlin's trailing lambda
     * must be last; the signature without it is kept below.
     */
    closeLabel: String = KozmosDrawerCloseLabel,
    /**
     * False: back and a tap on the scrim leave a fixed drawer open, and only
     * its close and the caller's state close it (decision 273). Before the
     * lambdas, as `closeLabel`; the signature without it is kept below.
     */
    dismissible: Boolean = true,
    drawerContent: @Composable ColumnScope.() -> Unit,
    content: @Composable () -> Unit
) {
    Box(modifier = modifier.fillMaxSize()) {
        content()

        if (open && placement == KozmosDrawerPlacement.Inline) {
            InlineDrawer(side, showCloseButton, label, closeLabel, onDismissRequest, drawerContent)
        } else if (open) {
            // A window of its own while it is open, as KozmosDialog's
            // (GAP-372): TalkBack walks the drawer alone, the page's controls
            // under its scrim left in the page's window, which this one
            // covers. It was drawn here, in the caller's box, where TalkBack
            // reached them. The window's back, and so TalkBack's back
            // gesture, closes it, as its scrim and its close do; it closes
            // on back wherever it is shown, needing no back dispatcher of the
            // host's.
            Dialog(
                onDismissRequest = onDismissRequest,
                properties = DialogProperties(
                    dismissOnBackPress = dismissible,
                    dismissOnClickOutside = dismissible,
                    usePlatformDefaultWidth = false,
                    decorFitsSystemWindows = false
                )
            ) {
                KozmosDrawerWindowKeepsItsLook()
                KozmosFixedDrawerLayer(side, showCloseButton, label, closeLabel, onDismissRequest, dismissible, drawerContent)
            }
        }
    }
}

/**
 * The drawer's window adds nothing of its own: no dim, as the drawer draws
 * its own scrim, and no motion, as the drawer drawn in place had none. A
 * dialog window takes both from its theme.
 */
@Composable
private fun KozmosDrawerWindowKeepsItsLook() {
    val window = (LocalView.current.parent as? DialogWindowProvider)?.window
    SideEffect {
        window?.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
        window?.setWindowAnimations(0)
    }
}

/**
 * What an open fixed drawer's window holds: the scrim over the whole window,
 * a button named by [closeLabel] that closes it, and inside the system bars
 * the panel at its side, a pane named by [label], with its close. Drawn apart
 * from the window so its layout can be read on its own, as
 * `KozmosDialogPanel` is.
 */
@Composable
internal fun KozmosFixedDrawerLayer(
    side: KozmosDrawerSide,
    showCloseButton: Boolean,
    label: String?,
    closeLabel: String,
    onDismissRequest: () -> Unit,
    dismissible: Boolean = true,
    drawerContent: @Composable ColumnScope.() -> Unit
) {
    Box(modifier = Modifier.fillMaxSize()) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(KozmosThemeTokens.semanticsOverlayScrim)
                .then(
                    if (dismissible) {
                        // A named action, as the close is: TalkBack reads
                        // "Close drawer, button", not an unnamed node the
                        // size of the screen.
                        Modifier
                            .semantics { contentDescription = closeLabel }
                            .clickable(
                                onClickLabel = closeLabel,
                                role = Role.Button,
                                onClick = onDismissRequest
                            )
                    } else {
                        // Refused (decision 273): the scrim closes nothing,
                        // so it is no button. The drawer's window covers the
                        // page, so a tap on it reaches nothing under it.
                        Modifier
                    }
                )
        )

        // The window reaches the screen's edges, so the scrim covers the
        // system bars as the web's and SwiftUI's do; the panel and its close
        // keep inside them.
        Box(modifier = Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.systemBars)) {
            Surface(
                // A pane named by its title or label, as Compose's own sheets
                // announce themselves.
                modifier = drawerSurfaceModifier(side)
                    .semantics { if (label != null) paneTitle = label },
                shape = drawerShape(side),
                color = KozmosThemeTokens.semanticsSurface0,
                // Its shadow is the modifier's, one, from the role.
                border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle)
            ) {
                Box {
                    Column(
                        // As wide as the panel, and a side one's as tall: the
                        // box beside the close leaves both to it.
                        modifier = Modifier
                            .fillMaxWidth()
                            .then(
                                if (side == KozmosDrawerSide.Left || side == KozmosDrawerSide.Right) {
                                    Modifier.fillMaxHeight()
                                } else {
                                    Modifier
                                }
                            )
                            .padding(KozmosDimensions.primitivesLayoutSpacing300),
                        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing300),
                        content = {
                            drawerContent()
                        }
                    )

                    if (showCloseButton) {
                        KozmosModalCloseButton(
                            onDismissRequest,
                            closeLabel,
                            // At the panel's top end on every side, as the
                            // inline drawer's and React's: a left drawer's lay
                            // over its title, and a bottom one's over its last
                            // words. The 48 target's centre where a 44 one 16
                            // in put it (decision 251).
                            Modifier.align(Alignment.TopEnd).padding(KozmosDrawerCloseInset)
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun KozmosDrawer(
    open: Boolean,
    onDismissRequest: () -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    bodyText: String? = null,
    side: KozmosDrawerSide = KozmosDrawerSide.Right,
    showCloseButton: Boolean = true,
    placement: KozmosDrawerPlacement = KozmosDrawerPlacement.Fixed,
    /** The close's name, and a fixed drawer's scrim's: "Close drawer" by default (GAP-372). */
    closeLabel: String = KozmosDrawerCloseLabel,
    /** False: back and the scrim leave a fixed drawer open (decision 273). */
    dismissible: Boolean = true,
    content: @Composable () -> Unit
) {
    KozmosDrawer(
        open = open,
        onDismissRequest = onDismissRequest,
        content = KozmosDrawerContent(
            title = title,
            description = description,
            bodyText = bodyText,
            side = side,
            showCloseButton = showCloseButton,
            placement = placement,
            closeLabel = closeLabel,
            dismissible = dismissible
        ),
        modifier = modifier,
        screenContent = content
    )
}

@Composable
fun KozmosDrawer(
    open: Boolean,
    onDismissRequest: () -> Unit,
    content: KozmosDrawerContent,
    modifier: Modifier = Modifier,
    screenContent: @Composable () -> Unit = {}
) {
    KozmosDrawer(
        open = open,
        onDismissRequest = onDismissRequest,
        modifier = modifier,
        side = content.side,
        // Inline, the close is the header's own, in its row: the panel's
        // title never runs under it.
        showCloseButton = content.showCloseButton && content.placement == KozmosDrawerPlacement.Fixed,
        placement = content.placement,
        label = content.title,
        closeLabel = content.closeLabel,
        dismissible = content.dismissible,
        drawerContent = {
            KozmosDrawerWords(content, onDismissRequest)
        },
        content = screenContent
    )
}

/**
 * A drawer's title, description and body. A fixed drawer's close is laid over
 * the panel's corner, so the title and description end where it starts, as
 * React's do; an inline one's is in their row.
 */
@Composable
internal fun KozmosDrawerWords(content: KozmosDrawerContent, onDismissRequest: () -> Unit) {
    val inline = content.placement == KozmosDrawerPlacement.Inline
    Box(
        Modifier.padding(
            end = if (content.showCloseButton && !inline) {
                KozmosDrawerCloseInset + KozmosModalCloseTarget - KozmosDimensions.primitivesLayoutSpacing300
            } else {
                0.dp
            }
        )
    ) {
        KozmosDrawerHeader(
            title = content.title,
            description = content.description,
            showCloseButton = content.showCloseButton && inline,
            onDismissRequest = onDismissRequest,
            closeLabel = content.closeLabel
        )
    }

    content.bodyText?.let { bodyText ->
        Text(
            text = bodyText,
            style = kozmosTextStyle(16.sp, weight = FontWeight.Normal),
            color = KozmosInk.Default
        )
    }
}

/**
 * The signature before `dismissible` (decision 273), kept for positional
 * calls: `dismissible` sits before the lambdas, so a call that passed
 * `drawerContent` by position after `closeLabel` would otherwise not compile.
 */
@Composable
fun KozmosDrawer(
    open: Boolean,
    onDismissRequest: () -> Unit,
    modifier: Modifier,
    side: KozmosDrawerSide,
    showCloseButton: Boolean,
    placement: KozmosDrawerPlacement,
    label: String?,
    closeLabel: String,
    drawerContent: @Composable ColumnScope.() -> Unit,
    content: @Composable () -> Unit
) = KozmosDrawer(
    open = open,
    onDismissRequest = onDismissRequest,
    modifier = modifier,
    side = side,
    showCloseButton = showCloseButton,
    placement = placement,
    label = label,
    closeLabel = closeLabel,
    dismissible = true,
    drawerContent = drawerContent,
    content = content
)

/** The title signature before `dismissible` (decision 273), kept for positional calls. */
@Composable
fun KozmosDrawer(
    open: Boolean,
    onDismissRequest: () -> Unit,
    title: String,
    modifier: Modifier,
    description: String?,
    bodyText: String?,
    side: KozmosDrawerSide,
    showCloseButton: Boolean,
    placement: KozmosDrawerPlacement,
    closeLabel: String,
    content: @Composable () -> Unit
) = KozmosDrawer(
    open = open,
    onDismissRequest = onDismissRequest,
    title = title,
    modifier = modifier,
    description = description,
    bodyText = bodyText,
    side = side,
    showCloseButton = showCloseButton,
    placement = placement,
    closeLabel = closeLabel,
    dismissible = true,
    content = content
)

/**
 * The signature before `closeLabel` (GAP-372), kept for positional calls:
 * `closeLabel` sits before the lambdas, so a call that passed `drawerContent`
 * by position after `label` would otherwise not compile.
 */
@Composable
fun KozmosDrawer(
    open: Boolean,
    onDismissRequest: () -> Unit,
    modifier: Modifier,
    side: KozmosDrawerSide,
    showCloseButton: Boolean,
    placement: KozmosDrawerPlacement,
    label: String?,
    drawerContent: @Composable ColumnScope.() -> Unit,
    content: @Composable () -> Unit
) = KozmosDrawer(
    open = open,
    onDismissRequest = onDismissRequest,
    modifier = modifier,
    side = side,
    showCloseButton = showCloseButton,
    placement = placement,
    label = label,
    closeLabel = KozmosDrawerCloseLabel,
    drawerContent = drawerContent,
    content = content
)

/** The title signature before `closeLabel` (GAP-372), kept for positional calls. */
@Composable
fun KozmosDrawer(
    open: Boolean,
    onDismissRequest: () -> Unit,
    title: String,
    modifier: Modifier,
    description: String?,
    bodyText: String?,
    side: KozmosDrawerSide,
    showCloseButton: Boolean,
    placement: KozmosDrawerPlacement,
    content: @Composable () -> Unit
) = KozmosDrawer(
    open = open,
    onDismissRequest = onDismissRequest,
    title = title,
    modifier = modifier,
    description = description,
    bodyText = bodyText,
    side = side,
    showCloseButton = showCloseButton,
    placement = placement,
    closeLabel = KozmosDrawerCloseLabel,
    content = content
)

/**
 * The signature before `placement` (GAP-198), kept for positional calls:
 * `placement` and `label` sit before the lambdas, so a call that passed
 * `drawerContent` by position would otherwise not compile.
 */
@Composable
fun KozmosDrawer(
    open: Boolean,
    onDismissRequest: () -> Unit,
    modifier: Modifier,
    side: KozmosDrawerSide,
    showCloseButton: Boolean,
    drawerContent: @Composable ColumnScope.() -> Unit,
    content: @Composable () -> Unit
) = KozmosDrawer(
    open = open,
    onDismissRequest = onDismissRequest,
    modifier = modifier,
    side = side,
    showCloseButton = showCloseButton,
    placement = KozmosDrawerPlacement.Fixed,
    label = null,
    drawerContent = drawerContent,
    content = content
)

/** The title signature before `placement` (GAP-198), kept for positional calls. */
@Composable
fun KozmosDrawer(
    open: Boolean,
    onDismissRequest: () -> Unit,
    title: String,
    modifier: Modifier,
    description: String?,
    bodyText: String?,
    side: KozmosDrawerSide,
    showCloseButton: Boolean,
    content: @Composable () -> Unit
) = KozmosDrawer(
    open = open,
    onDismissRequest = onDismissRequest,
    title = title,
    modifier = modifier,
    description = description,
    bodyText = bodyText,
    side = side,
    showCloseButton = showCloseButton,
    placement = KozmosDrawerPlacement.Fixed,
    content = content
)

@Composable
fun KozmosDrawerHeader(
    title: String,
    description: String? = null,
    showCloseButton: Boolean = true,
    onDismissRequest: (() -> Unit)? = null,
    /** The close's name: "Close drawer" by default (GAP-372). */
    closeLabel: String = KozmosDrawerCloseLabel
) {
    Row(verticalAlignment = Alignment.Top) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = kozmosTextStyle(18.sp, line = 24.sp),
                fontWeight = FontWeight.SemiBold,
                color = KozmosInk.Default
            )

            description?.let {
                Spacer(modifier = Modifier.defaultMinSize(minHeight = KozmosDimensions.primitivesLayoutSpacing100))
                Text(
                    text = it,
                    style = kozmosTextStyle(14.sp),
                    color = KozmosThemeTokens.primitivesColorsForeground400
                )
            }
        }

        if (showCloseButton && onDismissRequest != null) {
            // Where a fixed drawer's is beside the same title, React's place,
            // 2 under the middle of its line: it stood 12 under it, and held
            // a short header 48 tall.
            val line = with(LocalDensity.current) { kozmosLineToPx(18.sp, 24.sp).toDp() }
            KozmosModalCloseButton(
                onDismissRequest,
                closeLabel,
                Modifier.takingNoHeight(line / 2 + 2.dp)
            )
        }
    }
}

/** The drawer header's name before decision 274, kept for one minor release. */
@Deprecated(
    "Renamed KozmosDrawerHeader (decision 274)",
    ReplaceWith("KozmosDrawerHeader(title, description, showCloseButton, onDismissRequest, closeLabel)")
)
@Composable
fun DrawerHeader(
    title: String,
    description: String? = null,
    showCloseButton: Boolean = true,
    onDismissRequest: (() -> Unit)? = null,
    closeLabel: String = KozmosDrawerCloseLabel
) = KozmosDrawerHeader(title, description, showCloseButton, onDismissRequest, closeLabel)

/**
 * Drawer's and Dialog's close, one on every platform (decision 251,
 * GAP-372): Figma's close. Pointr's `x-close` (decision 253), as
 * `@kozmos-ds/icons` exports it and React and Vue draw it, is the 16 icon
 * stroked 2 × 16 / 24 with round caps, about 9.3 across, in muted grey
 * (Foreground/400, decision 245), centred in a 48 target, Compose's minimum
 * touch target, where the web and SwiftUI draw 44. It was Material's
 * `Icons.Default.Close` at its own 24, 14 across, in a 44 target, and then
 * Pointr's `x`, 8 across, until decision 253.
 */
@Composable
internal fun KozmosModalCloseButton(onClick: () -> Unit, label: String, modifier: Modifier = Modifier) {
    IconButton(modifier = modifier.size(KozmosModalCloseTarget), onClick = onClick) {
        Icon(
            imageVector = KozmosPointrIcons.XClose,
            contentDescription = label,
            tint = KozmosThemeTokens.primitivesColorsForeground400,
            modifier = Modifier.size(KozmosModalCloseIconSize)
        )
    }
}

/**
 * Lays its node out with no height, its middle [middle] under where it is
 * put: a close beside a title takes its width from the row and is level with
 * a line, and its target, taller than the words, never makes the row taller.
 */
internal fun Modifier.takingNoHeight(middle: Dp = 0.dp): Modifier = layout { measurable, constraints ->
    val placeable = measurable.measure(constraints.copy(minHeight = 0, maxHeight = Constraints.Infinity))
    layout(placeable.width, 0) { placeable.place(0, middle.roundToPx() - placeable.height / 2) }
}

@Composable
fun KozmosDrawer(
    drawerContent: @Composable ColumnScope.() -> Unit,
    modifier: Modifier = Modifier,
    drawerState: DrawerState = rememberDrawerState(initialValue = DrawerValue.Closed),
    content: @Composable () -> Unit
) {
    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                modifier = Modifier.padding(end = KozmosDimensions.primitivesLayoutSpacing700)
            ) {
                drawerContent()
            }
        },
        modifier = modifier,
        content = content
    )
}

/**
 * Inline (GAP-198): a panel in its box, not a modal, so there is no scrim and
 * nothing outside it closes it. A left or right one floats (decisions 139 and
 * 148): 16 from every edge of its region, 420 wide or the region less 16 each
 * side, as tall as its content up to the region less 16 above and below, and
 * then it scrolls, with the container's corners and its border all the way
 * round. A top or bottom one stays at its edge, across the region.
 */
@Composable
private fun androidx.compose.foundation.layout.BoxScope.InlineDrawer(
    side: KozmosDrawerSide,
    showCloseButton: Boolean,
    label: String?,
    closeLabel: String,
    onDismissRequest: () -> Unit,
    drawerContent: @Composable ColumnScope.() -> Unit
) {
    val floats = side == KozmosDrawerSide.Left || side == KozmosDrawerSide.Right
    val shape = if (floats) RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer) else drawerShape(side)
    Surface(
        modifier = inlineDrawerModifier(side)
            .kozmosShadow(KozmosShadowRole.Overlay, shape)
            // A panel beside the page, named by its title, its parts read in
            // turn: a pane, as a sheet is, with no modal state.
            .semantics {
                isTraversalGroup = true
                if (label != null) paneTitle = label
            },
        shape = shape,
        color = KozmosThemeTokens.semanticsSurface0,
        border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle)
    ) {
        Box {
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .padding(KozmosDimensions.primitivesLayoutSpacing300),
                verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing300),
                content = drawerContent
            )
            if (showCloseButton) {
                KozmosModalCloseButton(
                    onDismissRequest,
                    closeLabel,
                    Modifier
                        .align(Alignment.TopEnd)
                        .padding(KozmosDrawerCloseInset)
                )
            }
        }
    }
}

private fun androidx.compose.foundation.layout.BoxScope.inlineDrawerModifier(side: KozmosDrawerSide): Modifier =
    when (side) {
        // Logical, as the fixed drawer's sides are here: Left is the start.
        KozmosDrawerSide.Left, KozmosDrawerSide.Right -> Modifier
            .align(if (side == KozmosDrawerSide.Left) Alignment.TopStart else Alignment.TopEnd)
            .padding(KozmosDrawerInlineEdge)
            // Capped, then filled: a cap after the fill cannot undo it.
            .widthIn(max = KozmosDrawerInlineMaxWidth)
            .fillMaxWidth()
            .wrapContentHeight(Alignment.Top)

        KozmosDrawerSide.Top -> Modifier
            .align(Alignment.TopCenter)
            .fillMaxWidth()
            .heightIn(max = 360.dp)

        KozmosDrawerSide.Bottom -> Modifier
            .align(Alignment.BottomCenter)
            .fillMaxWidth()
            .heightIn(max = 360.dp)
    }

@Composable
private fun androidx.compose.foundation.layout.BoxScope.drawerSurfaceModifier(side: KozmosDrawerSide): Modifier =
    when (side) {
        KozmosDrawerSide.Left -> Modifier
            .fillMaxHeight()
            .kozmosFixedDrawerWidth()
            .align(Alignment.CenterStart)
            .kozmosShadow(KozmosShadowRole.Overlay, drawerShape(side))

        KozmosDrawerSide.Right -> Modifier
            .fillMaxHeight()
            .kozmosFixedDrawerWidth()
            .align(Alignment.CenterEnd)
            .kozmosShadow(KozmosShadowRole.Overlay, drawerShape(side))

        KozmosDrawerSide.Top -> Modifier
            .fillMaxWidth()
            .heightIn(max = 360.dp)
            .align(Alignment.TopCenter)
            .kozmosShadow(KozmosShadowRole.Overlay, drawerShape(side))

        KozmosDrawerSide.Bottom -> Modifier
            .fillMaxWidth()
            .heightIn(max = 360.dp)
            .align(Alignment.BottomCenter)
            .kozmosShadow(KozmosShadowRole.Overlay, drawerShape(side))
    }

/**
 * A fixed side drawer's width: 88% of its box, at most 384. `fillMaxWidth`
 * then `widthIn` never capped it, since a cap cannot undo the fill before it:
 * in an 800 box it was 704.
 */
private fun Modifier.kozmosFixedDrawerWidth(): Modifier = layout { measurable, constraints ->
    val width = minOf((constraints.maxWidth * 0.88f).toInt(), 384.dp.roundToPx())
        .coerceAtLeast(constraints.minWidth)
    val placeable = measurable.measure(constraints.copy(minWidth = width, maxWidth = width))
    layout(placeable.width, placeable.height) { placeable.placeRelative(0, 0) }
}

// A container's corner, 20, on the two corners that face the page, as React's
// rounded-*-container (decision 156).
internal fun drawerShape(side: KozmosDrawerSide): RoundedCornerShape =
    when (side) {
        KozmosDrawerSide.Left -> RoundedCornerShape(
            topEnd = KozmosDimensions.semanticsRadiusContainer,
            bottomEnd = KozmosDimensions.semanticsRadiusContainer
        )

        KozmosDrawerSide.Right -> RoundedCornerShape(
            topStart = KozmosDimensions.semanticsRadiusContainer,
            bottomStart = KozmosDimensions.semanticsRadiusContainer
        )

        KozmosDrawerSide.Top -> RoundedCornerShape(
            bottomStart = KozmosDimensions.semanticsRadiusContainer,
            bottomEnd = KozmosDimensions.semanticsRadiusContainer
        )

        KozmosDrawerSide.Bottom -> RoundedCornerShape(
            topStart = KozmosDimensions.semanticsRadiusContainer,
            topEnd = KozmosDimensions.semanticsRadiusContainer
        )
    }
