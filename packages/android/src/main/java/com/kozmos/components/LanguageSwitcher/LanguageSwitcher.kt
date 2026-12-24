package com.kozmos.components.languageswitcher

import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBoxScope
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.surface.KozmosInk
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadows
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.utils.kozmosLocalizedText

/**
 * One language the host supports, as React's `LanguageOption`: its BCP 47
 * tag as [id], unique and never empty, and its name in its own language as
 * [label] ("Deutsch", "العربية"), never a flag or a country's name.
 * [direction] is the direction of that name alone; the host sets the app's.
 */
@Immutable
data class KozmosLanguageOption(
    val id: String,
    val label: String,
    val direction: LayoutDirection? = null,
    val disabled: Boolean = false
)

/**
 * What the switcher shows and allows, from its inputs alone: React's
 * `LanguageSwitcher` rules, kept apart from the composable so a test reads
 * them.
 */
internal data class KozmosLanguageSwitcherState(
    val languages: List<KozmosLanguageOption>,
    val selectedLocale: String,
    val disabled: Boolean,
    val pending: Boolean,
    val error: String?,
    val label: String,
    val placeholder: String,
    val pendingLabel: String
) {
    /** The committed language, when the list has it. */
    val selected: KozmosLanguageOption? get() = languages.firstOrNull { it.id == selectedLocale }

    /** The trigger's words: the committed language's own name, else its tag, else the placeholder. */
    val display: String get() = selected?.label ?: selectedLocale.ifEmpty { placeholder }

    /** Whether [display] is the placeholder: no language is chosen. */
    val showsPlaceholder: Boolean get() = selected == null && selectedLocale.isEmpty()

    /**
     * Nothing to choose: disabled, or no enabled language but the committed
     * one. Pending is not unavailable: the trigger keeps focus while the host
     * applies the choice.
     */
    val unavailable: Boolean
        get() = disabled || languages.none { !it.disabled && it.id != selectedLocale }

    /** The list opens and a choice is requested only here. */
    val canChange: Boolean get() = !unavailable && !pending

    /** Retry waits while disabled or pending. */
    val retryBlocked: Boolean get() = disabled || pending

    /** Pending looks as unavailable as disabled does: at half. */
    val dimmed: Boolean get() = unavailable || pending

    /** What TalkBack calls the trigger: the label, then the language. */
    val accessibleName: String get() = "$label, $display"

    /** What TalkBack says after it, as React's `aria-describedby`: the error, else the pending words. */
    val accessibleState: String? get() = error ?: if (pending) pendingLabel else null

    /** Whether choosing [locale] asks the host for it: only a change to an enabled language, while one can be made. */
    fun requests(locale: String): Boolean =
        canChange && locale != selectedLocale && languages.any { it.id == locale && !it.disabled }
}

/**
 * A language's name as its row draws and says it: in its own language, so
 * TalkBack says "Deutsch" in German, as React's `<bdi lang>`.
 */
internal fun kozmosLanguageName(language: KozmosLanguageOption): AnnotatedString =
    kozmosLocalizedText(language.label, language.id)

/**
 * The map's language control, as React's `LanguageSwitcher` (decision 70),
 * for tablets and other large-screen apps; on phones the SDK hides it. A
 * map control 48 high and at least 128 wide (background/0, the control
 * radius, the map control's lift, no edge) that says the committed
 * language in its own name and opens Material's exposed menu of languages,
 * each named in its own language for TalkBack too, the committed one checked
 * and selected.
 *
 * It never changes the language itself: a choice is [onLocaleRequest], and
 * the host applies it, rolls it back or keeps it, and passes the committed
 * locale back as [selectedLocale]. While [pending] the trigger is dimmed,
 * opens nothing and keeps focus, says [pendingLabel] as its state, and
 * [pendingLabel] is drawn 8 under it; an [error] is drawn 8 under it in the
 * danger text role with a ghost Retry, which waits while disabled or
 * pending. Both are live regions mounted throughout: the pending words
 * polite, the error assertive, as React's status and alert. Empty, they
 * take no place: the part is the trigger's height.
 *
 * Material places the menu: below the trigger when there is room, else
 * above, where React's list always opens above. At the bottom of the map,
 * where the SDK puts it, that is above. The interface direction is
 * [LocalLayoutDirection], as React's `dir` inherits from its ThemeProvider.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun KozmosLanguageSwitcher(
    languages: List<KozmosLanguageOption>,
    selectedLocale: String,
    onLocaleRequest: (String) -> Unit,
    modifier: Modifier = Modifier,
    disabled: Boolean = false,
    pending: Boolean = false,
    error: String? = null,
    onRetry: (() -> Unit)? = null,
    label: String = "Language",
    placeholder: String = "Choose language",
    pendingLabel: String = "Changing language…",
    retryLabel: String = "Retry"
) {
    val state = KozmosLanguageSwitcherState(
        languages, selectedLocale, disabled, pending, error, label, placeholder, pendingLabel
    )
    val trackEvent = LocalKozmosAnalytics.current
    var open by remember { mutableStateOf(false) }
    // A switcher that can no longer change closes its list, as React's does.
    LaunchedEffect(state.canChange) { if (!state.canChange) open = false }

    // The 8 between the trigger and its words is drawn only with words: the
    // empty regions take no place, as React's and iOS's.
    val gap = KozmosDimensions.primitivesLayoutSpacing100
    Column(modifier) {
        KozmosSelect(
            expanded = open && state.canChange,
            onExpandedChange = { open = it && state.canChange },
            trigger = { KozmosLanguageSwitcherTrigger(state, onToggle = { open = !open && state.canChange }) }
        ) {
            languages.forEach { language ->
                val chosen = language.id == selectedLocale
                DropdownMenuItem(
                    text = { Text(kozmosLanguageName(language)) },
                    // The check's place is kept on every row, so names start
                    // and end alike whichever is chosen, as React's rows.
                    trailingIcon = {
                        Box(Modifier.size(16.dp)) {
                            if (chosen) Icon(KozmosPointrIcons.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                        }
                    },
                    enabled = !language.disabled,
                    onClick = {
                        open = false
                        if (language.id != selectedLocale) {
                            trackEvent(KozmosAnalyticsEvent(component = "Select", eventName = "select_value_changed", properties = mapOf("value" to language.id)))
                        }
                        if (state.requests(language.id)) onLocaleRequest(language.id)
                    },
                    contentPadding = ExposedDropdownMenuDefaults.ItemContentPadding,
                    modifier = Modifier.semantics { selected = chosen }
                )
            }
        }

        // Mounted throughout, as React's status: a region that appears with
        // its words is often not announced.
        Box(
            Modifier
                .padding(top = if (pending) gap else 0.dp)
                .semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }
        ) {
            if (pending) {
                Text(
                    text = pendingLabel,
                    style = MaterialTheme.typography.bodyMedium,
                    color = KozmosThemeTokens.primitivesColorsForeground400
                )
            }
        }
        Column(Modifier.padding(top = if (error != null) gap else 0.dp)) {
            Box(Modifier.semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Assertive }) {
                if (error != null) {
                    Text(
                        text = error,
                        style = MaterialTheme.typography.bodyMedium,
                        color = KozmosThemeTokens.semanticsEmotionDangerText
                    )
                }
            }
            if (error != null && onRetry != null) {
                KozmosButton(
                    onClick = { if (!state.retryBlocked) onRetry() },
                    variant = KozmosButtonVariant.Ghost,
                    enabled = !state.retryBlocked
                ) { Text(retryLabel) }
            }
        }
    }
}

/**
 * The closed switcher: the map control's surface, 48 high and at least 128
 * wide, 12 in at each end and 8 above and below, the language's name in the
 * field's words and the Select's 16dp chevron in foreground/400. Dimmed to
 * half while unavailable or pending, its lift with it, uncut, as React's
 * trigger at opacity 50 is. One TalkBack
 * stop, a drop-down list named "Language, Deutsch", disabled while it cannot
 * change but focusable while pending; a tap, TalkBack's double tap, and
 * Enter or Space open it.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun ExposedDropdownMenuBoxScope.KozmosLanguageSwitcherTrigger(
    state: KozmosLanguageSwitcherState,
    onToggle: () -> Unit
) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    Row(
        modifier = Modifier
            // Named first: this description is the one TalkBack reads, ahead
            // of the menu anchor's own.
            .semantics(mergeDescendants = true) {
                contentDescription = state.accessibleName
                state.accessibleState?.let { stateDescription = it }
                role = Role.DropdownList
                if (!state.canChange) disabled()
            }
            // Only an anchor while it can open: Material's would open on a tap.
            .then(if (state.canChange) Modifier.menuAnchor() else Modifier)
            .width(IntrinsicSize.Max)
            .defaultMinSize(minWidth = 128.dp, minHeight = 48.dp)
            .halfWithItsLift(state.dimmed, LiftOutset)
            .shadow(KozmosShadows.semanticsElevationMapControl, shape)
            .background(KozmosThemeTokens.primitivesColorsBackground0, shape)
            .onKeyEvent { event ->
                val opens = state.canChange && event.type == KeyEventType.KeyUp &&
                    event.key in setOf(Key.Enter, Key.NumPadEnter, Key.Spacebar, Key.DirectionCenter)
                if (opens) onToggle()
                opens
            }
            // Pending keeps focus: it is unavailable, not gone.
            .focusable(enabled = !state.unavailable)
            .padding(
                horizontal = KozmosDimensions.primitivesLayoutSpacing150,
                vertical = KozmosDimensions.primitivesLayoutSpacing100
            ),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
    ) {
        val name = @Composable {
            Text(
                text = state.display,
                style = MaterialTheme.typography.bodyMedium,
                // Nothing chosen, the placeholder's grey, as every field's: in
                // full ink it read as a choice made.
                color = if (state.showsPlaceholder) KozmosThemeTokens.primitivesColorsForeground400 else KozmosInk.Default,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
        Box(Modifier.weight(1f, fill = true)) {
            // The name in its own direction when the language gives one, as
            // React's <bdi dir>.
            val direction = state.selected?.direction
            if (direction != null) {
                CompositionLocalProvider(LocalLayoutDirection provides direction) { name() }
            } else {
                name()
            }
        }
        Icon(
            imageVector = KozmosPointrIcons.ChevronDown,
            contentDescription = null,
            tint = KozmosThemeTokens.primitivesColorsForeground400,
            modifier = Modifier.size(16.dp)
        )
    }
}

private val previewLanguages = listOf(
    KozmosLanguageOption("en-GB", "English (UK)"),
    KozmosLanguageOption("tr-TR", "Türkçe"),
    KozmosLanguageOption("de-DE", "Deutsch"),
    KozmosLanguageOption("ar", "العربية", direction = LayoutDirection.Rtl)
)

@Preview(name = "Default")
@Composable
private fun KozmosLanguageSwitcherDefaultPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(24.dp)) {
        KozmosLanguageSwitcher(previewLanguages, "en-GB", onLocaleRequest = {})
    }
}

@Preview(name = "Pending")
@Composable
private fun KozmosLanguageSwitcherPendingPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(24.dp)) {
        KozmosLanguageSwitcher(previewLanguages, "en-GB", onLocaleRequest = {}, pending = true)
    }
}

@Preview(name = "Failure")
@Composable
private fun KozmosLanguageSwitcherFailurePreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(24.dp)) {
        KozmosLanguageSwitcher(
            previewLanguages, "en-GB", onLocaleRequest = {},
            error = "Couldn't change the language.", onRetry = {}
        )
    }
}

@Preview(name = "Disabled")
@Composable
private fun KozmosLanguageSwitcherDisabledPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(24.dp)) {
        KozmosLanguageSwitcher(previewLanguages, "en-GB", onLocaleRequest = {}, disabled = true)
    }
}

@Preview(name = "Right to left", locale = "ar")
@Composable
private fun KozmosLanguageSwitcherRtlPreview() = KozmosMaterialTheme {
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(24.dp)) {
            KozmosLanguageSwitcher(previewLanguages, "ar", onLocaleRequest = {}, label = "اللغة")
        }
    }
}

@Preview(name = "Dark, largest text", fontScale = 2f, uiMode = android.content.res.Configuration.UI_MODE_NIGHT_YES)
@Composable
private fun KozmosLanguageSwitcherDarkPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(24.dp)) {
        KozmosLanguageSwitcher(previewLanguages, "tr-TR", onLocaleRequest = {})
    }
}

/** Room round the trigger for its lift's shadow, which the 8 elevation draws within. */
private val LiftOutset = 24.dp

/**
 * Drawn at half, [dimmed], with what is drawn [outset] round it: the shadow
 * after it as well as its fill. Alpha draws into a layer the node's size,
 * which would cut the shadow at the edge; here the layer is [outset] larger
 * all round, and the node keeps its size. The fill and the shadow are drawn
 * together, then halved, so the shadow never shows through the fill.
 */
private fun Modifier.halfWithItsLift(dimmed: Boolean, outset: Dp): Modifier =
    if (!dimmed) this else this
        .layout { measurable, constraints ->
            val e = outset.roundToPx()
            val grown = measurable.measure(constraints.offset(2 * e, 2 * e))
            layout(grown.width - 2 * e, grown.height - 2 * e) { grown.place(-e, -e) }
        }
        .alpha(0.5f)
        .layout { measurable, constraints ->
            val e = outset.roundToPx()
            val own = measurable.measure(constraints.offset(-2 * e, -2 * e))
            layout(own.width + 2 * e, own.height + 2 * e) { own.place(e, e) }
        }
