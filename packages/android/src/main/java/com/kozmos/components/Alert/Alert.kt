package com.kozmos.components.alert

import androidx.compose.ui.unit.sp
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.takeOrElse
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosThemeTokens
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.tokens.kozmosTextStyle
import com.kozmos.tokens.kozmosTightLine

enum class KozmosAlertStatus {
    Default, Info, Success, Warning, Error
}

@Composable
fun KozmosAlert(
    modifier: Modifier = Modifier,
    status: KozmosAlertStatus = KozmosAlertStatus.Default,
    content: @Composable androidx.compose.foundation.layout.RowScope.() -> Unit
) {
    val borderColor = alertBorderColor(status)
    // One line of words with no title is centred on the icon; a title and
    // its description, or a longer description, stay at the top. The words
    // sat at the top of the icon's 24, so a title-less description had 16
    // above it and 21 below (GAP-269).
    val iconLine = with(LocalDensity.current) { KozmosDimensions.primitivesLayoutSpacing300.roundToPx() }
    val alignment = remember(iconLine) { centredWithinLine(iconLine) }

    // The icon, title and description inside take the alert's status, as
    // React's inherit its colour and Figma binds them to it.
    CompositionLocalProvider(LocalKozmosAlertStatus provides status) {
        Row(
            modifier = modifier
                .fillMaxWidth()
                // A container's corner, 20, as React's rounded-container (decision 156).
                // The surface for the default alert, as React's
                // `bg-background`; none for a status, as React's status
                // variants have none (decision 256).
                .background(alertBackgroundColor(status), RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer))
                .border(1.dp, borderColor, RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer))
                .padding(KozmosDimensions.primitivesLayoutSpacing200),
            verticalAlignment = alignment
        ) {
            content()
        }
    }
}

/**
 * A child with less than half of [line] to spare beside the row's tallest is
 * centred; one with more is at the top, as [Alignment.Top]. A Row hands its
 * alignment only the room a child has to spare (`align(0, room)`), never the
 * row's height. So a line of words beside the 24 icon (4 to spare) is centred
 * on it, and so is the icon beside a line of larger words; the icon beside a
 * title and its description, or beside a longer description (14 or more to
 * spare), stays at the top, as before.
 */
internal fun centredWithinLine(line: Int) = Alignment.Vertical { size, space ->
    val room = space - size
    if (room * 2 < line) room / 2 else 0
}

/** The status of the alert a part is in: [KozmosAlertStatus.Default] outside one. */
internal val LocalKozmosAlertStatus = staticCompositionLocalOf { KozmosAlertStatus.Default }

/**
 * [status] null, the default, draws the glyph and colour of the alert the
 * icon is in. It drew the default's info glyph in foreground/0 unless given
 * the alert's status again, until 2026-10-20.
 */
@Composable
fun KozmosAlertIcon(
    status: KozmosAlertStatus? = null,
    modifier: Modifier = Modifier,
    customIcon: ImageVector? = null
) {
    val status = status ?: LocalKozmosAlertStatus.current
    val icon = when (status) {
        KozmosAlertStatus.Default -> KozmosPointrIcons.InfoCircle
        KozmosAlertStatus.Info -> KozmosPointrIcons.InfoCircle
        KozmosAlertStatus.Success -> KozmosPointrIcons.CheckCircle
        KozmosAlertStatus.Warning -> KozmosPointrIcons.AlertTriangle
        KozmosAlertStatus.Error -> KozmosPointrIcons.AlertCircle
    }
    Icon(
        imageVector = customIcon ?: icon,
        contentDescription = null,
        tint = alertForegroundColor(status),
        modifier = modifier.padding(end = KozmosDimensions.primitivesLayoutSpacing150)
    )
}

@Composable
fun KozmosAlertContent(
    modifier: Modifier = Modifier,
    content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit
) {
    Column(modifier = modifier) {
        content()
    }
}

/**
 * [color] unspecified, the default, is the colour of the alert the title is
 * in, as Figma draws it: foreground/0 in a default alert. It was
 * foreground/100 in every alert until 2026-10-20.
 *
 * [level], React's AlertTitle `level`: null, the default, is React's `none`,
 * a paragraph, as an alert in a list or a toast is not a region of the
 * page; any level makes the title a heading to TalkBack (decision 270).
 * Compose's heading has no rank, so every level reads alike (decision 263).
 */
@Composable
fun KozmosAlertTitle(
    title: String,
    modifier: Modifier = Modifier,
    color: Color = Color.Unspecified,
    // Last, so a call by position still compiles.
    level: KozmosHeadingLevel? = null
) {
    Text(
        text = title,
        // As tall as it is large, React's `leading-none`.
        style = kozmosTextStyle(16.sp, line = 16.sp, weight = FontWeight.Medium),
        color = color.takeOrElse { alertForegroundColor(LocalKozmosAlertStatus.current) },
        modifier = (if (level != null) modifier.semantics { heading() } else modifier)
            // React's 4 under the title, which the 24 line held before.
            .padding(bottom = KozmosDimensions.primitivesLayoutSpacing50)
            .kozmosTightLine(16.sp)
    )
}

/**
 * [color] unspecified, the default, is the colour of the alert the
 * description is in, as Figma draws it and React's inherits it:
 * foreground/0 in a default alert. It was foreground/500 in every alert
 * until 2026-10-20.
 */
@Composable
fun KozmosAlertDescription(
    description: String,
    modifier: Modifier = Modifier,
    color: Color = Color.Unspecified
) {
    Text(
        text = description,
        style = MaterialTheme.typography.bodyMedium,
        color = color.takeOrElse { alertForegroundColor(LocalKozmosAlertStatus.current) },
        modifier = modifier
    )
}

/**
 * The words and the icon. Success, warning and error are their emotions' Text
 * roles, as React's are: success and alert 900 in light, and in dark success
 * 600 and alert 500, a green and an amber (decision 250), where 900 read
 * near-white; danger 700 in both, where it was 600. Info is the informative
 * text role, React's `text-info-text` (decision 256): it was theme 600.
 */
@Composable
@ReadOnlyComposable
internal fun alertForegroundColor(status: KozmosAlertStatus): Color = when (status) {
    KozmosAlertStatus.Default -> KozmosInk.Default
    KozmosAlertStatus.Info -> KozmosThemeTokens.semanticsEmotionInformativeText
    KozmosAlertStatus.Success -> KozmosThemeTokens.semanticsEmotionSuccessText
    KozmosAlertStatus.Warning -> KozmosThemeTokens.semanticsEmotionAlertText
    KozmosAlertStatus.Error -> KozmosThemeTokens.semanticsEmotionDangerText
}

/**
 * The edge. A status's is its emotion's fill step at 50 %, as React's
 * `border-info/50`, `border-success/50`, `border-warning/50` and
 * `border-destructive/50` are (decisions 230 and 256): info 700, success 800,
 * alert 800 and danger 600. It was the words' colour at full strength.
 */
@Composable
@ReadOnlyComposable
private fun alertBorderColor(status: KozmosAlertStatus): Color = when (status) {
    KozmosAlertStatus.Default -> KozmosThemeTokens.primitivesColorsForeground500
    KozmosAlertStatus.Info -> KozmosThemeTokens.primitivesColorsEmotionalInfo700.copy(alpha = 0.5f)
    KozmosAlertStatus.Success -> KozmosThemeTokens.primitivesColorsEmotionalSuccess800.copy(alpha = 0.5f)
    KozmosAlertStatus.Warning -> KozmosThemeTokens.primitivesColorsEmotionalAlert800.copy(alpha = 0.5f)
    KozmosAlertStatus.Error -> KozmosThemeTokens.primitivesColorsEmotionalDanger600.copy(alpha = 0.5f)
}

/** The surface for the default alert; none for a status (decision 256). */
@Composable
@ReadOnlyComposable
private fun alertBackgroundColor(status: KozmosAlertStatus): Color = when (status) {
    KozmosAlertStatus.Default -> KozmosThemeTokens.semanticsSurface0
    else -> Color.Transparent
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosAlertStatus (decision 274)", ReplaceWith("KozmosAlertStatus"))
typealias AlertStatus = KozmosAlertStatus
