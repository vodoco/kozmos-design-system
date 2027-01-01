// EmptyState.mdx's Compose snippet ("A title that is a heading"), word for word below
// the package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.emptystate.KozmosEmptyState
import com.kozmos.components.heading.KozmosHeadingLevel

@Composable
fun NoClientAccess(onSignOut: () -> Unit) {
    KozmosEmptyState(
        title = "No client access",
        description = "Your account is not in any client yet. Ask an administrator to add you.",
        titleLevel = KozmosHeadingLevel.H2,
        action = {
            KozmosButton(onClick = onSignOut, variant = KozmosButtonVariant.Outline) { Text("Sign out") }
        }
    )
}
