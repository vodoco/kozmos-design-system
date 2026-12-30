// Dialog.mdx's Compose snippet ("About a status"), word for word below the package
// line: compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.dialog.KozmosDialog
import com.kozmos.components.dialog.KozmosDialogTone

// Changes that are not saved: the title says it is a warning, and the button
// that loses them is red.
@Composable
fun UnsavedChanges(onDiscard: () -> Unit, onKeepEditing: () -> Unit) {
    KozmosDialog(
        onDismissRequest = onKeepEditing,
        title = "Leave without saving?",
        description = "Your changes to this building will be lost.",
        primaryActionText = "Discard changes",
        secondaryActionText = "Keep editing",
        onPrimaryAction = onDiscard,
        onSecondaryAction = onKeepEditing,
        tone = KozmosDialogTone.Warning,
        primaryActionVariant = KozmosButtonVariant.Destructive
    )
}
