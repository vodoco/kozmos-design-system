package com.kozmos.components.emptystate

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.Color
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.material3.LocalContentColor
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.progress.KozmosProgress
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import kotlin.math.roundToInt

/**
 * How much room an empty state takes.
 *
 * [Default] pads itself and fills its region, which is right when the empty
 * state IS the screen. [Compact] is for a slot that already draws a box round
 * it - a result list's empty slot, a card, a panel section. Measured on the
 * web, the same content came to 258dp in a result list and about 128 compact
 * (GAP-009).
 */
enum class KozmosEmptyStateSize {
    Default,
    Compact;

    val padding: Dp get() = if (this == Compact) 16.dp else 24.dp
    val gap: Dp get() = if (this == Compact) 8.dp else 16.dp
}

/** A part's own empty box, and whether what the caller put in it is a [KozmosEmptyState]. */
@Stable
internal class KozmosEmptyStateSlot {
    var held by mutableStateOf(false)
}

internal val LocalKozmosEmptyStateSlot = staticCompositionLocalOf<KozmosEmptyStateSlot?> { null }

/** The circle behind the icon: React's `w-16 h-16`, `h-10 w-10` compact, the sizing scale's 800 and 500. */
private val KozmosEmptyStateSize.iconCircle: Dp
    get() = if (this == KozmosEmptyStateSize.Compact) KozmosDimensions.primitivesLayoutSizing500 else KozmosDimensions.primitivesLayoutSizing800

/**
 * A long wait the empty state is explaining, such as a download, and how far
 * it has got (GAP-115). [value] runs from 0 to 1 (clamped, and NaN is 0);
 * [label] says what is in progress and names the bar; [valueText] says how
 * far in words ("40%", "12 of 30 MB") and is read as its state.
 */
data class KozmosEmptyStateProgress(
    val value: Float,
    val label: String,
    val valueText: String? = null
)

/**
 * What a screen, a list or a card says when it has nothing to show: an [icon],
 * a [title], a [description], a [list] of what to try, a [progress] and an
 * [action], each left out where it is not given.
 *
 * [titleLevel] makes the title a heading, for an empty state that is a page's
 * main message, "Page not found" (GAP-326): TalkBack says "heading" after it
 * and its headings navigation stops there. Compose's heading has no rank, so
 * every level reads alike (decision 263), and none changes how the title
 * looks. With none, the default, it is text, which is right in a list or a
 * card that has a heading of its own.
 */
@Composable
fun KozmosEmptyState(
    title: String,
    description: String? = null,
    icon: (@Composable () -> Unit)? = null,
    action: (@Composable () -> Unit)? = null,
    size: KozmosEmptyStateSize = KozmosEmptyStateSize.Default,
    modifier: Modifier = Modifier,
    progress: KozmosEmptyStateProgress? = null,
    list: List<String> = emptyList(),
    listLabel: String? = null,
    tone: KozmosEmotion? = null,
    // Last, so a call by position still compiles.
    titleLevel: KozmosHeadingLevel? = null
) {
    // A tone (decision 194, GAP-213) makes the empty state a card of its own:
    // the emotion's surface, edged 1 in the emotion's text colour, at the
    // container radius, as React's `rounded-container border`. Its words take
    // the surface's ink, onSurface, 4.5:1 or better in both themes; the
    // icon's circle is the page and the icon the emotion's text colour, which
    // clears 4.5:1 on the page. Unset, nothing changes.
    val card = if (tone != null) {
        val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)
        Modifier
            .background(tone.surface, shape)
            .border(1.dp, tone.text, shape)
    } else {
        Modifier
    }
    val titleInk = tone?.onSurface ?: KozmosInk.Default
    val mutedInk = tone?.onSurface ?: KozmosThemeTokens.primitivesColorsForeground400
    // In a part's empty slot, a result list's, it is the compact one, as
    // React's EmptyStateDensity makes it, and tells the slot it pads itself.
    val slot = LocalKozmosEmptyStateSlot.current
    val size = if (slot != null) KozmosEmptyStateSize.Compact else size
    if (slot != null) {
        DisposableEffect(slot) {
            slot.held = true
            onDispose { slot.held = false }
        }
    }
    Column(
        modifier = modifier
            .fillMaxWidth()
            .then(card)
            .padding(size.padding),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        if (icon != null) {
            // The caller's icon in the muted colour, as React's is
            // currentColor in text-muted-foreground and Figma's is
            // foreground/400: a KozmosIcon or an Icon at its default colour
            // takes it. It got none, and drew black, unseen in the dark.
            // React's and Figma's circle behind it: `w-16 h-16 rounded-pill
            // bg-muted`, 64 across (40 compact) of background/100. The icon
            // stood on the page.
            Box(
                modifier = Modifier
                    .size(size.iconCircle)
                    .background(
                        if (tone != null) KozmosThemeTokens.primitivesColorsBackground0 else KozmosThemeTokens.primitivesColorsBackground100,
                        CircleShape
                    ),
                contentAlignment = Alignment.Center
            ) {
                CompositionLocalProvider(LocalContentColor provides (tone?.text ?: KozmosThemeTokens.primitivesColorsForeground400)) {
                    icon()
                }
            }
            Spacer(modifier = Modifier.height(size.gap))
        }
        
        Text(
            text = title,
            // React's text-foreground and Figma's Colors/foreground/0; it was
            // foreground/100.
            color = titleInk,
            style = kozmosTextStyle(16.sp),
            fontWeight = FontWeight.Medium,
            textAlign = TextAlign.Center,
            modifier = if (titleLevel != null) Modifier.semantics { heading() } else Modifier
        )
        
        if (description != null) {
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = description,
                // The muted colour, as React's text-muted-foreground and
                // Figma's foreground/400; it was foreground/300.
                color = mutedInk,
                style = kozmosTextStyle(14.sp),
                textAlign = TextAlign.Center,
                // As React's `max-w-[280px]` (GAP-555).
                modifier = Modifier.widthIn(max = 280.dp)
            )
        }
        
        if (list.isNotEmpty()) {
            Spacer(modifier = Modifier.height(size.gap))
            KozmosEmptyStateList(items = list, label = listLabel, ink = mutedInk)
        }

        if (progress != null) {
            // NaN is none done, as on React: coerceIn keeps a NaN, which the
            // range info refuses and roundToInt throws on.
            val value = if (progress.value.isNaN()) 0f else progress.value.coerceIn(0f, 1f)
            Spacer(modifier = Modifier.height(size.gap))
            // One node: what is in progress, and how far it has got.
            Column(
                modifier = Modifier.widthIn(max = 280.dp).fillMaxWidth().clearAndSetSemantics {
                    contentDescription = progress.label
                    // Rounded, as React and SwiftUI do: cut down, 0.999 said "99%".
                    stateDescription = progress.valueText ?: "${(value * 100).roundToInt()}%"
                    progressBarRangeInfo = ProgressBarRangeInfo(value, 0f..1f)
                }
            ) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = progress.label,
                        // React's text-foreground, as the title; it was foreground/100.
                        color = titleInk,
                        style = kozmosTextStyle(14.sp),
                        modifier = Modifier.weight(1f)
                    )
                    if (progress.valueText != null) {
                        Text(
                            text = progress.valueText,
                            // Muted, as React's text-muted-foreground: foreground/400.
                            // It was foreground/300.
                            color = mutedInk,
                            style = kozmosTextStyle(14.sp)
                        )
                    }
                }
                Spacer(modifier = Modifier.height(4.dp))
                KozmosProgress(progress = value, modifier = Modifier.fillMaxWidth())
            }
        }

        if (action != null) {
            Spacer(modifier = Modifier.height(size.gap))
            action()
        }
    }
}

/**
 * EmptyState's list (GAP-165), as React draws it: in the 280 column, from
 * the start, each item a bullet and its words in the muted foreground, 4
 * between items. TalkBack hears a list of so many items, the items in order
 * with their places, the bullets not said, and the list named by [label].
 */
@Composable
internal fun KozmosEmptyStateList(
    items: List<String>,
    label: String?,
    ink: Color = KozmosThemeTokens.primitivesColorsForeground400
) {
    Column(
        modifier = Modifier
            .widthIn(max = 280.dp)
            .fillMaxWidth()
            .semantics {
                collectionInfo = CollectionInfo(rowCount = items.size, columnCount = 1)
                if (label != null) contentDescription = label
            },
        verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        items.forEachIndexed { index, item ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .semantics(mergeDescendants = true) {
                        collectionItemInfo = CollectionItemInfo(index, 1, 0, 1)
                    },
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text(
                    text = "\u2022",
                    color = ink,
                    style = kozmosTextStyle(14.sp),
                    modifier = Modifier.clearAndSetSemantics { }
                )
                Text(
                    text = item,
                    color = ink,
                    style = kozmosTextStyle(14.sp),
                    modifier = Modifier.weight(1f)
                )
            }
        }
    }
}
