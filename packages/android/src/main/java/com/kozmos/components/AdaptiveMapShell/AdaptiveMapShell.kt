package com.kozmos.components.adaptivemapshell

import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.snap
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.absolutePadding
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import com.kozmos.components.motion.kozmosMoving
import kotlin.math.roundToInt
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.windowInsetsBottomHeight
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.union
import androidx.compose.runtime.movableContentOf
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.AbsoluteAlignment
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.layout.AlignmentLine
import androidx.compose.ui.layout.HorizontalAlignmentLine
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpRect
import androidx.compose.ui.unit.height
import androidx.compose.ui.unit.width
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.traversalIndex
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.zIndex
import kotlin.math.abs
import androidx.compose.ui.unit.Velocity
import androidx.compose.ui.unit.dp
import kotlin.math.roundToInt
import com.kozmos.contracts.KozmosMapCollisionInsets
import com.kozmos.contracts.KozmosMapReadiness
import com.kozmos.components.motion.KozmosTransitions
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosShadowedSurface
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.LocalKozmosSurfaceStyle
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosDimensions

enum class KozmosMapPanelPlacement {
    Start,
    End
}

/**
 * The peek anchor's bottom edge, carried up to the sheet as an alignment
 * line: the sheet reads it while it measures its content, in the same frame,
 * as the iOS shell reads its anchor preference. Two anchors: the lower wins.
 */
internal val KozmosPanelPeekAnchorLine = HorizontalAlignmentLine(::maxOf)

/**
 * Marks the row the sheet's smallest detent rests on: `Collapsed` then
 * resolves to this row's bottom edge plus a margin, within a quarter and
 * three quarters of the shell — the prototype's place card peeks at its Go
 * row. Without an anchor `Collapsed` is a fifth of the shell.
 */
fun Modifier.kozmosPanelPeekAnchor(): Modifier = layout { measurable, constraints ->
    val placeable = measurable.measure(constraints)
    layout(placeable.width, placeable.height, mapOf(KozmosPanelPeekAnchorLine to placeable.height)) {
        placeable.place(0, 0)
    }
}

/** The detents a bottom sheet offers unless told otherwise; it rests at medium. */
val KozmosDefaultPanelDetents: List<KozmosMapPanelDetent> =
    listOf(KozmosMapPanelDetent.Collapsed, KozmosMapPanelDetent.Medium, KozmosMapPanelDetent.Large)

/**
 * What the shell's panel leaves empty above its content (GAP-083): the
 * handle's 16dp row, the 16dp gap below a `panelHeader`, or the shell's
 * 16dp top inset when neither is present (including beside the map).
 * A part with its own top padding and no surface of its own tops
 * it up to what it needs rather than adding to it, as
 * `KozmosBrowseCategoriesPanel` and `KozmosRoutePreviewPanel` do; a part that
 * draws its own bordered surface keeps its padding inside the border, since
 * this space lies outside it. `KozmosPOIDetailPanel` in its sheet
 * presentation, a hosted `KozmosRouteSetupPanel` and a hosted
 * `KozmosRouteSummary`, first in the panel, take the space itself: they start
 * at the panel's very top, their button in its corner (decision 316). 0
 * outside a shell. It describes the panel's top: a product that puts such a
 * part under a row of its own provides 0 for this and
 * [LocalKozmosPanelClearanceTop] to it, or the part tops up to a space that
 * is not above it.
 */
val LocalKozmosPanelInsetTop = compositionLocalOf { 0.dp }

/**
 * How far the panel content's first control must still sit below
 * [LocalKozmosPanelInsetTop] (GAP-083): 4dp under a handle — half of what its
 * 16dp row falls short of 24 — so the handle's target keeps its WCAG 2.5.8
 * spacing; 0 everywhere else, which is how a part in the panel's corner
 * knows that no handle is beside it.
 */
val LocalKozmosPanelClearanceTop = compositionLocalOf { 0.dp }

/**
 * What the shell's panel leaves empty below its content (GAP-085): 16dp, in a
 * side panel above its bottom edge and in a sheet above the navigation bar's
 * inset, which the sheet keeps its content above as well. So content the
 * product lays out itself ends 16 above the panel's edge, as it starts 16
 * below its top. A part with its own bottom padding and no surface of its own
 * tops it up to what it needs rather than adding to it, as
 * `KozmosRoutePreviewPanel` does, and `KozmosPOIDetailPanel` in its sheet
 * presentation and `KozmosBrowseCategoriesPanel` do when they do not scroll;
 * a part that draws its own bordered surface keeps its padding inside the
 * border. A scroller that ends the panel takes the space as its own end
 * padding instead, through [kozmosPanelScrollEndPadding], and runs to the
 * panel's edge. 0 outside a shell, and 0 while a part fills the panel (the
 * assistant, GAP-124), which ends itself, as React's
 * `--kozmos-panel-inset-bottom`. It describes the panel's bottom: a product
 * that puts such a part above a row of its own provides 0 for this to it,
 * which also stops the part claiming the end.
 */
val LocalKozmosPanelInsetBottom = compositionLocalOf { 0.dp }

/**
 * The surface of the shell's panel under what it hosts, a sheet's or a side
 * panel's, solid or glass; null outside a shell. The panel's surface is the
 * one surface (decision 43): a part that fills its own box standing alone,
 * as `KozmosRoutePreviewPanel` does, paints no fill on it, so a glass panel
 * shows through it and a solid one looks as it did, its fill being the
 * same background colour. A part that draws a bordered card of its own
 * keeps it. Provided to the panel's header and its content alike.
 */
val LocalKozmosPanelSurface = compositionLocalOf<KozmosSurfaceStyle?> { null }

/**
 * True when the map shell's credits slot has less room than the
 * attribution's full height: `KozmosMapAttribution` then gives way, never
 * clipped into a scroll region (GAP-135). Beside a side panel, and with no
 * brand drawn, the brand gives way first and the credits stay (decision 58);
 * on a phone, where the logo never gives way to the credits (decision 246),
 * the whole attribution leaves while its brand shows. Provided by the shell;
 * never a product's.
 */
internal val LocalKozmosMapAttributionCompact = compositionLocalOf { false }

/**
 * The map shell's layout, for what it hosts: true on a phone and over a sheet
 * on any screen, false beside a side panel and on a tablet's map with no
 * panel, null outside a shell.
 * `KozmosMapAttribution` reads it to know whether it draws the logo alone
 * (decision 246). Provided by the shell; never a product's.
 */
internal val LocalKozmosMapShellBottomSheet = compositionLocalOf<Boolean?> { null }

/**
 * What the shell's top bar holds. A `KozmosManoeuvreCard` in it is the turn:
 * it goes with what the sheet says of the route, and any other bar is across
 * the map (decisions 336 and 337).
 */
@Stable
internal class KozmosMapBar {
    /** How many manoeuvre cards are in it. */
    var turns by mutableIntStateOf(0)
}

internal val LocalKozmosMapBar = staticCompositionLocalOf<KozmosMapBar?> { null }

/** The button that opens the information of a `KozmosMapInfo` round the shell, where it asks the shell to hold it. */
internal val LocalKozmosMapInfoTrigger = compositionLocalOf<(@Composable () -> Unit)?> { null }

/** The handle's row: deliberately shallow, an affordance at the sheet's top edge. */
private val SheetHandleRowHeight = KozmosDimensions.primitivesLayoutSpacing200
private val PanelContentSpacing = KozmosDimensions.primitivesLayoutSpacing200

// What is over what, on a map with its logo and credits (decision 296): the
// map, its top bar and its panel in the order they are composed, then these.
// All of them stop 16 above a sheet, so none is ever over it; under it, the
// sheet's handle, 48dp tall to TalkBack, took from the credits the strip that
// keeps them reachable (`KozmosMapAttribution`'s overhang).
private const val CreditsLayer = 1f
/** Every control and the status. */
private const val ControlsLayer = 2f
/** The credits while a keyboard's focus is in them. */
private const val FocusedCreditsLayer = 3f

/** How many frames the layout has to stay as it is before it is told. */
private const val SettledFrames = 3

/** Less of the turn than this over a sheet pulled up is not worth drawing. */
private val LeastTurn = 96.dp

/**
 * Between two edges of the map, from its own left and physical in any reading
 * direction. They are asked for as it is laid out, so a turn that has just come
 * into the top bar stands in its place in its first frame.
 */
private fun Modifier.between(edges: () -> Pair<Dp, Dp>) = layout { measurable, constraints ->
    val (left, right) = edges()
    val x = left.roundToPx()
    val width = (right.roundToPx() - x).coerceAtLeast(0)
    val placeable = measurable.measure(constraints.copy(minWidth = width, maxWidth = width))
    layout(constraints.maxWidth, placeable.height) { placeable.place(x, 0) }
}

/** A press anywhere in this box stays in it: none goes on to what is under it. */
private fun Modifier.keepsPresses() = pointerInput(Unit) {}

/**
 * Not drawn and not pressed, nor anything in it, and still in the semantics
 * at its size: a layer clipped to nothing takes no press, where an `alpha` of
 * 0 alone does.
 */
internal fun Modifier.neitherDrawnNorPressed() = graphicsLayer {
    alpha = 0f
    clip = true
    shape = NoShape
}

private val NoShape = object : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density) = Outline.Rectangle(Rect.Zero)
}

/**
 * WCAG 2.5.8: a target smaller than 24dp keeps a 24dp circle on its centre
 * clear of every other target. The handle's row is one.
 */
private val MinimumTargetSpacing = 24.dp

/** How far the first control under the handle's row keeps below it: half of what the row falls short of a 24dp target, 4. */
private val HandleClearance = (MinimumTargetSpacing - SheetHandleRowHeight) / 2

/**
 * Adaptive container that layers a map, its controls, and a detail panel.
 *
 * Mirrors the React `AdaptiveMapShell`. The shell owns layout and z-ordering
 * only. [collisionInsets] are surfaced back to the caller through
 * [onCollisionInsetsChange] so the map renderer can pad its camera — layout
 * alone cannot move SDK labels, routes, attribution, or marker collision boxes.
 *
 * The [panel]'s content is told what the panel leaves empty above it, and how
 * far its first control must keep below that — [LocalKozmosPanelInsetTop] and
 * [LocalKozmosPanelClearanceTop] — so a part with its own top padding and no
 * surface of its own, as `KozmosBrowseCategoriesPanel` and
 * `KozmosRoutePreviewPanel` are, tops it up rather than adding to it (GAP-083,
 * decision 14). A place's card, a route's setup and a route's summary at the
 * panel's very top stand in its corner instead, beside a sheet's handle
 * (decision 316). All of it is inside the panel's own line. The panel keeps 16 below
 * its content too, above a side panel's edge and above a sheet's safe inset,
 * and says so in [LocalKozmosPanelInsetBottom], which those parts top their
 * own bottom padding up to (GAP-085). A scroller that ends the panel claims
 * that space with [kozmosPanelScrollEndPadding] and runs to the panel's edge,
 * its last row stopping above it only at the end of the scroll, as on iOS
 * and the web.
 */
@Composable
fun KozmosAdaptiveMapShell(
    map: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    mapLabel: String = "Map",
    mapStatus: KozmosMapReadiness = KozmosMapReadiness.Ready,
    mapStatusContent: (@Composable () -> Unit)? = null,
    /**
     * The column of controls, at the top on the side the panel is not. One too
     * tall for its room is not drawn, and is kept as it is for when there is.
     */
    controls: (@Composable () -> Unit)? = null,
    /**
     * Centred at the top of the map, beside a side panel: guidance, or the
     * app's banner. Guidance, a `KozmosManoeuvreCard`, goes with the sheet: on
     * a phone on its side it stands over it in the same column, and the sheet
     * pulled up slides over it, which is then not drawn and not read (decision
     * 336); on a tablet it is a phone's width, in the middle (decision 337).
     * Any other bar is across the map. A phone shows no search and no
     * categories over the map (decision 298): the search, or the category
     * field in its place, is the first thing in the sheet, as [panelHeader],
     * and stays reachable at the lowest detent.
     */
    topBar: (@Composable () -> Unit)? = null,
    panel: (@Composable () -> Unit)? = null,
    /**
     * Drawn under the sheet's handle and above [panel], and not scrolled with
     * it: a search field, the assistant button, or a chosen category stays put
     * while the results under it scroll (row 73). Every detent counts it — a
     * sheet fitted to its content includes it, an anchor in it
     * (`Modifier.kozmosPanelPeekAnchor()`) is honoured, and with no anchor a
     * collapsed sheet is tall enough to show all of it. A vertical drag on it
     * moves the sheet whatever the content has scrolled — nothing in it
     * scrolls vertically, so the sheet's own drag takes it — and a sideways
     * one stays with it, for a row of chips that scrolls. Under the handle it
     * starts 4dp below the handle's row, so its first control keeps the
     * handle's target clear (WCAG 2.5.8). In a side panel it is the panel's
     * first row.
     */
    panelHeader: (@Composable () -> Unit)? = null,
    panelLabel: String = "Map details",
    /**
     * The side a side panel stands at, and the sheet on a phone on its side:
     * the start unless asked for the end (decision 297), as React's. The
     * [topBar], the top corners and the [controls] column keep to the other
     * side, the column over an upright phone's sheet too: at the top end, and
     * at the top start with [KozmosMapPanelPlacement.End]. On a tablet the
     * sheet is in the middle and this says nothing (decision 337).
     */
    panelPlacement: KozmosMapPanelPlacement = KozmosMapPanelPlacement.Start,
    collisionInsets: KozmosMapCollisionInsets = KozmosMapCollisionInsets.Zero,
    onCollisionInsetsChange: ((KozmosMapCollisionInsets) -> Unit)? = null,
    /**
     * What the panel sits on: solid by default, glass where the product asks
     * for it. Glass has no blur in Compose, so a map's names show through a
     * sheet over them: keep a route's sheet solid (decision 363).
     */
    panelSurface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    /**
     * Where a bottom sheet may rest: collapsed (a fifth of the shell, or the
     * content's peek anchor), medium (54 %), large (94 %), fitted to its
     * content, a fraction or a height. Dragged anywhere on the sheet, it
     * snaps to the nearest of these; a scrollable inside it scrolls only at
     * the largest. Unset, the sheet offers collapsed, medium and large and
     * rests at medium.
     */
    panelDetents: List<KozmosMapPanelDetent> = KozmosDefaultPanelDetents,
    /** The detent the sheet rests at: controlled, with [onPanelDetentChange]. */
    panelDetent: KozmosMapPanelDetent? = null,
    /** Independent logical corners, measured together and wrapped when needed. */
    controlsBottomStart: (@Composable () -> Unit)? = null,
    controlsBottomEnd: (@Composable () -> Unit)? = null,
    bottomControlsPadCamera: Boolean = false,
    /**
     * The map's logo and credits, a `KozmosMapAttribution`: centred on the map
     * at its bottom, or 16 above the sheet and moving with it. They never move
     * for a control or a [status], which are drawn over them where they meet
     * and take the press there (decision 296), and give way only to a map too
     * short for them. On a phone on its side they stand in the middle of the
     * map beside the sheet's column, a sheet there or not (decision 349).
     * While a hardware keyboard's focus is in them they come in front, and the
     * status moves off them. On a phone, and over a sheet on any screen,
     * `KozmosMapAttribution` draws the logo alone (decision 246); there the
     * credits belong in the Information panel.
     */
    attribution: (@Composable () -> Unit)? = null,
    /** Translatable name for the legacy controls container; children remain independently accessible. */
    controlsLabel: String = "Map controls",
    /** Translatable name shared by both registered bottom corners. */
    bottomControlsLabel: String = "Map corner controls",
    /**
     * The map's status (GAP-123, decision 119): a `KozmosMapStatusPill`
     * saying "Calculating step-free route", or a route notice (GAP-338),
     * between the bottom corners and level with them, centred on the map. It
     * is drawn over the logo and credits, which never move for it (decision
     * 296), and all it draws takes the press; beside it the map does. It stays
     * between the corners, as wide as the gap they leave, and never over them;
     * with no readable middle slot it is not drawn and still announces
     * (GAP-338, 1 Dec 2026), but on a phone on its side it goes over them.
     * With no room above the sheet it is not drawn either, and stays in the
     * semantics, so a pill still announces. It never
     * pads the camera, so a status coming and going does not move the map, and
     * a side panel or a controls column clear of it keeps its height.
     */
    status: (@Composable () -> Unit)? = null,
    /**
     * The logical top corners, 16 under the top bar and beside a side panel.
     * The end holds Exit building above the map's information (SDK-UI-006,
     * decision 297), one `Column` aligned to its end, or Exit building alone
     * under a `KozmosMapInfo` whose button asks for the shell: the panel, with
     * the search in it, has the start. That is a tablet's: a phone shows no Exit
     * building, and its information stands alone (decision 298). The shell
     * draws what it is given, so leaving them out is the product's. The two
     * share a row, or the start sits above the end when both do not fit, and
     * [controls] start 16 below them. They pad the camera's top only
     * with [controlsPadCamera]. With no room above the sheet they stay
     * composed but are not placed, as the bottom corners.
     */
    controlsTopStart: (@Composable () -> Unit)? = null,
    controlsTopEnd: (@Composable () -> Unit)? = null,
    /** Translatable name shared by both top corners. */
    topControlsLabel: String = "Map top corner controls",
    controlsPadCamera: Boolean = false,
    /** What TalkBack calls the sheet's grip. */
    panelHandleLabel: String = "Panel height",
    /** What TalkBack says the grip is at, for the detent the sheet rests at: "Half height", say. */
    panelDetentLabel: (KozmosMapPanelDetent) -> String = { it.description },
    /**
     * Where the panel is: a sheet on every screen unless told, across an
     * upright phone, at the side of one on its side and in the middle of a
     * tablet; or beside the map, where the product asks for it. What is drawn
     * decides everything that differs between the two, the grip, the panel's
     * corners and the logo included.
     */
    panelPresentation: KozmosMapPanelPresentation = KozmosMapPanelPresentation.Auto,
    /**
     * What the product keeps for itself at the shell's edges, in dp: a banner
     * of its own, a bar the system does not report. The map, its panel and
     * everything over it are laid out in what it leaves, and keep the
     * device's safe areas in there as well. [collisionInsets] are the
     * camera's alone.
     */
    safeAreaInsets: KozmosMapCollisionInsets = KozmosMapCollisionInsets.Zero,
    /**
     * The parts of the shell that nothing breaks, either side of a hinge: the
     * product reads the device's fold and says where they are, in dp from the
     * shell's top left corner. The largest is the map's, with all that stands
     * over it. Unless [panelPresentation] says otherwise, a second one that is
     * large enough is the panel's, which fills it with no grip: under the map,
     * or at its [panelPlacement] beside it. With none that can be used nothing
     * is drawn, and all of it is kept for when one can.
     */
    usableRegions: List<DpRect>? = null,
    /**
     * Whether the on-screen keyboard is kept clear of as [safeAreaInsets] are,
     * as on the web: the sheet, its grip and the controls stand on the
     * keyboard. Off, the sheet stays where it is as the keyboard comes over
     * it, and only what it holds ends above the keyboard. A window that is
     * made smaller by the keyboard is all the shell has either way.
     */
    followsKeyboard: Boolean = false,
    /**
     * Told which screen the shell is on and where the map and the panel are
     * once they are first laid out, and once for each change: a turn of the
     * screen, a panel that comes or goes, a new detent. A sheet under a finger
     * tells each step; let go, it tells where it is going to rest and not the
     * steps on the way.
     */
    onLayoutChange: ((KozmosAdaptiveMapLayout) -> Unit)? = null,
    onPanelDetentChange: ((KozmosMapPanelDetent) -> Unit)? = null
) {
    val density = LocalDensity.current
    val direction = LocalLayoutDirection.current
    var topHeight by remember { mutableStateOf(0.dp) }
    var controlsHeight by remember { mutableStateOf(0.dp) }
    var panelHeight by remember { mutableStateOf(0.dp) }
    var sidePanelHeight by remember { mutableStateOf(0.dp) }
    // The corners' own height, whether or not they fit.
    var bottomControlsHeight by remember { mutableStateOf(0.dp) }
    var bottomStartWidth by remember { mutableStateOf(0.dp) }
    var bottomEndWidth by remember { mutableStateOf(0.dp) }
    // The attribution as drawn (when compact, without its brand beside a side
    // panel or with no brand drawn, and nothing on a phone while its brand
    // shows, decision 246), and its full height with the brand: what the panel's sizing reserves, so the brand
    // giving way never moves the panel. Measured as drawn while the brand
    // shows, and from an unplaced copy while it has given way, so it follows a
    // change of size or text either way (GAP-135).
    var attributionHeight by remember { mutableStateOf(0.dp) }
    var attributionFullHeight by remember { mutableStateOf(0.dp) }
    var attributionCompact by remember { mutableStateOf(false) }
    var shellPlace by remember { mutableStateOf<IntRect?>(null) }
    // The top corners' height, the status's size and the controls column's
    // width, whether or not they are drawn (GAP-123).
    var topControlsHeight by remember { mutableStateOf(0.dp) }
    var statusHeight by remember { mutableStateOf(0.dp) }
    var statusWidth by remember { mutableStateOf(0.dp) }
    var controlsWidth by remember { mutableStateOf(0.dp) }
    var topCornerWidth by remember { mutableStateOf(0.dp) }
    // The map's information stands under what the corner holds.
    val information = LocalKozmosMapInfoTrigger.current
    val topEnd: (@Composable () -> Unit)? = if (information == null) controlsTopEnd else ({
        Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)) {
            controlsTopEnd?.invoke()
            information()
        }
    })
    // Whether the top bar is the turn, and a keyboard's focus is in it.
    val bar = remember { KozmosMapBar() }
    var barFocused by remember { mutableStateOf(false) }
    // A hardware keyboard's focus is in the credits: a finger never puts it
    // there, as a clickable takes focus only out of touch mode.
    var creditsFocused by remember { mutableStateOf(false) }

    // Where the panel is, a sheet, a side or a region of its own, is no reason
    // to start it anew: what is typed and scrolled in it goes with it.
    val latestPanel by rememberUpdatedState(panel)
    val latestHeader by rememberUpdatedState(panelHeader)
    val movedPanel = remember { movableContentOf { latestPanel?.invoke() } }
    val movedHeader = remember { movableContentOf { latestHeader?.invoke() } }
    val panelContent = if (panel != null) movedPanel else null
    val headerContent = if (panelHeader != null) movedHeader else null
    // Where the sheet rests, or is under a finger; null until it is measured.
    var sheetRest by remember { mutableStateOf<Dp?>(null) }
    var sheetHeld by remember { mutableStateOf(false) }
    // It is under a finger, or on its way to a detent.
    var sheetMoves by remember { mutableStateOf(false) }
    val view = LocalView.current

    BoxWithConstraints(
        modifier = modifier
            .onGloballyPositioned { val p = it.positionInWindow(); shellPlace = IntRect(IntOffset(p.x.roundToInt(), p.y.roundToInt()), it.size) }
            .fillMaxWidth()
            .background(KozmosThemeTokens.primitivesColorsBackground100)
    ) {
        val panelRight = (panelPlacement == KozmosMapPanelPlacement.End) == (direction == LayoutDirection.Ltr)
        // What the keyboard covers of the shell, where that is asked for:
        // what stands under the shell is covered first.
        val keyboard = if (followsKeyboard) with(density) {
            val under = shellPlace?.let { view.rootView.height - it.bottom } ?: 0
            (WindowInsets.ime.getBottom(this) - maxOf(0, under)).coerceIn(0, maxHeight.roundToPx()).toDp()
        } else 0.dp
        val strip = safeAreaInsets.strip(keyboard)
        val whole = DpRect(0.dp, 0.dp, maxWidth, maxHeight)
        // Asked for none of it, the shell is laid out in all it has.
        val apart = strip != DpRect(0.dp, 0.dp, 0.dp, 0.dp) || usableRegions != null || followsKeyboard
        val regions = if (apart) kozmosMapRegions(maxWidth, maxHeight, strip, usableRegions, panel != null, panelPresentation, panelRight)
        else KozmosMapRegions(whole, null, panelPresentation.beside(kozmosMapScreen(maxWidth, maxHeight), whole, panel != null))
        val drawn = !apart || !regions.none
        // The one it stood in last, while there is none.
        val lastRegion = remember { arrayOfNulls<DpRect>(1) }
        val region = if (drawn) regions.map else lastRegion[0] ?: whole
        SideEffect { lastRegion[0] = region }
        val shellWidth = maxWidth
        val shellHeight = maxHeight
        // The window's safe areas, as far as they reach into a region: all of
        // them, where that is all of the shell.
        val safeDrawing = WindowInsets.safeDrawing
        val device = WindowInsets.systemBars.union(WindowInsets.displayCutout)
        val ime = WindowInsets.ime
        fun insetsOf(of: DpRect): WindowInsets = if (!apart) safeDrawing else with(density) {
            val bar = device.getBottom(this).toDp()
            // In the strip at the bottom there is some of the keyboard's, and
            // of the bar's where the strip is the keyboard's own.
            val below = if (followsKeyboard) bar - keyboard else maxOf(bar, ime.getBottom(this).toDp() - strip.bottom)
            insetsIn(of, shellWidth, shellHeight, strip, DpRect(
                device.getLeft(this, direction).toDp(), device.getTop(this).toDp(), device.getRight(this, direction).toDp(), maxOf(below, 0.dp)
            ))
        }
        val insets = insetsOf(region)
        // The panel over the map: null while it has a region of its own.
        val panelAlone = regions.panel
        val docked = if (panelAlone == null) panelContent else null
        // Beside the map the panel floats; a sheet is docked to its bottom edge.
        val screen = kozmosMapScreen(maxWidth, maxHeight)
        val isRegularWidth = regions.beside
        val availableHeight = region.height
        val availableWidth = region.width
        val shellOrigin = (shellPlace?.topLeft ?: IntOffset.Zero) + with(density) { IntOffset(region.left.roundToPx(), region.top.roundToPx()) }
        val gap = KozmosDimensions.primitivesLayoutSpacing200
        val safeTop = with(density) { insets.getTop(this).toDp() }
        val safeBottom = with(density) { insets.getBottom(this).toDp() }
        val safeLeft = with(density) { insets.getLeft(this, direction).toDp() }
        val safeRight = with(density) { insets.getRight(this, direction).toDp() }
        // How a sheet stands across the map. With no panel too: the turn stands
        // where it does over one.
        val hasSheet = docked != null && !isRegularWidth
        val stand = if (hasSheet || panelContent == null) kozmosSheetStand(screen, shellHeight, availableWidth) else null
        val across = stand?.let { kozmosSheetAcross(it, availableWidth, panelRight, safeLeft, safeRight) }
        val column = across?.takeIf { stand == KozmosSheetStand.Column }
        val sidePanel = if (docked != null && isRegularWidth) minOf(416.dp, availableWidth * 0.42f) + gap * 2 else 0.dp
        // What the sheet takes of the map's foot: nothing, in a column beside it.
        val bottomPanel = if (hasSheet && column == null) panelHeight else 0.dp
        // The map inside the device's edges, and beside a side panel or the
        // sheet's column: what stands over the map keeps to that.
        val mapLeft = safeLeft
        val mapRight = (availableWidth - safeRight).coerceAtLeast(mapLeft)
        val besideLeft = if (column != null && !panelRight) column.right else mapLeft
        val besideRight = if (column != null && panelRight) column.left else mapRight
        val footerLeft = if (hasSheet) besideLeft else mapLeft
        val footerRight = if (hasSheet) besideRight else mapRight
        val chromeLeft = footerLeft + if (!panelRight) sidePanel else 0.dp
        val chromeRight = (footerRight - if (panelRight) sidePanel else 0.dp).coerceAtLeast(chromeLeft)
        val chromeWidth = chromeRight - chromeLeft
        val footerWidth = footerRight - footerLeft
        // The turn goes with what the sheet says of the route: over it in its
        // column on a phone on its side, and as wide as it on a tablet.
        val turnOverSheet = topBar != null && bar.turns > 0 && column != null
        val barInset = if (topBar != null) topHeight + gap else 0.dp
        // What starts under the top bar. The turn is over its column alone.
        val topInset = if (turnOverSheet) 0.dp else barInset
        // Pulled up, the sheet slides over the turn, and the steps in it say
        // what the turn did. Covered it is not drawn, rather than left behind
        // the sheet where a keyboard or TalkBack would still reach it.
        val overSheet = (availableHeight - (if (hasSheet) panelHeight else safeBottom) - safeTop - gap * 2).coerceAtLeast(0.dp)
        val turnCovered = turnOverSheet && hasSheet && !sheetMoves && overSheet < minOf(topHeight, LeastTurn)
        val turnRoom = if (sheetMoves || turnCovered) (availableHeight - safeTop - safeBottom - gap * 2).coerceAtLeast(0.dp) else overSheet
        // A sheet in the middle of a tablet leaves both sides of the map: the
        // corners and the controls stand there as if there were no sheet, while
        // the widest of them fits. Else they stand above it, as on a phone.
        val besideSheet = stand == KozmosSheetStand.Centre && across!!.leavesRoomFor(
            maxOf(maxOf(bottomStartWidth, bottomEndWidth), maxOf(controlsWidth, topCornerWidth)), mapLeft, mapRight
        )
        // What the logo and the status stand on, and what the corners do.
        val footerInset = if (bottomPanel > 0.dp) bottomPanel else safeBottom
        val cornersInset = if (besideSheet) safeBottom else footerInset
        val edgesInset = if (besideSheet && (bar.turns > 0 || topBar == null)) 0.dp else topInset
        val footerHeight = if (attribution != null) attributionHeight else 0.dp
        // The top corners, 16 under the top bar, drawn when they fit above the
        // sheet (GAP-123). They leave the logo and credits no room, and nor
        // does any other control: they are drawn over them (decision 296).
        val topControlsTop = safeTop + edgesInset + gap
        val cornersBottom = availableHeight - cornersInset - gap
        val topControlsShown = (controlsTopStart != null || topEnd != null) && topControlsHeight > 0.dp &&
            topControlsTop + topControlsHeight <= cornersBottom
        val topControlsInset = if (topControlsShown) topControlsHeight + gap else 0.dp
        val band = (cornersBottom - topControlsTop - topControlsInset).coerceAtLeast(0.dp)
        // The status, drawn when it fits the band. It never goes over the
        // bottom corners (GAP-338): where they leave no middle slot, 128 wide,
        // it is not drawn, or stands over them beside a phone's column. Read
        // from the corners' widths alone, so it settles in one pass. While a keyboard's focus is in the credits it stands 16
        // above them, or is not drawn where that leaves it no room.
        val cornerReserve = maxOf(if (bottomStartWidth > 0.dp) bottomStartWidth + gap else 0.dp,
            if (bottomEndWidth > 0.dp) bottomEndWidth + gap else 0.dp)
        val statusBetweenCorners = besideSheet || bottomControlsHeight == 0.dp ||
            footerWidth - gap * 2 - cornerReserve * 2 >= 128.dp
        val statusLift = if (column != null && !statusBetweenCorners) bottomControlsHeight + gap else 0.dp
        val statusUp = maxOf(statusLift, if (creditsFocused && footerHeight > 0.dp) footerHeight + gap else 0.dp)
        // Beside a tablet's sheet the corners are not in its row, which is above it.
        val statusBand = if (besideSheet) (availableHeight - footerInset - safeTop - topInset - gap * 2).coerceAtLeast(0.dp) else band
        val statusFits = status != null && statusHeight > 0.dp && (statusBetweenCorners || statusLift > 0.dp) &&
            statusHeight + statusLift <= statusBand
        val statusShown = statusFits && statusHeight + statusUp <= statusBand
        // Very long or localized credits reserve at most half of the band
        // between the top bar and the bottom edge, so they never take the
        // panel's place. Drawn, the attribution is never clipped (GAP-135).
        val attributionCap = (availableHeight - safeTop - safeBottom - topInset - gap * 3).coerceAtLeast(0.dp) / 2
        val reservedFooterHeight = if (attribution != null) minOf(attributionFullHeight, attributionCap) else 0.dp
        val bottomBand = (band - (if (controls != null) controlsHeight + gap else 0.dp)).coerceAtLeast(0.dp)
        val cornersFit = bottomControlsHeight > 0.dp && bottomControlsHeight <= bottomBand
        // A sheet stops under the top bar and the logo on it. In a column it
        // has neither: the logo is beside it, and it slides over the turn.
        val maximumPanelHeight = if (column == null && reservedFooterHeight > 0.dp)
            (availableHeight - topInset - safeTop - reservedFooterHeight - gap * 2).coerceAtLeast(0.dp) else availableHeight
        // With less room than its full height under the top bar, the
        // attribution gives way: for want of height alone, never for a control
        // or a status over it. Beside a side panel, and with
        // no brand drawn, the brand goes first and the credits keep their
        // height (decision 58); on a phone and over a sheet, the logo
        // never gives way to the credits, and the whole attribution gives way
        // while its brand shows (decision 246). The attribution is told which
        // it is on (LocalKozmosMapShellBottomSheet).
        val compactAttribution = attribution != null &&
            attributionFullHeight > minOf(attributionCap, (availableHeight - footerInset - safeTop - topInset - gap * 2).coerceAtLeast(0.dp))
        SideEffect { if (attributionCompact != compactAttribution) attributionCompact = compactAttribution }
        // What a status costs a box at x, this wide: its height and a gap when
        // the box reaches it, centred on the map, and nothing when it is clear
        // of it (GAP-123).
        val footerCentre = footerLeft + footerWidth / 2
        fun statusCost(x: Dp, width: Dp): Dp =
            if (statusFits && abs((x + width / 2 - footerCentre).value) < ((width + statusWidth) / 2 + gap).value) statusHeight + statusLift + gap else 0.dp
        // At the far side of a panel, and of a phone's column; the side reading
        // ends at on a tablet, whose sheet is at neither.
        val controlsLeft = if (stand == KozmosSheetStand.Centre) direction == LayoutDirection.Rtl else panelRight
        val controlsStatusCost = statusCost(
            if (controlsLeft) chromeLeft + gap else chromeRight - gap - controlsWidth,
            controlsWidth
        )
        fun cleanInset(value: Double) = if (value.isFinite()) maxOf(0.0, value) else 0.0
        val cornerPadding = if ((controlsBottomStart != null || controlsBottomEnd != null) && bottomControlsPadCamera && cornersFit) cornersInset + minOf(bottomControlsHeight, bottomBand) + gap else 0.dp
        val attributionPadding = if (footerHeight > 0.dp) footerInset + footerHeight + gap else 0.dp
        // A sheet in its column pads its side, and the turn over it no more than that.
        val leftPadding = if (hasSheet) footerLeft else chromeLeft
        val rightPadding = availableWidth - if (hasSheet) footerRight else chromeRight
        val left = maxOf(cleanInset(collisionInsets.left), leftPadding.value.toDouble()).coerceIn(0.0, availableWidth.value.toDouble())
        // The top corners pad the camera's top only when asked; the status
        // never pads it, so the map does not move as a status comes and goes.
        val topCornersPadding = if (controlsPadCamera && topControlsShown) topControlsTop + topControlsHeight else 0.dp
        val top = maxOf(cleanInset(collisionInsets.top), maxOf(safeTop + if (turnOverSheet && hasSheet) 0.dp else barInset, topCornersPadding).value.toDouble()).coerceIn(0.0, availableHeight.value.toDouble())
        val resolvedInsets = KozmosMapCollisionInsets(
            top = top,
            left = left,
            right = maxOf(cleanInset(collisionInsets.right), rightPadding.value.toDouble()).coerceIn(0.0, (availableWidth.value - left).coerceAtLeast(0.0)),
            bottom = maxOf(cleanInset(collisionInsets.bottom), maxOf(bottomPanel, safeBottom, cornerPadding, attributionPadding).value.toDouble()).coerceIn(0.0, (availableHeight.value - top).coerceAtLeast(0.0))
        )
        LaunchedEffect(resolvedInsets) { onCollisionInsetsChange?.invoke(resolvedInsets) }

        val sideWidth = minOf(416.dp, availableWidth * 0.42f)
        val sideLeft = if (panelRight) region.right - safeRight - gap - sideWidth else region.left + safeLeft + gap
        val layout = when {
            !drawn -> KozmosAdaptiveMapLayout(regions.map, null, if (isRegularWidth) KozmosAdaptiveMapLayout.Presentation.Side else KozmosAdaptiveMapLayout.Presentation.Bottom, screen)
            panelAlone != null -> KozmosAdaptiveMapLayout(region, panelAlone, KozmosAdaptiveMapLayout.Presentation.Separated, screen)
            isRegularWidth -> KozmosAdaptiveMapLayout(
                region,
                if (docked != null && sidePanelHeight > 0.dp) (region.top + safeTop + gap).let { DpRect(sideLeft, it, sideLeft + sideWidth, it + sidePanelHeight) } else null,
                KozmosAdaptiveMapLayout.Presentation.Side, screen
            )
            docked == null -> KozmosAdaptiveMapLayout(region, null, KozmosAdaptiveMapLayout.Presentation.Bottom, screen)
            // Not measured yet, there is nothing to tell.
            else -> sheetRest?.let {
                KozmosAdaptiveMapLayout(region, if (it > 0.dp && across != null) DpRect(region.left + across.left, region.bottom - it, region.left + across.right, region.bottom) else null, KozmosAdaptiveMapLayout.Presentation.Bottom, screen)
            }
        }
        if (onLayoutChange != null) {
            val toldLayout = remember { arrayOfNulls<KozmosAdaptiveMapLayout>(1) }
            val tell by rememberUpdatedState(onLayoutChange)
            LaunchedEffect(layout, sheetHeld) {
                if (layout == null || layout == toldLayout[0]) return@LaunchedEffect
                // What one change moves settles over a few frames, a keyboard's
                // and a turn's over many: told once, when they have.
                if (!sheetHeld) repeat(SettledFrames) { withFrameNanos { } }
                toldLayout[0] = layout
                tell(layout)
            }
        }

        Box(Modifier.kozmosMapRegion(if (apart) region else null, drawn = drawn)) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .semantics { contentDescription = mapLabel }
        ) {
            map()
        }

        if (mapStatus != KozmosMapReadiness.Ready && mapStatusContent != null) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(KozmosThemeTokens.primitivesColorsBackground0.copy(alpha = 0.8f))
                    .semantics { liveRegion = LiveRegionMode.Polite },
                contentAlignment = Alignment.Center
            ) {
                mapStatusContent()
            }
        }

        // The controls and the status are drawn over the logo and credits,
        // composed after them: the order here is a keyboard's.
        val controlsLayer = if (attribution != null) ControlsLayer else 0f
        // What stands on the sheet's edge keeps its presses where the
        // handle's target reaches over the map (GAP-543).
        val edgeLayer = if (hasSheet) ControlsLayer else controlsLayer
        // The map runs to every edge; the chrome keeps the window's safe
        // insets — the status bar, a cutout, the navigation bar — so an
        // edge-to-edge activity (enableEdgeToEdge) shows the prototype's
        // screen and a padded one loses nothing.
        if (topBar != null) {
            val scroll = rememberScrollState()
            Box(
                modifier = Modifier
                    .between {
                        if (bar.turns > 0 && across != null && stand != KozmosSheetStand.Edge) across.left to across.right
                        else chromeLeft + gap to chromeRight - gap
                    }
                    .padding(top = safeTop + gap, bottom = gap)
                    .consumeWindowInsets(insets.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal))
                    .onFocusChanged { barFocused = it.hasFocus }
                    .then(if (turnCovered) Modifier.clearAndSetSemantics {} else Modifier)
                    .layout { measurable, constraints ->
                        val placeable = measurable.measure(constraints)
                        layout(placeable.width, placeable.height) { if (!turnCovered) placeable.place(0, 0) }
                    },
                contentAlignment = Alignment.TopCenter
            ) {
                Box(modifier = Modifier
                    // One taller than what the sheet leaves over its column scrolls in it.
                    .then(if (turnOverSheet && topHeight > turnRoom) Modifier.heightIn(max = turnRoom).verticalScroll(scroll) else Modifier)
                    .widthIn(max = 672.dp)
                    .onSizeChanged { topHeight = with(density) { it.height.toDp() } }
                ) { CompositionLocalProvider(LocalKozmosMapBar provides bar) { topBar() } }
            }
        }

        if (controlsTopStart != null || topEnd != null) {
            Box(
                modifier = Modifier
                    .zIndex(controlsLayer)
                    // Beside the turn's column with no sheet in it too: the
                    // foot is then the corners', and the top is not.
                    .between { if (turnOverSheet) besideLeft to besideRight else chromeLeft to chromeRight }
                    .padding(top = safeTop + edgesInset)
                    .consumeWindowInsets(insets.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal))
                    .padding(gap)
            ) {
                TopControlsLayout(
                    start = controlsTopStart,
                    end = topEnd,
                    shown = topControlsShown,
                    label = topControlsLabel,
                    modifier = Modifier.fillMaxWidth(),
                    onWidth = { topCornerWidth = with(density) { it.toDp() } },
                    onHeight = { topControlsHeight = with(density) { it.toDp() } }
                )
            }
        }

        if (controls != null) {
            // A column too tall for its room is not drawn (GAP-548): held to
            // it, it went past the 16 it keeps. One that takes all the room it
            // is given is as tall as that, and is drawn.
            val controlsRoom = (band - controlsStatusCost).coerceAtLeast(0.dp)
            var controlsFill by remember { mutableStateOf(false) }
            val controlsFit = controlsHeight <= controlsRoom + 0.5.dp
            Box(
                modifier = Modifier
                    .zIndex(controlsLayer)
                    .absolutePadding(left = if (controlsLeft) chromeLeft else 0.dp, right = if (controlsLeft) 0.dp else availableWidth - chromeRight)
                    .then(if (controlsFit) Modifier.semantics {
                        contentDescription = controlsLabel
                        isTraversalGroup = true
                    } else Modifier.clearAndSetSemantics {})
                    .layout { measurable, constraints ->
                        val placeable = measurable.measure(constraints)
                        layout(placeable.width, placeable.height) {
                            if (controlsFit) placeable.place(0, 0)
                        }
                    }
                    // Under the top corners too, 16 below them (GAP-123).
                    .padding(top = safeTop + edgesInset + topControlsInset)
                    .widthIn(max = chromeWidth)
                    .heightIn(max = controlsRoom + gap * 2)
                    .consumeWindowInsets(insets.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal))
                    .padding(gap)
                    .align(if (controlsLeft) AbsoluteAlignment.TopLeft else AbsoluteAlignment.TopRight)
            ) {
                Box(Modifier
                    // Its own height, whatever its room: a bound it does not
                    // reach, as a part that scrolls cannot be measured with none.
                    .layout { measurable, constraints ->
                        val bound = maxOf(constraints.maxHeight, availableHeight.roundToPx()) * 4
                        val column = measurable.measure(constraints.copy(maxHeight = if (controlsFill) constraints.maxHeight else bound))
                        if (!controlsFill && column.height >= bound) controlsFill = true
                        layout(column.width, minOf(column.height, constraints.maxHeight)) { column.place(0, 0) }
                    }
                    .onSizeChanged {
                        controlsHeight = with(density) { it.height.toDp() }
                        controlsWidth = with(density) { it.width.toDp() }
                    }) { controls() }
            }
        }

        if (controlsBottomStart != null || controlsBottomEnd != null) {
            Box(
                Modifier
                    .zIndex(edgeLayer)
                    .align(Alignment.BottomCenter)
                    .between { footerLeft to footerRight }
                    .offset(y = -(cornersInset + gap))
                    .padding(horizontal = gap)
            ) {
                val popupBounds = with(density) {
                    val x = shellOrigin.x + (chromeLeft + gap).roundToPx()
                    val y = shellOrigin.y + (cornersBottom - bottomBand).roundToPx()
                    IntRect(x, y, x + (chromeWidth - gap * 2).coerceAtLeast(0.dp).roundToPx(), y + bottomBand.roundToPx())
                }
                val belowPanelBounds = with(density) {
                    val x = shellOrigin.x + (safeLeft + gap).roundToPx()
                    val y = shellOrigin.y + (safeTop + gap * 2 + sidePanelHeight).roundToPx()
                    IntRect(x, y, x + (footerWidth - gap * 2).coerceAtLeast(0.dp).roundToPx(),
                        maxOf(y, shellOrigin.y + (availableHeight - safeBottom - gap).roundToPx()))
                }
                val popupFitsBelowPanel = with(density) { belowPanelBounds.height >= (bottomControlsHeight + gap * 10).roundToPx() }
                CompositionLocalProvider(LocalMapPopupRegion provides MapPopupRegion(popupBounds, bottomBand > 0.dp)) {
                // Over credits a corner keeps the presses in its box, a part
                // with no action of its own too (a scale's label).
                val cornerPresses = if (attribution != null) Modifier.keepsPresses() else Modifier
                BottomControlsLayout(
                    label = bottomControlsLabel,
                    start = controlsBottomStart?.let { content -> {
                        val region = LocalMapPopupRegion.current
                        CompositionLocalProvider(LocalMapPopupRegion provides region?.copy(bounds = if (docked != null && isRegularWidth && panelPlacement == KozmosMapPanelPlacement.Start && popupFitsBelowPanel) belowPanelBounds else popupBounds)) {
                            Box(cornerPresses.onSizeChanged { bottomStartWidth = with(density) { it.width.toDp() } }) { content() }
                        }
                    } },
                    end = controlsBottomEnd?.let { content -> {
                        val region = LocalMapPopupRegion.current
                        CompositionLocalProvider(LocalMapPopupRegion provides region?.copy(bounds = if (docked != null && isRegularWidth && panelPlacement == KozmosMapPanelPlacement.End && popupFitsBelowPanel) belowPanelBounds else popupBounds)) {
                            Box(cornerPresses.onSizeChanged { bottomEndWidth = with(density) { it.width.toDp() } }) { content() }
                        }
                    } },
                    availableHeight = bottomBand,
                    modifier = Modifier.fillMaxWidth()
                        .then(if (bottomBand <= 0.dp) Modifier.clearAndSetSemantics {} else Modifier),
                    onHeight = { bottomControlsHeight = with(density) { it.toDp() } }
                )
                }
            }
        }

        if (attribution != null) {
            val logoAlone = screen == KozmosMapScreen.Phone || !isRegularWidth
            Box(
                Modifier
                    // A keyboard's focus is never under a control (WCAG
                    // 2.4.11): they come in front while it is in them.
                    .zIndex(if (creditsFocused) FocusedCreditsLayer else CreditsLayer)
                    .onFocusChanged { creditsFocused = it.hasFocus }
                    .align(Alignment.BottomCenter)
                    .between { besideLeft to besideRight }
                    .offset(y = -(footerInset + gap))
                    .padding(horizontal = gap),
                contentAlignment = Alignment.Center
            ) {
                Box(Modifier.fillMaxWidth().onSizeChanged {
                    val height = with(density) { it.height.toDp() }
                    attributionHeight = height
                    if (!attributionCompact) attributionFullHeight = height
                }, contentAlignment = Alignment.Center) {
                    CompositionLocalProvider(
                        LocalKozmosMapAttributionCompact provides attributionCompact,
                        LocalKozmosMapShellBottomSheet provides logoAlone
                    ) { attribution() }
                }
                if (attributionCompact) {
                    // Given way, the whole attribution is still measured, at
                    // the width it would be drawn, never placed and without
                    // semantics, so the shell knows when it fits again.
                    Layout(
                        content = {
                            CompositionLocalProvider(
                                LocalKozmosMapAttributionCompact provides false,
                                LocalKozmosMapShellBottomSheet provides logoAlone
                            ) { attribution() }
                        },
                        modifier = Modifier.fillMaxWidth().clearAndSetSemantics {}
                    ) { measurables, constraints ->
                        val loose = constraints.copy(minWidth = 0, minHeight = 0)
                        val whole = measurables.maxOfOrNull { it.measure(loose).height } ?: 0
                        if (whole > 0) attributionFullHeight = whole.toDp()
                        layout(0, 0) {}
                    }
                }
            }
        }
        if (status != null) {
            // Level with the bottom corners and centred on the map, over the
            // credits and never over the corners. Not drawn without a middle
            // slot or without room, and still in the semantics, so a pill's
            // live region still announces.
            Box(
                Modifier.zIndex(edgeLayer).align(Alignment.BottomCenter)
                    .between { footerLeft to footerRight }
                    .offset(y = -(footerInset + gap + statusUp))
                    .padding(horizontal = gap)
                    .padding(horizontal = if (cornersFit && statusBetweenCorners && !besideSheet) cornerReserve else 0.dp),
                contentAlignment = Alignment.BottomCenter
            ) {
                // Drawn, all it draws keeps its presses, and beside it they
                // are the map's; not drawn, it takes none.
                Box((if (statusShown) Modifier.keepsPresses() else Modifier.neitherDrawnNorPressed()).onSizeChanged {
                    statusHeight = with(density) { it.height.toDp() }
                    statusWidth = with(density) { it.width.toDp() }
                }) { status() }
            }
        }
        if (docked != null) {
            val radius = KozmosDimensions.semanticsRadiusPanel

            if (isRegularWidth) {
                // 42% of the shell, capped at 416.dp — computed rather than
                // chained, because `widthIn` before `fillMaxWidth` would take
                // the fraction of the cap instead of capping the fraction.
                val panelWidth = sideWidth
                // A panel clear of the status keeps its height (GAP-123).
                val panelStatusCost = statusCost(
                    if (panelRight) availableWidth - safeRight - gap - panelWidth else safeLeft + gap,
                    panelWidth
                )
                val sidePanelCap = (availableHeight - safeTop - safeBottom - gap * 2 -
                    maxOf(if (cornersFit) bottomControlsHeight + gap else 0.dp,
                        if (footerHeight > 0.dp) footerHeight + gap else 0.dp, panelStatusCost)).coerceAtLeast(0.dp)

                // A part that fills the panel (the assistant) takes the whole
                // cap, not its content's height (GAP-124).
                val panelFill = remember { KozmosPanelFill() }
                // A part at the very top has the panel's corner (decision 316).
                val panelCorner = remember { KozmosPanelCorner() }
                KozmosShadowedSurface(
                    style = panelSurface,
                    modifier = Modifier
                        .windowInsetsPadding(insets)
                        .consumeWindowInsets(safeDrawing)
                        .padding(KozmosDimensions.primitivesLayoutSpacing200)
                        .width(panelWidth)
                        .heightIn(max = sidePanelCap)
                        .kozmosPanelFillHeight(panelFill)
                        .onSizeChanged { sidePanelHeight = with(density) { it.height.toDp() } }
                        .align(
                            if (panelPlacement == KozmosMapPanelPlacement.End) {
                                Alignment.TopEnd
                            } else {
                                Alignment.TopStart
                            }
                        )
                        .semantics { contentDescription = panelLabel },
                    shape = RoundedCornerShape(radius),
                    shadow = KozmosShadowRole.Overlay
                ) {
                    PanelColumn(docked, headerContent, panelSurface, panelFill, panelCorner)
                }
            } else {
                BottomSheet(
                    panel = docked,
                    panelHeader = headerContent,
                    panelLabel = panelLabel,
                    panelSurface = panelSurface,
                    panelDetents = panelDetents,
                    panelDetent = panelDetent,
                    onPanelDetentChange = onPanelDetentChange,
                    handleLabel = panelHandleLabel,
                    detentLabel = panelDetentLabel,
                    // Across the map alone is it at the device's own edges.
                    insets = if (stand == KozmosSheetStand.Edge) insets else insets.only(WindowInsetsSides.Vertical),
                    hugs = stand == KozmosSheetStand.Centre && panelDetents.contains(KozmosMapPanelDetent.Content),
                    headerHasCorner = stand != KozmosSheetStand.Edge,
                    takesFocus = turnCovered && barFocused,
                    onMoves = { sheetMoves = it },
                    onRest = if (onLayoutChange == null) null else { rest, held -> sheetRest = rest; sheetHeld = held },
                    shellHeight = availableHeight,
                    maximumHeight = maximumPanelHeight,
                    radius = radius,
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .then(if (stand == KozmosSheetStand.Edge) Modifier else Modifier.between { across!!.left to across.right })
                        .onSizeChanged { panelHeight = with(density) { it.height.toDp() } }
                )
            }
        }
        }

        if (panelContent != null && panelAlone != null) {
            // In a region of its own the panel fills it, with no grip and all
            // its corners, and what it holds keeps the safe areas that reach
            // in there.
            val panelFill = remember { KozmosPanelFill() }
            val panelCorner = remember { KozmosPanelCorner() }
            Box(Modifier.kozmosMapRegion(panelAlone)) {
                KozmosShadowedSurface(
                    style = panelSurface,
                    modifier = Modifier.fillMaxSize().semantics { contentDescription = panelLabel },
                    shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusPanel),
                    shadow = KozmosShadowRole.Overlay
                ) {
                    Box(Modifier.windowInsetsPadding(insetsOf(panelAlone)).consumeWindowInsets(safeDrawing)) {
                        PanelColumn(panelContent, headerContent, panelSurface, panelFill, panelCorner)
                    }
                }
            }
        }
    }
}

/**
 * What a panel that is no sheet holds, beside the map or in a region of its
 * own: the header, its first row, and the panel under it. Both sit on the
 * panel's surface (decisions 43 and 48).
 */
@Composable
private fun PanelColumn(
    panel: @Composable () -> Unit,
    panelHeader: (@Composable () -> Unit)?,
    panelSurface: KozmosSurfaceStyle,
    panelFill: KozmosPanelFill,
    panelCorner: KozmosPanelCorner
) {
    val gap = KozmosDimensions.primitivesLayoutSpacing200
    CompositionLocalProvider(
        LocalKozmosPanelSurface provides panelSurface,
        LocalKozmosSurfaceStyle provides panelSurface
    ) {
        Column(Modifier.kozmosInsideEdge()) {
            if (panelHeader != null) {
                Box(modifier = Modifier.fillMaxWidth().padding(vertical = gap)) { panelHeader() }
            }
            // 16 below the content, as above it (GAP-085):
            // padding, until a scroller claims it and runs to
            // the panel's edge with the 16 as its own end.
            val scrollEnd = remember { KozmosPanelScrollEnd(PanelContentSpacing) }
            // An open result group fills the most the panel
            // can show, not what it was (decision 293).
            val offered = remember { mutableIntStateOf(0) }
            val panelRoom = remember { KozmosPanelRoom().apply { shows = offered } }
            Box(modifier = Modifier.fillMaxWidth().weight(1f, fill = false)
                .then(if (panelHeader == null) Modifier.kozmosPanelCornerTop(panelCorner, gap) else Modifier)
                .kozmosPanelEndPadding(scrollEnd, PanelContentSpacing, panelFill)
                .kozmosPanelRoomOffer(offered)
                .kozmosPanelRoomPlace(panelRoom)
                .kozmosPanelCornerContent(panelCorner)) {
                // The shell supplied top padding or the header's
                // bottom gap, and the 16 below the content
                // (GAP-085). Hosted parts must not add them again.
                CompositionLocalProvider(
                    LocalKozmosPanelInsetTop provides gap,
                    LocalKozmosPanelClearanceTop provides 0.dp,
                    // Nothing below a part that fills the panel,
                    // which ends itself: React's 0px.
                    LocalKozmosPanelInsetBottom provides if (panelFill.fills) 0.dp else PanelContentSpacing,
                    LocalKozmosPanelScrollEnd provides scrollEnd,
                    LocalKozmosPanelFill provides panelFill,
                    LocalKozmosPanelRoom provides panelRoom,
                    LocalKozmosPanelCorner provides if (panelHeader == null) panelCorner else null,
                    content = panel
                )
            }
        }
    }
}

/**
 * The signature before the grip's words, the panel's presentation, the safe
 * areas, the usable regions, the keyboard and the layout's callback (GAP-404),
 * kept for a call that passes every parameter by position.
 */
@Composable
fun KozmosAdaptiveMapShell(
    map: @Composable () -> Unit,
    modifier: Modifier,
    mapLabel: String,
    mapStatus: KozmosMapReadiness,
    mapStatusContent: (@Composable () -> Unit)?,
    controls: (@Composable () -> Unit)?,
    topBar: (@Composable () -> Unit)?,
    panel: (@Composable () -> Unit)?,
    panelHeader: (@Composable () -> Unit)?,
    panelLabel: String,
    panelPlacement: KozmosMapPanelPlacement,
    collisionInsets: KozmosMapCollisionInsets,
    onCollisionInsetsChange: ((KozmosMapCollisionInsets) -> Unit)?,
    panelSurface: KozmosSurfaceStyle,
    panelDetents: List<KozmosMapPanelDetent>,
    panelDetent: KozmosMapPanelDetent?,
    controlsBottomStart: (@Composable () -> Unit)?,
    controlsBottomEnd: (@Composable () -> Unit)?,
    bottomControlsPadCamera: Boolean,
    attribution: (@Composable () -> Unit)?,
    controlsLabel: String,
    bottomControlsLabel: String,
    status: (@Composable () -> Unit)?,
    controlsTopStart: (@Composable () -> Unit)?,
    controlsTopEnd: (@Composable () -> Unit)?,
    topControlsLabel: String,
    controlsPadCamera: Boolean,
    onPanelDetentChange: ((KozmosMapPanelDetent) -> Unit)?
) = KozmosAdaptiveMapShell(
    map = map, modifier = modifier, mapLabel = mapLabel, mapStatus = mapStatus,
    mapStatusContent = mapStatusContent, controls = controls, topBar = topBar,
    panel = panel, panelHeader = panelHeader, panelLabel = panelLabel,
    panelPlacement = panelPlacement, collisionInsets = collisionInsets,
    onCollisionInsetsChange = onCollisionInsetsChange, panelSurface = panelSurface,
    panelDetents = panelDetents, panelDetent = panelDetent,
    controlsBottomStart = controlsBottomStart, controlsBottomEnd = controlsBottomEnd,
    bottomControlsPadCamera = bottomControlsPadCamera, attribution = attribution,
    controlsLabel = controlsLabel, bottomControlsLabel = bottomControlsLabel,
    status = status, controlsTopStart = controlsTopStart, controlsTopEnd = controlsTopEnd,
    topControlsLabel = topControlsLabel, controlsPadCamera = controlsPadCamera,
    onLayoutChange = null, onPanelDetentChange = onPanelDetentChange
)

/**
 * The signature before the status and the top corners (GAP-123), kept for
 * positional calls: the new parameters sit before `onPanelDetentChange`, so
 * a call that passed every parameter by position, the labels included, would
 * otherwise not compile.
 */
@Composable
fun KozmosAdaptiveMapShell(
    map: @Composable () -> Unit,
    modifier: Modifier,
    mapLabel: String,
    mapStatus: KozmosMapReadiness,
    mapStatusContent: (@Composable () -> Unit)?,
    controls: (@Composable () -> Unit)?,
    topBar: (@Composable () -> Unit)?,
    panel: (@Composable () -> Unit)?,
    panelHeader: (@Composable () -> Unit)?,
    panelLabel: String,
    panelPlacement: KozmosMapPanelPlacement,
    collisionInsets: KozmosMapCollisionInsets,
    onCollisionInsetsChange: ((KozmosMapCollisionInsets) -> Unit)?,
    panelSurface: KozmosSurfaceStyle,
    panelDetents: List<KozmosMapPanelDetent>,
    panelDetent: KozmosMapPanelDetent?,
    controlsBottomStart: (@Composable () -> Unit)?,
    controlsBottomEnd: (@Composable () -> Unit)?,
    bottomControlsPadCamera: Boolean,
    attribution: (@Composable () -> Unit)?,
    controlsLabel: String,
    bottomControlsLabel: String,
    onPanelDetentChange: ((KozmosMapPanelDetent) -> Unit)?
) = KozmosAdaptiveMapShell(
    map = map, modifier = modifier, mapLabel = mapLabel, mapStatus = mapStatus,
    mapStatusContent = mapStatusContent, controls = controls, topBar = topBar,
    panel = panel, panelHeader = panelHeader, panelLabel = panelLabel,
    panelPlacement = panelPlacement, collisionInsets = collisionInsets,
    onCollisionInsetsChange = onCollisionInsetsChange, panelSurface = panelSurface,
    panelDetents = panelDetents, panelDetent = panelDetent,
    controlsBottomStart = controlsBottomStart, controlsBottomEnd = controlsBottomEnd,
    bottomControlsPadCamera = bottomControlsPadCamera, attribution = attribution,
    controlsLabel = controlsLabel, bottomControlsLabel = bottomControlsLabel,
    status = null, controlsTopStart = null, controlsTopEnd = null,
    onPanelDetentChange = onPanelDetentChange
)

/** The 0.7 positional signature, including its trailing detent callback. */
@Composable
fun KozmosAdaptiveMapShell(
    map: @Composable () -> Unit,
    modifier: Modifier,
    mapLabel: String,
    mapStatus: KozmosMapReadiness,
    mapStatusContent: (@Composable () -> Unit)?,
    controls: (@Composable () -> Unit)?,
    topBar: (@Composable () -> Unit)?,
    panel: (@Composable () -> Unit)?,
    panelHeader: (@Composable () -> Unit)?,
    panelLabel: String,
    panelPlacement: KozmosMapPanelPlacement,
    collisionInsets: KozmosMapCollisionInsets,
    onCollisionInsetsChange: ((KozmosMapCollisionInsets) -> Unit)?,
    panelSurface: KozmosSurfaceStyle,
    panelDetents: List<KozmosMapPanelDetent>,
    panelDetent: KozmosMapPanelDetent?,
    controlsBottomStart: (@Composable () -> Unit)?,
    controlsBottomEnd: (@Composable () -> Unit)?,
    bottomControlsPadCamera: Boolean,
    attribution: (@Composable () -> Unit)?,
    onPanelDetentChange: ((KozmosMapPanelDetent) -> Unit)?
) = KozmosAdaptiveMapShell(
    map = map, modifier = modifier, mapLabel = mapLabel, mapStatus = mapStatus,
    mapStatusContent = mapStatusContent, controls = controls, topBar = topBar,
    panel = panel, panelHeader = panelHeader, panelLabel = panelLabel,
    panelPlacement = panelPlacement, collisionInsets = collisionInsets,
    onCollisionInsetsChange = onCollisionInsetsChange, panelSurface = panelSurface,
    panelDetents = panelDetents, panelDetent = panelDetent,
    controlsBottomStart = controlsBottomStart, controlsBottomEnd = controlsBottomEnd,
    bottomControlsPadCamera = bottomControlsPadCamera, attribution = attribution,
    controlsLabel = "Map controls", bottomControlsLabel = "Map corner controls",
    onPanelDetentChange = onPanelDetentChange
)

/**
 * The pre-corner positional signature. Keep it for source consumers; named
 * calls and trailing detent callbacks continue through the primary overload.
 */
@Composable
fun KozmosAdaptiveMapShell(
    map: @Composable () -> Unit,
    modifier: Modifier,
    mapLabel: String,
    mapStatus: KozmosMapReadiness,
    mapStatusContent: (@Composable () -> Unit)?,
    controls: (@Composable () -> Unit)?,
    topBar: (@Composable () -> Unit)?,
    panel: (@Composable () -> Unit)?,
    panelHeader: (@Composable () -> Unit)?,
    panelLabel: String,
    panelPlacement: KozmosMapPanelPlacement,
    collisionInsets: KozmosMapCollisionInsets,
    onCollisionInsetsChange: ((KozmosMapCollisionInsets) -> Unit)?,
    panelSurface: KozmosSurfaceStyle,
    panelDetents: List<KozmosMapPanelDetent>,
    panelDetent: KozmosMapPanelDetent?,
    onPanelDetentChange: ((KozmosMapPanelDetent) -> Unit)?
) = KozmosAdaptiveMapShell(
    map = map, modifier = modifier, mapLabel = mapLabel, mapStatus = mapStatus,
    mapStatusContent = mapStatusContent, controls = controls, topBar = topBar,
    panel = panel, panelHeader = panelHeader, panelLabel = panelLabel,
    panelPlacement = panelPlacement, collisionInsets = collisionInsets,
    onCollisionInsetsChange = onCollisionInsetsChange, panelSurface = panelSurface,
    panelDetents = panelDetents, panelDetent = panelDetent,
    controlsBottomStart = null, controlsBottomEnd = null,
    onPanelDetentChange = onPanelDetentChange
)

/**
 * The docked sheet, as wide as it is given: the Pointr prototype's three
 * detents and its drag rule, as scripts/measure-prototype-sheet.cjs drove and
 * measured them, shared with the iOS and web shells. The whole sheet drags; a scrollable inside it takes
 * part through nested scrolling, so it scrolls only at the largest detent
 * and a downward drag empties its scroll before the sheet moves; a release
 * snaps to the nearest detent, the fling's velocity counted.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun BottomSheet(
    panel: @Composable () -> Unit,
    panelHeader: (@Composable () -> Unit)?,
    panelLabel: String,
    panelSurface: KozmosSurfaceStyle,
    panelDetents: List<KozmosMapPanelDetent>,
    panelDetent: KozmosMapPanelDetent?,
    onPanelDetentChange: ((KozmosMapPanelDetent) -> Unit)?,
    handleLabel: String,
    detentLabel: (KozmosMapPanelDetent) -> String,
    /** The safe areas that reach into the sheet's region. */
    insets: WindowInsets,
    /** Put away or fitted, it is never taller than what it holds. */
    hugs: Boolean,
    /**
     * A part at the top of the header stands in the sheet's corner, as one at
     * the top of the content does (decision 316): a route's summary kept in
     * view over its steps. Across the map it stays under the handle, as it was.
     */
    headerHasCorner: Boolean,
    /** It has come over the turn, which a keyboard's focus was in: the grip takes it. */
    takesFocus: Boolean,
    /** Told whether it is under a finger or on its way to a detent. */
    onMoves: (Boolean) -> Unit,
    /** Told how tall it is to be, null until that is known, and whether a finger has it. */
    onRest: ((Dp?, Boolean) -> Unit)?,
    shellHeight: Dp,
    maximumHeight: Dp,
    radius: Dp,
    modifier: Modifier = Modifier
) {
    val density = LocalDensity.current
    // The space below the content and who scrolls under it (GAP-085).
    val scrollEnd = remember { KozmosPanelScrollEnd(PanelContentSpacing) }
    // A part that fills the sheet (the assistant): the content is the sheet's
    // height at every detent, its input above the navigation bar (GAP-124).
    val panelFill = remember { KozmosPanelFill() }
    // A part at the sheet's very top has its corner, beside the handle, which
    // is drawn over it (decision 316).
    val panelCorner = remember { KozmosPanelCorner() }
    // The open result groups in the content, and what shows of it to fill
    // (decision 293); and what the sheet spends around the content.
    val panelRoom = remember { KozmosPanelRoom() }
    var aroundContent by remember { mutableIntStateOf(0) }
    // What the last measure pass learned about the content: the peek anchor's
    // edge and the content's height. Written in layout, read for the gesture
    // maths; the height itself is decided in the same pass, so the first
    // frame is already right.
    var measured by remember { mutableStateOf(KozmosPanelMeasures()) }
    val measures = measured.copy(hugs = hugs)
    val unmeasured = measured == KozmosPanelMeasures()
    val offered = if (panelDetents.isEmpty()) listOf(KozmosMapPanelDetent.Medium) else panelDetents
    val ordered = orderPanelDetents(offered, shellHeight, measures)
    var uncontrolled by remember {
        mutableStateOf(if (ordered.contains(KozmosMapPanelDetent.Medium)) KozmosMapPanelDetent.Medium else ordered[ordered.size / 2])
    }
    val active = panelDetent ?: uncontrolled
    fun heights(with: KozmosPanelMeasures): Triple<Dp, Dp, Dp> {
        val sorted = orderPanelDetents(offered, shellHeight, with)
        val smallest = minOf(sorted.first().height(shellHeight, with), maximumHeight)
        val largest = minOf(sorted.last().height(shellHeight, with), maximumHeight)
        return Triple(smallest, largest, active.height(shellHeight, with).coerceIn(smallest, largest))
    }
    val (smallest, largest, settled) = heights(measures)
    val atLargest = settled >= largest - 0.5.dp
    // Dragging up is a negative offset and makes the sheet taller.
    var dragOffset by remember { mutableFloatStateOf(0f) }
    // Between detents on the standard motion, the prototype's own curve.
    // Fitted to its content it grows with a group that opens, which moves on
    // that motion itself.
    val fitted = active == KozmosMapPanelDetent.Content
    val follows = fitted && panelRoom.moves
    // What the first measure finds is where the sheet starts, not somewhere
    // for it to go: a fitted one stood at medium for a moment and shrank.
    val settling = key(unmeasured) {
        animateDpAsState(
            targetValue = settled,
            animationSpec = if (follows) snap() else kozmosMoving(KozmosTransitions.standard()),
            label = "kozmos-sheet-detent"
        )
    }
    val animatedSettled by settling
    val eases by remember(settling, settled) { derivedStateOf { settling.value != settled } }
    val moves = dragOffset != 0f || eases
    SideEffect { onMoves(moves) }
    // One that is growing with a group tells where that has got to at its end.
    if (onRest != null && !follows) {
        val rest = if (unmeasured) null else with(density) {
            (settled - dragOffset.toDp()).coerceIn(smallest, largest).roundToPx().toDp()
        }
        val held = dragOffset != 0f
        SideEffect { onRest(rest, held) }
    }
    // What shows of the content. Fitted, the most that can; and collapsed,
    // where the list is not read, what the next detent shows.
    val tallest = minOf(shellHeight * KozmosMapPanelDetent.LARGE_FRACTION, maximumHeight)
    val least = offered.filter { it != KozmosMapPanelDetent.Collapsed }.minOfOrNull {
        if (it == KozmosMapPanelDetent.Content) tallest else minOf(it.height(shellHeight, measures), maximumHeight)
    } ?: 0.dp
    val shows = remember(density, fitted, settled, smallest, largest, tallest, least) {
        derivedStateOf {
            val sheet = if (fitted && dragOffset <= 0f) tallest else with(density) {
                ((if (animatedSettled == settled) settled else animatedSettled) - dragOffset.toDp())
                    .coerceIn(smallest, largest).coerceAtLeast(least)
            }
            (with(density) { sheet.roundToPx() } - aroundContent).coerceAtLeast(0)
        }
    }
    panelRoom.shows = shows
    // The footer can cap several detents to the same rendered height. Keep
    // cycling/step semantics tied to the chosen detent, not that capped size.
    val index = ordered.indexOf(active).takeIf { it >= 0 }
        ?: ordered.indexOfFirst { it.height(shellHeight, measures).value.roundToInt() == active.height(shellHeight, measures).value.roundToInt() }.coerceAtLeast(0)
    fun setDetent(detent: KozmosMapPanelDetent) {
        if (panelDetent == null) uncontrolled = detent
        if (detent != active) onPanelDetentChange?.invoke(detent)
    }
    fun snap(velocity: Float) {
        // The fling's velocity, projected 120 ms on, so a fast short drag
        // still lands on the detent it was aiming for.
        val target = with(density) { (settled - dragOffset.toDp() - (velocity * 0.12f).toDp()) }
        dragOffset = 0f
        nearestPanelDetent(ordered, target, shellHeight, measures)?.let(::setDetent)
    }
    // One for as long as the sheet is there, and read as a finger moves: it kept
    // the height it was made at, and a list pulled the sheet from there.
    val growsNow by rememberUpdatedState<() -> Boolean>({
        !atLargest && with(density) { settled - dragOffset.toDp() } < largest
    })
    val snapNow by rememberUpdatedState<(Float) -> Unit>({ snap(it) })
    val connection = remember {
        object : NestedScrollConnection {
            // A child scrolling up grows the sheet until it is at the largest
            // detent; only then does the child keep the delta.
            override fun onPreScroll(available: Offset, source: NestedScrollSource): Offset {
                if (source != NestedScrollSource.Drag || available.y >= 0f || !growsNow()) return Offset.Zero
                dragOffset += available.y
                return Offset(0f, available.y)
            }

            // A child that has scrolled back to its top hands what is left of
            // a downward drag to the sheet.
            override fun onPostScroll(consumed: Offset, available: Offset, source: NestedScrollSource): Offset {
                if (source != NestedScrollSource.Drag || available.y <= 0f) return Offset.Zero
                dragOffset += available.y
                return Offset(0f, available.y)
            }

            override suspend fun onPreFling(available: Velocity): Velocity {
                if (dragOffset == 0f) return Velocity.Zero
                snapNow(available.y)
                return available
            }
        }
    }

    // By the detents on offer, as the iOS shell decides, not by their
    // measured heights: those count the handle, so a handle that came and
    // went with them measured again every frame — a sheet fitted to
    // content within 16 of the largest detent folded the two, lost its
    // handle, unfolded and drew it again.
    // One that hugs what it holds has nowhere to go while that is no taller
    // than it is put away, the 4 a handle adds to it counted either way.
    val showsHandle = offered.distinct().size > 1 && (!hugs || unmeasured ||
        orderPanelDetents(offered, shellHeight, measures.copy(contentHeight = measures.contentHeight + HandleClearance)).size > 1)
    val headerCorner = remember(showsHandle) { KozmosPanelCorner(inHeader = true, besideHandle = showsHandle) }
    val drag = rememberDraggableState { delta -> dragOffset += delta }
    Box(modifier = modifier.fillMaxWidth().semantics { contentDescription = panelLabel; isTraversalGroup = true }) {
        if (showsHandle) {
            val grip = remember { FocusRequester() }
            LaunchedEffect(takesFocus) { if (takesFocus) grip.requestFocus() }
            SheetHandle(
                label = handleLabel,
                description = detentLabel(active),
                index = index,
                count = ordered.size,
                onCycle = { setDetent(ordered[(index + 1) % ordered.size]) },
                onStep = { step -> setDetent(ordered[(index + step).coerceIn(0, ordered.size - 1)]) },
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    // Over the sheet and what it holds, and read first, as it
                    // is seen, whatever stands beside it.
                    .zIndex(1f)
                    .semantics { traversalIndex = -1f }
                    .focusRequester(grip)
                    // Its own, for a finger that comes down over the map.
                    .draggable(orientation = Orientation.Vertical, state = drag, onDragStopped = { velocity -> snap(velocity) })
            )
        }
        KozmosShadowedSurface(
            style = panelSurface,
            modifier = Modifier
                .fillMaxWidth()
                .nestedScroll(connection)
                // The whole sheet drags, not only its handle: the prototype's rule.
                .draggable(orientation = Orientation.Vertical, state = drag, onDragStopped = { velocity -> snap(velocity) }),
            shape = RoundedCornerShape(topStart = radius, topEnd = radius),
            shadow = KozmosShadowRole.Overlay
        ) {
            // What the sheet leaves above its content, for a part with its own
            // top padding to top up rather than add to (GAP-083): the handle's
            // row, and its target's clearance — unless a header sits there.
            val underHandle = showsHandle && panelHeader == null
            val insetTop = if (underHandle) SheetHandleRowHeight else PanelContentSpacing
            val clearanceTop = if (underHandle) HandleClearance else 0.dp
            Layout(
                content = {
                    // What the sheet hosts sits on its surface (decisions 43 and
                    // 48). Not a layout of its own: the parts below are still the
                    // Layout's.
                    CompositionLocalProvider(
                        LocalKozmosPanelSurface provides panelSurface,
                        LocalKozmosSurfaceStyle provides panelSurface
                    ) {
                        if (panelHeader != null) {
                            // Outside whatever the panel scrolls: a vertical drag on
                            // it reaches the sheet's own drag, however far the list
                            // under it has scrolled.
                            Box(
                                modifier = Modifier
                                    .layoutId(SheetPart.Header)
                                    .fillMaxWidth()
                                    .windowInsetsPadding(insets.only(WindowInsetsSides.Horizontal))
                                    .padding(top = if (showsHandle || headerCorner.held) 0.dp else PanelContentSpacing,
                                        bottom = PanelContentSpacing)
                                    .kozmosPanelCornerContent(headerCorner)
                            ) {
                                CompositionLocalProvider(LocalKozmosPanelCorner provides if (headerHasCorner) headerCorner else null, content = panelHeader)
                            }
                        }
                        // The bottom safe area, as far as nothing above the
                        // shell has taken it: measured, never placed.
                        Spacer(Modifier.layoutId(SheetPart.SafeBottom).windowInsetsBottomHeight(insets))
                        Box(
                            modifier = Modifier
                                .layoutId(SheetPart.Content)
                                .fillMaxWidth()
                                // The sheet's surface reaches the bottom edge. What
                                // it holds keeps above the navigation bar, and 16
                                // above that (GAP-085), by the Layout's padding
                                // below — unless a scroller claims that space and
                                // runs under it to the edge. Taken here either
                                // way, so nothing inside adds the bar again.
                                .windowInsetsPadding(insets.only(WindowInsetsSides.Horizontal))
                                .consumeWindowInsets(WindowInsets.safeDrawing.only(WindowInsetsSides.Bottom))
                                .kozmosPanelRoomPlace(panelRoom)
                                .kozmosPanelCornerContent(panelCorner)
                        ) {
                            CompositionLocalProvider(
                                LocalKozmosPanelInsetTop provides insetTop,
                                LocalKozmosPanelClearanceTop provides clearanceTop,
                                // Nothing below a part that fills the sheet,
                                // which ends itself: React's 0px.
                                LocalKozmosPanelInsetBottom provides if (panelFill.fills) 0.dp else PanelContentSpacing,
                                LocalKozmosPanelScrollEnd provides scrollEnd,
                                LocalKozmosPanelFill provides panelFill,
                                LocalKozmosPanelRoom provides panelRoom,
                                LocalKozmosPanelCorner provides if (panelHeader == null) panelCorner else null,
                                content = panel
                            )
                        }
                    }
                }
            ) { measurables, constraints ->
                // The content keeps its own size at every detent: measured as tall
                // as the largest detent allows and clipped to the sheet, so a peek
                // anchor row is never squashed by a collapsed sheet and a list
                // inside has a bounded height. The header keeps its own height as
                // well, and the content is measured in what it leaves.
                // The handle is drawn over the sheet, below. Its row is kept above
                // what the sheet holds, but for a part in the sheet's corner,
                // which starts at the top and has its button beside the handle
                // (decision 316). With no handle the first thing is 16 down.
                val first = panelHeader == null
                // All of it stands inside the sheet's own line.
                val line = KozmosCorner.Edge.roundToPx()
                val handleRow = when {
                    (if (first) panelCorner else headerCorner).held -> 0
                    showsHandle -> SheetHandleRowHeight.roundToPx()
                    first -> PanelContentSpacing.roundToPx()
                    else -> 0
                }
                val loose = constraints.copy(minWidth = 0, maxWidth = (constraints.maxWidth - 2 * line).coerceAtLeast(0), minHeight = 0)
                fun part(id: SheetPart) = measurables.firstOrNull { it.layoutId == id }
                // Under the handle the header starts the handle's clearance below
                // its row (decision 14): its first control — the search field a
                // header usually starts with — sat flush under the row, 8 from
                // the handle's centre, inside the 24dp circle its target keeps
                // clear (WCAG 2.5.8). As the web's header has since #109.
                val headerClearance = if (showsHandle && !first && !headerCorner.held) HandleClearance.roundToPx() else 0
                val largestNow = minOf(orderPanelDetents(offered, shellHeight, measures).last().height(shellHeight, measures), maximumHeight).roundToPx()
                val header = part(SheetPart.Header)?.measure(loose.copy(maxHeight = largestNow))
                // Below the content: the safe area and 16 (GAP-085). Padding,
                // unless a scroller has claimed it, which then takes it as its
                // own end and runs to the sheet's edge, as on iOS.
                val safeBottom = part(SheetPart.SafeBottom)?.measure(loose)?.height ?: 0
                val endInset = safeBottom + PanelContentSpacing.roundToPx()
                if (scrollEnd.inset != endInset.toDp()) scrollEnd.inset = endInset.toDp()
                // A part that fills the sheet ends itself: the safe area, and no
                // 16 (React's `panelFills`).
                val fills = panelFill.fills
                val endPad = line + when {
                    scrollEnd.claims > 0 -> 0
                    fills -> safeBottom
                    else -> endInset
                }
                val above = line + handleRow + (header?.height ?: 0) + headerClearance
                // Filled, the sheet's height now, from the detents and the last
                // measures, decides the content's: a sheet fitted to its content
                // has none to fit to, and rests where it is (medium until then).
                val filledHeight = if (fills) {
                    val (lastSmallest, lastLargest, lastSettled) = heights(measures)
                    with(density) {
                        ((if (animatedSettled == settled) lastSettled else animatedSettled) - dragOffset.toDp())
                            .coerceIn(lastSmallest, lastLargest)
                    }.roundToPx()
                } else {
                    null
                }
                // An open result group ends above the screen's edge, with Hide in
                // view, so the content comes to end there as it opens, and runs
                // on again as it closes (decision 293).
                val spent = above + endPad
                if (aroundContent != spent) aroundContent = spent
                val turned = panelRoom.turned
                val open = turned > 0f
                // A detent as tall as the content has the most room there is to be
                // that in: held to the tallest of the others, or to medium with
                // none, it never grew past it (GAP-545).
                val canFit = offered.contains(KozmosMapPanelDetent.Content)
                val full = ((if (canFit) maxOf(largestNow, tallest.roundToPx()) else largestNow) - above - endPad).coerceAtLeast(0)
                val most = if (open) full + ((minOf(shows.value, full) - full) * turned).roundToInt() else full
                // What the largest detent leaves under the handle and the header:
                // the handle's row was not counted, so content that filled it ran
                // 16 past the sheet's edge, where the old end padding hid it.
                val content = part(SheetPart.Content)!!.measure(
                    if (filledHeight != null) {
                        val room = (filledHeight - above - endPad).coerceAtLeast(0)
                        loose.copy(minHeight = room, maxHeight = room)
                    } else {
                        loose.copy(maxHeight = most)
                    }
                )
                val headerTop = line + handleRow + headerClearance
                val contentTop = headerTop + (header?.height ?: 0)
                // An anchor in the header outranks one in the content, as React's
                // `measurePeekBottom` has it. The header's own bottom edge is not
                // an anchor: it sets the least the collapsed detent may be
                // (`headerCollapsedHeight`); a header that draws nothing is none.
                val headerLine = header?.get(KozmosPanelPeekAnchorLine) ?: AlignmentLine.Unspecified
                val contentLine = content[KozmosPanelPeekAnchorLine]
                val headerGap = PanelContentSpacing.roundToPx()
                val headerPadding = headerGap + if (showsHandle || headerCorner.held) 0 else headerGap
                val fresh = KozmosPanelMeasures(
                    // Held to what shows, it would be as tall as it may be.
                    contentHeight = (contentTop + (if (open && content.height >= most) full else content.height) + endPad).toDp(),
                    peekBottom = when {
                        headerLine != AlignmentLine.Unspecified -> (headerTop + headerLine).toDp()
                        contentLine != AlignmentLine.Unspecified -> (contentTop + contentLine).toDp()
                        else -> 0.dp
                    },
                    // Exclude shell padding: an empty header is still empty,
                    // and the collapsed peek margin already supplies its gap.
                    headerBottom = if (header != null && header.height > headerPadding)
                        (contentTop - headerGap).toDp() else 0.dp
                )
                if (fresh != measured) measured = fresh
                val (freshSmallest, freshLargest, freshSettled) = heights(fresh.copy(hugs = hugs))
                // Between detents the animated height leads; otherwise the fresh
                // measurement decides at once, so the first frame is right.
                val resting = animatedSettled == settled || follows
                val height = filledHeight ?: with(density) {
                    ((if (resting) freshSettled else animatedSettled) - dragOffset.toDp()).coerceIn(freshSmallest, freshLargest)
                }.roundToPx()
                layout(constraints.maxWidth, height.coerceIn(constraints.minHeight, constraints.maxHeight)) {
                    header?.place(line, headerTop)
                    content.place(line, contentTop)
                }
            }
        }
    }
}

/** The sheet's parts, in the order they stack, and the safe area it measures. */
private enum class SheetPart { Header, Content, SafeBottom }

/**
 * The grab handle: a 40 x 4 capsule 6 under the sheet's edge, as it was, and a
 * target of 48 round it (GAP-543), from 29 above the sheet, over the map, to
 * 19 under its edge, where the target of a button in the row below begins. It
 * takes no room, so what the sheet holds may stand beside it. A tap cycles
 * the detents, accessibility adjusts them.
 */
@Composable
private fun SheetHandle(
    label: String,
    description: String,
    index: Int,
    count: Int,
    onCycle: () -> Unit,
    onStep: (Int) -> Unit,
    modifier: Modifier = Modifier
) {
    val presses = remember { MutableInteractionSource() }
    val over = KozmosCorner.Target - SheetHandleRowHeight - HandleClearance + KozmosCorner.Edge
    Box(
        modifier = Modifier
            // As wide as the target, and no taller than the sheet's edge.
            .layout { measurable, constraints ->
                val target = measurable.measure(constraints.copy(minWidth = 0, minHeight = 0, maxHeight = Constraints.Infinity))
                layout(target.width, 0) { target.place(0, -over.roundToPx()) }
            }
            .then(modifier)
            .size(KozmosCorner.Target)
            // The press is shown on the capsule, not on the map.
            .clickable(interactionSource = presses, indication = null, onClick = onCycle)
            .semantics {
                contentDescription = label
                stateDescription = description
                progressBarRangeInfo = ProgressBarRangeInfo(index.toFloat(), 0f..(count - 1).toFloat(), count - 1)
                setProgress { value -> onStep(value.roundToInt() - index); true }
            },
        contentAlignment = Alignment.TopCenter
    ) {
        Box(
            modifier = Modifier
                .padding(top = over + KozmosDimensions.primitivesLayoutSpacing75)
                .size(width = KozmosDimensions.primitivesLayoutSizing500, height = 4.dp)
                .clip(RoundedCornerShape(999.dp))
                .background(KozmosThemeTokens.primitivesColorsBackground300)
                .indication(presses, LocalIndication.current)
        )
    }
}
