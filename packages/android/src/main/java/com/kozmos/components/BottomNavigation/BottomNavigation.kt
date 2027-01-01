package com.kozmos.components.bottomnavigation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBarDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.surface.KozmosEdge
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosEdgeLine
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle

data class KozmosBottomNavigationItem(
    val title: String,
    val icon: ImageVector,
    val route: String
)

/**
 * The app's main places along the bottom of the window, as React's and
 * SwiftUI's bars draw them (decisions 42 and 307): 64 tall over the system's
 * bar, a line along its top, and the chosen place on a tile behind its icon
 * and its word. Each place is a tab to TalkBack, as Material's bar has them;
 * that bar is 80 tall with a pill behind the icon alone. [inset], React's
 * (GAP-408), keeps 8 between the line and the places, which meet it otherwise.
 */
@Composable
fun KozmosBottomNavigation(
    items: List<KozmosBottomNavigationItem>,
    currentRoute: String,
    onNavigate: (String) -> Unit,
    modifier: Modifier = Modifier,
    inset: Boolean = false
) {
    val trackEvent = LocalKozmosAnalytics.current
    // A surface, so a press between two places does not reach the page.
    Surface(
        modifier = modifier.fillMaxWidth().kozmosEdgeLine(KozmosEdge.Top, RectangleShape, KozmosThemeTokens.semanticsBorderSubtle),
        color = KozmosThemeTokens.primitivesColorsBackground0
    ) {
        Row(
            modifier = Modifier
                .windowInsetsPadding(NavigationBarDefaults.windowInsets)
                .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing100)
                .padding(top = if (inset) KozmosDimensions.primitivesLayoutSpacing100 else 0.dp)
                // As tall as the tallest, so every tile fills the bar.
                .height(IntrinsicSize.Min)
                .selectableGroup(),
            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50)
        ) {
            items.forEach { item ->
                Place(
                    item,
                    selected = currentRoute == item.route,
                    onClick = {
                        trackEvent(KozmosAnalyticsEvent(component = "BottomNavigation", eventName = "bottom_nav_item_clicked", properties = mapOf("label" to item.title)))
                        onNavigate(item.route)
                    },
                    modifier = Modifier.weight(1f).fillMaxHeight()
                )
            }
        }
    }
}

@Composable
private fun Place(item: KozmosBottomNavigationItem, selected: Boolean, onClick: () -> Unit, modifier: Modifier) {
    // The selected place is theme-coloured text on a surface, theme/600
    // (decision 59), and the others the default ink (decision 284).
    val ink = if (selected) KozmosThemeTokens.primitivesColorsTheme600 else KozmosInk.Default
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
            .background(if (selected) KozmosThemeTokens.primitivesColorsBackground100 else Color.Transparent)
            .selectable(selected = selected, role = Role.Tab, onClick = onClick)
            .heightIn(min = 64.dp)
            .padding(6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50, Alignment.CenterVertically)
    ) {
        // Decoration: the word beneath it names the place. 20 in a box of 24, as Figma's.
        Icon(item.icon, contentDescription = null, tint = ink, modifier = Modifier.padding(2.dp).size(20.dp))
        Text(
            item.title,
            color = ink,
            style = kozmosTextStyle(11.sp, line = 14.sp, weight = FontWeight.Medium),
            textAlign = TextAlign.Center,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis
        )
    }
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosBottomNavigationItem (decision 274)", ReplaceWith("KozmosBottomNavigationItem"))
typealias BottomNavigationItem = KozmosBottomNavigationItem
