package com.kozmos.components.routinginputgroup

import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.isMetaPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.zIndex
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.button.KozmosWithoutGenericClick
import com.kozmos.components.button.emotionSecondaryForeground
import com.kozmos.components.button.kozmosButtonClick
import com.kozmos.components.fieldwrapper.KozmosFieldSays
import com.kozmos.components.fieldwrapper.rememberKozmosHeldText
import com.kozmos.components.icon.KozmosPartMarks
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosPartButton
import com.kozmos.components.iconbutton.KozmosPlaceIconButton
import com.kozmos.components.kozmosFocusRing
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.listbox.KozmosListboxRows
import com.kozmos.components.listbox.orderedByGroup
import com.kozmos.components.motion.kozmosMoving
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosDrawnSize
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.components.tourstep.kozmosFocusHeld
import com.kozmos.components.tourstep.rememberTouchExploration
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosMotion
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import com.kozmos.utils.KozmosRoutePanelSurface
import kotlinx.coroutines.launch

/**
 * The route's points as places the host has resolved, each in a field of its
 * own (decision 345), as React's group is with `onEditPoint`: a circle marks
 * the start, a smaller one a stop and a pin the end, joined by a line. A field
 * says the point's name by where it stands and its `description`, "From ·
 * Ground floor", over the place. Without [onEditPoint] the group types each
 * point in place, as the overloads before this one do.
 *
 * - [onEditPoint]: a field was pressed, to change its place. The host sets
 *   [editingPointId], and that point is then typed in: [query] is what is in
 *   the field, [onPointChange] tells of each change, [options] are the places
 *   offered under it, in their groups, and [onSelectPlace] is told the one
 *   chosen, by a press, by Enter or by the keyboard's Search. [statusText] says
 *   what became of the search, and [onCancelEdit], with its button, Escape and
 *   Back, gives it up. A stop is added as a point with no value, and edited.
 * - [onSwap] turns two points round; [onAddPoint] is a row under the points;
 *   [onRemovePoint] takes a stop out, and the two ends stay.
 * - [onMovePoint]: with more than two points, a point moved to an index of the
 *   list without it. Its handle is dragged, moves it by the arrow keys, or
 *   pressed gives Move up and Move down; TalkBack has both as the field's
 *   actions, and hears the point moved once the host has moved it.
 *
 * [presentation] is a card by default, or hosted: part of the panel it is in,
 * as [com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel]. The host
 * owns the points, the search, the focus it takes elsewhere and the route.
 */
@Composable
fun KozmosRoutingInputGroup(
    points: List<KozmosRoutePoint>,
    onPointChange: (String, String) -> Unit,
    onEditPoint: (String) -> Unit,
    modifier: Modifier = Modifier,
    labels: KozmosRoutePlaceLabels = KozmosRoutePlaceLabels(),
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    presentation: KozmosRoutePresentation = KozmosRoutePresentation.Standalone,
    editingPointId: String? = null,
    query: String = "",
    options: List<KozmosListboxOption> = emptyList(),
    onSelectPlace: ((String, KozmosListboxOption) -> Unit)? = null,
    onCancelEdit: ((String) -> Unit)? = null,
    statusText: String? = null,
    onSwap: (() -> Unit)? = null,
    onAddPoint: (() -> Unit)? = null,
    onRemovePoint: ((String) -> Unit)? = null,
    onMovePoint: ((String, Int) -> Unit)? = null
) {
    val trackEvent = LocalKozmosAnalytics.current
    val locale = LocalConfiguration.current.locales[0]
    val words = remember(labels, locale) { RoutePointWords(labels, locale) }
    val count = points.size
    val edited = points.indexOfFirst { it.id == editingPointId }
    val editing = edited >= 0
    val order = points.map { it.id }
    val settled = count > 2 && !editing
    val movable = settled && onMovePoint != null

    val view = LocalView.current
    val inputMode = LocalInputModeManager.current
    val exploring = rememberTouchExploration()
    // With TalkBack a finger's user has no focus to be handed, unless what is to be read takes it.
    val read = inputMode.inputMode == InputMode.Touch && exploring()
    // A field open from the start takes no focus: nobody asked for it.
    val memory = remember { RoutePointMemory().also { it.edited = editingPointId } }
    val moves = remember { RoutePointMoves() }
    // The app changed the points under the finger: what was lifted is put back.
    val lift = moves.lift?.takeIf { it.order == order }
    if (lift == null && moves.lift != null) SideEffect { moves.lift = null }

    // The point whose handle was pressed: Move up and Move down stand in its buttons' place.
    var stepped by remember { mutableStateOf<String?>(null) }
    if (stepped != null && (!movable || stepped !in order)) SideEffect { stepped = null }

    fun move(from: Int, to: Int) {
        val point = points.getOrNull(from) ?: return
        if (to !in points.indices || to == from) return
        trackEvent(KozmosAnalyticsEvent(component = "RoutingInputGroup", eventName = "point_moved", properties = mapOf("pointId" to point.id)))
        memory.moved = MovedPoint(point.id, to, to - from)
        onMovePoint?.invoke(point.id, to)
    }
    val moving by rememberUpdatedState { lift: RoutePointLift, letGo: Boolean ->
        // The row's new place and its old look go in one frame.
        if (moves.lift === lift) {
            moves.lift = null
            if (letGo && lift.order == order) move(lift.from, lift.to)
        }
    }
    val cancel = {
        if (editing) {
            memory.back = LeftPoint(points[edited].id, count)
            onCancelEdit?.invoke(points[edited].id)
        }
    }
    // Back does what Escape does, where there is a Back.
    if (editing && onCancelEdit != null && LocalOnBackPressedDispatcherOwner.current != null) BackHandler(onBack = cancel)

    // What the focus goes back to, once the app has drawn what it was asked:
    // where it was on a control that went with its row.
    LaunchedEffect(editingPointId, order) {
        val opened = editing && memory.edited != editingPointId
        memory.edited = editingPointId
        if (editing && !opened) return@LaunchedEffect
        val was = memory.back
        memory.back = null
        if (opened) {
            memory.of(order[edited]).place.requestFocus()
        } else if (was != null && !kozmosFocusHeld(view)) {
            val at = if (was.id in order) was.id else order.getOrNull(was.index)
            if (at != null) memory.of(at).place.requestFocus() else if (onAddPoint != null) memory.add.requestFocus()
        }
    }

    // Said once the app has moved the point, not when it is asked to.
    var said by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(order) {
        val was = memory.moved ?: return@LaunchedEffect
        memory.moved = null
        if (order.getOrNull(was.to) != was.id) return@LaunchedEffect
        said = words.moved(points[was.to], was.to + 1, count)
        // The step that was pressed has gone where there is none that way: the other has its focus.
        if (stepped == was.id && !kozmosFocusHeld(view)) memory.of(was.id).step(was.to, count, was.by).requestFocus()
    }
    LaunchedEffect(stepped) {
        val id = stepped ?: memory.stepped
        memory.stepped = stepped
        val at = order.indexOf(id)
        if (id == null || at < 0 || !movable || kozmosFocusHeld(view)) return@LaunchedEffect
        (if (stepped != null) memory.of(id).step(at, count, -1) else memory.of(id).handle).requestFocus()
    }
    val scope = rememberCoroutineScope()

    KozmosRoutePanelSurface(presentation, surface, modifier) {
        Box(
            Modifier
                .onPlaced { memory.group = it }
                // A press anywhere else gives the point its own buttons again.
                .pointerInput(Unit) {
                    awaitPointerEventScope {
                        while (true) {
                            val event = awaitPointerEvent(PointerEventPass.Initial)
                            if (event.type == PointerEventType.Press && stepped != null && !memory.overSteps(event.changes.first().position)) stepped = null
                        }
                    }
                }
                // The Escape that closed the search, or the steps, is released where they were.
                .onPreviewKeyEvent { event ->
                    (event.key == Key.Escape && event.type == KeyEventType.KeyUp && memory.escaped).also { if (it) memory.escaped = false }
                }
        ) {
            KozmosFieldSays(said)
            KozmosFieldSays(statusText.takeIf { editing })
            Column(Modifier.fillMaxWidth()) {
                RouteBeside(
                    least = 160.dp,
                    gap = KozmosDimensions.primitivesLayoutSpacing150,
                    end = if (count != 2 || onSwap == null || editing) null else ({
                        KozmosWithoutGenericClick {
                            KozmosPlaceIconButton(
                                KozmosPointrIcons.SwitchVertical01,
                                labels.swap,
                                onClick = {
                                    trackEvent(KozmosAnalyticsEvent(component = "RoutingInputGroup", eventName = "points_swapped"))
                                    onSwap()
                                },
                                modifier = Modifier.kozmosDrawnSize()
                            )
                        }
                    })
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .onPlaced { memory.list = it }
                            .semantics { collectionInfo = CollectionInfo(count, 1) },
                        verticalArrangement = Arrangement.spacedBy(RowsApart)
                    ) {
                        points.forEachIndexed { index, point ->
                            key(point.id) {
                                val name = words.name(point, index, count)
                                val placeholder = words.placeholder(point, index, count)
                                RoutePointRow(point.id, index, count, lift, moves) {
                                    if (index == edited) {
                                        RoutePointSearch(
                                            name = name,
                                            placeholder = placeholder,
                                            query = query,
                                            onQueryChange = { onPointChange(point.id, it) },
                                            focus = memory.of(point.id).place,
                                            places = options,
                                            search = memory,
                                            cancelLabel = "${labels.cancelEdit} $name",
                                            onCancel = cancel.takeIf { onCancelEdit != null },
                                            onChoose = { option ->
                                                memory.back = LeftPoint(point.id, index)
                                                onSelectPlace?.invoke(point.id, option)
                                            }
                                        )
                                    } else {
                                        val removable = settled && index > 0 && index < count - 1 && onRemovePoint != null
                                        RoutePointPlace(
                                            line = words.line(point, name),
                                            place = point.value.ifEmpty { null },
                                            placeholder = placeholder,
                                            said = words.said(point, name, placeholder),
                                            index = index,
                                            modifier = Modifier.takesFocus(memory.of(point.id).place, read),
                                            actions = if (!movable) emptyList() else listOfNotNull(
                                                CustomAccessibilityAction(labels.moveUp) { move(index, index - 1); true }.takeIf { index > 0 },
                                                CustomAccessibilityAction(labels.moveDown) { move(index, index + 1); true }.takeIf { index < count - 1 }
                                            ),
                                            onPress = {
                                                stepped = null
                                                if (editing) onCancelEdit?.invoke(points[edited].id)
                                                onEditPoint(point.id)
                                            },
                                            end = when {
                                                movable && stepped == point.id -> ({
                                                    RoutePointSteps(
                                                        up = labels.moveUp.takeIf { index > 0 },
                                                        down = labels.moveDown.takeIf { index < count - 1 },
                                                        focus = memory.of(point.id),
                                                        read = read,
                                                        memory = memory,
                                                        onStep = { move(index, index + it) },
                                                        onLeave = { stepped = null },
                                                        onFocusGone = {
                                                            scope.launch {
                                                                // On its way from one step to the other it is nowhere for a moment.
                                                                withFrameNanos { }
                                                                if (!memory.stepsFocused && kozmosFocusHeld(view)) stepped = null
                                                            }
                                                        }
                                                    )
                                                })
                                                removable || movable -> ({
                                                    if (removable) RoutePointButton(
                                                        icon = KozmosPointrIcons.XClose,
                                                        label = labels.removePoint(point),
                                                        onClick = {
                                                            stepped = null
                                                            trackEvent(KozmosAnalyticsEvent(component = "RoutingInputGroup", eventName = "point_removed", properties = mapOf("pointId" to point.id)))
                                                            memory.back = LeftPoint(point.id, index)
                                                            onRemovePoint?.invoke(point.id)
                                                        }
                                                    )
                                                    if (movable) RoutePointHandle(
                                                        id = point.id,
                                                        label = labels.movePoint(point),
                                                        order = order,
                                                        moves = moves,
                                                        memory = memory,
                                                        modifier = Modifier.takesFocus(memory.of(point.id).handle, read),
                                                        onPress = { stepped = point.id },
                                                        onStep = { move(index, index + it) },
                                                        onPut = { lift, letGo -> moving(lift, letGo) }
                                                    )
                                                })
                                                else -> null
                                            }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
                if (onAddPoint != null && !editing) {
                    KozmosWithoutGenericClick {
                        KozmosButton(
                            onClick = {
                                stepped = null
                                trackEvent(KozmosAnalyticsEvent(component = "RoutingInputGroup", eventName = "point_added"))
                                onAddPoint()
                            },
                            modifier = Modifier
                                .padding(top = KozmosDimensions.primitivesLayoutSpacing50)
                                .kozmosDrawnHeight()
                                .takesFocus(memory.add, read),
                            variant = KozmosButtonVariant.Link,
                            outlineEdge = null,
                            startsWithText = true
                        ) {
                            // Its mark in the column the points' marks are in, its words in line with the fields.
                            Box(Modifier.width(MarkRoom), contentAlignment = Alignment.Center) {
                                Icon(KozmosPointrIcons.Plus, contentDescription = null, modifier = Modifier.size(PinSize))
                            }
                            // 12 after it: the button sets its children 8 apart.
                            Text(
                                labels.addPoint,
                                modifier = Modifier.padding(start = KozmosDimensions.primitivesLayoutSpacing50),
                                style = kozmosTextStyle(16.sp, weight = FontWeight.SemiBold)
                            )
                        }
                    }
                }
                if (editing && options.isNotEmpty()) {
                    RoutePlaces(options, query, memory) { option ->
                        memory.back = LeftPoint(points[edited].id, edited)
                        onSelectPlace?.invoke(points[edited].id, option)
                    }
                }
                if (editing && !statusText.isNullOrEmpty()) {
                    Text(
                        statusText,
                        modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing100),
                        style = kozmosTextStyle(14.sp),
                        color = kozmosMutedForeground()
                    )
                }
            }
        }
    }
}

private val RowsApart = KozmosDimensions.primitivesLayoutSpacing100
private val PinSize = 20.dp
/** A mark's column: the widest mark and 2 each side of it. */
private val MarkRoom = 24.dp

/** A point that lost its field or its row, and where it stood: who had the focus there is given it back. */
private class LeftPoint(val id: String, val index: Int)

/** A point the app was asked to move, where to, and by how much. */
private class MovedPoint(val id: String, val to: Int, val by: Int)

/** The controls of a point that can be given the focus. */
private class RoutePointFocus {
    val place = FocusRequester()
    val handle = FocusRequester()
    val up = FocusRequester()
    val down = FocusRequester()

    /** The step [by] is towards, or the one there is from [index]. */
    fun step(index: Int, count: Int, by: Int): FocusRequester = if (if (by < 0) index > 0 else index == count - 1) up else down
}

/** What the group keeps between frames, outside composition. */
private class RoutePointMemory {
    private val points = mutableMapOf<String, RoutePointFocus>()
    val add = FocusRequester()
    var edited: String? = null
    var back: LeftPoint? = null
    var moved: MovedPoint? = null
    var stepped: String? = null
    var stepsFocused = false
    var escaped = false
    var group: LayoutCoordinates? = null
    var list: LayoutCoordinates? = null
    var steps: LayoutCoordinates? = null

    /** The place moved to by an arrow or a mouse, for what was typed then. */
    var movedTo by mutableStateOf<Pair<String, String?>?>(null)

    fun active(places: List<KozmosListboxOption>, query: String): String? = routeActivePlace(places, movedTo?.takeIf { it.first == query }?.second, query)

    fun of(id: String) = points.getOrPut(id) { RoutePointFocus() }

    fun overSteps(at: Offset): Boolean {
        val group = group?.takeIf { it.isAttached } ?: return false
        val steps = steps?.takeIf { it.isAttached } ?: return false
        return group.localBoundingBoxOf(steps).contains(at)
    }
}

/** Given the focus by [requester]: a button, which a finger's press gives none, or with TalkBack to [read] it, what is round it. */
private fun Modifier.takesFocus(requester: FocusRequester, read: Boolean): Modifier =
    focusRequester(requester).then(if (read) Modifier.focusable() else Modifier)

/**
 * [start], and [end] beside it in the middle while [start] keeps [least] of the
 * room; where large text leaves it less, [end] goes under it, at the end.
 */
@Composable
private fun RouteBeside(
    least: Dp,
    modifier: Modifier = Modifier,
    gap: Dp = 0.dp,
    end: (@Composable () -> Unit)?,
    start: @Composable () -> Unit
) = Layout(contents = listOf(start, end ?: {}), modifier = modifier) { (starts, ends), constraints ->
    val own = Constraints(maxWidth = constraints.maxWidth)
    val after = ends.firstOrNull()?.measure(own)
    val between = if (after == null) 0 else gap.roundToPx()
    val room = constraints.maxWidth - (after?.width ?: 0) - between
    val beside = after == null || room >= (least * fontScale.coerceAtLeast(1f)).roundToPx()
    val first = starts.first().measure(
        if (beside) Constraints(room, room, maxOf(constraints.minHeight, after?.height ?: 0))
        else Constraints(constraints.maxWidth, constraints.maxWidth)
    )
    val height = constraints.constrainHeight(if (beside) first.height else first.height + between + after!!.height)
    layout(constraints.maxWidth, height) {
        first.placeRelative(0, if (beside) (height - first.height) / 2 else 0)
        after?.placeRelative(constraints.maxWidth - after.width, if (beside) (height - after.height) / 2 else height - after.height)
    }
}

/** A point's mark and its field beside it, which stands aside for a point carried past it, or is that point. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun RoutePointRow(id: String, index: Int, count: Int, lift: RoutePointLift?, moves: RoutePointMoves, field: @Composable () -> Unit) {
    val lifted = lift != null && lift.id == id
    val room = lift?.room(index) ?: 0f
    val aside = remember(lift) { Animatable(0f) }
    val spec = kozmosMoving(tween<Float>(AsideMillis, easing = KozmosMotion.semanticsMotionEasingStandard))
    LaunchedEffect(aside, room) { aside.animateTo(room, spec) }
    val seen = remember { BringIntoViewRequester() }
    // A sheet round the list scrolls to keep the point that is carried in view.
    LaunchedEffect(lift) { if (lifted) snapshotFlow { lift!!.by }.collect { seen.bringIntoView() } }
    Layout(
        contents = listOf({ RoutePointMark(index, count) }, field),
        modifier = Modifier
            .zIndex(if (lifted) 1f else 0f)
            .onSizeChanged { moves.heights[id] = it.height }
            .graphicsLayer { translationY = if (lifted) lift!!.by else aside.value }
            .bringIntoViewRequester(seen)
            .then(if (lifted) Modifier.carried() else Modifier)
    ) { (marks, fields), constraints ->
        val before = (MarkRoom + KozmosDimensions.primitivesLayoutSpacing150).roundToPx()
        val wide = (constraints.maxWidth - before).coerceAtLeast(0)
        val drawn = fields.first().measure(Constraints(wide, wide, FieldHeight.roundToPx()))
        val mark = marks.first().measure(Constraints.fixed(MarkRoom.roundToPx(), drawn.height))
        layout(constraints.maxWidth, drawn.height) {
            mark.placeRelative(0, 0)
            drawn.placeRelative(before, 0)
        }
    }
}

/** A point's field, at least; its words and its buttons in it may be taller. */
private val FieldHeight = 56.dp
private val FieldShape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
private const val AsideMillis = 200

/** A point lifted from the list: on a surface of its own, 8 past its row at the sides and 4 over and under it. */
private object LiftedShape : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline = with(density) {
        Outline.Rounded(RoundRect(-8.dp.toPx(), -4.dp.toPx(), size.width + 8.dp.toPx(), size.height + 4.dp.toPx(), CornerRadius(KozmosDimensions.semanticsRadiusPanel.toPx())))
    }
}

/** It cuts the line its mark is on. */
@Composable
private fun Modifier.carried(): Modifier = kozmosShadow(KozmosShadowRole.Overlay, LiftedShape)
    .background(KozmosThemeTokens.primitivesColorsBackground0, LiftedShape)
    .drawWithContent {
        clipPath(Path().apply { addOutline(LiftedShape.createOutline(size, layoutDirection, this@drawWithContent)) }) { this@drawWithContent.drawContent() }
    }

/**
 * What a point is, by where it stands: the start a circle of 14 in the
 * theme's colour, a stop one of 12 in grey, the end a pin of 20. The line to
 * the next is in halves that meet between the two rows, each 16 from the
 * middle of its mark, so it follows a row of any height and a row that is
 * carried takes its own along.
 */
@Composable
private fun RoutePointMark(index: Int, count: Int) {
    val line = KozmosThemeTokens.semanticsBorderSubtle
    val theme = KozmosThemeTokens.primitivesColorsTheme600
    val ring = if (index == 0) theme else KozmosThemeTokens.primitivesColorsForeground400
    val side = if (index == 0) 14.dp else 12.dp
    val isEnd = index > 0 && index == count - 1
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier.drawBehind {
            val wide = 2.dp.toPx()
            val middle = size.height / 2
            fun line(from: Float, to: Float) {
                if (to > from) drawRoundRect(line, Offset((size.width - wide) / 2, from), Size(wide, to - from), CornerRadius(wide / 2))
            }
            if (index > 0) line(-6.dp.toPx(), middle - 16.dp.toPx())
            if (index < count - 1) line(middle + 16.dp.toPx(), size.height + 6.dp.toPx())
            val thick = 3.dp.toPx()
            if (!isEnd) drawCircle(ring, (side.toPx() - thick) / 2, style = Stroke(thick))
        }
    ) {
        if (isEnd) Icon(KozmosPointrIcons.MarkerPin01, contentDescription = null, tint = theme, modifier = Modifier.size(PinSize))
    }
}

/** A point's box: [words] in it and [end] after them, or under them where large text leaves them no room. */
@Composable
private fun RoutePointBox(ringed: Boolean, end: (@Composable () -> Unit)?, words: @Composable () -> Unit) = RouteBeside(
    least = 96.dp,
    modifier = Modifier
        .kozmosFocusRing(ringed, FieldShape)
        .background(KozmosThemeTokens.primitivesColorsBackground0, FieldShape)
        .border(1.dp, KozmosThemeTokens.semanticsBorderInput, FieldShape)
        .kozmosInsideEdge(),
    end = end?.let { { Row(Modifier.padding(end = KozmosDimensions.primitivesLayoutSpacing50)) { it() } } },
    start = words
)

/** A place, pressed to change it: its name over it, both as long as they are. */
@Composable
private fun RoutePointPlace(
    line: String,
    place: String?,
    placeholder: String,
    said: String,
    index: Int,
    modifier: Modifier,
    actions: List<CustomAccessibilityAction>,
    onPress: () -> Unit,
    end: (@Composable () -> Unit)?
) = RoutePointBox(ringed = false, end = end) {
    val source = remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    val ringed = focused && LocalInputModeManager.current.inputMode == InputMode.Keyboard
    Column(
        modifier = modifier
            .clip(FieldShape)
            .then(if (ringed) Modifier.border(2.dp, KozmosThemeTokens.primitivesColorsTheme600, FieldShape) else Modifier)
            .clickable(source, LocalIndication.current, role = Role.Button, onClick = onPress)
            .semantics {
                contentDescription = said
                collectionItemInfo = CollectionItemInfo(index, 1, 0, 1)
                if (actions.isNotEmpty()) customActions = actions
            }
            .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing150, vertical = KozmosDimensions.primitivesLayoutSpacing75),
        verticalArrangement = Arrangement.Center
    ) {
        val unheard = Modifier.clearAndSetSemantics { }
        Text(line, modifier = unheard, style = kozmosTextStyle(12.sp, weight = FontWeight.Normal), color = kozmosMutedForeground())
        Text(
            place ?: placeholder,
            modifier = unheard,
            style = kozmosTextStyle(16.sp, weight = if (place == null) FontWeight.Normal else FontWeight.SemiBold),
            color = if (place == null) kozmosMutedForeground() else KozmosInk.Default
        )
    }
}

/** One of the buttons at a field's end: 44, side by side, its mark 18. */
@Composable
private fun RoutePointButton(icon: ImageVector, label: String, onClick: () -> Unit, modifier: Modifier = Modifier) = KozmosPartButton(
    icon = icon,
    label = label,
    onClick = onClick,
    ink = emotionSecondaryForeground(KozmosButtonEmotion.Neutral),
    markSize = 18.dp,
    target = modifier
)

/** What moves a point: dragged, it carries it; pressed, it gives its steps; and the arrows move it a place. */
@Composable
private fun RoutePointHandle(
    id: String,
    label: String,
    order: List<String>,
    moves: RoutePointMoves,
    memory: RoutePointMemory,
    modifier: Modifier,
    onPress: () -> Unit,
    onStep: (Int) -> Unit,
    onPut: (RoutePointLift, Boolean) -> Unit
) {
    val at = remember { arrayOfNulls<LayoutCoordinates>(1) }
    val now by rememberUpdatedState(order)
    val put by rememberUpdatedState(onPut)
    val step by rememberUpdatedState(onStep)
    KozmosPartButton(
        icon = KozmosPartMarks.Grip,
        label = label,
        onClick = onPress,
        ink = KozmosThemeTokens.primitivesColorsForeground400,
        target = modifier
            .onPlaced { at[0] = it }
            .onKeyEvent { event ->
                val by = when (event.key) {
                    Key.DirectionUp -> -1
                    Key.DirectionDown -> 1
                    Key.Escape -> if (moves.lift?.id == id) 0 else return@onKeyEvent false
                    else -> return@onKeyEvent false
                }
                if (event.isAltPressed || event.isCtrlPressed || event.isMetaPressed) return@onKeyEvent false
                if (event.type == KeyEventType.KeyDown) {
                    if (by == 0) {
                        moves.lift = null
                        memory.escaped = true
                    } else if (moves.lift == null) {
                        step(by)
                    }
                }
                true
            }
            .pointerInput(id) {
                carriesAPoint(
                    place = { position ->
                        val list = memory.list?.takeIf { it.isAttached }
                        val handle = at[0]?.takeIf { it.isAttached }
                        if (list == null || handle == null) null else list.localPositionOf(handle, position).y
                    },
                    lift = {
                        // So that Escape, pressed with the other hand, puts it back.
                        memory.of(id).handle.requestFocus()
                        moves.lift(now, id, RowsApart.toPx())
                    },
                    carried = { moves.lift },
                    put = { lift, letGo -> put(lift, letGo) }
                )
            }
    )
}

/** Move up and Move down, in the place of a point's buttons: the first has only down and the last only up. */
@Composable
private fun RoutePointSteps(
    up: String?,
    down: String?,
    focus: RoutePointFocus,
    read: Boolean,
    memory: RoutePointMemory,
    onStep: (Int) -> Unit,
    onLeave: () -> Unit,
    onFocusGone: () -> Unit
) = Row(
    Modifier
        .onPlaced { memory.steps = it }
        .onFocusChanged {
            val had = memory.stepsFocused
            memory.stepsFocused = it.hasFocus
            if (had && !it.hasFocus) onFocusGone()
        }
        .onKeyEvent { event ->
            if (event.key != Key.Escape || event.type != KeyEventType.KeyDown) return@onKeyEvent false
            memory.escaped = true
            onLeave()
            true
        }
) {
    if (up != null) key("up") { RoutePointButton(KozmosPointrIcons.ArrowUp, up, { onStep(-1) }, Modifier.takesFocus(focus.up, read)) }
    if (down != null) key("down") { RoutePointButton(KozmosPointrIcons.ArrowDown, down, { onStep(1) }, Modifier.takesFocus(focus.down, read)) }
}

/**
 * The field a place is looked for in, with what was typed and Cancel at its
 * end. The arrows move along the places under it, Enter and the keyboard's
 * Search choose the one they are at, and Escape gives the search up.
 */
@Composable
private fun RoutePointSearch(
    name: String,
    placeholder: String,
    query: String,
    onQueryChange: (String) -> Unit,
    focus: FocusRequester,
    places: List<KozmosListboxOption>,
    search: RoutePointMemory,
    cancelLabel: String,
    onCancel: (() -> Unit)?,
    onChoose: (KozmosListboxOption) -> Unit
) {
    val source = remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    val held = rememberKozmosHeldText(query, null, onQueryChange)
    val ordered = places.orderedByGroup()
    val choose = { ordered.firstOrNull { it.value == search.active(ordered, query) }?.let(onChoose) }
    val muted = kozmosMutedForeground()
    RoutePointBox(
        ringed = focused,
        end = onCancel?.let { cancel ->
            { RoutePointButton(KozmosPointrIcons.XClose, cancelLabel, kozmosButtonClick("ghost", KozmosButtonEmotion.Neutral, onClick = cancel)) }
        }
    ) {
        BasicTextField(
            value = held.value,
            onValueChange = held.onValueChange,
            textStyle = kozmosTextStyle(16.sp, weight = FontWeight.Normal).copy(color = KozmosInk.Default),
            cursorBrush = SolidColor(KozmosThemeTokens.primitivesColorsTheme600),
            interactionSource = source,
            singleLine = true,
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            keyboardActions = KeyboardActions(onSearch = { choose() }),
            modifier = Modifier
                .fillMaxWidth()
                .focusRequester(focus)
                .semantics { contentDescription = name }
                .onPreviewKeyEvent { event ->
                    val down = event.type == KeyEventType.KeyDown
                    when (event.key) {
                        Key.DirectionDown, Key.DirectionUp -> {
                            val by = if (event.key == Key.DirectionDown) 1 else -1
                            if (down) search.movedTo = query to routeNextPlace(ordered, search.active(ordered, query), by)
                            true
                        }
                        Key.Enter, Key.NumPadEnter -> {
                            if (down) choose()
                            true
                        }
                        Key.Escape -> (down && onCancel != null).also {
                            if (it) {
                                search.escaped = true
                                onCancel?.invoke()
                            }
                        }
                        else -> false
                    }
                },
            decorationBox = { inner ->
                // A node of its own, so the field has a child: see Textarea's.
                Box(
                    Modifier.fillMaxWidth().padding(
                        start = KozmosDimensions.primitivesLayoutSpacing150,
                        end = if (onCancel == null) KozmosDimensions.primitivesLayoutSpacing150 else 0.dp
                    ).semantics { },
                    contentAlignment = Alignment.CenterStart
                ) {
                    if (held.value.text.isEmpty()) {
                        Text(placeholder, style = kozmosTextStyle(16.sp, weight = FontWeight.Normal), color = muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    inner()
                }
            }
        )
    }
}

/** The places offered for what was typed, part of the panel they are in. */
@Composable
private fun RoutePlaces(places: List<KozmosListboxOption>, query: String, search: RoutePointMemory, onChoose: (KozmosListboxOption) -> Unit) {
    val ordered = places.orderedByGroup()
    KozmosListboxRows(
        options = ordered,
        onSelectionChange = { _, option -> onChoose(option) },
        modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing150),
        embedded = true,
        activeValue = search.active(ordered, query),
        onActiveValueChange = { search.movedTo = query to it },
        followsActive = true
    )
}
