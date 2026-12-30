package com.kozmos.components.poicard

import androidx.compose.foundation.BorderStroke
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosPlaceButtons
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.tokens.kozmosTextStyle

@Composable
fun KozmosPOICard(
    title: String,
    modifier: Modifier = Modifier,
    category: String? = null,
    description: (@Composable () -> Unit)? = null,
    imageContent: (@Composable () -> Unit)? = null,
    /**
     * The place's buttons, on one row. An outlined, neutral KozmosButton here
     * is black in the subtle edge, as every button of a place but the main one
     * is (decision 303); one that asks for a colour keeps it.
     */
    actions: (@Composable androidx.compose.foundation.layout.RowScope.() -> Unit)? = null,
    onClose: (() -> Unit)? = null,
    /**
     * The close button's spoken name, drawn when [onClose] is set. "Close" by
     * default; a product that translates passes its own.
     */
    closeLabel: String = "Close"
) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)
    Card(
        // As wide as its room, or as the caller's modifier says: it was 300
        // wherever it stood. The container's corner and edge, as KozmosCard's.
        modifier = modifier.fillMaxWidth().kozmosShadow(KozmosShadowRole.Raised, shape),
        shape = shape,
        border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle),
        colors = CardDefaults.cardColors(containerColor = KozmosThemeTokens.primitivesColorsBackground0)
    ) {
        Column(Modifier.kozmosInsideEdge()) {
            if (imageContent != null) {
                Box(modifier = Modifier.fillMaxWidth().height(140.dp)) {
                    imageContent()
                }
            }
            
            Column(modifier = Modifier.padding(KozmosDimensions.primitivesLayoutSpacing200)) {
                Row(verticalAlignment = Alignment.Top) {
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing25)
                    ) {
                        Text(
                            text = title,
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold,
                            color = KozmosInk.Default
                        )
                        if (category != null) {
                            Text(
                                text = category,
                                style = MaterialTheme.typography.bodyMedium,
                                color = KozmosThemeTokens.primitivesColorsForeground400
                            )
                        }
                    }
                    if (onClose != null) {
                        // The web's card has no close: this draws as the web's
                        // card closes do, WayfindingCard's, Pointr's x-close at
                        // 16 in the ghost icon button (decision 253).
                        KozmosIconButton(KozmosPointrIcons.XClose, onClick = onClose, contentDescription = closeLabel)
                    }
                }
                
                if (description != null) {
                    Spacer(modifier = Modifier.height(KozmosDimensions.primitivesLayoutSpacing150))
                    // 14 on React's `leading-relaxed`, and muted, for words that
                    // name no style and no colour.
                    CompositionLocalProvider(LocalContentColor provides KozmosThemeTokens.primitivesColorsForeground400) {
                        ProvideTextStyle(kozmosTextStyle(14.sp, line = 22.75.sp, weight = FontWeight.Normal)) { description() }
                    }
                }
                
                if (actions != null) {
                    Spacer(modifier = Modifier.height(KozmosDimensions.primitivesLayoutSpacing150))
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
                        modifier = Modifier.fillMaxWidth().kozmosDrawnHeight()
                    ) {
                        KozmosPlaceButtons { actions() }
                    }
                }
            }
        }
    }
}
