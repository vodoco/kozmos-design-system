package com.kozmos.components.stack

import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

enum class KozmosStackDirection {
    Horizontal,
    Vertical
}

@Composable
fun KozmosStack(
    modifier: Modifier = Modifier,
    direction: KozmosStackDirection = KozmosStackDirection.Vertical,
    spacing: Dp = com.kozmos.tokens.KozmosDimensions.primitivesLayoutSpacing100,
    content: @Composable () -> Unit
) {
    val arrangement = Arrangement.spacedBy(spacing)
    
    when (direction) {
        KozmosStackDirection.Horizontal -> {
            Row(modifier = modifier, horizontalArrangement = arrangement) {
                content()
            }
        }
        KozmosStackDirection.Vertical -> {
            Column(modifier = modifier, verticalArrangement = arrangement) {
                content()
            }
        }
    }
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosStackDirection (decision 274)", ReplaceWith("KozmosStackDirection"))
typealias StackDirection = KozmosStackDirection
