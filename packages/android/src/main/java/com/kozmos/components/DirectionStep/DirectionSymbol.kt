package com.kozmos.components.directionstep

import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.ParentDataModifier
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.icon.LocalKozmosIconMark
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/** The symbol, 24, and the box it stands in the middle of, 32 (decision 315). */
internal val KozmosDirectionSymbolSize: Dp = 24.dp
private val SymbolBox: Dp = KozmosDimensions.primitivesLayoutSizing400

/** What a KozmosIcon here carries, so its own parent can tell it from an app's other content. */
private object SymbolIcon : ParentDataModifier {
    override fun Density.modifyParentData(parentData: Any?): Any = this@SymbolIcon
}

/**
 * A direction's symbol, or the way of travelling, before its words: in theme
 * 600, with nothing filled behind it. A [com.kozmos.components.icon.KozmosIcon]
 * passed here is drawn at 24 whatever size it names; anything else, and an icon
 * inside it, keeps its own size, up to the box's 32.
 */
@Composable
internal fun KozmosDirectionSymbol(symbol: @Composable () -> Unit) {
    CompositionLocalProvider(
        LocalContentColor provides KozmosThemeTokens.primitivesColorsTheme600,
        LocalKozmosIconMark provides SymbolIcon
    ) {
        Layout(content = symbol) { measurables, _ ->
            val box = SymbolBox.roundToPx()
            val icon = KozmosDirectionSymbolSize.roundToPx()
            val drawn = measurables.map {
                it.measure(if (it.parentData === SymbolIcon) Constraints.fixed(icon, icon) else Constraints(maxWidth = box, maxHeight = box))
            }
            layout(box, box) {
                drawn.forEach { it.place(Alignment.Center.align(IntSize(it.width, it.height), IntSize(box, box), layoutDirection)) }
            }
        }
    }
}
