package com.kozmos.components.mapinfopanel

import androidx.compose.foundation.background
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.kozmos.components.accordion.*
import com.kozmos.components.adaptivemapshell.LocalKozmosMapInfoTrigger
import com.kozmos.components.adaptivemapshell.neitherDrawnNorPressed
import com.kozmos.components.drawer.takingNoHeight
import com.kozmos.components.iconbutton.KozmosPlaceIconButton
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButton
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosDrawnSize
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosLineToPx
import com.kozmos.utils.kozmosSafeLink
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.link.kozmosLinkClick

data class KozmosMapInfoEntry(val id: String, val label: String, val href: String? = null) {
    internal val destination: String? get() = kozmosSafeLink(href, contact = true)
}
data class KozmosMapInfoFAQ(val id: String, val question: String, val answer: String)
data class KozmosMapInfoVersion(val id: String, val label: String, val value: String)
/** Localized content, supplied by the host. No default legal copy or inferred provider. */
data class KozmosMapInfoContent(val title: String, val introduction: String? = null, val faqs: List<KozmosMapInfoFAQ> = emptyList(), val credits: List<KozmosMapInfoEntry> = emptyList(), val links: List<KozmosMapInfoEntry> = emptyList(), val versions: List<KozmosMapInfoVersion> = emptyList())
internal object KozmosMapInfoLayout {
    const val panelWidth = 384f

    /** Beside the pane a map keeps at least 216 in view. */
    fun isWide(width: Float) = width >= 216f + panelWidth
}

/** Where the button that opens the information stands, React's `triggerPlacement`. */
enum class KozmosMapInfoTriggerPlacement {
    /** Over the top end corner of whatever map is inside. */
    Overlay,

    /**
     * In the top end corner of the `KozmosAdaptiveMapShell` inside, under what
     * its `controlsTopEnd` holds, so that neither covers the other.
     */
    Shell
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun KozmosMapInfoPanel(content: KozmosMapInfoContent, onClose: () -> Unit, modifier: Modifier = Modifier, brand: (@Composable () -> Unit)? = null, closeLabel: String = "Close information", faqLabel: String = "Frequently asked questions", copyrightLabel: String = "Copyright", expandedFAQ: String? = null, onExpandedFAQChange: ((String?) -> Unit)? = null) {
    var localFAQ by remember { mutableStateOf<String?>(null) }
    val selectedFAQ = if (onExpandedFAQChange != null) expandedFAQ else localFAQ
    val selectFAQ: (String?) -> Unit = { if (onExpandedFAQChange != null) onExpandedFAQChange(it) else localFAQ = it }
    Column(modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(KozmosDimensions.primitivesLayoutSpacing300), verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)) {
        Row(verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)) {
                if (brand != null) Box(Modifier.widthIn(max = 160.dp).heightIn(max = 48.dp)) { brand() }
                Text(content.title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold, color = KozmosInk.Default, modifier = Modifier.semantics { heading() })
            }
            // Black in the pale edge, as a place's close (decision 319), 16 from
            // the top and the end and level with the title's line, as React's;
            // it hung 8 under it and held the row 44 tall.
            val line = with(LocalDensity.current) { MaterialTheme.typography.titleLarge.run { kozmosLineToPx(fontSize, lineHeight) }.toDp() }
            KozmosPlaceIconButton(KozmosPointrIcons.XClose, closeLabel, onClose, Modifier.takingNoHeight(line / 2).offset(x = KozmosDimensions.primitivesLayoutSpacing100).kozmosDrawnSize())
        }
        content.introduction?.takeIf { it.isNotEmpty() }?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = KozmosThemeTokens.primitivesColorsForeground400) }
        if (content.faqs.isNotEmpty()) Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)) {
            Text(faqLabel, style = MaterialTheme.typography.bodyMedium, color = KozmosThemeTokens.primitivesColorsForeground400, fontWeight = FontWeight.SemiBold, modifier = Modifier.semantics { heading() })
            KozmosAccordion {
                content.faqs.forEach { faq ->
                    key(faq.id) {
                        KozmosAccordionItem {
                            KozmosAccordionTrigger(value = faq.id, selectedValue = selectedFAQ, onValueChange = selectFAQ, title = faq.question,
                                modifier = Modifier.clearAndSetSemantics {
                                    contentDescription = faq.question
                                    role = Role.Button
                                    onClick { selectFAQ(if (selectedFAQ == faq.id) null else faq.id); true }
                                    if (selectedFAQ == faq.id) collapse { selectFAQ(null); true } else expand { selectFAQ(faq.id); true }
                                })
                            KozmosAccordionContent(value = faq.id, selectedValue = selectedFAQ) { Text(faq.answer, style = MaterialTheme.typography.bodyMedium, color = KozmosThemeTokens.primitivesColorsForeground400) }
                        }
                    }
                }
            }
        }
        if (content.credits.isNotEmpty() || content.links.isNotEmpty() || content.versions.isNotEmpty()) {
            // With the 16 on each side of it, 48 over the foot at the least.
            Spacer(Modifier.height(KozmosDimensions.primitivesLayoutSpacing200).weight(1f))
            Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)) {
                // The credits keep 8 between them: each may be a link, and a
                // finger needs the room.
                if (content.credits.isNotEmpty()) Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)) {
                    Text(copyrightLabel, style = MaterialTheme.typography.bodyMedium, color = KozmosThemeTokens.primitivesColorsForeground400, fontWeight = FontWeight.SemiBold, modifier = Modifier.semantics { heading() })
                    content.credits.forEach { InfoEntry(it) }
                }
                if (content.links.isNotEmpty()) {
                    // Side by side, wrapping, as the web's.
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200),
                        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
                    ) { content.links.forEach { InfoEntry(it) } }
                }
                content.versions.forEach { Text("${it.label}: ${it.value}", style = MaterialTheme.typography.bodySmall, color = KozmosThemeTokens.primitivesColorsForeground400) }
            }
        }
    }
}
@Composable private fun InfoEntry(entry: KozmosMapInfoEntry) {
    val uriHandler = LocalUriHandler.current
    val destination = entry.destination
    Text(entry.label, style = MaterialTheme.typography.bodyMedium, color = if (destination == null) KozmosInk.Default else KozmosThemeTokens.primitivesColorsTheme600,
        // A link's weight, KozmosLink's own.
        fontWeight = if (destination == null) null else FontWeight.Medium,
        textDecoration = if (destination == null) null else TextDecoration.Underline,
        modifier = if (destination == null) Modifier else Modifier.clickable(onClick = kozmosLinkClick(destination) { uriHandler.openUri(destination) }))
}

/**
 * A map and its information. The map keeps its size and its state: from 600
 * wide, a phone on its side included, the information opens over its end, with
 * the map still in use beside it, and on anything narrower over all of it.
 * [triggerPlacement] says where the button that opens it stands.
 */
@Composable
fun KozmosMapInfo(
    isOpen: Boolean,
    onOpenChange: (Boolean) -> Unit,
    content: KozmosMapInfoContent,
    modifier: Modifier = Modifier,
    available: Boolean = true,
    brand: (@Composable () -> Unit)? = null,
    triggerLabel: String = "Information",
    closeLabel: String = "Close information",
    faqLabel: String = "Frequently asked questions",
    copyrightLabel: String = "Copyright",
    triggerPlacement: KozmosMapInfoTriggerPlacement = KozmosMapInfoTriggerPlacement.Overlay,
    map: @Composable () -> Unit
) {
    val triggerFocus = remember { FocusRequester() }
    var selectedFAQ by remember { mutableStateOf<String?>(null) }
    var wasOpen by remember { mutableStateOf(false) }
    LaunchedEffect(isOpen) { if (isOpen) wasOpen = true }
    BoxWithConstraints(modifier) {
        val wide = KozmosMapInfoLayout.isWide(maxWidth.value)
        val shown = isOpen && available
        BackHandler(enabled = shown && wide) { onOpenChange(false) }
        val panel: @Composable () -> Unit = {
            BoxWithConstraints(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                KozmosMapInfoPanel(content, { onOpenChange(false) }, Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).heightIn(min = maxHeight), brand, closeLabel, faqLabel, copyrightLabel, selectedFAQ, { selectedFAQ = it })
            }
        }
        val trigger: @Composable (Modifier) -> Unit = {
            KozmosMapControlButton(label = triggerLabel, onClick = { onOpenChange(true) }, icon = { Icon(KozmosPointrIcons.InfoCircle, null) }, modifier = it.focusRequester(triggerFocus))
            // Closed, the focus comes back to the button, asked for where the
            // button is composed: asked for outside, it may not be there yet.
            LaunchedEffect(isOpen) {
                if (wasOpen && !isOpen) {
                    wasOpen = false
                    triggerFocus.requestFocus()
                }
            }
        }
        // In the shell it keeps its place while the information is open, so
        // what stands round it does not move.
        val inShell: (@Composable () -> Unit)? = if (available && triggerPlacement == KozmosMapInfoTriggerPlacement.Shell) ({
            trigger(if (shown) Modifier.neitherDrawnNorPressed().clearAndSetSemantics {}.focusProperties { canFocus = false } else Modifier)
        }) else null
        CompositionLocalProvider(LocalKozmosMapInfoTrigger provides inShell) { Box(Modifier.fillMaxSize()) { map() } }
        if (available && !shown && inShell == null) {
            trigger(Modifier.align(Alignment.TopEnd).windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.End)).padding(KozmosDimensions.primitivesLayoutSpacing200))
        }
        if (shown && wide) Row(
            Modifier
                .align(Alignment.TopEnd)
                .width(KozmosMapInfoLayout.panelWidth.dp)
                .fillMaxHeight()
                // Nothing under it is pressed through it.
                .pointerInput(Unit) {}
                .background(KozmosThemeTokens.primitivesColorsBackground0)
                .semantics { paneTitle = content.title; isTraversalGroup = true }
        ) {
            Box(Modifier.width(1.dp).fillMaxHeight().background(KozmosThemeTokens.semanticsBorderSubtle))
            Box(Modifier.weight(1f).windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Vertical + WindowInsetsSides.End))) { panel() }
        }
        if (shown && !wide) Dialog(onDismissRequest = { onOpenChange(false) }, properties = DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = true)) { panel() }
    }
}

/** The signature before the button's placement (GAP-557), kept for a call that passes every parameter by position. */
@Composable
fun KozmosMapInfo(
    isOpen: Boolean,
    onOpenChange: (Boolean) -> Unit,
    content: KozmosMapInfoContent,
    modifier: Modifier,
    available: Boolean,
    brand: (@Composable () -> Unit)?,
    triggerLabel: String,
    closeLabel: String,
    faqLabel: String,
    copyrightLabel: String,
    map: @Composable () -> Unit
) = KozmosMapInfo(isOpen, onOpenChange, content, modifier, available, brand, triggerLabel, closeLabel, faqLabel, copyrightLabel, KozmosMapInfoTriggerPlacement.Overlay, map)
