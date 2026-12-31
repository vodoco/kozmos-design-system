package com.kozmos.components.drawer

import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.tween
import androidx.compose.animation.core.updateTransition
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.LayoutDirection
import com.kozmos.components.motion.KozmosTransitions
import com.kozmos.components.motion.kozmosMoving
import com.kozmos.tokens.KozmosMotion

/** The web's drawer, in and out (GAP-620): no duration token is either, and the curve is the standard one. */
private val DrawerEnters: FiniteAnimationSpec<Float> = tween(300, easing = KozmosMotion.semanticsMotionEasingStandard)
private val DrawerLeaves: FiniteAnimationSpec<Float> = tween(200, easing = KozmosMotion.semanticsMotionEasingStandard)

/**
 * A drawer on its way in or out: how much of its way its panel is [away], from
 * 1, past its edge, to 0, in its place, and how much of its scrim is [shaded].
 * [leaving], it is closed already for all but the eye.
 */
internal class DrawerMove(away: State<Float>, shaded: State<Float>, val leaving: Boolean) {
    val away by away
    val shaded by shaded
}

@Composable
internal fun rememberDrawerMove(presence: MutableTransitionState<Boolean>): DrawerMove {
    val move = updateTransition(presence, label = "kozmos-drawer")
    return DrawerMove(
        away = move.animateFloat({ kozmosMoving(if (targetState) DrawerEnters else DrawerLeaves) }, label = "kozmos-drawer-panel") { if (it) 0f else 1f },
        shaded = move.animateFloat({ kozmosMoving(KozmosTransitions.quick()) }, label = "kozmos-drawer-scrim") { if (it) 1f else 0f },
        leaving = !presence.targetState
    )
}

/** A panel at [side] on its way: past what is [between] it and its edge too. */
@Composable
internal fun Modifier.onItsWay(move: DrawerMove, side: KozmosDrawerSide, between: WindowInsets): Modifier {
    val direction = LocalLayoutDirection.current
    val atTheLeft = (side == KozmosDrawerSide.Left) == (direction == LayoutDirection.Ltr)
    return graphicsLayer {
        when (side) {
            KozmosDrawerSide.Left, KozmosDrawerSide.Right ->
                translationX = if (atTheLeft) -move.away * (size.width + between.getLeft(this, direction)) else move.away * (size.width + between.getRight(this, direction))
            KozmosDrawerSide.Top -> translationY = -move.away * (size.height + between.getTop(this))
            KozmosDrawerSide.Bottom -> translationY = move.away * (size.height + between.getBottom(this))
        }
    }
}

/** Not pressed, and not there for TalkBack: a drawer that is leaving is a picture of one. */
internal fun Modifier.onlySeen(): Modifier = this
    .pointerInput(Unit) {
        awaitPointerEventScope { while (true) awaitPointerEvent(PointerEventPass.Initial).changes.forEach { it.consume() } }
    }
    .clearAndSetSemantics { }
