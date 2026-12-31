package com.kozmos.components.link

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.text.InlineTextContent
import androidx.compose.foundation.text.appendInlineContent
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.Placeholder
import androidx.compose.ui.text.PlaceholderVerticalAlign
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.em
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosInk
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosThemeTokens

/**
 * How much a [KozmosLink] stands out, React's `variant`: [Default] in the
 * theme's colour, [Subtle] in the muted one, for a link among many or in
 * small print.
 */
enum class KozmosLinkVariant { Default, Subtle }

/**
 * Medium, underlined text in the theme colour, at the size of the text round
 * it; a press calls [onClick].
 *
 * @param external The link leaves the app (GAP-202, decision 122): Pointr's
 *   new-tab icon, `link-external-01`, after its last word, in its colour and
 *   the text's size, and [externalLabel] as the click's label. Where it goes
 *   is still [onClick]'s.
 * @param externalLabel The click's label when [external], which TalkBack
 *   reads as "Double-tap to open in your browser": "open in your browser" by
 *   default. Pass the product's own words; empty, TalkBack says its own.
 * @param variant [KozmosLinkVariant.Subtle] is muted, foreground/400, and in
 *   full ink under a pointer (GAP-433). It is underlined too: colour alone
 *   does not tell a link from the words round it.
 */
@Composable
fun KozmosLink(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    external: Boolean = false,
    externalLabel: String = "open in your browser",
    // Last, so a call by position still compiles.
    variant: KozmosLinkVariant = KozmosLinkVariant.Default
) {
    val press = kozmosLinkClick(onClick = onClick)
    val source = remember { MutableInteractionSource() }
    val hovered by source.collectIsHoveredAsState()
    // Theme-coloured text on a surface is theme/600, as React's is
    // (decision 59): theme/500 read 3.13:1 on the dark greys.
    val color = when {
        variant == KozmosLinkVariant.Default -> KozmosThemeTokens.primitivesColorsTheme600
        hovered -> KozmosInk.Default
        else -> KozmosThemeTokens.primitivesColorsForeground400
    }
    if (!external) {
        Text(
            text = text,
            color = color,
            fontWeight = FontWeight.Medium,
            textDecoration = TextDecoration.Underline,
            modifier = modifier.clickable(source, LocalIndication.current, onClick = press)
        )
        return
    }
    val mirrored = LocalLayoutDirection.current == LayoutDirection.Rtl
    Text(
        // A no-break space joins the icon to the last word, so the icon never
        // starts a line alone, and is the gap before it. The icon stands in
        // for a word joiner, which TalkBack does not read. The line is under
        // the words alone, not on through the gap to the icon.
        text = buildAnnotatedString {
            withStyle(SpanStyle(textDecoration = TextDecoration.Underline)) { append(text) }
            append('\u00A0')
            appendInlineContent(EXTERNAL_ICON, alternateText = "\u2060")
        },
        inlineContent = mapOf(
            EXTERNAL_ICON to InlineTextContent(
                // The text's size, centred on its line, as React's 1em icon is.
                Placeholder(1.em, 1.em, PlaceholderVerticalAlign.TextCenter)
            ) {
                Icon(
                    imageVector = KozmosPointrIcons.LinkExternal01,
                    contentDescription = null,
                    tint = color,
                    // It points to the link's end: mirrored right to left, as
                    // Material's AutoMirrored OpenInNew is.
                    modifier = Modifier.fillMaxSize().scale(scaleX = if (mirrored) -1f else 1f, scaleY = 1f)
                )
            }
        ),
        color = color,
        fontWeight = FontWeight.Medium,
        modifier = modifier.clickable(source, LocalIndication.current, onClickLabel = externalLabel.ifEmpty { null }, onClick = press)
    )
}

/**
 * [onClick], after telling analytics that a link was pressed, as React's Link
 * does. [href] is where it goes, told where the part knows it: [KozmosLink]
 * leaves that to its app.
 */
@Composable
internal fun kozmosLinkClick(href: String? = null, onClick: () -> Unit): () -> Unit {
    val trackEvent = LocalKozmosAnalytics.current
    return {
        trackEvent(KozmosAnalyticsEvent(component = "Link", eventName = "link_clicked", properties = href?.let { mapOf("href" to it) }))
        onClick()
    }
}

/** The inline content's key for the new-tab icon. */
internal const val EXTERNAL_ICON = "kozmos-link-external"
