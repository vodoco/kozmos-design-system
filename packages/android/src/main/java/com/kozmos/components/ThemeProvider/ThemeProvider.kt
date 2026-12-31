package com.kozmos.components.themeprovider

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.text.selection.LocalTextSelectionColors
import androidx.compose.foundation.text.selection.TextSelectionColors
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.LocalKozmosGlassIsWhole
import com.kozmos.tokens.KozmosThemeTokenSets
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosTypography
import com.kozmos.tokens.LocalKozmosThemeTokenSets
import com.kozmos.tokens.LocalKozmosUseDarkTokens

/** The theme a provider draws in: one of the two, or the phone's own. */
enum class KozmosThemeMode {
    LIGHT, DARK, SYSTEM
}

/**
 * What a [KozmosThemeProvider] sets for every part inside it, beside its
 * theme: React's `DesignConfig`, as much of it as a phone's parts read.
 *
 * [glassEnabled] false, or [reduceTransparency] true, draws a glass surface
 * whole: nothing shows through it, and it keeps its edge. [reduceMotion] keeps
 * the parts still, as they are when the phone's own animations are off. It
 * adds to the phone's setting and never turns that off. What Material moves
 * itself, a press's ripple, a bottom sheet and a drawer that takes a
 * `DrawerState`, follows the phone's setting alone: Compose takes that speed
 * from the window.
 */
data class KozmosDesignConfig(
    val glassEnabled: Boolean = true,
    val reduceMotion: Boolean = false,
    val reduceTransparency: Boolean = false
)

/**
 * The theme and the configuration of the [KozmosThemeProvider] round a part,
 * from [LocalThemeManager]: what they are, and how what is inside changes them.
 *
 * Where the app holds one, passing `theme` or `config`, setting it here only
 * asks: the provider's `onThemeChange` or `onConfigChange` is told, and what
 * is drawn changes once the app passes the new one.
 */
class KozmosThemeManager internal constructor(
    initialMode: KozmosThemeMode,
    initialConfig: KozmosDesignConfig
) {
    constructor(initialMode: KozmosThemeMode = KozmosThemeMode.SYSTEM) : this(initialMode, KozmosDesignConfig())

    /** What this provider holds, while the app does not. */
    internal var ownMode by mutableStateOf(initialMode)
    internal var ownConfig by mutableStateOf(initialConfig)

    /** What the app holds, null where it leaves it to the provider. */
    internal var heldMode by mutableStateOf<KozmosThemeMode?>(null)
    internal var heldConfig by mutableStateOf<KozmosDesignConfig?>(null)

    /** The provider round this one, where this one was given no configuration of its own. */
    internal var configFrom by mutableStateOf<KozmosThemeManager?>(null)

    /** Told of each change asked for from inside, once it is made or, held by the app, in its place. */
    internal var onModeAsked: (KozmosThemeMode) -> Unit = {}
    internal var onConfigAsked: (KozmosDesignConfig) -> Unit = {}

    var mode: KozmosThemeMode
        get() = heldMode ?: ownMode
        set(value) {
            if (value == mode) return
            if (heldMode == null) ownMode = value
            onModeAsked(value)
        }

    /** The configuration: `config = config.copy(reduceMotion = true)` changes one setting of it. */
    var config: KozmosDesignConfig
        get() = configFrom?.config ?: heldConfig ?: ownConfig
        set(value) {
            val from = configFrom
            if (from != null) {
                from.config = value
                return
            }
            if (value == config) return
            if (heldConfig == null) ownConfig = value
            onConfigAsked(value)
        }

    fun setThemeMode(newMode: KozmosThemeMode) {
        mode = newMode
    }
}

val LocalThemeManager = compositionLocalOf<KozmosThemeManager> {
    error("No KozmosThemeManager provided")
}

/** The theme manager round this point, where there is one: a provider inside another looks for its configuration there. */
private val LocalKozmosProviderAround = staticCompositionLocalOf<KozmosThemeManager?> { null }

/** Kozmos's theme, following the phone's until something inside changes it. Nothing is remembered. */
@Composable
fun KozmosThemeProvider(
    content: @Composable () -> Unit
) = KozmosThemeProvider(theme = null, content = content)

/**
 * Kozmos's theme and what every part inside it shares, held by the provider,
 * remembered under a key of the app's, or held by the app.
 *
 * - [theme] is the theme, held by the app: light, dark or the phone's. What is
 *   inside can then only ask for another. Null, the provider holds it, and
 *   starts from the phone's.
 * - [onThemeChange] is told the theme something inside asks for
 *   (`LocalThemeManager.current.setThemeMode`), when it is another.
 * - [storageKey] remembers the theme chosen inside, as "light", "dark" or
 *   "system" under this key in the app's own preferences, the file
 *   `PreferenceManager.getDefaultSharedPreferences` opens. It is read before
 *   the first frame, and providers with one key follow each other. Not read
 *   while the app holds [theme].
 * - [tokens] are the app's own colours for the palette's, for each theme: a
 *   brand's theme 500 is then every prominent fill. Kozmos's sizes, corners and
 *   type stay its own.
 * - [initialConfig] is the [KozmosDesignConfig] the provider starts from, and
 *   [config] one held by the app, with [onConfigChange] told what something
 *   inside asks for (`LocalThemeManager.current.config`).
 * - [persistKey] remembers the configuration, each setting under this key and
 *   its name. What was kept stands over [initialConfig]. Not read while the
 *   app holds [config].
 *
 * A provider inside another has a theme of its own, and its [tokens] over
 * those round it. Given nothing for the configuration, it takes the one round
 * it, and motion that is reduced round it stays so whatever it says. Keep the
 * keys, and whether the app holds a thing, as they are while the provider is
 * shown.
 */
@Composable
fun KozmosThemeProvider(
    theme: KozmosThemeMode? = null,
    onThemeChange: ((KozmosThemeMode) -> Unit)? = null,
    storageKey: String? = null,
    tokens: KozmosThemeTokenSets? = null,
    initialConfig: KozmosDesignConfig? = null,
    config: KozmosDesignConfig? = null,
    onConfigChange: ((KozmosDesignConfig) -> Unit)? = null,
    persistKey: String? = null,
    content: @Composable () -> Unit
) {
    val around = LocalKozmosProviderAround.current
    val keepsMode = storageKey?.takeIf { theme == null }
    val keepsConfig = persistKey?.takeIf { config == null }
    val kept = if (keepsMode != null || keepsConfig != null) {
        val context = LocalContext.current
        remember(context, keepsMode, keepsConfig) { KozmosKeptTheme(context, keepsMode, keepsConfig) }
    } else {
        null
    }
    val currentOnThemeChange by rememberUpdatedState(onThemeChange)
    val currentOnConfigChange by rememberUpdatedState(onConfigChange)
    val themeManager = remember(kept) {
        val seed = initialConfig ?: KozmosDesignConfig()
        KozmosThemeManager(kept?.mode() ?: KozmosThemeMode.SYSTEM, kept?.config(seed) ?: seed).apply {
            onModeAsked = {
                kept?.keep(it)
                currentOnThemeChange?.invoke(it)
            }
            onConfigAsked = {
                kept?.keep(it)
                currentOnConfigChange?.invoke(it)
            }
        }
    }
    // As rememberUpdatedState holds a parameter: read by this same composition.
    themeManager.heldMode = theme
    themeManager.heldConfig = config
    val ownsConfig = initialConfig != null || config != null || onConfigChange != null || persistKey != null
    themeManager.configFrom = around.takeUnless { ownsConfig }
    if (kept != null) {
        DisposableEffect(kept, themeManager) {
            val stop = kept.follow {
                kept.mode()?.let { themeManager.ownMode = it }
                themeManager.ownConfig = kept.config(themeManager.ownConfig)
            }
            onDispose(stop)
        }
    }

    val isSystemDark = isSystemInDarkTheme()
    val useDarkTheme = when (themeManager.mode) {
        KozmosThemeMode.SYSTEM -> isSystemDark
        KozmosThemeMode.LIGHT -> false
        KozmosThemeMode.DARK -> true
    }
    val settings = themeManager.config
    val tokensAround = LocalKozmosThemeTokenSets.current
    val tokenSets = remember(tokens, tokensAround) { tokens?.over(tokensAround) ?: tokensAround }

    CompositionLocalProvider(
        LocalThemeManager provides themeManager,
        LocalKozmosProviderAround provides themeManager,
        LocalKozmosUseDarkTokens provides useDarkTheme,
        LocalKozmosThemeTokenSets provides tokenSets,
        LocalKozmosAnimatorScale provides if (settings.reduceMotion) 0f else LocalKozmosAnimatorScale.current,
        LocalKozmosGlassIsWhole provides (!settings.glassEnabled || settings.reduceTransparency)
    ) {
        KozmosMaterialTheme(
            // The theme carried colours only, so the font family was whatever
            // Material defaulted to. It is the same font today; the difference
            // is that it is now a decision with an address.
            typography = KozmosTypography.typography(),
            content = content
        )
    }
}

/**
 * Material's theme in Kozmos's colours, for the theme the composition reads
 * (`LocalKozmosUseDarkTokens`, else the system's): `KozmosThemeProvider` draws
 * its content in it, and a test that draws a part in one theme draws it in
 * this, so it draws what an app does.
 *
 * Whatever a component leaves to Material reads these roles: a field's focus
 * border, label and cursor, a menu's, sheet's or drawer's surface, a label's
 * ink, a divider. The stock `lightColorScheme()` and `darkColorScheme()` drew
 * Material's baseline there, purple and purple-tinted greys (owner ruling,
 * 2026-10-07).
 *
 * Selected text is highlighted in theme 600 at 40% with theme 600 handles, as
 * Material derives them from `primary`, but said here rather than left to
 * that derivation. The default ink, foreground/0, on the highlight over the
 * page reads 10.74:1 in light (on `#9FB9F6`) and 11.85:1 in dark (on
 * `#233661`); foreground/100 read 9.01:1 and 9.52:1.
 *
 * Words and icons that name no colour take the default ink too (decision
 * 284). Material sets a content colour in its `Surface`, not in its theme, so
 * outside one they drew in Compose's own default, black, on a dark page as
 * well. A host that set a colour of its own keeps it, round this theme as
 * inside it.
 */
@Composable
internal fun KozmosMaterialTheme(
    typography: Typography = KozmosTypography.typography(),
    content: @Composable () -> Unit
) {
    val handle = KozmosThemeTokens.primitivesColorsTheme600
    val selection = remember(handle) {
        TextSelectionColors(handleColor = handle, backgroundColor = handle.copy(alpha = 0.4f))
    }
    // What no host chose is Compose's own default, or what a Kozmos theme
    // round this one gave.
    val own = KozmosInk.Default
    val around = LocalContentColor.current
    val ink = if (around == LocalKozmosThemeInk.current) own else around
    MaterialTheme(colorScheme = kozmosColorScheme(), typography = typography) {
        CompositionLocalProvider(
            LocalTextSelectionColors provides selection,
            LocalContentColor provides ink,
            LocalKozmosThemeInk provides own,
            content = content
        )
    }
}

/** The ink the Kozmos theme round this point gives; outside one, Compose's own default content colour. */
private val LocalKozmosThemeInk = compositionLocalOf { Color.Black }

/**
 * Every Material 3 colour role as a Kozmos token, as React's Tailwind roles
 * name them where it has one (`primary`, `background`, `foreground`, `muted`,
 * `border`, `input`, `destructive`), and from the theme ramp where Material
 * has a role React does not. Each pair reads at 4.5:1 or more in both themes;
 * the lowest is `onSurfaceVariant` on `surfaceVariant` in dark, 4.81:1.
 *
 * - `primary` is theme 600, the theme as text, an edge or a ring on a
 *   surface (React's `primary` and `ring`); `onPrimary` is React's
 *   `primary-foreground`, white in light and black in dark. Theme 500, the
 *   fill (decision 59), stays the parts' own: no Material role carries it.
 * - `secondary` and `tertiary` are theme 700 and 800 with the same
 *   foreground, and the containers theme 100 and 200 under 900 and 1000:
 *   the theme ramp throughout, so no Material role is purple. The ramp turns
 *   over with the theme, so each is the same step in dark.
 * - `inverseSurface` is the inverse surface token, which the inverse Tooltip
 *   draws too, and `inversePrimary` theme 300, the other theme's 700: the
 *   theme as it reads there. Theme 400, the other's 600, reads 3.83:1.
 * - `surface` and `background` are background/0, and `surfaceTint` is the
 *   surface itself, so a lifted surface (a menu, a sheet, a drawer) is never
 *   tinted; `surfaceVariant` is surface/200. `onSurface` and `onBackground`
 *   are [KozmosInk.Default], foreground/0, the ink Kozmos's text and glyphs
 *   use (decision 284), so Material's own defaults inside Kozmos draw it;
 *   `onSurfaceVariant` is React's `muted-foreground`, foreground/400.
 * - `outline` is the input border (React's `input`), `outlineVariant` the
 *   subtle border (React's `border`).
 * - `error` and `onError` are React's `destructive` and its foreground;
 *   `errorContainer` and `onErrorContainer` the danger emotion's surface
 *   and its ink.
 * - `scrim` is Kozmos's scrim; Material's sheets and drawers replace its
 *   alpha with their own 32%.
 *
 * Built over the stock scheme for the theme, so a role a later Material adds
 * starts in the right theme; map it here when Material is upgraded.
 */
@Composable
@ReadOnlyComposable
internal fun kozmosColorScheme(): ColorScheme {
    val stock = if (KozmosThemeTokens.isDark) darkColorScheme() else lightColorScheme()
    return stock.copy(
        primary = KozmosThemeTokens.primitivesColorsTheme600,
        onPrimary = KozmosThemeTokens.primitivesColorsForeground1000,
        primaryContainer = KozmosThemeTokens.semanticsEmotionThemedSurface,
        onPrimaryContainer = KozmosThemeTokens.semanticsEmotionThemedOnsurface,
        inversePrimary = KozmosThemeTokens.primitivesColorsTheme300,
        secondary = KozmosThemeTokens.primitivesColorsTheme700,
        onSecondary = KozmosThemeTokens.primitivesColorsForeground1000,
        secondaryContainer = KozmosThemeTokens.primitivesColorsTheme100,
        onSecondaryContainer = KozmosThemeTokens.primitivesColorsTheme900,
        tertiary = KozmosThemeTokens.primitivesColorsTheme800,
        onTertiary = KozmosThemeTokens.primitivesColorsForeground1000,
        tertiaryContainer = KozmosThemeTokens.primitivesColorsTheme200,
        onTertiaryContainer = KozmosThemeTokens.primitivesColorsTheme1000,
        background = KozmosThemeTokens.primitivesColorsBackground0,
        onBackground = KozmosInk.Default,
        surface = KozmosThemeTokens.primitivesColorsBackground0,
        onSurface = KozmosInk.Default,
        surfaceVariant = KozmosThemeTokens.semanticsSurface200,
        onSurfaceVariant = KozmosThemeTokens.primitivesColorsForeground400,
        surfaceTint = KozmosThemeTokens.primitivesColorsBackground0,
        inverseSurface = KozmosThemeTokens.semanticsInverseSurface,
        inverseOnSurface = KozmosThemeTokens.primitivesColorsBackground0,
        error = KozmosThemeTokens.primitivesColorsEmotionalDanger600,
        onError = KozmosThemeTokens.primitivesColorsForeground1000,
        errorContainer = KozmosThemeTokens.semanticsEmotionDangerSurface,
        onErrorContainer = KozmosThemeTokens.semanticsEmotionDangerOnsurface,
        outline = KozmosThemeTokens.semanticsBorderInput,
        outlineVariant = KozmosThemeTokens.semanticsBorderSubtle,
        scrim = KozmosThemeTokens.semanticsOverlayScrim
    )
}
