package com.kozmos.components.dialog

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.drawer.KozmosModalCloseButton
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosCornerClose
import com.kozmos.components.surface.kozmosCornerEnd
import com.kozmos.components.surface.kozmosCornerTitle
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosLineToPx
import com.kozmos.tokens.kozmosTextStyle

/** How large a dialog is, as React's `DialogContent size`. */
enum class KozmosDialogSize {
    /** At most 512 wide, as tall as its content. */
    Default,

    /**
     * The window less 16 on each side (decision 202, GAP-259), for media
     * shown large: the header keeps its height and the body takes the rest.
     */
    Full
}

/**
 * What a dialog is about, as React's `DialogHeader tone` (GAP-531): each but
 * [Default] stands its mark before the title in the emotion's text colour,
 * lays a tint of the emotion over the dialog's top, gone where the title ends
 * (decisions 323 and 325), and is said before the title.
 */
enum class KozmosDialogTone {
    /** No status: the plain title. */
    Default,
    Warning,
    Critical,
    Success,
    Info
}

/** How a dialog's buttons are laid out, as React's `DialogFooter layout` (GAP-422). */
enum class KozmosDialogFooterLayout {
    /** A row that ends at the contents' end; where the two do not fit in one, the main one is on top. */
    Responsive,

    /**
     * One under the other at every width, each as wide as the contents, the
     * main one first: for a short choice of what to do next, "Try again" over
     * "Explore map". TalkBack and the keyboard go through them in that order.
     */
    Stacked
}

/** What a tone draws and says. Internal so the tests read the same. */
internal class KozmosDialogStatus(val emotion: KozmosEmotion, val mark: ImageVector, val label: String)

/** Toast's marks, and React's words for each. */
internal fun kozmosDialogStatus(tone: KozmosDialogTone): KozmosDialogStatus? = when (tone) {
    KozmosDialogTone.Default -> null
    KozmosDialogTone.Warning -> KozmosDialogStatus(KozmosEmotion.Alert, KozmosPointrIcons.AlertTriangle, "Warning")
    KozmosDialogTone.Critical -> KozmosDialogStatus(KozmosEmotion.Danger, KozmosPointrIcons.AlertCircle, "Critical")
    KozmosDialogTone.Success -> KozmosDialogStatus(KozmosEmotion.Success, KozmosPointrIcons.Check, "Success")
    KozmosDialogTone.Info -> KozmosDialogStatus(KozmosEmotion.Informative, KozmosPointrIcons.InfoCircle, "Information")
}

/** How much of the emotion's surface colour is in the tint at the dialog's top edge. */
internal const val KozmosDialogTintStrength = 0.35f

/**
 * Media above a dialog's title, an illustration or a photo (decision 195,
 * GAP-214), as React's `DialogHeader media`.
 *
 * @param label its name, read as an image; null, the media is decorative and
 *   TalkBack skips it.
 * @param bleed true reaches the dialog's edges and top corners, past its 16
 *   of padding, clipped by the dialog's corner; false keeps it inside. The
 *   close button stays in the dialog's top corner, on its own surface, over
 *   the media.
 */
data class KozmosDialogMedia(
    val label: String? = null,
    val bleed: Boolean = false,
    val content: @Composable () -> Unit
)

/**
 * A dialog's words and its close.
 *
 * @param showCloseButton false draws no close; back, a tap outside and the
 *   dialog's own actions still close it.
 * @param closeLabel the close's name, read by TalkBack: "Close dialog" by
 *   default, as Drawer's is "Close drawer" and React's `closeLabel` is
 *   (decision 245).
 */
data class KozmosDialogContent(
    val title: String,
    val description: String? = null,
    val bodyText: String? = null,
    val primaryActionText: String? = null,
    val secondaryActionText: String? = null,
    val showCloseButton: Boolean = true,
    val closeLabel: String = "Close dialog",
    /**
     * False refuses every dismissal but the dialog's own (decision 273): back,
     * which TalkBack's back gesture sends, and a tap
     * outside leave it open; its close, its actions and the caller's state
     * still close it.
     */
    val dismissible: Boolean = true,
    /** The status the dialog is about (GAP-531): see [KozmosDialogTone]. */
    val tone: KozmosDialogTone = KozmosDialogTone.Default,
    /**
     * What TalkBack hears before the title, "Warning, Delete the map?", in the
     * product's language; null says the tone's own: "Warning", "Critical",
     * "Success", "Information". It is drawn nowhere.
     */
    val toneLabel: String? = null,
    /**
     * How the first button, [primaryActionText], is drawn (GAP-531):
     * [KozmosButtonVariant.Destructive] for what cannot be undone, "Delete
     * building". A [tone] draws the title and leaves the button as it is, so
     * say both of a critical dialog that deletes.
     */
    val primaryActionVariant: KozmosButtonVariant = KozmosButtonVariant.Default,
    /** How the two buttons are laid out (GAP-422): see [KozmosDialogFooterLayout]. */
    val footerLayout: KozmosDialogFooterLayout = KozmosDialogFooterLayout.Responsive
)

/** The window a dialog is drawn in: back and a tap outside close it only when [dismissible]. */
internal fun kozmosDialogProperties(dismissible: Boolean) =
    DialogProperties(
        dismissOnBackPress = dismissible,
        dismissOnClickOutside = dismissible,
        // Its own width (KozmosDialogSurface), not the one Android's theme gives.
        usePlatformDefaultWidth = false
    )

@Composable
fun KozmosDialog(
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    // Full fills the window less 16 each side (decision 202). Last, so a
    // call by position still compiles.
    size: KozmosDialogSize = KozmosDialogSize.Default,
    // False: back and a tap outside leave the dialog open (decision 273).
    dismissible: Boolean = true,
    content: @Composable () -> Unit
) {
    Dialog(
        onDismissRequest = dialogClosedBy(onDismissRequest),
        properties = kozmosDialogProperties(dismissible)
    ) {
        KozmosDialogScrim()
        KozmosDialogSurface(modifier, size) {
            Box(modifier = Modifier.kozmosInsideEdge().padding(KozmosCorner.Pad)) {
                content()
            }
        }
    }
}

/**
 * The signature before `dismissible` (decision 273), kept for a call that
 * passes the content by position after `size`: `dismissible` sits before the
 * content, so the trailing lambda stays last.
 */
@Composable
fun KozmosDialog(
    onDismissRequest: () -> Unit,
    modifier: Modifier,
    size: KozmosDialogSize,
    content: @Composable () -> Unit
) = KozmosDialog(onDismissRequest, modifier, size, dismissible = true, content = content)

@Composable
fun KozmosDialog(
    onDismissRequest: () -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    bodyText: String? = null,
    primaryActionText: String? = null,
    secondaryActionText: String? = null,
    showCloseButton: Boolean = true,
    onPrimaryAction: (() -> Unit)? = null,
    onSecondaryAction: (() -> Unit)? = null,
    size: KozmosDialogSize = KozmosDialogSize.Default,
    media: KozmosDialogMedia? = null,
    // Last, so a call by position still compiles.
    closeLabel: String = "Close dialog",
    // False: back and a tap outside leave the dialog open (decision 273).
    dismissible: Boolean = true,
    // The dialog's status, and what is said of it before the title (GAP-531).
    tone: KozmosDialogTone = KozmosDialogTone.Default,
    toneLabel: String? = null,
    // Destructive for what cannot be undone; a tone leaves the button as it is.
    primaryActionVariant: KozmosButtonVariant = KozmosButtonVariant.Default,
    // Stacked for one under the other at every width, the main one first (GAP-422).
    footerLayout: KozmosDialogFooterLayout = KozmosDialogFooterLayout.Responsive
) {
    KozmosDialog(
        onDismissRequest = onDismissRequest,
        size = size,
        media = media,
        content = KozmosDialogContent(
            title = title,
            description = description,
            bodyText = bodyText,
            primaryActionText = primaryActionText,
            secondaryActionText = secondaryActionText,
            showCloseButton = showCloseButton,
            closeLabel = closeLabel,
            dismissible = dismissible,
            tone = tone,
            toneLabel = toneLabel,
            primaryActionVariant = primaryActionVariant,
            footerLayout = footerLayout
        ),
        modifier = modifier,
        onPrimaryAction = onPrimaryAction,
        onSecondaryAction = onSecondaryAction
    )
}

@Composable
fun KozmosDialog(
    onDismissRequest: () -> Unit,
    content: KozmosDialogContent,
    modifier: Modifier = Modifier,
    onPrimaryAction: (() -> Unit)? = null,
    onSecondaryAction: (() -> Unit)? = null,
    size: KozmosDialogSize = KozmosDialogSize.Default,
    media: KozmosDialogMedia? = null
) {
    val dismiss = dialogClosedBy(onDismissRequest)
    Dialog(
        onDismissRequest = dismiss,
        properties = kozmosDialogProperties(content.dismissible)
    ) {
        KozmosDialogScrim()
        KozmosDialogPanel(
            onDismissRequest = dismiss,
            content = content,
            modifier = modifier,
            onPrimaryAction = onPrimaryAction,
            onSecondaryAction = onSecondaryAction,
            size = size,
            media = media
        )
    }
}

/**
 * What the visitor's own closing does: it is counted, then the app is asked,
 * as on the web. A dialog the app takes away is not counted (GAP-648).
 */
@Composable
private fun dialogClosedBy(onDismissRequest: () -> Unit): () -> Unit {
    val trackEvent = LocalKozmosAnalytics.current
    return {
        trackEvent(KozmosAnalyticsEvent(component = "Dialog", eventName = "dialog_closed"))
        onDismissRequest()
    }
}

/**
 * Dims the page behind the dialog by the scrim token, as React's overlay and
 * SwiftUI's dialog do. The window dims it by its theme's amount, 60 % black
 * where the token is 50 %; its dim is always black, as the token is.
 */
@Composable
private fun KozmosDialogScrim() {
    val window = (LocalView.current.parent as? DialogWindowProvider)?.window
    val dim = KozmosThemeTokens.semanticsOverlayScrim.alpha
    SideEffect { window?.setDimAmount(dim) }
}

/** Offers what it holds [side] less at each edge than its own room, and is as large as that is. */
private fun Modifier.lessEachSide(side: Dp): Modifier = layout { measurable, constraints ->
    val less = side.roundToPx() * 2
    val placeable = measurable.measure(constraints.offset(horizontal = -less, vertical = -less))
    layout(placeable.width, placeable.height) { placeable.place(0, 0) }
}

/**
 * A dialog's surface at its [size]: the window less 16 on each side, and at
 * most 512 wide unless it is full (decision 202).
 */
@Composable
private fun KozmosDialogSurface(modifier: Modifier, size: KozmosDialogSize, content: @Composable () -> Unit) {
    val shape = RoundedCornerShape(KozmosCorner.Radius)
    val side = KozmosDimensions.primitivesLayoutSpacing200
    Surface(
        modifier = if (size == KozmosDialogSize.Full) {
            Modifier.padding(side).then(modifier).fillMaxSize()
        } else {
            // Narrower than the window, not padded in it, so a press beside
            // the dialog is still outside it.
            Modifier.lessEachSide(side).then(modifier).widthIn(min = 280.dp, max = 512.dp).fillMaxWidth()
        }.kozmosShadow(KozmosShadowRole.Overlay, shape),
        shape = shape,
        color = KozmosThemeTokens.semanticsSurface0,
        border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle),
        content = content
    )
}

/**
 * The dialog's surface, as the Dialog window holds it: drawn apart from the
 * window so its layout can be read on its own.
 */
@Composable
internal fun KozmosDialogPanel(
    onDismissRequest: () -> Unit,
    content: KozmosDialogContent,
    modifier: Modifier = Modifier,
    onPrimaryAction: (() -> Unit)? = null,
    onSecondaryAction: (() -> Unit)? = null,
    size: KozmosDialogSize = KozmosDialogSize.Default,
    media: KozmosDialogMedia? = null
) {
    val full = size == KozmosDialogSize.Full
    val padding = KozmosCorner.Pad
    val status = kozmosDialogStatus(content.tone)
    KozmosDialogSurface(modifier, size) {
        Box(modifier = (if (full) Modifier.fillMaxSize() else Modifier).kozmosInsideEdge()) {
            Column(
                modifier = (if (full) Modifier.fillMaxSize() else Modifier).padding(padding)
            ) {
                // Bled, it runs under the dialog's line too, which is drawn over it.
                media?.let { KozmosDialogMediaBox(it, padding + KozmosCorner.Edge) }
                Row(
                    // Over media a tint would colour the picture's end: the
                    // mark and the words say the status there.
                    modifier = if (status == null || media != null) Modifier else Modifier.kozmosDialogTint(
                        status.emotion.surface,
                        under = if (content.description != null) DialogUnderTitle else padding
                    ),
                    horizontalArrangement = Arrangement.spacedBy(KozmosCorner.Before),
                    verticalAlignment = Alignment.Top
                ) {
                    val titleStyle = kozmosTextStyle(18.sp, line = 24.sp)
                    val title = @Composable { titleModifier: Modifier ->
                        Text(
                            text = content.title,
                            style = titleStyle,
                            fontWeight = FontWeight.SemiBold,
                            color = KozmosInk.Default,
                            modifier = titleModifier
                                .heightIn(min = DialogTitleHeight)
                                .kozmosCornerTitle(titleStyle)
                                .semantics { heading() }
                        )
                    }
                    if (status == null) {
                        title(Modifier.weight(1f))
                    } else {
                        Row(
                            modifier = Modifier.weight(1f),
                            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
                        ) {
                            // As tall as the title's first line and where it is.
                            Box(
                                modifier = Modifier
                                    .kozmosCornerTitle(titleStyle)
                                    .height(with(LocalDensity.current) { kozmosLineToPx(titleStyle.fontSize, titleStyle.lineHeight).toDp() }),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = status.mark,
                                    contentDescription = null,
                                    tint = status.emotion.text,
                                    modifier = Modifier.size(20.dp)
                                )
                            }
                            val said = content.toneLabel ?: status.label
                            title(
                                if (said.isBlank()) Modifier
                                else Modifier.semantics { contentDescription = "$said, ${content.title}" }
                            )
                        }
                    }

                    if (content.showCloseButton && media == null) {
                        KozmosDialogCloseButton(onDismissRequest, content.closeLabel, Modifier.kozmosCornerEnd(takesHeight = false))
                    }
                }

                // Under the title and its close, from edge to edge, as React's.
                content.description?.let { description ->
                    Spacer(modifier = Modifier.defaultMinSize(minHeight = DialogUnderTitle))
                    Text(
                        text = description,
                        // 14 on React's `leading-relaxed`.
                        style = kozmosTextStyle(14.sp, line = 22.75.sp, weight = FontWeight.Normal),
                        color = KozmosThemeTokens.primitivesColorsForeground400
                    )
                }

                content.bodyText?.let { bodyText ->
                    Spacer(modifier = Modifier.defaultMinSize(minHeight = KozmosDimensions.primitivesLayoutSpacing300))
                    Text(
                        text = bodyText,
                        style = kozmosTextStyle(16.sp, weight = FontWeight.Normal),
                        color = KozmosInk.Default
                    )
                }
                if (full) {
                    // The body takes what the header and actions leave.
                    Spacer(modifier = Modifier.weight(1f))
                }

                if (
                    (content.primaryActionText != null && onPrimaryAction != null) ||
                    (content.secondaryActionText != null && onSecondaryAction != null)
                ) {
                    Spacer(modifier = Modifier.defaultMinSize(minHeight = KozmosDimensions.primitivesLayoutSpacing300))
                    val stacked = content.footerLayout == KozmosDialogFooterLayout.Stacked
                    val button = (if (stacked) Modifier.fillMaxWidth() else Modifier).kozmosDrawnHeight().defaultMinSize(minHeight = 44.dp)
                    val main = @Composable {
                        if (content.primaryActionText != null && onPrimaryAction != null) {
                            KozmosButton(modifier = button, onClick = onPrimaryAction, variant = content.primaryActionVariant) {
                                Text(content.primaryActionText)
                            }
                        }
                    }
                    val other = @Composable {
                        if (content.secondaryActionText != null && onSecondaryAction != null) {
                            KozmosButton(modifier = button, onClick = onSecondaryAction, variant = KozmosButtonVariant.Outline) {
                                Text(content.secondaryActionText)
                            }
                        }
                    }
                    // Read in the order they are written, so the main one is
                    // written where it is drawn: first, or last in the row.
                    if (stacked) {
                        Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)) {
                            main()
                            other()
                        }
                    } else {
                        KozmosDialogActions {
                            other()
                            main()
                        }
                    }
                }
            }
            if (content.showCloseButton && media != null) {
                // Over media the close keeps the dialog's top corner, on the
                // dialog's surface so it reads over any picture: a button's
                // own shape, whose curve the corner's follows (decision 313),
                // and borderless, as everywhere (decision 245).
                Box(Modifier.align(Alignment.TopEnd).kozmosCornerClose(), contentAlignment = Alignment.Center) {
                    Box(
                        Modifier
                            .size(KozmosCorner.Button)
                            .background(KozmosThemeTokens.semanticsSurface0, RoundedCornerShape(KozmosCorner.ButtonRadius))
                    )
                    KozmosDialogCloseButton(onDismissRequest, content.closeLabel)
                }
            }
        }
    }
}

/**
 * A dialog's actions: a row that ends at the contents' end, 8 apart, as
 * React's footer. Labels that do not fit in one stack there, the last, which
 * is the main one, on top: side by side each broke over lines of its own.
 */
@Composable
private fun KozmosDialogActions(actions: @Composable () -> Unit) = Layout(actions) { measurables, constraints ->
    val gap = KozmosDimensions.primitivesLayoutSpacing100.roundToPx()
    val buttons = measurables.map { it.measure(constraints.copy(minWidth = 0, minHeight = 0)) }
    val gaps = gap * (buttons.size - 1).coerceAtLeast(0)
    val row = buttons.sumOf { it.width } + gaps
    val width = if (constraints.hasBoundedWidth) constraints.maxWidth else row
    if (row <= width) {
        val height = buttons.maxOf { it.height }
        layout(width, height) {
            var x = width - row
            for (button in buttons) {
                button.placeRelative(x, (height - button.height) / 2)
                x += button.width + gap
            }
        }
    } else {
        layout(width, buttons.sumOf { it.height } + gaps) {
            var y = 0
            for (button in buttons.asReversed()) {
                button.placeRelative(width - button.width, y)
                y += button.height + gap
            }
        }
    }
}

/**
 * React's title is 28 tall at least, so a description under one line starts
 * where the close's 44 ends, 52 under the dialog's top. The same with no close.
 */
private val DialogTitleHeight = 28.dp

/** From the title to the description. */
private val DialogUnderTitle = KozmosDimensions.primitivesLayoutSpacing100

/**
 * A status's tint behind the title's row, from inside the dialog's line at the
 * top and the sides, 16 out of the row, to nothing [under] it: at the
 * description, or 16 under a title that has none. No band and no line.
 */
private fun Modifier.kozmosDialogTint(surface: Color, under: Dp): Modifier = drawBehind {
    val out = KozmosCorner.Pad.toPx()
    val end = size.height + under.toPx()
    drawRect(
        brush = Brush.verticalGradient(
            listOf(surface.copy(alpha = surface.alpha * KozmosDialogTintStrength), surface.copy(alpha = 0f)),
            startY = -out,
            endY = end
        ),
        topLeft = Offset(-out, -out),
        size = Size(size.width + 2 * out, end + out)
    )
}

/**
 * Drawer's close (decision 245, GAP-360): borderless, its glyph muted grey,
 * Figma's 16 `x-close` in a 48 target, Compose's minimum (decisions 251 and
 * 253), named by [label]. `showCloseButton = false` draws none; back, a tap outside and the
 * dialog's own actions still close it.
 */
@Composable
private fun KozmosDialogCloseButton(onDismissRequest: () -> Unit, label: String, modifier: Modifier = Modifier) =
    KozmosModalCloseButton(onDismissRequest, label, modifier)

/**
 * The media above the title, 24 over it: inside the padding, or bleeding past
 * it to the dialog's edges and top corners, where the Surface's shape clips
 * it. Named, it is one image to TalkBack; unnamed, it is hidden.
 */
@Composable
private fun KozmosDialogMediaBox(media: KozmosDialogMedia, padding: Dp) {
    val bleed = if (media.bleed) padding else 0.dp
    Box(
        modifier = Modifier
            .layout { measurable, constraints ->
                // Wider than the padded column by the padding each side, and
                // drawn from the Surface's own edge and top.
                val extra = (bleed * 2).roundToPx()
                val placeable = measurable.measure(
                    constraints.copy(
                        minWidth = constraints.minWidth + extra,
                        maxWidth = constraints.maxWidth + extra
                    )
                )
                val top = bleed.roundToPx()
                layout(placeable.width - extra, placeable.height - top) {
                    placeable.place(-bleed.roundToPx(), -top)
                }
            }
            .fillMaxWidth()
            .then(
                if (media.label != null) {
                    Modifier.clearAndSetSemantics {
                        contentDescription = media.label
                        role = Role.Image
                    }
                } else {
                    Modifier.clearAndSetSemantics { }
                }
            )
    ) {
        media.content()
    }
    Spacer(modifier = Modifier.defaultMinSize(minHeight = KozmosDimensions.primitivesLayoutSpacing300))
}
