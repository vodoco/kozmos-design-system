// AICompanionPanel.mdx's Compose snippet ("Buttons of your own in the
// header"), word for word below the package line: compiled here, so a renamed
// or removed parameter fails in this target rather than in a reader's
// project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.runtime.Composable
import com.kozmos.components.aicompanionpanel.KozmosAICompanionPanel
import com.kozmos.components.icon.kozmosIconVector
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant

@Composable
fun AssistantWithActions(onNew: () -> Unit, onClose: () -> Unit, conversation: @Composable ColumnScope.() -> Unit) {
    KozmosAICompanionPanel(
        onClose = onClose,
        actions = {
            KozmosIconButton(kozmosIconVector("plus"), onNew, "New conversation", variant = KozmosIconButtonVariant.Ghost)
        },
        content = conversation
    )
}
