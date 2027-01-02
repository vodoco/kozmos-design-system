package com.kozmos.components.manoeuvrecard

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.contentColorFor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import com.kozmos.components.adaptivemapshell.LocalKozmosMapBar
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosShadowedSurface
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.components.directionstep.icon
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.LocalKozmosSurfaceStyle
import com.kozmos.components.surface.LocalKozmosGuidanceForeground
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.contracts.KozmosInstructionPart
import com.kozmos.utils.instructionAnnotatedText
import com.kozmos.utils.hasSpeechLanguage
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.ui.tooling.preview.Preview
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.kozmosNamedRegion

/** What TalkBack hears for the closed card: the instruction, then the detail. */
fun manoeuvreDescription(instruction: String, detail: String?): String =
    if (detail.isNullOrEmpty()) instruction else "$instruction, $detail"

/**
 * The lines the instruction is cut at: none, unless the product asks for one
 * line or more.
 */
internal fun manoeuvreInstructionLineLimit(lines: Int?): Int? = lines?.takeIf { it >= 1 }

/** The grip's strength on the theme fill, a share of the guidance foreground (decision 74). */
private const val GripForegroundAlpha = 0.62f

/** The grip, 36 × 5, and its target's least height. */
private val GripHeight = 5.dp
private val GripTarget = 48.dp

/**
 * How far the grip's target reaches above the 21 the card keeps under the
 * content (the 12 gap, the grip and the 4 under it): its 48 less those 21.
 * Closed, it reaches over the instruction row's foot; open, over a fixed
 * space this tall under the itinerary, never over the itinerary itself.
 */
internal val ManoeuvreGripOverlap: Dp =
    GripTarget - (KozmosDimensions.primitivesLayoutSpacing150 + GripHeight + KozmosDimensions.primitivesLayoutSpacing50)

/**
 * Lays its node out [grip] tall while what follows in the chain, the target,
 * is measured [target] tall and placed so its bottom is [below] under the
 * node's: the card's bottom edge. The target reaches up from there, over
 * whatever sits above, and never down past the card; at 48 it needs none of
 * Compose's own widening of a small target, which reaches both ways.
 */
private fun Modifier.gripTarget(grip: Dp, below: Dp, target: Dp): Modifier = layout { measurable, constraints ->
    val targetHeight = target.roundToPx()
    val placeable = measurable.measure(constraints.copy(minHeight = targetHeight, maxHeight = targetHeight))
    val height = constraints.constrainHeight(grip.roundToPx())
    layout(constraints.constrainWidth(placeable.width), height) {
        placeable.place(0, height + below.roundToPx() - placeable.height)
    }
}

/**
 * From this width the card is the large one (decision 235, 2 Dec 2026): a
 * 375dp phone's card, 16 in from each side. Read on the card's own outer
 * width, so a split screen or a narrow column gets the size its card has room
 * for, not the device's. The web reads the same threshold on the card's
 * content box, 311, 16 less at each side.
 */
internal val ManoeuvreLargeFromWidth = 343.dp

/**
 * The large card's words (decision 235): the instruction 24sp medium on a
 * 30sp line, the detail 17sp on 22sp. Literals, as the web's are: off the
 * type scale, as the status pill's 12/15 are. In sp, so they grow with the
 * reader's font size.
 */
internal val ManoeuvreLargeInstructionSize = 24.sp
internal val ManoeuvreLargeInstructionLineHeight = 30.sp
internal val ManoeuvreLargeDetailSize = 17.sp
internal val ManoeuvreLargeDetailLineHeight = 22.sp

/**
 * The compact card's words, below 343dp (GAP-339): the instruction 20sp
 * semibold on a 25sp line, the detail 14sp on 20sp, the web's and SwiftUI's,
 * the component contract's `compact` block. The instruction was Material's
 * title large, 22sp on 28sp; the detail was already body medium's 14 on 20,
 * and is held here so the contract can pin it.
 */
internal val ManoeuvreCompactInstructionSize = 20.sp
internal val ManoeuvreCompactInstructionLineHeight = 25.sp
internal val ManoeuvreCompactDetailSize = 14.sp
internal val ManoeuvreCompactDetailLineHeight = 20.sp

/**
 * Whether a card at full width on a screen [screenWidthDp] wide, 16 in from
 * each side as the shell places it, is the large one: the card's size before
 * it has been laid out.
 */
internal fun manoeuvreCardIsLargeOnScreen(screenWidthDp: Int): Boolean =
    (screenWidthDp - 32).dp >= ManoeuvreLargeFromWidth

/** The parts of the manoeuvre card that can hold focus. */
internal enum class ManoeuvreCardPart { Instruction, Itinerary, Bar }

/** Theme guidance is opaque; Background uses the chosen solid/glass surface. */
enum class KozmosManoeuvreAppearance { Theme, Background }

/**
 * Where focus goes as the card opens or closes, from the part it was on: null
 * leaves it where it is. Opening takes the instruction away, so focus on it
 * moves to Hide, the grab bar, in its place; closing takes the itinerary
 * away and silences the bar, so focus on either moves to the instruction.
 * Focus anywhere else was not in what changed. On the web the scrolling
 * itinerary takes focus as the card opens; here the itinerary is no stop of
 * its own — a focusable box around its steps would be a silent stop for
 * TalkBack — so Hide, the control that took the instruction's place, does.
 */
internal fun manoeuvreCardFocusAfter(expanded: Boolean, from: ManoeuvreCardPart?): ManoeuvreCardPart? =
    when {
        expanded && from == ManoeuvreCardPart.Instruction -> ManoeuvreCardPart.Bar
        !expanded && (from == ManoeuvreCardPart.Bar || from == ManoeuvreCardPart.Itinerary) -> ManoeuvreCardPart.Instruction
        else -> null
    }

/**
 * The current manoeuvre, floating over the map during navigation: its arrow,
 * the instruction, how far and how long, and a grab bar that opens the full
 * itinerary in its place. The card owns the toggle and what TalkBack hears
 * of it; the itinerary it opens into is the caller's — `KozmosItinerary`, in
 * the products — so the card never decides what a route is made of. Open,
 * the card is as tall as the itinerary up to `maxItineraryHeight`, past
 * which the itinerary scrolls: a long route must not cover the map.
 *
 * The card sizes itself by its own width, not by the device (decision 235):
 * from 343dp wide — a 375dp phone's card — it is large, the instruction 24sp
 * medium on a 30sp line, the detail 17sp on 22sp and the arrow 40dp in a 40dp
 * box; below that it is compact, the web's compact card on every platform
 * (GAP-339): the instruction 20sp semibold on a 25sp line, the detail 14sp on
 * 20sp and the arrow 24dp in a 32dp box. The width read is the card's own, as
 * it is laid out.
 *
 * The instruction shows whole, and the card grows with it (GAP-094): two
 * lines cut ordinary instructions short of the level, the side, or in German
 * the turn itself. [instructionLines] sets a limit for a product that wants
 * one: the most lines drawn before an ellipsis; under one line is no limit.
 * TalkBack hears the whole instruction either way.
 *
 * Focus goes with the disclosure (review T4): focus on the part that the
 * change takes away moves to the part in its place — see
 * [manoeuvreCardFocusAfter] — whether a keyboard, TalkBack or the product
 * opened or closed the card. A tap moves no focus, and focus anywhere else
 * stays where it is.
 *
 * [instructionLines] sits after 0.5.0's parameters and before [itinerary],
 * so the itinerary stays last for a trailing lambda; the overload below
 * keeps 0.5.0's positional call.
 *
 * The card is theme-filled unless [surface] is given: a surface named, as a
 * 0.5.0 call that passed Glass named it, is the background appearance on
 * that surface (D6). The overloads that take a [KozmosManoeuvreAppearance]
 * follow the appearance named, whatever the surface.
 */
@Composable
fun KozmosManoeuvreCard(
    type: KozmosDirectionKind,
    instruction: List<KozmosInstructionPart>,
    expanded: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier = Modifier,
    detail: String? = null,
    expandLabel: String = "Show itinerary",
    collapseLabel: String = "Hide itinerary",
    manoeuvreLabel: String = "Current manoeuvre",
    maxItineraryHeight: Dp = 320.dp,
    surface: KozmosSurfaceStyle? = null,
    instructionLines: Int? = null,
    // The open itinerary's name, as React's `itineraryLabel` (decision 271).
    itineraryLabel: String = "Itinerary",
    itinerary: @Composable () -> Unit
) = KozmosManoeuvreCard(type, instruction, expanded, onToggle,
    // Null is what the caller left out: only a surface named turns the theme fill off.
    if (surface == null) KozmosManoeuvreAppearance.Theme else KozmosManoeuvreAppearance.Background,
    modifier, detail, expandLabel, collapseLabel, manoeuvreLabel, maxItineraryHeight,
    surface ?: KozmosSurfaceStyle.Solid, instructionLines, itineraryLabel, itinerary)

/** Explicit appearance without changing the released positional argument order. */
@Composable
fun KozmosManoeuvreCard(
    type: KozmosDirectionKind,
    instruction: List<KozmosInstructionPart>,
    expanded: Boolean,
    onToggle: () -> Unit,
    appearance: KozmosManoeuvreAppearance,
    modifier: Modifier = Modifier,
    detail: String? = null,
    expandLabel: String = "Show itinerary",
    collapseLabel: String = "Hide itinerary",
    manoeuvreLabel: String = "Current manoeuvre",
    maxItineraryHeight: Dp = 320.dp,
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    instructionLines: Int? = null,
    // The open itinerary's name, as React's `itineraryLabel` (decision 271).
    itineraryLabel: String = "Itinerary",
    itinerary: @Composable () -> Unit
) {
    val themed = appearance == KozmosManoeuvreAppearance.Theme
    // The theme appearance is the theme fill, and everything on it — the
    // words, the mark, the grab bar, an itinerary — the theme foreground,
    // white in both themes (decision 59). It was theme/600 with
    // foreground/1000, which turned black on it in the dark.
    val guidanceForeground = if (themed) KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle else null
    val hasLanguage = instruction.hasSpeechLanguage()
    val instructionFocus = remember { FocusRequester() }
    val barFocus = remember { FocusRequester() }
    // The part that has input focus, the keyboard's.
    var focused by remember { mutableStateOf<ManoeuvreCardPart?>(null) }
    // Read as the card recomposes for a change of `expanded`, while the part
    // that held focus is still there: once the change is applied the
    // instruction may be gone, and its focus with it.
    val focusedAtChange = remember(expanded) { focused }
    // An accessibility service (TalkBack, Switch Access) acts on the part its
    // own focus is on, and gives it no input focus: the part it opened or
    // closed the card from is where its focus was.
    var focusAfterToggle by remember { mutableStateOf<ManoeuvreCardPart?>(null) }
    fun toggleFromService(part: ManoeuvreCardPart) {
        focusAfterToggle = manoeuvreCardFocusAfter(!expanded, part)
        onToggle()
    }
    LaunchedEffect(expanded) {
        // Moving input focus is what TalkBack follows too: Compose says
        // TYPE_VIEW_FOCUSED as a node takes it.
        when (focusAfterToggle ?: manoeuvreCardFocusAfter(expanded, focusedAtChange)) {
            ManoeuvreCardPart.Bar -> barFocus.requestFocus()
            ManoeuvreCardPart.Instruction -> instructionFocus.requestFocus()
            else -> Unit
        }
        focusAfterToggle = null
    }
    // Whether the card is the large one (decision 235): its own width, read
    // back after it is laid out, in whole pixels as it is laid out, so 343dp
    // at a density that makes it a fraction of a pixel is the card's 343 all
    // the same. Its sizes change only its height, so what it reads never
    // moves with what it draws, and as a plain layout it still answers a
    // parent that asks for its intrinsic size. Until it has been laid out it
    // is what the card is in the common case, the screen's width less the
    // shell's 16 at each side, so a phone's card is drawn large from its
    // first frame and does not grow a frame later; a card in a narrower
    // column is put right as it is laid out.
    // In a map shell's top bar it is the turn, which stands with the sheet.
    LocalKozmosMapBar.current?.let { bar ->
        DisposableEffect(bar) {
            bar.turns++
            onDispose { bar.turns-- }
        }
    }
    val largeFromPx = with(LocalDensity.current) { ManoeuvreLargeFromWidth.roundToPx() }
    val screenGuess = manoeuvreCardIsLargeOnScreen(LocalConfiguration.current.screenWidthDp)
    var large by remember { mutableStateOf(screenGuess) }
    KozmosShadowedSurface(
        style = if (themed) KozmosSurfaceStyle.Solid else surface,
        // Open, the card has no name of its own: the itinerary inside is the
        // named thing, and two nodes called the same would be read twice.
        modifier = modifier
            .onSizeChanged { large = it.width >= largeFromPx }
            .semantics { contentDescription = manoeuvreLabel },
        shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer),
        color = if (themed) KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle else KozmosSurfaceDefaults.tint(surface),
        contentColor = guidanceForeground ?: contentColorFor(KozmosSurfaceDefaults.tint(surface)),
        border = if (themed) null else KozmosSurfaceDefaults.border(surface),
        shadow = KozmosShadowRole.Floating
    ) {
        // What the card holds is drawn on its surface: its muted text, and
        // the itinerary's, reads it (decision 48).
        CompositionLocalProvider(
            LocalKozmosSurfaceStyle provides if (themed) KozmosSurfaceStyle.Solid else surface,
            LocalKozmosGuidanceForeground provides guidanceForeground
        ) {
        val instructionText = instructionAnnotatedText(instruction, surface)
        val spokenText = if (detail.isNullOrEmpty()) instructionText else instructionText + AnnotatedString(", $detail")
        val glyphBox = if (large) KozmosDimensions.primitivesLayoutSizing500 else KozmosDimensions.primitivesLayoutSizing400
        val glyphSize = if (large) KozmosDimensions.primitivesLayoutSizing500 else KozmosDimensions.primitivesLayoutSizing300
        val instructionStyle: TextStyle = if (large) {
            MaterialTheme.typography.titleLarge.copy(
                fontSize = ManoeuvreLargeInstructionSize,
                lineHeight = ManoeuvreLargeInstructionLineHeight,
                fontWeight = FontWeight.Medium
            )
        } else {
            MaterialTheme.typography.titleLarge.copy(
                fontSize = ManoeuvreCompactInstructionSize,
                lineHeight = ManoeuvreCompactInstructionLineHeight,
                fontWeight = FontWeight.SemiBold
            )
        }
        val detailStyle: TextStyle = if (large) {
            MaterialTheme.typography.bodyMedium.copy(
                fontSize = ManoeuvreLargeDetailSize,
                lineHeight = ManoeuvreLargeDetailLineHeight
            )
        } else {
            MaterialTheme.typography.bodyMedium.copy(
                fontSize = ManoeuvreCompactDetailSize,
                lineHeight = ManoeuvreCompactDetailLineHeight
            )
        }
        // Under the content: 12, the 5dp grip, and the card's 4 (decision 74);
        // open, the itinerary keeps the overlap's 27 above the 12 as well.
        Column(
            modifier = Modifier
                .fillMaxWidth()
                // On the background appearance, from inside its line, as the web's.
                .then(if (themed) Modifier else Modifier.kozmosInsideEdge())
                .padding(
                    start = KozmosDimensions.primitivesLayoutSpacing200,
                    top = KozmosDimensions.primitivesLayoutSpacing200,
                    end = KozmosDimensions.primitivesLayoutSpacing200,
                    bottom = KozmosDimensions.primitivesLayoutSpacing50
                )
        ) {
            if (expanded) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(max = maxItineraryHeight)
                        // One group named as React's region is (decision 271).
                        .kozmosNamedRegion(itineraryLabel)
                        // Focus in what the product put in the itinerary.
                        .onFocusChanged { state ->
                            if (state.hasFocus) focused = ManoeuvreCardPart.Itinerary
                            else if (focused == ManoeuvreCardPart.Itinerary) focused = null
                        }
                        .verticalScroll(rememberScrollState())
                ) {
                    itinerary()
                }
                // Outside what scrolls, between the itinerary and the grip's
                // 12: the grab bar's target reaches this far up, and no
                // further, so it never covers a row of the itinerary at any
                // scroll position; the scroller ends 48 above the card's edge.
                // Padding inside the scroll cleared the last row only at the
                // end: mid-scroll the target took taps and drags meant for
                // the rows under it.
                Spacer(Modifier.height(ManoeuvreGripOverlap))
            } else {
                // The instruction row is the button: a tap anywhere on it opens
                // the itinerary, and TalkBack hears the manoeuvre with the action.
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .focusRequester(instructionFocus)
                        .onFocusChanged { state ->
                            if (state.isFocused) focused = ManoeuvreCardPart.Instruction
                            else if (focused == ManoeuvreCardPart.Instruction) focused = null
                        }
                        // What an accessibility service's click does, in
                        // place of the one the click below gives it: the same
                        // toggle, from where that service's focus is.
                        .semantics {
                            onClick(label = expandLabel) { toggleFromService(ManoeuvreCardPart.Instruction); true }
                        }
                        .clickable(onClickLabel = expandLabel, role = Role.Button, onClick = onToggle)
                        .semantics(mergeDescendants = true) {
                            if (hasLanguage) {
                                text = spokenText
                            } else {
                                contentDescription = manoeuvreDescription(instruction.joinToString("") { it.text }, detail)
                            }
                            expand { toggleFromService(ManoeuvreCardPart.Instruction); true }
                        },
                    verticalAlignment = Alignment.Top
                ) {
                    Box(
                        modifier = Modifier.size(glyphBox),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = type.icon(),
                            contentDescription = null,
                            // On the background appearance, a mark on a surface: theme/600 (decision 59).
                            tint = guidanceForeground ?: KozmosThemeTokens.primitivesColorsTheme600,
                            modifier = Modifier.size(glyphSize)
                        )
                    }
                    Column(modifier = Modifier.weight(1f).padding(start = KozmosDimensions.primitivesLayoutSpacing150)
                        .then(if (hasLanguage) Modifier.clearAndSetSemantics {} else Modifier)) {
                        // Whole unless the product asks for a limit (GAP-094).
                        Text(
                            text = instructionText,
                            style = instructionStyle,
                            color = guidanceForeground ?: KozmosInk.Default,
                            maxLines = manoeuvreInstructionLineLimit(instructionLines) ?: Int.MAX_VALUE,
                            overflow = TextOverflow.Ellipsis
                        )
                        if (!detail.isNullOrEmpty()) {
                            // Muted, and on glass the foreground colour
                            // (decision 48).
                            Text(
                                text = detail,
                                style = detailStyle,
                                color = kozmosMutedForeground(),
                                modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing25)
                            )
                        }
                    }
                }
            }
            // The grab bar: the sign that the card opens, and the way to close
            // it. Closed, the instruction row already offers the way in. It
            // sits 12 under the content and 4 above the card's bottom edge,
            // as an iOS sheet's grabber does (GAP-140, decision 74), and is
            // laid out as tall as the grip alone: 21 under the content in all.
            // Its target is 48 tall all the same, reaching up from the card's
            // bottom edge over the grip, the gap and the content's foot,
            // never down onto the map. Drawn after the content, it is the
            // first thing a touch there finds: closed, the instruction row
            // under it does the same; open, a fixed space of the overlap's
            // height under the itinerary is all it covers.
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = KozmosDimensions.primitivesLayoutSpacing150)
                    .gripTarget(grip = GripHeight, below = KozmosDimensions.primitivesLayoutSpacing50, target = GripTarget)
                    .focusRequester(barFocus)
                    .onFocusChanged { state ->
                        if (state.isFocused) focused = ManoeuvreCardPart.Bar
                        else if (focused == ManoeuvreCardPart.Bar) focused = null
                    }
                    // Closed, the bar has no semantics at all — the cleared
                    // node hides the click that follows it — so TalkBack
                    // never lands on a second way to do what the row does.
                    .then(
                        if (expanded) {
                            Modifier.semantics {
                                contentDescription = collapseLabel
                                onClick(label = collapseLabel) { toggleFromService(ManoeuvreCardPart.Bar); true }
                                collapse { toggleFromService(ManoeuvreCardPart.Bar); true }
                            }
                        } else {
                            Modifier.clearAndSetSemantics { }
                        }
                    )
                    // Nor is it a stop for the keyboard while it is silent:
                    // focus there would be on something TalkBack cannot see.
                    .focusProperties { canFocus = expanded }
                    .clickable(onClick = onToggle, role = Role.Button)
                    .padding(bottom = KozmosDimensions.primitivesLayoutSpacing50),
                contentAlignment = Alignment.BottomCenter
            ) {
                Box(
                    modifier = Modifier
                        .width(36.dp)
                        .height(GripHeight)
                        .background(
                            // On the theme fill, the guidance foreground at
                            // 62%: quieter than the instruction, and 3.09:1 on
                            // #135BEC (60% read 2.99:1), the 3:1 a control's
                            // only visual needs (WCAG 1.4.11). On the
                            // background appearance background/300, as it was.
                            guidanceForeground?.copy(alpha = GripForegroundAlpha) ?: KozmosThemeTokens.primitivesColorsBackground300,
                            CircleShape
                        )
                )
            }
        }
        }
    }
}

/** Legacy strings and the full positional/trailing-lambda API remain supported. */
@Composable
fun KozmosManoeuvreCard(
    type: KozmosDirectionKind,
    instruction: String,
    expanded: Boolean,
    onToggle: () -> Unit,
    appearance: KozmosManoeuvreAppearance,
    modifier: Modifier = Modifier,
    detail: String? = null,
    expandLabel: String = "Show itinerary",
    collapseLabel: String = "Hide itinerary",
    manoeuvreLabel: String = "Current manoeuvre",
    maxItineraryHeight: Dp = 320.dp,
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    instructionLines: Int? = null,
    itineraryLabel: String = "Itinerary",
    itinerary: @Composable () -> Unit
) = KozmosManoeuvreCard(type, listOf(KozmosInstructionPart(instruction)), expanded, onToggle,
    appearance, modifier, detail, expandLabel, collapseLabel, manoeuvreLabel, maxItineraryHeight,
    surface, instructionLines, itineraryLabel, itinerary)

@Composable
fun KozmosManoeuvreCard(
    type: KozmosDirectionKind,
    instruction: String,
    expanded: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier = Modifier,
    detail: String? = null,
    expandLabel: String = "Show itinerary",
    collapseLabel: String = "Hide itinerary",
    manoeuvreLabel: String = "Current manoeuvre",
    maxItineraryHeight: Dp = 320.dp,
    surface: KozmosSurfaceStyle? = null,
    instructionLines: Int? = null,
    itineraryLabel: String = "Itinerary",
    itinerary: @Composable () -> Unit
) = KozmosManoeuvreCard(type, listOf(KozmosInstructionPart(instruction)), expanded, onToggle,
    modifier, detail, expandLabel, collapseLabel, manoeuvreLabel, maxItineraryHeight,
    surface, instructionLines, itineraryLabel, itinerary)

/**
 * The signatures before `itineraryLabel` (decision 271), kept for a call that
 * passes every parameter by position, the itinerary too: `itineraryLabel`
 * sits before the itinerary, so the trailing lambda stays last. Every
 * parameter is required here, so only such a call comes here.
 */
@Composable
fun KozmosManoeuvreCard(
    type: KozmosDirectionKind,
    instruction: List<KozmosInstructionPart>,
    expanded: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier,
    detail: String?,
    expandLabel: String,
    collapseLabel: String,
    manoeuvreLabel: String,
    maxItineraryHeight: Dp,
    surface: KozmosSurfaceStyle?,
    instructionLines: Int?,
    itinerary: @Composable () -> Unit
) = KozmosManoeuvreCard(type, instruction, expanded, onToggle, modifier, detail, expandLabel,
    collapseLabel, manoeuvreLabel, maxItineraryHeight, surface, instructionLines, "Itinerary", itinerary)

/** The appearance signature before `itineraryLabel` (decision 271), kept for positional calls. */
@Composable
fun KozmosManoeuvreCard(
    type: KozmosDirectionKind,
    instruction: List<KozmosInstructionPart>,
    expanded: Boolean,
    onToggle: () -> Unit,
    appearance: KozmosManoeuvreAppearance,
    modifier: Modifier,
    detail: String?,
    expandLabel: String,
    collapseLabel: String,
    manoeuvreLabel: String,
    maxItineraryHeight: Dp,
    surface: KozmosSurfaceStyle,
    instructionLines: Int?,
    itinerary: @Composable () -> Unit
) = KozmosManoeuvreCard(type, instruction, expanded, onToggle, appearance, modifier, detail,
    expandLabel, collapseLabel, manoeuvreLabel, maxItineraryHeight, surface, instructionLines,
    "Itinerary", itinerary)

/** The words-and-appearance signature before `itineraryLabel` (decision 271), kept for positional calls. */
@Composable
fun KozmosManoeuvreCard(
    type: KozmosDirectionKind,
    instruction: String,
    expanded: Boolean,
    onToggle: () -> Unit,
    appearance: KozmosManoeuvreAppearance,
    modifier: Modifier,
    detail: String?,
    expandLabel: String,
    collapseLabel: String,
    manoeuvreLabel: String,
    maxItineraryHeight: Dp,
    surface: KozmosSurfaceStyle,
    instructionLines: Int?,
    itinerary: @Composable () -> Unit
) = KozmosManoeuvreCard(type, listOf(KozmosInstructionPart(instruction)), expanded, onToggle,
    appearance, modifier, detail, expandLabel, collapseLabel, manoeuvreLabel, maxItineraryHeight,
    surface, instructionLines, "Itinerary", itinerary)

/** The words signature before `itineraryLabel` (decision 271), kept for positional calls. */
@Composable
fun KozmosManoeuvreCard(
    type: KozmosDirectionKind,
    instruction: String,
    expanded: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier,
    detail: String?,
    expandLabel: String,
    collapseLabel: String,
    manoeuvreLabel: String,
    maxItineraryHeight: Dp,
    surface: KozmosSurfaceStyle?,
    instructionLines: Int?,
    itinerary: @Composable () -> Unit
) = KozmosManoeuvreCard(type, listOf(KozmosInstructionPart(instruction)), expanded, onToggle,
    modifier, detail, expandLabel, collapseLabel, manoeuvreLabel, maxItineraryHeight,
    surface, instructionLines, "Itinerary", itinerary)

/**
 * [KozmosManoeuvreCard] as 0.5.0 declared it: its parameters, in its order,
 * [itinerary] last. A call that passes them by position still compiles, and
 * so does one that passes the itinerary as a trailing lambda: a parameter
 * added since, instructionLines, sits before itinerary so that the lambda
 * stays last, and this overload keeps the positional call. It draws the card
 * the full one does, with the whole instruction.
 */
@Composable
fun KozmosManoeuvreCard(
    type: KozmosDirectionKind,
    instruction: String,
    expanded: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier = Modifier,
    detail: String? = null,
    expandLabel: String = "Show itinerary",
    collapseLabel: String = "Hide itinerary",
    manoeuvreLabel: String = "Current manoeuvre",
    maxItineraryHeight: Dp = 320.dp,
    surface: KozmosSurfaceStyle? = null,
    itinerary: @Composable () -> Unit
) {
    KozmosManoeuvreCard(
        type = type,
        instruction = instruction,
        expanded = expanded,
        onToggle = onToggle,
        modifier = modifier,
        detail = detail,
        expandLabel = expandLabel,
        collapseLabel = collapseLabel,
        manoeuvreLabel = manoeuvreLabel,
        maxItineraryHeight = maxItineraryHeight,
        surface = surface,
        instructionLines = null,
        itinerary = itinerary
    )
}

@Preview(name = "Compact and large", widthDp = 440, heightDp = 360)
@Composable
private fun KozmosManoeuvreCardSizesPreview() = KozmosMaterialTheme {
    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
        // Narrower than 343dp: the compact size, 20sp semibold on 25.
        KozmosManoeuvreCard(
            type = KozmosDirectionKind.Right, instruction = "Turn right at the lifts towards Gate 12",
            expanded = false, onToggle = {}, modifier = Modifier.width(288.dp), detail = "40 m · Level 1"
        ) {}
        // 343dp and wider: the large size.
        KozmosManoeuvreCard(
            type = KozmosDirectionKind.Right, instruction = "Turn right at the lifts towards Gate 12",
            expanded = false, onToggle = {}, modifier = Modifier.width(408.dp), detail = "40 m · Level 1"
        ) {}
    }
}
