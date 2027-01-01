package com.kozmos.components.iconbutton

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosPlaceButtons
import com.kozmos.components.surface.kozmosDrawnSize
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.tokens.KozmosShadowRole

/**
 * An icon's button a part colours itself, as a route's swap, add and remove:
 * 44 as it is drawn, on the control's corner (decision 302), its icon 16. It
 * takes 44 of the layout, and presses in Android's 48 round it. [target] is
 * what else the 48 answers to, a drag or the focus it is given.
 */
@Composable
internal fun KozmosPartButton(
    icon: ImageVector,
    label: String,
    onClick: () -> Unit,
    ink: Color,
    modifier: Modifier = Modifier,
    fill: Color = Color.Transparent,
    shadow: KozmosShadowRole? = null,
    markSize: Dp = 16.dp,
    target: Modifier = Modifier
) {
    val shape = RoundedCornerShape(KozmosCorner.ButtonRadius)
    val source = remember { MutableInteractionSource() }
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .kozmosDrawnSize()
            .size(KozmosCorner.Target)
            .then(target)
            // The press is drawn on the 44 below, not on the target.
            .clickable(source, indication = null, role = Role.Button, onClickLabel = label, onClick = onClick)
            .semantics { contentDescription = label }
    ) {
        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .size(KozmosCorner.Button)
                .then(if (shadow != null) Modifier.kozmosShadow(shadow, shape) else Modifier)
                .clip(shape)
                .background(fill)
                .indication(source, LocalIndication.current)
        ) {
            Icon(imageVector = icon, contentDescription = null, tint = ink, modifier = Modifier.size(markSize))
        }
    }
}

/**
 * A close or a Back beside a part's one coloured button, as a place's close:
 * 44, black in the subtle edge, its icon 20 (decisions 303 and 319).
 */
@Composable
internal fun KozmosPlaceIconButton(icon: ImageVector, label: String, onClick: () -> Unit, modifier: Modifier = Modifier) = KozmosPlaceButtons {
    KozmosButton(
        onClick = onClick,
        modifier = modifier.semantics { contentDescription = label },
        variant = KozmosButtonVariant.Outline,
        emotion = KozmosButtonEmotion.Neutral,
        size = KozmosButtonSize.Icon
    ) {
        Icon(imageVector = icon, contentDescription = null, modifier = Modifier.size(20.dp))
    }
}
