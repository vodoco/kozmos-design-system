package com.kozmos.components.tag

import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.PlatformTextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosEmotion
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.components.icon.KozmosPointrIcons

enum class KozmosTagVariant {
    Default,
    Secondary,
    Destructive,
    Outline
}

@Composable
fun KozmosTag(
    text: String,
    variant: KozmosTagVariant = KozmosTagVariant.Default,
    /**
     * Unset and the variant draws as it always has; set and the emotion
     * decides the colour, whatever the variant.
     */
    emotion: KozmosEmotion? = null,
    onRemove: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
    /**
     * The remove button's spoken name. English by default, as React's is; a
     * product that translates passes its own.
     */
    removeLabel: String = "Remove"
) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)
    val emotionSurface = emotion?.surface
    val emotionOnSurface = emotion?.onSurface
    val emotionText = emotion?.text
    // Default is the theme fill with the theme foreground on it, the same in
    // both themes (decision 59): background/0 turned its words black on it in
    // the dark. The rest are React's recipe (`packages/react/src/recipes/tag.ts`),
    // read through to the token: secondary `bg-secondary`, background/200,
    // under foreground/0; destructive `bg-destructive`, the danger fill,
    // danger 600, under foreground/1000 (decision 256; it was Data.Red, a
    // chart colour); outline no fill under foreground/0. Secondary's and
    // outline's words were foreground/900, 1.00:1 on the secondary fill and
    // 1.27:1 on white (the status-colour audit of 13 Dec).
    val backgroundColor = when (variant) {
        KozmosTagVariant.Default -> KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
        KozmosTagVariant.Secondary -> KozmosThemeTokens.primitivesColorsBackground200
        KozmosTagVariant.Destructive -> KozmosThemeTokens.primitivesColorsEmotionalDanger600
        KozmosTagVariant.Outline -> Color.Transparent
    }
    val foregroundColor = when (variant) {
        KozmosTagVariant.Default -> KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        KozmosTagVariant.Destructive -> KozmosThemeTokens.primitivesColorsForeground1000
        KozmosTagVariant.Secondary,
        KozmosTagVariant.Outline -> KozmosInk.Default
    }
    val resolvedBackground = when {
        emotion == null -> backgroundColor
        variant == KozmosTagVariant.Outline -> Color.Transparent
        else -> emotionSurface!!
    }
    val resolvedForeground = when {
        emotion == null -> foregroundColor
        variant == KozmosTagVariant.Outline -> emotionText!!
        else -> emotionOnSurface!!
    }
    // An outline's edge is the container edge, React's bare `border`
    // (`--semantics-border-subtle`), or the emotion's text colour.
    val borderedModifier = if (variant == KozmosTagVariant.Outline) {
        Modifier.border(
            width = 1.dp,
            color = emotionText ?: KozmosThemeTokens.semanticsBorderSubtle,
            shape = shape
        )
    } else {
        Modifier
    }

    Row(
        modifier = modifier
            .background(resolvedBackground, shape)
            .then(borderedModifier)
            // 24 tall, removable or not, as every platform and Figma draw
            // it (decision 239), whatever line height the text arrives with.
            .heightIn(min = KozmosDimensions.primitivesLayoutSizing300)
            // A remove at the end sits concentric with the Tag's round end
            // (decision 238): as far from the end as from the top and
            // bottom, the vertical padding.
            .padding(
                start = KozmosDimensions.primitivesLayoutSpacing100,
                end = if (onRemove != null) KozmosDimensions.primitivesLayoutSpacing50 else KozmosDimensions.primitivesLayoutSpacing100,
                top = KozmosDimensions.primitivesLayoutSpacing50,
                bottom = KozmosDimensions.primitivesLayoutSpacing50
            ),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = text,
            color = resolvedForeground,
            fontSize = 12.sp,
            // The web's 16 line (text-xs), and no font padding round it:
            // left to the font, the line came out a third of a point over 16,
            // and the Tag 24.33 tall (decision 239).
            lineHeight = 16.sp,
            fontWeight = FontWeight.SemiBold,
            style = LocalTextStyle.current.copy(
                platformStyle = PlatformTextStyle(includeFontPadding = false),
                lineHeightStyle = LineHeightStyle(
                    alignment = LineHeightStyle.Alignment.Center,
                    trim = LineHeightStyle.Trim.None
                )
            )
        )
        if (onRemove != null) {
            // A button TalkBack names in the product's words; it was a
            // fixed "Remove" read as an image. Drawn 16, its target is
            // Compose's minimum touch target, 48 for a finger, without the
            // Tag growing (KozmosTagRemoveTest). Pointr's x-close at 12 in
            // the 16 disc, as the web's (decision 253).
            Icon(
                imageVector = KozmosPointrIcons.XClose,
                contentDescription = removeLabel,
                // The Tag's own ink, the emotion's when it has one, as its
                // words are (KozmosTagRemovePixelsTest).
                tint = resolvedForeground,
                modifier = Modifier
                    .padding(start = KozmosDimensions.primitivesLayoutSpacing50)
                    .size(KozmosDimensions.primitivesLayoutSizing200)
                    .clip(CircleShape)
                    .clickable(role = Role.Button) { onRemove() }
                    .padding(KozmosDimensions.primitivesLayoutSpacing25)
            )
        }
    }
}
