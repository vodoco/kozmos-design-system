// Dialog.mdx's Compose snippet ("Without a close"), word for word below the package
// line: compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.dialog.KozmosDialog

// A confirmation its own buttons close: no close in the corner. Back still
// dismisses it.
@Composable
fun DeleteSource(onDelete: () -> Unit, onDismiss: () -> Unit) {
    KozmosDialog(
        onDismissRequest = onDismiss,
        title = "Delete this source?",
        description = "Its floors and places stop updating. You can add it again later.",
        primaryActionText = "Delete",
        secondaryActionText = "Keep it",
        showCloseButton = false,
        onPrimaryAction = onDelete,
        onSecondaryAction = onDismiss,
        primaryActionVariant = KozmosButtonVariant.Destructive
    )
}
