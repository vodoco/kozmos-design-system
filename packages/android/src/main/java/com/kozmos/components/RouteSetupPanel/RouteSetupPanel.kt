package com.kozmos.components.routesetuppanel

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosCornerEnd
import com.kozmos.components.surface.kozmosCornerTitle
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.utils.KozmosRoutePanelSurface
import com.kozmos.components.icon.KozmosPointrIcons
import androidx.compose.runtime.CompositionLocalProvider
import com.kozmos.components.iconbutton.LocalKozmosIconButtonGlyphSize
import com.kozmos.components.iconbutton.LocalKozmosIconButtonShape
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
    // the title (decision 313). Hosted, the corner is the host's.
    val corner = presentation == KozmosRoutePresentation.Standalone
    KozmosRoutePanelSurface(presentation, surface, modifier) {
        Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)) {
            Row(verticalAlignment = Alignment.Top, horizontalArrangement = Arrangement.spacedBy(KozmosCorner.Before)) {
                val titleStyle = MaterialTheme.typography.titleLarge
                Text(title, modifier = Modifier.weight(1f).then(if (corner) Modifier.kozmosCornerTitle(titleStyle) else Modifier).semantics { heading() },
                    style = titleStyle, fontWeight = FontWeight.SemiBold, color = KozmosInk.Default)
                // Pointr's x-close at 24, as the web's (decision 253), in the
                // web's 44 square of 16.
                CompositionLocalProvider(
                    LocalKozmosIconButtonGlyphSize provides 24.dp,
                    LocalKozmosIconButtonShape provides RoundedCornerShape(KozmosCorner.ButtonRadius)
                ) {
                    KozmosIconButton(KozmosPointrIcons.XClose, onClose, closeLabel, if (corner) Modifier.kozmosCornerEnd() else Modifier,
                        variant = KozmosIconButtonVariant.Outline)
                }
            }
            if (!description.isNullOrEmpty()) Text(description, style = MaterialTheme.typography.bodyMedium, color = kozmosMutedForeground())
            content()
            KozmosButton(onClick = { if (ready && !pending) onContinue() }, enabled = ready && !pending,
                modifier = Modifier.fillMaxWidth().then(if (corner) Modifier.kozmosDrawnHeight() else Modifier)) { Text(continueLabel) }
        }
    }
}
