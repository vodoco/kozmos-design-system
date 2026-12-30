// ContextMenu.mdx's Compose snippet ("Several things under the pointer"), word for word below the package
// line: compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.combobox.KozmosComboboxLabels
import com.kozmos.components.contextmenu.KozmosContextMenuArea
import com.kozmos.components.contextmenu.kozmosContextMenuTarget
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.text.KozmosText

@Composable
fun FeatureMenu(features: List<String>, onAction: (action: String, feature: String) -> Unit) {
    var feature by remember { mutableStateOf(features.first()) }
    var typed by remember { mutableStateOf(feature) }
    KozmosContextMenuArea(
        menu = KozmosMenuContent(items = listOf(KozmosMenuItem("Edit"), KozmosMenuItem("Copy"))),
        onItemClick = { onAction(it.text, feature) },
        header = {
            KozmosCombobox(
                value = feature,
                onValueChange = { chosen, _ -> feature = chosen },
                inputValue = typed,
                onInputValueChange = { typed = it },
                // All of them until something is typed over the one chosen.
                options = features
                    .filter { typed == feature || it.contains(typed, ignoreCase = true) }
                    .map { KozmosListboxOption(it, it) },
                controlLabels = KozmosComboboxLabels(),
                filterLocally = false,
                placeholder = "Map feature",
                clearable = false
            )
        },
        menuLabel = "Actions for $feature"
    ) {
        KozmosText(text = "Map, ${features.size} features here", modifier = Modifier.kozmosContextMenuTarget())
    }
}
