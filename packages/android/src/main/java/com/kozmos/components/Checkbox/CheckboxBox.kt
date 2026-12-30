package com.kozmos.components.checkbox

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.dp
import com.kozmos.components.fieldwrapper.KozmosMixedDash
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * The box of a check, wherever one is drawn: Checkbox, a table's rows, a
 * checkable tree. 20 square, its corner 4 and its line 1, as the web's and
 * the iPhone's; Material's own is squarer, in a line of 2. Checked or mixed it
 * is the theme fill under the theme foreground's mark, the same in both themes
 * (decision 59), mixed the dash for the tick. It is a drawing: the row it
 * stands in is the control TalkBack reads and a finger presses.
 */
@Composable
internal fun KozmosCheckboxBox(state: ToggleableState, modifier: Modifier = Modifier, enabled: Boolean = true, error: Boolean = false) {
    val filled = state != ToggleableState.Off
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusMarker)
    val themed = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
    val fill = when {
        !filled -> Color.Transparent
        enabled -> themed
        else -> KozmosDisabled.Fill
    }
    val edge = when {
        !enabled -> KozmosDisabled.Edge
        filled -> themed
        error -> KozmosThemeTokens.primitivesColorsEmotionalDanger600
        else -> KozmosThemeTokens.semanticsBorderInput
    }
    val mark = if (enabled) KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle else KozmosDisabled.Ink
    Box(modifier.size(20.dp).background(fill, shape).border(1.dp, edge, shape), contentAlignment = Alignment.Center) {
        when (state) {
            ToggleableState.On -> Icon(KozmosPointrIcons.Check, contentDescription = null, tint = mark, modifier = Modifier.size(16.dp))
            ToggleableState.Indeterminate -> KozmosMixedDash(color = mark)
            ToggleableState.Off -> Unit
        }
    }
}
