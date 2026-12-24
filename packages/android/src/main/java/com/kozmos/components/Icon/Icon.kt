package com.kozmos.components.icon

import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Info
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosThemeTokens

enum class KozmosIconSize(val dp: Dp) {
    Xs(12.dp),
    Sm(16.dp),
    Md(20.dp),
    Lg(24.dp),
    Xl(32.dp)
}

enum class KozmosIconColor {
    Default,
    Muted,
    Primary,
    Destructive
}

@Composable
fun KozmosIcon(
    name: String = "home-line",
    modifier: Modifier = Modifier,
    size: KozmosIconSize = KozmosIconSize.Md,
    color: KozmosIconColor = KozmosIconColor.Default,
    contentDescription: String? = null
) {
    Icon(
        imageVector = resolveIconVector(name),
        contentDescription = contentDescription,
        tint = resolveIconTint(color),
        modifier = modifier.size(size.dp)
    )
}

/**
 * Kozmos's artwork for [name] as a vector, for a part or a Material one whose
 * `icon` takes an [ImageVector]: `KozmosIconButton(icon =
 * kozmosIconVector("plus"), ...)`. It takes the names and aliases [KozmosIcon]
 * takes, and stands the same glyph in for a name Kozmos does not know.
 */
fun kozmosIconVector(name: String): ImageVector = resolveIconVector(name)

internal fun resolveIconVector(rawName: String): ImageVector = knownIconVector(rawName) ?: Icons.Default.Info

/**
 * The glyph a Kozmos icon name or one of the web registry's aliases draws, or
 * null for a name the registry does not know. [KozmosIcon] stands an info
 * glyph in for an unknown name; a part whose icons are decorative extras
 * beside a label, as the details card's chips are, draws none instead, as the
 * web does.
 *
 * Every glyph is Kozmos's own artwork, the web's (decision 299), generated
 * from packages/icons by scripts/generate-native-icons.mjs; none is mirrored.
 * IconNamesTest holds Compose to the web registry's names and paths.
 */
internal fun knownIconVector(rawName: String): ImageVector? =
    KozmosPointrIcons.named(KozmosIconAliases.resolve(rawName))

/** The colour [color] draws an icon in; internal so the muted contrast test reads it. */
@Composable
internal fun resolveIconTint(color: KozmosIconColor): Color = when (color) {
    KozmosIconColor.Default -> LocalContentColor.current
    KozmosIconColor.Muted -> KozmosThemeTokens.primitivesColorsForeground400
    // An icon on a surface is theme/600, as React's text-primary is (decision 59).
    KozmosIconColor.Primary -> KozmosThemeTokens.primitivesColorsTheme600
    // The danger role, React's text-destructive-text (decision 256): a glyph
    // on a surface, where danger 600 is the fill.
    KozmosIconColor.Destructive -> KozmosThemeTokens.semanticsEmotionDangerText
}
