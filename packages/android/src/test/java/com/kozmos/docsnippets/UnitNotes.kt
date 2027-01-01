// DescriptionList.mdx's Compose snippet ("A long value"), word for word below
// the package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.descriptionlist.KozmosDescriptionListItem

@Composable
fun UnitNotes(notes: String) {
    KozmosDescriptionListItem(label = "Notes", value = notes, maxLines = 3)
}
