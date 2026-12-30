package com.kozmos.components.stepper

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosMotion
import com.kozmos.tokens.KozmosThemeTokens

/**
 * How a [KozmosStepper] draws its steps, React's `variant`: [Numbered], a
 * numbered circle over each step's name, or [Dots], one dot a step and no
 * name drawn, as a tour's progress is.
 */
enum class KozmosStepperVariant { Numbered, Dots }

/**
 * Where someone is in a few steps. [currentStep] counts from 0; the steps
 * before it are done, and at `steps.size` all of them are.
 *
 * In [KozmosStepperVariant.Dots] (GAP-457) the current dot is the long one,
 * so its shape says it as well as its colour. TalkBack hears the group as
 * [positionLabel], given the step from 1 and how many there are, "Step 2 of 5"
 * by default, and each dot by its step's name. The numbered steps have no
 * such name, as on the web.
 */
@Composable
fun KozmosStepper(
    steps: List<String>,
    currentStep: Int,
    modifier: Modifier = Modifier,
    // Last, so a call by position still compiles.
    variant: KozmosStepperVariant = KozmosStepperVariant.Numbered,
    positionLabel: (Int, Int) -> String = { step, count -> "Step $step of $count" }
) {
    if (variant == KozmosStepperVariant.Dots) {
        StepperDots(steps, currentStep, modifier, positionLabel)
        return
    }
    StepperRow(modifier = modifier.fillMaxWidth()) {
        steps.forEachIndexed { index, step ->
            val isCompleted = index < currentStep
            val isCurrent = index == currentStep
            
            Column(
                // One node a step, its number and name together, and the
                // current step selected, as React's is `aria-current="step"`:
                // TalkBack walked each number and name apart, and heard
                // nothing of which step was current.
                modifier = Modifier.semantics(mergeDescendants = true) { if (isCurrent) selected = true },
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
            ) {
                Box(
                    modifier = Modifier
                        .size(KozmosDimensions.primitivesLayoutSizing400)
                        .clip(CircleShape)
                        // A completed step is a prominent fill: the theme
                        // fill with the theme foreground on it, the same in
                        // both themes (decision 59). It was theme/600 with
                        // foreground/1000, black on it in the dark. The
                        // current step's ring stays a border, theme/600, and
                        // the current number in ink.
                        .background(if (isCompleted) KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle else Color.Transparent)
                        // 2 for the current and completed steps, 1 for a
                        // pending one, as the plugin paints them and React
                        // draws them. Every step was 2 until 2026-09-22.
                        .border(
                            width = if (isCompleted || isCurrent) KozmosDimensions.primitivesLayoutSpacing25 else 1.dp,
                            color = when {
                                isCompleted -> KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
                                isCurrent -> KozmosThemeTokens.primitivesColorsTheme600
                                else -> KozmosThemeTokens.primitivesColorsForeground500
                            },
                            shape = CircleShape
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    if (isCompleted) {
                        Icon(
                            imageVector = KozmosPointrIcons.Check,
                            contentDescription = null,
                            tint = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle,
                            modifier = Modifier.size(KozmosDimensions.primitivesLayoutSizing200)
                        )
                    } else {
                        Text(
                            text = (index + 1).toString(),
                            style = MaterialTheme.typography.labelLarge,
                            color = if (isCurrent) KozmosInk.Default else KozmosThemeTokens.primitivesColorsForeground400
                        )
                    }
                }
                
                // React's label: the current step's in the foreground at medium
                // weight, every other in the muted foreground, foreground/400
                // (4.8:1 even on a sheet's grey). It was foreground/100 and /500
                // until 2026-09-22.
                Text(
                    text = step,
                    style = MaterialTheme.typography.bodySmall,
                    fontWeight = if (isCurrent) FontWeight.Medium else FontWeight.Normal,
                    color = if (isCurrent) KozmosInk.Default else KozmosThemeTokens.primitivesColorsForeground400,
                    // Under its circle on every line it takes.
                    textAlign = TextAlign.Center
                )
            }
            
            if (index < steps.size - 1) {
                // The connector is a line, as Progress is: theme/600. Through
                // the middle of the circles, not of the circles and names, its
                // ends round and clear of the steps.
                val line = if (index < currentStep) KozmosThemeTokens.primitivesColorsTheme600 else KozmosThemeTokens.semanticsBorderSubtle
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = (KozmosDimensions.primitivesLayoutSizing400 - KozmosDimensions.primitivesLayoutSpacing25) / 2)
                        .padding(horizontal = BesideTheLine)
                        .height(KozmosDimensions.primitivesLayoutSpacing25)
                        // Where the names leave it less room than it is thick,
                        // as at a large font size, it was a speck.
                        .drawBehind { if (size.width > size.height) drawRoundRect(line, cornerRadius = CornerRadius(size.height / 2)) }
                )
            }
        }
    }
}

@Composable
private fun StepperDots(steps: List<String>, currentStep: Int, modifier: Modifier, positionLabel: (Int, Int) -> String) {
    val animated = rememberKozmosAnimationsOn()
    // With no steps there is no tour, and nothing to name.
    val said = if (steps.isEmpty()) null else positionLabel(currentStep.coerceIn(steps.indices) + 1, steps.size)
    Row(
        modifier = modifier.semantics {
            if (said != null) {
                contentDescription = said
                isTraversalGroup = true
            }
        },
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75),
        verticalAlignment = Alignment.CenterVertically
    ) {
        steps.forEachIndexed { index, step ->
            val current = index == currentStep
            val width by animateDpAsState(
                if (current) 20.dp else 8.dp,
                if (animated) tween(KozmosMotion.semanticsMotionDurationStandard, easing = KozmosMotion.semanticsMotionEasingStandard) else snap(),
                label = "dot width"
            )
            val colour by animateColorAsState(
                if (index <= currentStep) KozmosThemeTokens.primitivesColorsTheme500 else KozmosThemeTokens.primitivesColorsForeground500,
                if (animated) tween(KozmosMotion.semanticsMotionDurationQuick, easing = KozmosMotion.semanticsMotionEasingStandard) else snap(),
                label = "dot colour"
            )
            Box(
                Modifier
                    .size(width, 8.dp)
                    .background(colour, CircleShape)
                    .semantics {
                        contentDescription = step
                        if (current) selected = true
                    }
            )
        }
    }
}

/** Between a step and the line at either side of it, as React's on a phone. */
private val BesideTheLine = KozmosDimensions.primitivesLayoutSpacing100

/**
 * The steps and the connectors between them, one after the other, their tops
 * level: a name on two lines dropped every other circle. A step is as wide as
 * its name on one line, and the connectors share what is left. Where the names
 * do not fit the row, as at a large font size, the longest give way first and
 * wrap. A `Row` gave each step what it asked for in
 * turn, which left the last one a letter's width.
 */
@Composable
private fun StepperRow(modifier: Modifier, content: @Composable () -> Unit) {
    Layout(content = content, modifier = modifier) { measurables, constraints ->
        val steps = measurables.filterIndexed { index, _ -> index % 2 == 0 }
        val wanted = steps.map { it.maxIntrinsicWidth(Constraints.Infinity) }
        val gaps = measurables.size - steps.size
        val words = steps.map { it.minIntrinsicWidth(Constraints.Infinity) }
        // The room beside the lines gives way before a word of a name breaks.
        val clear = (gaps * 2 * BesideTheLine.roundToPx()).let { if (constraints.hasBoundedWidth) it.coerceIn(0, (constraints.maxWidth - words.sum()).coerceAtLeast(0)) else it }
        val widths = if (constraints.hasBoundedWidth) stepWidths(wanted, words, constraints.maxWidth - clear) else wanted
        val width = constraints.constrainWidth(widths.sum() + clear)
        val spare = (width - widths.sum()).coerceAtLeast(0)
        val placeables = measurables.mapIndexed { index, measurable ->
            // The connectors' widths add up to the spare exactly, so the last
            // step ends at the row's end.
            val at = index / 2
            val room = if (index % 2 == 0) widths[at] else spare * (at + 1) / gaps - spare * at / gaps
            measurable.measure(Constraints(minWidth = room, maxWidth = room))
        }
        layout(width, constraints.constrainHeight(placeables.maxOfOrNull { it.height } ?: 0)) {
            var x = 0
            placeables.forEach {
                it.placeRelative(x, 0)
                x += it.width
            }
        }
    }
}

/**
 * Each step's width in [room]: the one it [wanted] where they all fit, else
 * the widest ones brought down to one width that lets them, but none to less
 * than its longest of [words], which would break. Where even the words do not
 * fit, they break as they must.
 */
internal fun stepWidths(wanted: List<Int>, words: List<Int>, room: Int): List<Int> {
    if (wanted.sum() <= room) return wanted
    val whole = words.sum() <= room
    fun at(cap: Int) = wanted.indices.map { minOf(wanted[it], if (whole) maxOf(cap, words[it]) else cap) }
    // The largest that fits, halving the room between one that does and one that does not.
    var fits = 0
    var over = room + 1
    while (over - fits > 1) {
        val cap = (fits + over) / 2
        if (at(cap).sum() <= room) fits = cap else over = cap
    }
    return at(fits)
}
