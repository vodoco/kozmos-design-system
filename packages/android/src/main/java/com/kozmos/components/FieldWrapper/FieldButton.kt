package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.HoverInteraction
import androidx.compose.foundation.interaction.Interaction
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.filterNot

/** Decision 164: what a field-end button draws is 4 in from its edges, with the control radius less 4. */
internal val KozmosFieldActionInset = 4.dp

/** As tall as the field, which the button is. */
private val FieldHeight = 44.dp

/**
 * A button at a field's end: its glyph in the middle of a square as wide as
 * the field is tall, 44, and pressed in Material's 48 round it. Round, so that
 * what stands over the field keeps its own press.
 */
internal fun Modifier.kozmosFieldButton(): Modifier = size(FieldHeight).wrapContentSize(unbounded = true).size(48.dp).clip(CircleShape)

/**
 * An icon that is a button at a field's end, the web's `.kozmos-field-action`:
 * a clear, a reveal, what opens the list. It lies over the field's edge, so it
 * fills nothing of its own and draws under a pointer, or pressed, inside
 * itself ([KozmosFieldButtonFill]); hovered, its icon is in the ink of the
 * field's words. [modifier] sizes it: the field's height, or
 * [kozmosFieldButton]'s. [onGrey] is a read-only field's ([kozmosFieldButtonHover]).
 */
@Composable
internal fun KozmosFieldButton(
    icon: ImageVector,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier.size(FieldHeight),
    enabled: Boolean = true,
    turned: Float = 0f,
    onGrey: Boolean = false
) {
    val source = remember { MutableInteractionSource() }
    val hovered = source.collectIsHoveredAsState().value && enabled
    Box(
        modifier
            .clickable(source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center
    ) {
        KozmosFieldButtonFill(source, if (hovered) kozmosFieldButtonHover(onGrey) else Color.Transparent)
        KozmosFieldButtonIcon(icon, enabled, hovered, Modifier.rotate(turned))
    }
}

/**
 * What a field-end button fills under a pointer. In light that grey is the one
 * a read-only field is filled with, so there ([onGrey]) it is the next, which
 * dark's already is (GAP-635).
 */
@Composable
internal fun kozmosFieldButtonHover(onGrey: Boolean): Color =
    if (onGrey) KozmosThemeTokens.primitivesColorsBackground200 else KozmosThemeTokens.semanticsHoverFill

/** A field-end button's icon: 16, foreground/400, the words' ink under a pointer, the one disabled grey. */
@Composable
internal fun KozmosFieldButtonIcon(icon: ImageVector, enabled: Boolean, hovered: Boolean, modifier: Modifier = Modifier) = Icon(
    imageVector = icon,
    contentDescription = null,
    tint = when {
        !enabled -> KozmosDisabled.Ink
        hovered -> KozmosInk.Default
        else -> KozmosThemeTokens.primitivesColorsForeground400
    },
    modifier = modifier.size(16.dp)
)

/**
 * What a field-end button fills (decision 164, GAP-227): a square 4 in from
 * the field's edge, its corners the field's less 4, so the edge stays whole.
 * [fill] is its colour now, the hover's or a toggle's that is on; a press is
 * drawn in the same shape.
 */
@Composable
internal fun BoxScope.KozmosFieldButtonFill(source: InteractionSource, fill: Color) {
    val shape = RoundedCornerShape((KozmosDimensions.semanticsRadiusControl - KozmosFieldActionInset).coerceAtLeast(0.dp))
    // A pointer over it is `fill`'s to draw, not the press's as well.
    val presses = remember(source) {
        object : InteractionSource {
            override val interactions: Flow<Interaction> = source.interactions.filterNot { it is HoverInteraction }
        }
    }
    Box(
        Modifier
            .align(Alignment.Center)
            .size(FieldHeight - KozmosFieldActionInset * 2)
            .clip(shape)
            .background(fill)
            .indication(presses, LocalIndication.current)
    )
}
