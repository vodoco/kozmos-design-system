// SplitButton.mdx's Compose snippet ("Implementation"), word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.splitbutton.KozmosSplitButton
import com.kozmos.components.splitbutton.KozmosSplitContextMenuItem

// The label is a String, and each menu item a KozmosSplitContextMenuItem: its
// label and what it does. enabled = false disables both halves, drawn from
// the disabled pair (decision 197), and TalkBack names the menu half
// menuLabel, "More options" unless you pass your own.
@Composable
fun PublishOrSaveDraft(publish: () -> Unit, saveDraft: () -> Unit) {
    KozmosSplitButton(
        label = "Publish",
        onMainClick = publish,
        menuItems = listOf(KozmosSplitContextMenuItem(label = "Save draft", onClick = saveDraft))
    )
}
