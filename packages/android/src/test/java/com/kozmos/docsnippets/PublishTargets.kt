// SplitButton.mdx's Compose snippet ("Menu items"), word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.splitbutton.KozmosSplitButton
import com.kozmos.components.splitbutton.KozmosSplitContextMenuItem
import com.kozmos.components.splitbutton.KozmosSplitContextMenuSeparator

// An item takes an icon and enabled; a separator draws a line; menuContent
// follows them and is given the function that closes the menu.
@Composable
fun PublishTargets(publish: (String) -> Unit) {
    KozmosSplitButton(
        label = "Publish",
        onMainClick = { publish("draft") },
        menuItems = listOf(
            KozmosSplitContextMenuItem(
                label = "Publish to staging",
                icon = { KozmosIcon("download-01", size = KozmosIconSize.Sm) }
            ) { publish("staging") },
            KozmosSplitContextMenuSeparator,
            KozmosSplitContextMenuItem(label = "Publish to production", enabled = false) {}
        ),
        menuContent = { close ->
            DropdownMenuItem(text = { Text("Publish tonight") }, onClick = { publish("tonight"); close() })
        }
    )
}
