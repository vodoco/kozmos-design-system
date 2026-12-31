package com.kozmos.components.icon

import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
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
    Destructive,

    /** Alert's warning ink (GAP-531), which reads on a page and on a dialog's warning tint. */
    Warning
}

/**
 * What every [KozmosIcon] below carries for its parent's layout to read, for a
 * part that sizes the icon it is passed: a route estimate's symbol (decision
 * 315). Nothing, everywhere else.
 */
internal val LocalKozmosIconMark = compositionLocalOf<Modifier> { Modifier }

/**
 * The size a part holds every [KozmosIcon] below at, whatever size it was
 * asked for, as the web's CSS holds an icon: a breadcrumb's separator. None,
 * the icon's own.
 */
internal val LocalKozmosIconHostSize = compositionLocalOf<Dp?> { null }

/**
 * One of Kozmos's own icons, by name: the glyph the web draws under the same
 * name, from the same paths (decision 299). A name Kozmos does not know draws
 * nothing and takes no room, as on the web, and a debuggable app's log says so.
 */
@Composable
fun KozmosIcon(
    name: String = "home-line",
    modifier: Modifier = Modifier,
    size: KozmosIconSize = KozmosIconSize.Md,
    color: KozmosIconColor = KozmosIconColor.Default,
    contentDescription: String? = null
) {
    val glyph = knownIconVector(name) ?: return KozmosLogUnknownIcon(name)
    Icon(
        imageVector = glyph,
        contentDescription = contentDescription,
        tint = resolveIconTint(color),
        modifier = modifier.size(LocalKozmosIconHostSize.current ?: size.dp).then(LocalKozmosIconMark.current)
    )
}

/** What a debuggable app logs for a [name] Kozmos has no icon for, or null for one it has. */
internal fun kozmosUnknownIconWarning(name: String): String? =
    if (knownIconVector(name) != null) null else "KozmosIcon: there is no icon named \"$name\", so nothing is drawn. Storybook's Icon page lists the names."

private val kozmosUnknownIconsLogged = java.util.Collections.synchronizedSet(mutableSetOf<String>())

/** Logs [kozmosUnknownIconWarning] once for each name, only in a debuggable app: a name can come from a product's data. */
@Composable
private fun KozmosLogUnknownIcon(name: String) {
    val context = androidx.compose.ui.platform.LocalContext.current
    androidx.compose.runtime.LaunchedEffect(name) {
        val debuggable = (context.applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0
        val message = kozmosUnknownIconWarning(name) ?: return@LaunchedEffect
        if (debuggable && kozmosUnknownIconsLogged.add(name)) android.util.Log.w("Kozmos", message)
    }
}

/**
 * Kozmos's artwork for [name] as a vector, for a part or a Material one whose
 * `icon` takes an [ImageVector]: `KozmosIconButton(icon =
 * kozmosIconVector("plus"), ...)`. It takes the names and aliases [KozmosIcon]
 * takes. A name Kozmos does not know is an empty vector: it draws nothing.
 */
fun kozmosIconVector(name: String): ImageVector = knownIconVector(name) ?: NoGlyph

private val NoGlyph: ImageVector by lazy { ImageVector.Builder("None", 24.dp, 24.dp, 24f, 24f).build() }

/**
 * The glyph a Kozmos icon name or one of the web registry's aliases draws, or
 * null for a name the registry does not know, for which nothing is drawn.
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
    // React's text-warning-text: the alert role on a surface.
    KozmosIconColor.Warning -> KozmosThemeTokens.semanticsEmotionAlertText
}
