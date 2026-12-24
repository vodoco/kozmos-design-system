package com.kozmos.components.text

import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosTypography
import com.kozmos.tokens.kozmosTightLine

/**
 * Which step of the type ramp a piece of text sits on: the steps of SwiftUI's
 * `KozmosTextStyle`, so a caller names a step rather than reaching past the
 * component for a font.
 *
 * Each is the Material role on Kozmos's step for it, so a screen's text
 * matches the parts beside it and the same step on the web and iPhone
 * (decision 300): title2 is 24 on 32, title3 20 on 28, MapInfoPanel's and
 * ArrivalPanel's title, headline and body 16 on 24, subheadline 14 on 20, the
 * descriptions of Toast, Card and Alert, footnote 13 on 16, caption 12 on 16,
 * Tag's, and caption2 11 on 14, BottomNavigation's labels. They scale with
 * the reader's font size, as Material's roles do.
 */
enum class KozmosTextStyle {
    /**
     * The one display size, 48sp bold on 54sp lines (decision 203), for a
     * marketing-style headline such as a sign-in hero; above every heading
     * level. Kozmos's own style, not a Material role: KozmosTypography.display.
     */
    Display,
    Title2,
    Title3,
    Headline,
    Body,
    Subheadline,
    Footnote,
    Caption,
    Caption2;

    internal val textStyle: TextStyle
        @Composable
        @ReadOnlyComposable
        get() = when (this) {
            Display -> KozmosTypography.display
            Title2 -> MaterialTheme.typography.headlineSmall
            Title3 -> MaterialTheme.typography.titleLarge
            Headline -> MaterialTheme.typography.titleMedium
            Body -> MaterialTheme.typography.bodyLarge
            Subheadline -> MaterialTheme.typography.bodyMedium
            Footnote -> MaterialTheme.typography.bodySmall.copy(fontSize = 13.sp, lineHeight = 16.sp)
            Caption -> MaterialTheme.typography.bodySmall
            Caption2 -> MaterialTheme.typography.labelSmall
        }
}

/**
 * What text is doing, rather than what colour it is: SwiftUI's
 * `KozmosTextTone`, step for step. React's Heading and Text `color` maps to
 * it as SwiftUI's does: muted is muted, primary [Brand], destructive
 * [Danger] and white [OnEmphasis] (decision 269). KozmosHeading takes it.
 */
enum class KozmosTextTone {
    /** Ordinary reading text: the default ink, [KozmosInk.Default], foreground/0 (decision 284). */
    Default,

    /**
     * Supporting text: foreground/400, and on a glass surface the foreground
     * colour, so it reads over any map (decision 48).
     */
    Muted,

    /** The brand colour, for emphasis: theme 600 (decision 59). */
    Brand,
    Success,
    Warning,
    Danger,

    /** On a filled brand surface: the theme fill's foreground, white. */
    OnEmphasis,

    /** On a filled danger surface: background/0, as SwiftUI's onDanger. */
    OnDanger;

    internal val color: Color
        @Composable
        get() = when (this) {
            Default -> KozmosInk.Default
            Muted -> kozmosMutedForeground()
            Brand -> KozmosThemeTokens.primitivesColorsTheme600
            // The emotions' text roles, as React's `color="destructive"` is
            // (decision 250).
            Success -> KozmosThemeTokens.semanticsEmotionSuccessText
            Warning -> KozmosThemeTokens.semanticsEmotionAlertText
            Danger -> KozmosThemeTokens.semanticsEmotionDangerText
            OnEmphasis -> KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
            OnDanger -> KozmosThemeTokens.primitivesColorsBackground0
        }
}

@Composable
fun KozmosText(
    text: String,
    modifier: Modifier = Modifier,
    // The step on the type ramp, as SwiftUI's style. Left out, the words draw
    // in the text style around them, as they always did: body text on a
    // page, under KozmosMaterialTheme. Last, so a call by position still
    // compiles.
    style: KozmosTextStyle? = null,
    // React's `weight` (decision 269): FontWeight.Normal, Medium, SemiBold or
    // Bold, as SwiftUI's `weight`. Left out, the style's own weight.
    weight: FontWeight? = null
) {
    Text(
        text = text,
        // The display step's 54 line is shorter than its font's own.
        modifier = if (style == KozmosTextStyle.Display) {
            modifier.kozmosTightLine(KozmosTypography.display.fontSize, KozmosTypography.display.lineHeight)
        } else {
            modifier
        },
        // The default ink, foreground/0, as React's Text draws its default
        // (`.kozmos-text-default`) and SwiftUI's `.default` tone (decision
        // 284). It drew in the content colour around it, which outside a
        // Surface is Compose's black, in dark too.
        color = KozmosTextTone.Default.color,
        style = style?.textStyle ?: LocalTextStyle.current,
        fontWeight = weight
    )
}
