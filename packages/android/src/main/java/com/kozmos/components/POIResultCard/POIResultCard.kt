package com.kozmos.components.poiresultcard

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import com.kozmos.components.KozmosLiveStatusText
import com.kozmos.components.icon.KozmosPartMarks
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosPlaceButtons
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.LocalKozmosGuidanceForeground
import com.kozmos.components.surface.LocalKozmosSurfaceStyle
import com.kozmos.contracts.KozmosPOIAccessRestrictions
import com.kozmos.contracts.KozmosPOIAttributeKind
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.knownIconVector
import com.kozmos.components.poidetailpanel.POIDetailIcon
import androidx.compose.material3.Divider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalViewConfiguration
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.kozmos.contracts.KozmosPOIAvailability
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultAction
import com.kozmos.contracts.KozmosPOIResultActionPresentation
import com.kozmos.contracts.KozmosPOIHostActionPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.contracts.KozmosPOIServicePresentation
import com.kozmos.contracts.KozmosTravelTimeBand
import com.kozmos.contracts.KozmosTravelTimeTone
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.button.KozmosWithoutGenericClick
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.utils.KozmosSpokenPhrase
import com.kozmos.utils.kozmosLocalizedText
import com.kozmos.utils.kozmosSpokenText

/** Neutral SDK result presentation is the default; Legacy supports staged migration. */
enum class KozmosPOIResultPresentationStyle { Legacy, Sdk }
enum class KozmosPOIResultAppearance { Card, Row }

/** Preserves the previous full positional signature and trailing callback. */
@Composable
fun KozmosPOIResultCard(
    poi: KozmosPOIPresentation,
    result: KozmosPOIResultPresentation,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    featuredLabel: String = "Featured",
    currentFloorId: String? = null,
    selectionLabel: String? = null,
    actionsLabel: String = "Actions for this result",
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    numbered: Boolean = false,
    languageNotListedLabel: String,
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) = KozmosPOIResultCard(
    poi, result, onSelect, modifier, featuredLabel, currentFloorId, selectionLabel,
    actionsLabel, travelTimeBandLabels, numbered, languageNotListedLabel,
    KozmosPOIResultPresentationStyle.Sdk, onAction = onAction
)

/**
 * Folds the open `KozmosPOIResultGroup` around a result, whose members are
 * many: each result takes it as an action, so TalkBack does not pass every one
 * to reach Hide (decision 293). Set by the group; never a product's.
 */
internal val LocalKozmosPOIResultGroupHide = staticCompositionLocalOf<CustomAccessibilityAction?> { null }

/** Characters `encodeURIComponent` leaves untouched. */
private const val URI_COMPONENT_UNRESERVED =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.!~*'()"

/**
 * Stable identifier for a POI result, shared with map markers so a pin and its
 * list row can be kept in sync from one selection ID.
 *
 * Produces the same value as the web `getPOIResultDomId`, so an identifier
 * generated on any platform matches the other two.
 */
fun kozmosPOIResultIdentifier(poiId: String): String = buildString {
    append("poi-result-")
    for (byte in poiId.toByteArray(Charsets.UTF_8)) {
        val char = byte.toInt().toChar()
        if (byte >= 0 && URI_COMPONENT_UNRESERVED.indexOf(char) >= 0) {
            append(char)
        } else {
            append('%')
            append(((byte.toInt() and 0xFF) + 0x100).toString(16).substring(1).uppercase())
        }
    }
}

/**
 * A POI search/list result row.
 *
 * Mirrors the React `POIResultCard`. Selection is reported upward only; the
 * card renders exactly the state described by [poi] and [result].
 *
 * What it says keeps to its four corners (decision 359): the name at the top,
 * the logo in the top end corner, and the lines after the name and the time at
 * the foot. [KozmosPOIResultPresentationStyle.Legacy] has them in the middle.
 *
 * Actions without a handler are disabled. Pressing an action never selects the row.
 */
@Composable
fun KozmosPOIResultCard(
    poi: KozmosPOIPresentation,
    result: KozmosPOIResultPresentation,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    featuredLabel: String = "Featured",
    /** The floor the map shows: a result on it carries a dot before its floor. */
    currentFloorId: String? = null,
    selectionLabel: String? = null,
    actionsLabel: String = "Actions for this result",
    /**
     * The words for a walk shown as a band, when `result.travelEstimate.band`
     * is set (decision 50). English until the product gives its own, for one
     * band or all five.
     */
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    /**
     * Draw the result's number, `result.resultIndex`, in its tab: the number
     * its pin shows on the map. Off unless the product turns it on, for a list
     * whose pins are numbered, as quick access's are. The card draws the number
     * it is given and never renumbers. A featured result keeps its Featured tab
     * and shows no number, as its pin shows its logo; a number takes the place
     * of a badge. The number leads what TalkBack says ("2, Burger King"); a
     * [selectionLabel] replaces all of it.
     */
    numbered: Boolean = false,
    languageNotListedLabel: String = "Language not listed",
    presentationStyle: KozmosPOIResultPresentationStyle,
    appearance: KozmosPOIResultAppearance = KozmosPOIResultAppearance.Card,
    /**
     * Open the result's details: a second tap on the result within the
     * double-tap time, selected or not (decision 72, GAP-143). The first tap
     * selects at once, as without it; the second calls this once and is not
     * passed on as a second [onSelect], so the first tap's selection stands,
     * and a third quick tap does nothing. TalkBack's double tap is one
     * activation, so the row offers it as a custom action named [openLabel].
     * Without it every tap selects, as before, and there is no such action.
     */
    onOpen: ((String) -> Unit)? = null,
    /** Names the open action TalkBack offers on the row when [onOpen] is set. */
    openLabel: String = "Open details",
    /**
     * Runs one of the product's own actions, `result.hostActions` (GAP-028),
     * told its id and the POI's ID. They are drawn after `result.actions` in
     * the same row; without it they are drawn disabled. Before [onAction], so
     * that it stays the trailing lambda.
     */
    onHostAction: ((String, String) -> Unit)? = null,
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) {
    val trackEvent = LocalKozmosAnalytics.current
    val hideGroup = LocalKozmosPOIResultGroupHide.current
    val available = result.isAvailable
    val doubleTapTimeout = LocalViewConfiguration.current.doubleTapTimeoutMillis
    val tapGate = remember { KozmosResultTapGate() }
    // Only an available result opens, as only an available one selects.
    val open: (() -> Unit)? = if (onOpen != null && available) {
        {
            trackEvent(
                KozmosAnalyticsEvent(
                    component = "POIResultCard",
                    eventName = "poi_result_opened",
                    properties = mapOf(
                        "poiId" to poi.id,
                        "resultIndex" to result.resultIndex.toString()
                    )
                )
            )
            onOpen(poi.id)
        }
    } else {
        null
    }
    val sdk = presentationStyle == KozmosPOIResultPresentationStyle.Sdk
    // A result that cannot be chosen is grey, every word of it (decision
    // 301); the reason under it keeps its colour, being there to be read.
    val secondaryText = if (available) KozmosThemeTokens.primitivesColorsForeground400 else KozmosDisabled.Ink
    val interaction = remember { MutableInteractionSource() }
    val hovered by interaction.collectIsHoveredAsState()
    val tab = kozmosPOIResultTab(result, numbered, featuredLabel, presentationStyle)
    val numberText = if (sdk && numbered) result.resultIndex.toString() else (tab as? KozmosPOIResultTab.Number)?.number
    // The tab and the name's clearance grow with the reader's font size.
    val tabHeight = with(LocalDensity.current) { 16.sp.toDp() }

    // Shown only on the selected result: an action row on every card would be a
    // wall of buttons, and the tap that selects is the tap that asks.
    val visibleActions = if (result.selected && available) result.actions else emptyList()
    val visibleHostActions = if (result.selected && available) result.hostActions else emptyList()

    // The band's words when the product set a band (decision 50), the exact
    // minutes when it did not: the details card keeps those either way.
    val travelTimeText = result.travelEstimate?.let { estimate ->
        estimate.band?.let { band -> travelTimeBandLabels[band] ?: englishTravelTimeBandLabel(band) }
            ?: estimate.durationLabel
    }

    // What the time includes, "Includes security (about 8 min)", from the
    // estimate's breakdown (GAP-047): drawn under the time and said after it.
    val breakdownText = result.travelEstimate?.breakdownLabel

    // One generated line about this result, or nothing: an empty one is none.
    val summary = result.summary?.takeIf { it.isNotEmpty() }

    // The place's live status, apart from its opening hours (decision 241):
    // the result's, else the place's.
    val liveStatus = result.liveStatus ?: poi.liveStatus

    // A unit is narrower than a floor and a visitor is told both, so it leads
    // the line: "Unit 214 · Level 2 · Terminal 2" (GAP-022).
    val locationLabel = listOfNotNull(result.unitLabel, poi.locationLabel).filter { it.isNotEmpty() }.joinToString(" · ")
    val attributes = kozmosPOIResultAttributes(poi)

    // What TalkBack says for the row, phrase by phrase, in the web's order.
    // The name is in the language it is authored in and the summary in the
    // query's, which may not be the interface's (GAP-004, GAP-125).
    val basePhrases = if (selectionLabel != null) listOf(KozmosSpokenPhrase(selectionLabel)) else listOfNotNull(
        // The number leads the name, "2, Burger King": the tab that draws it
        // is left out of what TalkBack reads, so it is heard once.
        numberText?.let(::KozmosSpokenPhrase),
        (if (sdk && tab !is KozmosPOIResultTab.Number) tab?.words else null)?.let(::KozmosSpokenPhrase),
        KozmosSpokenPhrase(poi.name, result.nameLanguage),
        poi.categoryLabel?.let(::KozmosSpokenPhrase),
        KozmosSpokenPhrase(locationLabel),
        summary?.let { KozmosSpokenPhrase(it, result.summaryLanguage) },
        *attributes.map { KozmosSpokenPhrase(it.label) }.toTypedArray(),
        poi.availabilityLabel?.let(::KozmosSpokenPhrase),
        // Its words, and out of date its time with them (decision 241).
        liveStatus?.text?.let(::KozmosSpokenPhrase),
        travelTimeText?.let(::KozmosSpokenPhrase),
        breakdownText?.let(::KozmosSpokenPhrase),
        (if (available) null else result.unavailableReason)?.let(::KozmosSpokenPhrase)
    ).filter { it.text.isNotEmpty() }
    val languageDisclosure = languageNotListedLabel.takeIf { result.languageNotListed == true }
    val phrases = basePhrases + listOfNotNull(languageDisclosure?.let(::KozmosSpokenPhrase))
    // The row's words, given to TalkBack as its text in every row: a
    // description is a plain string, said all in the interface's voice, while
    // text keeps each tagged phrase's LocaleSpan (what Itinerary's steps and
    // ManoeuvreCard do for an instruction). One property whether or not a
    // phrase is tagged, so a product finds a row the same way for every
    // result; untagged, it is plain text.
    val spokenText = kozmosSpokenText(phrases)
    // The row says the whole result in its own words, so the texts drawn
    // inside it are left out of semantics. TalkBack reads a row's children
    // after the row's own words, every one of them: a drawn text left in
    // would be heard a second time, after the result or after the product's
    // selection label. The logo keeps its alt text, as the web's
    // button names itself from the logo too; the row keeps its click, state
    // and selection. Each is cleared around its text, not on it, so the
    // unmerged tree still holds every word the card draws.
    val saidByTheRow = Modifier.clearAndSetSemantics { }
    // The name and the summary take their direction from their own words, as
    // the web's dir="auto" does: an Arabic summary in an English card runs
    // right to left, its full stop and its ellipsis at its end, and a Latin
    // brand in an Arabic card left to right. Their lines still start at the
    // card's start, as every other line does; a start alignment would follow
    // the words' direction instead.
    val ownDirection = TextDirection.Content
    val cardStart = if (LocalLayoutDirection.current == LayoutDirection.Rtl) TextAlign.Right else TextAlign.Left

    val name: @Composable () -> Unit = {
        Text(
            // Drawn in its language too, so its glyphs are
            // that language's, as the web's lang does.
            text = kozmosLocalizedText(poi.name, result.nameLanguage),
            // 18 on React's `leading-tight`.
            style = kozmosTextStyle(18.sp, line = 22.5.sp, weight = FontWeight.Normal).copy(textDirection = ownDirection),
            textAlign = cardStart,
            color = if (available) KozmosInk.Default else KozmosDisabled.Ink,
            maxLines = if (sdk) Int.MAX_VALUE else 1,
            overflow = TextOverflow.Ellipsis
        )
    }
    // Everything the result says after its name.
    val lines: @Composable () -> Unit = {
        Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing25)) {
            poi.categoryLabel?.let { categoryLabel ->
                Text(
                    text = categoryLabel,
                    style = MaterialTheme.typography.bodyMedium,
                    color = secondaryText,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(
                    KozmosDimensions.primitivesLayoutSpacing50
                )
            ) {
                // A dot before the floor when it is the one the map
                // shows: a mark on the card, theme/600, as React's
                // bg-primary is (decision 59).
                if (currentFloorId != null && result.floorId == currentFloorId) {
                    Box(
                        modifier = Modifier
                            .size(KozmosDimensions.primitivesLayoutSpacing75)
                            .clip(CircleShape)
                            .background(if (available) KozmosThemeTokens.primitivesColorsTheme600 else KozmosDisabled.Ink)
                    )
                }
                Text(
                    text = locationLabel,
                    style = MaterialTheme.typography.bodyMedium,
                    color = secondaryText,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            summary?.let { line ->
                // One generated line about this result, as on the
                // web: two lines at most, since a summary that
                // grows moves the results below it (GAP-029).
                Text(
                    text = kozmosLocalizedText(line, result.summaryLanguage),
                    style = MaterialTheme.typography.bodyMedium.copy(textDirection = ownDirection),
                    textAlign = cardStart,
                    color = secondaryText,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing25)
                )
            }

            if (attributes.isNotEmpty()) POIResultAttributes(attributes, available)

            poi.availabilityLabel?.let { availabilityLabel ->
                Text(
                    text = availabilityLabel,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.SemiBold,
                    // Three tones, not two. "Closing soon" is a reason
                    // to hurry, so it cannot look like open; the place
                    // is still open, so it is not closed either. The
                    // emotions' text roles in every presentation, as
                    // React's are: the legacy one drew the success and
                    // alert Buttons' fills, words at 3.95:1 and 3.59:1.
                    color = if (!available) KozmosDisabled.Ink else when (poi.availability) {
                        KozmosPOIAvailability.Open -> KozmosThemeTokens.semanticsEmotionSuccessText
                        KozmosPOIAvailability.OpeningSoon,
                        KozmosPOIAvailability.ClosingSoon -> KozmosThemeTokens.semanticsEmotionAlertText
                        else -> secondaryText
                    },
                    // 4 under the line over it: the column's 2 and these.
                    modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing25)
                )
            }

            // In words with its emotion, as React's, under the
            // opening hours (decision 241).
            liveStatus?.let { status ->
                KozmosLiveStatusText(
                    status = status,
                    color = KozmosDisabled.Ink.takeIf { !available },
                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.SemiBold),
                    modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing25)
                )
            }
        }
    }
    // The walk, and what it includes 2 under it.
    val walk: (@Composable () -> Unit)? = travelTimeText?.let { time ->
        {
            Column(
                horizontalAlignment = Alignment.End,
                verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing25)
            ) {
                Box(saidByTheRow) {
                    Text(
                        text = time,
                        textAlign = if (sdk) TextAlign.End else TextAlign.Start,
                        style = MaterialTheme.typography.bodyMedium,
                        // Nearby in the success emotion's Text role, which
                        // reads at 4.5:1 or more on the card in both
                        // themes; every other band, and the exact minutes,
                        // in the card's text colour. The word is Nearby,
                        // so the colour is never the only signal.
                        color = if (!available) KozmosDisabled.Ink else when (result.travelEstimate?.band?.tone) {
                            KozmosTravelTimeTone.Success -> KozmosThemeTokens.semanticsEmotionSuccessText
                            KozmosTravelTimeTone.Neutral, null -> KozmosInk.Default
                        }
                    )
                }

                breakdownText?.let { includes ->
                    // Secondary text, as the location line is, kept narrow so
                    // the name keeps the row: longer words wrap, at the end,
                    // as on the web (GAP-047).
                    Box(saidByTheRow.widthIn(max = KozmosDimensions.primitivesLayoutSpacing1000)) {
                        Text(
                            text = includes,
                            style = MaterialTheme.typography.bodySmall,
                            color = secondaryText,
                            textAlign = TextAlign.End
                        )
                    }
                }
            }
        }
    }

    Surface(
        onClick = {
            // Disabled semantics actions must remain inert when invoked directly.
            if (!available) return@Surface
            // With onOpen, a second quick tap on this result opens it and a
            // third does nothing; the first is the selection, at once.
            if (open != null) {
                when (tapGate.tap(poi.id, doubleTapTimeout)) {
                    KozmosResultTapGate.Tap.Open -> return@Surface open()
                    KozmosResultTapGate.Tap.Ignore -> return@Surface
                    KozmosResultTapGate.Tap.Select -> Unit
                }
            }
            trackEvent(
                KozmosAnalyticsEvent(
                    component = "POIResultCard",
                    eventName = "poi_result_selected",
                    properties = mapOf(
                        "poiId" to poi.id,
                        "resultIndex" to result.resultIndex.toString(),
                        "featured" to result.featured.toString()
                    )
                )
            )
            onSelect(poi.id)
        },
        modifier = modifier
            .fillMaxWidth()
            .then(if (open != null) Modifier.timesTaps(tapGate) else Modifier)
            .hoverable(interaction, enabled = sdk && available)
            .semantics {
                text = spokenText
                selected = result.selected
                // TalkBack's double tap is the row's one activation, a
                // selection: opening is offered as an action of its own.
                val actions = listOfNotNull(open?.let { CustomAccessibilityAction(openLabel) { it(); true } }, hideGroup)
                if (actions.isNotEmpty()) customActions = actions
            },
        enabled = available,
        shape = RoundedCornerShape(if (appearance == KozmosPOIResultAppearance.Card) KozmosDimensions.semanticsRadiusControl else 0.dp),
        color = when {
            sdk && result.selected -> KozmosThemeTokens.semanticsResultSelectedSurface
            sdk && hovered -> KozmosThemeTokens.semanticsResultHoverSurface
            else -> KozmosThemeTokens.primitivesColorsBackground0
        },
        border = if (appearance == KozmosPOIResultAppearance.Row) null else BorderStroke(
            // The older look's chosen card has 1 more inside its line, over its
            // contents, which stand still.
            width = if (result.selected && !sdk) 2.dp else KozmosCorner.Edge,
            color = kozmosPOIResultCardEdge(selected = result.selected && !sdk, featured = tab is KozmosPOIResultTab.Featured)
        )
    ) {
        // A result is an opaque card of its own, in a list and as a group's
        // row, as React's `.kozmos-poi-result-card` and SwiftUI's card are:
        // what it holds doesn't read the glass around it. An out-of-date live
        // status is the card's grey, as its category and level lines are, and
        // a current one its emotion's Text role (decision 241).
        CompositionLocalProvider(
            LocalKozmosSurfaceStyle provides KozmosSurfaceStyle.Solid,
            LocalKozmosGuidanceForeground provides null
        ) {
            // A card's contents are inside its line; a row of a group has none.
            Box(if (appearance == KozmosPOIResultAppearance.Card) Modifier.kozmosInsideEdge() else Modifier) {
                Column(modifier = Modifier.fillMaxWidth()) {
                    if (sdk) {
                        POIResultCorners(
                            tab = tab?.let { { KozmosPOIResultTabView(it, result.selected, available = available, sdk = true, number = numberText) } },
                            name = { Box(saidByTheRow) { name() } },
                            lines = { Box(saidByTheRow) { lines() } },
                            logo = poi.logo?.let { { POILogo(poi = poi, available = available) } },
                            time = walk
                        )
                    } else {
                        // 80 tall: the prototype's row.
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .defaultMinSize(minHeight = KozmosDimensions.primitivesLayoutSizing1000)
                                .padding(
                                    start = KozmosDimensions.primitivesLayoutSpacing200,
                                    end = KozmosDimensions.primitivesLayoutSpacing200,
                                    top = if (tab != null) tabHeight + KozmosDimensions.primitivesLayoutSpacing100 else KozmosDimensions.primitivesLayoutSpacing150,
                                    bottom = KozmosDimensions.primitivesLayoutSpacing150
                                ),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)
                        ) {
                            Column(
                                modifier = Modifier.weight(1f).then(saidByTheRow),
                                verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing25)
                            ) {
                                name()
                                lines()
                            }

                            Column(
                                horizontalAlignment = Alignment.End,
                                verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
                            ) {
                                POILogo(poi = poi, available = available)
                                walk?.invoke()
                            }
                        }
                    }

                    languageDisclosure?.let { label ->
                        Box(
                            saidByTheRow.padding(
                                start = KozmosDimensions.primitivesLayoutSpacing200,
                                end = KozmosDimensions.primitivesLayoutSpacing200,
                                bottom = KozmosDimensions.primitivesLayoutSpacing150
                            )
                        ) {
                            Text(text = label, style = MaterialTheme.typography.bodyMedium, color = secondaryText)
                        }
                    }

                    if (visibleActions.isNotEmpty() || visibleHostActions.isNotEmpty()) {
                        Divider(color = KozmosThemeTokens.semanticsBorderSubtle)

                        @OptIn(ExperimentalLayoutApi::class)
                        FlowRow(
                            modifier = Modifier
                                .fillMaxWidth()
                                .semantics(mergeDescendants = true) { contentDescription = actionsLabel }
                                .padding(
                                    horizontal = KozmosDimensions.primitivesLayoutSpacing200,
                                    vertical = KozmosDimensions.primitivesLayoutSpacing150
                                ),
                            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
                            horizontalArrangement = Arrangement.spacedBy(
                                KozmosDimensions.primitivesLayoutSpacing100
                            )
                        ) {
                            KozmosPlaceButtons {
                                visibleActions.forEach { entry ->
                                    val canRun = !entry.disabled && onAction != null
                                    KozmosPOIResultActionButton(
                                        entry = entry,
                                        enabled = canRun,
                                        showsNavigationIcon = sdk && entry.action == KozmosPOIResultAction.Navigate,
                                        onClick = {
                                            if (canRun) {
                                                trackEvent(
                                                    KozmosAnalyticsEvent(
                                                        component = "POIResultCard",
                                                        eventName = "poi_result_action",
                                                        properties = mapOf(
                                                            "poiId" to poi.id,
                                                            "resultIndex" to result.resultIndex.toString(),
                                                            "action" to entry.action.value
                                                        )
                                                    )
                                                )
                                                onAction?.invoke(entry.action, poi.id)
                                            }
                                        }
                                    )
                                }
                                // The product's own, after the card's: reported as
                                // `host` with its id, so one event counts every action.
                                visibleHostActions.forEach { entry ->
                                    val canRun = !entry.disabled && onHostAction != null
                                    KozmosPOIResultHostActionButton(
                                        entry = entry,
                                        enabled = canRun,
                                        onClick = {
                                            if (canRun) {
                                                trackEvent(
                                                    KozmosAnalyticsEvent(
                                                        component = "POIResultCard",
                                                        eventName = "poi_result_action",
                                                        properties = mapOf(
                                                            "poiId" to poi.id,
                                                            "resultIndex" to result.resultIndex.toString(),
                                                            "action" to "host",
                                                            "hostActionId" to entry.id
                                                        )
                                                    )
                                                )
                                                onHostAction?.invoke(entry.id, poi.id)
                                            }
                                        }
                                    )
                                }
                            }
                        }
                    }

                    if (!available && result.unavailableReason != null) {
                        Divider(color = KozmosThemeTokens.semanticsBorderSubtle)

                        Box(
                            saidByTheRow.padding(
                                horizontal = KozmosDimensions.primitivesLayoutSpacing200,
                                vertical = KozmosDimensions.primitivesLayoutSpacing100
                            )
                        ) {
                            Text(text = result.unavailableReason, style = MaterialTheme.typography.bodySmall, color = KozmosThemeTokens.primitivesColorsForeground400)
                        }
                    }
                }
                if (tab != null && !sdk) {
                    KozmosPOIResultTabView(tab = tab, selected = result.selected, available = available, modifier = Modifier.align(Alignment.TopStart))
                }
            }
        }
    }
}

private enum class Corner { Tab, Name, Lines, Logo, Time }

/**
 * The SDK's row: what it says keeps to its four corners (decision 359), as
 * React's and SwiftUI's do. The name is 4 under the tab, or 12 from the top
 * with no tab; the logo is 16 from the top and from the end, whatever the
 * tab; the lines after the name and the time end 12 from the foot. 80 tall at
 * least, the tab included.
 *
 * The logo and the time take the width they need, up to half the row, and the
 * tab and the words have the rest: all of it when there is neither.
 */
@Composable
private fun POIResultCorners(
    tab: (@Composable () -> Unit)?,
    name: @Composable () -> Unit,
    lines: @Composable () -> Unit,
    logo: (@Composable () -> Unit)?,
    time: (@Composable () -> Unit)?
) = Layout(
    content = {
        tab?.let { Box(Modifier.layoutId(Corner.Tab)) { it() } }
        Box(Modifier.layoutId(Corner.Name)) { name() }
        Box(Modifier.layoutId(Corner.Lines)) { lines() }
        logo?.let { Box(Modifier.layoutId(Corner.Logo)) { it() } }
        time?.let { Box(Modifier.layoutId(Corner.Time)) { it() } }
    },
    modifier = Modifier.fillMaxWidth()
) { measurables, constraints ->
    val side = KozmosDimensions.primitivesLayoutSpacing200.roundToPx()
    val edge = KozmosDimensions.primitivesLayoutSpacing150.roundToPx()
    // As wide as it is given; with no width given, each part on one line.
    val given = constraints.maxWidth.takeIf { constraints.hasBoundedWidth }
    fun measured(part: Corner, width: Int?): Placeable? = measurables.firstOrNull { it.layoutId == part }
        ?.measure(Constraints(maxWidth = width?.coerceAtLeast(0) ?: Constraints.Infinity))

    val logoBox = measured(Corner.Logo, null)
    val timeBox = measured(Corner.Time, given?.let { it / 2 - side })
    val end = maxOf(logoBox?.width ?: 0, timeBox?.width ?: 0)
    // Up to the gap before the logo and the time, or the row's own end.
    val column = given?.let { if (end > 0) it - side - end - edge else it }
    val words = column?.let { it - side - if (end > 0) 0 else side }
    val tabBox = measured(Corner.Tab, column)
    val nameBox = measured(Corner.Name, words)
    val linesBox = measured(Corner.Lines, words)

    val top = tabBox?.let { it.height + KozmosDimensions.primitivesLayoutSpacing50.roundToPx() } ?: edge
    val start = top + (nameBox?.height ?: 0) + KozmosDimensions.primitivesLayoutSpacing25.roundToPx() + (linesBox?.height ?: 0) + edge
    val under = if (logoBox != null && timeBox != null) KozmosDimensions.primitivesLayoutSpacing100.roundToPx() else 0
    val ends = if (end > 0) side + (logoBox?.height ?: 0) + under + (timeBox?.height ?: 0) + edge else 0
    val height = constraints.constrainHeight(maxOf(KozmosDimensions.primitivesLayoutSizing1000.roundToPx(), start, ends))
    val width = given ?: maxOf(
        (tabBox?.width ?: 0) + if (end > 0) edge + end + side else 0,
        side + maxOf(nameBox?.width ?: 0, linesBox?.width ?: 0) + side + if (end > 0) edge + end else 0
    )
    layout(width, height) {
        tabBox?.placeRelative(0, 0)
        nameBox?.placeRelative(side, top)
        linesBox?.let { it.placeRelative(side, height - edge - it.height) }
        logoBox?.let { it.placeRelative(width - side - it.width, side) }
        timeBox?.let { it.placeRelative(width - side - it.width, height - edge - it.height) }
    }
}

/**
 * The card's one tab. What it says decides how it looks: Featured is the
 * CMS's word and the map acts on it too (its pin draws the logo), so it wins;
 * then the number, which pairs the result with its pin; then the badge, which
 * only says why the result is in the list.
 */
internal sealed class KozmosPOIResultTab {
    abstract val words: String

    data class Featured(override val words: String) : KozmosPOIResultTab()
    data class Number(val number: String) : KozmosPOIResultTab() {
        override val words: String get() = number
    }
    data class Badge(override val words: String) : KozmosPOIResultTab()
}

internal fun kozmosPOIResultTab(
    result: KozmosPOIResultPresentation,
    numbered: Boolean,
    featuredLabel: String,
    presentationStyle: KozmosPOIResultPresentationStyle = KozmosPOIResultPresentationStyle.Legacy
): KozmosPOIResultTab? = when {
    result.featured -> KozmosPOIResultTab.Featured(featuredLabel)
    presentationStyle == KozmosPOIResultPresentationStyle.Sdk && result.badge != null -> KozmosPOIResultTab.Badge(result.badge.label)
    numbered -> KozmosPOIResultTab.Number(result.resultIndex.toString())
    result.badge != null -> KozmosPOIResultTab.Badge(result.badge.label)
    else -> null
}

/** A tab's fill, words and edge. */
internal data class KozmosPOIResultTabPaint(val fill: Color, val ink: Color, val edge: Color?)

/**
 * The card's edge. Selected, the theme colour, whatever else the card is: the
 * web says selection with a ring beside the edge, and a native card has only
 * its edge to say it with. An edge is theme/600, as React's border-primary is
 * (decision 59); it was theme/500. Otherwise a featured card takes its tab's
 * accent (Olcay, 2026-09-29; the accent since decision 68), and every other
 * card the container edge: a number and a badge never recolour it.
 */
@Composable
internal fun kozmosPOIResultCardEdge(selected: Boolean, featured: Boolean): Color = when {
    selected -> KozmosThemeTokens.primitivesColorsTheme600
    featured -> KozmosThemeTokens.semanticsAccentFill
    else -> KozmosThemeTokens.semanticsBorderSubtle
}

/**
 * GAP-054. Featured is the accent under its own ink, for its words and its
 * star: the SDK's bright amber, #FAB735, under black unless the client sets
 * its accent (decision 68; it was the alert fill pair, decided 2026-09-29).
 * A number is quiet at rest, the card's own fill outlined in the container
 * edge with muted words, and, when the result is selected, the theme fill with
 * the theme foreground on it, the same in both themes, as the selected pin it
 * pairs with is (decisions 55 and 59). A badge is quiet: the muted fill and muted words,
 * with no star. Each pair reads at 4.5:1 or more in both themes, as on the web.
 */
@Composable
internal fun kozmosPOIResultTabPaint(tab: KozmosPOIResultTab, selected: Boolean): KozmosPOIResultTabPaint =
    when (tab) {
        is KozmosPOIResultTab.Featured -> KozmosPOIResultTabPaint(
            fill = KozmosThemeTokens.semanticsAccentFill,
            ink = KozmosThemeTokens.semanticsAccentOnfill,
            edge = null
        )
        is KozmosPOIResultTab.Number -> if (selected) {
            KozmosPOIResultTabPaint(
                fill = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle,
                ink = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle,
                edge = null
            )
        } else {
            KozmosPOIResultTabPaint(
                fill = KozmosThemeTokens.primitivesColorsBackground0,
                ink = KozmosThemeTokens.primitivesColorsForeground400,
                edge = KozmosThemeTokens.semanticsBorderSubtle
            )
        }
        is KozmosPOIResultTab.Badge -> KozmosPOIResultTabPaint(
            fill = KozmosThemeTokens.primitivesColorsBackground100,
            ink = KozmosThemeTokens.primitivesColorsForeground400,
            edge = null
        )
    }

/**
 * The one tab, inside the card's top-start corner. The parent supplies its
 * outer curve and top/start outline; only the inner bottom-end corner rounds.
 * Featured and a badge are read as
 * their words, as they always were; a number is left out of what TalkBack
 * reads, because it leads the result's own description.
 */
@Composable
private fun KozmosPOIResultTabView(
    tab: KozmosPOIResultTab,
    selected: Boolean,
    available: Boolean,
    modifier: Modifier = Modifier,
    sdk: Boolean = false,
    number: String? = null
) {
    val paint = if (available) {
        kozmosPOIResultTabPaint(tab, selected)
    } else {
        KozmosPOIResultTabPaint(KozmosDisabled.Fill, KozmosDisabled.Ink, KozmosDisabled.Edge)
    }
    val innerRadius = if (sdk) KozmosDimensions.semanticsRadiusControl else KozmosDimensions.primitivesLayoutSpacing100 - 1.dp
    val shape = RoundedCornerShape(bottomEnd = innerRadius)
    val tabHeight = with(LocalDensity.current) { (if (sdk) 20.sp else 16.sp).toDp() }
    Row(
        modifier = modifier
            .then(if (sdk || tab is KozmosPOIResultTab.Number) Modifier.clearAndSetSemantics { } else Modifier)
            .clip(shape)
            .background(paint.fill)
            .drawWithContent {
                drawContent()
                // A quiet number needs only the bottom/end outline. Drawing a
                // whole rounded border would duplicate the card's own edge.
                paint.edge?.let { edge ->
                    val stroke = 1.dp.toPx()
                    val half = stroke / 2
                    val radius = (innerRadius.toPx() - half).coerceAtLeast(0f)
                    val end = size.width - half
                    val bottom = size.height - half
                    val path = Path().apply {
                        moveTo(end, 0f)
                        lineTo(end, bottom - radius)
                        arcTo(Rect(end - 2 * radius, bottom - 2 * radius, end, bottom), 0f, 90f, false)
                        lineTo(0f, bottom)
                    }
                    val rightToLeft = layoutDirection == LayoutDirection.Rtl
                    withTransform({ if (rightToLeft) scale(-1f, 1f) }) {
                        drawPath(path, edge, style = Stroke(stroke))
                    }
                }
            }
            .heightIn(min = tabHeight)
            .padding(horizontal = if (sdk) 10.dp else KozmosDimensions.primitivesLayoutSpacing75, vertical = if (sdk) 1.dp else 0.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(if (sdk) 7.dp else KozmosDimensions.primitivesLayoutSpacing50)
    ) {
        if (sdk && number != null && tab !is KozmosPOIResultTab.Number) {
            Text(number, style = kozmosTextStyle(11.sp, line = 16.sp), color = paint.ink, maxLines = 1)
        }
        if (tab is KozmosPOIResultTab.Featured) {
            Icon(
                imageVector = KozmosPartMarks.StarFilled,
                contentDescription = null,
                tint = paint.ink,
                modifier = Modifier.size(10.dp)
            )
        }
        Text(
            text = tab.words,
            style = kozmosTextStyle(11.sp, line = if (sdk) 16.sp else 14.sp, weight = FontWeight.Normal),
            color = paint.ink,
            maxLines = if (sdk) Int.MAX_VALUE else 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

/**
 * [KozmosPOIResultCard] as 0.5.0 declared it: its parameters, in its order,
 * [onAction] last. A call that passes them by position still compiles, and so
 * does one that passes [onAction] as a trailing lambda: a parameter added
 * since, travelTimeBandLabels, sits before onAction so that the lambda stays
 * last, and this overload keeps the positional call. It draws the card the
 * full one does, with no words of its own for a walk shown as a band.
 */
@Composable
fun KozmosPOIResultCard(
    poi: KozmosPOIPresentation,
    result: KozmosPOIResultPresentation,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    featuredLabel: String = "Featured",
    currentFloorId: String? = null,
    selectionLabel: String? = null,
    actionsLabel: String = "Actions for this result",
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) {
    KozmosPOIResultCard(
        poi = poi,
        result = result,
        onSelect = onSelect,
        modifier = modifier,
        featuredLabel = featuredLabel,
        currentFloorId = currentFloorId,
        selectionLabel = selectionLabel,
        actionsLabel = actionsLabel,
        travelTimeBandLabels = emptyMap(),
        onAction = onAction
    )
}

/** Preserves every existing positional and trailing-action call. */
@Composable
fun KozmosPOIResultCard(
    poi: KozmosPOIPresentation,
    result: KozmosPOIResultPresentation,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    featuredLabel: String = "Featured",
    currentFloorId: String? = null,
    selectionLabel: String? = null,
    actionsLabel: String = "Actions for this result",
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    numbered: Boolean = false,
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) = KozmosPOIResultCard(
    poi, result, onSelect, modifier, featuredLabel, currentFloorId, selectionLabel,
    actionsLabel, travelTimeBandLabels, numbered, "Language not listed", onAction
)

/**
 * The full card as 0.10.0 declared it, [onAction] fourteenth and last. onOpen
 * and openLabel came after it in order but sit before it, so that [onAction]
 * stays the trailing lambda; this overload keeps the positional call.
 */
@Composable
fun KozmosPOIResultCard(
    poi: KozmosPOIPresentation,
    result: KozmosPOIResultPresentation,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    featuredLabel: String = "Featured",
    currentFloorId: String? = null,
    selectionLabel: String? = null,
    actionsLabel: String = "Actions for this result",
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    numbered: Boolean = false,
    languageNotListedLabel: String = "Language not listed",
    presentationStyle: KozmosPOIResultPresentationStyle,
    appearance: KozmosPOIResultAppearance = KozmosPOIResultAppearance.Card,
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) = KozmosPOIResultCard(
    poi, result, onSelect, modifier, featuredLabel, currentFloorId, selectionLabel,
    actionsLabel, travelTimeBandLabels, numbered, languageNotListedLabel, presentationStyle,
    appearance, onOpen = null, onAction = onAction
)

/**
 * The full card as 0.14.0 declared it, with no [onHostAction]: onHostAction
 * sits before [onAction], so that [onAction] stays the trailing lambda, and
 * this overload keeps the positional call.
 */
@Composable
fun KozmosPOIResultCard(
    poi: KozmosPOIPresentation,
    result: KozmosPOIResultPresentation,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    featuredLabel: String = "Featured",
    currentFloorId: String? = null,
    selectionLabel: String? = null,
    actionsLabel: String = "Actions for this result",
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    numbered: Boolean = false,
    languageNotListedLabel: String = "Language not listed",
    presentationStyle: KozmosPOIResultPresentationStyle,
    appearance: KozmosPOIResultAppearance = KozmosPOIResultAppearance.Card,
    onOpen: ((String) -> Unit)? = null,
    openLabel: String = "Open details",
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) = KozmosPOIResultCard(
    poi, result, onSelect, modifier, featuredLabel, currentFloorId, selectionLabel,
    actionsLabel, travelTimeBandLabels, numbered, languageNotListedLabel, presentationStyle,
    appearance, onOpen, openLabel, onHostAction = null, onAction = onAction
)

/** The bands' words, and the only English the card holds for them. */
internal fun englishTravelTimeBandLabel(band: KozmosTravelTimeBand): String = when (band) {
    KozmosTravelTimeBand.Nearby -> "Nearby"
    KozmosTravelTimeBand.OneToTwoMinutes -> "1–2 min"
    KozmosTravelTimeBand.TwoToFiveMinutes -> "2–5 min"
    KozmosTravelTimeBand.FiveToTenMinutes -> "5–10 min"
    KozmosTravelTimeBand.MoreThanTenMinutes -> "More than 10 min"
}

/**
 * One action on a selected result.
 *
 * Its own composable so the card's body stays readable, and so the button's
 * own click target is unambiguous: the row above it is the select target, and
 * a nested clickable that shared its semantics would be unreachable to
 * TalkBack even while it drew on screen.
 */
@Composable
private fun KozmosPOIResultActionButton(
    entry: KozmosPOIResultActionPresentation,
    enabled: Boolean,
    showsNavigationIcon: Boolean,
    onClick: () -> Unit
) {
    KozmosWithoutGenericClick {
        KozmosButton(
            onClick = onClick,
            modifier = Modifier.kozmosDrawnHeight(),
            enabled = enabled,
            variant = if (entry.primary) KozmosButtonVariant.Default else KozmosButtonVariant.Outline,
            emotion = if (entry.primary) KozmosButtonEmotion.Themed else KozmosButtonEmotion.Neutral,
        ) {
            if (showsNavigationIcon) KozmosIcon("navigation-pointer-01")
            Text(text = entry.label)
        }
    }
}

/**
 * One of the product's own actions on a selected result (GAP-028): an
 * outlined button with its words and, where Kozmos draws the name, its icon
 * before them, which TalkBack does not read. A name Kozmos does not know
 * draws no icon, never the stand-in.
 */
@Composable
private fun KozmosPOIResultHostActionButton(
    entry: KozmosPOIHostActionPresentation,
    enabled: Boolean,
    onClick: () -> Unit
) {
    KozmosWithoutGenericClick {
        KozmosButton(
            onClick = onClick,
            modifier = Modifier.kozmosDrawnHeight(),
            enabled = enabled,
            variant = KozmosButtonVariant.Outline,
            emotion = KozmosButtonEmotion.Neutral,
        ) {
            val iconName = entry.iconName
            if (iconName != null && knownIconVector(iconName) != null) KozmosIcon(iconName)
            Text(text = entry.label)
        }
    }
}

@Composable
private fun POILogo(poi: KozmosPOIPresentation, available: Boolean) {
    // The logo when there is one, 48 at radius Control; nothing otherwise.
    val logo = poi.logo ?: return
    AsyncImage(
        model = logo.src,
        contentDescription = logo.alt,
        contentScale = ContentScale.Fit,
        modifier = Modifier
            .size(KozmosDimensions.primitivesLayoutSizing600)
            .border(KozmosCorner.Edge, KozmosThemeTokens.semanticsBorderSubtle, RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
            .clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
            .alpha(KozmosDisabled.pictureAlpha(available, KozmosDisabled.ResultPicture))
    )
}

/**
 * What the card draws as chips: the place's services, its access restriction
 * first, which arrives as its own labelled field and is marked as what it is.
 */
internal fun kozmosPOIResultAttributes(poi: KozmosPOIPresentation): List<KozmosPOIServicePresentation> {
    val restriction = poi.accessRestrictionsLabel
        ?.takeIf { it.isNotEmpty() && poi.accessRestrictions == KozmosPOIAccessRestrictions.Present }
        ?.let { KozmosPOIServicePresentation(id = "${poi.id}-restriction", label = it, kind = KozmosPOIAttributeKind.Restriction) }
    return listOfNotNull(restriction) + poi.services.orEmpty()
}

/**
 * A place's attributes, small chips that wrap, as the web's. A restriction is
 * the one drawn apart, in the warning colours: it is why a visitor cannot go,
 * not something the place offers.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun POIResultAttributes(attributes: List<KozmosPOIServicePresentation>, available: Boolean) {
    FlowRow(
        // 6 under the line above it: the column's 2 and these 4.
        modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing50),
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50),
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50)
    ) {
        attributes.forEach { attribute ->
            val restricts = available && attribute.kind == KozmosPOIAttributeKind.Restriction
            val warning = KozmosThemeTokens.primitivesColorsEmotionalAlert800
            val ink = when {
                !available -> KozmosDisabled.Ink
                restricts -> KozmosThemeTokens.semanticsEmotionAlertText
                else -> KozmosThemeTokens.primitivesColorsForeground400
            }
            Row(
                modifier = Modifier
                    .background(
                        when {
                            !available -> KozmosDisabled.Fill
                            restricts -> warning.copy(alpha = 0.1f)
                            else -> KozmosThemeTokens.primitivesColorsBackground100
                        },
                        CircleShape
                    )
                    .border(1.dp, if (restricts) warning.copy(alpha = 0.5f) else KozmosThemeTokens.semanticsBorderSubtle, CircleShape)
                    .padding(
                        // The web's 8 and 2, inside its 1 edge.
                        horizontal = KozmosDimensions.primitivesLayoutSpacing100 + 1.dp,
                        vertical = KozmosDimensions.primitivesLayoutSpacing25 + 1.dp
                    ),
                horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50),
                verticalAlignment = Alignment.CenterVertically
            ) {
                POIDetailIcon(
                    url = attribute.iconUrl,
                    monochrome = attribute.iconMonochrome,
                    size = KozmosDimensions.primitivesLayoutSpacing150,
                    tint = ink,
                    fallback = null
                )
                Text(
                    text = attribute.label,
                    style = MaterialTheme.typography.labelMedium,
                    color = ink,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}
