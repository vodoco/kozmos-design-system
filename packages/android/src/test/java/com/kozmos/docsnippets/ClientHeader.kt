// PageHeader.mdx's Compose snippet ("A mark before the title"), word for word below
// the package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import com.kozmos.components.avatar.KozmosAvatar
import com.kozmos.components.pageheader.KozmosPageHeader
import com.kozmos.components.pageheader.KozmosPageHeaderSize

@Composable
fun ClientHeader() {
    KozmosPageHeader(
        title = "Northgate Health",
        description = "Three sites, forty buildings.",
        size = KozmosPageHeaderSize.Lg,
        leading = { KozmosAvatar(null, "NH", Modifier.clearAndSetSemantics { }) }
    )
}
