package com.kozmos.components.stepper

import com.kozmos.components.icon.KozmosPointrIcons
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosThemeTokens

@Composable
fun KozmosStepper(
    steps: List<String>,
    currentStep: Int,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        // By their tops: a name on two lines dropped every other circle.
        verticalAlignment = Alignment.Top
    ) {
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
                verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50)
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
                            style = MaterialTheme.typography.labelMedium,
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
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = if (isCurrent) FontWeight.Medium else FontWeight.Normal,
                    color = if (isCurrent) KozmosInk.Default else KozmosThemeTokens.primitivesColorsForeground400
                )
            }
            
            if (index < steps.size - 1) {
                // The connector is a line, as Progress is: theme/600. Through
                // the middle of the circles, not of the circles and names.
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .padding(top = (KozmosDimensions.primitivesLayoutSizing400 - KozmosDimensions.primitivesLayoutSpacing25) / 2)
                        .height(KozmosDimensions.primitivesLayoutSpacing25)
                        .background(if (index < currentStep) KozmosThemeTokens.primitivesColorsTheme600 else KozmosThemeTokens.semanticsBorderSubtle)
                )
            }
        }
    }
}
