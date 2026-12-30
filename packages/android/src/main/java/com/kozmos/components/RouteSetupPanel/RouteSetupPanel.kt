package com.kozmos.components.routesetuppanel

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import com.kozmos.components.adaptivemapshell.kozmosClaimPanelCorner
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosPlaceButtons
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosCornerEnd
import com.kozmos.components.surface.kozmosCornerTitle
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.utils.KozmosRoutePanelSurface
import com.kozmos.components.icon.KozmosPointrIcons
import androidx.compose.ui.unit.dp

/** Hosted setup. The host owns point validation, requests, cancellation, focus and dismissal. */
@Composable
fun KozmosRouteSetupPanel(
    ready: Boolean, onContinue: () -> Unit, onClose: () -> Unit, modifier: Modifier = Modifier,
    pending: Boolean = false, title: String = "Set up a route", description: String? = null,
    continueLabel: String = "Continue", closeLabel: String = "Close route setup",
    presentation: KozmosRoutePresentation = KozmosRoutePresentation.Hosted, surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    content: @Composable ColumnScope.() -> Unit
) {
    // On its own the panel is the card, and Close is in its corner, level with
    // the title (decision 313). Hosted, the corner is the host's: the map
    // shell's, where the panel is at the very top of it (decision 316).
    val claim = if (presentation == KozmosRoutePresentation.Hosted) kozmosClaimPanelCorner() else null
    val alone = presentation == KozmosRoutePresentation.Standalone
    val corner = alone || claim?.held == true
    KozmosRoutePanelSurface(presentation, surface, modifier, claim) {
        Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)) {
            Row(verticalAlignment = Alignment.Top, horizontalArrangement = Arrangement.spacedBy(KozmosCorner.Before)) {
                val titleStyle = MaterialTheme.typography.titleLarge
                Text(title, modifier = Modifier.weight(1f).then(if (corner) Modifier.kozmosCornerTitle(titleStyle) else Modifier).semantics { heading() },
                    style = titleStyle, fontWeight = FontWeight.SemiBold, color = KozmosInk.Default)
                // As a place's card's: black in the subtle edge (decision 303), its x-close 20.
                KozmosPlaceButtons {
                    KozmosButton(onClose, (if (corner) Modifier.kozmosCornerEnd() else Modifier).semantics { contentDescription = closeLabel },
                        variant = KozmosButtonVariant.Outline, emotion = KozmosButtonEmotion.Neutral, size = KozmosButtonSize.Icon) {
                        Icon(KozmosPointrIcons.XClose, contentDescription = null, modifier = Modifier.size(20.dp))
                    }
                }
            }
            if (!description.isNullOrEmpty()) Text(description, style = MaterialTheme.typography.bodyMedium, color = kozmosMutedForeground())
            content()
            KozmosButton(onClick = { if (ready && !pending) onContinue() }, enabled = ready && !pending,
                modifier = Modifier.fillMaxWidth().then(if (alone) Modifier.kozmosDrawnHeight() else Modifier)) { Text(continueLabel) }
        }
    }
}
