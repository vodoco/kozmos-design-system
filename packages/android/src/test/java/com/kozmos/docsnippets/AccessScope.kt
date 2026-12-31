// Tree.mdx's Compose snippet ("A row that opens but cannot be checked"), word for word below the package
// line: compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.kozmos.components.tree.KozmosTree
import com.kozmos.components.tree.KozmosTreeNode
import com.kozmos.components.tree.KozmosTreeSelectionMode

private val clients = listOf(
    KozmosTreeNode(
        id = "acme",
        name = "Acme Airports",
        children = listOf(
            KozmosTreeNode("acme-ist", "Istanbul Terminal 1"),
            KozmosTreeNode("acme-saw", "Sabiha Gökçen")
        ),
        meta = "Has a role",
        checkDisabled = true // it opens, and cannot be checked
    ),
    KozmosTreeNode("contoso", "Contoso Retail")
)

@Composable
fun AccessScope() {
    var checked by remember { mutableStateOf(emptySet<String>()) }
    KozmosTree(
        data = clients,
        selectionMode = KozmosTreeSelectionMode.Multiple,
        selectedIds = checked,
        onSelectedIdsChange = { checked = it },
        checkable = true,
        label = "Access scope"
    )
}
