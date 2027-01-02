package com.kozmos.components.scannerviewfinder

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.exclude
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.onConsumedWindowInsetsChanged
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalMinimumInteractiveComponentEnforcement
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.card.KozmosCard
import com.kozmos.components.card.KozmosCardContent
import com.kozmos.components.card.KozmosCardPadding
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.iconbutton.LocalKozmosIconButtonGlyphSize
import com.kozmos.components.text.KozmosText
import com.kozmos.components.text.KozmosTextStyle
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import com.kozmos.tokens.kozmosTightLine
import kotlin.math.roundToInt

/** How wide the clear square is: a code's, and a photo's. */
internal val ViewfinderScanSize = 250.dp
internal val ViewfinderPhotoSize = 326.dp

/**
 * The frame [KozmosScannerViewfinder] and the camera's share: what is drawn
 * over a camera's picture, from the web's `recipes/viewfinder.ts`.
 *
 * Where there is room the square's centre stands a little above the middle,
 * whatever the card says, so a new hint never moves it under a person's aim.
 * Where there is less it moves up to the header, then grows smaller; when even
 * 96 is too much, all three scroll.
 *
 * On a phone on its side they stand beside each other (GAP-655): the square in
 * the middle, as tall as there is room for, the header at its start and the
 * card at its end, in columns of 180 or more.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun ViewfinderChrome(
    title: String,
    closeLabel: String,
    onClose: () -> Unit,
    hint: String,
    modifier: Modifier,
    size: Dp,
    frameLabel: String?,
    detected: Boolean = false,
    action: (@Composable () -> Unit)? = null,
    shutter: (@Composable () -> Unit)? = null,
    feed: @Composable () -> Unit
) {
    val page = KozmosThemeTokens.primitivesColorsBackground0
    val scrim = KozmosThemeTokens.semanticsOverlayScrim
    // But for bars the page round it stands clear of already.
    var kept by remember { mutableStateOf(WindowInsets(0)) }
    val bars = WindowInsets.systemBars.union(WindowInsets.displayCutout).exclude(kept)
    Box(
        modifier
            .fillMaxSize()
            .onConsumedWindowInsetsChanged { kept = it }
            .clipToBounds()
            // Dark until there is a picture.
            .drawBehind {
                drawRect(page)
                repeat(2) { drawRect(scrim) }
            }
    ) {
        Box(Modifier.matchParentSize(), propagateMinConstraints = true) { feed() }
        Layout(
            modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()),
            content = {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    CompositionLocalProvider(LocalKozmosIconButtonGlyphSize provides 24.dp) {
                        KozmosIconButton(
                            KozmosPointrIcons.XClose, onClick = onClose, contentDescription = closeLabel,
                            // It keeps its corner, however many lines the title takes.
                            modifier = Modifier.align(Alignment.Top), variant = KozmosIconButtonVariant.Glass
                        )
                    }
                    ViewfinderWords(
                        title, kozmosTextStyle(20.sp, weight = FontWeight.Bold),
                        Modifier.weight(1f).semantics { heading() }.kozmosTightLine(20.sp, 28.sp)
                    )
                }
                ClearSquare(frameLabel, detected)
                Column(Modifier, Arrangement.spacedBy(12.dp), Alignment.CenterHorizontally) {
                    KozmosCard(Modifier.fillMaxWidth(), KozmosCardPadding.Compact) {
                        KozmosCardContent {
                            Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp), Alignment.CenterHorizontally) {
                                KozmosText(
                                    hint, Modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite },
                                    style = KozmosTextStyle.Subheadline
                                )
                                if (action != null) Box(Modifier.targetPastButton()) { action() }
                            }
                        }
                    }
                    shutter?.invoke()
                }
            }
        ) { (header, square, foot), constraints ->
            val side = 16.dp.roundToPx()
            val gap = 16.dp.roundToPx()
            val top = maxOf(side, bars.getTop(this) + 8.dp.roundToPx())
            val left = bars.getLeft(this, layoutDirection) + side
            val wide = (constraints.maxWidth - left - bars.getRight(this, layoutDirection) - side).coerceAtLeast(0)
            // In a scroll the least height is the window's, and there is no most.
            val tall = constraints.minHeight - top - bars.getBottom(this) - side

            val edges = 2 * EDGE.roundToPx()
            val whole = size.roundToPx() + edges
            // A phone on its side, by the sizes the map's shell tells one by.
            if (constraints.maxWidth >= 600.dp.roundToPx() && constraints.minHeight < 480.dp.roundToPx()) {
                val column = maxOf(COLUMN.roundToPx(), (wide - whole) / 2 - gap)
                val head = header.measure(Constraints.fixedWidth(column))
                val feet = foot.measure(Constraints.fixedWidth(minOf(column, FOOT.roundToPx())))
                val row = maxOf(tall, LEAST.roundToPx())
                val clear = square.measure(minOf(whole, wide - 2 * (column + gap), row).let { Constraints.fixed(maxOf(0, it - edges), maxOf(0, it - edges)) })
                val drawn = maxOf(row, head.height, feet.height)
                val rtl = layoutDirection == LayoutDirection.Rtl
                return@Layout layout(constraints.maxWidth, constraints.minHeight - tall + drawn) {
                    clear.place(left + (wide - clear.width) / 2, top + (row - clear.height) / 2)
                    head.place(if (rtl) left + wide - column else left, top, zIndex = 1f)
                    val end = if (rtl) left else left + wide - column
                    feet.place(end + (column - feet.width) / 2, top + maxOf(0, (row - feet.height) / 2), zIndex = 1f)
                }
            }

            val head = header.measure(Constraints.fixedWidth(wide))
            val feet = foot.measure(Constraints.fixedWidth(minOf(wide, FOOT.roundToPx())))
            val spare = tall - feet.height - 2 * gap
            val above = (tall * MIDDLE - size.toPx() / 2).roundToInt().coerceAtMost(spare - whole).coerceAtLeast(head.height)
            val middle = (spare - above).coerceIn(LEAST.roundToPx(), whole)
            val clear = square.measure(minOf(wide, middle).let { Constraints.fixed(maxOf(0, it - edges), maxOf(0, it - edges)) })

            val drawn = maxOf(tall, above + middle + feet.height + 2 * gap)
            layout(constraints.maxWidth, constraints.minHeight - tall + drawn) {
                clear.place(left + (wide - clear.width) / 2, top + above + gap + (middle - clear.height) / 2)
                // Over the square, which dims what is round it.
                head.place(left, top, zIndex = 1f)
                feet.place(left + (wide - feet.width) / 2, top + drawn - feet.height, zIndex = 1f)
            }
        }
    }
}

/**
 * The square, corner 24 in a white edge 3 wide outside it. It dims the rest of
 * the picture, 45 % black: the scrim's half, at nine tenths. When a code is
 * read its edge is green, with a tick in its middle.
 */
@Composable
private fun ClearSquare(label: String?, detected: Boolean) {
    val scrim = KozmosThemeTokens.semanticsOverlayScrim
    val dim = scrim.copy(alpha = 0.9f * scrim.alpha)
    val edge = if (detected) KozmosThemeTokens.primitivesColorsEmotionalSuccess500 else KozmosThemeTokens.primitivesColorsWhite
    Box(
        Modifier
            .then(if (label == null) Modifier else Modifier.semantics { role = Role.Image; contentDescription = label })
            .drawBehind {
                // The middle of the edge, which hides where the dimming starts.
                val wide = EDGE.toPx()
                val middle = Rect(Offset.Zero, this.size).inflate(wide / 2)
                val corner = CornerRadius(24.dp.toPx() + wide / 2)
                // Farther than any window reaches; the viewfinder cuts it.
                val around = Path().apply {
                    fillType = PathFillType.EvenOdd
                    addRect(middle.inflate(FAR.toPx()))
                    addRoundRect(RoundRect(middle, corner))
                }
                drawPath(around, dim)
                drawRoundRect(edge, middle.topLeft, middle.size, corner, Stroke(wide))
            },
        contentAlignment = Alignment.Center
    ) {
        if (detected) {
            Box(Modifier.size(56.dp).background(KozmosThemeTokens.semanticsEmotionSuccessSurface, CircleShape), Alignment.Center) {
                Icon(KozmosPointrIcons.Check, contentDescription = null, Modifier.size(32.dp), KozmosThemeTokens.semanticsEmotionSuccessText)
            }
        }
    }
}

/**
 * White words over a picture nobody chose: a shade behind them, drawn three
 * times as the web's is, keeps them readable when it is white too.
 */
@Composable
internal fun ViewfinderWords(text: String, style: TextStyle, modifier: Modifier = Modifier, align: TextAlign? = null) {
    val white = KozmosThemeTokens.primitivesColorsWhite
    // CSS's 4px blur is a standard deviation of 2; Android's radius for that.
    val blur = with(LocalDensity.current) { ((2.dp.toPx() - 0.5f) / 0.57735f).coerceAtLeast(0f) }
    val shade = Shadow(KozmosThemeTokens.semanticsOverlayScrim, Offset.Zero, blur)
    var laid by remember { mutableStateOf<TextLayoutResult?>(null) }
    Text(
        text,
        modifier.drawBehind {
            // Words too faint to see, and their shade: white ones drawn again would be bolder.
            laid?.let { words -> repeat(2) { drawText(words, white.copy(alpha = 1 / 255f), shadow = shade) } }
        },
        color = white,
        textAlign = align,
        style = style.copy(shadow = shade),
        onTextLayout = { laid = it }
    )
}

/** As tall as the button in it is drawn: Android's 48 to press reaches past that 44 into the room over and under it. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Modifier.targetPastButton(): Modifier {
    if (!LocalMinimumInteractiveComponentEnforcement.current) return this
    return layout { measurable, constraints ->
        val placeable = measurable.measure(constraints)
        val past = 2.dp.roundToPx()
        layout(placeable.width, placeable.height - 2 * past) { placeable.place(0, -past) }
    }
}

private val EDGE = 3.dp

/** The least the square and its edge stand in before all three scroll. */
private val LEAST = 96.dp

/** The least the columns beside the square are wide, on a phone on its side. */
private val COLUMN = 180.dp

/** The card's widest. */
private val FOOT = 448.dp

/** How far down the room the square's centre stands, before the gap over it. */
private const val MIDDLE = 0.4f

private val FAR = 4000.dp
