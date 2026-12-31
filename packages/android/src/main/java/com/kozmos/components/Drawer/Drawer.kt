package com.kozmos.components.drawer

import android.view.WindowManager
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.exclude
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.onConsumedWindowInsetsChanged
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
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
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import androidx.core.view.WindowCompat
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosEdge
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosCornerClose
import com.kozmos.components.surface.kozmosCornerEnd
import com.kozmos.components.surface.kozmosCornerTitle
import com.kozmos.components.surface.kozmosEdgeLine
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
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
 * How much of the page a drawer at a side always leaves beside it (decision
 * 334): enough to press, which closes the drawer, and to see that the page is
 * still there.
 */
internal val KozmosDrawerStrip = 48.dp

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
    // Open from the start, it is there: a phone that is turned does not bring
    // it in again. It moves as `open` changes (GAP-620).
    val presence = remember { MutableTransitionState(open) }
    presence.targetState = open
    // It leaves the way it came, whatever the app says of a closed one.
    val place = remember { arrayOf(side to placement) }
    if (open) place[0] = side to placement
    // Asked for once: on its way out it is closed already.
    val isOpen by rememberUpdatedState(open)
    val dismissed by rememberUpdatedState(drawerClosedBy(onDismissRequest))
    val dismiss = remember { { if (isOpen) dismissed() } }

    Box(modifier = modifier.fillMaxSize()) {
        content()

        val move = if (presence.currentState || presence.targetState) rememberDrawerMove(presence) else null
        val (from, where) = place[0]
        if (move != null && where == KozmosDrawerPlacement.Inline) {
            InlineDrawer(from, showCloseButton, label, closeLabel, dismiss, move, drawerContent)
        } else if (move != null) {
            // A window of its own while it is shown, as KozmosDialog's
            // (GAP-372): TalkBack walks the drawer alone, the page's controls
            // under its scrim left in the page's window, which this one
            // covers. It was drawn here, in the caller's box, where TalkBack
            // reached them. The window's back, and so TalkBack's back
            // gesture, closes it, as its scrim and its close do; it closes
            // on back wherever it is shown, needing no back dispatcher of the
            // host's.
            Dialog(
                onDismissRequest = dismiss,
                properties = DialogProperties(
                    dismissOnBackPress = dismissible,
                    dismissOnClickOutside = dismissible,
                    usePlatformDefaultWidth = false,
                    decorFitsSystemWindows = false
                )
            ) {
                KozmosDrawerWindow(move.leaving, reachesTheFoot = from != KozmosDrawerSide.Top)
                KozmosFixedDrawerLayer(from, showCloseButton, label, closeLabel, dismiss, dismissible, move, drawerContent)
            }
        }
    }
}

/**
 * What the visitor's own closing does: it is counted, then the app is asked,
 * as on the web. The app's own changes of `open` are not counted (GAP-648).
 */
@Composable
private fun drawerClosedBy(onDismissRequest: () -> Unit): () -> Unit {
    val trackEvent = LocalKozmosAnalytics.current
    return {
        trackEvent(KozmosAnalyticsEvent(component = "Drawer", eventName = "drawer_closed"))
        onDismissRequest()
    }
}

/**
 * The drawer's window adds nothing of its own: no dim and no motion, as the
 * drawer draws its own scrim and its own way in. A dialog window takes both
 * from its theme. While the drawer is [leaving] the page has its touches, its
 * keys and back again, as if the window had gone. Where the drawer
 * [reachesTheFoot] the phone's own buttons stand on it, so they are dark on a
 * light one and light on a dark one.
 */
@Composable
private fun KozmosDrawerWindow(leaving: Boolean, reachesTheFoot: Boolean) {
    val view = LocalView.current
    val window = (view.parent as? DialogWindowProvider)?.window
    val light = KozmosThemeTokens.semanticsSurface0.luminance() > 0.5f
    SideEffect {
        if (window != null && reachesTheFoot) WindowCompat.getInsetsController(window, view).isAppearanceLightNavigationBars = light
        window?.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
        window?.setWindowAnimations(0)
        val asleep = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        window?.setFlags(if (leaving) asleep else 0, asleep)
    }
}

/**
 * What an open fixed drawer's window holds: the scrim over the whole window,
 * a button named by [closeLabel] that closes it, and the panel at its side, a
 * pane named by [label], with its close. Drawn apart from the window so its
 * layout can be read on its own, as `KozmosDialogPanel` is.
 *
 * A panel at a side starts 16 under the status bar, where the tall bottom
 * sheet stops (decision 341), so its top faces the page too; with no bar there
 * it is as tall as the window. One at a side or at the foot runs to the foot,
 * under the navigation bar, and what it holds keeps clear of that bar.
 */
@Composable
internal fun KozmosFixedDrawerLayer(
    side: KozmosDrawerSide,
    showCloseButton: Boolean,
    label: String?,
    closeLabel: String,
    onDismissRequest: () -> Unit,
    dismissible: Boolean = true,
    move: DrawerMove? = null,
    drawerContent: @Composable ColumnScope.() -> Unit
) {
    val scrim = KozmosThemeTokens.semanticsOverlayScrim
    val bars = WindowInsets.systemBars
    val sideways = side == KozmosDrawerSide.Left || side == KozmosDrawerSide.Right
    val underBar = sideways && bars.getTop(LocalDensity.current) > 0
    val outside = if (side == KozmosDrawerSide.Top) bars else bars.only(WindowInsetsSides.Horizontal + WindowInsetsSides.Top)
    val toPage = if (underBar) setOf(facingEdge(side), KozmosEdge.Top) else setOf(facingEdge(side))
    Box(modifier = if (move?.leaving == true) Modifier.fillMaxSize().onlySeen() else Modifier.fillMaxSize()) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .drawBehind { drawRect(scrim, alpha = move?.shaded ?: 1f) }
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
        // system bars as the web's and SwiftUI's do.
        Box(
            Modifier
                .fillMaxSize()
                .windowInsetsPadding(outside)
                .padding(top = if (underBar) KozmosDimensions.primitivesLayoutSpacing200 else 0.dp)
        ) {
            Surface(
                // A pane named by its title or label, as Compose's own sheets
                // announce themselves.
                modifier = (if (move == null) Modifier else Modifier.onItsWay(move, side, outside))
                    .then(drawerSurfaceModifier(side))
                    .semantics { if (label != null) paneTitle = label }
                    .kozmosEdgeLine(toPage, drawerShape(side), KozmosThemeTokens.semanticsBorderSubtle),
                shape = drawerShape(side),
                // Its shadow is the modifier's, one, from the role.
                color = KozmosThemeTokens.semanticsSurface0
            ) {
                Box(
                    Modifier
                        .kozmosInsideEdge(facingEdge(side))
                        .then(if (underBar) Modifier.kozmosInsideEdge(KozmosEdge.Top) else Modifier)
                        .windowInsetsPadding(bars.only(WindowInsetsSides.Bottom))
                ) {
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
                            .padding(KozmosCorner.Pad),
                        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200),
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
                            // words.
                            Modifier.align(Alignment.TopEnd).kozmosCornerClose()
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
    // An app often empties the words as it closes the drawer, which leaves with those it had.
    val held = remember { arrayOf(content) }
    if (open) held[0] = content
    val shown = held[0]
    KozmosDrawer(
        open = open,
        onDismissRequest = onDismissRequest,
        modifier = modifier,
        side = shown.side,
        // Inline, the close is the header's own, in its row: the panel's
        // title never runs under it.
        showCloseButton = shown.showCloseButton && shown.placement == KozmosDrawerPlacement.Fixed,
        placement = shown.placement,
        label = shown.title,
        closeLabel = shown.closeLabel,
        dismissible = shown.dismissible,
        drawerContent = {
            KozmosDrawerWords(shown, onDismissRequest)
        },
        content = screenContent
    )
}

/**
 * A drawer's title, description and body. A fixed drawer's close is laid over
 * the panel's corner, so the title and description end 12 before it, as
 * React's do; an inline one's is in their row.
 */
@Composable
internal fun KozmosDrawerWords(content: KozmosDrawerContent, onDismissRequest: () -> Unit) {
    val inline = content.placement == KozmosDrawerPlacement.Inline
    Box(
        Modifier.padding(
            end = if (content.showCloseButton && !inline) KozmosCorner.Room else 0.dp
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
    Row(
        horizontalArrangement = Arrangement.spacedBy(KozmosCorner.Before),
        verticalAlignment = Alignment.Top
    ) {
        Column(modifier = Modifier.weight(1f)) {
            val titleStyle = kozmosTextStyle(18.sp, line = 24.sp)
            Text(
                text = title,
                style = titleStyle,
                fontWeight = FontWeight.SemiBold,
                color = KozmosInk.Default,
                modifier = Modifier.kozmosCornerTitle(titleStyle).semantics { heading() }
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
            // In the panel's corner, where a fixed drawer's is beside the
            // same title: past the header's end and top by 8, into the 16 a
            // drawer has round its content.
            KozmosModalCloseButton(drawerClosedBy(onDismissRequest), closeLabel, Modifier.kozmosCornerEnd(takesHeight = false))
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

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun KozmosDrawer(
    drawerContent: @Composable ColumnScope.() -> Unit,
    modifier: Modifier = Modifier,
    drawerState: DrawerState = rememberDrawerState(initialValue = DrawerValue.Closed),
    content: @Composable () -> Unit
) {
    // 64 of the page beside it, or the strip clear of a bar or a cutout there (decision 334).
    val more = KozmosDimensions.primitivesLayoutSpacing700 - KozmosDrawerStrip
    val beside = WindowInsets(left = more, right = more)
        .union(WindowInsets.systemBars.union(WindowInsets.displayCutout))
        .only(WindowInsetsSides.End)
    // 16 under the status bar (decision 341), but for one that stands under it already, in a page's own bars.
    var kept by remember { mutableStateOf(WindowInsets(0)) }
    val bar = WindowInsets.systemBars.only(WindowInsetsSides.Top)
    val underBar = bar.exclude(kept).getTop(LocalDensity.current) > 0
    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                modifier = Modifier
                    .windowInsetsPadding(beside)
                    .padding(end = KozmosDrawerStrip)
                    .windowInsetsPadding(bar)
                    .padding(top = if (underBar) KozmosDimensions.primitivesLayoutSpacing200 else 0.dp)
            ) {
                drawerContent()
            }
        },
        modifier = modifier.onConsumedWindowInsetsChanged { kept = it },
        content = content
    )
}

/**
 * Inline (GAP-198): a panel in its box, not a modal, so there is no scrim and
 * nothing outside it closes it. A left or right one floats (decisions 139 and
 * 148): 16 from every edge of its region, 420 wide or the region less 16 each
 * side, as tall as its content up to the region less 16 above and below, and
 * then it scrolls, with the panel's corners and its border all the way
 * round. A top or bottom one stays at its edge, across the region.
 */
@Composable
private fun androidx.compose.foundation.layout.BoxScope.InlineDrawer(
    side: KozmosDrawerSide,
    showCloseButton: Boolean,
    label: String?,
    closeLabel: String,
    onDismissRequest: () -> Unit,
    move: DrawerMove,
    drawerContent: @Composable ColumnScope.() -> Unit
) {
    val floats = side == KozmosDrawerSide.Left || side == KozmosDrawerSide.Right
    val shape = if (floats) RoundedCornerShape(KozmosCorner.Radius) else drawerShape(side)
    val line = KozmosThemeTokens.semanticsBorderSubtle
    Surface(
        modifier = inlineDrawerModifier(side)
            .onItsWay(move, side, if (floats) WindowInsets(KozmosDrawerInlineEdge, KozmosDrawerInlineEdge, KozmosDrawerInlineEdge, KozmosDrawerInlineEdge) else WindowInsets(0))
            .then(if (move.leaving) Modifier.onlySeen() else Modifier)
            .kozmosShadow(KozmosShadowRole.Overlay, shape)
            // A floating one's line is all the way round; one at its edge has
            // it where it faces the page.
            .then(if (floats) Modifier else Modifier.kozmosEdgeLine(facingEdge(side), shape, line))
            // A panel beside the page, named by its title, its parts read in
            // turn: a pane, as a sheet is, with no modal state.
            .semantics {
                isTraversalGroup = true
                if (label != null) paneTitle = label
            },
        shape = shape,
        color = KozmosThemeTokens.semanticsSurface0,
        border = if (floats) BorderStroke(1.dp, line) else null
    ) {
        Box(if (floats) Modifier.kozmosInsideEdge() else Modifier.kozmosInsideEdge(facingEdge(side))) {
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .padding(KozmosCorner.Pad),
                verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200),
                content = drawerContent
            )
            if (showCloseButton) {
                KozmosModalCloseButton(onDismissRequest, closeLabel, Modifier.align(Alignment.TopEnd).kozmosCornerClose())
            }
        }
    }
}

@Composable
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
            .heightIn(max = drawerMostHeight())

        KozmosDrawerSide.Bottom -> Modifier
            .align(Alignment.BottomCenter)
            .fillMaxWidth()
            .heightIn(max = drawerMostHeight())
    }

@Composable
private fun androidx.compose.foundation.layout.BoxScope.drawerSurfaceModifier(side: KozmosDrawerSide): Modifier =
    when (side) {
        KozmosDrawerSide.Left -> Modifier
            .fillMaxHeight()
            .kozmosFixedDrawerWidth(side)
            .align(Alignment.CenterStart)
            .kozmosShadow(KozmosShadowRole.Overlay, drawerShape(side))

        KozmosDrawerSide.Right -> Modifier
            .fillMaxHeight()
            .kozmosFixedDrawerWidth(side)
            .align(Alignment.CenterEnd)
            .kozmosShadow(KozmosShadowRole.Overlay, drawerShape(side))

        KozmosDrawerSide.Top -> Modifier
            .fillMaxWidth()
            .heightIn(max = drawerMostHeight())
            .align(Alignment.TopCenter)
            .kozmosShadow(KozmosShadowRole.Overlay, drawerShape(side))

        KozmosDrawerSide.Bottom -> Modifier
            .fillMaxWidth()
            .heightIn(max = drawerMostHeight() + WindowInsets.systemBars.asPaddingValues().calculateBottomPadding())
            .align(Alignment.BottomCenter)
            .kozmosShadow(KozmosShadowRole.Overlay, drawerShape(side))
    }

/**
 * A fixed side drawer's width: 384, or its window's less [KozmosDrawerStrip]
 * where that is narrower (decision 334): a phone 360 wide gives it 312. The
 * box it is in keeps clear of the system's bars; a cutout on the page's side
 * that reaches past them hides page too, so it is not counted in the strip.
 */
@Composable
private fun Modifier.kozmosFixedDrawerWidth(side: KozmosDrawerSide): Modifier {
    val cutout = WindowInsets.displayCutout.exclude(WindowInsets.systemBars)
    return layout { measurable, constraints ->
        val pageAtTheRight = (side == KozmosDrawerSide.Left) == (layoutDirection == LayoutDirection.Ltr)
        val hidden = if (pageAtTheRight) cutout.getRight(this, layoutDirection) else cutout.getLeft(this, layoutDirection)
        // A cap after a fill cannot undo it, so both are here.
        val width = minOf(constraints.maxWidth - hidden - KozmosDrawerStrip.roundToPx(), 384.dp.roundToPx())
            .coerceAtLeast(constraints.minWidth)
        val placeable = measurable.measure(constraints.copy(minWidth = width, maxWidth = width))
        layout(placeable.width, placeable.height) { placeable.placeRelative(0, 0) }
    }
}

/** How tall a top or bottom drawer grows with what it holds: 80% of the window, as React's `80vh`. */
@Composable
@ReadOnlyComposable
private fun drawerMostHeight(): Dp = (LocalConfiguration.current.screenHeightDp * 0.8f).dp

/** The edge of a drawer that faces the page. */
private fun facingEdge(side: KozmosDrawerSide): KozmosEdge = when (side) {
    KozmosDrawerSide.Left -> KozmosEdge.End
    KozmosDrawerSide.Right -> KozmosEdge.Start
    KozmosDrawerSide.Top -> KozmosEdge.Bottom
    KozmosDrawerSide.Bottom -> KozmosEdge.Top
}

// A panel's corner, 24, on the two corners that face the page, as React's
// rounded-*-panel: its close stands in one (decision 313).
internal fun drawerShape(side: KozmosDrawerSide): RoundedCornerShape =
    when (side) {
        KozmosDrawerSide.Left -> RoundedCornerShape(topEnd = KozmosCorner.Radius, bottomEnd = KozmosCorner.Radius)
        KozmosDrawerSide.Right -> RoundedCornerShape(topStart = KozmosCorner.Radius, bottomStart = KozmosCorner.Radius)
        KozmosDrawerSide.Top -> RoundedCornerShape(bottomStart = KozmosCorner.Radius, bottomEnd = KozmosCorner.Radius)
        KozmosDrawerSide.Bottom -> RoundedCornerShape(topStart = KozmosCorner.Radius, topEnd = KozmosCorner.Radius)
    }
