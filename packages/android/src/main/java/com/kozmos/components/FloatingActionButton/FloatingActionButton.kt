package com.kozmos.components.floatingactionbutton

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.KozmosFillStates
import com.kozmos.components.KozmosFillSurface
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.emotionPrimaryFill
import com.kozmos.components.button.kozmosButtonClick
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.spinner.KozmosSpinner
import com.kozmos.components.spinner.KozmosSpinnerSize
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole

/**
 * React's FloatingActionButton variants that Compose draws: [Default], the
 * theme fill with the theme foreground on it (decision 59), and [Secondary],
 * the neutral fill, the neutral emotion's Primary Buttons tokens with their
 * ink, as React's `secondary` is (decision 61).
 */
enum class KozmosFloatingActionButtonVariant {
    Default,
    Secondary
}

/**
 * React's FloatingActionButton sizes that Compose draws: [Default], 56
 * across, as React's `default` and `icon` are, and [Sm], 48, as React's `sm`
 * is. Both are larger than the 44 touch target.
 */
enum class KozmosFloatingActionButtonSize {
    Default,
    Sm
}

/** The button's side: React's `h-14 w-14` and `h-12 w-12`. */
internal val KozmosFloatingActionButtonSize.side: Dp
    get() = when (this) {
        KozmosFloatingActionButtonSize.Sm -> KozmosDimensions.primitivesLayoutSizing600
        KozmosFloatingActionButtonSize.Default -> KozmosDimensions.primitivesLayoutSizing700
    }

/**
 * The prominent action over a screen: round, as React's and SwiftUI's are.
 *
 * @param icon What it draws, 24 across, as React's `h-6 w-6`: Material's plus
 * by default, or a Kozmos glyph, as [KozmosIconButton][com.kozmos.components.iconbutton.KozmosIconButton]
 * takes one.
 * @param contentDescription What TalkBack calls the button, as React's
 * `aria-label`: "Add place". Null, the default, gives it no name, as
 * IconButton's does; it said "Action", in English, whatever it did (GAP-389).
 * @param variant The theme fill by default; [KozmosFloatingActionButtonVariant.Secondary]
 * is the neutral fill.
 * @param size 56 by default; [KozmosFloatingActionButtonSize.Sm] is 48.
 * @param emotion Decides the fill over the [variant], as Button's does (decision 61, GAP-426).
 * @param isLoading A spinner in the icon's place, and no press. It is busy, not
 * unavailable: it keeps its own colours at full strength.
 * @param loadingLabel What TalkBack says its state is while it loads, after its
 * name, as IconButton's: "Loading" by default.
 */
@Composable
fun KozmosFloatingActionButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: ImageVector = KozmosPointrIcons.Plus,
    // The presses, focus and hover it answers, as Material's own parameter.
    interactionSource: MutableInteractionSource? = null,
    // Last, so a call by position still compiles.
    enabled: Boolean = true,
    // After every parameter it had, so a call by position still compiles.
    contentDescription: String? = null,
    variant: KozmosFloatingActionButtonVariant = KozmosFloatingActionButtonVariant.Default,
    size: KozmosFloatingActionButtonSize = KozmosFloatingActionButtonSize.Default,
    emotion: KozmosButtonEmotion? = null,
    isLoading: Boolean = false,
    loadingLabel: String = "Loading"
) {
    val source = interactionSource ?: remember { MutableInteractionSource() }
    // The theme fill with the theme foreground on it, the same in both
    // themes (decision 59): background/0 turned black on it in the dark. The
    // secondary is the neutral emotion's, as React's is.
    // Material's FloatingActionButton, drawn on Kozmos's own surface: pressed,
    // focused or hovered it is the tokens' own step with no ripple over it,
    // on any Material version, React's ring shows focus, and a quick tap is
    // still drawn pressed. The overlay's shadow, the role nearest Figma's.
    // Round, as React's `rounded-pill` is: Material's 16 corner drew a
    // rounded square.
    KozmosFillSurface(
        onClick = kozmosButtonClick(variant.name.lowercase(), emotion, enabled && !isLoading, onClick),
        // The name is the button's, not its icon's, as IconButton's is.
        modifier = modifier.semantics {
            // `this.`: the parameter of the same name would be taken instead.
            if (contentDescription != null) this.contentDescription = contentDescription
            if (isLoading) stateDescription = loadingLabel
        },
        enabled = enabled && !isLoading,
        busy = enabled && isLoading,
        shape = CircleShape,
        fill = when {
            emotion != null -> emotionPrimaryFill(emotion)
            variant == KozmosFloatingActionButtonVariant.Secondary -> KozmosFillStates.neutral
            else -> KozmosFillStates.themed
        },
        interactionSource = source,
        shadow = KozmosShadowRole.Overlay,
        tonalElevation = 6.dp
    ) {
        ProvideTextStyle(MaterialTheme.typography.labelLarge) {
            Box(
                modifier = Modifier.defaultMinSize(minWidth = size.side, minHeight = size.side),
                contentAlignment = Alignment.Center
            ) {
                if (isLoading) {
                    // 16, as in every control.
                    KozmosSpinner(Modifier.clearAndSetSemantics {}, size = KozmosSpinnerSize.Sm, color = LocalContentColor.current)
                } else {
                    Icon(icon, contentDescription = null, modifier = Modifier.size(24.dp))
                }
            }
        }
    }
}
