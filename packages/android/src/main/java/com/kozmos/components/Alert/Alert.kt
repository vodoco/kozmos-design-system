package com.kozmos.components.alert

import androidx.compose.ui.unit.sp
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.takeOrElse
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosThemeTokens
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.tokens.kozmosLineToPx
import com.kozmos.tokens.kozmosTextStyle
import kotlin.math.roundToInt

enum class KozmosAlertStatus {
    Default, Info, Success, Warning, Error
}

/**
 * How an alert announces itself, React's `Alert.live`: [Off], the default, is
 * no live region, for a notice that is part of the page; [Polite] waits for
 * what is being said; [Assertive] interrupts it, for what cannot wait.
 */
enum class KozmosAlertLive { Off, Polite, Assertive }

/**
 * [live] has TalkBack say the alert as it appears and as its words change
 * (GAP-405). It is then one stop, its title and description read together; a
 * button inside it stays a stop of its own.
 */
@Composable
fun KozmosAlert(
    modifier: Modifier = Modifier,
    status: KozmosAlertStatus = KozmosAlertStatus.Default,
    // Before the content, so a trailing lambda is still the content.
    live: KozmosAlertLive = KozmosAlertLive.Off,
    content: @Composable androidx.compose.foundation.layout.RowScope.() -> Unit
) {
    val borderColor = alertBorderColor(status)
    // An app's own mark is centred on one line of words; a title and its
    // description, or a longer description, stay at the top (GAP-269).
    val line = alertLine()
    val alignment = remember(line) { centredWithinLine(line) }
    val parts = remember { AlertParts() }

    // The icon, title and description inside take the alert's status, as
    // React's inherit its colour and Figma binds them to it.
    CompositionLocalProvider(LocalKozmosAlertStatus provides status, LocalAlertParts provides parts) {
        Row(
            modifier = modifier
                .kozmosAlertLive(live)
                .fillMaxWidth()
                // A container's corner, 20, as React's rounded-container (decision 156).
                // The surface for the default alert, as React's
                // `bg-background`; none for a status, as React's status
                // variants have none (decision 256).
                .background(alertBackgroundColor(status), RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer))
                .border(1.dp, borderColor, RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer))
                .kozmosInsideEdge()
                .padding(parts),
            verticalAlignment = alignment
        ) {
            content()
        }
    }
}

/** The call as it was before `live`: one that passes all of it by position still compiles. */
@Composable
fun KozmosAlert(
    modifier: Modifier,
    status: KozmosAlertStatus,
    content: @Composable androidx.compose.foundation.layout.RowScope.() -> Unit
) = KozmosAlert(modifier, status, KozmosAlertLive.Off, content)

/**
 * The alert's live region. TalkBack can miss a region that arrives with its
 * words, so for its first frame the region holds none, and the words come as
 * a change to it (as Progress's do, GAP-226). They are drawn all along.
 */
@Composable
private fun Modifier.kozmosAlertLive(live: KozmosAlertLive): Modifier {
    if (live == KozmosAlertLive.Off) return this
    val mode = if (live == KozmosAlertLive.Assertive) LiveRegionMode.Assertive else LiveRegionMode.Polite
    var speaks by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        withFrameNanos { }
        speaks = true
    }
    return if (speaks) semantics(mergeDescendants = true) { liveRegion = mode } else clearAndSetSemantics { liveRegion = mode }
}

/** A line of an alert's words, a title's or a description's, in pixels: it grows with the reader's font size. */
@Composable
@ReadOnlyComposable
private fun alertLine(): Int = with(LocalDensity.current) { kozmosLineToPx(14.sp, 20.sp).roundToInt() }

/**
 * A child with less than half of [line] to spare beside the row's tallest is
 * centred; one with more is at the top, as [Alignment.Top]. A Row hands its
 * alignment only the room a child has to spare (`align(0, room)`), never the
 * row's height or the child's.
 */
private fun centredWithinLine(line: Int) = Alignment.Vertical { size, space ->
    val room = space - size
    if (room * 2 < line) room / 2 else 0
}

/**
 * Which parts an alert holds, and so its padding: 16, but 14 over and under a
 * description that stands alone beside the icon, whose 20 line would leave
 * the 16 icon 18 of room (GAP-269), as React's margins do.
 */
private class AlertParts : PaddingValues {
    var icons by mutableIntStateOf(0)
    var titles by mutableIntStateOf(0)

    private val aboveAndBelow
        get() = if (icons > 0 && titles == 0) KozmosDimensions.primitivesLayoutSpacing200 - 2.dp else KozmosDimensions.primitivesLayoutSpacing200

    override fun calculateLeftPadding(layoutDirection: LayoutDirection) = KozmosDimensions.primitivesLayoutSpacing200
    override fun calculateRightPadding(layoutDirection: LayoutDirection) = KozmosDimensions.primitivesLayoutSpacing200
    override fun calculateTopPadding() = aboveAndBelow
    override fun calculateBottomPadding() = aboveAndBelow
}

/** The parts of the alert round this one: null outside one. */
private val LocalAlertParts = staticCompositionLocalOf<AlertParts?> { null }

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
    val line = alertLine()
    val parts = LocalAlertParts.current
    DisposableEffect(parts) {
        parts?.run { icons++ }
        onDispose { parts?.run { icons-- } }
    }
    Icon(
        imageVector = customIcon ?: icon,
        contentDescription = null,
        tint = alertForegroundColor(status),
        // 16 whatever the icon is, 8 before the words, in the middle of
        // their first line.
        modifier = modifier.padding(end = KozmosDimensions.primitivesLayoutSpacing100).layout { measurable, _ ->
            val icon = measurable.measure(KozmosDimensions.primitivesLayoutSpacing200.roundToPx().let { Constraints.fixed(it, it) })
            val height = maxOf(line, icon.height)
            layout(icon.width, height) { icon.place(0, (height - icon.height) / 2) }
        }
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
    val parts = LocalAlertParts.current
    DisposableEffect(parts) {
        parts?.run { titles++ }
        onDispose { parts?.run { titles-- } }
    }
    Text(
        text = title,
        // The description's size, told from it by its weight (decision 300).
        style = kozmosTextStyle(14.sp, weight = FontWeight.Medium),
        color = color.takeOrElse { alertForegroundColor(LocalKozmosAlertStatus.current) },
        modifier = (if (level != null) modifier.semantics { heading() } else modifier)
            .padding(bottom = KozmosDimensions.primitivesLayoutSpacing50)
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
 * alert 800 and danger 600. The default's is the subtle line.
 */
@Composable
@ReadOnlyComposable
private fun alertBorderColor(status: KozmosAlertStatus): Color = when (status) {
    KozmosAlertStatus.Default -> KozmosThemeTokens.semanticsBorderSubtle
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
