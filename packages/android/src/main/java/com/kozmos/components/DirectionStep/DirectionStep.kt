package com.kozmos.components.directionstep

import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.contracts.KozmosInstructionPart
import com.kozmos.utils.instructionAnnotatedText

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowRightAlt
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.utils.KozmosNavigationGlyphs

/**
 * The direction's name before decision 274 (the owner's ruling of 20 Dec
 * 2026), React's `DirectionType`: every public type takes the Kozmos prefix,
 * and the contract's [KozmosDirectionKind] is the direction's. Kept for one
 * minor release.
 */
@Deprecated(
    "Renamed KozmosDirectionKind (decision 274)",
    ReplaceWith("KozmosDirectionKind", "com.kozmos.contracts.KozmosDirectionKind")
)
typealias DirectionType = com.kozmos.contracts.KozmosDirectionKind

@Composable
fun KozmosDirectionStep(
    type: KozmosDirectionKind,
    instruction: String,
    modifier: Modifier = Modifier,
    distance: String? = null,
    duration: String? = null
) = KozmosDirectionStep(type, listOf(KozmosInstructionPart(instruction)), modifier, distance, duration)

/**
 * The mark for a direction, one table for every part that draws one, as React
 * draws it (2026-10-04). Lifts, escalators, stairs, ramps, entry, exit, the
 * turns, turning back, walking and the destination are Pointr's wayfinding
 * artwork from Pointr Maps - Express, solid shapes filled in the tint; walking
 * is its FollowTheLine (Olcay, 2026-10-05). Straight on, a level change and
 * transition keep the Material marks main drew. Turn icons
 * must NOT auto-mirror: "turn left" stays a physical left turn in RTL locales,
 * and the Express artwork is built with autoMirror = false. Only reading-order
 * affordances (back, forward, chevrons) belong to Icons.AutoMirrored.
 */
fun KozmosDirectionKind.icon(): ImageVector = when (this) {
    KozmosDirectionKind.Straight -> Icons.Default.ArrowUpward
    KozmosDirectionKind.Left -> KozmosNavigationGlyphs.HardLeft
    KozmosDirectionKind.Right -> KozmosNavigationGlyphs.HardRight
    KozmosDirectionKind.Destination -> KozmosNavigationGlyphs.Arriving
    KozmosDirectionKind.LiftUp -> KozmosNavigationGlyphs.ElevatorUp
    KozmosDirectionKind.LiftDown -> KozmosNavigationGlyphs.ElevatorDown
    KozmosDirectionKind.EscalatorUp -> KozmosNavigationGlyphs.EscalatorUp
    KozmosDirectionKind.EscalatorDown -> KozmosNavigationGlyphs.EscalatorDown
    KozmosDirectionKind.StairsUp -> KozmosNavigationGlyphs.StairsUp
    KozmosDirectionKind.StairsDown -> KozmosNavigationGlyphs.StairsDown
    KozmosDirectionKind.LevelUp -> Icons.Default.ArrowUpward
    KozmosDirectionKind.LevelDown -> Icons.Default.ArrowDownward
    KozmosDirectionKind.Transition -> Icons.Default.ArrowRightAlt
    KozmosDirectionKind.TurnBack -> KozmosNavigationGlyphs.TurnBack
    KozmosDirectionKind.Walking -> KozmosNavigationGlyphs.FollowTheLine
    KozmosDirectionKind.Enter -> KozmosNavigationGlyphs.RouteEnter
    KozmosDirectionKind.Exit -> KozmosNavigationGlyphs.RouteExit
    KozmosDirectionKind.RampUp -> KozmosNavigationGlyphs.RampUp
    KozmosDirectionKind.RampDown -> KozmosNavigationGlyphs.RampDown
}

@Composable
fun KozmosDirectionStep(
    type: KozmosDirectionKind,
    instruction: List<KozmosInstructionPart>,
    modifier: Modifier = Modifier,
    distance: String? = null,
    duration: String? = null
) {
    val icon = type.icon()

    Row(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
            .background(KozmosThemeTokens.primitivesColorsBackground0)
            .border(1.dp, KozmosThemeTokens.primitivesColorsBackground300, RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
            .padding(KozmosDimensions.primitivesLayoutSpacing150),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            modifier = Modifier
                .size(KozmosDimensions.primitivesLayoutSizing500)
                .clip(CircleShape)
                // A mark on a surface on a quiet tint of it: theme/600 (decision 59).
                .background(KozmosThemeTokens.primitivesColorsTheme600.copy(alpha = 0.1f)),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = KozmosThemeTokens.primitivesColorsTheme600,
                modifier = Modifier.size(KozmosDimensions.primitivesLayoutSizing300)
            )
        }
        
        Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing150))
        
        Column(Modifier.weight(1f)) {
            Text(
                text = instructionAnnotatedText(instruction),
                style = MaterialTheme.typography.titleMedium,
                color = KozmosInk.Default
            )
            val metrics = listOfNotNull(distance, duration).filter { it.isNotEmpty() }.joinToString(" • ")
            if (metrics.isNotEmpty()) {
                Text(
                    text = metrics,
                    style = MaterialTheme.typography.bodySmall,
                    color = KozmosThemeTokens.primitivesColorsForeground400
                )
            }
        }
    }
}
