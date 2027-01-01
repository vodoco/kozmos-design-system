package com.kozmos.components.savelocationcard

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosWithoutGenericClick
import com.kozmos.components.button.kozmosButtonClick
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosPlaceButtons
import com.kozmos.components.surface.KozmosShadowedSurface
import com.kozmos.components.surface.kozmosCornerEnd
import com.kozmos.components.surface.kozmosCornerTitle
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.components.surface.kozmosRing
import com.kozmos.components.surface.kozmosShadow

/**
 * [surface] is what the card is made of, as React's `surface` prop:
 * [KozmosSurfaceStyle.Solid] (the default) or [KozmosSurfaceStyle.Glass], for a
 * card over the map. Until 2026-09-22 Compose drew it solid only.
 *
 * [saveLabel], [removeLabel] and [routeLabel] are the words on its buttons, and
 * [editNoteLabel] is what the note's button is called, for a visitor who cannot
 * see it: a product that translates passes its own, as for React's.
 */
@Composable
fun KozmosSaveLocationCard(
    modifier: Modifier = Modifier,
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    title: String = "Mark My Car",
    description: String = "Remember where you parked",
    isSaved: Boolean = false,
    onSaveToggle: (() -> Unit)? = null,
    onRouteToLocation: (() -> Unit)? = null,
    saveLabel: String = "Save Location",
    removeLabel: String = "Remove Location",
    routeLabel: String = "Guide Me",
    editNoteLabel: String = "Edit location note",
    // Last, so a call that passes it as a trailing lambda still compiles.
    onEditNote: (() -> Unit)? = null
) {
    val trackEvent = LocalKozmosAnalytics.current

    KozmosShadowedSurface(
        style = surface,
        modifier = modifier,
        shape = RoundedCornerShape(KozmosCorner.Radius),
        tonalElevation = 6.dp,
        shadow = KozmosShadowRole.Overlay
    ) {
        Column(
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing300),
            modifier = Modifier
                .fillMaxWidth()
                .kozmosInsideEdge()
                .padding(KozmosCorner.Pad)
        ) {
            // The note's button is in the card's corner, level with the title
            // (decision 313); saved or not, the title is at the same height.
            Row(
                verticalAlignment = Alignment.Top,
                horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200),
                modifier = Modifier.fillMaxWidth()
            ) {
                Surface(
                    // The subtle border round it, saved or not, as React's ring (decision 295).
                    modifier = Modifier
                        .size(48.dp)
                        .kozmosShadow(KozmosShadowRole.Raised, CircleShape)
                        .kozmosRing(KozmosThemeTokens.semanticsBorderSubtle, 24.dp),
                    shape = CircleShape,
                    color = if (isSaved) KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle else KozmosThemeTokens.primitivesColorsBackground0
                ) {
                    androidx.compose.foundation.layout.Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = KozmosPointrIcons.Car01,
                            contentDescription = null,
                            tint = if (isSaved) KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle else KozmosInk.Default
                        )
                    }
                }

                Column(modifier = Modifier.weight(1f)) {
                    val titleStyle = MaterialTheme.typography.titleMedium
                    Text(
                        text = title,
                        style = titleStyle,
                        fontWeight = FontWeight.SemiBold,
                        color = KozmosInk.Default,
                        modifier = Modifier.kozmosCornerTitle(titleStyle)
                    )
                    // Muted, and on glass the foreground colour (decision 48).
                    Text(text = description, style = MaterialTheme.typography.bodyMedium, color = kozmosMutedForeground(surface))
                }

                if (isSaved && onEditNote != null) {
                    IconButton(
                        onClick = kozmosButtonClick("ghost", onClick = onEditNote),
                        modifier = Modifier.kozmosCornerEnd().semantics { contentDescription = editNoteLabel }
                    ) {
                        Icon(KozmosPointrIcons.Edit03, contentDescription = null, tint = KozmosThemeTokens.primitivesColorsForeground400, modifier = Modifier.size(16.dp))
                    }
                }
            }

            SaveLocationActions {
                if (isSaved) {
                    // Black in the subtle edge, as a place's other buttons (decision 303).
                    KozmosPlaceButtons {
                        KozmosWithoutGenericClick {
                            KozmosButton(
                                onClick = {
                                    trackEvent(KozmosAnalyticsEvent(component = "SaveLocationCard", eventName = "save_toggled", properties = mapOf("isSaved" to (!isSaved).toString())))
                                    onSaveToggle?.invoke()
                                },
                                variant = KozmosButtonVariant.Outline,
                                emotion = KozmosButtonEmotion.Neutral
                            ) {
                                Icon(KozmosPointrIcons.MarkerPin01, contentDescription = null, modifier = Modifier.size(16.dp))
                                Text(removeLabel)
                            }
                        }
                    }
                } else {
                    KozmosWithoutGenericClick {
                        KozmosButton(
                            onClick = {
                                trackEvent(KozmosAnalyticsEvent(component = "SaveLocationCard", eventName = "save_toggled", properties = mapOf("isSaved" to (!isSaved).toString())))
                                onSaveToggle?.invoke()
                            }
                        ) {
                            Icon(KozmosPointrIcons.MarkerPin01, contentDescription = null, modifier = Modifier.size(16.dp))
                            Text(saveLabel)
                        }
                    }
                }

                if (isSaved && onRouteToLocation != null) {
                    KozmosWithoutGenericClick {
                        KozmosButton(
                            onClick = {
                                trackEvent(KozmosAnalyticsEvent(component = "SaveLocationCard", eventName = "route_requested"))
                                onRouteToLocation()
                            },
                            emotion = KozmosButtonEmotion.Success
                        ) {
                            Icon(KozmosPointrIcons.NavigationPointer01, contentDescription = null, modifier = Modifier.size(16.dp))
                            Text(routeLabel)
                        }
                    }
                }
            }
        }
    }
}

/**
 * The signature before the words of its buttons, kept for a call that passes
 * [onEditNote] by position. Every parameter is required here, so only such a
 * call comes here.
 */
@Composable
fun KozmosSaveLocationCard(
    modifier: Modifier,
    surface: KozmosSurfaceStyle,
    title: String,
    description: String,
    isSaved: Boolean,
    onSaveToggle: (() -> Unit)?,
    onRouteToLocation: (() -> Unit)?,
    onEditNote: (() -> Unit)?
) = KozmosSaveLocationCard(
    modifier = modifier,
    surface = surface,
    title = title,
    description = description,
    isSaved = isSaved,
    onSaveToggle = onSaveToggle,
    onRouteToLocation = onRouteToLocation,
    saveLabel = "Save Location",
    onEditNote = onEditNote
)

/**
 * The card's buttons, 12 apart, as React's `flex-wrap` of `flex-1`: each at
 * least as wide as its words, the room shared evenly past that, and one under
 * the other only where they do not fit side by side. Halves of the row broke
 * "Remove Location" in two beside a short "Guide Me".
 */
@Composable
private fun SaveLocationActions(content: @Composable () -> Unit) {
    Layout(content = content, modifier = Modifier.fillMaxWidth()) { buttons, constraints ->
        val gap = KozmosDimensions.primitivesLayoutSpacing150.roundToPx()
        val room = constraints.maxWidth
        val own = buttons.map { it.maxIntrinsicWidth(Constraints.Infinity) }
        val sideBySide = own.sum() + gap * (own.size - 1) <= room
        val widths = if (sideBySide) sharedWidths(own, room - gap * (own.size - 1)) else own.map { room }
        val placed = buttons.mapIndexed { index, button ->
            button.measure(Constraints.fixedWidth(widths[index]))
        }
        val height = if (sideBySide) placed.maxOfOrNull { it.height } ?: 0 else placed.sumOf { it.height } + gap * (placed.size - 1)
        // As tall as they are drawn: a target reaches past its button into the
        // space over the first and under the last, so the card's 16 is to the
        // button (decision 313).
        val over = with(KozmosCorner) { beyondDrawing(if (sideBySide) height else placed.first().height) }
        val under = with(KozmosCorner) { beyondDrawing(if (sideBySide) height else placed.last().height) }
        layout(room, height - over - under) {
            var along = if (sideBySide) 0 else -over
            placed.forEach { button ->
                if (sideBySide) {
                    button.placeRelative(along, (height - button.height) / 2 - over)
                    along += button.width + gap
                } else {
                    button.placeRelative(0, along)
                    along += button.height + gap
                }
            }
        }
    }
}

/** [room] shared evenly, but no part narrower than its [own] width: the rest share what those leave. */
internal fun sharedWidths(own: List<Int>, room: Int): List<Int> {
    val kept = mutableSetOf<Int>()
    while (true) {
        val sharing = own.indices - kept
        if (sharing.isEmpty()) return own
        val left = room - kept.sumOf { own[it] }
        val share = left / sharing.size
        val wide = sharing.filter { own[it] > share }
        if (wide.isEmpty()) {
            val last = sharing.last()
            return own.indices.map { index ->
                when (index) {
                    in kept -> own[index]
                    last -> left - share * (sharing.size - 1)
                    else -> share
                }
            }
        }
        kept += wide
    }
}
