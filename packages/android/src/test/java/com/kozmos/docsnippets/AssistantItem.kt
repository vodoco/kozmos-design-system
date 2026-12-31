// NavigationItem.mdx's Compose snippet ("A badge on the icon"), word for word below the package
// line: compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.navigationitem.KozmosNavigationItem
import com.kozmos.components.navigationitem.KozmosNavigationItemBadgeVariant
import com.kozmos.components.navigationitem.KozmosNavigationItemContent
import com.kozmos.components.navigationitem.KozmosNavigationItemPlacement

@Composable
fun AssistantItem(unread: Int) {
    KozmosNavigationItem(
        label = "AI Assistant",
        placement = KozmosNavigationItemPlacement.Rail,
        content = KozmosNavigationItemContent.IconLabel,
        icon = { KozmosIcon(name = "stars-01", size = KozmosIconSize.Lg) },
        badge = if (unread > 0) ({ Text("$unread") }) else null,
        badgeVariant = KozmosNavigationItemBadgeVariant.Count
    )
}
