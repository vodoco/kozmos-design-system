// BottomNavigation.mdx's Compose snippet, word for word below the package
// line: compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project, and composed by
// KozmosBottomNavigationTest. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.kozmos.components.bottomnavigation.KozmosBottomNavigationItem
import com.kozmos.components.bottomnavigation.KozmosBottomNavigation
import com.kozmos.components.icon.kozmosIconVector

// An item's icon is an ImageVector: a Kozmos icon's, which kozmosIconVector
// gives by its name, or your own.
@Composable
fun BottomNavigationExample() {
    var route by remember { mutableStateOf("home") }
    KozmosBottomNavigation(
        items = listOf(
            KozmosBottomNavigationItem(title = "Home", icon = kozmosIconVector("home-line"), route = "home"),
            KozmosBottomNavigationItem(title = "Maps", icon = kozmosIconVector("marker-pin-01"), route = "maps"),
            KozmosBottomNavigationItem(title = "Alerts", icon = kozmosIconVector("bell-01"), route = "alerts")
        ),
        currentRoute = route,
        onNavigate = { route = it }
    )
}
