package com.kozmos.components.bottomnavigation

import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens

data class KozmosBottomNavigationItem(
    val title: String,
    val icon: ImageVector,
    val route: String
)

@Composable
fun KozmosBottomNavigation(
    items: List<KozmosBottomNavigationItem>,
    currentRoute: String,
    onNavigate: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    // Kozmos's colours, not Material's purple: the selected item's icon and
    // label are theme-coloured text on a surface, theme/600 (decision 59), and
    // the others the default ink, foreground/0 (decision 284). The muted fill
    // (background/100) is Material's indicator, a 64×32 pill behind the icon
    // alone; iOS and React fill the item's whole 64×64 tile, so the bars
    // share their colours, not that shape.
    val colors = NavigationBarItemDefaults.colors(
        selectedIconColor = KozmosThemeTokens.primitivesColorsTheme600,
        selectedTextColor = KozmosThemeTokens.primitivesColorsTheme600,
        indicatorColor = KozmosThemeTokens.primitivesColorsBackground100,
        unselectedIconColor = KozmosInk.Default,
        unselectedTextColor = KozmosInk.Default
    )
    NavigationBar(
        modifier = modifier,
        containerColor = KozmosThemeTokens.primitivesColorsBackground0
    ) {
        items.forEach { item ->
            NavigationBarItem(
                icon = { Icon(item.icon, contentDescription = item.title) },
                // 11sp, Material's labelSmall, as React's and iOS's bars label
                // theirs (decision 41); NavigationBarItem's own is 12sp.
                label = { Text(item.title, style = MaterialTheme.typography.labelSmall) },
                selected = currentRoute == item.route,
                onClick = { onNavigate(item.route) },
                colors = colors
            )
        }
    }
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosBottomNavigationItem (decision 274)", ReplaceWith("KozmosBottomNavigationItem"))
typealias BottomNavigationItem = KozmosBottomNavigationItem
