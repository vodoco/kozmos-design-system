// NavigationItem.mdx's Compose snippet ("The assistant's place"), word for word below the package
// line: compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.navigationitem.KozmosNavigationItem
import com.kozmos.components.navigationitem.KozmosNavigationItemContent
import com.kozmos.components.navigationitem.KozmosNavigationItemPlacement
import com.kozmos.components.navigationitem.KozmosNavigationItemVariant

@Composable
fun AssistantPlace(selected: Boolean, onOpen: () -> Unit) {
    KozmosNavigationItem(
        label = "AI Assistant",
        placement = KozmosNavigationItemPlacement.Rail,
        content = KozmosNavigationItemContent.IconLabel,
        selected = selected,
        onClick = onOpen,
        icon = { KozmosIcon(name = "stars-01", size = KozmosIconSize.Lg) },
        variant = KozmosNavigationItemVariant.Ai
    )
}
