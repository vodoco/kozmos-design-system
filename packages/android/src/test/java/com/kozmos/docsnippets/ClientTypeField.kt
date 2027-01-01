// TreeSelect.mdx's Compose snippet ("Accessibility"), word for word below
// the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import com.kozmos.components.tree.KozmosTreeNode
import com.kozmos.components.treeselect.KozmosTreeSelect

private val types = listOf(
    KozmosTreeNode("aviation", "Aviation"),
    KozmosTreeNode(
        "healthcare", "Healthcare",
        children = listOf(
            KozmosTreeNode("clinic", "Clinic"),
            KozmosTreeNode("hospital", "Hospital")
        )
    )
)

@Composable
fun ClientTypeField() {
    var type by rememberSaveable { mutableStateOf("clinic") }
    KozmosTreeSelect(
        data = types,
        value = type,
        onValueChange = { id, _ -> type = id },
        label = "Client type",
        placeholder = "Choose a type"
    )
}
