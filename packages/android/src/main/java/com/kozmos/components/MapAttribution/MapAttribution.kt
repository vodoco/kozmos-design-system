package com.kozmos.components.mapattribution

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.font.FontWeight
import com.kozmos.components.adaptivemapshell.LocalKozmosMapAttributionCompact
import com.kozmos.components.adaptivemapshell.LocalKozmosMapShellBottomSheet
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.R
import com.kozmos.components.surface.KozmosInk
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import com.kozmos.components.link.kozmosLinkClick
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import com.kozmos.utils.kozmosSafeLink

enum class KozmosMapAttributionAppearance { Map, Surface }

/**
 * How far the credits on a map reach below the box they report. A map shell
 * draws its controls and status over them, level with their bottom (decision
 * 296), and TalkBack is not given a node that others cover whole, nor
 * anything inside it: the sliver keeps the links reachable.
 */
private val CreditsOverhang = 1.dp

/** Ordered presentation data, supplied by the host; IDs must be unique. */
data class KozmosMapAttributionCredit(val id: String, val label: String, val href: String? = null) {
    internal val destination: String?
        get() = kozmosSafeLink(href)
}

/**
 * Whether the credits are drawn (decision 246), React's
 * `mapAttributionShowsCredits`: unset, they show unless a brand is drawn on a
 * phone, where the attribution is the Pointr logo alone.
 */
internal fun kozmosMapAttributionShowsCredits(showCredits: Boolean?, brand: Boolean, phone: Boolean): Boolean =
    showCredits ?: (!brand || !phone)

/** What [KozmosMapAttribution] draws: its brand, its credit line, both or neither. */
internal data class KozmosMapAttributionDrawn(val brand: Boolean, val credits: Boolean)

/**
 * With no room (`compact`) the attribution gives way: the brand alone beside a
 * side panel or with no brand drawn (decision 58), and on a phone the whole of
 * it while its brand shows (decision 246).
 */
internal fun kozmosMapAttributionDrawn(
    showBrand: Boolean,
    showCredits: Boolean?,
    hasCredits: Boolean,
    compact: Boolean,
    phone: Boolean
): KozmosMapAttributionDrawn {
    val credits = hasCredits && kozmosMapAttributionShowsCredits(showCredits, showBrand, phone)
    // The box that gives way whole: a brand with no credits, or on a phone the
    // brand with the credits under it.
    val whole = !credits || (showBrand && phone)
    if (compact && whole) return KozmosMapAttributionDrawn(brand = false, credits = false)
    return KozmosMapAttributionDrawn(brand = showBrand && !compact, credits = credits)
}

/**
 * Provider-neutral credits and optional approved brand content.
 * Hiding the brand never hides credits. No SDK detection, dates or provider copy.
 * An omitted brand uses bundled Pointr artwork. The host owns replacement assets,
 * placement, destinations and deduplication.
 *
 * On a phone an attribution that draws its brand is the Pointr logo alone (decision 246):
 * the credits under it are an option the product turns on with [showCredits]. A product
 * whose map data's licence asks for a visible credit (OpenStreetMap's, for one) turns them
 * on. With [showCredits] unset (null) they show with no brand drawn, and anywhere but a
 * phone; `false` turns them off everywhere. A phone is `KozmosAdaptiveMapShell`'s
 * bottom-sheet layout in a shell, and a compact window width (under 600dp) outside one.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun KozmosMapAttribution(
    credits: List<KozmosMapAttributionCredit>,
    modifier: Modifier = Modifier,
    brand: (@Composable () -> Unit)? = null,
    showBrand: Boolean = true,
    label: String = "Map attribution",
    appearance: KozmosMapAttributionAppearance = KozmosMapAttributionAppearance.Map,
    showCredits: Boolean? = null
) {
    // A phone: the shell's bottom-sheet layout, as React's reads its shell's
    // presentation; outside one, where there is no layout to read, a compact
    // window width.
    val phone = LocalKozmosMapShellBottomSheet.current ?: (LocalConfiguration.current.screenWidthDp < 600)
    // In a map shell with no room for the whole attribution, it gives way:
    // beside a side panel, and with no brand drawn, the brand first, and the
    // credits keep their full height (decision 58); on a phone the logo never
    // gives way to the credits, and the whole attribution gives way while its
    // brand shows, as a logo alone always has (decision 246).
    val drawn = kozmosMapAttributionDrawn(
        showBrand, showCredits, credits.isNotEmpty(), LocalKozmosMapAttributionCompact.current, phone
    )
    if (!drawn.brand && !drawn.credits) return
    val shownCredits = if (drawn.credits) credits else emptyList()
    val uriHandler = LocalUriHandler.current
    Column(
        modifier = modifier
            .then(if (appearance == KozmosMapAttributionAppearance.Surface)
                Modifier.background(KozmosThemeTokens.primitivesColorsBackground0, RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
                else if (shownCredits.isNotEmpty()) Modifier.layout { measurable, constraints ->
                    val whole = measurable.measure(constraints)
                    layout(whole.width, whole.height - CreditsOverhang.roundToPx()) { whole.place(0, 0) }
                } else Modifier)
            .padding(
                start = KozmosDimensions.primitivesLayoutSpacing100,
                top = KozmosDimensions.primitivesLayoutSpacing100,
                end = KozmosDimensions.primitivesLayoutSpacing100,
                bottom = if (appearance == KozmosMapAttributionAppearance.Surface) KozmosDimensions.primitivesLayoutSpacing100 else 0.dp
            )
            .semantics { paneTitle = label; isTraversalGroup = true },
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50)
    ) {
        if (drawn.brand) {
            if (brand != null) brand() else Image(
                painter = painterResource(R.drawable.kozmos_pointr_logo),
                contentDescription = "Pointr",
                modifier = Modifier.size(width = 98.dp, height = 34.dp)
            )
        }
        if (shownCredits.isNotEmpty()) {
          // The line is only as wide as the credits, so a press beside them is
          // the map's, and centred; wider than the map, it scrolls.
          Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.TopCenter) {
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState())
                    .padding(start = 2.dp, top = 2.dp, end = 2.dp,
                        bottom = if (appearance == KozmosMapAttributionAppearance.Surface) 2.dp else CreditsOverhang),
                horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50, Alignment.CenterHorizontally)
            ) {
                shownCredits.forEach { credit ->
                    val destination = credit.destination
                    // 11 on 14, a link's medium.
                    val words = kozmosTextStyle(11.sp, weight = if (destination == null) FontWeight.Normal else FontWeight.Medium)
                    Box(
                        modifier = Modifier
                            .then(if (destination != null) Modifier.clickable(role = Role.Button, onClick = kozmosLinkClick(destination) { uriHandler.openUri(destination) }) else Modifier),
                        contentAlignment = Alignment.Center
                    ) {
                        // Decorative copies share the foreground's measured bounds,
                        // font and wrapping, but expose no duplicate semantics/actions.
                        if (appearance == KozmosMapAttributionAppearance.Map) {
                            val width = KozmosDimensions.semanticsMapAttributionHaloWidth
                            val offsets = listOf(-1 to -1, 0 to -1, 1 to -1, -1 to 0, 1 to 0, -1 to 1, 0 to 1, 1 to 1)
                            for ((x, y) in offsets) {
                                Text(
                                    text = credit.label,
                                    modifier = Modifier.matchParentSize().offset(width * x, width * y).clearAndSetSemantics {},
                                    style = words,
                                    maxLines = 1, softWrap = false,
                                    color = KozmosThemeTokens.semanticsMapAttributionHalo,
                                    textAlign = TextAlign.Center,
                                    textDecoration = if (destination != null) TextDecoration.Underline else null
                                )
                            }
                        }
                        Text(
                            text = credit.label,
                            style = words,
                            maxLines = 1, softWrap = false,
                            color = if (appearance == KozmosMapAttributionAppearance.Map) KozmosThemeTokens.semanticsMapAttributionText else KozmosInk.Default,
                            textAlign = TextAlign.Center,
                            textDecoration = if (destination != null) TextDecoration.Underline else null
                        )
                    }
                }
            }
          }
        }
    }
}
